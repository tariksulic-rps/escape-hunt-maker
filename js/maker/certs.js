// CERTIFICATES: two on one A4 page, in the theme of the hunt, ready to cut and sign.
import { h, fill, toast } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { face, badge } from '../ui/faces.js';
import { dress } from '../ui/world.js';
import { ranking, usedMs, badges } from '../core/build.js';
import { duration, plural } from '../core/text.js';
import { setLang, t as tr } from '../core/lang.js';
import { SCHOOL } from '../config.js';

export async function certs(app, main, id) {
  const { api } = app, G = await api.getGame(id); if (!G) return app.go('#/');
  const X = await api.hostData(id), T = await new Promise(r => { const off = api.watchTeams(id, l => { r(l); queueMicrotask(() => off()); }); }), list = ranking(G, T), pages = h('div.pages'), count = h('b'); let only = false;
  document.body.classList.add('printing'); setLang(G.lang);
  const day = new Date(G.startAt || G.created), date = G.lang === 'bs' ? `${day.getDate()}.${day.getMonth() + 1}.${day.getFullYear()}` : day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const one = (t, i) => h('div.pc.cert', h('div.cert-in', h('div.cert-face', face(t.face, i < 3 ? 'happy' : '')), h('div', h('p.cert-top', `${tr('Certificate')} ${tr('for')}`), h('h2', t.name), h('p.cert-names', (X.crew?.[t.slot]?.members || []).join(', ')), h('p.cert-res', t.fin ? `${tr('Place {n}', { n: i + 1 })}, ${duration(usedMs(G, t, api.now()))}` : tr('{a} of {b} done', { a: t.done, b: G.total })), h('div.badges', badges(G, t, list).map(b => badge(b))), h('p.cert-foot', `${G.title}, ${date}. ${SCHOOL}`), h('p.cert-sign', ''))));
  const draw = () => { const l = (only ? list.slice(0, 3) : list).map((t, i) => [t, i]), out = []; for (let i = 0; i < l.length; i += 2) out.push(dress(h('section.sheet.two.ink', l.slice(i, i + 2).map(([t, n]) => one(t, n))), G.theme)); fill(pages, out.length ? out : h('p', 'No teams have played yet.')); count.textContent = plural(l.length, 'certificate'); };
  fill(main, h('div.pr-bar', h('a.icon', { href: `#/game/${id}`, 'aria-label': 'Back to the game' }, icon('back')), h('h1', 'Certificates'), count, h('label', h('input', { type: 'checkbox', onchange: e => { only = e.target.checked; draw(); } }), 'Only the first three'), h('button.btn', { onclick: () => { try { window.print(); } catch { toast('Printing is blocked in this window. Open the page in your browser.', 'bad'); } } }, icon('print'), 'Print')), h('p.pr-note', 'Two on one A4 page. The line at the bottom is for your signature.'), pages); draw();
}
