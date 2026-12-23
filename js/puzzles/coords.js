import { lines, onlyLetters } from '../core/text.js';
import { wordPool, badWords, wordsField } from './helpers.js';
const SAMPLE = {
  text: 'The quick brown fox jumps over the lazy dog\nA good clue is small but a great clue is quiet\nCount the lines first and then count every word\nZero in on the letter and write it on your paper\nMost people walk past this poster every day\nVery few of them ever stop to read it\nWork together and check each step twice\nJust one wrong letter changes the whole word'
};
const poster = c => lines(c.text).length ? lines(c.text) : lines(SAMPLE.text);
function spots(c) {
  const m = {};
  poster(c).forEach((l, li) => l.split(/\s+/).forEach((w, wi) => [...w.replace(/[^\p{L}]/gu, '')].forEach((ch, ci) => { const k = onlyLetters(ch); if (k.length === 1) (m[k] ||= []).push([li + 1, wi + 1, ci + 1]); })));
  return m;
}
const usable = (c, theme) => { const s = spots(c); return wordPool(c.words, theme).filter(w => [...w].every(x => s[x])); };
export default {
  id: 'coords', name: 'Hidden in a text', group: 'On the move', icon: 'text', level: 'easy', print: true,
  blurb: 'Print a poem, article or page from the textbook. Teams find letters by line, word and letter number.',
  fields: [
    { k: 'text', label: 'The text to print', type: 'textarea', rows: 8, placeholder: SAMPLE.text, help: 'Each line here is one numbered line on the poster. 6 to 16 lines work best.' }, wordsField],
  defaults: { text: '', words: '' },
  check(c, { theme }) {
    const s = spots(c), n = poster(c).length;
    const bad = c.words?.trim() ? wordPool(c.words, theme).filter(w => ![...w].every(x => s[x])) : [];
    return [...badWords(c.words).map(w => `"${w}" must have 3 to 12 letters.`), ...bad.map(w => `The text does not have all the letters of ${w}.`),
      n > 22 && 'The text is too long for one page. Use 22 lines or fewer.', !usable(c, theme).length && 'The text is too short to spell any of the words.'].filter(Boolean);
  },
  make(c, { rng, theme }) {
    const s = spots(c), w = rng.pick(usable(c, theme)), pos = [...w].map(x => rng.pick(s[x]));
    return { blocks: [{ t: 'text', v: 'Find the printed text. Each row below is one letter of your word.' }, { t: 'table', head: ['Line', 'Word', 'Letter'], rows: pos }], answers: [w], shown: w,
      hint: 'Row 3, 2, 4 means: go to line 3, take word 2, then its 4th letter. Do not count commas and dots.', input: { mode: 'text' } };
  },
  materials: c => [{ kind: 'lines', title: 'Read me carefully', lines: poster(c) }]
};
