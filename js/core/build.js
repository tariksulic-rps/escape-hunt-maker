// Turns a design into each team's own version of the hunt. Runs in the teacher's browser when they launch a game.
import { rng, randomCode } from './rng.js';
import { onlyLetters, lines, normaliseAll, normalise } from './text.js';
import { WORDS, wordsOfLength } from './words.js';
import { puzzleById } from '../puzzles/index.js';
import { themeOf } from '../themes/index.js';
import { replyId } from '../data/util.js';
import { translator } from './lang.js';
import { WORDS_BS } from '../themes/bs.js';

export const ctxFor = (d, stop, team, gameSeed) => ({ rng: rng(`${gameSeed}/${stop.id}/${team}`), fixed: rng(`${d.seed}/${stop.id}`), team, theme: themeOf(d), lang: d.lang || 'en', t: translator(d.lang), words: wordsFor(d) });
const wordsFor = d => (d.lang === 'bs' ? WORDS_BS : WORDS);

// A printed sheet without its own QR card: tell the team where it hangs.
export const sheetNote = (s, t = x => x) => (!s.qr && s.place?.trim() && ['cipher', 'morse', 'coords'].includes(s.type) ? [{ t: 'note', v: t('The printed sheet is here: {p}', { p: s.place.trim() }) }] : []);

export function finalWords(d) {
  const n = d.stops.length, own = lines(d.final.words).flatMap(l => l.split(',')).map(onlyLetters).filter(Boolean);
  return own.length ? own.filter(w => w.length === n) : wordsOfLength(n, [...themeOf(d).list, ...wordsFor(d)]);
}

// Which puzzle a team gets first, second ... With "mixed", teams start at different places so nobody queues or follows.
export function routeOf(d, team) {
  const n = d.stops.length, ids = d.stops.map((_, i) => i);
  if (!d.settings.mixed || n < 2) return ids;
  const lap = Math.floor(team / n), turned = ids.map((_, i) => ids[(i + team) % n]);
  return lap % 2 ? [turned[0], ...turned.slice(1).reverse()] : turned;
}

// -> { code, docs: {id: data}, keys: {join, a, g}, sheet: [...] }   keys are never readable by phones
export function buildTeam(d, team, gameSeed) {
  const r = rng(`${gameSeed}/team/${team}`), route = routeOf(d, team), t = translator(d.lang), docs = {}, a = {}, g = {}, sheet = [];
  const total = route.length + (d.final.on ? 1 : 0);
  let word = '', place = [];
  if (d.final.on) {
    const pool = finalWords(d); word = pool.length ? r.pick(pool) : r.shuffle([...'ABCDEFGHKLMNPRTUVWXY']).slice(0, route.length).join('');
    place = r.shuffle(route.map((_, i) => i));       // place[k] = which letter of the word the k-th solved puzzle gives
  }
  const put = (k, stop, m, title) => {
    const hint = stop.hint?.trim() || m.hint || '';
    docs['s' + k] = { kind: 's', k, title, level: stop.level || '', story: stop.story || '', blocks: [...m.blocks, ...sheetNote(stop, t)], input: m.input, hasHint: !!hint };
    a[k] = normaliseAll(m.answers);
    if (stop.qr) { g[k] = stop.code; docs['w' + k] = { kind: 'w', k, riddle: stop.riddle || '' }; }
    if (hint) docs['h' + k] = { kind: 'h', k, text: hint };
    for (const [guess, text] of Object.entries(m.replies || {})) { const key = normalise(guess); if (key && !a[k].includes(key)) docs[replyId(k, key)] = { kind: 'r', k, guess: key, text }; }
    sheet.push({ k, title, place: stop.qr ? stop.place : '', answer: m.shown || m.answers[0], stop: stop.id || 'final' });
  };
  route.forEach((si, k) => {
    const s = d.stops[si], p = puzzleById(s.type);
    put(k, s, p.make(s.cfg, ctxFor(d, s, team, gameSeed)), s.title || p.name);
    if (d.final.on) docs['p' + k] = { kind: 'p', k, n: place[k] + 1, letter: word[place[k]] };
  });
  if (d.final.on) {
    const pieces = [...word].map((l, i) => `${i + 1} = ${l}`).join(', ');
    put(route.length, { ...d.final, title: '', level: 'hard', story: '', hint: '' }, {
      blocks: [{ t: 'text', v: t('Every puzzle gave you one letter with a number. Put all {n} letters in order, from number 1 to number {n}.', { n: word.length }) }],
      answers: [word], shown: word, hint: t('Your letters: {l}', { l: pieces }), input: { mode: 'text', label: t('The final word') } }, t('The final lock'));
  }
  const join = randomCode(4);
  docs.c = { kind: 'c', k: 0, code: join };
  return { docs, keys: { join, a, g, total, bonus: d.bonus?.on ? d.bonus.code : '' }, sheet, open: g[0] ? -1 : 0, total };
}

