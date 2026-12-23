// TRY IT: play your own hunt on a pretend phone next to a pretend big screen. Nothing is saved.
import { h, fill, toast } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { localBackend } from '../data/local.js';
import { mountPhone } from '../play/app.js';
import { mountTv } from '../tv/app.js';
import { upgrade } from '../core/design.js';

export async function test(app, main, id) {
  const saved = await app.api.getDesign(id); if (!saved) return app.go('#/'); const d = upgrade(saved);
  const store = 'escape-hunt-test', host = localBackend({ device: 'host', store }), me = localBackend({ device: 'p' + Date.now(), store });
  for (const g of await host.listGames()) await host.deleteGame(g.id);
  const game = await host.launch({ ...d, settings: { ...d.settings, teams: Math.max(4, Math.min(d.settings.teams, 8)), lockSec: 5 } });
  const phone = h('div.t-phone'), tv = h('div.t-tv'), help = h('div.t-help'), rivals = []; let bots = 0, alive = true, shown = '';
  fill(main, h('div.ed-top', h('a.icon', { href: `#/edit/${d.id}`, 'aria-label': 'Back to the hunt' }, icon('back')), h('h1', `Try "${d.title}"`), h('p.dim', 'Only a test. Nobody else sees it.')), h('div.t-grid', h('div', phone), h('div', tv, help)));
  const screen = mountTv(tv, { api: host, game, quiet: true }); let ph;
  const pid = 'test' + Date.now(); ph = mountPhone(phone, { api: me, game, id: pid });
  const info = async () => { const data = await host.hostData(game), slot = await me.myTeam(game); return { ...data, slot, g: await host.getGame(game) }; };
  let G = await host.getGame(game), T = [];
  const draw = async () => {
    const x = await info(), t = T.find(q => q.slot === x.slot); if (!alive) return; const step = t && !t.fin ? x.keys[t.slot].sheet[t.done] : null, live = G.status === 'live', photo = step && d.stops.find(s => s.id === step.stop)?.type === 'photo';
    const now = [G.status, bots, t?.done, t?.open, t?.fin, t?.name, t?.bonus].join('|'); if (now === shown) return; shown = now;      // do not move buttons while somebody clicks them
    const again = () => app.go(`#/test/${d.id}`);
    fill(help, h('h2', 'Helper'), !t?.name ? h('p', 'Write a team name on the phone and join, like your students will.') : G.status === 'lobby' ? h('p', 'You are in. Now be the teacher and press start.') : G.status === 'ended' ? h('p', 'This is what everybody sees at the end. Your own page also shows the results.') : t.fin ? h('p', 'You escaped. Press end to see the winners\' screen.') : step && t.open < t.done ? h('p', 'Your team must find a QR card', step.place ? h('span', ': ', h('b', step.place)) : null, '.') : step ? photo ? h('p', 'Take a photo on the phone, or let me approve it for you. In a real game the photo arrives on your page.') : h('p', 'The right answer is ', h('b', step.answer), '.') : null,
      h('div.row', G.status === 'lobby' ? h('button.btn', { onclick: () => host.startGame(game) }, 'Start the game') : null, live && step && t.open < t.done ? h('button.btn', { onclick: () => ph.scan(x.keys[t.slot].g[t.done]) }, 'Scan the right card') : null,
        live && step && t.open === t.done ? h('button.btn', { onclick: () => (photo ? host.hostSolve(game, t.slot) : ph.answer(x.keys[t.slot].a[t.done][0])) }, photo ? 'Approve the photo' : 'Solve it for me') : null,
        live && d.bonus.on && !t?.bonus && t?.name ? h('button.btn.ghost', { onclick: () => ph.scan(d.bonus.code) }, 'Find the golden card') : null, bots < 3 ? h('button.btn.ghost', { onclick: rival }, 'Add a rival team') : null, live ? h('button.btn.ghost', { onclick: () => host.updateGame(game, { status: 'ended' }) }, 'End the game') : null, h('button.btn.ghost', { onclick: again }, 'Start over')));
  };
  // a rival plays by itself, so you can see the race on the big screen
  async function rival() {
    const n = bots++, api = localBackend({ device: 'bot' + n, store }); let slot; try { slot = await api.claim(game, ['Team Owl', 'Night Shift', 'The Compass'][n], ['Bot'], [1, 6, 7][n]); } catch { return toast('All teams are taken.'); }
    const run = setInterval(async () => { const x = await info().catch(() => null); if (!x) return; const t = (await new Promise(r => { const off = host.watchTeams(game, l => { r(l); queueMicrotask(() => off()); }); }))[slot]; if (x.g.status !== 'live' || t.fin || Math.random() < .35) return;
      try { if (t.open < t.done) await api.scan(game, slot, x.keys[slot].g[t.done]); else await api.guess(game, slot, t.done, x.keys[slot].a[t.done][0], 'bot'); } catch { /* next time */ } }, 2600 + n * 700); rivals.push(run); draw();
  }
  const offs = [host.watchGame(game, g => { if (g) { G = g; draw(); } }), host.watchTeams(game, t => { T = t; draw(); })];
  app.leave = async () => { alive = false; offs.forEach(f => f()); rivals.forEach(clearInterval); screen.stop(); ph.stop(); await host.deleteGame(game).catch(() => {}); };
}
