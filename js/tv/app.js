// THE BIG SCREEN. mountTv(root, { api, game }) shows the start QR, then the live race, then the winners.
import { h, fill } from '../ui/dom.js';
import { dress, confetti } from '../ui/world.js';
import { face, mood } from '../ui/faces.js';
import { weather, countdown, calm } from '../ui/motion.js';
import { qrSvg } from '../core/qr.js';
import { ranking, usedMs, endOf } from '../core/build.js';
import { duration, plural } from '../core/text.js';
import { links } from '../data/index.js';

export function mountTv(root, { api, game, quiet = false }) {
  const el = h('div.tv-app'); fill(root, el); let G = null, teams = [], mode = '', prev = null, rows = new Map(), banners = [], showing = false, feed = [], sky = null, look = '';
  const offs = [api.watchGame(game, g => { G = g; if (!g) { fill(el, h('div.tv-msg', 'There is no game with this code.')); mode = ''; look = ''; stage = null; return; } const l = JSON.stringify(g.theme); if (l !== look) { look = l; dress(el, g.theme); sky?.stop(); sky = weather(el, g.theme); } draw(); }), api.watchTeams(game, t => { const old = prev; prev = Object.fromEntries(t.map(x => [x.slot, x])); teams = t; if (old) news(old, t); draw(); })];
  const timer = setInterval(clock, 1000);
  let stage = null;
  const inGame = () => teams.filter(t => t.name && !t.hidden);

  function draw() {
    if (!G) return; const m = G.status === 'ended' ? 'end' : G.status === 'live' ? 'live' : 'lobby';
    if (m !== mode) { const from = mode; mode = m; rows = new Map(); stage?.remove(); stage = { lobby: lobbyView, live: liveView, end: endView }[m](); el.append(stage); if (from === 'lobby' && m === 'live') countdown(el, 'Go!'); }
    ({ lobby: lobbyUpdate, live: liveUpdate, end: () => {} })[m](); clock();
  }

  // ---------- before the start ----------
  let joined;
  function lobbyView() {
    joined = h('ul.tv-joined');
    return h('div.tv-lobby', h('div.tv-left', h('h1', G.title), h('p.tv-intro', G.theme.words.intro), joined), h('div.tv-qr', qrSvg(links.play(G.id)), h('p', 'Scan with your phone camera'), h('p.tv-code', G.id)));
  }
  function lobbyUpdate() { const t = inGame(); joined.querySelector('.none')?.remove(); const have = new Map([...joined.children].map(e => [e.dataset.s, e]));
    for (const x of t) { const key = String(x.slot), e = have.get(key); have.delete(key); if (e) { if (e.lastChild.textContent !== x.name) e.lastChild.textContent = x.name; } else { const f = face(x.face); joined.append(h('li', { 'data-s': key }, f, h('span', x.name))); mood(f, 'happy'); } }
    have.forEach(e => e.remove()); if (!t.length) fill(joined, h('li.none', 'Waiting for the first team')); }

  // ---------- the race ----------
  let board, clockEl, feedEl, side;
  function liveView() {
    board = h('div.tv-board'); clockEl = h('div.tv-clock'); feedEl = h('div.tv-feed'); side = h('div.tv-late', qrSvg(links.play(G.id)), h('span', G.id));
    return h('div.tv-live', h('header', h('h1', G.title), clockEl, side), board, feedEl);
  }
  function liveUpdate() {
    const list = ranking(G, teams), n = list.length, cols = n > 9 ? 2 : 1, per = Math.max(cols === 1 ? 5 : 6, Math.ceil(n / cols)); board.style.setProperty('--cols', cols); board.style.setProperty('--per', per); board.dataset.cols = cols;
    side.hidden = !teams.some(t => !t.name);
    list.forEach((t, i) => {
      let r = rows.get(t.slot);
      if (!r) {                                               // build a row once, then only move things in it
        const rank = h('b.rank'), name = h('span.name'), pet = face(t.face, 'token'), stops = Array.from({ length: G.total }, (_, k) => h('i.stop', { style: { '--p': (k + 1) / G.total } })), lane = h('div.lane', h('i.done'), stops, pet), score = h('span.score');
        r = { el: h('div.tv-row', rank, name, lane, score), rank, name, pet, stops, lane, score, i, done: t.done }; rows.set(t.slot, r); board.append(r.el);
      }
      if (i < r.i && t.done > r.done) { r.el.classList.remove('up'); void r.el.offsetWidth; r.el.classList.add('up'); }
      if (t.done > r.done) { mood(r.pet, 'happy'); for (let k = r.done; k < t.done; k++) { r.stops[k].classList.remove('new'); void r.stops[k].offsetWidth; r.stops[k].classList.add('new'); } }
      r.i = i; r.done = t.done; r.el.classList.toggle('fin', !!t.fin); r.el.classList.toggle('first', i === 0 && t.done > 0); r.el.style.setProperty('--c', Math.floor(i / per)); r.el.style.setProperty('--r', i % per); r.lane.style.setProperty('--at', t.done / G.total);
      r.rank.textContent = i + 1; r.name.textContent = t.name; r.stops.forEach((e, k) => e.classList.toggle('on', k < t.done)); r.score.textContent = t.fin ? duration(usedMs(G, t, api.now())) : `${t.done}/${G.total}`;
    });
    for (const [s, r] of rows) if (!list.some(t => t.slot === s)) { r.el.remove(); rows.delete(s); }
    const none = board.querySelector('.tv-msg'); if (!n && !none) board.append(h('p.tv-msg', 'No teams yet. Scan the code to join.')); if (n) none?.remove();
    fill(feedEl, feed.slice(0, 3).map(x => h('span', h('b', x.who), ' ', x.what)));
  }
  function clock() {
    if (!G || !clockEl || mode !== 'live') return; const now = api.now();
    if (G.endAt) { const left = G.endAt - now; clockEl.textContent = left > 0 ? duration(left) : 'Time is up'; clockEl.classList.toggle('hot', left < 300000); clockEl.classList.toggle('last', left > 0 && left < 60000); }
    else clockEl.textContent = G.clock === 'together' && G.startAt ? duration(now - G.startAt) : '';
  }

  // ---------- news ----------
  function news(old, list) {
    const w = G?.theme.words; if (!w) return;
    for (const t of list) {
      const o = old[t.slot]; if (!o || t.hidden || !t.name) continue;
      if (!o.name) say(t.name, 'joined'); else if (t.fin && !o.fin) { say(t.name, 'finished'); banners.push(t); next(); }
      else if (t.done > o.done) say(t.name, `solved ${w.stop} ${t.done}`); else if (t.hints.length > o.hints.length) say(t.name, 'took a hint');
    }
  }
  const say = (who, what) => { feed.unshift({ who, what }); feed.length = Math.min(feed.length, 6); };
  function next() {
    if (showing || !banners.length || mode === 'end') return; showing = true; const t = banners.shift(), place = ranking(G, teams).findIndex(x => x.slot === t.slot) + 1;
    const b = h('div.tv-banner', h('div', face(t.face, 'big'), h('p', G.theme.words.finish), h('h2', t.name), h('p', `Finished in ${duration(usedMs(G, t, api.now()))}, now number ${place}`))); el.append(b);
    confetti(el, [G.theme.colors.accent, G.theme.colors.second, G.theme.colors.text]); setTimeout(() => { b.remove(); showing = false; next(); }, quiet ? 3500 : 7000);
  }

  // ---------- winners ----------
  function endView() {
    const list = ranking(G, teams), top = list.slice(0, 3), rest = list.slice(3); if (top.length) setTimeout(() => { if (mode !== 'end') return; confetti(el, [G.theme.colors.accent, G.theme.colors.second, G.theme.colors.text], 6000); mood(el.querySelector('.p1 .face'), 'happy', 0); }, calm() ? 0 : 3300);      // third, second, then the winner
    const how = t => t.fin ? duration(usedMs(G, t, api.now())) : `${t.done} of ${G.total}`;
    return h('div.tv-end', h('h1', list.length ? G.theme.words.finish : G.title), h('div.podium', [1, 0, 2].filter(i => top[i]).map(i => h('div', { class: `p${i + 1}` }, face(top[i].face), h('span.name', top[i].name), h('span', how(top[i])), h('b', i + 1)))),
      rest.length ? h('ol.tv-rest', { start: 4, style: { '--n': Math.ceil(rest.length / 3) } }, rest.slice(0, 27).map((t, i) => h('li', h('b', i + 4), face(t.face), h('span', t.name), h('span', how(t))))) : null, h('p.tv-thanks', list.length ? `Thank you for playing, ${plural(list.length, 'team')}.` : 'Nobody played this time.'));
  }
  return { stop() { offs.forEach(f => f()); clearInterval(timer); sky?.stop(); } };
}