// What everybody may see about a game (no answers in here).
export const gameInfo = d => {
  const s = d.settings, th = themeOf(d); delete th.list;
  return { title: d.title.trim(), subject: d.subject || '', theme: th, total: d.stops.length + (d.final.on ? 1 : 0), clock: s.clock, limitMin: Number(s.limitMin) || 0, penalty: Number(s.penalty) || 0,
    lockEvery: Number(s.lockEvery) || 0, lockSec: Number(s.lockSec) || 0, survey: !!s.survey, paper: !!s.paper, letters: d.final.on ? d.stops.length : 0, teamSize: Number(s.teamSize) || 3, lang: d.lang || 'en', reward: !!s.reward, bonusMin: d.bonus?.on ? Number(d.bonus.minutes) || 0 : 0, pauses: [], pausedAt: null, extraSec: 0, say: null, designId: d.id };
};

// Everything to print for a design: the same for every team and every game.
export function materials(d) {
  const out = [];
  d.stops.forEach((s, i) => { const p = puzzleById(s.type); if (p?.materials) p.materials(s.cfg, ctxFor(d, s, 0, 'print')).forEach(m => out.push({ ...m, stop: i, name: s.title || p.name, place: s.place })); });
  return out;
}
export const stations = d => [...d.stops.map((s, i) => ({ ...s, n: i + 1 })), ...(d.final.on ? [{ ...d.final, type: 'final', title: 'The final lock', n: d.stops.length + 1 }] : [])].filter(s => s.qr);

// ----- time and ranking -----
export const CLEAN_FOR_HINT = 3;                                                   // so many puzzles without a mistake = one free hint
export const freeHints = (game, t) => (game.reward ? Math.floor((t.clean || 0) / CLEAN_FOR_HINT) : 0);
export const paidHints = (game, t) => Math.max(0, (t.hints || []).length - freeHints(game, t));
export const hintMs = (game, t) => paidHints(game, t) * game.penalty * 60000;
// minutes added or taken away: paid hints, the golden card, and what the teacher gave
export const penaltyMs = (game, t) => hintMs(game, t) + ((t.adj || 0) - (t.bonus ? game.bonusMin || 0 : 0)) * 60000;
// time inside pauses does not count
const pausedMs = (game, a, b) => (game.pauses || []).reduce((s, p) => s + Math.max(0, Math.min(b, p.b) - Math.max(a, p.a)), 0);
const startOf = (game, t) => (game.clock === 'own' ? t.start : game.startAt) || 0;
export const usedMs = (game, t, now) => {
  const start = startOf(game, t); if (!start) return 0; if (game.pausedAt) now = Math.min(now, game.pausedAt);
  const end = t.fin || (t.done > 0 && t.done === game.total ? t.last : 0) || Math.min(now, endOf(game, t) || now);
  return Math.max(0, end - start - pausedMs(game, start, end) + penaltyMs(game, t));
};
export const endOf = (game, t) => game.endAt || (game.clock === 'own' && game.limitMin && t?.start ? t.start + game.limitMin * 60000 + (game.extraSec || 0) * 1000 : 0);
export function ranking(game, teams) {
  const key = t => { const s = startOf(game, t), e = t.fin || t.last || t.start || s; return { t, fin: !!t.fin, at: e - s - pausedMs(game, s, e) + penaltyMs(game, t) }; };
  return teams.filter(t => t.name && !t.hidden).map(key).sort((a, b) => b.fin - a.fin || b.t.done - a.t.done || a.at - b.at || a.t.slot - b.t.slot).map(x => x.t);
}
// Badges: small reasons to be proud besides winning. "Never gave up" needs all teams, so only the big screen and the certificates have it.
export function badges(game, t, all) {
  const out = []; if (!t.fin) return out;
  if (!t.miss) out.push('No mistakes'); if (!(t.hints || []).length) out.push('No hints'); if (t.bonus) out.push('Golden card');
  if (all) { const most = Math.max(...all.filter(x => x.fin && !x.hidden).map(x => x.miss || 0)); if (most >= 5 && t.miss === most) out.push('Never gave up'); }
  return out;
}
