import { h, fill, toast, dialog, copy } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { dress, contrast } from '../ui/world.js';
import { drawBlocks, answerBox } from '../ui/puzzle.js';
import { swap } from '../ui/motion.js';
import { LANGS, setLang, translator } from '../core/lang.js';
import { THEMES, themeById, themeOf } from '../themes/index.js';
import { PUZZLES, GROUPS, puzzleById } from '../puzzles/index.js';
import { problems, newStop, stopName, upgrade, estimate } from '../core/design.js';
import { buildTeam, ctxFor, sheetNote } from '../core/build.js';
import { randomCode } from '../core/rng.js';
import { clean, plural } from '../core/text.js';
import { LIMITS } from '../config.js';
import { shrink } from '../ui/image.js';
import { themeCard } from './home.js';
import { SINGLE } from '../data/index.js';

export async function edit(app, main, id) {
  const { api } = app, saved = await api.getDesign(id), d = saved && upgrade(saved);
  if (!d) return fill(main, h('div.empty', h('h1', 'This hunt does not exist'), h('p', 'It was deleted, or it belongs to someone else.'), h('a.btn', { href: '#/' }, 'Back to my hunts')));
  d.media ||= {}; let at = d.stops.length ? 0 : 'look', team = 0, timer = null, dirty = false, saving = Promise.resolve();
  const route = h('nav.route-list', { 'aria-label': 'Parts of the hunt' }), form = h('section.ed-form'), view = h('aside.ed-view', { 'aria-label': 'Phone preview' }), state = h('span.save', 'Saved');
  const save = async () => { clearTimeout(timer); if (!dirty) return saving; dirty = false; state.textContent = 'Saving…'; saving = api.saveDesign(d).then(() => { if (!dirty) state.textContent = 'Saved'; }).catch(e => { console.error(e); dirty = true; state.textContent = 'Not saved'; toast('Not saved. Check your internet. I will try again with your next change.', 'bad'); }); return saving; };
  const changed = (redrawForm = false) => { dirty = true; state.textContent = 'Saving…'; clearTimeout(timer); timer = setTimeout(save, 700); drawRoute(); preview(); if (redrawForm) drawForm(); else drawProblems(); };
  const onHide = () => save(); addEventListener('pagehide', onHide);
  app.leave = async () => { removeEventListener('pagehide', onHide); await save(); };
  const title = h('input.ed-title', { value: d.title, maxLength: 60, placeholder: 'Name of your hunt', 'aria-label': 'Name of your hunt', oninput: () => { d.title = title.value; changed(); } });
  const go = where => async () => { const bad = problems(d).filter(p => !p.soft); if (where !== 'print' && bad.length || where === 'print' && !d.stops.length) { return notReady(bad); } await save(); if (where === 'launch' && SINGLE) { if (await dialog({ title: 'This is the preview', body: 'Phones cannot join from here. Press Try it to play the whole hunt on this page. Real games start on the finished site.', buttons: [['Close', false], ['Try it', true]] })) app.go(`#/test/${d.id}`); return; } if (where === 'launch') return launch(); app.go(`#/${where}/${d.id}`); };
  fill(main, h('div.ed-top', h('a.icon', { href: '#/', 'aria-label': 'Back to my hunts' }, icon('back')), title, state, h('div.row', h('button.btn.ghost', { onclick: go('test') }, icon('phone'), 'Try it'), h('button.btn.ghost', { onclick: go('print') }, icon('print'), 'Print'), h('button.btn', { onclick: go('launch') }, icon('play'), 'Launch'))), h('div.ed', route, form, view));

  // ---------- left: the route ----------
  function drawRoute() {
    const ps = problems(d), mark = k => { const p = ps.filter(x => x.at === k); return p.some(x => !x.soft) ? h('span.dot.bad', { title: p.map(x => x.msg).join('\n') }) : null; };
    const item = (k, ic, name, sub, cls = '') => h('li', { class: cls }, h('button', { class: at === k ? 'cur' : '', 'aria-current': at === k ? 'true' : undefined, onclick: () => { at = k; drawRoute(); drawForm(); preview(); } }, h('i', icon(ic, 18)), h('span', h('b', name), h('small', sub)), mark(k)));
    fill(route, h('ol', item('look', 'spark', 'Theme and story', themeById(d.themeId).name, 'side'),
      d.stops.map((s, i) => { const li = item(i, puzzleById(s.type)?.icon, stopName(s, i), s.qr ? s.place || 'QR card, no place yet' : 'Opens by itself', 'stop'); li.draggable = true; li.ondragstart = e => { e.dataTransfer.setData('text/plain', i); }; li.ondragover = e => { e.preventDefault(); li.classList.add('over'); }; li.ondragleave = () => li.classList.remove('over'); li.ondrop = e => { e.preventDefault(); const from = Number(e.dataTransfer.getData('text/plain')); if (Number.isInteger(from) && d.stops[from]) move(from, i); }; return li; }),
      h('li.add', h('button', { onclick: addPuzzle, disabled: d.stops.length >= LIMITS.stops }, h('i', icon('plus', 18)), h('span', h('b', 'Add a puzzle')))),
      item('final', 'flag', 'Final lock', d.final.on ? d.final.qr ? d.final.place || 'QR card, no place yet' : 'Opens by itself' : 'Off', 'stop'), item('rules', 'team', 'Teams and rules', `${plural(d.settings.teams, 'team')}, ${d.settings.limitMin ? d.settings.limitMin + ' min' : 'no time limit'}`, 'side')));
  }
  const move = (from, to) => { if (to < 0 || to >= d.stops.length || from === to) return drawRoute(); const [s] = d.stops.splice(from, 1); d.stops.splice(to, 0, s); at = to; changed(true); };
  async function addPuzzle() {
    const type = await dialog({ title: 'Add a puzzle', wide: true, buttons: [], body: done => h('div.picker', GROUPS.map(g => h('section', h('h3', g), h('div', PUZZLES.filter(p => p.group === g).map(p => h('button', { type: 'button', onclick: () => done(p.id) }, h('i', icon(p.icon, 22)), h('span', h('b', p.name), h('small', p.blurb), p.print && h('em', 'Has something to print'))))))) ) });
    if (type) { d.stops.push(newStop(type)); at = d.stops.length - 1; changed(true); }
  }

  // ---------- middle: the form ----------
  const warn = h('div.warns');
  const drawProblems = () => { const p = problems(d).filter(x => x.at === at || (at === 'look' && x.at === 'stops')); fill(warn, p.map(x => h('p', { class: x.soft ? 'soft' : '' }, icon(x.soft ? 'eye' : 'warn', 18), x.msg))); };
  function drawForm() { fill(form, at === 'look' ? lookForm() : at === 'rules' ? rulesForm() : at === 'final' ? finalForm() : stopForm(d.stops[at], at)); drawProblems(); }

  function field(f, obj, onchange = changed) {
    const v = obj[f.k], set = x => { obj[f.k] = x; onchange(); }; let el; const uid = 'f' + randomCode(6);
    if (f.type === 'textarea') el = h('textarea', { id: uid, rows: f.rows || 3, value: v || '', placeholder: f.placeholder || '', oninput: e => set(e.target.value) });
    else if (f.type === 'select') el = h('select', { id: uid, onchange: e => set(e.target.value) }, f.options.map(([k, l]) => h('option', { value: k, selected: String(v) === String(k) }, l)));
    else if (f.type === 'toggle') return h('label.toggle', h('input', { type: 'checkbox', checked: !!v, onchange: e => { obj[f.k] = e.target.checked; onchange(f.redraw); } }), h('span', h('b', f.label), f.help && h('small', f.help)));
    else if (f.type === 'number') el = h('input', { id: uid, type: 'number', min: f.min, max: f.max, value: v, onchange: e => { const n = Math.min(f.max, Math.max(f.min, Math.round(Number(e.target.value) || 0))); e.target.value = n; set(n); } });
    else if (f.type === 'image') el = imageField(obj, f, onchange);
    else el = h('input', { id: uid, value: v || '', placeholder: f.placeholder || '', maxLength: f.max || 200, oninput: e => set(e.target.value) });
    return h('div.f', { class: f.type }, h('label', { htmlFor: uid }, f.label), el, f.help && h('small', f.help));
  }
  function imageField(obj, f, onchange) {
    const src = obj[f.k] && d.media[obj[f.k]];
    const input = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { try { const mid = 'm' + randomCode(8); d.media[mid] = await shrink(input.files[0], 1100, LIMITS.imageKB); obj[f.k] = mid; onchange(true); } catch { toast('This picture did not open. Try a JPG or PNG.', 'bad'); } } });
    return h('div.img', src ? h('img', { src, alt: 'Chosen picture' }) : null, h('button.btn.ghost.small', { type: 'button', onclick: () => input.click() }, src ? 'Change picture' : 'Choose a picture'), src && h('button.btn.ghost.small', { type: 'button', onclick: () => { delete obj[f.k]; onchange(true); } }, 'Remove'), input);
  }

  function qrFields(s, isFinal) {
    return h('fieldset', h('legend', 'How do teams get here?'),
      h('div.choice', { role: 'radiogroup' }, [[true, 'They find a QR card', 'You hang a printed card. Teams follow a clue and scan it.'], [false, 'It opens by itself', 'Right after the puzzle before it. No walking.']].map(([v, a, b]) => h('label', { class: s.qr === v ? 'on' : '' }, h('input', { type: 'radio', name: 'qr', checked: s.qr === v, onchange: () => { s.qr = v; changed(true); } }), h('b', a), h('small', b)))),
      s.qr || ['cipher', 'morse', 'coords'].includes(s.type) ? field({ k: 'place', label: s.qr ? 'Where will you hang the card?' : 'Where will you hang the printed sheet?', type: 'text', placeholder: 'Library, next to the window', help: s.qr ? 'Only you see this. It is printed on your checklist.' : 'Teams see this place, so they know where to look.' }, s) : null,
      s.qr ? field({ k: 'riddle', label: 'Clue that leads there', type: 'textarea', rows: 2, placeholder: 'Thousands of pages, very little noise.', help: isFinal ? 'Teams see it after the last puzzle.' : 'Teams see it before they can open this puzzle.' }, s) : null);
  }
  function stopForm(s, i) {
    const p = puzzleById(s.type); if (!p) return h('p', 'Unknown puzzle.');
    return [h('div.form-head', h('i', icon(p.icon, 24)), h('div', h('h2', p.name), h('p.dim', p.blurb)), h('div.row',
      h('button.icon', { 'aria-label': 'Move up', title: 'Move up', disabled: i === 0, onclick: () => move(i, i - 1) }, icon('up')), h('button.icon', { 'aria-label': 'Move down', title: 'Move down', disabled: i === d.stops.length - 1, onclick: () => move(i, i + 1) }, icon('down')),
      h('button.icon', { 'aria-label': 'Copy this puzzle', title: 'Copy this puzzle', disabled: d.stops.length >= LIMITS.stops, onclick: () => { d.stops.splice(i + 1, 0, { ...structuredClone(s), id: randomCode(6), code: randomCode(6) }); at = i + 1; changed(true); } }, icon('copy')),
      h('button.icon', { 'aria-label': 'Remove this puzzle', title: 'Remove', onclick: () => { d.stops.splice(i, 1); at = d.stops.length ? Math.min(i, d.stops.length - 1) : 'look'; changed(true); toast(`"${stopName(s, i)}" removed`, '', ['Undo', () => { d.stops.splice(Math.min(i, d.stops.length), 0, s); at = d.stops.indexOf(s); changed(true); }]); } }, icon('trash')))), warn,
      field({ k: 'title', label: 'Title', type: 'text', placeholder: p.name, max: 50 }, s), p.fields.map((f, n) => [field(f, s.cfg), n === 0 && p.ai ? h('button.btn.ghost.small.ai', { type: 'button', onclick: () => fromAi(p, s) }, icon('spark', 18), 'Get ideas from an AI') : null]), qrFields(s),
      h('details', { open: !!(s.story || s.hint) }, h('summary', 'Story and hint'), field({ k: 'story', label: 'Story line (optional)', type: 'textarea', rows: 2, placeholder: 'One sentence that connects this puzzle to your story.' }, s), field({ k: 'hint', label: 'Your own hint', type: 'textarea', rows: 2, placeholder: autoHint(s) || 'No hint for this puzzle yet', help: autoHint(s) ? 'Leave empty to use the ready-made hint shown here.' : 'A team that takes it gets extra minutes. Leave empty for no hint.' }, s))];
  }
  function autoHint(s) { try { return puzzleById(s.type).make(s.cfg, ctxFor(d, s, team, 'preview')).hint || ''; } catch { return ''; } }
  async function fromAi(p, s) {
    const key = p.fields.find(f => f.type === 'textarea').k, topic = h('input', { placeholder: 'the water cycle' }), age = h('input', { placeholder: '16 to 17' }), out = h('textarea', { rows: 9, placeholder: 'Paste the answer here' });
    const prompt = () => p.ai.replace('[TOPIC]', topic.value.trim() || 'the topic of our lesson').replace('[AGE]', age.value.trim() || '15 to 18');
    const ok = await dialog({ title: 'Get ideas from an AI', wide: true, body: h('div', h('div.two', h('div.f', h('label', 'Topic'), topic), h('div.f', h('label', 'Age of the students'), age)), h('p', 'Copy the request, paste it into Claude or another AI, then paste its answer below. Read every line before you use it: an AI can be wrong.'), h('button.btn.ghost', { type: 'button', onclick: () => copy(prompt(), 'Request copied') }, icon('copy', 18), 'Copy the request'), h('div.f', h('label', 'Answer from the AI'), out)), buttons: [['Cancel', false], ['Use this text', true]] });
    if (ok && out.value.trim()) { const t = out.value.replace(/^```\w*\s*$/gm, '').trim(); s.cfg[key] = s.cfg[key]?.trim() ? s.cfg[key].trim() + (/\n\s*\n/.test(t) ? '\n\n' : '\n') + t : t; changed(true); }
  }
  function finalForm() {
    const f = d.final, n = d.stops.length;
    return [h('div.form-head', h('i', icon('flag', 24)), h('div', h('h2', 'Final lock'), h('p.dim', `Every puzzle gives the team one letter with a number. At the end the letters make a word that opens the last lock.`))), warn,
      field({ k: 'on', label: 'Use a final lock', type: 'toggle', redraw: true, help: 'Off = the hunt ends after the last puzzle.' }, f), f.on ? [field({ k: 'words', label: `Final words (${plural(n, 'letter')} each)`, type: 'textarea', rows: 2, placeholder: 'Leave empty and the tool chooses', help: `You have ${plural(n, 'puzzle')}, so the word needs ${plural(n, 'letter')}. Write several and teams get different ones.` }, f), qrFields(f, true)] : null];
  }
  function lookForm() {
    const base = { words: themeOf({ ...d, words: {} }).words }, t = themeOf(d), c = t.colors;
    const color = (k, label) => h('label.color', h('input', { type: 'color', value: c[k], oninput: e => { d.colors[k] = e.target.value; preview(); drawContrast(); }, onchange: () => changed() }), h('span', label));
    const note = h('p.soft'); const drawContrast = () => { const x = themeOf(d).colors, bad = contrast(x.text, x.panel) < 4.5 ? 'The text is hard to read on the card colour.' : contrast(x.onAccent, x.accent) < 4 ? 'The text on the buttons is hard to read.' : contrast(x.text, x.bg) < 4.5 ? 'The text is hard to read on the background.' : ''; note.textContent = bad; note.hidden = !bad; };
    drawContrast(); const W = [['intro', 'Opening story', 'textarea'], ['finish', 'Big words at the end', 'text'], ['win', 'Message to the winners', 'textarea'], ['gate', 'When the next puzzle is locked', 'text']];
    return [h('div.form-head', h('i', icon('spark', 24)), h('div', h('h2', 'Theme and story'), h('p.dim', 'The theme changes phones, the big screen and the printed cards together.'))), warn,
      h('div.themes', THEMES.map(x => themeCard(x, x.id === d.themeId, () => swap(() => { d.themeId = x.id; d.colors = {}; changed(true); })))), h('div.two', field({ k: 'subject', label: 'Subject', type: 'text', placeholder: 'Biology, 3A', max: 40 }, d), field({ k: 'lang', label: 'Language for students', type: 'select', options: LANGS, help: 'Phones, big screen and printed sheets. Write your own questions in the same language.' }, d, () => changed(true))),
      h('details', { open: Object.keys(d.colors).length > 0 }, h('summary', 'Change the colours'), h('div.colors', color('bg', 'Background'), color('panel', 'Card'), color('text', 'Text'), color('dim', 'Quiet text'), color('accent', 'Buttons'), color('onAccent', 'Text on buttons'), color('second', 'Highlight')), note, h('button.btn.ghost.small', { type: 'button', onclick: () => { d.colors = {}; changed(true); } }, 'Back to the theme colours')),
      h('details', { open: Object.keys(d.words).length > 0 }, h('summary', 'Change the story and words'), W.map(([k, label, type]) => field({ k, label, type, rows: 2, placeholder: base.words[k] }, d.words)))];
  }
  function rulesForm() {
    const s = d.settings;
    return [h('div.form-head', h('i', icon('team', 24)), h('div', h('h2', 'Teams and rules'), h('p.dim', `You can add teams later, even while the game is running. Rough plan for this hunt: ${estimate(d).join(' to ')} minutes.`))), warn,
      h('div.two', field({ k: 'teams', label: 'Number of teams', type: 'number', min: 1, max: LIMITS.teams }, s), field({ k: 'teamSize', label: 'Players in a team', type: 'number', min: 1, max: 8, help: 'Three works best with one phone.' }, s)),
      h('fieldset', h('legend', 'When does the time start?'), h('div.choice', [['together', 'Everyone together', 'You press start. Best for one lesson or an evening.'], ['own', 'Each team on its own', 'The clock starts when a team joins. Best for a whole day with breaks.']].map(([v, a, b]) => h('label', { class: s.clock === v ? 'on' : '' }, h('input', { type: 'radio', name: 'clock', checked: s.clock === v, onchange: () => { s.clock = v; changed(true); } }), h('b', a), h('small', b))))),
      h('div.two', field({ k: 'limitMin', label: 'Time limit in minutes', type: 'number', min: 0, max: 600, help: '0 = no limit' }, s), field({ k: 'penalty', label: 'Minutes added for a hint', type: 'number', min: 0, max: 30 }, s)),
      h('div.two', field({ k: 'lockEvery', label: 'Wrong answers before a break', type: 'number', min: 0, max: 10, help: '0 = teams may guess without a break' }, s), field({ k: 'lockSec', label: 'Length of the break in seconds', type: 'number', min: 5, max: 300 }, s)),
      field({ k: 'mixed', label: 'Teams start at different places', type: 'toggle', help: 'Each team gets the puzzles in a different order, so they do not queue or follow each other.' }, s), field({ k: 'paper', label: 'Key letters only on paper', type: 'toggle', help: 'The phone shows each key letter once. Teams must write it down.' }, s), field({ k: 'reward', label: 'Free hint for careful teams', type: 'toggle', help: 'Three puzzles without a wrong answer earn one free hint. It rewards thinking, not guessing.' }, s),
      field({ k: 'on', label: 'Hide a golden card', type: 'toggle', redraw: true, help: 'One extra QR card, hidden anywhere. Every team that finds it saves some minutes.' }, d.bonus), d.bonus.on ? h('div.two', field({ k: 'place', label: 'Where will you hide it?', type: 'text', placeholder: 'Behind the plant on the second floor' }, d.bonus), field({ k: 'minutes', label: 'Minutes saved', type: 'number', min: 1, max: 15 }, d.bonus)) : null,
      field({ k: 'survey', label: 'Ask for a rating at the end', type: 'toggle', help: 'From 1 to 10, with a short comment. Only you see it.' }, s)];
  }

  // ---------- right: the phone ----------
  function preview() {
    setLang(d.lang); const t = themeOf(d), w = t.words, body = h('div.p-main'), phone = dress(h('div.phone-app.mini', h('div.phone-in', h('header.p-head', h('div.p-top', h('div.p-title', at === 'look' ? d.title || 'Your hunt' : 'Team Fox'), h('div.p-clock', d.settings.limitMin ? `${d.settings.limitMin}:00` : '0:00'))), body)), t);
    let answer = '', gateWord = '';
    if (at === 'look' || at === 'rules') fill(body, h('section.intro', h('h1', d.title || 'Your hunt'), h('p', w.intro)), h('div.card', h('h2', translator(d.lang)('New team')), h('label.field', h('span', translator(d.lang)('Team name (everyone will see it)')), h('input.answer', { readOnly: true, tabIndex: -1 })), h('button.btn.wide', { tabIndex: -1 }, translator(d.lang)('Join as a new team'))));
    else {
      const s = at === 'final' ? d.final : d.stops[at];
      if (at === 'final' && !d.final.on) fill(body, h('div.card.center.end', h('h1', w.finish), h('p', w.win)));
      else {
        const hard = problems(d).some(p => p.at === at && !p.soft && !/clue|QR/.test(p.msg)); let doc = null;
        if (!hard) try { if (at === 'final') { const others = problems(d).some(p => typeof p.at === 'number' && !p.soft && !/clue|QR/.test(p.msg)); if (!others) { const b = buildTeam(d, team, 'preview'); doc = b.docs['s' + d.stops.length]; answer = b.sheet.at(-1).answer; } } else { const p = puzzleById(s.type), m = p.make(s.cfg, ctxFor(d, s, team, 'preview')); doc = { ...m, blocks: [...m.blocks, ...sheetNote(s, translator(d.lang))], title: s.title || p.name, story: s.story }; answer = m.shown; } } catch { /* the form already says what is wrong */ }
        fill(body, s.qr && h('div.card.gate', h('div.seal', icon('lock', 26)), h('h1', w.gate), h('p.riddle', s.riddle || 'Your clue will be here.')), doc ? h('article.card', h('h1', doc.title), doc.story && h('p.story', doc.story), drawBlocks(doc.blocks, { media: m => d.media[m] }), answerBox(doc.input, () => {}, { media: m => d.media[m] }).el) : h('div.card', h('p.dim', 'Fill in the form and the puzzle appears here.')));
      }
    }
    const teamBar = answer ? h('div.ed-ans', h('p', h('b', 'Right answer: '), answer), h('button.btn.ghost.small', { onclick: () => { team = (team + 1) % 50; preview(); } }, 'See another team')) : null;
    const y = view.querySelector('.mini')?.scrollTop || 0; fill(view, h('div.device', phone), teamBar); phone.scrollTop = y;
  }

  async function notReady(bad) {
    const names = { look: 'Theme and story', stops: 'Puzzles', rules: 'Teams and rules', final: 'Final lock' };
    const k = await dialog({ title: 'Almost ready', body: done => h('div', h('p', 'Finish these first:'), h('ul.todo', bad.map(p => h('li', h('button', { onclick: () => done(p) }, h('b', names[p.at] || stopName(d.stops[p.at], p.at)), ' ', p.msg))))), buttons: [['Close', undefined]] });
    if (k) { at = k.at === 'stops' ? 'look' : k.at; drawRoute(); drawForm(); preview(); if (k.at === 'stops') addPuzzle(); if (k.msg.includes('name')) title.focus(); }
  }
  async function launch() {
    const s = d.settings, soft = problems(d).filter(p => p.soft);
    const ok = await dialog({ title: 'Launch a game', body: h('div', h('p', `This makes a new game with ${plural(s.teams, 'team')}. Every team gets its own passwords. Your hunt stays here, so you can launch it again for another class with the same printed cards.`), soft.length ? h('ul.softlist', [...new Set(soft.map(p => p.msg))].slice(0, 3).map(x => h('li', x))) : null), buttons: [['Not yet', false], ['Launch', true]] });
    if (!ok) return; const wait = dialog({ title: 'Making the game…', body: 'This takes a few seconds.', buttons: [] });
    try { const h1 = await api.launch(d); app.go(`#/game/${h1}`); } catch (e) { console.error(e); toast('The game was not made. Check your internet and try again.', 'bad'); } document.querySelectorAll('dialog').forEach(x => x.close?.()); await wait;
  }
  drawRoute(); drawForm(); preview(); if (!d.title) title.focus();
}
