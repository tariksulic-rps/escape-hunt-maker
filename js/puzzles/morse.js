import { wordPool, badWords, wordsField } from './helpers.js';
import { MORSE, toMorse } from '../core/morse.js';
export default {
  id: 'morse', name: 'Morse light', group: 'Codes and ciphers', icon: 'bulb', level: 'medium', print: true,
  blurb: 'The phone screen flashes a word in Morse code. The alphabet hangs on a printed card.',
  fields: [{ ...wordsField, help: 'One word per line. Short words (4 or 5 letters) are best.' }],
  defaults: { words: '' },
  check: c => badWords(c.words).map(w => `"${w}" must have 3 to 12 letters.`),
  make(c, ctx) {
    const { rng, t } = ctx;
    const pool = wordPool(c.words, ctx), short = pool.filter(w => w.length <= 6), w = rng.pick(short.length ? short : pool);
    return { blocks: [{ t: 'text', v: t('The light is saying one word. A short flash is a dot, a long flash is a dash.') }, { t: 'morse', v: toMorse(w) }], answers: [w], shown: w,
      hint: t('Use slow speed and write down every flash. The word has {n} letters and starts with {l}.', { n: w.length, l: w[0] }), input: { mode: 'text' } };
  },
  materials: () => [{ kind: 'morse', title: 'Morse alphabet', map: MORSE }]
};
