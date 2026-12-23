// DEMO database: lives in this browser only. It follows the same rules as firestore.rules,
// so the whole tool can be tried (and shown to colleagues) without setting anything up.
import { HuntError, imagesOf, packDoc, unpackDoc, newTeamDoc, nextOpen, readTeamCode } from './util.js';
import { buildTeam, gameInfo, endOf } from '../core/build.js';
import { randomCode } from '../core/rng.js';

const memory = {}, shelves = {};
const box = { get(k) { try { return localStorage.getItem(k) ?? memory[k] ?? null; } catch { return memory[k] ?? null; } }, set(k, v) { try { localStorage.setItem(k, v); delete memory[k]; } catch { memory[k] = v; } } };
// One shelf = one demo database. All screens in this browser that use the same shelf see each other's changes.
function shelf(name) {
  if (shelves[name]) return shelves[name];
  const listeners = new Set(), tell = () => [...listeners].forEach(f => f());
  let chan = null; try { chan = new BroadcastChannel(name); chan.onmessage = () => { tell(); setTimeout(tell, 200); }; } catch { /* one tab only */ }
  const load = () => JSON.parse(box.get(name) || '{"designs":{},"hunts":{}}');
  const save = db => { box.set(name, JSON.stringify(db)); tell(); chan?.postMessage(1); };
  const watch = (read, cb) => { let last; const f = () => { const v = read(), s = JSON.stringify(v ?? null); if (s !== last) { last = s; cb(v); } }; listeners.add(f); queueMicrotask(f); return () => listeners.delete(f); };
  return shelves[name] = { load, save, watch };
}

