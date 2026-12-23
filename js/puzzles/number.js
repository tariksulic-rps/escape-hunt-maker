import { calculate, parseRanges } from '../core/formula.js';
import { normalise } from '../core/text.js';
const fill = (s, v) => String(s).replace(/\{([A-Za-z])\}/g, (m, n) => (n in v ? String(v[n]) : m));
const values = (c, rng) => Object.fromEntries(parseRanges(c.vars).map(r => [r.name, rng.pick(r.values)]));
const result = (c, v) => { const d = Number(c.decimals) || 0; return Number(calculate(c.formula, v).toFixed(d)) || 0; };
export default {
  id: 'number', name: 'Number lock', group: 'Any subject', icon: 'calc', level: 'medium',
  blurb: 'A maths or science problem where every team gets different numbers. The tool works out each answer.',
  fields: [
    { k: 'text', label: 'The problem', type: 'textarea', rows: 4, placeholder: 'A rover drives {v} metres per second for {t} seconds. How many metres does it drive?', help: 'Write {a} where a number should go.' },
    { k: 'vars', label: 'The numbers', type: 'textarea', rows: 3, placeholder: 'v = 3..9\nt = 10..60 step 5', help: 'One letter per line. a = 2..9 means any whole number from 2 to 9. a = 3, 5, 8 means one of these.' },
    { k: 'formula', label: 'Formula for the answer', type: 'text', placeholder: 'v * t', help: '+ - * / ^ ( ) and sqrt, abs, round, sin, cos, tan (in degrees), log, ln, pi.' },
    { k: 'decimals', label: 'Round the answer to', type: 'select', options: [['0', 'a whole number'], ['1', '1 decimal'], ['2', '2 decimals'], ['3', '3 decimals']] },
    { k: 'unit', label: 'Unit (optional)', type: 'text', placeholder: 'm', help: 'Shown next to the answer box. Answers are accepted with or without it.' }
  ],
  defaults: { text: '', vars: '', formula: '', decimals: '0', unit: '' },
  check(c) {
    const e = [];
    if (!c.text?.trim()) e.push('Write the problem.');
    try {
      const r = parseRanges(c.vars);
      if (!r.length) e.push('Add at least one number that changes, for example a = 2..9');
      r.forEach(x => { if (!c.text?.includes(`{${x.name}}`)) e.push(`The problem never shows {${x.name}}, so students cannot see that number.`); });
      (c.text?.match(/\{([A-Za-z])\}/g) || []).forEach(m => { if (!r.some(x => x.name === m[1])) e.push(`Say what ${m} can be, for example ${m[1]} = 2..9`); });
      if (!c.formula?.trim()) e.push('Write the formula for the answer.');
      else if (!e.length) for (const pick of [v => v[0], v => v[v.length - 1], v => v[v.length >> 1]]) calculate(c.formula, Object.fromEntries(r.map(x => [x.name, pick(x.values)])));
    } catch (x) { e.push(x.message); }
    return [...new Set(e)];
  },
  make(c, { rng }) {
    const v = values(c, rng), a = result(c, v), d = Number(c.decimals) || 0;
    const answers = [normalise(a)]; if (c.unit) answers.push(normalise(a.toFixed(d) + c.unit), normalise(a + c.unit));
    return { blocks: [{ t: 'text', v: fill(c.text, v) }, ...(d ? [{ t: 'note', v: `Round to ${d} decimal${d > 1 ? 's' : ''}.` }] : [])], answers, shown: a + (c.unit ? ' ' + c.unit : ''),
      input: { mode: 'text', number: true, unit: c.unit } };
  }
};
