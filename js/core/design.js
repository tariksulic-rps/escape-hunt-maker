// A DESIGN is what a teacher makes: theme + puzzles + rules. It is plain data and can be saved, shared or exported.
// A GAME is one run of a design, with its own teams, passwords and leaderboard.
import { randomCode } from './rng.js';
import { clean, plural } from './text.js';
import { puzzleById } from '../puzzles/index.js';
import { themeOf } from '../themes/index.js';
import { LIMITS } from '../config.js';
import { ctxFor, finalWords } from './build.js';

export const newBonus = () => ({ on: false, place: '', minutes: 3, code: randomCode(6) });
export const DEFAULT_SETTINGS = { teams: 8, teamSize: 3, clock: 'together', limitMin: 45, penalty: 5, lockEvery: 3, lockSec: 30, mixed: true, survey: true, paper: false, reward: true };

export function newStop(type) {
  const p = puzzleById(type);
  return { id: randomCode(6), type, title: '', place: '', riddle: '', qr: true, code: randomCode(6), story: '', hint: '', level: p.level, cfg: structuredClone(p.defaults) };
}
export function newDesign(over = {}) {
  const d = { v: 1, id: 'd' + randomCode(10), title: '', subject: '', lang: 'en', themeId: 'lockdown', colors: {}, words: {}, seed: randomCode(8), settings: { ...DEFAULT_SETTINGS }, stops: [],
    final: { on: true, qr: true, place: '', riddle: '', code: randomCode(6), words: '' }, bonus: newBonus(), media: {}, ...over };
  d.settings = { ...DEFAULT_SETTINGS, ...(over.settings || {}) }; d.bonus = { ...newBonus(), ...(over.bonus || {}) };
  return d;
}
// Templates are written short. This fills in everything they leave out, with fresh codes.
export function fromTemplate(t) {
  const { stops, final, id, blurb, ...rest } = t;
  return newDesign({ ...structuredClone(rest), stops: stops.map(s => ({ ...newStop(s.type), qr: !!s.place, ...structuredClone(s), cfg: { ...newStop(s.type).cfg, ...structuredClone(s.cfg || {}) } })),
    final: { ...newDesign().final, qr: !!final?.place, ...(final || {}) } });
}
export function copyDesign(d, title) {
  const c = structuredClone(d); c.id = 'd' + randomCode(10); c.title = title || `${d.title} (copy)`; delete c.shared; delete c.owner; delete c.ownerName; delete c.updatedAt; return c;
}
export const stopName = (s, i) => s.title || puzzleById(s.type)?.name || `Puzzle ${i + 1}`;

// Everything that would go wrong on the day, in plain words. at = index of the puzzle, 'final', 'look' or 'rules'.
export function problems(d) {
  const out = [], add = (at, msg, soft = false) => out.push({ at, msg, soft });
  if (!clean(d.title, 60)) add('look', 'Give the hunt a name.');
  if (!d.stops.length) add('stops', 'Add at least one puzzle.');
  if (d.stops.length > LIMITS.stops) add('stops', `Use ${LIMITS.stops} puzzles or fewer.`);
  d.stops.forEach((s, i) => {
    const p = puzzleById(s.type); if (!p) return add(i, 'This puzzle type does not exist any more. Remove it.');
    let list; try { list = p.check(s.cfg, ctxFor(d, s, 0, 'check')); } catch (e) { list = [e.message]; }
    list.forEach(m => add(i, m));
    if (!list.length) { try { p.make(s.cfg, ctxFor(d, s, 0, 'check')); } catch (e) { add(i, 'This puzzle cannot be made: ' + e.message); } }
    if (s.qr && !s.riddle?.trim()) add(i, 'Write a clue that leads to its QR card.');
    if (!s.qr && ['cipher', 'morse', 'coords'].includes(s.type) && !s.place?.trim()) add(i, 'Write where the printed sheet will hang, so teams can find it.');
    if (s.qr && !s.place?.trim()) add(i, 'Write where the QR card will hang (only you see this).', true);
  });
  if (d.final.on) {
    if (d.stops.length < 3) add('final', 'The final lock needs at least 3 puzzles before it.');
    else if (d.final.words?.trim() && !finalWords(d).length) add('final', `The final word needs exactly ${plural(d.stops.length, 'letter')}, one for each puzzle.`);
    if (d.final.qr && !d.final.riddle?.trim()) add('final', 'Write a clue that leads to the last QR card.');
  }
  if (d.bonus?.on && !d.bonus.place?.trim()) add('rules', 'Write where you will hide the golden card.', true);
  const st = d.settings;
  if (!(st.teams >= 1 && st.teams <= LIMITS.teams)) add('rules', `Choose 1 to ${LIMITS.teams} teams.`);
  const stations = d.stops.filter(s => s.qr).length;
  if (st.mixed && stations && st.teams / d.stops.length > 4) add('rules', `About ${Math.ceil(st.teams / d.stops.length)} teams will stand at each place at the same time. More puzzles or fewer teams would help.`, true);
  return out;
}
// A rough plan for the lesson, from the level of each puzzle and the walking. Not a promise: every class is different.
export function estimate(d) {
  const min = d.stops.reduce((s, x) => s + ({ easy: 3, medium: 5, hard: 8 }[puzzleById(x.type)?.level] || 4) + (x.qr ? 2 : 0), 0) + (d.final.on ? 2 + (d.final.qr ? 2 : 0) : 0); const r = x => Math.max(5, Math.round(x / 5) * 5);
  return [r(min), r(min * 1.5)];
}
// Hunts saved before a new setting existed get its default.
export const upgrade = d => ({ ...d, lang: d.lang || 'en', bonus: { ...newBonus(), ...(d.bonus || {}) }, settings: { ...DEFAULT_SETTINGS, ...d.settings } });
export { themeOf };
