// Random numbers that can be repeated: the same seed always gives the same cards and passwords.
// That is why printed cards still work when you run the same hunt again next week.
export function rng(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (const ch of String(seed)) { h = Math.imul(h ^ ch.codePointAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const pick = arr => arr[Math.floor(next() * arr.length)];
  const shuffle = arr => {
    const a2 = arr.slice();
    for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; }
    return a2;
  };
  return { next, int, pick, shuffle };
}

// Letters and digits that are easy to read aloud (no O/0, I/1, S/5 ...).
export const SAFE = 'ABCDEFGHJKLMNPQRTUVWXY346789';
export const randomCode = (n, r = { pick: a => a[crypto.getRandomValues(new Uint32Array(1))[0] % a.length] }) =>
  Array.from({ length: n }, () => r.pick([...SAFE])).join('');
