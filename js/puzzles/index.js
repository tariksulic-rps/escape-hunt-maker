// PUZZLES. Each file in this folder is one puzzle type. To add one: copy a file, change it, add it to this list.
//  fields     what the teacher fills in         defaults   starting values
//  check      list of problems in plain words   make       one team's version { blocks, answers, input, hint?, replies?, shown }
//  materials  things to print (same for all teams)
// In make/materials: ctx.rng is random per TEAM, ctx.fixed is random per HUNT (so printed cards always match).
import question from './question.js';
import quiz from './quiz.js';
import order from './order.js';
import match from './match.js';
import number from './number.js';
import judge from './judge.js';
import coords from './coords.js';
import cards from './cards.js';
import cipher from './cipher.js';
import shift from './shift.js';
import morse from './morse.js';
import terminal from './terminal.js';
import trace from './trace.js';
import photo from './photo.js';
import listen from './listen.js';
import jigsaw from './jigsaw.js';
import wordsearch from './wordsearch.js';
export const PUZZLES = [question, quiz, order, match, number, listen, wordsearch, jigsaw, photo, judge, coords, cards, cipher, shift, morse, terminal, trace];
export const puzzleById = id => PUZZLES.find(p => p.id === id);
export const GROUPS = [...new Set(PUZZLES.map(p => p.group))];
