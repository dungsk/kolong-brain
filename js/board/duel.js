// 코롱 보드게임방, the games against a friend. Pure: a state goes in, a new state comes out. 1 is me, 2 is the friend.
// Every game here and in logic.js and move.js has: make(level, rnd), view(state), tap(state, key), end(state). See board.js for how they are shown.
export const range = n => [...Array(n).keys()], pick = (r, l) => l[Math.floor(r() * l.length)], mix = (r, l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, put = (l, i, v) => { const c = [...l]; c[i] = v; return c; };
const best = (l, f, r) => { let m = -Infinity, o = []; for (const x of l) { const v = f(x); if (v > m) { m = v; o = [x]; } else if (v === m) o.push(x); } return pick(r, o); };
const lines = (w, h, n) => { const out = []; for (const y of range(h)) for (const x of range(w)) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) { const ex = x + dx * (n - 1), ey = y + dy * (n - 1); if (ex >= 0 && ex < w && ey < h) out.push(range(n).map(i => (y + dy * i) * w + x + dx * i)); } return out; };
const won = (b, l) => { for (const w of l) { const v = b[w[0]]; if (v && w.every(i => b[i] === v)) return w; } return null; };
const result = (s, who) => (who === 0 ? { win: null, text: '비겼어' } : who === 1 ? { win: true, text: '이겼다!' } : { win: false, text: '졌어' });
const stones = (b, last, line, w, extra = () => '') => b.map((v, i) => ({ k: i, c: `${v ? 'p' + v : ''}${i === last ? ' last' : ''}${line?.includes(i) ? ' line' : ''} ${extra(i)}` }));

/* ---------- 오목 ---------- */
const O = 11, OL = lines(O, O, 5), AT = range(O * O).map(i => OL.filter(l => l.includes(i))), VAL = [1, 14, 190, 2600, 1e6];
const worth = (b, i, who) => { let v = 0; for (const l of AT[i]) { let own = 0, no = 0; for (const c of l) if (b[c] === who) own++; else if (b[c]) no++; if (!no) v += VAL[own]; } return v; };
const near = b => { const l = range(O * O).filter(i => !b[i] && range(25).some(k => { const x = i % O + k % 5 - 2, y = (i / O | 0) + (k / 5 | 0) - 2; return x >= 0 && y >= 0 && x < O && y < O && b[y * O + x]; })); return l.length ? l : [60].filter(i => !b[i]); };
export const omok = {
  id: 'omok', name: '오목', say: '다섯 개를 먼저 나란히', kind: 'duel', how: ['번갈아 하나씩 놓아', '가로, 세로, 대각선으로 다섯 개를 먼저 이으면 이겨'],
  make: () => ({ b: Array(O * O).fill(0), turn: 1 }), view: s => ({ cols: O, skin: 'wood', cells: stones(s.b, s.last, won(s.b, OL), O) }),
  tap: (s, i) => s.b[i] ? null : { b: put(s.b, i, s.turn), turn: 3 - s.turn, last: i }, end: s => { const l = won(s.b, OL); return l ? result(s, s.b[l[0]]) : s.b.every(Boolean) ? result(s, 0) : null; },
  rival(s, lv, r) {
    const b = s.b, spots = near(b), v = i => worth(b, i, 2) * 1.15 + worth(b, i, 1); if (lv === 0) return this.tap(s, best(spots, i => v(i) * (.15 + r() * 1.7), r)); if (lv === 1) return this.tap(s, best(spots, v, r));
    const top = [...spots].sort((x, y) => v(y) - v(x)).slice(0, 12);
    return this.tap(s, best(top, i => { if (worth(b, i, 2) >= 1e6) return 1e9; const c = put(b, i, 2), reply = Math.max(...near(c).map(j => worth(c, j, 1) * 1.1 + worth(c, j, 2) * .3)); return v(i) - reply * .9; }, r));
  },
};

