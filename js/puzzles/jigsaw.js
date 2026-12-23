import { teamKeys } from './helpers.js';
const SIZE = { easy: [3, 2], medium: [3, 3], hard: [3, 4] };
export default {
  id: 'jigsaw', name: 'Broken picture', group: 'Any subject', icon: 'grid', level: 'medium',
  blurb: 'Your picture is cut into pieces and mixed. Teams swap pieces until it is right: a map, a cell, a painting, the next place.',
  fields: [{ k: 'image', label: 'Picture', type: 'image', help: 'Choose one with clear details in every corner.' },
    { k: 'size', label: 'Pieces', type: 'select', options: [['easy', '6 pieces'], ['medium', '9 pieces'], ['hard', '12 pieces']] },
    { k: 'ask', label: 'Text under the title (optional)', type: 'text', placeholder: 'This is the place where your next clue makes sense.' }],
  defaults: { size: 'medium', ask: '' },
  check: c => (c.image ? [] : ['Choose a picture.']),
  make(c, { rng, t }) {
    const [cols, rows] = SIZE[c.size] || SIZE.medium, n = cols * rows, keys = teamKeys(rng, n); let mix; do mix = rng.shuffle(keys.map((key, i) => ({ key, i }))); while (mix.filter((x, i) => x.i === i).length > 1);
    return { blocks: [{ t: 'text', v: c.ask?.trim() || t('Put the picture back together.') }], answers: [keys.join('')], shown: 'The finished picture', hint: t('Start with the corners.'), input: { mode: 'tiles', image: c.image, cols, rows, tiles: mix } };
  }
};
