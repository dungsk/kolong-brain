// 코롱 탐정 사무소: cases are made by a machine, so a machine checks that each one has an answer and only one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { range, NAME, josa } from '../js/mind/kit.js';
import { MEMORY, questions, scene, back, palace } from '../js/mind/memory.js';
import { REASON, fits, cases, lineup, door, RULES, signs } from '../js/mind/reason.js';
import { ARGUE, breaks, fight } from '../js/mind/argue.js';
import { daily, parts, LOOT } from '../js/mind/case.js';
import { BENT, KIND, FIGHT, PULL, GAP, EXCUSE } from '../js/mind/words.js';
import { mulberry32 } from '../js/core.js';

const ALL = [...MEMORY, ...REASON, ...ARGUE], text = v => JSON.stringify(v);
const play = (g, s, choose) => { let n = 0; while (!g.end(s)) { assert.ok(n++ < 400, g.id + ' never ends'); const t = g.press(s, choose(s)); if (t) s = t; } return s; };

test('eleven games: each can be drawn, is the same for the same seed, and a perfect player wins it', () => {
  assert.equal(ALL.length, 11);
  for (const g of ALL) for (const lv of range(g.levels.length)) for (const seed of range(g.id === 'who' ? 6 : 25)) {
    const s = g.make(lv, mulberry32(seed * 97 + 5)); assert.equal(text(g.make(lv, mulberry32(seed * 97 + 5))), text(s), g.id); assert.equal(g.end(s), null);
    const done = play(g, s, t => { const v = g.view(t), k = g.solve(t); assert.ok(v.ask && Array.isArray(v.keys), g.id); assert.ok(!/undefined|NaN|\[object/.test(text(v)), `${g.id} ${text(v)}`); return k; }); const e = g.end(done);
    assert.equal(e.win, true, `${g.id} ${lv} ${seed}: a perfect player lost`); assert.equal(e.score[0], e.score[1], `${g.id} ${lv} ${seed}`);
  }
});
test('a press never changes the state it came from, and a stray key does nothing', () => { for (const g of ALL) { let s = g.make(0, mulberry32(3)); for (let i = 0; i < 12 && !g.end(s); i++) { const before = text(s); assert.ok(!g.press(s, 'nothing'), g.id); const t = g.press(s, g.solve(s)); assert.equal(text(s), before, g.id); s = t; } } });
test('always pressing the first button does not win the question games', () => { for (const g of ALL.filter(g => !['who', 'door', 'back'].includes(g.id))) { let won = 0; for (const seed of range(80)) { const s = play(g, g.make(0, mulberry32(seed + 900)), t => { const v = g.view(t); return v.after ? 'next' : g.id === 'palace' && t.step === 'sum' ? g.solve(t) : v.keys[0].k; }); won += g.end(s).win; } assert.ok(won <= 32, `${g.id}: ${won}/80 by always pressing the first`); } });

test('alibi table: the clues leave one world, and no clue is for show', () => { const g = REASON[0]; for (const lv of [0, 1, 2]) for (const seed of range(5)) { const s = g.make(lv, mulberry32(seed + 40)), w = fits(s.n, s.raw); assert.equal(w.length, 1); assert.deepEqual(w[0], [s.p, s.t]); for (const c of s.raw) assert.ok(fits(s.n, s.raw.filter(x => x !== c)).length > 1, 'a clue that is not needed'); } });
test('liars: one culprit fits, counted by hand on a known case', () => {
  // 0: "1 ate it", 1: "I did not", 2: "I did not". One liar: if 1 ate it, only 1 lies. If 0 ate it, only 0 lies -> two culprits, so it is not a fair case
  assert.deepEqual([...new Set(cases([['ate', 1], ['not', 1], ['not', 2]], 1).map(x => x[0]))], [0, 1]);
  // the third one now says "0 is telling the truth": if 1 ate it 1 lies alone; if 0 ate it 0 and 2 both lie
  assert.deepEqual(cases([['ate', 1], ['not', 1], ['real', 0]], 1), [[1, 2]]);
  for (const [n, k] of [[3, 1], [4, 1], [5, 2]]) for (const seed of range(40)) { const l = lineup(mulberry32(seed), n, k); assert.equal(new Set(cases(l.said, k).map(x => x[0])).size, 1); }
});
test('doorman: every rule on the list lets the first guest in, and asking well always leaves one', () => { for (const lv of [0, 1, 2]) for (const seed of range(30)) { const s = door.make(lv, mulberry32(seed)); for (const id of s.cands) assert.ok(RULES[id][1](...s.tests[0].t)); assert.equal(s.cands.length, [4, 6, 8][lv]); } });
test('what follows: textbook forms', () => {
  assert.equal(breaks(3, [['all', 0, 1], ['all', 1, 2]], ['all', 0, 2]), null); assert.equal(breaks(3, [['all', 0, 1], ['none', 1, 2]], ['none', 0, 2]), null); assert.equal(breaks(3, [['some', 0, 1], ['all', 1, 2]], ['some', 0, 2]), null);
  assert.ok(breaks(3, [['all', 0, 1], ['all', 2, 1]], ['all', 0, 2])); assert.ok(breaks(3, [['some', 0, 1], ['some', 1, 2]], ['some', 0, 2])); assert.ok(breaks(3, [['all', 0, 1], ['all', 1, 2]], ['all', 2, 0]));
});
test('if-then: right and wrong conclusions are told apart by meaning, not by wording', () => { const g = ARGUE.find(g => g.id === 'sure'); let yes = 0, all = 0; for (const seed of range(120)) for (const q of g.make(seed % 3, mulberry32(seed)).qs) { all++; yes += q.right; } assert.ok(yes / all > .4 && yes / all < .6, `${yes}/${all}`); });
test('three notes: exactly one is true at the place, and at no other place', () => { const sp = ['가', '나', '다']; for (const seed of range(60)) { const n = signs(mulberry32(seed), sp), says = (i, at) => { const t = n.text[i], on = t.endsWith('있음'), j = t.startsWith('여기') ? i : sp.indexOf(t[0]); return (at === j) === on; }; for (const at of range(3)) assert.equal(range(3).filter(i => says(i, at)).length === 1, at === n.at); } });
test('witness: the answer is on the list once, and choices differ', () => { for (const seed of range(50)) { const r = mulberry32(seed); for (const q of questions(r, scene(r, 4 + seed % 3))) { assert.equal(q.keys.filter(k => k.k === q.right).length, 1, q.ask); assert.equal(new Set(q.keys.map(k => k.t)).size, q.keys.length, q.ask); assert.ok(q.keys.length >= 3, q.ask); } } });
test('n-back: six to catch, nothing else matches', () => { for (const lv of [0, 1, 2]) for (const seed of range(30)) { const s = back.make(lv, mulberry32(seed)); assert.equal(s.seq.filter((x, i) => i >= s.n && x === s.seq[i - s.n]).length, 6); } });
test('the house asked again another day has the same things in it', () => { const s = play(palace, palace.make(1, mulberry32(8)), palace.solve), kept = palace.end(s).keep, t = palace.make(1, mulberry32(9), { again: kept }); assert.equal(t.calls.length, 8); assert.equal(palace.end(play(palace, t, palace.solve)).score[0], 8); for (const c of t.calls) assert.equal(c.keys[c.right].t, kept[c.i].word); });

test('the case of the day: one thief, two questions of each kind, 400 days', () => {
  for (const day of range(400)) {
    const s = daily.make(0, mulberry32(day * 7919 + 1)); assert.deepEqual(s.qs.map(q => q.part), ['기억', '기억', '추리', '추리', '논증', '논증']); const sc = s.intro.scene, who = s.qs[2]; assert.equal(sc.people.length, 4); assert.ok(!sc.people.some(p => p.id === s.owner), 'the owner did it?');
    const SKY = { sun: '해가', rain: '비가', moon: '달이', snow: '눈이' }, ITEM = { umbrella: '우산', coffee: '커피', cake: '케이크', balloon: '풍선', letter: '편지', fish: '생선', book: '책', flower: '꽃', gift: '선물', bulb: '전구' };
    const honest = b => (b.t.includes('시계') ? b.t === `시계가 ${sc.hour}시였어` : b.t.includes('창밖') ? b.t.includes(SKY[sc.sky]) : b.t.includes(ITEM[sc.people.find(p => p.id === b.who).item])); assert.deepEqual(who.say.filter(b => !honest(b)).map(b => b.who), [s.bad], text(who.say));
    const e = play(daily, s, daily.solve); assert.deepEqual(parts(e), { 기억: [2, 2], 추리: [2, 2], 논증: [2, 2] });
  }
});

/* ---------- words ---------- */
test('argument words: every kind has enough lines, every round has one best answer', () => {
  for (const k of Object.keys(KIND)) assert.ok(BENT.filter(b => b[4] === k).length >= 3, k); for (const b of BENT) { assert.equal(b[2].length, 3); assert.ok(b[3] < 0 || (KIND[b[4]] && b[5])); assert.ok(NAME[b[0]]); }
  for (const [who, , , rounds] of FIGHT) { assert.ok(NAME[who]); assert.equal(rounds.length, 4); for (const [, , ...a] of rounds) assert.deepEqual(a.map(x => x[1]).sort(), [0, 1, 2]); }
  for (const [c, ...f] of PULL) { assert.equal(f.length, 6, c); assert.deepEqual(f.map(x => x[1]).sort(), [-1, -1, 0, 0, 1, 1], c); } for (const g of GAP) assert.equal(new Set([g[3], ...g[4]]).size, 4); for (const e of EXCUSE) assert.equal(e[3].length, 2); assert.equal(new Set(LOOT.map(l => l[0])).size, LOOT.length);
  // the longest answer must not give the best one away: this was 24 of 24 once
  const given = l => Math.max(...[1, -1].map(d => l.filter(([best, others]) => others.every(o => (best.length - o.length) * d > 0)).length)) / l.length; // neither the longest nor the shortest
  assert.ok(given(FIGHT.flatMap(f => f[3]).map(([, , ...a]) => [a.find(x => x[1] === 2)[0], a.filter(x => x[1] < 2).map(x => x[0])])) <= .4); assert.ok(given(GAP.map(g => [g[3], g[4]])) <= .4); assert.ok(given(EXCUSE.map(e => [e[2], e[3]])) <= .4);
});
test('nobody talks like a machine', () => { const said = text([BENT, KIND, FIGHT, PULL, GAP, EXCUSE, ALL.map(g => [g.name, g.say, g.how, g.tip, g.levels])]); for (const w of ['—', '·', '→', '를 통해', '을 통해', '다양한', '혁신', '여정', '최적', '되어지', '시사']) assert.ok(!said.includes(w), w); assert.equal(josa('냉이', '을', '를'), '냉이를'); assert.equal(josa('책', '을', '를'), '책을'); });

test('the particle after a name fits its last letter, in every explanation the liar game can give', () => {
  for (let seed = 0; seed < 400; seed++) { const why = lineup(mulberry32(seed), 5, 2).why; assert.ok(!/사장랑|[이기대표세치]이랑/.test(why), `use josa(name, '이랑', '랑'): ${why}`); }
});
