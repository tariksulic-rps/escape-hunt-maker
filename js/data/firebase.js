// The real database (Firebase). Loaded only when js/config.js has a Firebase config.
import { FIREBASE, TEACHER_DOMAIN } from '../config.js';
import { HuntError, imagesOf, packDoc, unpackDoc, newTeamDoc, nextOpen, readTeamCode } from './util.js';
import { buildTeam, gameInfo } from '../core/build.js';
import { randomCode } from '../core/rng.js';

const denied = e => e?.code === 'permission-denied';
const ms = v => (v && typeof v.toMillis === 'function' ? v.toMillis() : v ?? null);
const times = o => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, ms(v)]));

export function firebaseBackend(F) {      // F = the Firebase library (vendor/firebase.js)
  const app = F.initializeApp(FIREBASE), auth = F.getAuth(app), db = F.getFirestore(app);
  let user = null;
  const d = (...p) => F.doc(db, ...p.map(String)), c = (...p) => F.collection(db, ...p.map(String));
  const stamp = F.serverTimestamp;
  const describe = async u => {
    if (!u || u.isAnonymous) return u ? { uid: u.uid, name: '', email: '', teacher: false } : null;
    const email = (u.email || '').toLowerCase(); let teacher = email.endsWith('@' + TEACHER_DOMAIN) || email.endsWith('.' + TEACHER_DOMAIN);
    if (!teacher) try { await F.getDoc(d('designs', 'access-check')); teacher = true; } catch { teacher = false; }     // on the extra list?
    return { uid: u.uid, name: u.displayName || email, email, teacher };
  };
  const data = async (...p) => { try { const s = await F.getDoc(d(...p)); return s.exists() ? s.data() : null; } catch (e) { if (denied(e)) return null; throw e; } };
  const all = async (...p) => (await F.getDocs(c(...p))).docs;
  // Firestore saves at most 500 things at once
  const inBatches = async list => { for (let i = 0; i < list.length; i += 400) { const b = F.writeBatch(db); list.slice(i, i + 400).forEach(f => f(b)); await b.commit(); } };
  const logTo = (b, h, t, what, k, text = '') => b.set(F.doc(c('hunts', h, 'log')), { t: String(t), what, k, text: String(text).slice(0, 120), at: stamp() });
  const slotWrites = (h, dz, seed, from, n) => Array.from({ length: n }, (_, i) => from + i).flatMap(t => {
    const x = buildTeam(dz, t, seed);
    return [b => b.set(d('hunts', h, 'teams', t), newTeamDoc(t, x)), b => b.set(d('hunts', h, 'keys', t), { join: x.keys.join, a: x.keys.a, g: x.keys.g, total: x.keys.total, bonus: x.keys.bonus, sheet: JSON.stringify(x.sheet) }),
      ...Object.entries(x.docs).map(([id, v]) => b => b.set(d('hunts', h, 'teams', t, 'docs', id), packDoc(v)))];
  });
  const rowOf = x => ({ ...JSON.parse(x.json), owner: x.owner, ownerName: x.ownerName, shared: !!x.shared, updatedAt: ms(x.updatedAt) || Date.now() });
  const byNew = list => list.sort((a, b) => (b.updatedAt || b.created) - (a.updatedAt || a.created));
  const problem = e => { if (denied(e)) return new HuntError('refused'); return e; };

  const api = {
    demo: false, now: () => Date.now(),
    async init({ student = false } = {}) {
      user = await new Promise(r => { const off = F.onAuthStateChanged(auth, u => { off(); r(u); }); });
      if (!user && student) user = (await F.signInAnonymously(auth)).user;
      return describe(user);
    },
    async signIn() { user = (await F.signInWithPopup(auth, new F.GoogleAuthProvider())).user; return describe(user); },
    async signOut() { await F.signOut(auth); user = null; },

    async listDesigns() { return byNew((await F.getDocs(F.query(c('designs'), F.where('owner', '==', user.uid)))).docs.map(x => rowOf(x.data()))); },
    async listShared() { return byNew((await F.getDocs(F.query(c('designs'), F.where('shared', '==', true)))).docs.map(x => rowOf(x.data())).filter(x => x.owner !== user.uid)); },
    async getDesign(id) {
      const x = await data('designs', id); if (!x) return null;
      const row = rowOf(x); row.media = {};
      for (const m of imagesOf(row)) row.media[m] = (await data('designs', id, 'media', m))?.src;
      return row;
    },
    async saveDesign(dz) {
      const { media = {}, owner, ownerName, shared, updatedAt, ...rest } = dz;
      await F.setDoc(d('designs', dz.id), { owner: user.uid, ownerName: user.displayName || user.email || '', shared: !!shared, title: dz.title, updatedAt: stamp(), json: JSON.stringify(rest) });
      api.sent ||= new Set();
      for (const m of imagesOf(dz)) if (media[m] && !api.sent.has(dz.id + m)) { await F.setDoc(d('designs', dz.id, 'media', m), { src: media[m] }); api.sent.add(dz.id + m); }
    },
    async deleteDesign(id) { for (const m of await all('designs', id, 'media')) await F.deleteDoc(m.ref); await F.deleteDoc(d('designs', id)); },

    async launch(dz) {
      let h; do h = randomCode(5); while (await data('hunts', h));
      const own = dz.settings.clock === 'own', gameSeed = randomCode(12);
      await F.setDoc(d('hunts', h), { id: h, ...gameInfo(dz), owner: user.uid, status: 'building', startAt: null, endAt: null, created: stamp() });
      const { media = {}, ...plain } = dz;
      await inBatches([b => b.set(d('hunts', h, 'private', 'design'), { json: JSON.stringify(plain), gameSeed }), ...slotWrites(h, dz, gameSeed, 0, Number(dz.settings.teams))]);
      for (const m of imagesOf(dz)) if (media[m]) await F.setDoc(d('hunts', h, 'media', m), { src: media[m] });
      await F.updateDoc(d('hunts', h), own ? { status: 'live', startAt: stamp() } : { status: 'lobby' });
      return h;
    },
    async listGames() { return byNew((await F.getDocs(F.query(c('hunts'), F.where('owner', '==', user.uid)))).docs.map(x => times(x.data()))); },
    async updateGame(h, patch) { const p = { ...patch }; for (const k of ['endAt', 'startAt']) if (typeof p[k] === 'number') p[k] = F.Timestamp.fromMillis(p[k]); await F.updateDoc(d('hunts', h), p); },
    async startGame(h) {
      await F.updateDoc(d('hunts', h), { status: 'live', startAt: stamp() });
      const g = times((await F.getDoc(d('hunts', h))).data());          // the end time is counted from the server's clock
      if (g.limitMin) await F.updateDoc(d('hunts', h), { endAt: F.Timestamp.fromMillis(g.startAt + g.limitMin * 60000) });
    },
    async pauseGame(h) { await F.updateDoc(d('hunts', h), { status: 'paused', pausedAt: stamp() }); },
    async resumeGame(h) { const g = times(await data('hunts', h)), b = Date.now(), a = Math.min(b, g.pausedAt || b); await F.updateDoc(d('hunts', h), { status: 'live', pausedAt: null, pauses: [...(g.pauses || []), { a, b }], extraSec: (g.extraSec || 0) + Math.round((b - a) / 1000), ...(g.endAt ? { endAt: F.Timestamp.fromMillis(g.endAt + b - a) } : {}) }); },
    async addTeams(h, n) { const p = await data('hunts', h, 'private', 'design'), from = (await all('hunts', h, 'teams')).length; await inBatches(slotWrites(h, JSON.parse(p.json), p.gameSeed, from, n)); },
    async hostTeam(h, t, patch) { const p = { ...patch }; if (p.fin) p.fin = stamp(); if (p.last) p.last = stamp(); const b = F.writeBatch(db); b.update(d('hunts', h, 'teams', t), p); if ('done' in patch) b.delete(d('hunts', h, 'tries', t)); await b.commit(); },
    async hostSolve(h, t) {
      const [tm, k0, ph] = await Promise.all([data('hunts', h, 'teams', t), data('hunts', h, 'keys', t), all('hunts', h, 'photos')]), k = tm.done, end = k + 1 === k0.total, b = F.writeBatch(db);
      b.update(d('hunts', h, 'teams', t), { done: k + 1, open: end ? k + 1 : nextOpen(k0, k), last: stamp(), ...(end ? { fin: stamp() } : {}) }); b.delete(d('hunts', h, 'tries', t)); if (ph.some(x => x.id === `${t}_${k}`)) b.update(d('hunts', h, 'photos', `${t}_${k}`), { state: 'ok' }); logTo(b, h, t, 'solve', k, 'teacher'); await b.commit();
    },
    async askPhotoAgain(h, t, k) { await F.updateDoc(d('hunts', h, 'photos', `${t}_${k}`), { state: 'again' }); },
    watchPhotos(h, cb) { return F.onSnapshot(c('hunts', h, 'photos'), s => cb(s.docs.map(x => { const v = times(x.data({ serverTimestamps: 'estimate' })); return { ...v, t: Number(v.t) }; })), () => {}); },
    async freeTeam(h, t) {
      const k = await data('hunts', h, 'keys', t), phones = (await all('hunts', h, 'phones')).filter(x => x.data().t === String(t));
      const b = F.writeBatch(db); b.set(d('hunts', h, 'teams', t), newTeamDoc(t, { open: k.g[0] ? -1 : 0 })); b.delete(d('hunts', h, 'tries', t)); b.delete(d('hunts', h, 'crew', t)); b.delete(d('hunts', h, 'feedback', t));
      phones.forEach(x => b.delete(x.ref)); (await all('hunts', h, 'photos')).filter(x => x.data().t === String(t)).forEach(x => b.delete(x.ref)); await b.commit();
    },
    async deleteGame(h) {
      const refs = []; for (const t of await all('hunts', h, 'teams')) { for (const x of await all('hunts', h, 'teams', t.id, 'docs')) refs.push(x.ref); refs.push(t.ref); }
      for (const n of ['keys', 'private', 'media', 'phones', 'crew', 'tries', 'log', 'feedback', 'photos']) for (const x of await all('hunts', h, n)) refs.push(x.ref);
      await inBatches(refs.map(r => b => b.delete(r))); await F.deleteDoc(d('hunts', h));
    },
    async hostData(h) {
      const map = (docs, f = x => x) => Object.fromEntries(docs.map(x => [x.id, f(times(x.data()))]));
      const [k, cr, l, f, p] = await Promise.all([all('hunts', h, 'keys'), all('hunts', h, 'crew'), all('hunts', h, 'log'), all('hunts', h, 'feedback'), data('hunts', h, 'private', 'design')]);
      return { keys: map(k, x => ({ ...x, sheet: JSON.parse(x.sheet) })), crew: map(cr), log: l.map(x => ({ ...times(x.data()), t: Number(x.data().t) })).sort((a, b) => a.at - b.at), feedback: map(f), design: p && JSON.parse(p.json) };
    },

    async getGame(h) { return times(await data('hunts', h)); },
    watchGame(h, cb) { return F.onSnapshot(d('hunts', h), s => cb(s.exists() ? times(s.data({ serverTimestamps: 'estimate' })) : null), () => cb(null)); },
    // a phone listens only to its own team: that keeps the number of database reads small, also with 60 teams
    watchTeam(h, t, cb) { return F.onSnapshot(d('hunts', h, 'teams', t), s => cb(s.exists() ? times(s.data({ serverTimestamps: 'estimate' })) : null), () => {}); },
    watchTeams(h, cb) { return F.onSnapshot(c('hunts', h, 'teams'), s => cb(s.docs.map(x => times(x.data({ serverTimestamps: 'estimate' }))).sort((a, b) => a.slot - b.slot)), () => {}); },
    async getMedia(h, m) { return (await data('hunts', h, 'media', m))?.src || null; },

    async myTeam(h) { const p = await data('hunts', h, 'phones', user.uid); return p ? Number(p.t) : null; },
    async claim(h, name, members, face = 0) {
      for (let i = 0; i < 6; i++) {
        const teams = (await all('hunts', h, 'teams')).map(x => x.data()).sort((a, b) => a.slot - b.slot);
        if (teams.some(t => t.name.toLowerCase() === name.toLowerCase())) throw new HuntError('nametaken');
        const free = teams.filter(t => !t.name); if (!free.length) throw new HuntError('full');
        const t = free[Math.min(free.length - 1, i ? Math.floor(Math.random() * 6) : 0)].slot, b = F.writeBatch(db);     // two teams may grab the same place: then try another
        b.update(d('hunts', h, 'teams', t), { name, face, start: stamp(), last: stamp() });
        b.set(d('hunts', h, 'phones', user.uid), { t: String(t), at: stamp() });
        b.set(d('hunts', h, 'crew', t), { members }); logTo(b, h, t, 'join', 0, name);
        try { await b.commit(); return t; } catch (e) { if (!denied(e)) throw e; const g = await api.getGame(h); if (!g || g.status === 'ended') throw new HuntError('over'); }
      }
      throw new HuntError('refused');
    },
    async join(h, code) {
      const x = readTeamCode(code); if (!x) throw new HuntError('badcode');
      try { await F.setDoc(d('hunts', h, 'phones', user.uid), { t: String(x.slot), code: x.join, at: stamp() }); return x.slot; } catch (e) { if (denied(e)) throw new HuntError('badcode'); throw e; }
    },
    async leave(h) { await F.deleteDoc(d('hunts', h, 'phones', user.uid)); },
    async read(h, t, id) { return unpackDoc(await data('hunts', h, 'teams', t, 'docs', id)); },
    async tries(h, t) { return times(await data('hunts', h, 'tries', t)); },
    async guess(h, t, k, guess, raw) {
      const old = (await api.tries(h, t)) || { n: 0 }, tries = d('hunts', h, 'tries', t);
      const b = F.writeBatch(db); b.set(tries, { guess, k, n: old.n + 1, at: stamp() });
      try { await b.commit(); }
      catch (e) {
        if (!denied(e)) throw e;
        const g = await api.getGame(h); if (g.status === 'paused') throw new HuntError('paused'); if (g.status === 'ended' || (g.endAt && Date.now() >= g.endAt)) throw new HuntError('over');
        const tm = times(await data('hunts', h, 'teams', t)); if (tm && (tm.done !== k || tm.open !== k)) throw new HuntError('stale');
        throw new HuntError('wait');
      }
      // ask the server to accept it. It says no when the guess is wrong.
      const [g, tm] = await Promise.all([api.getGame(h), data('hunts', h, 'teams', t)]), next = k + 1, last = next === g.total;
      for (const open of last ? [next] : [k, next]) {              // the phone does not know if the next puzzle starts with a QR card
        const s = F.writeBatch(db);
        s.update(d('hunts', h, 'teams', t), { done: next, open, last: stamp(), clean: tm.clean + (old.n ? 0 : 1), miss: tm.miss + old.n, ...(last ? { fin: stamp() } : {}) });
        s.set(tries, { guess, k, n: 0, at: stamp() }); logTo(s, h, t, 'solve', k, raw);
        try { await s.commit(); return { right: true, n: 0, at: Date.now() }; } catch (e) { if (!denied(e)) throw e; }
      }
      const w = F.writeBatch(db); logTo(w, h, t, 'wrong', k, raw); w.commit().catch(() => {});
      return { right: false, n: old.n + 1, at: Date.now() };
    },
    async scan(h, t, code) {
      const tm = await data('hunts', h, 'teams', t), b = F.writeBatch(db); if (!tm || tm.open >= tm.done) return false;
      b.update(d('hunts', h, 'phones', user.uid), { scan: code }); b.update(d('hunts', h, 'teams', t), { open: tm.done }); logTo(b, h, t, 'scan', tm.done);
      try { await b.commit(); return true; } catch (e) { if (denied(e)) return false; throw e; }
    },
    async golden(h, t, code) { const b = F.writeBatch(db); b.update(d('hunts', h, 'phones', user.uid), { scan: code }); b.update(d('hunts', h, 'teams', t), { bonus: true }); logTo(b, h, t, 'golden', 0); try { await b.commit(); return true; } catch (e) { if (denied(e)) return false; throw e; } },
    async wave(h, t) { try { await F.updateDoc(d('hunts', h, 'teams', t), { wave: stamp() }); } catch (e) { if (!denied(e)) throw e; } },
    async sendPhoto(h, t, k, src) { try { await F.setDoc(d('hunts', h, 'photos', `${t}_${k}`), { t: String(t), k, src, state: 'new', at: stamp() }); } catch (e) { throw problem(e); } },
    watchPhoto(h, t, k, cb) { return F.onSnapshot(d('hunts', h, 'photos', `${t}_${k}`), s => cb(s.exists() ? s.data({ serverTimestamps: 'estimate' }) : null), () => cb(null)); },
    async hint(h, t) {
      const tm = await data('hunts', h, 'teams', t), b = F.writeBatch(db); if (!tm || tm.hints.includes(tm.done)) return;
      b.update(d('hunts', h, 'teams', t), { hints: [...tm.hints, tm.done] }); logTo(b, h, t, 'hint', tm.done);
      try { await b.commit(); } catch (e) { throw problem(e); }
    },
    async feedback(h, t, rating, text) { await F.setDoc(d('hunts', h, 'feedback', t), { rating, text, at: stamp() }); }
  };
  return api;
}
