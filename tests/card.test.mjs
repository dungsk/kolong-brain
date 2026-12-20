// The card room: rules against hand-written examples, the coach against published numbers, and a check that listening to the coach pays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { mulberry32 } from '../js/core.js';
import { card, deck } from '../js/card/deck.js';
import * as P from '../js/card/poker.js';
import * as B from '../js/card/blackjack.js';
import * as I from '../js/card/indian.js';
import * as O from '../js/card/onecard.js';
import * as D from '../js/card/drill.js';
import { judge, jot, empty, habit } from '../js/card/notes.js';

const R = { J: 11, Q: 12, K: 13, A: 14, T: 10 }, hand = t => t.split(' ').map(x => card(R[x[0]] || +x[0], 'shdc'.indexOf(x[1]))), best = ev => Object.keys(ev).reduce((a, b) => ev[b] > ev[a] ? b : a);

test('card rules know nothing about the screen', () => { for (const f of readdirSync('js/card')) assert.doesNotMatch(readFileSync('js/card/' + f, 'utf8'), /\b(document|window|localStorage|navigator|Math\.random)\b|\bfetch\(/, f); });

test('poker: every kind of hand is named and ranked', () => {
  const l = ['As Kd 9h 7c 5s 3d 2h', '2s 2d 9h 7c 5s Kd Jh', '9s 9d 7h 7c 5s Kd Jh', '7s 7d 7h Kc 5s 2d Jh', 'As 2d 3h 4c 5s Kd Jh', '2s 9s 7s Ks 5s Kd Jh', '9s 9d 9h 7c 7s Kd Jh', '9s 9d 9h 9c 7s Kd Jh', '5s 6s 7s 8s 9s Kd Jh', 'Ts Js Qs Ks As Kd Jh'];
  const n = l.map(t => P.score(hand(t))); for (let i = 1; i < n.length; i++) assert.ok(n[i] > n[i - 1], l[i]);
  assert.deepEqual(n.map(P.handName), ['A 하이카드', '2 원페어', '9, 7 투페어', '7 트리플', '5 스트레이트', 'K 플러시', '9 풀하우스', '9 포카드', '9 스트레이트 플러시', '로열 플러시']);
  assert.equal(P.score(hand('As Kd Qh Jc 9s 3d 2h')), P.score(hand('Ad Ks Qc Jh 9d 3s 2c')), 'suits never break a tie');
  assert.ok(P.score(hand('As Ad 9h 7c 5s 4d 2h')) > P.score(hand('As Ad 9h 7c 4s 3d 2h')), 'the last kicker counts');
  assert.equal(P.score(hand('As Ad Kh Kc Qs Qd 2h')), P.score(hand('As Ad Kh Kc Qs 3d 2h')), 'a third pair is only a kicker');
  assert.equal(P.handName(P.score(hand('9s 9d 9h 7c 7s 7d Jh'))), '9 풀하우스', 'two triples');
});
test('poker: all 2,598,960 five-card hands would be too slow, so a sample has to match the textbook shares', () => {
  const r = mulberry32(3), n = Array(9).fill(0), N = 60000; for (let i = 0; i < N; i++) { const s = new Set(); while (s.size < 5) s.add(Math.floor(r() * 52)); n[P.category(P.score([...s]))]++; }
  for (const [k, p] of [[0, .50118], [1, .42257], [2, .04754], [3, .02113]]) assert.ok(Math.abs(n[k] / N - p) < .01, `${k}: ${n[k] / N}`);
});
test('poker: known chances before the flop', () => { for (const [h, p] of [['As Ad', .852], ['As Ks', .670], ['7s 2d', .346], ['2s 2d', .503]]) assert.ok(Math.abs(P.preflop(...hand(h)) - p) < .008, h); });

const hold = (who, seed, me) => { const r = mulberry32(seed); let s = P.deal(r, who, seed % 2 ? 'me' : 'ai'); for (let i = 0; !s.end; i++) { assert.ok(i < 40); s = s.turn === 'ai' ? P.rival(s, r) : P.act(s, me(s, r)); assert.ok(s.put.me <= 100 && s.put.ai <= 100); } return s; };
test('poker: hands always finish, nobody wins more than was put in', () => { for (const who in P.WHO) for (let i = 0; i < 150; i++) { const s = hold(who, i, (x, r) => { const o = P.options(x).can; return o[Math.floor(r() * o.length)]; }); assert.ok(Math.abs(s.end.gain) <= 100); if (s.end.fold) assert.equal(s.end.gain, s.end.fold === 'me' ? -s.put.me : s.put.ai); else assert.equal(s.put.me, s.put.ai); } });
test('poker: the coach folds trash to a big bet, calls with the best hand, and never uses the hidden cards', () => {
  const r = mulberry32(5), base = P.deal(r, 'naengi', 'ai'), all = hand('Ah Kh 7h 2c 2d'), s = { ...base, all, street: 3, me: hand('Qh 3h'), ai: hand('As Ac'), put: { me: 20, ai: 60 }, bet: { me: 0, ai: 40 }, acted: { ai: true }, raises: 1, turn: 'me' };
  const good = P.coach(s, mulberry32(1)), bad = P.coach({ ...s, me: hand('4c 5s') }, mulberry32(1)); assert.ok(good.eq > .9 && good.ev.call > 60, JSON.stringify(good)); assert.ok(bad.ev.call < 0 && bad.eq < .05, JSON.stringify(bad)); assert.equal(good.ev.fold, 0);
  assert.deepEqual(P.coach({ ...s, ai: hand('9s 9c') }, mulberry32(1)), good, 'same advice whatever the friend holds');
});
test('poker: a friend who bets big is believed to hold better cards', () => { const r = mulberry32(8); let s = P.deal(r, 'manse', 'ai'); const a = P.coach({ ...s, turn: 'me' }, mulberry32(2)).eq; s = P.act(s, 'pot'); assert.ok(P.coach(s, mulberry32(2)).eq < a - .05); });

test('blackjack: the dealer busts as often as the tables say', () => { for (const [up, p] of [[6, .4232], [5, .4164], [2, .3536], [7, .2623]]) assert.ok(Math.abs(B.dealer(up).bust - p) < .003, `${up}: ${B.dealer(up).bust}`); });
test('blackjack: best play matches the printed strategy card', () => {
  for (const [h, up, want] of [['Ts 6d', 10, 'hit'], ['Ts 2d', 4, 'stand'], ['Ts 2d', 3, 'hit'], ['6s 5d', 10, 'double'], ['6s 4d', 10, 'hit'], ['6s 4d', 9, 'double'], ['As 7d', 9, 'hit'], ['As 7d', 2, 'stand'], ['As 7d', 6, 'double'], ['6s 3d', 3, 'double'], ['6s 3d', 2, 'hit'], ['8s 8d', 9, 'split'], ['Ts Td', 6, 'stand'], ['9s 9d', 7, 'stand'], ['9s 9d', 9, 'split'], ['As Ad', 6, 'split'], ['5s 5d', 6, 'double'], ['Ts 6d', 6, 'stand'], ['Ts 7d', 10, 'stand']]) { const c = card(up === 10 ? 13 : up, 1), s = { hands: [{ cards: hand(h), bet: 1 }], i: 0, up: c, split: false }; assert.equal(best(B.coach(s).ev), want, `${h} against ${up}`); }
});
test('blackjack: played by the coach, results land on the promised value', () => {
  const r = mulberry32(11); let got = 0, said = 0; const N = 30000; for (let i = 0; i < N; i++) { let s = B.deal(r), first = true; while (!s.end) { const ev = B.coach(s).ev, k = best(ev); if (first) { said += ev[k]; first = false; } s = B.act(s, k, r); } got += s.end.gain; } assert.ok(Math.abs(got - said) / N < .025, `${got / N} ${said / N}`);
});

test('indian poker: bones are never made or lost, ten rounds use the whole deck', () => {
  for (const who in I.WHO) for (let i = 0; i < 80; i++) { const r = mulberry32(i); let s = I.deal(r, who), n = 0; for (;;) { while (!s.end) { const o = I.options(s); s = s.turn === 'ai' ? I.rival(s, r) : I.act(s, o[Math.floor(r() * o.length)]); } assert.equal(s.chips.me + s.chips.ai, 60); assert.ok(s.chips.me >= 0 && s.chips.ai >= 0); n++; if (s.end.last) break; const was = s.chips.me; s = I.next(s); assert.equal(s.from, was); } if (n === 10) assert.deepEqual([...s.gone].sort((a, b) => a - b), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10]); }
});
test('indian poker: folding a ten costs five more', () => { const s = { ...I.deal(mulberry32(1), 'hwik') }; s.card = { me: 10, ai: 3 }; s.toCall = 2; s.pot = 4; s.chips = { me: 29, ai: 27 }; const t = I.act(s, 'fold'); assert.equal(t.end.fine, 5); assert.equal(t.end.gain, -6); assert.equal(t.chips.ai, 36); });
test('indian poker: the chance is counted from the cards that are left', () => {
  // the friend shows a 9; both tens and the other nine are gone, so nothing I hold can win
  const s = { ...I.deal(mulberry32(1), 'naengi'), i: 3 }; s.card = { me: 4, ai: 9 }; s.gone = [10, 10, 9, 1]; s.w = [1, 2, 2, 2, 2, 2, 2, 2, 0, 0]; const c = I.coach({ ...s, toCall: 5, pot: 7, raises: 3, turn: 'me' }); assert.equal(c.eq, 0); assert.equal(c.ev.call, -5); assert.equal(c.ev.fold, 0); assert.equal(best(c.ev), 'fold');
  const t = { ...s }; t.card = { me: 4, ai: 1 }; t.gone = [1, 2]; t.w = [0, 1, 2, 2, 2, 2, 2, 2, 2, 2]; const d = I.coach({ ...t, toCall: 5, pot: 7, raises: 3, turn: 'me' }); assert.equal(d.eq, 1); assert.equal(d.ev.call, 7);
});