export function localBackend({ device = 'me', store = 'escape-hunt-demo' } = {}) {
  const { load, save, watch } = shelf(store);
  const uid = device, now = () => Date.now();
  const game = (db, h) => { const g = db.hunts[h]; if (!g) throw new HuntError('nogame'); return g; };
  const mine = (g, t) => { if (g.phones[uid]?.t !== t) throw new HuntError('notyours'); return g.teams[t]; };
  const playing = (g, t) => {
    const i = g.info, end = endOf(i, t);
    if (i.status !== 'live') throw new HuntError({ ended: 'over', paused: 'paused' }[i.status] || 'notstarted');
    if (end && now() >= end) throw new HuntError('over');
  };
  const log = (g, t, what, k, text = '') => g.log.push({ t, what, k, text: String(text).slice(0, 120), at: now() });
  const teamsOf = g => Object.values(g.teams);
  const addSlots = (g, d, n) => { const from = teamsOf(g).length; for (let i = from; i < from + n; i++) { const b = buildTeam(d, i, g.gameSeed); g.teams[i] = newTeamDoc(i, b); g.docs[i] = Object.fromEntries(Object.entries(b.docs).map(([k, v]) => [k, packDoc(v)])); g.keys[i] = { ...b.keys, sheet: b.sheet }; } };

  return {
    demo: true,
    async init() { return { uid, name: 'Demo teacher', email: '', teacher: true }; },
    async signIn() { return this.init(); }, async signOut() {},
    onUser(cb) { cb({ uid, name: 'Demo teacher', email: '', teacher: true }); },
    now,

    // ---- designs ----
    async listDesigns() { return Object.values(load().designs).sort((a, b) => b.updatedAt - a.updatedAt); },
    async listShared() { return []; },
    async getDesign(id) { return load().designs[id] || null; },
    async saveDesign(d) { const db = load(); db.designs[d.id] = { ...d, owner: uid, updatedAt: now() }; save(db); },
    async deleteDesign(id) { const db = load(); delete db.designs[id]; save(db); },

    // ---- teacher runs a game ----
    async launch(d) {
      const db = load(); let h; do h = randomCode(5); while (db.hunts[h]);
      const own = d.settings.clock === 'own', t = now();
      const g = db.hunts[h] = { info: { id: h, ...gameInfo(d), owner: uid, status: own ? 'live' : 'lobby', startAt: own ? t : null, endAt: null, created: t }, gameSeed: randomCode(12), design: d, teams: {}, docs: {}, keys: {}, tries: {}, phones: {}, crew: {}, log: [], feedback: {}, photos: {},
        media: Object.fromEntries(imagesOf(d).map(m => [m, d.media?.[m]])) };
      addSlots(g, d, Number(d.settings.teams)); save(db); return h;
    },
    async listGames() { return Object.values(load().hunts).map(g => g.info).sort((a, b) => b.created - a.created); },
    async updateGame(h, patch) { const db = load(); Object.assign(game(db, h).info, patch); save(db); },
    async startGame(h) { const db = load(), i = game(db, h).info, t = now(); Object.assign(i, { status: 'live', startAt: t, endAt: i.limitMin ? t + i.limitMin * 60000 : null }); save(db); },
    async pauseGame(h) { const db = load(), i = game(db, h).info; Object.assign(i, { status: 'paused', pausedAt: now() }); save(db); },
    async resumeGame(h) { const db = load(), i = game(db, h).info, b = now(), a = i.pausedAt || b; Object.assign(i, { status: 'live', pausedAt: null, pauses: [...(i.pauses || []), { a, b }], extraSec: (i.extraSec || 0) + Math.round((b - a) / 1000), endAt: i.endAt ? i.endAt + b - a : null }); save(db); },
    async addTeams(h, n) { const db = load(), g = game(db, h); addSlots(g, g.design, n); save(db); },
    async hostTeam(h, t, patch) { const db = load(), g = game(db, h); Object.assign(g.teams[t], patch); if ('done' in patch) delete g.tries[t]; save(db); },
    async hostSolve(h, t) { const db = load(), g = game(db, h), tm = g.teams[t], k = tm.done, key = g.keys[t], end = k + 1 === key.total; Object.assign(tm, { done: k + 1, open: end ? k + 1 : nextOpen(key, k), last: now(), ...(end ? { fin: now() } : {}) }); delete g.tries[t]; if (g.photos[`${t}_${k}`]) g.photos[`${t}_${k}`].state = 'ok'; log(g, t, 'solve', k, 'teacher'); save(db); },
    async askPhotoAgain(h, t, k) { const db = load(), g = game(db, h); g.photos[`${t}_${k}`].state = 'again'; save(db); },
    watchPhotos(h, cb) { return watch(() => Object.values(load().hunts[h]?.photos || {}), cb); },
    async freeTeam(h, t) { const db = load(), g = game(db, h); const k = g.keys[t]; g.teams[t] = newTeamDoc(t, { open: k.g[0] ? -1 : 0 }); delete g.tries[t]; delete g.crew[t]; for (const p in g.photos) if (p.startsWith(t + '_')) delete g.photos[p]; for (const u in g.phones) if (g.phones[u].t === t) delete g.phones[u]; save(db); },
    async deleteGame(h) { const db = load(); delete db.hunts[h]; save(db); },
    async hostData(h) { const g = game(load(), h); return { keys: g.keys, crew: g.crew, log: g.log, feedback: g.feedback, design: g.design }; },

    // ---- everybody ----
    async getGame(h) { return load().hunts[h]?.info || null; },
    watchGame(h, cb) { return watch(() => load().hunts[h]?.info || null, cb); },
    watchTeam(h, t, cb) { return watch(() => load().hunts[h]?.teams[t] || null, cb); },
    watchTeams(h, cb) { return watch(() => Object.values(load().hunts[h]?.teams || {}), cb); },
    async getMedia(h, m) { return load().hunts[h]?.media?.[m] || null; },

    // ---- a team's phone ----
    async myTeam(h) { const p = load().hunts[h]?.phones[uid]; return p ? p.t : null; },
    async claim(h, name, members, face = 0) {
      const db = load(), g = game(db, h); if (g.info.status === 'ended') throw new HuntError('over');
      if (teamsOf(g).some(t => t.name.toLowerCase() === name.toLowerCase())) throw new HuntError('nametaken');
      const t = teamsOf(g).find(x => !x.name); if (!t) throw new HuntError('full');
      Object.assign(t, { name, face, start: now(), last: now() }); g.phones[uid] = { t: t.slot }; g.crew[t.slot] = { members }; log(g, t.slot, 'join', 0, name); save(db); return t.slot;
    },
    async join(h, code) {
      const c = readTeamCode(code), db = load(), g = game(db, h); const t = c && g.teams[c.slot];
      if (!t || !t.name || g.keys[c.slot].join !== c.join) throw new HuntError('badcode');
      g.phones[uid] = { t: c.slot }; save(db); return c.slot;
    },
    async leave(h) { const db = load(); delete game(db, h).phones[uid]; save(db); },
    async read(h, t, id) {
      const g = game(load(), h), d = g.docs[t]?.[id], tm = g.teams[t], tr = g.tries[t]; if (!d || g.phones[uid]?.t !== t) return null;
      const started = g.info.status !== 'lobby';
      const ok = { c: true, s: started && tm.open >= d.k, w: started && tm.done >= d.k, p: tm.done > d.k, h: tm.hints.includes(d.k), r: tr && tr.k === d.k && tr.guess === d.guess }[d.kind];
      return ok ? unpackDoc(d) : null;
    },
    async tries(h, t) { return game(load(), h).tries[t] || null; },
    async guess(h, t, k, guess, raw) {
      const db = load(), g = game(db, h), tm = mine(g, t), i = g.info, key = g.keys[t], old = g.tries[t] || { n: 0, at: 0 }; playing(g, tm);
      if (tm.done !== k || tm.open !== k) throw new HuntError('stale');
      if (i.lockEvery && old.n && old.n % i.lockEvery === 0 && now() <= old.at + i.lockSec * 1000) throw new HuntError('wait');
      const right = key.a[k].includes(guess);
      if (right) { Object.assign(tm, { done: k + 1, open: nextOpen(key, k), last: now(), fin: k + 1 === key.total ? now() : null, clean: tm.clean + (old.n ? 0 : 1), miss: tm.miss + old.n }); g.tries[t] = { guess, k, n: 0, at: now() }; log(g, t, 'solve', k, raw); }
      else { g.tries[t] = { guess, k, n: old.n + 1, at: now() }; log(g, t, 'wrong', k, raw); }
      save(db); return { right, n: g.tries[t].n, at: g.tries[t].at, clean: tm.clean };
    },
    async scan(h, t, code) {
      const db = load(), g = game(db, h), tm = mine(g, t); playing(g, tm);
      if (tm.open >= tm.done || g.keys[t].g[tm.done] !== code) return false;
      tm.open = tm.done; log(g, t, 'scan', tm.done); save(db); return true;
    },
    async golden(h, t, code) { const db = load(), g = game(db, h), tm = mine(g, t); playing(g, tm); if (tm.bonus || !g.keys[t].bonus || g.keys[t].bonus !== code) return false; tm.bonus = true; log(g, t, 'golden', tm.done); save(db); return true; },
    async wave(h, t) { const db = load(), g = game(db, h), tm = mine(g, t); if ((g.info.status !== 'lobby' && !tm.fin) || now() < (tm.wave || 0) + 3000) return; tm.wave = now(); save(db); },
    async sendPhoto(h, t, k, src) { const db = load(), g = game(db, h), tm = mine(g, t); playing(g, tm); if (tm.open !== k || tm.done !== k) throw new HuntError('stale'); g.photos[`${t}_${k}`] = { t, k, src, state: 'new', at: now() }; save(db); },
    watchPhoto(h, t, k, cb) { return watch(() => load().hunts[h]?.photos?.[`${t}_${k}`] || null, cb); },
    async hint(h, t) { const db = load(), g = game(db, h), tm = mine(g, t); playing(g, tm); if (tm.open === tm.done && !tm.hints.includes(tm.done)) { tm.hints.push(tm.done); log(g, t, 'hint', tm.done); save(db); } },
    async feedback(h, t, rating, text) { const db = load(), g = game(db, h); mine(g, t); g.feedback[t] = { rating, text, at: now() }; save(db); }
  };
}
