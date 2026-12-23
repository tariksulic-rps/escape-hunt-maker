// How answers are compared. Teachers and students should never lose because of a capital letter,
// a space, a comma instead of a dot, or a missing č.
export function normalise(input) {
  let s = String(input ?? '').trim().toUpperCase().replace(/Đ/g, 'D').replace(/[−–]/g, '-');
  s = s.normalize('NFD').replace(/\p{M}/gu, '');
  const num = s.replace(/\s/g, '').replace(',', '.');
  if (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(num) && num.replace(/\D/g, '').length < 15) return String(Number(num));
  const letters = s.replace(/[^\p{L}\p{N}]/gu, '');
  return letters || s.replace(/\s/g, '').slice(0, 60);      // answers made only of symbols, like "+" or "!="
}
export const normaliseAll = list => [...new Set(list.map(normalise).filter(Boolean))];

export const lines = s => String(s || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
export const blocks = s => String(s || '').split(/\r?\n\s*\r?\n/).map(x => lines(x)).filter(b => b.length);
export const onlyLetters = s => normalise(s).replace(/[^A-Z]/g, '');
export const clean = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

export function duration(ms) {
  const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
