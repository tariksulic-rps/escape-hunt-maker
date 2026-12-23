import { h, fill, toast, confirmBox, dialog, download } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { dress } from '../ui/world.js';
import { TEMPLATES } from '../templates/index.js';
import { THEMES, themeOf } from '../themes/index.js';
import { puzzleById } from '../puzzles/index.js';
import { newDesign, fromTemplate, copyDesign, problems } from '../core/design.js';
import { plural } from '../core/text.js';
import { SINGLE } from '../data/index.js';

// A hunt drawn as its route: the line and the stops, in the hunt's own colours.
export function ticket(d, { sub, actions, onclick } = {}) {
  const t = themeOf(d), stops = [...d.stops.map(s => puzzleById(s.type)?.icon || 'flag'), ...(d.final?.on ? ['flag'] : [])];
  const face = dress(h('button.tk-face', { onclick, 'aria-label': `Open ${d.title || 'hunt without a name'}` }, h('span.tk-title', d.title || 'No name yet'), h('span.tk-line', stops.slice(0, 11).map(i => h('i', icon(i, 17))), stops.length > 11 ? h('em', `+${stops.length - 11}`) : null)), t);
  return h('article.ticket', face, h('div.tk-foot', h('span', sub), actions && h('span.row', actions)));
}

export async function home(app, main) {
  const { api } = app, [mine, shared, games] = await Promise.all([api.listDesigns(), api.listShared().catch(() => []), api.listGames()]);
  const open = async d => { await api.saveDesign(d); app.go(`#/edit/${d.id}`); };
  const full = d => api.getDesign(d.id);
  const live = games.filter(g => g.status !== 'ended' && g.status !== 'building'), past = games.filter(g => g.status === 'ended');
  const day = ms => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const file = h('input', { type: 'file', accept: '.json', hidden: true, onchange: async () => { try { const d = JSON.parse(await file.files[0].text()); if (!Array.isArray(d.stops)) throw 0; await open(copyDesign({ ...newDesign(), ...d }, d.title)); } catch { toast('This file is not a hunt. Choose a .json file saved from this tool.', 'bad'); } } });

  const menu = d => [
    h('button.icon', { title: 'Make a copy', 'aria-label': 'Make a copy', onclick: async () => { const c = copyDesign(await full(d)); await api.saveDesign(c); home(app, main); toast('Copied'); } }, icon('copy', 18)),
    !SINGLE && h('button.icon', { title: 'Save as a file', 'aria-label': 'Save as a file', onclick: async () => download(`${(d.title || 'hunt').replace(/[^\p{L}\p{N} _-]/gu, '')}.json`, JSON.stringify(await full(d), null, 1)) }, icon('down2', 18)),
    !api.demo && h('button.icon', { class: d.shared ? 'on' : '', title: d.shared ? 'Shared with colleagues. Click to stop.' : 'Share with colleagues', 'aria-label': 'Share with colleagues', 'aria-pressed': String(!!d.shared), onclick: async () => { const f = await full(d); f.shared = !d.shared; await api.saveDesign(f); toast(f.shared ? 'Colleagues can now copy this hunt' : 'No longer shared'); home(app, main); } }, icon('share', 18)),
    h('button.icon', { title: 'Delete', 'aria-label': 'Delete', onclick: async () => { if (await confirmBox('Delete this hunt?', `"${d.title || 'No name yet'}" will be gone for good. Games you already played with it stay.`, 'Delete', true)) { await api.deleteDesign(d.id); home(app, main); } } }, icon('trash', 18))];

  fill(main, h('div.home',
    live.length ? h('section', h('h2', 'Running now'), h('div.livegames', live.map(g => dress(h('a.lg', { href: `#/game/${g.id}` }, h('b', g.title), h('span', g.status === 'lobby' ? 'Waiting for teams' : 'Playing'), h('span.lg-code', g.id)), g.theme)))) : null,
    h('section', h('div.sec-head', h('h1', mine.length ? 'My hunts' : 'Make your first hunt'), h('div.row', !SINGLE && h('button.btn.ghost', { onclick: () => file.click() }, 'Open a file'), h('button.btn', { onclick: () => fresh() }, icon('plus'), 'New hunt')), file),
      mine.length ? h('div.tickets', mine.map(d => { const n = problems(d).filter(p => !p.soft).length; return ticket(d, { sub: n ? `${plural(n, 'thing')} to finish` : `Ready, ${plural(d.stops.length, 'puzzle')}`, actions: menu(d), onclick: () => app.go(`#/edit/${d.id}`) }); }))
        : h('p.lead', 'Pick a ready-made hunt below and change what you like, or start with an empty one.')),
    h('section', h('h2', 'Ready-made hunts'), h('p.dim', 'They work as they are. Change the places, the questions and the look, then print.'),
      h('div.tickets', TEMPLATES.map(t => { const d = fromTemplate(t); return h('div', ticket(d, { sub: `${t.subject}, about ${t.settings.limitMin || 60} min`, onclick: () => open(fromTemplate(t)), actions: h('button.btn.small', { onclick: () => open(fromTemplate(t)) }, 'Use this') }), h('p.tk-blurb', t.blurb)); }))),
    shared.length ? h('section', h('h2', 'From colleagues'), h('div.tickets', shared.map(d => ticket(d, { sub: `${d.subject || 'Any subject'}, by ${d.ownerName}`, onclick: () => take(d), actions: h('button.btn.small', { onclick: () => take(d) }, 'Copy to mine') })))) : null,
    past.length ? h('section', h('h2', 'Finished games'), h('table.plain', h('tbody', past.map(g => h('tr', h('td', h('a', { href: `#/game/${g.id}` }, g.title)), h('td', day(g.startAt || g.created)), h('td', g.id), h('td.right', h('button.icon', { title: 'Delete game', 'aria-label': `Delete game ${g.id}`, onclick: async () => { if (await confirmBox('Delete this game?', 'Results, team names and answers will be gone for good. The hunt itself stays.', 'Delete', true)) { await api.deleteGame(g.id); home(app, main); } } }, icon('trash', 18)))))))) : null));
  async function take(d) { open(copyDesign(await full(d), d.title)); }
  async function fresh() {
    const id = await dialog({ title: 'Choose a theme', wide: true, buttons: [], body: done => h('div.themes', THEMES.map(t => themeCard(t, false, () => done(t.id)))) });
    if (id) open(newDesign({ themeId: id }));
  }
}
export function themeCard(t, on, onclick) {
  return dress(h('button.theme', { type: 'button', class: on ? 'on' : '', 'aria-pressed': String(!!on), onclick }, h('b', t.name), h('span', t.tag), h('small', t.fits)), t);
}
