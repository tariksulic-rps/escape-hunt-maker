// THE PHONE. mountPhone(root, { api, game, station }) runs a whole team's game inside root.
import { h, fill, dialog, copy } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { dress, confetti, beep, isQuiet, setQuiet } from '../ui/world.js';
import { FACES, face, mood } from '../ui/faces.js';
import { weather, countdown, doors, lockIcon, shake, arrive, fly, countUp } from '../ui/motion.js';
import { drawBlocks, answerBox } from '../ui/puzzle.js';
import { normalise, clean, duration, plural } from '../core/text.js';
import { usedMs, endOf } from '../core/build.js';
import { teamCode, replyId } from '../data/util.js';

const mem = {};
const keep = { get(k) { try { return localStorage.getItem('hunt.' + k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } }, set(k, v) { mem[k] = v; try { v === null ? localStorage.removeItem('hunt.' + k) : localStorage.setItem('hunt.' + k, v); } catch { /* memory is enough */ } } };
const SAY = {
  nogame: 'There is no game with this code. Check the code on the big screen.', full: 'All teams are taken. Ask your teacher to add one more.', nametaken: 'Another team already has this name. Choose a different one.',
  badcode: 'This team code is not right. It looks like 3-K7MP and it is on your teammate\'s phone.', over: 'The time is up. This game has ended.', notstarted: 'The game has not started yet.', refused: 'The game did not accept this. Reload the page and try again.'
};
const say = e => SAY[e?.code] || (navigator.onLine === false ? 'No internet. Check your connection and try again.' : 'Something went wrong. Try again in a moment.');

export function mountPhone(root, { api, game: gameId = null, station = null, id = '', onGame }) {
  let typed = null, G = null, T = null, slot = null, all = [], offs = [], screenKey = '', busy = false, tick = null, alive = true, pending = station, justSolved = null, lastGood = 0, sky = null, pet = null, headKey = '', lastStep = '', wasLobby = false, frozen = false;
  const sk = k => `${id}${k}`;
  const page = h('div.phone-in'), app = h('div.phone-app', page); fill(root, app);
  const main = h('main.p-main'), head = h('header.p-head'), foot = h('footer.p-foot'); fill(page, head, main, foot);
  const offline = h('p.offline', { role: 'status', hidden: navigator.onLine !== false }, 'No internet. Your progress is safe, wait a moment.'); page.prepend(offline);
  const net = () => { offline.hidden = navigator.onLine !== false; }; addEventListener('online', net); addEventListener('offline', net);
  const awake = () => { if (slot !== null && G?.status === 'live' && document.visibilityState === 'visible') navigator.wakeLock?.request('screen').catch(() => {}); }; document.addEventListener('visibilitychange', awake);
  // Shows a screen. A new step slides in from the right, starts at the top and is read out by screen readers.
  function screen(...kids) {
    fill(main, kids); const step = [slot, T?.done, T?.open, T?.fin, G?.status, justSolved?.k].join(); if (step === lastStep) return; const first = !lastStep; lastStep = step;
    if (document.body.classList.contains('play')) scrollTo(0, 0); else app.scrollTop = 0; if (first) return;
    arrive(main.children); const t = main.querySelector('h1'); if (t && alive) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  }
  const media = m => api.getMedia(gameId, m);
  const stopAll = () => { offs.forEach(f => f()); offs = []; clearInterval(tick); };

  // ---------- 1. which game? ----------
  async function start() {
    gameId ||= keep.get(sk('game'));
    if (!gameId) return askCode();
    fill(main, h('p.dim', 'Opening the game…'));
    try { G = await api.getGame(gameId); } catch (e) { return fail(e); }
    if (!G || G.status === 'building') { keep.set(sk('game'), null); const was = gameId; gameId = null; return askCode(`No game found with the code ${was}.`); }
    keep.set(sk('game'), gameId); onGame?.(gameId); dress(app, G.theme); sky?.stop(); sky = weather(app, G.theme); stopAll();
    offs.push(api.watchGame(gameId, g => { if (!g) { keep.set(sk('game'), null); G = null; gameId = null; stopAll(); return askCode('This game was removed.'); } G = g; draw(); }));
    offs.push(api.watchTeams(gameId, list => { all = list; T = slot === null ? null : list.find(t => t.slot === slot) || null; if (T && !T.name) { slot = null; T = null; screenKey = ''; } draw(); }));
    slot = await api.myTeam(gameId).catch(() => null); T = all.find(t => t.slot === slot) || null;
    tick = setInterval(clock, 1000); draw();
    if (pending && slot !== null) { const c = pending; pending = null; setTimeout(() => scan(c), 300); }
  }
  const fail = e => fill(main, h('div.card', h('h1', 'Not connected'), h('p', say(e)), h('button.btn.wide', { onclick: start }, 'Try again')));

  function askCode(msg) {
    screenKey = 'code'; fill(head); fill(foot);
    const f = h('input.answer', { maxLength: 5, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, 'aria-label': 'Game code', placeholder: 'K7P4Q' });
    fill(main, h('form.card', { onsubmit: e => { e.preventDefault(); const c = f.value.trim().toUpperCase(); if (c.length === 5) { gameId = c; start(); } } },
      h('h1', 'Join a hunt'), h('p', pending ? 'You found a station card. First type the game code from the big screen, then join with your team.' : 'Type the game code from the big screen, or scan its QR code with your camera.'),
      msg && h('p.msg.bad', msg), h('label.field', h('span', 'Game code'), f), h('button.btn.wide', 'Join')));
  }

  // ---------- 2. draw the right screen (only when something changed) ----------
  function draw() {
    if (!G || !alive || frozen) return;                      // frozen: a guess is on its way, wait for the answer before changing the screen
    const w = G.theme.words;
    const key = [G.status, slot, T?.done, T?.open, T?.hints?.length, T?.fin, T?.name, G.startAt, justSolved?.k, G.status === 'lobby' && slot !== null ? all.filter(t => t.name).length : ''].join('|');
    if (G.status === 'live' && wasLobby && slot !== null) { countdown(app, 'Go!'); beep('good'); navigator.vibrate?.(120); awake(); } wasLobby = G.status === 'lobby';
    drawHead(); if (key === screenKey) return; screenKey = key;
    if (slot === null) return register();
    if (!T) return;
    if (justSolved) return solved();
    if (T.fin) return finished();
    if (G.status === 'ended') return over();
    if (G.status === 'lobby') return lobby();
    if (T.open < T.done) return gate(w);
    return puzzle();
  }
  function drawHead() {
    const k = T ? [T.slot, T.name, T.face, G.total].join('|') : G.title;
    if (k !== headKey || !head.firstChild) {                    // build once, then only change classes, so the line and the mascot can move
      headKey = k; if (!T) { pet = null; fill(head, h('div.p-top', h('div.p-title', G.title), soundButton())); fill(foot); return; }
      pet = face(T.face); fill(head, h('div.p-top', pet, h('div.p-title', T.name), h('div.p-clock', { 'aria-label': 'Time' }), soundButton()), h('div.route', { role: 'img' }, Array.from({ length: G.total }, () => h('i'))));
    }
    if (!T) return; const line = head.querySelector('.route'); line.setAttribute('aria-label', `${T.done} of ${G.total} done`); [...line.children].forEach((e, i) => { e.className = i < T.done ? 'on' : i === T.done ? 'cur' : ''; }); clock();
  }
  function soundButton() { const b = h('button.sound', { type: 'button', onclick: () => { setQuiet(!isQuiet()); paint(); beep('tick'); } }), paint = () => { fill(b, icon(isQuiet() ? 'mute' : 'sound', 22)); b.setAttribute('aria-label', isQuiet() ? 'Turn sound on' : 'Turn sound off'); }; paint(); return b; }
  function clock() {
    const el = head.querySelector('.p-clock'); if (!el || !T) return;
    const end = endOf(G, T), now = api.now(), pen = (T.hints?.length || 0) * G.penalty;
    if (T.fin || G.status === 'ended') el.textContent = duration(usedMs(G, T, now));
    else if (G.status === 'lobby') el.textContent = '';
    else if (end) { const left = end - now; el.textContent = duration(left); el.classList.toggle('hot', left < 300000); if (left <= 0 && !screenKey.startsWith('over')) { screenKey = 'over'; over(); } }
    else el.textContent = duration(usedMs(G, T, now));
    el.title = pen ? `Includes ${pen} min for hints` : '';
  }

  function register() {
    if (G.status === 'ended') { fill(main, h('div.card', h('h1', 'This game is over'), h('button.btn.wide', { onclick: leaveGame }, 'Join another game'))); return; }
    let who1 = Math.floor(Math.random() * FACES.length); const name = h('input.answer', { maxLength: 24, autocomplete: 'off', required: true }), msg = h('p.msg', { hidden: true, role: 'alert' });
    const who = Array.from({ length: G.teamSize }, (_, i) => h('input', { maxLength: 24, autocomplete: 'off', 'aria-label': `Player ${i + 1}`, placeholder: i ? `Player ${i + 1}` : 'Player 1 (you)' }));
    const show = t => { msg.textContent = t; msg.hidden = !t; msg.className = 'msg bad'; }, go = h('button.btn.wide', 'Join as a new team');
    const code = h('input.answer', { maxLength: 8, autocomplete: 'off', autocapitalize: 'characters', placeholder: '3-K7MP', 'aria-label': 'Team code' });
    screen( h('section.intro', h('h1', G.title), h('p', G.theme.words.intro)), pending && h('p.msg.good', 'Card scanned. Join with your team first, then scan it again.'),
      h('form.card', { onsubmit: async e => {
        e.preventDefault(); const n = clean(name.value, 24), m = who.map(x => clean(x.value, 24)).filter(Boolean);
        if (n.length < 2) return show('Write a team name with at least 2 letters.'); if (!m.length) return show('Write the first name of at least one player.');
        go.disabled = true; try { slot = await api.claim(gameId, n, m, who1); pending = null; T = all.find(t => t.slot === slot) || null; screenKey = ''; draw(); } catch (x) { show(say(x)); } go.disabled = false;
      } }, h('h2', 'New team'), h('label.field', h('span', 'Team name (everyone will see it)'), name), h('fieldset.field', h('legend', 'First names (only the teacher sees them)'), who),
        h('fieldset.field', h('legend', 'Your mascot runs on the big screen'), h('div.faces', FACES.map((f, i) => h('label', h('input', { type: 'radio', name: `face${id}`, checked: i === who1, 'aria-label': f.name, onchange: e => { who1 = i; mood(e.target.nextSibling, 'happy'); } }), face(i), f.name)))), msg, go),
      h('details.card', h('summary', 'My team is already in the game'), h('form', { onsubmit: async e => { e.preventDefault(); try { slot = await api.join(gameId, code.value); screenKey = ''; T = all.find(t => t.slot === slot) || null; draw(); } catch (x) { dialog({ title: 'Not joined', body: say(x) }); } } },
        h('label.field', h('span', 'Team code from your teammate\'s phone'), code), h('button.btn.wide.line', 'Join this team'))));
    fill(foot);
  }

  async function lobby() {
    const code = await api.read(gameId, slot, 'c'); if (G.status !== 'lobby') return;
    const names = all.filter(t => t.name && !t.hidden).map(t => t.name);
    screen( h('div.card.center', h('h1', 'You are in'), h('p', 'The game starts when your teacher presses start. Stay together and keep one phone in your hand.'), teamCodeBox(code), h('p.dim', `${plural(names.length, 'team')} ready: ${names.join(', ')}`)));
    rules();
  }
  const teamCodeBox = c => c && h('div.tcode', h('span', 'Team code, for a second phone'), h('button', { onclick: () => copy(teamCode(slot, c.code), 'Team code copied') }, teamCode(slot, c.code)));
  function rules() {
    fill(foot, h('p.dim', [G.penalty && `A hint costs ${plural(G.penalty, 'minute')}.`, G.lockEvery && `After ${G.lockEvery} wrong answers you wait ${G.lockSec} seconds.`, 'Leave every card where you found it.'].filter(Boolean).join(' ')));
  }

  async function gate(w) {
    const k = T.done, way = await api.read(gameId, slot, 'w' + k); if (T?.done !== k || T.open >= k) return;
    const code = h('input.answer', { maxLength: 6, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, 'aria-label': 'Code on the card' });
    screen( h('div.card.gate', h('div.seal', lockIcon()), h('h1', w.gate), h('p.riddle', way?.riddle || 'Look for the next QR card.'), h('button.btn.wide', { onclick: scanner }, icon('cam'), 'Scan the card'),
      h('details', h('summary', 'The camera does not work'), h('form', { onsubmit: e => { e.preventDefault(); scan(code.value.trim().toUpperCase()); } }, h('label.field', h('span', 'Type the 6 letters from the card'), code), h('button.btn.wide.line', 'Open')))));
    letters();
  }
  async function scan(code) {
    if (!code || busy) return; if (slot === null || !T) { pending = code; return; }
    busy = true; try {
      if (G.status === 'lobby') return dialog({ title: 'Wait for the start', body: 'This card is part of the hunt, but the game has not started yet.' });
      if (T.open >= T.done) return dialog({ title: 'Finish this one first', body: `You still have a ${G.theme.words.stop} to solve. Come back to this card when your clue leads here.` });
      if (await api.scan(gameId, slot, code)) { beep('good'); navigator.vibrate?.(60); mood(pet, 'happy'); doors(app); } else { beep('bad'); mood(pet, 'sad'); dialog({ title: 'Not this card', body: 'This is not the place your clue describes. Read it again and keep looking.' }); }
    } catch (e) { dialog({ title: 'Not opened', body: say(e) }); } finally { busy = false; }
  }
  async function scanner() {
    let stream; const video = h('video', { playsInline: true, muted: true }), box = h('div.scanner', video, h('div.aim')); let on = true;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
    catch { return dialog({ title: 'Use your camera app', body: 'This browser does not let the page use the camera. Open the normal camera of your phone, point it at the QR card and tap the link. Or type the 6 letters from the card.' }); }
    const { default: jsQR } = await import('../../vendor/jsqr.js'); video.srcObject = stream; video.setAttribute('playsinline', ''); await video.play().catch(() => {});
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
    const p = dialog({ title: 'Point at the QR card', body: close => { const look = () => { if (!on) return; if (video.videoWidth) { const s = 480 / Math.max(video.videoWidth, video.videoHeight); cv.width = video.videoWidth * s; cv.height = video.videoHeight * s; g.drawImage(video, 0, 0, cv.width, cv.height); const r = jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height); const m = r?.data.match(/[?&]s=([A-Z0-9]{6})/); if (m) return close(m[1]); } setTimeout(look, 160); }; look(); return box; }, buttons: [['Cancel', undefined]] });
    const code = await p; on = false; stream.getTracks().forEach(t => t.stop()); if (code) scan(code);
  }

  async function puzzle() {
    const k = T.done, s = await api.read(gameId, slot, 's' + k); if (!s || T?.done !== k || justSolved) { if (!s) fill(main, h('p.dim', 'Loading…')); return; }
    const hint = T.hints.includes(k) ? await api.read(gameId, slot, 'h' + k) : null; let tr = await api.tries(gameId, slot).catch(() => null); if (T?.done !== k) return;
    const logKey = sk(`${gameId}.${slot}.${k}`), tried = JSON.parse(keep.get(logKey) || '[]');
    const msg = h('p.msg', { hidden: true, role: 'status' }), log = h('ul.tried', tried.filter(x => x.r).map(x => h('li', x.r)));
    const show = (t, good) => { msg.textContent = t; msg.hidden = !t; msg.className = 'msg ' + (good ? 'good' : 'bad'); };
    const box = answerBox(s.input, typed = async raw => {
      if (busy) return; busy = true; box.lock(true, 'Checking…'); let wait = 0;
      try {
        const g = normalise(raw); if (!g) { show('Write an answer first.'); return; }
        frozen = true; const r = await api.guess(gameId, slot, k, g, String(raw)); tr = r;
        if (r.right) { beep('good'); navigator.vibrate?.([50, 40, 60]); const p = G.letters && k < G.letters ? await api.read(gameId, slot, 'p' + k) : null; frozen = false; justSolved = { k, piece: p, shown: s.title }; lastGood = (lastGood + 1) % G.theme.words.good.length; screenKey = ''; draw(); return; }
        beep('bad'); navigator.vibrate?.(180); mood(pet, 'sad'); shake(box.el.firstChild);
        const reply = await api.read(gameId, slot, replyId(k, g));
        tried.push({ g, r: s.input.mode === 'grid' ? reply?.text : '' }); keep.set(logKey, JSON.stringify(tried.slice(-30)));
        if (s.input.mode === 'grid') { log.append(h('li', reply?.text || g)); box.el.querySelectorAll('.gridwords button').forEach(b => { if (b.textContent === g) b.classList.add('used'); }); }
        wait = waitLeft(); show(reply && s.input.mode !== 'grid' ? reply.text : s.input.mode === 'grid' ? (reply?.text || 'Not this word.') : s.input.mode === 'text' ? 'Not right. Try again.' : 'Not right yet. At least one of them is wrong.');
      } catch (e) { if (e.code === 'wait') { tr = await api.tries(gameId, slot); wait = waitLeft() || G.lockSec; } else if (e.code === 'stale') { screenKey = ''; draw(); } else show(say(e)); }
      finally { busy = false; if (frozen) { frozen = false; draw(); } if (wait) hold(wait); else box.lock(false); }
    }, { used: tried.map(x => x.g) });
    const waitLeft = () => (G.lockEvery && tr?.n && tr.n % G.lockEvery === 0 ? Math.max(0, Math.ceil((tr.at + G.lockSec * 1000 - api.now()) / 1000) + 1) : 0);
    const hold = sec => { mood(pet, 'sleep', sec * 1000); const end = Date.now() + sec * 1000; const f = () => { if (!box.el.isConnected) return; const l = Math.ceil((end - Date.now()) / 1000); if (l <= 0) { box.lock(false); show(''); return; } box.lock(true, `Wait ${l} s`); if (s.input.mode === 'grid') show(`Too many tries. Wait ${l} s.`); setTimeout(f, 500); }; f(); };
    const askHint = async () => { if (await dialog({ title: 'Use a hint?', body: G.penalty ? `It adds ${plural(G.penalty, 'minute')} to your time.` : 'Hints are free in this game.', buttons: [['Cancel', false], ['Show the hint', true]] })) try { await api.hint(gameId, slot); } catch (e) { show(say(e)); } };
    screen( h('article.card', h('h1', s.title), s.story && h('p.story', s.story), drawBlocks(s.blocks, { media }), box.el, msg, log,
      hint ? h('p.hint', h('b', 'Hint'), ' ', hint.text) : s.hasHint && h('button.btn.line.wide', { type: 'button', onclick: askHint }, G.penalty ? `Hint (+${G.penalty} min)` : 'Hint')));
    if (tr && tr.k === k && waitLeft()) hold(waitLeft());
    letters(); if (hint && T.hints.at(-1) === k) main.querySelector('.hint')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // the key letters they have won so far
  async function letters() {
    if (!G.letters) return rules(); const got = {}; const done = Math.min(T.done, G.letters);
    await Promise.all(Array.from({ length: done }, async (_, k) => { const p = await api.read(gameId, slot, 'p' + k); if (p) got[p.n] = p.letter; }));
    fill(foot, h('div.keys', h('span', G.paper ? 'Key letters won (they are on your paper)' : 'Your key letters'), h('ol', Array.from({ length: G.letters }, (_, i) => h('li', { class: got[i + 1] ? 'on' : '' }, got[i + 1] ? (G.paper ? '•' : got[i + 1]) : '')))));
  }
  function solved() {
    const { piece, k } = justSolved, w = G.theme.words, last = k + 1 >= G.total;
    const next = () => { justSolved = null; screenKey = ''; draw(); }; mood(pet, 'happy'); if (last) return next();
    const big = piece && h('b', piece.letter), go = h('button.btn.wide', { onclick: async () => { go.disabled = true; if (big && !G.paper) await fly(big, foot.querySelectorAll('.keys li')[piece.n - 1]); next(); } }, 'Go on');
    screen(h('div.card.center.won', h('h1', w.good[lastGood]), piece && h('div.piece', h('span', `Your ${w.piece}, number ${piece.n}`), big), piece && G.paper && h('p', 'Write the number and the letter on paper. The phone will not show it again.'), go));
    requestAnimationFrame(() => { const m = main.getBoundingClientRect(), a = app.getBoundingClientRect(), top = document.body.classList.contains('play') ? 0 : a.top; sky?.burst(a.width / 2, Math.max(120, m.top - top + 150)); });
  }
  function finished() {
    const bigTime = h('div.bigtime', { 'aria-label': duration(usedMs(G, T, api.now())) }); countUp(bigTime, usedMs(G, T, api.now()), duration); mood(pet, 'happy', 4000);
    const w = G.theme.words, party = keep.get(sk(gameId + '.party')); let rate = 0; const text = h('textarea', { maxLength: 300, rows: 3 });
    const sent = keep.get(sk(gameId + '.rated')), poll = h('form.card', { onsubmit: async e => { e.preventDefault(); if (!rate) return; try { await api.feedback(gameId, slot, rate, clean(text.value, 300)); keep.set(sk(gameId + '.rated'), '1'); fill(poll, h('p', 'Thank you. Your teacher can read it now.')); } catch (x) { dialog({ title: 'Not sent', body: say(x) }); } } },
      h('h2', 'How was it?'), h('div.rate', { role: 'group', 'aria-label': 'From 1 to 10' }, Array.from({ length: 10 }, (_, i) => h('button', { type: 'button', onclick: e => { rate = i + 1; [...e.currentTarget.parentNode.children].forEach((b, j) => b.classList.toggle('on', j === i)); } }, i + 1))), h('label.field', h('span', 'What should we change?'), text), h('button.btn.wide', 'Send'));
    screen( h('div.card.center.end', h('h1', w.finish), h('p', w.win), bigTime, T.hints.length ? h('p.dim', `Includes ${plural(T.hints.length * G.penalty, 'minute')} for ${plural(T.hints.length, 'hint')}.`) : null, h('p', 'Look for your team on the big screen.')), G.survey && !sent && poll);
    fill(foot); if (!party) { keep.set(sk(gameId + '.party'), '1'); beep('win'); confetti(app, [G.theme.colors.accent, G.theme.colors.second, G.theme.colors.text]); }
  }
  function over() { mood(pet, 'sleep', 0); screen( h('div.card.center', h('h1', G.status === 'ended' && !(G.endAt && api.now() >= G.endAt) ? 'The game is over' : 'Time is up'), h('p', `You solved ${T.done} of ${G.total}. Look at the big screen for the results.`))); fill(foot); }
  function leaveGame() { keep.set(sk('game'), null); stopAll(); G = T = null; slot = null; gameId = null; askCode(); }

  start();
  return { scan, answer: raw => typed?.(raw), stop() { alive = false; sky?.stop(); removeEventListener('online', net); removeEventListener('offline', net); document.removeEventListener('visibilitychange', awake); stopAll(); } };
}
