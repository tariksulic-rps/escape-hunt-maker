import { wordPool, badWords, wordsField } from './helpers.js';
const same = (a, b) => [...a].filter((x, i) => x === b[i]).length;
const five = (c, ctx) => { const p = wordPool(c.words, ctx), by = {}; p.forEach(w => (by[w.length] ||= []).push(w)); return Object.values(by).sort((a, b) => b.length - a.length)[0] || []; };
export default {
  id: 'terminal', name: 'Password terminal', group: 'Codes and ciphers', icon: 'grid', level: 'hard',
  blurb: 'Twelve words, one is right. Each try says how many letters are in the right place.',
  fields: [{ ...wordsField, help: 'At least 8 words with the SAME number of letters. Empty = ready-made words.' }],
  defaults: { words: '' },
  check(c, ctx) { return [...badWords(c.words).map(w => `"${w}" must have 3 to 12 letters.`), c.words?.trim() && five(c, ctx).length < 8 && 'Write at least 8 words that have the same number of letters.'].filter(Boolean); },
  make(c, ctx) {
    const { rng, t } = ctx;
    const pool = c.words?.trim() ? five(c, ctx) : [...new Set([...ctx.theme.list, ...ctx.words])].filter(w => w.length === 5), secret = rng.pick(pool), rest = pool.filter(w => w !== secret);
    const near = rng.shuffle(rest.filter(w => same(w, secret) > 0)).slice(0, 7), far = rng.shuffle(rest.filter(w => !near.includes(w))).slice(0, 11 - near.length);
    const words = rng.shuffle([secret, ...near, ...far]);
    return { blocks: [{ t: 'text', v: t('One of these words is the password. Tap a word to try it. You will see how many letters are the same and in the same place.') }], answers: [secret], shown: secret,
      replies: Object.fromEntries(words.filter(w => w !== secret).map(w => [w, t('{w}: {a} of {b} letters in the right place', { w, a: same(w, secret), b: secret.length })])),
      hint: t('If a word has 0, cross out every word that shares a letter in the same place with it. The password starts with {l}.', { l: secret[0] }), input: { mode: 'grid', words } };
  }
};
