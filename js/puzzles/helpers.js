import { lines, onlyLetters, normalise } from '../core/text.js';

// Words for a puzzle: the teacher's own (one per line), or the theme's list.
// ctx.theme.list and ctx.words follow the language of the hunt.
export function wordPool(text, { theme, words }, { min = 3, max = 12 } = {}) {
  const own = lines(text).flatMap(l => l.split(/[,;]/)).map(onlyLetters).filter(w => w.length >= min && w.length <= max);
  if (own.length) return [...new Set(own)];
  const list = [...theme.list, ...words].filter(w => w.length >= Math.max(4, min) && w.length <= Math.min(8, max));
  return [...new Set(list)];
}
export const badWords = text => lines(text).flatMap(l => l.split(/[,;]/)).map(w => w.trim()).filter(w => w && (onlyLetters(w).length < 3 || onlyLetters(w).length > 12));
export const KEYS = [...'ABCDEFGHJKLMNPRTUVWXYZ'];
// n different letters for one team
export const teamKeys = (r, n) => r.shuffle(KEYS).slice(0, n);

// "word | other spelling" -> all accepted answers
export const accepted = s => String(s || '').split('|').map(normalise).filter(Boolean);

export const wordsField = { k: 'words', label: 'Secret words', type: 'textarea', rows: 3, placeholder: 'Leave empty to use the theme words',
  help: 'One word per line, 3 to 12 letters. Use words from your lesson. Each team gets one of them.' };
