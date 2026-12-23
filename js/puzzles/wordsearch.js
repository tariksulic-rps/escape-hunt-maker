import { lines, onlyLetters } from '../core/text.js';
const words = c => [...new Set(lines(c.words).flatMap(l => l.split(/[,;]/)).map(onlyLetters).filter(w => w.length >= 3 && w.length <= 10))];
const DIRS = { easy: [[0, 1], [1, 0]], hard: [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0], [1, -1]] };
function grid(list, size, dirs, r) {
  const g = Array.from({ length: size }, () => Array(size).fill(''));
  for (const w of [...list].sort((a, b) => b.length - a.length)) {
    let ok = false;
    for (let i = 0; i < 260 && !ok; i++) {
      const [dy, dx] = r.pick(dirs), y = r.int(0, size - 1), x = r.int(0, size - 1), ey = y + dy * (w.length - 1), ex = x + dx * (w.length - 1);
      if (ey < 0 || ex < 0 || ey >= size || ex >= size || [...w].some((ch, k) => g[y + dy * k][x + dx * k] && g[y + dy * k][x + dx * k] !== ch)) continue;
      [...w].forEach((ch, k) => { g[y + dy * k][x + dx * k] = ch; }); ok = true;
    }
    if (!ok) return null;
  }
  const abc = [...list.join('')]; return g.map(row => row.map(ch => ch || r.pick(abc)).join(''));
}
export default {
  id: 'wordsearch', name: 'Word search', group: 'Any subject', icon: 'search', level: 'medium',
  blurb: 'Your lesson words are hidden in a grid. One word is not on the list, and it is different for every team.',
  fields: [{ k: 'words', label: 'Words from the lesson', type: 'textarea', rows: 7, placeholder: 'VOLTAGE\nCURRENT\nCIRCUIT\nSWITCH\nBATTERY\nCOPPER', help: '5 to 12 words, one per line, 3 to 10 letters each. Letters like č and š become c and s.' },
    { k: 'level', label: 'Directions', type: 'select', options: [['easy', 'Across and down'], ['hard', 'Also diagonal and backwards']] }],
  defaults: { words: '', level: 'easy' },
  ai: 'Give me 9 important single words about [TOPIC] for students aged [AGE]. Each word must have 3 to 10 letters. Write one word per line and nothing else.',
  check(c) { const w = words(c); return [(w.length < 5 || w.length > 12) && 'Write 5 to 12 words with 3 to 10 letters each.', w.some(a => w.some(b => a !== b && b.includes(a))) && `One word hides inside another (${w.find(a => w.some(b => a !== b && b.includes(a)))}). Change one of them.`].filter(Boolean); },
  make(c, { rng, t }) {
    const w = words(c), secret = rng.pick(w), rest = w.filter(x => x !== secret).sort(), longest = Math.max(...w.map(x => x.length)); let g = null, size = Math.max(8, longest, Math.ceil(Math.sqrt(w.join('').length * 1.5)));
    while (!g) g = grid(w, size++, DIRS[c.level] || DIRS.easy, rng);
    return { blocks: [{ t: 'text', v: t('All of these words are hidden in the grid, and one more. Find the word that is not on the list.') }, { t: 'grid', rows: g }, { t: 'words', v: rest }], answers: [secret], shown: secret, hint: t('The missing word starts with {l} and has {n} letters.', { l: secret[0], n: secret.length }), input: { mode: 'text' } };
  }
};
