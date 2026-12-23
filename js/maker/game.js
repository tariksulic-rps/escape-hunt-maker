// RUNNING A GAME: start, watch, help teams, and read the results afterwards.
import { h, fill, toast, confirmBox, dialog, copy, download } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { face } from '../ui/faces.js';
import { qrSvg } from '../core/qr.js';
import { links } from '../data/index.js';
import { ranking, usedMs } from '../core/build.js';
import { teamCode } from '../data/util.js';
import { duration, plural, clean } from '../core/text.js';
import { report } from './report.js';

export async function game(app, main, id) {
  const { api } = app; let G = await api.getGame(id), T = [], X = null, P = [], tab = 'race', last = '';
  if (!G) return fill(main, h('div.empty', h('h1', 'This game does not exist'), h('p', 'It was deleted or never finished loading.'), h('a.btn', { href: '#/' }, 'Back to my hunts')));
  const top = h('div.g-top'), tabs = h('nav.tabs'), inbox = h('div.inbox', { 'aria-live': 'polite' }), body = h('div.g-body'); fill(main, h('div.game', top, inbox, tabs, body));
  const load = async () => { X = await api.hostData(id); };
  await load().catch(() => {});
  const run = (f, ok) => async () => { try { await f(); if (ok) toast(ok); } catch (e) { console.error(e); toast('That did not work. Check your internet and try again.', 'bad'); } };
  const inGame = () => T.filter(t => t.name);

  function drawTop() {
    const st = G.status, own = G.clock === 'own', left = G.endAt ? G.endAt - api.now() : 0;
    const label = st === 'lobby' ? `${plural(inGame().length, 'team')} in. Press start when everybody is ready.` : st === 'live' ? (G.endAt ? (left > 0 ? `${duration(left)} left` : 'Time is up. End the game to show the winners.') : own ? 'Teams can join and play' : `Playing for ${duration(Math.max(0, api.now() - G.startAt - (G.pauses || []).reduce((s, p) => s + p.b - p.a, 0)))}`) : st === 'paused' ? 'Paused. The clock is stopped and teams cannot answer.' : 'Finished';
    const key = [st, G.endAt, inGame().length].join(); const status = top.querySelector('.g-status'); if (status && key === last) { status.textContent = label; return; } last = key;
    fill(top, h('div.g-info', h('a.icon', { href: '#/', 'aria-label': 'Back to my hunts' }, icon('back')), h('div', h('h1', G.title), h('p.g-status', label))),
      h('div.row', st === 'lobby' ? h('button.btn.big', { onclick: async () => { if (inGame().length || await confirmBox('Start without teams?', 'Nobody has joined yet. Teams can still join after the start.', 'Start')) run(() => api.startGame(id))(); } }, icon('play'), 'Start') : null,
        st === 'live' && G.endAt ? h('button.btn.ghost', { onclick: run(() => api.updateGame(id, { endAt: Math.max(G.endAt, api.now()) + 300000 }), '5 minutes added') }, '+5 minutes') : null,
        st === 'live' ? h('button.btn.ghost', { onclick: run(() => api.pauseGame(id)) }, icon('pause'), 'Pause') : null, st === 'paused' ? h('button.btn', { onclick: run(() => api.resumeGame(id)) }, icon('play'), 'Continue') : null,
        st !== 'ended' ? h('button.btn.ghost', { onclick: message }, icon('megaphone'), 'Message') : null,
        st === 'live' || st === 'paused' ? h('button.btn', { onclick: async () => { if (await confirmBox('End the game?', 'Teams cannot answer any more and the big screen shows the winners.', 'End the game')) run(async () => { if (G.status === 'paused') await api.resumeGame(id); await api.updateGame(id, { status: 'ended' }); })(); } }, icon('stop'), 'End') : null,
        st === 'ended' ? h('button.btn.ghost', { onclick: async () => { if (await confirmBox('Open the game again?', 'Teams can continue where they stopped. If there was a time limit, they get 10 more minutes.', 'Open again')) run(() => api.updateGame(id, { status: 'live', ...(G.endAt ? { endAt: api.now() + 600000 } : {}) }))(); } }, 'Open again') : null,
        h('a.btn.ghost', { href: links.tv(id), target: '_blank', rel: 'noopener' }, icon('tv'), 'Big screen')));
  }
  // one line to every phone and the big screen
  async function message() {
    const f = h('input.answer', { maxLength: 140, 'aria-label': 'Message', placeholder: 'Come back to the classroom, please' }), quick = ['Come back to the classroom, please.', '10 minutes left!', 'Please be quiet, others have a lesson.', 'Look at the big screen.', ...(G.lang === 'bs' ? ['Vratite se u učionicu, molim vas.', 'Još 10 minuta!', 'Molim vas tiho, drugi imaju čas.'] : [])];
    if (await dialog({ title: 'Message to all teams', body: h('div', f, h('div.row.quick', quick.map(q => h('button.btn.ghost.small', { type: 'button', onclick: () => { f.value = q; f.focus(); } }, q)))), buttons: [['Cancel', false], ['Send', true]] }) && clean(f.value, 140)) run(() => api.updateGame(id, { say: { text: clean(f.value, 140), at: api.now() } }), 'Sent to all phones')();
  }
  // photos that wait for an answer
  function drawInbox() {
    const wait = P.filter(p => p.state === 'new' && T.find(t => t.slot === p.t && t.done === p.k)); const key = wait.map(p => `${p.t}.${p.k}.${p.at}`).join(); if (key === inbox.dataset.key) return; inbox.dataset.key = key;
    fill(inbox, wait.map(p => { const t = T.find(x => x.slot === p.t), s = X?.keys?.[p.t]?.sheet[p.k]; return h('article', h('button.pic', { type: 'button', 'aria-label': 'See it bigger', onclick: () => dialog({ title: `${t.name}: ${s?.title || 'Photo'}`, wide: true, body: h('img.full-photo', { src: safe(p.src), alt: 'Photo from the team' }), buttons: [['Close', true]] }) }, h('img', { src: safe(p.src), alt: '' })), h('div', h('b', t.name), h('small', s?.title || 'Photo mission'), h('div.row', h('button.btn.small', { onclick: run(() => api.hostSolve(id, p.t), 'Approved') }, icon('check', 18), 'Approve'), h('button.btn.ghost.small', { onclick: run(() => api.askPhotoAgain(id, p.t, p.k), 'The team will take a new photo') }, 'Ask again')))); }));
  }
  const safe = src => (String(src).startsWith('data:image/jpeg;base64,') ? src : '');
  function drawTabs() { fill(tabs, [['race', 'Race'], ['answers', 'Answers'], ['results', 'Results']].map(([k, l]) => h('button', { class: tab === k ? 'on' : '', 'aria-current': tab === k ? 'page' : undefined, onclick: async () => { tab = k; drawTabs(); if (k !== 'race') { fill(body, h('p.dim', 'Loading…')); await load().catch(() => {}); } draw(); } }, l))); }
  function draw() { ({ race, answers, results })[tab](); }

  function race() {
    const list = [...ranking(G, T), ...T.filter(t => t.name && t.hidden)], free = T.filter(t => !t.name).length;
    fill(body, h('div.g-grid', h('section', list.length ? h('table.teams', h('thead', h('tr', ['', 'Team', 'Progress', 'Time', ''].map(x => h('th', x)))), h('tbody', list.map((t, i) => h('tr', { class: t.hidden ? 'off' : '' }, h('td', t.hidden ? '' : i + 1), h('td.who', face(t.face), h('div', h('b', t.name), h('small', (X?.crew?.[t.slot]?.members || []).join(', ')))),
      h('td', h('div.bar', { title: `${t.done} of ${G.total}` }, Array.from({ length: G.total }, (_, k) => h('i', { class: k < t.done ? 'on' : k === t.done && t.open >= t.done ? 'cur' : '' }))), h('small', t.fin ? 'Finished' : where(t))), h('td', h('span.t-time', { 'data-slot': t.slot }, duration(usedMs(G, t, api.now()))), t.hints.length ? h('small', plural(t.hints.length, 'hint')) : null), h('td.right', h('button.btn.ghost.small', { onclick: () => help(t) }, 'Help')))))) : h('div.empty.small', h('h2', 'No teams yet'), h('p', 'Open the big screen, or let teams scan the code here.'))),
      h('aside.g-join', qrSvg(links.play(id)), h('p.g-code', id), h('p.dim', `${free} of ${plural(T.length, 'place')} free`), h('button.btn.ghost.small', { onclick: () => copy(links.play(id), 'Link copied') }, icon('copy', 18), 'Copy the link'), h('button.btn.ghost.small', { onclick: run(async () => { await api.addTeams(id, 3); await load(); }, '3 places added') }, icon('plus', 18), 'Add 3 places'))));
  }
  const where = t => { const s = X?.keys?.[t.slot]?.sheet[t.done]; return !s ? '' : t.open < t.done ? `Looking for: ${s.place || s.title}` : `At: ${s.title}`; };

  async function help(t) {
    await load().catch(() => {}); const k = X.keys[t.slot], s = k.sheet[t.done], locked = t.open < t.done;
    const act = await dialog({ title: t.name, buttons: [['Close', undefined]], body: done => { const btn = (v, l) => h('button.btn.ghost', { type: 'button', onclick: () => done(v) }, l); return h('div',
      !t.fin && s ? h('div.helpbox', h('p', locked ? 'They are looking for the QR card at: ' : 'They are solving: ', h('b', locked ? s.place || s.title : s.title)), locked ? h('p', 'Code on the card: ', h('b', k.g[t.done])) : h('p', 'Their answer: ', h('b', s.answer))) : h('p', 'This team has finished.'),
      h('p', 'Team code for another phone: ', h('b', teamCode(t.slot, k.join))),
      h('div.stack', !t.fin && locked ? btn('open', 'Open the locked puzzle for them') : null, !t.fin ? btn('skip', 'Mark this puzzle as solved') : null, h('div.two', btn('minus', 'Take 5 min off'), btn('plus', 'Add 5 min penalty')), t.adj ? h('p.dim', `Changed by you so far: ${t.adj > 0 ? '+' : ''}${t.adj} min`) : null, btn('rename', 'Change the team name'), btn('hide', t.hidden ? 'Show on the big screen again' : 'Hide from the big screen'), btn('free', 'Remove the team'))); } });
    if (act === 'open') run(() => api.hostTeam(id, t.slot, { open: t.done }), 'Opened')();
    if (act === 'skip') run(() => api.hostSolve(id, t.slot), 'Marked as solved')();
    if (act === 'minus') run(() => api.hostTeam(id, t.slot, { adj: (t.adj || 0) - 5 }), '5 minutes taken off')();
    if (act === 'plus') run(() => api.hostTeam(id, t.slot, { adj: (t.adj || 0) + 5 }), '5 minutes added')();
    if (act === 'hide') run(() => api.hostTeam(id, t.slot, { hidden: !t.hidden }))();
    if (act === 'free' && await confirmBox(`Remove ${t.name}?`, 'Their progress is deleted and another team can take the place.', 'Remove', true)) run(() => api.freeTeam(id, t.slot), 'Removed')();
    if (act === 'rename') { const f = h('input.answer', { value: t.name, maxLength: 24, 'aria-label': 'Team name' }); if (await dialog({ title: 'Change the team name', body: f, buttons: [['Cancel', false], ['Save', true]] }) && clean(f.value, 24).length > 1) run(() => api.hostTeam(id, t.slot, { name: clean(f.value, 24) }), 'Name changed')(); }
  }

  function answers() {
    const list = T.filter(t => t.name || T.length <= 12);
    fill(body, h('p.dim', 'Every team has its own passwords. Do not show this page on the projector.'), list.length ? h('div.sheets', list.map(t => { const k = X?.keys?.[t.slot]; return k && h('section', h('h3', t.name || `Free place ${t.slot + 1}`), h('ol', k.sheet.map((s, i) => h('li', { class: i < t.done ? 'done' : '' }, h('span', s.title), h('b', s.answer))))); })) : h('p', 'No teams yet.'));
  }
  function results() { fill(body, report(G, T, X, { download, now: api.now(), certs: () => app.go(`#/certs/${id}`) })); }

  drawTabs(); drawTop();
  const offs = [api.watchGame(id, g => { if (!g) return app.go('#/'); G = g; drawTop(); if (tab !== 'answers') draw(); }), api.watchTeams(id, async t => { const more = t.filter(x => x.name).length !== inGame().length || t.length !== T.length; T = t; if (more) await load().catch(() => {}); drawTop(); drawInbox(); if (tab === 'race') draw(); }), api.watchPhotos(id, p => { P = p; drawInbox(); })];
  const timer = setInterval(() => { drawTop(); body.querySelectorAll('.t-time').forEach(el => { const t = T.find(x => String(x.slot) === el.dataset.slot); if (t) el.textContent = duration(usedMs(G, t, api.now())); }); }, 1000);
  app.leave = async () => { offs.forEach(f => f()); clearInterval(timer); };
}
