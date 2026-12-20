// Two quick drills: which card never came, and which hand won. Pure.
import { shuffle, deck, suit } from './deck.js';
import { score, category } from './poker.js';
/** [suits used, cards missing, milliseconds per card] */
export const STEPS = [[1, 1, 900], [1, 1, 620], [1, 2, 700], [1, 3, 620], [2, 1, 620], [2, 2, 560], [2, 2, 420]];
export function missing(lv, rng) { const [n, out, ms] = STEPS[Math.min(lv, STEPS.length - 1)], suits = shuffle([0, 1, 2, 3], rng).slice(0, n).sort(), all = shuffle(deck().filter(c => suits.includes(suit(c))), rng); return { suits, ms, gone: all.slice(0, out).sort((a, b) => a - b), seen: all.slice(out) }; }
/** Close calls on purpose: usually both sides hold the same kind of hand, or neighbours. */
export function duel(rng) { const level = rng() < .1; for (let i = 0; ; i++) { const d = shuffle(deck(), rng), board = d.slice(0, 5), a = d.slice(5, 7), b = d.slice(7, 9), x = score([...a, ...board]), y = score([...b, ...board]), gap = Math.abs(category(x) - category(y)); if (i < 90 && (category(x) + category(y) < 2 || gap > 1 || (x === y) !== level)) continue; return { board, a, b, x, y, win: x > y ? 'a' : x < y ? 'b' : 'tie' }; } }
