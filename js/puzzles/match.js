import { lines } from '../core/text.js';
import { teamKeys } from './helpers.js';
export const parse = t => lines(t).map(l => l.split(l.includes('\t') ? '\t' : '=').map(x => x.trim())).map(([a, ...b]) => [a, b.join(' = ')]);
export default {
  id: 'match', name: 'Match the pairs', group: 'Any subject', icon: 'link', level: 'easy',
  blurb: 'Words and meanings, countries and capitals, formulas and names.',
  fields: [
    { k: 'ask', label: 'Instruction', type: 'text', placeholder: 'Match each word with its meaning' },
    { k: 'pairs', label: 'Pairs', type: 'textarea', rows: 7, placeholder: 'Photosynthesis = Plants make sugar from light\nRespiration = Cells release energy\nOsmosis = Water moves through a membrane',
      help: 'One pair per line with = in the middle. 3 to 8 pairs. You can also paste two columns from Excel or Google Sheets.' }
  ],
  defaults: { ask: '', pairs: '' },
  ai: 'Write 6 pairs about [TOPIC] for students aged [AGE], for a matching exercise. Each pair must fit only one way. Write one pair per line, exactly like this and nothing else:\nterm = short meaning',
  check(c) {
    const p = parse(c.pairs), r = p.map(x => x[1]);
    return [(p.length < 3 || p.length > 8) && 'Write 3 to 8 pairs, one per line.', p.some(x => !x[0] || !x[1]) && 'Every line needs both sides: word = meaning',
      new Set(r).size < r.length && 'Two pairs have the same right side, so students cannot know which one is which.'].filter(Boolean);
  },
  make(c, { rng, t }) {
    const p = rng.shuffle(parse(c.pairs)).slice(0, 8), keys = teamKeys(rng, p.length);
    return { blocks: [{ t: 'text', v: c.ask || t('Match the pairs.') }], answers: [keys.join('')], shown: p.map(x => x.join(' = ')).join('; '),
      input: { mode: 'match', left: p.map(x => x[0]), right: rng.shuffle(p.map((x, i) => ({ key: keys[i], text: x[1] }))) } };
  }
};
