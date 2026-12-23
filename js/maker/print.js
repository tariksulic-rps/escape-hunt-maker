import { h, fill, toast } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { dress } from '../ui/world.js';
import { qrSvg } from '../core/qr.js';
import { stations, materials } from '../core/build.js';
import { themeOf, stopName, problems, upgrade } from '../core/design.js';
import { links, DEMO, SINGLE } from '../data/index.js';
import { plural } from '../core/text.js';
import { translator } from '../core/lang.js';

export async function print(app, main, id) {
  const saved = await app.api.getDesign(id); if (!saved) return app.go('#/'); const d = upgrade(saved), t = translator(d.lang);
  const broken = problems(d).filter(p => typeof p.at === 'number' && !p.soft && !/clue|QR/.test(p.msg)).map(p => p.at);
  const good = { ...d, stops: d.stops.map((s, i) => (broken.includes(i) ? { ...s, type: 'none' } : s)) };
  const theme = themeOf(d), st = stations(d), mats = materials(good), pages = h('div.pages'), show = { list: true, cards: true, mats: true }; let ink = true;
  document.body.classList.add('printing');
  const half = m => m.kind === 'letter' || m.kind === 'judge';
  const pairs = list => { const o = []; for (let i = 0; i < list.length; i += 2) o.push(list.slice(i, i + 2)); return o; };
  const sheet = (cls, ...k) => dress(h('section.sheet', { class: `${cls} ${ink ? 'ink' : ''}` }, k), theme);
  const card = s => h('div.pc.station', qrSvg(links.station(s.code)), h('div', h('h2', d.title), h('p', t('Scan me with your phone camera when your clue leads you here.')), h('p.code', s.code), h('p.hang', `Hang here: ${s.place || '__________________'}`)));
  const mat = m => ({
    key: () => h('div.pc.full', h('h2', t('Cipher key')), h('p', t(m.text)), [0, 13].map(o => h('table.key', h('tr', m.top.slice(o, o + 13).map(x => h('td', x))), h('tr', m.bottom.slice(o, o + 13).map(x => h('td', x)))))),
    morse: () => h('div.pc.full', h('h2', t('Morse alphabet')), h('p', t('Short flash = dot. Long flash = dash.')), h('div.morse', Object.entries(m.map).map(([k, v]) => h('span', h('b', k), h('i', [...v].map(c => h('u', { class: c === '-' ? 'dash' : '' }))))))),
    lines: () => h('div.pc.full', h('h2', t(m.title)), h('ol.lines', m.lines.map(l => h('li', l)))),
    letter: () => h('div.pc.letter', h('b', m.letter), h('span', m.label)), judge: () => h('div.pc.judge', h('h2', 'For the judge'), h('p', m.task), h('p', 'If the team did it well, give them this code:'), h('p.code', m.code), h('p.hang', 'Do not leave this card where students can see it.'))
  }[m.kind]());

  function draw() {
    const out = [];
    if (show.list) out.push(sheet('list', h('h1', d.title || 'Your hunt'), h('p', `${plural(d.settings.teams, 'team')}, ${d.settings.clock === 'own' ? 'each team has its own clock' : 'everyone starts together'}${d.settings.limitMin ? `, ${d.settings.limitMin} minutes` : ''}. Tick each line when it hangs on the wall.`),
      h('table', h('thead', h('tr', ['', 'Puzzle', 'Place', 'Hang there', 'Clue for students'].map(x => h('th', x)))), h('tbody', [...d.stops.map((s, i) => { const n = materials(good).filter(m => m.stop === i), what = [s.qr && `QR card ${s.code}`, n.length && ({ key: 'Cipher key', morse: 'Morse alphabet', lines: 'The text', letter: `${n.length} letter cards`, judge: 'Nothing. Give the judge card to the helper' })[n[0].kind]].filter(Boolean); return [stopName(s, i), s.place || s.cfg?.area || '', what.join(' + ') || 'Nothing', s.qr ? s.riddle : 'Opens by itself']; }), ...(d.final.on ? [['The final lock', d.final.place, d.final.qr ? `QR card ${d.final.code}` : 'Nothing', d.final.qr ? d.final.riddle : 'Opens by itself']] : []), ...(d.bonus.on ? [['Golden card', d.bonus.place, `Golden QR card ${d.bonus.code}`, 'No clue. Teams only know that it exists']] : [])].map(r => h('tr', h('td.box'), r.map(x => h('td', x)))))),
      h('h3', 'On the day'), h('ol', h('li', 'Hang the cards. Scan one with your phone to check the link.'), h('li', 'Launch the game and open the big screen.'), h('li', 'Teams scan the code on the big screen and choose a name.'), h('li', d.settings.clock === 'own' ? 'Their clock starts by itself.' : 'Press start when everybody is in.')), h('p.dim', 'Teams have different passwords. During the game you find them on the game page under Answers.')));
    if (show.cards) pairs(st).forEach(p => out.push(sheet('two', p.map(card))));
    if (show.cards && d.bonus.on) out.push(sheet('two', h('div.pc.station.gold', qrSvg(links.station(d.bonus.code)), h('div', h('h2', t('You found the golden card!')), h('p', t('Scan it. It takes {n} minutes off your time. Then hide it again in the same place.', { n: d.bonus.minutes })), h('p.code', d.bonus.code), h('p.hang', `Hide here: ${d.bonus.place || '__________________'}`)))));
    if (show.mats) { mats.filter(m => !half(m)).forEach(m => out.push(sheet('one', mat(m)))); const kinds = ['judge', 'letter']; kinds.forEach(k => pairs(mats.filter(m => m.kind === k)).forEach(p => out.push(sheet('two', p.map(mat))))); }
    fill(pages, out); count.textContent = plural(out.length, 'page');
  }
  const count = h('b'), box = (k, label) => h('label', h('input', { type: 'checkbox', checked: show[k], onchange: e => { show[k] = e.target.checked; draw(); } }), label);
  fill(main, h('div.pr-bar', h('a.icon', { href: `#/edit/${d.id}`, 'aria-label': 'Back to the hunt' }, icon('back')), h('h1', 'Print'), count, box('list', 'Your checklist'), box('cards', 'QR cards'), mats.length ? box('mats', 'Puzzle sheets') : null, h('label', h('input', { type: 'checkbox', checked: !ink, onchange: e => { ink = !e.target.checked; draw(); } }), 'Theme colours (more ink)'), !SINGLE && h('button.btn', { onclick: () => { try { window.print(); } catch { toast('Printing is blocked in this window. Open the page in your browser.', 'bad'); } } }, icon('print'), 'Print')),
    DEMO ? h('p.pr-note', 'Demo mode: these cards are for practice. Print the real ones after the site is connected, because the QR codes contain the address of the site.') : h('p.pr-note', 'A4, one side. The same cards work every time you launch this hunt. Print again only if you change a puzzle, the title or a place.'), broken.length ? h('p.pr-note.bad', `${plural(broken.length, 'puzzle')} not finished yet, so its sheets are missing.`) : null, pages);
  draw();
}
