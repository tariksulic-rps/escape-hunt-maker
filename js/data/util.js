export class HuntError extends Error { constructor(code, msg) { super(msg || code); this.code = code; } }
export const imagesOf = d => [...new Set(d.stops.map(s => s.cfg?.image).filter(Boolean))];
// what the server keeps for one team; big content travels as text (json) so any shape is allowed
export const packDoc = d => { const { kind, k, guess, ...rest } = d; return { kind, k, ...(guess ? { guess } : {}), json: JSON.stringify(rest) }; };
export const unpackDoc = d => d && { kind: d.kind, k: d.k, ...JSON.parse(d.json || '{}') };
export const newTeamDoc = (slot, b) => ({ slot, name: '', face: 0, done: 0, open: b.open, start: null, last: null, fin: null, hints: [], hidden: false, clean: 0, miss: 0, bonus: false, adj: 0, wave: null });
export const nextOpen = (keys, k) => (String(k + 1) in keys.g ? k : k + 1);
export const teamCode = (slot, join) => `${slot + 1}-${join}`;
export function readTeamCode(s) { const m = String(s).toUpperCase().match(/(\d{1,2})\s*-?\s*([A-Z0-9]{4})$/); return m && { slot: Number(m[1]) - 1, join: m[2] }; }
// id of the reply to one guess (guesses may contain signs that are not allowed in an id)
export const replyId = (k, guess) => `r${k}_${encodeURIComponent(guess).slice(0, 90)}`;
