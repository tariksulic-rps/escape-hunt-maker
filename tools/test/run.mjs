// node tools/test/run.mjs   Checks puzzles, templates, answers, and plays full games (demo database AND the real Firebase rules).
import assert from 'node:assert/strict';
import { normalise } from '../../js/core/text.js';
import { calculate, parseRanges } from '../../js/core/formula.js';
import { PUZZLES, puzzleById } from '../../js/puzzles/index.js';
import { TEMPLATES } from '../../js/templates/index.js';
import { THEMES, themeOf } from '../../js/themes/index.js';
import { fromTemplate, newDesign, newStop, problems } from '../../js/core/design.js';
import { buildTeam, materials, ranking, routeOf, usedMs } from '../../js/core/build.js';
import { contrast } from '../../js/ui/world.js';
import { localBackend } from '../../js/data/local.js';
import { firebaseBackend } from '../../js/data/firebase.js';
import { teamCode, readTeamCode } from '../../js/data/util.js';
import { FACES } from '../../js/ui/faces.js';
import { client, world } from './fake-firebase.mjs';
let n = 0; const test = async (name, f) => { try { await f(); n++; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n     ' + (e.stack || e)); process.exitCode = 1; } };
const refuses = (p, code) => assert.rejects(p, e => !code || e.code === code || assert.fail(`wrong error: ${e.code} ${e.message}`));

await test('answers forgive capitals, spaces, commas and č ć ž š đ', () => {
  for (const [a, b] of [['Ivo Andrić', 'ivo andric'], ['3,50', '3.5'], ['Đurđevdan', 'djurdjevdan'.replace(/dj/g, 'd')], [' -4 ', '−4'], ['1 000', '1000'], ['Baščaršija!', 'BASCARSIJA'], ['007', '7'], ['ne-ka', 'NEKA']]) assert.equal(normalise(a), normalise(b), a);
  assert.notEqual(normalise('4'), normalise('-4')); assert.equal(normalise('!='), '!='); assert.equal(normalise('   '), '');
});
await test('formulas', () => { const f = (s, v) => calculate(s, v); assert.equal(f('2+3*4'), 14); assert.equal(f('-2^2'), -4); assert.equal(f('(d - b)/(a-c)', { a: 5, b: 2, c: 4, d: 60 }), 58); assert.equal(f('sqrt(h^2+d^2)', { h: 3, d: 4 }), 5); assert.equal(f('2^-1'), .5); for (const bad of ['2+', 'x*2', 'alert(1)', '2;3', '1/0', '(2']) assert.throws(() => f(bad)); assert.deepEqual(parseRanges('a = 2..8 step 2')[0].values, [2, 4, 6, 8]); assert.throws(() => parseRanges('a: 3')); });
await test('team codes', () => assert.deepEqual(readTeamCode(teamCode(11, 'K7MP').toLowerCase()), { slot: 11, join: 'K7MP' }));
await test('every ready-made hunt is complete and works for 60 teams', () => {
  for (const t of TEMPLATES) { const d = fromTemplate(t); assert.deepEqual(problems(d).filter(p => !p.soft), [], t.id); materials(d); for (let i = 0; i < 60; i++) { const b = buildTeam(d, i, 'test'); assert.equal(Object.keys(b.keys.a).length, b.total); for (const a of Object.values(b.keys.a)) assert.ok(a.length && a.every(Boolean)); assert.ok(!JSON.stringify(Object.values(b.docs).filter(x => x.kind === 's').map(x => x.input.mode === 'text' ? x : 0)).includes(`"${b.keys.a[b.total - 1][0]}"`), 'the final word is visible'); } }
});
await test('every puzzle type explains what is missing and never crashes when empty', () => { const d = newDesign({ title: 'x' }); d.stops = PUZZLES.map(p => newStop(p.id)); assert.ok(Array.isArray(problems(d))); for (const p of PUZZLES) for (const f of p.fields) assert.ok(f.k && f.label && f.type, p.id); });
await test('printed cards stay the same for every game, passwords do not', () => { const d = fromTemplate(TEMPLATES[1]); assert.deepEqual(materials(d), materials(structuredClone(d))); const a = buildTeam(d, 0, 'game1'), b = buildTeam(d, 0, 'game2'); assert.deepEqual(a.keys.g, b.keys.g); assert.notDeepEqual(a.keys.a, b.keys.a); });
await test('mixed routes: every team gets every puzzle, first stops are spread out', () => { const d = fromTemplate(TEMPLATES[0]), first = {}; for (let t = 0; t < 10; t++) { const r = routeOf(d, t); assert.deepEqual([...r].sort(), [0, 1, 2, 3, 4]); first[r[0]] = (first[r[0]] || 0) + 1; } assert.ok(Object.values(first).every(x => x === 2)); });
await test('theme colours are readable', () => { for (const t of THEMES) { const c = t.colors; assert.ok(contrast(c.text, c.bg) >= 4.5 && contrast(c.text, c.panel) >= 4.5 && contrast(c.onAccent, c.accent) >= 4.5 && contrast(c.dim, c.panel) >= 4.5 && contrast(c.dim, c.bg) >= 4.5 && contrast(c.bad, c.panel) >= 4.5, `${t.id} ${[['text/bg', c.text, c.bg], ['btn', c.onAccent, c.accent], ['dim/panel', c.dim, c.panel], ['dim/bg', c.dim, c.bg], ['bad', c.bad, c.panel]].map(([n2, a, b]) => n2 + ' ' + contrast(a, b).toFixed(1))}`); } });
await test('ranking: finished first, then most solved, then fastest, hints cost time', () => { const g = { clock: 'together', startAt: 1, penalty: 5, total: 3 }, t = (slot, done, last, fin, hints = []) => ({ slot, name: 'T' + slot, done, last, fin, hints }); assert.deepEqual(ranking(g, [t(0, 2, 5e5), t(1, 3, 9e5, 9e5), t(2, 3, 8e5, 8e5, [1]), t(3, 2, 3e5), { ...t(4, 3, 1, 1), hidden: true }]).map(x => x.slot), [1, 2, 3, 0]); assert.equal(usedMs(g, t(2, 3, 8e5, 8e5, [1]), 0), 8e5 - 1 + 3e5); });

// ---------- a whole game, the same script for both databases ----------
async function play(make, tickTime) {
  const host = make('teacher'), d = fromTemplate(TEMPLATES[1]); d.settings = { ...d.settings, teams: 3, clock: 'together', limitMin: 30, lockEvery: 3, lockSec: 30 };
  d.stops[0] = { ...newStop('question'), title: 'Picture', qr: false, cfg: { bank: 'Capital of Norway?\n= Oslo\n? Bergen: Not the capital', image: 'm1' } }; d.media.m1 = 'data:image/jpeg;base64,AAAA';
  await host.init(); await host.saveDesign(d); assert.equal((await host.listDesigns()).length, 1); const back = await host.getDesign(d.id); assert.equal(back.media.m1, d.media.m1); assert.deepEqual(back.stops, d.stops);
  const h = await host.launch(back), A = make('a'), A2 = make('a2'), B = make('b'); for (const x of [A, A2, B]) await x.init({ student: true });
  assert.equal((await A.getGame(h)).status, 'lobby'); const a = await A.claim(h, 'Foxes', ['Ana', 'Emir'], FACES.length - 1), b = await B.claim(h, 'Owls', ['Iva']); assert.notEqual(a, b); await refuses(A2.claim(h, 'foxes', ['X']), 'nametaken');
  assert.equal(await A.read(h, a, 's0'), null, 'puzzle visible before the start'); await refuses(A.guess(h, a, 0, 'OSLO', 'Oslo'));
  const code = teamCode(a, (await A.read(h, a, 'c')).code); await refuses(A2.join(h, code.slice(0, -1) + (code.endsWith('A') ? 'B' : 'A')), 'badcode'); assert.equal(await A2.join(h, code), a);
  await host.startGame(h); const g = await A.getGame(h); assert.equal(g.status, 'live'); assert.equal(g.endAt - g.startAt, 30 * 60000); assert.equal(await A.getMedia(h, 'm1'), d.media.m1);
  const { keys } = await host.hostData(h), K = keys[a]; assert.equal((await A.read(h, a, 's0')).title, 'Picture');
  for (const id of ['s1', 'w1', 'h0', 'p0', 'r0_BERGEN']) assert.equal(await A.read(h, a, id), null, id + ' readable too early'); assert.equal(await B.read(h, a, 's0'), null, 'another team can read');
  assert.equal((await A.guess(h, a, 0, 'BERGEN', 'Bergen')).right, false); assert.equal((await A.read(h, a, 'r0_BERGEN')).text, 'Not the capital'); await A.guess(h, a, 0, 'X', 'x'); await A.guess(h, a, 0, 'Y', 'y'); await refuses(A.guess(h, a, 0, 'OSLO', 'Oslo'), 'wait'); await refuses(A2.guess(h, a, 0, 'OSLO', 'Oslo'), 'wait'); tickTime(31000);
  assert.equal((await A2.guess(h, a, 0, 'OSLO', 'Oslo')).right, true); assert.equal((await A.read(h, a, 'p0')).kind, 'p');
  assert.ok((await A.read(h, a, 'w1')).riddle); assert.equal(await A.read(h, a, 's1'), null, 'puzzle open without scanning'); assert.equal(await A.scan(h, a, K.g[2]), false, 'a later card opened it'); assert.equal(await A.scan(h, a, K.g[1]), true); assert.ok(await A.read(h, a, 's1'));
  await A.hint(h, a); assert.ok((await A.read(h, a, 'h1')).text); await A.hint(h, a);
  for (let k = 1; k < K.total; k++) { if (K.g[k] && k > 1) assert.equal(await A.scan(h, a, K.g[k]), true, 'scan ' + k); tickTime(1000); assert.equal((await A.guess(h, a, k, K.a[k][0], 'ok')).right, true, 'solve ' + k); }
  await A.feedback(h, a, 9, 'more'); const teams = await new Promise(r => { const off = host.watchTeams(h, t => { if (t.length) { r(t); queueMicrotask(() => off()); } }); }), t = teams.find(x => x.slot === a); assert.equal(t.done, K.total); assert.equal(t.face, FACES.length - 1); assert.ok(t.fin && t.hints.length === 1);
  await host.addTeams(h, 2); const c = make('c'); await c.init({ student: true }); assert.ok((await c.claim(h, 'Late', ['L'])) >= 2);
  await host.hostTeam(h, b, { done: 1, open: 0, last: host.now() }); assert.equal(await B.scan(h, b, keys[b].g[1]), true); await host.freeTeam(h, b); assert.equal(await B.myTeam(h), null);
  tickTime(31 * 60000); const c2 = await c.myTeam(h); await refuses(c.guess(h, c2, 0, 'OSLO', 'Oslo'), 'over'); await host.updateGame(h, { status: 'ended' }); await refuses(B.claim(h, 'Too late', ['x']), 'over');
  const x = await host.hostData(h); assert.ok(x.log.filter(e => e.what === 'solve').length >= K.total); assert.equal(x.feedback[a].rating, 9); assert.deepEqual(x.crew[a].members, ['Ana', 'Emir']);
  await host.deleteGame(h); assert.equal(await host.getGame(h), null); return { h };
}
await test('full game in the demo database', async () => { const real = Date.now; let add = 0; Date.now = () => real() + add; try { await play(dv => localBackend({ device: dv, store: 'test' }), ms => { add += ms; }); } finally { Date.now = real; } });
const people = { teacher: { uid: 'T1', name: 'Teacher', token: { email: 'a.teacher@rps.edu.ba', email_verified: true } }, colleague: { uid: 'T2', name: 'Colleague', token: { email: 'c@sarajevo.rps.edu.ba', email_verified: true } }, stranger: { uid: 'S1', token: { email: 'x@gmail.com', email_verified: true } }, faker: { uid: 'S2', token: { email: 'x@evilrps.edu.ba', email_verified: true } }, unverified: { uid: 'S3', token: { email: 'x@rps.edu.ba', email_verified: false } } };
const real = Date.now;
await test('full game with Firebase code against firestore.rules', async () => { Date.now = () => world.now; try { await play(dv => firebaseBackend(client(people[dv] || { uid: 'phone-' + dv })), ms => { world.now += ms; }); assert.equal([...world.docs.keys()].filter(k => k.startsWith('hunts/')).length, 0, 'something was left after deleting the game'); } finally { Date.now = real; } });
await test('who may do what (students trying to cheat, strangers, colleagues)', async () => {
  Date.now = () => world.now; const T = firebaseBackend(client(people.teacher)), P = client({ uid: 'p1' }), p = firebaseBackend(P), Q = client({ uid: 'p2' }), q = firebaseBackend(Q); await T.init(); await p.init({ student: true }); await q.init({ student: true });
  const d = fromTemplate(TEMPLATES[0]); d.settings.teams = 3; await T.saveDesign(d); const h = await T.launch(d), a = await p.claim(h, 'Cheaters', ['C']), b = await q.claim(h, 'Honest', ['H']); await T.startGame(h); const no = (pr, why) => assert.rejects(pr, e => e.code === 'permission-denied' || assert.fail(why + ': ' + e.message), why), D = (...x) => P.doc(P.getFirestore(), 'hunts', h, ...x.map(String)), now = P.serverTimestamp();
  await no(P.getDoc(D('keys', a)), 'reads answers'); await no(P.getDoc(D('private', 'design')), 'reads the design'); await no(P.getDocs({ path: `hunts/${h}/keys` }), 'lists answers'); await no(P.getDocs({ path: `hunts/${h}/teams/${a}/docs` }), 'lists own puzzles'); await no(P.getDocs({ path: `hunts/${h}/phones` }), 'lists phones'); await no(P.getDoc(D('crew', b)), 'reads names of others'); await no(P.getDoc(P.doc(P.getFirestore(), 'designs', d.id)), 'reads designs');
  for (const [why, x] of Object.entries({ 'jumps to the end': { done: 6, open: 6, last: now, fin: now }, 'solves without a guess': { done: 1, open: 1, last: now }, 'renames itself': { name: 'New' }, 'changes the mascot later': { face: 2 }, 'resets the clock': { start: now, last: now }, 'opens without scanning': { open: 0 }, 'hides itself': { hidden: true }, 'removes hints': { hints: [] , done: 0, slot: 9 } })) await no(P.updateDoc(D('teams', a), x), why);
  await no(P.updateDoc(D('teams', b), { hidden: true }), 'touches another team'); await no(P.updateDoc(P.doc(P.getFirestore(), 'hunts', h), { status: 'ended' }), 'ends the game'); await no(P.setDoc(D('phones', 'p1'), { t: String(b), code: 'AAAA', at: now }), 'switches team with a wrong code'); await no(P.setDoc(D('tries', b), { guess: 'X', k: 0, n: 1, at: now }), 'guesses for others'); await no(P.setDoc(D('feedback', a), { rating: 10, text: '', at: now }), 'rates before the end');
  const K = (await T.hostData(h)).keys[a]; await no(P.setDoc(D('tries', a), { guess: K.a[0][0], k: 0, n: 1, at: now }), 'guesses before scanning'); assert.equal(await p.scan(h, a, K.g[0]), true); await no(P.setDoc(D('tries', a), { guess: 'X', k: 0, n: 0, at: now }), 'resets the wrong counter'); await no(P.setDoc(D('tries', a), { guess: K.a[2][0], k: 2, n: 1, at: now }), 'answers a later puzzle');
  await p.guess(h, a, 0, 'WRONG', 'w'); await no(P.updateDoc(D('teams', a), { done: 1, open: 0, last: now }), 'wrong guess accepted'); assert.equal((await p.guess(h, a, 0, K.a[0][0], 'x')).right, true);
  for (const who of ['stranger', 'faker', 'unverified']) { const C = client(people[who]), X = firebaseBackend(C); const u = await X.init(); if (who === 'stranger') assert.equal(u.teacher, false); await assert.rejects(X.saveDesign(newDesign({ title: 'x' })), who); await assert.rejects(C.getDoc(C.doc(C.getFirestore(), 'designs', d.id)), who); }
  world.docs.set('teachers/x@gmail.com', {}); const X = firebaseBackend(client(people.stranger)); assert.equal((await X.init()).teacher, true, 'extra teacher list'); await X.saveDesign(newDesign({ title: 'x' }));
  const C = firebaseBackend(client(people.colleague)); assert.equal((await C.init()).teacher, true); assert.equal(await C.getDesign(d.id), null, 'colleague reads a private hunt'); await T.saveDesign({ ...d, shared: true }); assert.equal((await C.listShared()).length, 1); assert.equal((await C.getDesign(d.id)).title, d.title); await assert.rejects(C.saveDesign({ ...d, title: 'stolen' })); await assert.rejects(C.updateGame(h, { status: 'ended' })); await assert.rejects(C.hostData(h)); Date.now = real;
});
await test('cost: a 25-team game stays far below the free daily limits (50,000 reads, 20,000 writes)', async () => {
  Date.now = () => world.now; const T = firebaseBackend(client(people.teacher)); await T.init(); const d = fromTemplate(TEMPLATES[1]); d.settings.clock = 'own'; const w0 = world.writes; const h = await T.launch(d), launch = world.writes - w0, r1 = world.reads, w1 = world.writes; const p = firebaseBackend(client({ uid: 'z' })); await p.init({ student: true }); const s = await p.claim(h, 'One', ['x']), K = (await T.hostData(h)).keys[s], r2 = world.reads;
  for (let k = 0; k < K.total; k++) { if (K.g[k]) await p.scan(h, s, K.g[k]); await p.guess(h, s, k, 'NO' + k, 'n'); await p.guess(h, s, k, K.a[k][0], 'y'); } console.log(`     launch ${launch} writes, one team ${world.reads - r2} reads + ${world.writes - w1} writes (without the live screens)`); assert.ok(launch < 3000 && (world.writes - w1) * 25 + launch < 6000); void r1; Date.now = real;
});
void puzzleById; void themeOf; console.log(`\n${n} checks passed`); process.exit(process.exitCode || 0);
