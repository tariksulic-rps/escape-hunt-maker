import { lines } from '../core/text.js';
import { teamKeys } from './helpers.js';
export default {
  id: 'order', name: 'Put in order', group: 'Any subject', icon: 'sort', level: 'medium',
  blurb: 'Steps, events, sizes, a story: students tap them in the right order.',
  fields: [
    { k: 'ask', label: 'What is the order?', type: 'text', placeholder: 'From the oldest to the newest' },
    { k: 'items', label: 'Items in the RIGHT order', type: 'textarea', rows: 7, placeholder: 'First Olympic Games in Athens\nFirst flight by the Wright brothers\nFirst person in space\nSarajevo Winter Olympics',
      help: 'One per line, 4 to 9 lines. The phone mixes them for each team.' }
  ],
  defaults: { ask: '', items: '' },
  ai: 'Give me 6 items about [TOPIC] for students aged [AGE] that have one clear correct order (time, size or steps). Write only the items, one per line, in the correct order.',
  check(c) { const n = lines(c.items).length; return [!c.ask?.trim() && 'Say what the order is (for example "from smallest to biggest").', (n < 4 || n > 9) && 'Write 4 to 9 items, one per line.'].filter(Boolean); },
  make(c, { rng }) {
    const it = lines(c.items).slice(0, 9), keys = teamKeys(rng, it.length);
    const items = it.map((text, i) => ({ key: keys[i], text }));
    return { blocks: [{ t: 'text', v: c.ask }], answers: [keys.join('')], shown: it.join(' > '), input: { mode: 'order', items: rng.shuffle(items) } };
  }
};
