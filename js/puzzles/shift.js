import { wordPool, badWords, wordsField } from './helpers.js';
export default {
  id: 'shift', name: 'Shifted alphabet', group: 'Codes and ciphers', icon: 'shift', level: 'medium',
  blurb: 'A Caesar cipher or letters as numbers. Nothing to print.',
  fields: [
    { k: 'style', label: 'Kind of code', type: 'select', options: [['caesar', 'Letters moved forward (Caesar)'], ['numbers', 'Letters as numbers (A = 1)'], ['ascii', 'ASCII numbers (A = 65)']] },
    { k: 'tell', label: 'Tell students how it works', type: 'toggle', help: 'Off = they must work out the rule themselves.' }, wordsField],
  defaults: { style: 'caesar', tell: true, words: '' },
  check: c => badWords(c.words).map(w => `"${w}" must have 3 to 12 letters.`),
  make(c, ctx) {
    const { rng, t } = ctx;
    const w = rng.pick(wordPool(c.words, ctx)), n = rng.int(3, 9), code = x => x.charCodeAt(0) - 65;
    const v = c.style === 'numbers' ? [...w].map(x => code(x) + 1).join(' ') : c.style === 'ascii' ? [...w].map(x => code(x) + 65).join(' ') : [...w].map(x => String.fromCharCode(65 + (code(x) + n) % 26)).join(' ');
    const rule = c.style === 'numbers' ? t('Every letter became a number: A = 1, B = 2, C = 3.') : c.style === 'ascii' ? t('Computers store letters as numbers: A = 65, B = 66, C = 67.') : t('Every letter moved {n} places forward in the alphabet. After Z it starts again at A.', { n });
    return { blocks: [{ t: 'big', v }, { t: 'text', v: c.tell ? rule : t('What does it say?') }], answers: [w], shown: w,
      hint: c.tell ? t('The word starts with {l}.', { l: w[0] }) : rule, input: { mode: 'text' } };
  }
};
