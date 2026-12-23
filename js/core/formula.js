// Small, safe calculator for "Number lock" puzzles: + - * / ^ ( ) and a few functions. No eval().
const FN = { sqrt: Math.sqrt, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil,
  sin: x => Math.sin(x * Math.PI / 180), cos: x => Math.cos(x * Math.PI / 180), tan: x => Math.tan(x * Math.PI / 180), log: Math.log10, ln: Math.log };

export function calculate(src, vars = {}) {
  const t = String(src).replace(/,/g, '.').match(/\d+\.?\d*|\.\d+|[A-Za-z]+|[-+*/^()%]/g) || [];
  if (t.join('') !== String(src).replace(/,/g, '.').replace(/\s/g, '')) throw new Error('This formula has a sign I do not understand.');
  let i = 0;
  const sum = () => { let v = prod(); while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + prod() : v - prod(); return v; };
  const prod = () => { let v = unary(); while (t[i] === '*' || t[i] === '/' || t[i] === '%') { const o = t[i++], r = unary(); v = o === '*' ? v * r : o === '/' ? v / r : v % r; } return v; };
  const unary = () => t[i] === '-' ? (i++, -unary()) : power();
  const power = () => { const v = atom(); if (t[i] === '^') { i++; return Math.pow(v, unary()); } return v; };
  const atom = () => {
    const x = t[i++];
    if (x === undefined) throw new Error('The formula is not finished.');
    if (x === '(') { const v = sum(); if (t[i++] !== ')') throw new Error('A bracket is missing in the formula.'); return v; }
    if (/^[\d.]/.test(x)) return Number(x);
    if (/^[A-Za-z]+$/.test(x)) {
      if (x in vars) return vars[x];
      if (x.toLowerCase() === 'pi') return Math.PI;
      if (FN[x.toLowerCase()]) { if (t[i] !== '(') throw new Error(`Write ${x}( ... ) with brackets.`); return FN[x.toLowerCase()](atom()); }
      throw new Error(`"${x}" is not in your list of numbers.`);
    }
    throw new Error('Check the formula near "' + x + '".');
  };
  const v = sum();
  if (i < t.length) throw new Error('Check the formula near "' + t[i] + '".');
  if (!Number.isFinite(v)) throw new Error('The formula divides by zero for some teams.');
  return v;
}

// "a = 2..9" (step: "a = 2..9 step 0.5") or "a = 3, 5, 8"
export function parseRanges(text) {
  return String(text || '').split(/\r?\n|;/).map(s => s.trim()).filter(Boolean).map(line => {
    const m = line.match(/^([A-Za-z])\s*=\s*(.+)$/);
    if (!m) throw new Error(`Write "${line}" like this: a = 2..9`);
    const r = m[2].match(/^(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)(?:\s*step\s*([\d.]+))?$/i);
    let values;
    if (r) {
      const lo = Number(r[1]), hi = Number(r[2]), st = Number(r[3] || 1);
      if (!(hi >= lo && st > 0 && (hi - lo) / st < 5000)) throw new Error(`Check the numbers in "${line}".`);
      values = []; for (let v = lo; v <= hi + 1e-9; v += st) values.push(Math.round(v * 1e6) / 1e6);
    } else values = m[2].split(',').map(x => Number(x.trim()));
    if (!values.length || values.some(v => !Number.isFinite(v))) throw new Error(`Check the numbers in "${line}".`);
    return { name: m[1], values };
  });
}
