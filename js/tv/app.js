// THE BIG SCREEN. mountTv(root, { api, game }) shows the start QR, then the live race, then the winners.
import { h, fill } from '../ui/dom.js';
import { dress, confetti } from '../ui/world.js';
import { qrSvg } from '../core/qr.js';
import { ranking, usedMs, endOf } from '../core/build.js';
import { duration, plural } from '../core/text.js';
import { links } from '../data/index.js';

export function mountTv(root, { api, game, quiet = false }) {
  const el = h('div.tv-app'); fill(root, el); let G = null, teams = [], mode = '', prev = null, rows = new Map(), banners = [], showing = false, feed = [];
  const offs = [api.watchGame(game, g => { G = g; if (!g) { fill(el, h('div.tv-msg', 'There is no game with this code.')); mode = ''; return; } dress(el, g.theme); draw(); }), api.watchTeams(game, t => { const old = prev; prev = Object.fromEntries(t.map(x => [x.slot, x])); teams = t; if (old) news(old, t); draw(); })];
  const timer = setInterval(clock, 1000);
  const inGame = () => teams.filter(t => t.name && !t.hidden);

  function draw() {
    if (!G) return; const m = G.status === 'ended' ? 'end' : G.status === 'live' ? 'live' : 'lobby';
    if (m !== mode) { mode = m; rows = new Map(); fill(el, { lobby: lobbyView, live: liveView, end: endView }[m]()); }
    ({ lobby: lobbyUpdate, live: liveUpdate, end: () => {} })[m](); clock();
  }

  // ---------- before the start ----------
  let joined;
  function lobbyView() {
    joined = h('ul.tv-joined');
    return h('div.tv-lobby', h('div.tv-left', h('h1', G.title), h('p.tv-intro', G.theme.words.intro), joined), h('div.tv-qr', qrSvg(links.play(G.id)), h('p', 'Scan with your phone camera'), h('p.tv-code', G.id)));
  }
  function lobbyUpdate() { const t = inGame(); fill(joined, t.length ? t.map(x => h('li', x.name)) : h('li.none', 'Waiting for the first team')); }

  // ---------- the race ----------
  let board, clockEl, feedEl, side;
  function liveView() {
    board = h('div.tv-board'); clockEl = h('div.tv-clock'); feedEl = h('div.tv-feed'); side = h('div.tv-late', qrSvg(links.play(G.id)), h('span', G.id));
    return h('div.tv-live', h('header', h('h1', G.title), clockEl, side), board, feedEl);
  }
  function liveUpdate() {
    const list = ranking(G, teams), n = list.length, cols = n > 9 ? 2 : 1, per = Math.max(cols === 1 ? 5 : 6, Math.ceil(n / cols)); board.style.setProperty('--cols', cols); board.style.setProperty('--per', per);
    side.hidden = !teams.some(t => !t.name);
    list.forEach((t, i) => {
      let r = rows.get(t.slot); if (!r) { r = h('div.tv-row'); rows.set(t.slot, r); board.append(r); }
      r.style.setProperty('--c', Math.floor(i / per)); r.style.setProperty('--r', i % per); r.className = `tv-row ${t.fin ? 'fin' : ''}`;
      const at = t.done / G.total;
      fill(r, h('b.rank', i + 1), h('div.who', h('span.name', t.name), h('div.lane', { style: { '--at': at } }, h('i.done'), Array.from({ length: G.total }, (_, k) => h('i.stop', { class: k < t.done ? 'on' : '', style: { '--p': (k + 1) / G.total } })), h('i.token'))),
        h('span.score', t.fin ? duration(usedMs(G, t, api.now())) : `${t.done}/${G.total}`));
    });
    for (const [s, r] of rows) if (!list.some(t => t.slot === s)) { r.remove(); rows.delete(s); }
    if (!n) fill(board, h('p.tv-msg', 'No teams yet. Scan the code to join.')); else board.querySelector('.tv-msg')?.remove();
    fill(feedEl, feed.slice(0, 3).map(x => h('span', h('b', x.who), ' ', x.what)));
  }
  function clock() {
    if (!G || !clockEl || mode !== 'live') return; const now = api.now();
    if (G.endAt) { const left = G.endAt - now; clockEl.textContent = left > 0 ? duration(left) : 'Time is up'; clockEl.classList.toggle('hot', left < 300000); }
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
    const b = h('div.tv-banner', h('div', h('p', G.theme.words.finish), h('h2', t.name), h('p', `Finished in ${duration(usedMs(G, t, api.now()))}, now number ${place}`))); el.append(b);
    confetti(el, [G.theme.colors.accent, G.theme.colors.second, G.theme.colors.text]); setTimeout(() => { b.remove(); showing = false; next(); }, quiet ? 3500 : 7000);
  }

  // ---------- winners ----------
  function endView() {
    const list = ranking(G, teams), top = list.slice(0, 3), rest = list.slice(3); if (top.length) setTimeout(() => confetti(el, [G.theme.colors.accent, G.theme.colors.second, G.theme.colors.text], 6000), 400);
    const how = t => t.fin ? duration(usedMs(G, t, api.now())) : `${t.done} of ${G.total}`;
    return h('div.tv-end', h('h1', list.length ? G.theme.words.finish : G.title), h('div.podium', [1, 0, 2].filter(i => top[i]).map(i => h('div', { class: `p${i + 1}` }, h('span.name', top[i].name), h('span', how(top[i])), h('b', i + 1)))),
      rest.length ? h('ol.tv-rest', { start: 4, style: { '--n': Math.ceil(rest.length / 3) } }, rest.slice(0, 27).map((t, i) => h('li', h('b', i + 4), h('span', t.name), h('span', how(t))))) : null, h('p.tv-thanks', list.length ? `Thank you for playing, ${plural(list.length, 'team')}.` : 'Nobody played this time.'));
  }
  return { stop() { offs.forEach(f => f()); clearInterval(timer); } };
}
