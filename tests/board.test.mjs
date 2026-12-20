// 코롱 보드게임방: the machine makes the puzzles, so a machine plays them to the end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DUEL, omok, flip, four, bean, range } from '../js/board/duel.js';
import { LOGIC, ART, runs, sudokuCount, seatings, skies, answers, fair, queens, sudoku, sun, seat, mine, nono } from '../js/board/logic.js';
import { MOVE, park, box, juice, hats, path, peg, merge, pair, photo, sorted, wayOut } from '../js/board/move.js';
import { CARS, PARCELS } from '../js/board/levels.js';

const dice = seed => { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; }, ALL = [...DUEL, ...LOGIC, ...MOVE], LV = g => g.kind === 'duel' ? 3 : g.levels.length;
const keys = s => JSON.stringify(s);

test('twenty games, each with a name, rules and a board that can be drawn', () => {
  assert.equal(ALL.length, 20); assert.equal(new Set(ALL.map(g => g.id)).size, 20);
  for (const g of ALL) for (const lv of range(LV(g))) for (const seed of [3, 77, 4242]) {
    const s = g.make(lv, dice(seed)), v = g.view(s); assert.ok(g.name && g.say && g.how.length >= 2, g.id); assert.ok(v.cols > 1 && v.cells.length > 1 && v.skin, g.id); assert.equal(g.end(s), null, `${g.id} ${lv} starts finished`);
    for (const c of v.cells) { assert.ok(c.off || c.k !== undefined, g.id); assert.ok(!/undefined|NaN/.test(`${c.c}${c.t ?? ''}`), `${g.id} ${c.c} ${c.t}`); } assert.equal(keys(g.make(lv, dice(seed))), keys(s), `${g.id}: the puzzle of the day must be the same for everybody`);
  }
});
test('hints alone finish every game that has them', () => {
  for (const g of ALL.filter(g => g.hint)) for (const lv of range(LV(g))) for (const seed of [5, 61]) { let s = g.make(lv, dice(seed)), n = 0; while (!g.end(s) && n++ < 400) { const before = keys(s); const t = g.hint(s); assert.ok(t, `${g.id} ${lv}: no hint`); assert.notEqual(keys(t), before, `${g.id} hint does nothing`); s = t; } assert.ok(g.end(s)?.win, `${g.id} ${lv} not finished by hints`); }
});
test('a move never changes the state it came from, so undo works', () => {
  for (const g of ALL) { const r = dice(9); let s = g.make(0, r); for (let i = 0; i < 60 && !g.end(s); i++) { const before = keys(s), l = g.view(s).cells.filter(c => !c.off), k = l[Math.floor(r() * l.length)].k, t = g.swipe && i % 2 ? g.swipe(s, k, ['left', 'right', 'up', 'down'][Math.floor(r() * 4)], 1) : s.turn === 2 ? g.rival(s, 0, r) : g.tap(s, k, i % 3 ? 'dig' : 'flag'); assert.equal(keys(s), before, g.id); if (t) s = t; } }
});