test('one card: legal plays only', () => {
  const s = { hands: [hand('2s As 2h 7c Kd'), [1], [2]], deck: [], used: [], top: card(2, 0), suit: 0, any: false, atk: 2, turn: 0, dir: 1, n: 0 }; s.hands[0].push(52);
  assert.deepEqual(O.moves(s), [card(2, 0), card(14, 0), card(2, 1), 52].map(String).concat('draw'), 'an attack is answered with an attack'); assert.deepEqual(O.moves({ ...s, top: 53, atk: 7 }), ['draw']); assert.equal(O.moves({ ...s, atk: 0, top: card(9, 3), suit: 3 }).filter(k => k.includes(':')).length, 4);
  const r = mulberry32(1), t = O.act({ ...s, deck: deck().slice(20) }, 'draw', r); assert.equal(t.hands[0].length, 8); assert.equal(t.atk, 0); assert.equal(t.turn, 1); assert.equal(O.act(s, String(card(14, 0)), r).atk, 5);
  const free = { ...s, atk: 0, suit: 2, top: card(9, 2) }; assert.equal(O.act(free, String(card(13, 2)), r).turn, 0, 'K plays again'); assert.equal(s.hands[0].length, 6, 'the old table is untouched');
});
test('one card: every game ends with all 54 cards on the table', () => { for (let i = 0; i < 200; i++) { const r = mulberry32(i); let s = O.deal(r); while (!s.end) s = O.rival(s, r); assert.equal(new Set([...s.hands.flat(), ...s.deck, ...s.used, s.top]).size, 54); } });

