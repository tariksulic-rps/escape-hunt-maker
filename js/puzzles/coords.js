import { lines, onlyLetters } from '../core/text.js';
import { wordPool, badWords, wordsField } from './helpers.js';
const SAMPLE = {
  text: 'The quick brown fox jumps over the lazy dog\nA good clue is small but a great clue is quiet\nCount the lines first and then count every word\nZero in on the letter and write it on your paper\nMost people walk past this poster every day\nVery few of them ever stop to read it\nWork together and check each step twice\nJust one wrong letter changes the whole word'
};
const SAMPLE_BS = 'Ovaj tekst krije mnogo rijeci u sebi\nPrvo izbroj redove pa onda svaku rijec\nZatim nadji slovo i zapisi ga na papir\nVecina ljudi samo prodje pored ovog zida\nMali broj njih stane i pazljivo cita\nRadite zajedno i svaki korak provjerite dvaput\nJedno pogresno slovo mijenja cijelu rijec\nDobar trag je mali a odlican trag je tih\nKo gleda polako taj vidi mnogo vise';
const poster = (c, ctx) => lines(c.text).length ? lines(c.text) : lines(ctx?.lang === 'bs' ? SAMPLE_BS : SAMPLE.text);
function spots(c, ctx) {
  const m = {};
  poster(c, ctx).forEach((l, li) => l.split(/\s+/).forEach((w, wi) => [...w.replace(/[^\p{L}]/gu, '')].forEach((ch, ci) => { const k = onlyLetters(ch); if (k.length === 1) (m[k] ||= []).push([li + 1, wi + 1, ci + 1]); })));
  return m;
}
const usable = (c, ctx) => { const s = spots(c, ctx); return wordPool(c.words, ctx).filter(w => [...w].every(x => s[x])); };
export default {
  id: 'coords', name: 'Hidden in a text', group: 'On the move', icon: 'text', level: 'easy', print: true,
  blurb: 'Print a poem, article or page from the textbook. Teams find letters by line, word and letter number.',
  fields: [
    { k: 'text', label: 'The text to print', type: 'textarea', rows: 8, placeholder: SAMPLE.text, help: 'Each line here is one numbered line on the poster. 6 to 16 lines work best.' }, wordsField],
  defaults: { text: '', words: '' },
  check(c, ctx) {
    const s = spots(c, ctx), n = poster(c, ctx).length;
    const bad = c.words?.trim() ? wordPool(c.words, ctx).filter(w => ![...w].every(x => s[x])) : [];
    return [...badWords(c.words).map(w => `"${w}" must have 3 to 12 letters.`), ...bad.map(w => `The text does not have all the letters of ${w}.`),
      n > 22 && 'The text is too long for one page. Use 22 lines or fewer.', !usable(c, ctx).length && 'The text is too short to spell any of the words.'].filter(Boolean);
  },
  make(c, ctx) {
    const { rng, t } = ctx, s = spots(c, ctx), w = rng.pick(usable(c, ctx)), pos = [...w].map(x => rng.pick(s[x]));
    return { blocks: [{ t: 'text', v: t('Find the printed text. Each row below is one letter of your word.') }, { t: 'table', head: [t('Line'), t('Word'), t('Letter')], rows: pos }], answers: [w], shown: w,
      hint: t('Row 3, 2, 4 means: go to line 3, take word 2, then its 4th letter. Do not count commas and dots.'), input: { mode: 'text' } };
  },
  materials: (c, ctx) => [{ kind: 'lines', title: 'Read me carefully', lines: poster(c, ctx) }]
};
