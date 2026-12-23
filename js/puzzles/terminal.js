import { wordPool, badWords, wordsField } from './helpers.js';
import { WORDS } from '../core/words.js';
const same = (a, b) => [...a].filter((x, i) => x === b[i]).length;
const five = (c, theme) => { const p = wordPool(c.words, theme), by = {}; p.forEach(w => (by[w.length] ||= []).push(w)); return Object.values(by).sort((a, b) => b.length - a.length)[0] || []; };
export default {
  id: 'terminal', name: 'Password terminal', group: 'Codes and ciphers', icon: 'grid', level: 'hard',
  blurb: 'Twelve words, one is right. Each try says how many letters are in the right place.',
  fields: [{ ...wordsField, help: 'At least 8 words with the SAME number of letters. Empty = ready-made words.' }],
  defaults: { words: '' },
  check(c, { theme }) { return [...badWords(c.words).map(w => `"${w}" must have 3 to 12 letters.`), c.words?.trim() && five(c, theme).length < 8 && 'Write at least 8 words that have the same number of letters.'].filter(Boolean); },
  make(c, { rng, theme }) {
    const pool = c.words?.trim() ? five(c, theme) : WORDS.filter(w => w.length === 5), secret = rng.pick(pool), rest = pool.filter(w => w !== secret);
    const near = rng.shuffle(rest.filter(w => same(w, secret) > 0)).slice(0, 7), far = rng.shuffle(rest.filter(w => !near.includes(w))).slice(0, 11 - near.length);
    const words = rng.shuffle([secret, ...near, ...far]);
    return { blocks: [{ t: 'text', v: 'One of these words is the password. Tap a word to try it. You will see how many letters are the same and in the same place.' }], answers: [secret], shown: secret,
      replies: Object.fromEntries(words.filter(w => w !== secret).map(w => [w, `${w}: ${same(w, secret)} of ${secret.length} letters in the right place`])),
      hint: `If a word has 0, cross out every word that shares a letter in the same place with it. The password starts with ${secret[0]}.`, input: { mode: 'grid', words } };
  }
};
