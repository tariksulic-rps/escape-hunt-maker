import { lines, normalise } from '../core/text.js';
const GAP = /\[([^\]]+)\]/;
export const VOICES = [['en-GB', 'English'], ['de-DE', 'German'], ['tr-TR', 'Turkish'], ['fr-FR', 'French'], ['es-ES', 'Spanish'], ['it-IT', 'Italian'], ['ar-SA', 'Arabic'], ['hr-HR', 'Bosnian / Croatian']];
export default {
  id: 'listen', name: 'Listen and write', group: 'Any subject', icon: 'sound', level: 'medium',
  blurb: 'The phone reads a sentence aloud. Teams write the missing word. Made for languages, works for terms in any subject.',
  fields: [
    { k: 'text', label: 'Sentences', type: 'textarea', rows: 6, placeholder: 'The weather has been [terrible] all week.\nShe bought three pieces of [furniture].', help: 'One sentence per line. Put the word they must write in [square brackets]. Each team gets a different sentence.' },
    { k: 'voice', label: 'Language of the voice', type: 'select', options: VOICES, help: 'The voice comes from the phone itself, so it sounds a little different on every phone.' },
    { k: 'show', label: 'Show the sentence with a gap', type: 'toggle', help: 'Off = harder. They only hear it.' }],
  defaults: { text: '', voice: 'en-GB', show: true },
  ai: 'Write 8 natural sentences for a listening exercise about [TOPIC] for students aged [AGE]. Put one important word in each sentence in [square brackets]. Write one sentence per line and nothing else.',
  check(c) { const l = lines(c.text); return !l.length ? ['Write at least one sentence.'] : l.flatMap((x, i) => { const m = x.match(GAP); return !m ? `Sentence ${i + 1} has no word in [square brackets].` : !normalise(m[1]) ? `The brackets in sentence ${i + 1} are empty.` : []; }); },
  make(c, { team, t }) {
    const l = lines(c.text), s = l[team % l.length], w = s.match(GAP)[1].trim(), gap = s.replace(GAP, '_____');
    return { blocks: [{ t: 'text', v: t('Listen and write the missing word.') }, { t: 'say', v: s.replace(GAP, '$1'), lang: c.voice || 'en-GB', gap }, ...(c.show ? [{ t: 'big', v: gap, soft: true }] : [])], answers: [normalise(w)], shown: w,
      hint: t('The word starts with {l} and has {n} letters.', { l: [...w][0].toUpperCase(), n: [...w].length }), input: { mode: 'text' } };
  }
};