/* ---------- 뒤집기 (오셀로) ---------- */
const CORNER = [120, -20, 20, 5, 5, 20, -20, 120, -20, -40, -5, -5, -5, -5, -40, -20, 20, -5, 15, 3, 3, 15, -5, 20, 5, -5, 3, 3, 3, 3, -5, 5], WF = [...CORNER, ...range(4).reverse().flatMap(y => CORNER.slice(y * 8, y * 8 + 8))];
const RAY = range(64).map(i => [-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dy => { const l = []; if (dx || dy) for (let x = i % 8 + dx, y = (i >> 3) + dy; x >= 0 && y >= 0 && x < 8 && y < 8; x += dx, y += dy) l.push(y * 8 + x); return l; })).filter(l => l.length > 1));
const reach = (b, l, who) => { let n = 0; while (n < l.length && b[l[n]] === 3 - who) n++; return n && n < l.length && b[l[n]] === who ? n : 0; }, turned = (b, i, who) => b[i] ? [] : RAY[i].flatMap(l => l.slice(0, reach(b, l, who)));
const moves = (b, who) => { const out = []; for (let i = 0; i < 64; i++) if (!b[i]) for (const l of RAY[i]) if (reach(b, l, who)) { out.push(i); break; } return out; }, lay = (b, i, who) => { const c = [...b]; for (const j of turned(b, i, who)) c[j] = who; c[i] = who; return c; }, sum = (b, who) => b.reduce((n, v) => n + (v === who), 0);
function deep(b, who, d, lo, hi, passed) {
  const m = moves(b, who); if (!m.length) { if (passed || !moves(b, 3 - who).length) return (sum(b, who) - sum(b, 3 - who)) * 1000; return -deep(b, 3 - who, d, -hi, -lo, true); }
  if (d <= 0) return b.reduce((v, p, i) => v + (p === who ? WF[i] : p ? -WF[i] : 0), 0) + m.length * 6 - moves(b, 3 - who).length * 6;
  m.sort((x, y) => WF[y] - WF[x]); for (const i of m) { const v = -deep(lay(b, i, who), 3 - who, d - 1, -hi, -lo); if (v > lo) lo = v; if (lo >= hi) break; } return lo;
}
export const flip = {
  id: 'flip', name: '뒤집기', say: '사이에 끼우면 내 돌이 돼', kind: 'duel', how: ['내 돌 사이에 친구 돌을 끼우면 전부 내 색으로 뒤집혀', '점이 찍힌 칸에만 놓을 수 있어', '마지막에 돌이 많은 쪽이 이겨. 네 귀퉁이는 절대 안 뒤집혀'],
  make: () => ({ b: range(64).map(i => ({ 27: 2, 28: 1, 35: 1, 36: 2 })[i] || 0), turn: 1 }), view: s => { const m = s.turn === 1 && !shut(s) ? moves(s.b, 1) : []; return { cols: 8, skin: 'felt', cells: stones(s.b, s.last, null, 8, i => m.includes(i) ? 'can' : ''), note: `나 ${sum(s.b, 1)}, 친구 ${sum(s.b, 2)}${s.pass ? `. ${s.pass === 1 ? '나는' : '친구는'} 놓을 데가 없어서 한 번 쉬어` : ''}` }; },
  tap: (s, i) => { if (!turned(s.b, i, s.turn).length) return null; const b = lay(s.b, i, s.turn), o = 3 - s.turn, go = moves(b, o).length ? o : s.turn; return { b, turn: go, last: i, pass: go === s.turn && moves(b, go).length ? o : 0 }; },
  end: s => shut(s) ? result(s, Math.sign(sum(s.b, 1) - sum(s.b, 2)) === 0 ? 0 : sum(s.b, 1) > sum(s.b, 2) ? 1 : 2) : null,
  rival(s, lv, r) { const m = moves(s.b, 2), empty = sum(s.b, 0); return this.tap(s, lv === 0 ? best(m, i => turned(s.b, i, 2).length + r() * 3, r) : best(m, i => -deep(lay(s.b, i, 2), 1, lv === 1 ? 1 : empty <= 9 ? 9 : 3, -Infinity, Infinity), r)); },
};
const shut = s => !moves(s.b, 1).length && !moves(s.b, 2).length;

/* ---------- 네 알 잇기 ---------- */
const FL = lines(7, 6, 4), drop = (b, c) => { for (let y = 5; y >= 0; y--) if (!b[y * 7 + c]) return y * 7 + c; return -1; }, MID = [3, 2, 4, 1, 5, 0, 6];
const look = (b, who) => { let v = 0; for (const l of FL) { let a = 0, o = 0; for (const i of l) if (b[i] === who) a++; else if (b[i]) o++; if (!o) v += [0, 1, 6, 40, 0][a]; else if (!a) v -= [0, 1, 6, 40, 0][o]; } return v; };
function dig(b, who, d, lo, hi) { if (won(b, FL)) return -1e5 - d; if (d === 0) return look(b, who); let any = false; for (const c of MID) { const i = drop(b, c); if (i < 0) continue; any = true; b[i] = who; const v = -dig(b, 3 - who, d - 1, -hi, -lo); b[i] = 0; if (v > lo) lo = v; if (lo >= hi) break; } return any ? lo : 0; }
export const four = {
  id: 'four', name: '네 알 떨구기', say: '위에서 떨구고 넷을 잇고', kind: 'duel', how: ['줄을 누르면 알이 바닥까지 떨어져', '가로, 세로, 대각선으로 네 알을 먼저 이으면 이겨'],
  make: () => ({ b: Array(42).fill(0), turn: 1 }), view: s => ({ cols: 7, skin: 'rack', cells: stones(s.b, s.last, won(s.b, FL), 7) }),
  tap: (s, k) => { const i = drop(s.b, k % 7); return i < 0 ? null : { b: put(s.b, i, s.turn), turn: 3 - s.turn, last: i }; }, end: s => { const l = won(s.b, FL); return l ? result(s, s.b[l[0]]) : s.b.every(Boolean) ? result(s, 0) : null; },
  rival(s, lv, r) { const open = range(7).filter(c => drop(s.b, c) >= 0), d = [1, 3, 6][lv]; return this.tap(s, best(open, c => { const b = [...s.b]; b[drop(b, c)] = 2; return -dig(b, 1, d - 1, -Infinity, Infinity) + (lv === 0 ? r() * 30 : 0) - Math.abs(c - 3) * .1; }, r)); },
};

