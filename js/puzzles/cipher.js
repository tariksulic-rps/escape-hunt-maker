import { wordPool, badWords, wordsField } from './helpers.js';
const AB = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const key = ({ fixed }) => { let k; do k = fixed.shuffle(AB); while (k.some((c, i) => c === AB[i])); return k; };
export default {
  id: 'cipher', name: 'Cipher with a key card', group: 'Codes and ciphers', icon: 'key', level: 'easy', print: true,
  blurb: 'Every letter is swapped. The key hangs somewhere in the building, so they have to walk there.',
  fields: [wordsField],
  defaults: { words: '' },
  check: c => badWords(c.words).map(w => `"${w}" must have 3 to 12 letters.`),
  make(c, ctx) {
    const t = ctx.t, w = ctx.rng.pick(wordPool(c.words, ctx)), k = key(ctx);
    return { blocks: [{ t: 'text', v: t('Your secret word:') }, { t: 'big', v: [...w].map(x => k[AB.indexOf(x)]).join(' ') }, { t: 'text', v: t('Find the cipher key and read it.') }],
      answers: [w], shown: w, hint: t('Find each secret letter in the bottom row of the key. The real letter is just above it.'), input: { mode: 'text' } };
  },
  materials(c, ctx) { return [{ kind: 'key', title: 'Cipher key', top: AB, bottom: key(ctx), text: 'Real letter on top, secret letter below.' }]; }
};
