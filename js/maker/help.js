import { h, dialog } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
export const STEPS = [
  ['spark', 'Choose', 'Take a ready-made hunt or start a new one. Pick a theme.'],
  ['edit', 'Change', 'Write your questions. For each card, say where it hangs and give a clue that leads there.'],
  ['phone', 'Try it', 'Play it yourself first, on a pretend phone next to a pretend big screen.'],
  ['print', 'Print', 'Hang the QR cards and sheets. The checklist tells you what goes where.'],
  ['play', 'Launch', 'Show the big screen. Teams scan the code, choose a name and a mascot. Press Start.'],
  ['star', 'Finish', 'Press End for the winners. Results show what was hard, and you can print certificates.']
];
export const howTo = () => dialog({ title: 'How it works', body: h('ol.howto', STEPS.map(([i, a, b]) => h('li', h('i', icon(i, 22)), h('div', h('b', a), h('p', b))))), buttons: [['Close', true]] });