test('one card: the coach sees a win that is sitting in the hand', () => {
  const s = { ...O.deal(mulberry32(4)), top: card(9, 0), suit: 0, hands: [hand('Ks 4s 4h'), hand('6h'), hand('8c 8d 5d Jd Qc')] }; s.deck = deck(54).filter(c => c !== s.top && !s.hands.flat().includes(c)); s.hands[0] = hand('Ks 4s'); s.deck.push(card(4, 1));
  const a = O.coach(s, mulberry32(1), 60); assert.equal(Math.round(a.ev[card(13, 0)]), 100, 'K, then the last card'); assert.equal(best(a.ev), String(card(13, 0)));
});

test('drills: the missing cards are exactly the ones not shown, duels are scored right', () => {
  for (let lv = 0; lv < D.STEPS.length; lv++) { const m = D.missing(lv, mulberry32(lv)), all = [...m.seen, ...m.gone]; assert.equal(new Set(all).size, D.STEPS[lv][0] * 13); assert.equal(m.gone.length, D.STEPS[lv][1]); }
  const n = { a: 0, b: 0, tie: 0 }; for (let i = 0; i < 400; i++) { const d = D.duel(mulberry32(i)); n[d.win]++; assert.equal(d.win, d.x > d.y ? 'a' : d.x < d.y ? 'b' : 'tie'); } assert.ok(n.a > 120 && n.b > 120 && n.tie > 15 && n.tie < 80, JSON.stringify(n));
});

test('the notebook names the mistake that keeps coming back', () => {
  const c = { ev: { fold: 0, call: 6, pot: 5.5 }, slack: 1 }; assert.deepEqual(judge(c, 'pot'), { best: 'call', loss: .5, ok: true }); let n = empty(); for (let i = 0; i < 9; i++) n = jot(n, i < 4 ? 'fold' : 'call', judge(c, i < 4 ? 'fold' : 'call')); assert.equal(habit(n), null, 'too early to say'); n = jot(n, 'call', judge(c, 'call'));
  assert.deepEqual(habit(n), { score: 60, title: '겁이 많아', text: '받아도 되는 자리에서 접었어. 10번 중 4번' }); assert.deepEqual(empty(), { seen: 0, good: 0, slips: {} });
});
test('every card file is kept for offline play', () => { const sw = readFileSync('sw.js', 'utf8'); for (const f of readdirSync('js/card')) assert.ok(sw.includes(`'${f.replace('.js', '')}'`), f); });

test('listening to the coach beats every friend', () => {
  for (const who in I.WHO) { let sum = 0; for (let i = 0; i < 120; i++) { const r = mulberry32(900 + i); let s = I.deal(r, who); for (;;) { while (!s.end) s = s.turn === 'ai' ? I.rival(s, r) : I.act(s, best(I.coach(s).ev)); if (s.end.last) break; s = I.next(s); } sum += s.chips.me - 30; } assert.ok(sum / 120 > 2, `indian ${who} ${sum / 120}`); }
});
