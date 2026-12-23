import { blocks } from '../core/text.js';
import { teamKeys } from './helpers.js';
export const parse = text => blocks(text).map(b => ({ q: b.filter(l => !/^[*+-]/.test(l)).join('\n'),
  options: b.filter(l => /^[*+-]/.test(l)).map(l => ({ ok: /^[*+]/.test(l), text: l.slice(1).trim() })) }));
export default {
  id: 'quiz', name: 'Quiz lock', group: 'Any subject', icon: 'list', level: 'easy',
  blurb: 'A few multiple-choice questions. All of them must be right before the lock opens, and it does not say which one is wrong.',
  fields: [
    { k: 'quiz', label: 'Questions', type: 'textarea', rows: 12,
      placeholder: 'Which organelle makes energy for the cell?\n* Mitochondrion\n- Nucleus\n- Ribosome\n- Vacuole\n\nWhich gas do plants take in?\n* Carbon dioxide\n- Oxygen\n- Nitrogen',
      help: 'Question, then the options. Put * before the right one and - before the wrong ones. Empty line between questions.' },
    { k: 'count', label: 'Questions per team', type: 'select', options: [['0', 'All of them'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6']], help: 'If you write more, each team gets a different mix.' }
  ],
  defaults: { quiz: '', count: '0' },
  ai: 'Write 8 multiple-choice questions about [TOPIC] for students aged [AGE], with 4 options each. Use exactly this format, with an empty line between questions and nothing else:\nquestion text\n* right answer\n- wrong answer\n- wrong answer\n- wrong answer',
  check(c) {
    const p = parse(c.quiz);
    if (p.length < 2) return ['Write at least 2 questions, otherwise the lock is easy to guess.'];
    return p.flatMap((x, i) => [!x.q && `Question ${i + 1} has no text.`, x.options.length < 2 && `Question ${i + 1} needs at least 2 options.`,
      x.options.filter(o => o.ok).length !== 1 && `Question ${i + 1} needs exactly one right answer, marked with *`]).filter(Boolean);
  },
  make(c, { rng }) {
    let p = parse(c.quiz); const n = Number(c.count) || p.length;
    p = rng.shuffle(p).slice(0, n);
    let code = '';
    const items = p.map(x => {
      const keys = teamKeys(rng, x.options.length);
      const options = rng.shuffle(x.options).map((o, i) => { if (o.ok) code += keys[i]; return { key: keys[i], text: o.text }; });
      return { q: x.q, options };
    });
    return { blocks: [], answers: [code], shown: p.map(x => x.options.find(o => o.ok).text).join(' / '), input: { mode: 'quiz', items } };
  }
};