/* ---------- 콩 나르기 (만칼라) ---------- */
// my pits 0 to 5, my bowl 6, the friend's pits 7 to 12, their bowl 13
function sow(s, k) {
  const b = [...s.b], me = s.turn === 1, bowl = me ? 6 : 13, skip = me ? 13 : 6; let n = b[k], i = k; b[k] = 0; while (n) { i = (i + 1) % 14; if (i !== skip) { b[i]++; n--; } }
  const mine = me ? i < 6 : i > 6 && i < 13; let took = 0; if (mine && b[i] === 1 && b[12 - i]) { took = b[12 - i] + 1; b[bowl] += took; b[i] = b[12 - i] = 0; }
  const a = b.slice(0, 6).reduce((x, y) => x + y), c = b.slice(7, 13).reduce((x, y) => x + y); if (!a || !c) { b[6] += a; b[13] += c; for (const j of range(6)) b[j] = b[j + 7] = 0; return { b, turn: s.turn, last: i, over: true }; }
  return { b, turn: i === bowl ? s.turn : 3 - s.turn, last: i, again: i === bowl ? s.turn : 0, took };
}
const pits = s => (s.turn === 1 ? range(6) : range(6).map(i => i + 7)).filter(i => s.b[i]);
function plan(s, d, lo, hi) { const v = s.b[13] - s.b[6]; if (s.over) return v * 100; if (!d) return v; const up = s.turn === 2; for (const k of pits(s)) { const x = plan(sow(s, k), d - 1, lo, hi); if (up ? x > lo : x < hi) { if (up) lo = x; else hi = x; } if (lo >= hi) break; } return up ? lo : hi; }
export const bean = {
  id: 'bean', name: '콩 나르기', say: '마지막 콩이 어디로 가나', kind: 'duel', how: ['아래 여섯 칸이 내 거야. 한 칸을 누르면 콩을 오른쪽으로 하나씩 나눠 담아', '마지막 콩이 내 그릇(오른쪽)에 들어가면 한 번 더', '마지막 콩이 비어 있던 내 칸에 들어가면 맞은편 콩까지 내 거', '내 그릇에 콩이 많으면 이겨'],
  make: () => ({ b: range(14).map(i => i % 7 === 6 ? 0 : 4), turn: 1 }),
  view: s => ({ cols: 8, rows: 2.6, skin: 'bean', cells: [{ k: 13, t: s.b[13], c: 'bowl b2', area: '1/1/3/2' }, ...range(6).map(i => ({ k: 12 - i, t: s.b[12 - i], c: 'pit b2' + (s.last === 12 - i ? ' last' : ''), area: `1/${i + 2}` })), { k: 6, t: s.b[6], c: 'bowl b1', area: '1/8/3/9' }, ...range(6).map(i => ({ k: i, t: s.b[i], c: 'pit b1' + (s.last === i ? ' last' : ''), area: `2/${i + 2}` }))], note: s.took ? `맞은편 콩까지 ${s.took}개 챙겼어` : s.again ? (s.again === 1 ? '한 번 더!' : '친구가 한 번 더') : `내 그릇 ${s.b[6]}, 친구 그릇 ${s.b[13]}` }),
  tap: (s, k) => s.over || !pits(s).includes(k) ? null : sow(s, k), end: s => s.over ? { ...result(s, s.b[6] === s.b[13] ? 0 : s.b[6] > s.b[13] ? 1 : 2) } : null,
  rival(s, lv, r) { return this.tap(s, best(pits(s), k => plan(sow(s, k), [0, 3, 7][lv], -Infinity, Infinity) + (lv === 0 ? r() * 4 : 0), r)); },
};
export const DUEL = [omok, flip, four, bean];
