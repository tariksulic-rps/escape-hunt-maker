// Pretend Firebase: same functions as vendor/firebase.js, data in memory, every read and write checked by the real rules file.
import { readFileSync } from 'node:fs';
import { allowed, parseRules, Ts } from './rules-engine.mjs';
export const world = { docs: new Map(), now: Date.UTC(2027, 1, 1, 10), reads: 0, writes: 0, auto: 0, rules: parseRules(readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')), subs: new Set() };
const NOW = { __now: true }, deny = (w) => Object.assign(new Error('permission-denied ' + w), { code: 'permission-denied' });
const checkShape = (v, inArr = false) => { if (v === undefined) throw Error('Firestore refuses undefined'); if (Array.isArray(v)) { if (inArr) throw Error('Firestore refuses an array inside an array'); v.forEach(x => checkShape(x, true)); } else if (v && typeof v === 'object' && !(v instanceof Ts) && !v.__now) Object.values(v).forEach(x => checkShape(x)); };
const settle = v => (v && v.__now ? new Ts(world.now) : Array.isArray(v) ? v.map(settle) : v && typeof v === 'object' && !(v instanceof Ts) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, settle(x)])) : v);
export function client(auth) {
  const user = auth && { uid: auth.uid, email: auth.token?.email, displayName: auth.name, isAnonymous: !auth.token?.email }, db = {};
  const can = (op, path, after = p => world.docs.get(p)) => allowed(world.rules, { op, path, auth, time: new Ts(world.now), before: p => world.docs.get(p), after });
  const snap = (path, d) => ({ id: path.split('/').pop(), ref: { path }, exists: () => d !== undefined, data: () => (d === undefined ? undefined : structuredCloneTs(d)) });
  const commit = async list => {
    world.now += 5; const next = new Map(), look = p => (next.has(p) ? next.get(p) : world.docs.get(p)), ops = [];
    if (list.length > 500) throw Error('more than 500 writes in one batch');
    for (const [k, ref, data] of list) { const cur = look(ref.path); if (k === 'delete') { next.set(ref.path, undefined); ops.push(['delete', ref.path]); continue; } checkShape(data); const v = settle(data); if (k === 'update') { if (cur === undefined) throw deny('update of a missing document'); next.set(ref.path, { ...cur, ...v }); } else next.set(ref.path, v); if (JSON.stringify(next.get(ref.path)).length > 1e6) throw Error('document over 1 MB'); ops.push([world.docs.get(ref.path) === undefined ? 'create' : 'update', ref.path]); }
    for (const [op, path] of ops) if (!can(op, path, look)) throw deny(op + ' ' + path);
    for (const [p, v] of next) v === undefined ? world.docs.delete(p) : world.docs.set(p, v); world.writes += ops.length; world.subs.forEach(f => f());
  };
  const inCol = path => [...world.docs.keys()].filter(p => p.startsWith(path + '/') && !p.slice(path.length + 1).includes('/'));
  const list = async q => { const hit = inCol(q.path).filter(p => (q.where || []).every(([f, , v]) => world.docs.get(p)[f] === v)); for (const p of hit) { if (!can('list', p)) throw deny('list ' + p); world.reads++; } return { docs: hit.map(p => snap(p, world.docs.get(p))) }; };
  return { initializeApp: () => ({}), getAuth: () => ({}), getFirestore: () => db, onAuthStateChanged: (_, f) => { queueMicrotask(() => f(user)); return () => {}; }, signInAnonymously: async () => ({ user }), signOut: async () => {},
    doc: (a, ...p) => (a === db ? { path: p.join('/') } : { path: `${a.path}/auto${++world.auto}` }), collection: (_, ...p) => ({ path: p.join('/') }), where: (...w) => w, query: (c, ...w) => ({ ...c, where: w }),
    getDoc: async r => { world.reads++; if (!can('get', r.path)) throw deny('get ' + r.path); return snap(r.path, world.docs.get(r.path)); }, getDocs: list, setDoc: (r, d) => commit([['set', r, d]]), updateDoc: (r, d) => commit([['update', r, d]]), deleteDoc: r => commit([['delete', r]]),
    writeBatch: () => { const l = []; return { set: (r, d) => l.push(['set', r, d]), update: (r, d) => l.push(['update', r, d]), delete: r => l.push(['delete', r]), commit: () => commit(l) }; }, serverTimestamp: () => NOW, Timestamp: { fromMillis: ms => new Ts(ms) },
    onSnapshot: (r, f) => { const go = async () => f(r.path.split('/').length % 2 ? await list(r) : snap(r.path, world.docs.get(r.path))); world.subs.add(go); go(); return () => world.subs.delete(go); } };
}
const structuredCloneTs = v => (v instanceof Ts ? v : Array.isArray(v) ? v.map(structuredCloneTs) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, structuredCloneTs(x)])) : v);
