import { blocks, lines, normalise } from '../core/text.js';
import { accepted } from './helpers.js';
const FEED = /^\?\s*(.+?)\s*[:=]\s*(.+)$/;
export function parse(text) {
  // two columns pasted from Excel: question <tab> answer
  if (/\t/.test(text || '')) return lines(text).map(l => l.split('\t').map(x => x.trim())).filter(r => r[0]).map(([q, a = '']) => ({ q, answers: accepted(a), shown: a.split('|')[0].trim(), replies: {} }));
  return blocks(text).map(b => {
    const q = { q: [], answers: [], shown: '', replies: {} };
    for (const l of b) {
      const f = l.match(FEED);
      if (l.startsWith('=')) { const a = accepted(l.slice(1)); if (!q.shown) q.shown = l.slice(1).split('|')[0].trim(); q.answers.push(...a); }
      else if (f) q.replies[normalise(f[1])] = f[2];
      else q.q.push(l);
    }
    return { ...q, q: q.q.join('\n') };
  });
}
export default {
  id: 'question', name: 'Question', group: 'Any subject', icon: 'chat', level: 'easy',
  blurb: 'Your own question with a typed answer. Write several and every team gets a different one.',
  fields: [
    { k: 'bank', label: 'Questions and answers', type: 'textarea', rows: 9,
      placeholder: 'What is the capital of Norway?\n= Oslo\n\nWho wrote "Na Drini ćuprija"?\n= Ivo Andrić | Andrić',
      help: 'Question first, then the answer after =. Use | between answers you also accept. Leave an empty line between questions. You can also paste two columns from Excel: question and answer. Extra: a line like "? Bergen: That is a big city, but not the capital" answers a typical mistake.' },
    { k: 'image', label: 'Picture (optional)', type: 'image', help: 'A map, diagram, painting or photo that goes with the question.' }
  ],
  defaults: { bank: '' },
  ai: 'Write 8 short questions about [TOPIC] for students aged [AGE]. Each answer must be one word, a name or a number. Use exactly this format, with an empty line between questions and nothing else:\nquestion text\n= answer | other accepted spelling\n? typical wrong answer: short tip that does not give the answer away',
  check(c) {
    const b = parse(c.bank);
    if (!b.length) return ['Write at least one question.'];
    return b.flatMap((x, i) => [!x.q && `Question ${i + 1} has no text.`, !x.answers.length && `Question ${i + 1} has no answer. Add a line that starts with =`]).filter(Boolean);
  },
  make(c, { rng, team }) {
    const b = parse(c.bank), x = b[team % b.length] || b[0];
    const out = [{ t: 'text', v: x.q }];
    if (c.image) out.unshift({ t: 'image', id: c.image });
    return { blocks: out, answers: x.answers, shown: x.shown, replies: x.replies, input: { mode: 'text' } };
  }
};