/* ---------- against a friend ---------- */
const play = (g, a, b, seed) => { const r = dice(seed); let s = g.make(), n = 0; while (!g.end(s)) { assert.ok(n++ < 200, g.id + ' never ends'); const t = s.turn === 1 ? a(g, s, r) : g.rival(s, b, r); assert.ok(t, `${g.id}: no move for ${s.turn}`); s = t; } return g.end(s).win; };
const anyMove = (g, s, r) => { const l = range(s.b.length).map(i => g.tap(s, i)).filter(Boolean); return l[Math.floor(r() * l.length)]; };
test('friends play to the end, and the last one is hard to beat by luck', () => {
  for (const g of DUEL) { for (const lv of [0, 1, 2]) assert.notEqual(play(g, anyMove, lv, 11 + lv), undefined); let lost = 0; for (const seed of [1, 2, 3, 4]) lost += play(g, anyMove, 2, seed) === false; assert.ok(lost >= 4, `${g.id}: manse lost to a coin`); }
});
test('omok: an open three is stopped, five is taken', () => {
  const b = Array(121).fill(0); for (const i of [57, 58, 59, 60]) b[i] = 2; for (const i of [13, 14, 24, 35]) b[i] = 1; for (const lv of [1, 2]) assert.equal(omok.end(omok.rival({ b, turn: 2 }, lv, dice(3))).win, false);
  const c = Array(121).fill(0); for (const i of [57, 58, 59, 60]) c[i] = 1; c[56] = 2; c[13] = c[24] = 2; for (const lv of [1, 2]) assert.equal(omok.rival({ b: c, turn: 2 }, lv, dice(3)).last, 61);
});
test('flip: the four first moves, and a pass', () => { const s = flip.make(); assert.deepEqual(range(64).filter(i => flip.tap(s, i)), [19, 26, 37, 44]); assert.equal(flip.tap(s, 19).b.filter(x => x === 1).length, 4); });
test('bean: the last bean in my bowl plays again, an empty pit takes the other side', () => {
  assert.equal(bean.tap(bean.make(), 2).turn, 1); assert.equal(bean.tap(bean.make(), 0).turn, 2); const s = { b: [1, 0, 3, 0, 0, 0, 0, 2, 2, 2, 2, 5, 2, 0], turn: 1 }, t = bean.tap(s, 0); assert.equal(t.b[6], 6); assert.equal(t.b[11], 0);
  let g = bean.make(); for (let i = 0; i < 9 && !g.over; i++) g = anyMove(bean, g, dice(i + 1)); assert.equal(g.b.reduce((a, b) => a + b), 48);
});
test('four: a win in one is taken and a loss in one is stopped', () => { const b = Array(42).fill(0); b[35] = b[36] = b[37] = 1; b[41] = 2; b[34] = 2; for (const lv of [1, 2]) assert.equal(four.rival({ b, turn: 2 }, lv, dice(2)).last, 38); });

/* ---------- one answer, and it can be reasoned out ---------- */
test('every logic puzzle has exactly one answer', () => {
  for (const seed of [1, 8, 15, 33]) {
    for (const lv of [0, 1, 2]) { const q = queens.make(lv, dice(seed)); assert.equal(seatings(q.reg, q.n, 5).length, 1); const d = sudoku.make(lv, dice(seed)); assert.equal(sudokuCount(d.v, d.n, 3), 1); assert.ok(d.v.filter(Boolean).length <= [17, 40, 34][lv]); const e = seat.make(lv, dice(seed)); assert.deepEqual(answers(e.clues, e.n), [[e.P, e.Q]]); assert.ok(e.clues.length < 13, String(e.clues.length)); assert.ok(fair(mine.make(lv, dice(seed)))); }
    for (const lv of [0, 1]) { const u = sun.make(lv, dice(seed)); assert.equal(skies(u.v, u.n, 3).length, 1); }
  }
});
test('the pictures come out of their numbers without guessing', () => {
  const guess = []; for (const set of ART) for (const [name, art] of set) {
    const rows = art.split('|'), n = rows.length; for (const r of rows) assert.equal(r.length, n, name); const sol = rows.map(r => [...r].map(c => +(c === '#'))), R = sol.map(runs), C = range(n).map(x => runs(sol.map(r => r[x])));
    const fits = k => { const out = []; (function go(i, l) { if (i === k.length) { out.push([...l, ...Array(n - l.length).fill(0)]); return; } const need = k.slice(i).reduce((a, b) => a + b) + k.length - i - 1; for (let p = l.length; p + need <= n; p++) { const m = [...l, ...Array(p - l.length).fill(0), ...Array(k[i]).fill(1)]; go(i + 1, i < k.length - 1 ? [...m, 0] : m); } })(0, k[0] ? [] : Array(n).fill(0)); return k[0] ? out : [Array(n).fill(0)]; };
    const g = sol.map(r => r.map(() => -1)); for (let more = true; more;) { more = false; for (const [k, at] of [...R.map((k, y) => [k, range(n).map(x => [y, x])]), ...C.map((k, x) => [k, range(n).map(y => [y, x])])]) { const l = fits(k).filter(f => at.every(([y, x], i) => g[y][x] < 0 || g[y][x] === f[i])); at.forEach(([y, x], i) => { if (g[y][x] < 0 && l.every(f => f[i] === l[0][i])) { g[y][x] = l[0][i]; more = true; } }); } }
    if (JSON.stringify(g) !== JSON.stringify(sol)) guess.push(name);
  }
  assert.deepEqual(guess, [], 'these need a guess. Change the drawing');
});

