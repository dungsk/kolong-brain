// Cards are numbers: suit * 13 + (rank - 2). Ace is 14. 52 is the black joker, 53 the colour joker.
export const rank = c => c % 13 + 2, suit = c => c / 13 | 0, SUIT = ['♠', '♥', '♦', '♣'], SUIT_NAME = ['스페이드', '하트', '다이아', '클로버'];
export const JOKER = 52, card = (r, s) => s * 13 + r - 2, rankName = r => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[r] || String(r));
export const nameOf = c => c === 52 ? '흑백 조커' : c === 53 ? '컬러 조커' : `${SUIT_NAME[suit(c)]} ${rankName(rank(c))}`;
export function shuffle(list, rng) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const deck = (n = 52) => Array.from({ length: n }, (_, i) => i);
/** Pick a key from { key: probability }. */
export function choose(odds, rng) { const l = Object.entries(odds).filter(x => x[1] > 0); let t = rng() * l.reduce((a, x) => a + x[1], 0); for (const [k, p] of l) if ((t -= p) <= 0) return k; return l[l.length - 1][0]; }
export const bend = x => 1 / (1 + Math.exp(-x));
