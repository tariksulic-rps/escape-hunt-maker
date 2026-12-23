import { wordPool, badWords, wordsField } from './helpers.js';
import { WORDS } from '../core/words.js';
const roman = n => [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, '');
const STYLES = { plain: n => String(n), binary: n => n.toString(2).padStart(5, '0'), roman, sum: (n, f) => { const a = f.int(1, Math.max(1, n - 1)); return n > 1 ? `${a} + ${n - a}` : '1 + 0'; } };
const HOW = { plain: '', binary: 'The cards show these numbers in binary.', roman: 'The cards show these numbers in Roman numerals.', sum: 'The cards show a small sum instead of the number.' };
function set(c, ctx) {
  const pool = c.words?.trim() ? wordPool(c.words, ctx.theme) : null, max = Number(c.max) || 14;
  let words = pool;
  if (!pool) {                       // choose theme words that share letters, so there are not too many cards to print
    const all = ctx.fixed.shuffle([...ctx.theme.list, ...WORDS].filter(w => w.length >= 4 && w.length <= 6)); const have = new Set(); words = [];
    for (const w of all) { const n = new Set([...have, ...w]); if (n.size <= max) { words.push(w); n.forEach(x => have.add(x)); } }
  }
  const letters = [...new Set(words.join(''))].sort(), nums = ctx.fixed.shuffle(Array.from({ length: 31 }, (_, i) => i + 1));
  return { words, cards: letters.map((l, i) => { const n = nums[i]; return { l, n, label: STYLES[c.style || 'plain'](n, ctx.fixed) }; }) };
}
export default {
  id: 'cards', name: 'Letter cards', group: 'On the move', icon: 'stairs', level: 'medium', print: true,
  blurb: 'Big letters with numbers hang on the stairs or in a corridor. Teams collect the right ones in the right order.',
  fields: [
    { k: 'style', label: 'Numbers on the cards', type: 'select', options: [['plain', 'Normal numbers'], ['binary', 'Binary'], ['roman', 'Roman numerals'], ['sum', 'A small sum']] },
    { k: 'max', label: 'Cards to print', type: 'select', options: [['10', 'up to 10'], ['14', 'up to 14'], ['18', 'up to 18']], help: 'Only used with theme words. Your own words need one card for each different letter.' },
    { k: 'area', label: 'Where are the cards?', type: 'text', placeholder: 'on the stairs' }, wordsField],
  defaults: { style: 'plain', max: '14', area: '', words: '' },
  check(c, ctx) { const n = c.words?.trim() ? new Set(wordPool(c.words, ctx.theme).join('')).size : 0; return [...badWords(c.words).map(w => `"${w}" must have 3 to 12 letters.`)]; },
  make(c, ctx) {
    const s = set(c, ctx), w = ctx.rng.pick(s.words), num = Object.fromEntries(s.cards.map(x => [x.l, x.n]));
    return { blocks: [{ t: 'text', v: `Find the cards ${c.area || 'with letters'}. Read their letters in this order:` }, { t: 'big', v: [...w].map(x => num[x]).join('  ') }, ...(HOW[c.style] ? [{ t: 'note', v: HOW[c.style] }] : [])],
      answers: [w], shown: w, hint: c.style === 'binary' ? 'Five places: 16, 8, 4, 2, 1. For example 01101 = 8 + 4 + 1 = 13.' : `Split up and shout. The word starts with ${w[0]}.`, input: { mode: 'text' } };
  },
  materials: (c, ctx) => set(c, ctx).cards.map(x => ({ kind: 'letter', title: 'Letter card', letter: x.l, label: x.label }))
};
