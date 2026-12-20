import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../js/games/registry.js';
import { mulberry32, randInt, replay } from '../js/core.js';

test('every game: 200 random games reach the end using legal moves only, and replay to the same state', () => {
  for (const g of GAMES) for (let k = 0; k < 200; k++) {
    const rng = mulberry32(100 + k), seed = 7000 + k;
    let s = g.init(seed, { level: g.levels[k % 3] });
    const moves = [];
    for (let step = 0; !g.isOver(s); step++) {
      assert.ok(step < 500, g.id + ' did not end');
      const m = {};
      for (const p of g.toMove(s)) {
        const legal = g.legalMoves(s, p);
        assert.ok(legal.length > 0, g.id + ' no legal moves');
        m[p] = p === 'ai' ? g.aiMove(g.view(s, 'ai'), g.levels[k % 3], rng).move : legal[randInt(rng, legal.length)];
        assert.ok(legal.some(x => JSON.stringify(x) === JSON.stringify(m[p])), g.id + ' AI used an illegal move');
      }
      moves.push(m);
      s = g.apply(s, m);
    }
    assert.ok(['me', 'ai', 'draw'].includes(g.winner(s)));
    const again = replay(g, { seed, level: g.levels[k % 3], moves });
    assert.deepEqual(again, s);
    const r = g.review(s);
    assert.ok(Array.isArray(r.moments) && r.summary);
    assert.equal(typeof g.stats(s).turns, 'number');
  }
});

const freeze = o => { Object.values(o).forEach(v => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };
test('memory games replay mixed right/wrong runs from frozen states; baseball replays a chosen secret', () => {
  const plan = [1, 1, 0, 1, 0, 1, 1, 0, 0]; // right, right, miss, right, miss, right, right, two misses
  for (const g of GAMES.filter(x => x.players.length === 1)) for (const level of g.levels) {
    let s = g.init(321, { level });
    const moves = [];
    for (const ok of plan) {
      if (g.isOver(s)) break;
      for (const m of [{ me: 'seen' }, { me: ok ? g.right(s) : g.legalMoves({ ...s, phase: 'recall' }, 'me').find(x => !g.apply({ ...s, phase: 'recall' }, { me: x }).rounds.at(-1).ok) }]) {
        moves.push(m);
        s = g.apply(freeze(s), m);
      }
    }
    assert.ok(g.isOver(s), g.id + ' ends on two misses');
    assert.ok(s.rounds.filter(r => r.ok).length >= 4, g.id + ' success path covered');
    assert.deepEqual(replay(g, { seed: 321, level, moves }), s);
  }
  const B = GAMES.find(x => x.id === 'baseball'), opts = { mySecret: '483' }, moves = [];
  let s = B.init(55, { ...opts, level: 'hard' });
  assert.equal(s.secret.me, '483');
  while (!B.isOver(s)) { const m = { me: '123', ai: B.aiMove(B.view(s, 'ai'), 'hard', mulberry32(1)).move }; moves.push(m); s = B.apply(freeze(s), m); }
  assert.deepEqual(replay(B, { seed: 55, level: 'hard', opts, moves }), s);
});
