import { SAFE } from '../core/rng.js';
export default {
  id: 'judge', name: 'Challenge with a judge', group: 'On the move', icon: 'whistle', level: 'medium', print: true,
  blurb: 'The team does something real (a pyramid, an experiment, a song). A helper watches and gives them the code.',
  fields: [
    { k: 'task', label: 'The challenge', type: 'textarea', rows: 4, placeholder: 'Build the tallest tower you can from 20 sheets of paper. It must stand for 10 seconds.' },
    { k: 'judge', label: 'Who gives the code?', type: 'text', placeholder: 'the helper in the hall' }
  ],
  defaults: { task: '', judge: '' },
  check: c => (c.task?.trim() ? [] : ['Write the challenge.']),
  code: ({ fixed }) => Array.from({ length: 4 }, () => fixed.pick([...SAFE])).join(''),
  make(c, ctx) {
    const t = ctx.t, code = this.code(ctx);
    return { blocks: [{ t: 'text', v: c.task }, { t: 'note', v: t('When you are done, call {j}. If it is good, you get a code.', { j: c.judge?.trim() || t('the judge') }) }], answers: [code], shown: code, input: { mode: 'text', label: t('Code from the judge') } };
  },
  materials(c, ctx) { return [{ kind: 'judge', title: 'Judge card', task: c.task, code: this.code(ctx), judge: c.judge }]; }
};
