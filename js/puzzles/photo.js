import { SAFE } from '../core/rng.js';
export default {
  id: 'photo', name: 'Photo mission', group: 'On the move', icon: 'cam', level: 'medium',
  blurb: 'The team takes a photo of something you ask for. It arrives on your page and you approve it with one click.',
  fields: [{ k: 'task', label: 'What should be in the photo?', type: 'textarea', rows: 4, placeholder: 'Find three right angles in the corridor and photograph them together in one picture.', help: 'Ask for things and places, not for faces. Only you and the team can see the photo. It is deleted when you delete the game.' }],
  defaults: { task: '' },
  check: c => (c.task?.trim() ? [] : ['Write what should be in the photo.']),
  // nobody can guess this code: the puzzle opens only when the teacher approves
  make: (c, { rng }) => ({ blocks: [{ t: 'text', v: c.task }], answers: [Array.from({ length: 16 }, () => rng.pick([...SAFE])).join('')], shown: 'You approve the photo', input: { mode: 'photo' } })
};