/* ---------- moving things ---------- */
test('cars: every park opens in the number of moves it says', () => { for (const [lv, set] of CARS.entries()) { assert.ok(set.length >= 8, `cars ${lv}`); for (const [i, l] of set.entries()) { const [par, ...c] = l.split(' '); assert.equal(wayOut(c.map(x => x.split('').map(Number))).length - 1, +par, `cars ${lv} ${i}`); } } });
test('parcels: every store can be finished', () => {
  for (const [lv, set] of PARCELS.entries()) { assert.ok(set.length >= 8, `parcels ${lv}: ${set.length}`); for (const [par, me, map] of set) {
    const s0 = { ...box.make(lv, () => 0), me, n: 0, wall: range(49).map(i => +(map[i] === '#')), goal: range(49).filter(i => '.*'.includes(map[i])), box: range(49).filter(i => '$*'.includes(map[i])) }, seen = new Set(), reach = s => { const q = new Set([s.me]); for (const c of q) for (const d of [1, -1, 7, -7]) if (!s.wall[c + d] && !s.box.includes(c + d)) q.add(c + d); return q; };
    let front = [s0], d = 0, ok = false; while (front.length && !ok) { const next = []; for (const s of front) { if (box.end(s)) { ok = true; break; } const q = reach(s); for (const b of s.box) for (const e of [1, -1, 7, -7]) if (q.has(b - e)) { const t = box.push({ ...s, me: b - e }, e); if (t) { const k = [...t.box].sort().join() + '|' + Math.min(...reach(t)); if (!seen.has(k)) { seen.add(k); next.push(t); } } } } if (!ok) { front = next; d++; } } assert.ok(ok, 'cannot be done'); assert.equal(d, par);
  } }
});
test('juice can be sorted, hats move by the rule, a walk has a way', () => {
  for (const lv of [0, 1, 2]) { let s = juice.make(lv, dice(40 + lv)); for (const [a, b] of sorted(s.t)) s = juice.tap(juice.tap(s, a), b); assert.ok(juice.end(s).win); const w = path.make(lv, dice(lv + 7)); let t = w; for (const c of w.sol.slice(1)) { t = path.step(t, c); assert.ok(t, 'the walk is blocked'); } assert.ok(path.end(t).win); }
  let h = hats.make(0); const go = (n, a, b, c) => { if (!n) return; go(n - 1, a, c, b); h = hats.tap(hats.tap(h, a), b); go(n - 1, c, b, a); }; go(3, 0, 2, 1); assert.ok(hats.end(h).win); assert.equal(h.n, 7);
});
test('pegs: a way down to one bean exists', () => { for (const seed of [2, 5]) { const s = peg.make(0, dice(seed)), dead = new Set(); const go = t => { const e = peg.end(t); if (e) return e.win; const k = t.b.join(''); if (dead.has(k)) return false; dead.add(k); for (const i of range(49)) if (t.b[i]) for (const d of [2, -2, 14, -14]) { const u = peg.tap({ ...t, sel: i }, i + d); if (u && !u.soft && go(u)) return true; } return false; }; assert.ok(go(s)); } });
test('merging: two the same become one, once', () => { const s = { b: [1, 1, 2, 0, ...Array(12).fill(0)], q: 5, aim: 8 }, t = merge.swipe(s, 0, 'left'); assert.deepEqual(t.b.slice(0, 2), [2, 2]); assert.equal(merge.swipe({ ...s, b: [1, 2, 1, 2, ...Array(12).fill(0)] }, 0, 'left'), null); });
test('cards and the photo can be finished', () => { let s = pair.make(1, dice(3)); for (const f of new Set(s.c)) for (const i of range(s.c.length)) if (s.c[i] === f) s = pair.tap(s, i); assert.ok(pair.end(s).win); const p = photo.make(0, dice(3)); assert.equal(photo.end(p), null); assert.deepEqual([...p.b].sort((a, b) => a - b), range(9)); });
