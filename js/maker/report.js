// RESULTS: ranking, how hard each puzzle was, and things worth a second look. Everything comes from the game's own log.
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { ranking, usedMs, hintMs, badges } from '../core/build.js';
import { duration, plural, normalise } from '../core/text.js';
import { badge } from '../ui/faces.js';
import { setLang } from '../core/lang.js';

export function analyse(G, T, X) {
  const names = Object.fromEntries(T.map(t => [t.slot, t.name])), by = {}, solves = [];
  for (const e of X?.log || []) (by[e.t] ||= []).push(e);
  for (const [slot, ev] of Object.entries(by)) {
    if (!names[slot]) continue; const t = T.find(x => x.slot === Number(slot)); let from = (G.clock === 'own' ? t.start : G.startAt) || ev[0].at, wrong = 0, hint = 0;
    for (const e of ev.sort((a, b) => a.at - b.at)) {
      if (e.what === 'scan') from = e.at; if (e.what === 'wrong') wrong++; if (e.what === 'hint') hint++;
      if (e.what === 'solve') { const s = X.keys[slot]?.sheet[e.k]; if (s) solves.push({ slot: Number(slot), team: names[slot], stop: s.stop, title: s.title, ms: e.at - from, wrong, hint }); from = e.at; wrong = 0; hint = 0; }
    }
  }
  const wrongOf = slot => (by[slot] || []).filter(e => e.what === 'wrong').length;
  const stops = []; for (const s of solves) { let x = stops.find(q => q.stop === s.stop); if (!x) stops.push(x = { stop: s.stop, title: s.title, times: [], wrong: 0, hints: 0 }); x.times.push(s.ms); x.wrong += s.wrong; x.hints += s.hint; }
  stops.forEach(x => { x.times.sort((a, b) => a - b); x.median = x.times[x.times.length >> 1]; });
  const typeOf = id => X?.design?.stops.find(s => s.id === id)?.type;
  // much faster than everybody else, without a mistake: not proof of anything, only a reason to ask
  const fast = solves.filter(s => { const m = stops.find(x => x.stop === s.stop); return !['judge', 'photo'].includes(typeOf(s.stop)) && s.stop !== 'final' && s.ms < 25000 && !s.wrong && m.times.length > 2 && s.ms < m.median / 3; });
  // what students really typed: the most common wrong answers show what they misunderstand
  const TYPED = ['question', 'number', 'listen', 'wordsearch', 'trace', 'cipher', 'shift', 'morse', 'coords', 'cards'], typed = {};
  for (const e of X?.log || []) if (e.what === 'wrong' && e.text) { const s = X.keys[e.t]?.sheet[e.k]; if (!s || !TYPED.includes(typeOf(s.stop))) continue; const x = (typed[s.stop] ||= { title: s.title, all: {} }), k = `${s.answer}\u0000${normalise(e.text)}`; (x.all[k] ||= { text: e.text, answer: s.answer, n: 0 }).n++; }
  const mistakes = Object.values(typed).map(x => ({ title: x.title, list: Object.values(x.all).sort((a, b) => b.n - a.n).slice(0, 5) }));
  return { mistakes, stops: stops.sort((a, b) => b.median - a.median), fast, wrongOf };
}
export function report(G, T, X, { download, now, certs }) {
  setLang('en');
  const list = ranking(G, T); if (!list.length) return h('div.empty.small', h('h2', 'No results yet'), h('p', 'They appear here as soon as teams play.'));
  const a = analyse(G, T, X), max = Math.max(...a.stops.map(s => s.median), 1), fb = Object.entries(X?.feedback || {}).filter(([k]) => T.find(t => String(t.slot) === k)?.name), avg = fb.reduce((s, [, f]) => s + f.rating, 0) / (fb.length || 1);
  const csv = () => { const q = v => { let s = String(v ?? ''); if (/^[=+@-]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }; download(`${G.title.replace(/[^\p{L}\p{N} _-]/gu, '')} ${G.id}.csv`, '\ufeff' + [['Rank', 'Team', 'Players', 'Solved', 'Of', 'Finished', 'Time', 'Minutes for hints', 'Hints', 'Wrong answers', 'Rating', 'Comment'], ...list.map((t, i) => [i + 1, t.name, (X?.crew?.[t.slot]?.members || []).join(', '), t.done, G.total, t.fin ? 'yes' : 'no', duration(usedMs(G, t, now)), hintMs(G, t) / 60000, t.hints.length, a.wrongOf(t.slot), X?.feedback?.[t.slot]?.rating ?? '', X?.feedback?.[t.slot]?.text ?? ''])].map(r => r.map(q).join(';')).join('\r\n'), 'text/csv'); };
  return h('div.report', h('section', h('div.sec-head', h('h2', 'Ranking'), h('div.row', h('button.btn.ghost.small', { onclick: certs }, icon('award', 18), 'Certificates'), h('button.btn.ghost.small', { onclick: csv }, icon('down2', 18), 'Save for Excel'))),
    h('table.teams', h('thead', h('tr', ['', 'Team', 'Solved', 'Time', 'Hints', 'Wrong'].map(x => h('th', x)))), h('tbody', list.map((t, i) => h('tr', h('td', i + 1), h('td', h('b', t.name), h('small', (X?.crew?.[t.slot]?.members || []).join(', ')), h('span.mini-badges', badges(G, t, list).map(b => badge(b)))), h('td', `${t.done} of ${G.total}`), h('td', duration(usedMs(G, t, now))), h('td', t.hints.length), h('td', a.wrongOf(t.slot))))))),
    a.stops.length ? h('section', h('h2', 'Which puzzle took the longest'), h('p.dim', 'The middle time of all teams that solved it. Long bars with many wrong answers show what to repeat in class.'), h('table.hard', h('tbody', a.stops.map(s => h('tr', h('td', s.title), h('td.barcell', h('i', { style: { '--w': s.median / max } }), h('span', duration(s.median))), h('td', plural(s.wrong, 'wrong answer')), h('td', plural(s.hints, 'hint'))))))) : null,
    a.mistakes.length ? h('section', h('h2', 'Common wrong answers'), h('p.dim', 'What students typed, with the right answer next to it. A good start for the next lesson.'), h('div.mistakes', a.mistakes.map(m => h('div', h('h3', m.title), h('ul', m.list.map(x => h('li', h('s', x.text), h('span', ' right: ', h('b', x.answer)), x.n > 1 ? h('em', `${x.n} times`) : null))))))) : null,
    a.fast.length ? h('section', h('h2', 'Worth a question'), h('p.dim', 'Much faster than the others and without a mistake. That can be luck or talent. Ask the team to explain how they did it.'), h('ul', a.fast.slice(0, 12).map(f => h('li', h('b', f.team), `: ${f.title} in ${duration(f.ms)}`)))) : null,
    fb.length ? h('section', h('h2', `What teams said (${avg.toFixed(1)} of 10)`), h('ul.said', fb.map(([k, f]) => h('li', h('b', `${T.find(t => String(t.slot) === k)?.name}, ${f.rating} of 10`), f.text && h('p', f.text))))) : null);
}
