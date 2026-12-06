import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { GAMES } from '../js/games/registry.js';
import * as C from '../js/core.js';

const NEED = ['init', 'toMove', 'legalMoves', 'apply', 'view', 'isOver', 'winner', 'review', 'stats'];

test('every registered game has the whole interface and a screen file', () => {
  for (const g of GAMES) {
    for (const f of NEED) assert.equal(typeof g[f], 'function', `${g.id}.${f}`);
    if (g.players.includes('ai')) assert.equal(typeof g.aiMove, 'function', g.id + '.aiMove');
    assert.ok(g.id && g.name && g.blurb && g.levels.length === 3);
    assert.ok(existsSync(`js/games/${g.id}-view.js`), `js/games/${g.id}-view.js is missing`);
    assert.match(readFileSync(`js/games/${g.id}-view.js`, 'utf8'), /export function render\(host, view, \{ onMove/);
  }
});

test('a new game added to the list shows up on the home list and in the stats', () => {
  const fake = { id: 'fake', name: '가짜', blurb: '시험용', players: ['me', 'ai'], levels: ['easy', 'normal', 'hard'] };
  const list = [...GAMES, fake];
  let s = C.addRecord(C.emptySave(), { gameId: 'fake', level: 'easy', result: 'win', stats: { turns: 1 } });
  assert.deepEqual(C.homeList(s, list).at(-1), { id: 'fake', name: '가짜', blurb: '시험용', levels: ['easy', 'normal'] });
  assert.equal(C.gameStats(s, list).at(-1).rows[0].win, 1);
});
