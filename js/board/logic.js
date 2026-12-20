// 코롱 보드게임방, the thinking games. Every puzzle is made here and checked to have one answer, so nobody ever has to guess.
import { range, pick, mix, put } from './duel.js';
const DONE = text => ({ win: true, text });

/* ---------- 스도쿠 ---------- */
const PEER = {}, peers = n => PEER[n] ||= range(n * n).map(i => { const bw = 3, bh = n / 3, r = i / n | 0, c = i % n; return range(n * n).filter(j => { const y = j / n | 0, x = j % n; return j !== i && (y === r || x === c || ((y / bh | 0) === (r / bh | 0) && (x / bw | 0) === (c / bw | 0))); }); });
export function sudokuCount(v, n, limit = 2) {
  const P = peers(n), g = [...v], all = (1 << n + 1) - 2, left = i => { let m = all; for (const j of P[i]) m &= ~(1 << g[j]); return m; }, bits = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; }; let found = 0;
  (function go() { let at = -1, m = 0, low = 99; for (let i = 0; i < g.length; i++) if (!g[i]) { const x = left(i), b = bits(x); if (b < low) { low = b; at = i; m = x; if (b < 2) break; } } if (at < 0) { found++; return; } for (let d = 1; d <= n && found < limit; d++) if (m >> d & 1) { g[at] = d; go(); g[at] = 0; } })(); return found;
}
export const sudoku = {
  id: 'sudoku', name: '스도쿠', say: '가로, 세로, 네모에 한 번씩', kind: 'logic', levels: ['작은 판', '보통', '어려움'], how: ['가로줄, 세로줄, 굵은 네모 안에 같은 숫자는 한 번만', '빈칸을 누르고 아래 숫자를 눌러'],
  make(lv, r) {
    const n = lv ? 9 : 6, bh = n / 3, keep = [15, 38, 29][lv], order = (size, g) => mix(r, range(n / size)).flatMap(k => mix(r, range(size)).map(i => k * size + i)), R = order(bh), C = order(3), D = mix(r, range(n)), sol = R.flatMap(y => C.map(x => D[(3 * (y % bh) + (y / bh | 0) + x) % n] + 1));
    let v = [...sol], left = n * n; for (const i of mix(r, range(n * n))) { if (left <= keep) break; const w = put(v, i, 0); if (sudokuCount(w, n) === 1) { v = w; left--; } } return { n, sol, given: v.map(Boolean), v, sel: v.indexOf(0) };
  },
  view: s => { const { n, v } = s, bh = n / 3, P = peers(n), on = v[s.sel]; return { cols: n, skin: 'ink', pad: [...range(n).map(i => ({ k: i + 1, t: i + 1, c: v.filter(x => x === i + 1).length >= n ? 'out' : '' })), { k: 0, t: '지우기', c: 'word' }], cells: v.map((x, i) => ({ k: i, t: x || '', c: `${s.given[i] ? 'given' : ''}${i === s.sel ? ' sel' : on && x === on ? ' same' : ''}${x && P[i].some(j => v[j] === x) ? ' bad' : ''}${(i % n) % 3 === 2 && i % n < n - 1 ? ' br' : ''}${(i / n | 0) % bh === bh - 1 && i < n * n - n ? ' bb' : ''}` })) }; },
  tap: (s, i) => ({ ...s, sel: i, soft: true }), pad: (s, d) => s.given[s.sel] || s.v[s.sel] === d ? null : { ...s, v: put(s.v, s.sel, d), soft: false }, end: s => s.v.every((x, i) => x === s.sol[i]) ? DONE('다 채웠다!') : null,
  hint: s => { const i = !s.given[s.sel] && s.v[s.sel] !== s.sol[s.sel] ? s.sel : s.v.findIndex((x, j) => x !== s.sol[j]); return { ...s, sel: i, v: put(s.v, i, s.sol[i]), soft: false }; },
};

/* ---------- 냉이 자리 (퀸즈) ---------- */
const touch = (n, a, b) => Math.abs(a % n - b % n) < 2 && Math.abs((a / n | 0) - (b / n | 0)) < 2;
export function seatings(reg, n, limit = 2) { const out = []; (function go(y, cols, used, l) { if (y === n) { out.push(l); return; } for (let x = 0; x < n && out.length < limit; x++) { const i = y * n + x; if (cols >> x & 1 || used >> reg[i] & 1 || (y && Math.abs(l[y - 1] % n - x) < 2)) continue; go(y + 1, cols | 1 << x, used | 1 << reg[i], [...l, i]); } })(0, 0, 0, []); return out; }
const side = (n, i) => [i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n].filter(j => j >= 0 && j < n * n);
const whole = (reg, n, k) => { const all = range(n * n).filter(i => reg[i] === k), seen = new Set([all[0]]), l = [all[0]]; for (const c of l) for (const j of side(n, c)) if (reg[j] === k && !seen.has(j)) { seen.add(j); l.push(j); } return seen.size === all.length; };
export const queens = {
  id: 'queens', name: '냉이 자리', say: '고양이는 붙어 앉지 않아', kind: 'logic', levels: ['여섯 마리', '일곱 마리', '여덟 마리'], how: ['가로줄, 세로줄, 색깔마다 냉이를 딱 한 마리씩 앉혀', '냉이끼리는 대각선으로도 붙으면 싸워', '한 번 누르면 가위표, 두 번 누르면 냉이'],
  make(lv, r) {
    const n = 6 + lv;
    for (;;) {
      const sol = (function go(y, l) { if (y === n) return l; for (const x of mix(r, range(n))) if (!l.some(i => i % n === x) && (!y || Math.abs(l[y - 1] % n - x) > 1)) { const g = go(y + 1, [...l, y * n + x]); if (g) return g; } return null; })(0, []), reg = Array(n * n).fill(-1); sol.forEach((i, k) => { reg[i] = k; });
      for (;;) { const open = range(n * n).filter(i => reg[i] < 0 && side(n, i).some(j => reg[j] >= 0)); if (!open.length) break; const i = pick(r, open); reg[i] = reg[pick(r, side(n, i).filter(j => reg[j] >= 0))]; }
      // while another seating exists, hand one of its seats to a neighbouring colour
      for (let t = 0; t < 120; t++) { const l = seatings(reg, n, 3), other = l.find(x => x.some((c, y) => c !== sol[y])); if (!other) return { n, reg, sol, v: Array(n * n).fill(0) }; let moved = false; for (const i of mix(r, other.filter(c => !sol.includes(c)))) { const old = reg[i]; for (const k of mix(r, [...new Set(side(n, i).map(j => reg[j]))].filter(k => k !== old))) { reg[i] = k; if (whole(reg, n, old)) { moved = true; break; } reg[i] = old; } if (moved) break; } if (!moved) break; }
    }
  },
  view: s => { const { n, v } = s, cats = range(n * n).filter(i => v[i] === 2), bad = i => cats.some(j => j !== i && (j % n === i % n || (j / n | 0) === (i / n | 0) || s.reg[j] === s.reg[i] || touch(n, i, j))); return { cols: n, skin: 'plain', cells: v.map((x, i) => ({ k: i, c: `h${s.reg[i]}${x === 1 ? ' x' : ''}${x === 2 && bad(i) ? ' bad' : ''}`, face: x === 2 ? (bad(i) ? 'naengi-mad' : 'naengi-smug') : '' })), note: `${cats.length}/${n}마리` }; },
  tap: (s, i) => ({ ...s, v: put(s.v, i, (s.v[i] + 1) % 3) }), paint: (s, i, from) => from === 1 && s.v[i] === 0 ? { ...s, v: put(s.v, i, 1) } : null, end: s => s.v.filter(x => x === 2).length === s.n && s.sol.every(i => s.v[i] === 2) ? DONE('아무도 안 싸운다!') : null,
  hint: s => { const wrong = range(s.n * s.n).find(i => s.v[i] === 2 && !s.sol.includes(i)); if (wrong !== undefined) return { ...s, v: put(s.v, wrong, 1) }; return { ...s, v: put(s.v, s.sol.find(i => s.v[i] !== 2), 2) }; },
};

/* ---------- 해와 달 ---------- */
const clash = (g, n, i) => { const y = i / n | 0, x = i % n, v = g[i], row = k => g[y * n + k], col = k => g[k * n + x]; for (const [f, p] of [[row, x], [col, y]]) { let c = 0; for (let k = 0; k < n; k++) c += f(k) === v; if (c > n / 2) return true; for (let k = Math.max(0, p - 2); k <= Math.min(p, n - 3); k++) if (f(k) === v && f(k + 1) === v && f(k + 2) === v) return true; } return false; };
export function skies(v, n, limit = 2, r) { const g = [...v], out = []; (function go(i) { while (i < g.length && g[i]) i++; if (i === g.length) { out.push([...g]); return; } for (const d of r && r() < .5 ? [2, 1] : [1, 2]) { if (out.length >= limit) break; g[i] = d; if (!clash(g, n, i)) go(i + 1); g[i] = 0; } })(0); return out; }
export const sun = {
  id: 'sun', name: '해와 달', say: '셋이 나란히 있으면 안 돼', kind: 'logic', levels: ['작은 판', '큰 판'], how: ['가로줄과 세로줄마다 해와 달이 똑같은 수만큼', '같은 게 셋 나란히 있으면 안 돼', '누르면 해, 또 누르면 달'],
  make(lv, r) { const n = lv ? 8 : 6, sol = skies(Array(n * n).fill(0), n, 1, r)[0]; let v = [...sol], left = n * n; for (const i of mix(r, range(n * n))) { if (left <= (lv ? 20 : 11)) break; const w = put(v, i, 0); if (skies(w, n).length === 1) { v = w; left--; } } return { n, sol, given: v.map(Boolean), v }; },
  view: s => ({ cols: s.n, skin: 'sky', cells: s.v.map((x, i) => ({ k: i, c: `${x ? (x === 1 ? 'sun' : 'moon') : ''}${s.given[i] ? ' given' : ''}${x && clash(s.v, s.n, i) ? ' bad' : ''}` })) }),
  tap: (s, i) => s.given[i] ? null : { ...s, v: put(s.v, i, (s.v[i] + 1) % 3) }, end: s => s.v.every((x, i) => x === s.sol[i]) ? DONE('하늘이 꽉 찼다!') : null, hint: s => { const i = s.v.findIndex((x, j) => x && x !== s.sol[j]), k = i >= 0 ? i : s.v.findIndex(x => !x); return { ...s, v: put(s.v, k, s.sol[k]) }; },
};

/* ---------- 칸 칠하기 (노노그램) ---------- */
export const ART = [
  [['하트', '.##..##.|########|########|########|.######.|..####..|...##...|........'], ['버섯', '..####..|.######.|########|########|..#..#..|..#..#..|..#..#..|..####..'], ['집', '...##...|..####..|.######.|########|.#....#.|.#.##.#.|.#.##.#.|.######.'], ['물고기', '........|.####..#|######.#|#.######|########|######.#|.####..#|........'], ['열쇠', '........|.###....|#####...|##.#####|##.#####|#####.##|.###..##|........'], ['커피', '........|######..|########|######.#|######.#|########|######..|.####...'], ['뼈다귀', '##....##|###..###|.######.|..####..|..####..|.######.|###..###|##....##'], ['우산', '...##...|..####..|.######.|########|########|...##...|.#.##...|.####...']],
  [['고양이', '##......##|###....###|##########|##########|##..##..##|##########|####..####|##########|.########.|..######..'], ['로켓', '....##....|...####...|...####...|..######..|..##..##..|..##..##..|..######..|.########.|##########|##.####.##'], ['나무', '...####...|..######..|.########.|##########|##########|.########.|...####...|....##....|....##....|..######..'], ['오리', '..###.....|.##.##....|######....|..####....|...###...#|..########|.#########|.########.|..######..|...#..#...'], ['배', '....#.....|....##....|....###...|....####..|....#####.|....#.....|##########|.########.|..######..|...####...'], ['라면', '.......##.|......##..|.....##...|....##....|##########|#........#|##########|.########.|..######..|...####...'], ['토끼', '..##..##..|..##..##..|..##..##..|..##..##..|.########.|##########|##.####.##|##########|.###..###.|..######..'], ['강아지', '.##....##.|####..####|##########|##########|#.##..##.#|..######..|..##..##..|..######..|...####...|..........']],
];
export const runs = l => { const o = []; let n = 0; for (const x of [...l, 0]) if (x === 1) n++; else if (n) { o.push(n); n = 0; } return o.length ? o : [0]; };
const cut = (v, n) => [range(n).map(y => v.slice(y * n, y * n + n)), range(n).map(x => range(n).map(y => v[y * n + x]))];
export const nono = {
  id: 'nono', name: '칸 칠하기', say: '숫자대로 칠하면 그림이 나와', kind: 'logic', levels: ['작은 그림', '큰 그림'], how: ['숫자는 그 줄에서 이어서 칠할 칸 수야', '3 2라면 세 칸 칠하고, 한 칸 넘게 띄고, 두 칸', '한 번 누르면 칠하기, 두 번 누르면 가위표. 쓱 끌어도 돼'],
  make(lv, r) { const [title, art] = pick(r, ART[lv]), rows = art.split('|'), n = rows.length, sol = rows.join('').split('').map(c => +(c === '#')), [R, C] = cut(sol, n); return { n, title, sol, R: R.map(runs), C: C.map(runs), v: Array(n * n).fill(0) }; },
  view: s => { const { n, v } = s, [R, C] = cut(v, n), ok = (a, b) => runs(a).join() === b.join() ? ' ok' : ''; return { cols: n, head: 2.1, skin: 'art', cells: [{ off: 1, c: 'none' }, ...s.C.map((l, i) => ({ off: 1, t: l.join('\n'), c: 'top' + ok(C[i], l) })), ...range(n).flatMap(y => [{ off: 1, t: s.R[y].join(' '), c: 'left' + ok(R[y], s.R[y]) }, ...range(n).map(x => { const i = y * n + x; return { k: i, c: `${v[i] === 1 ? 'ink' : v[i] === 2 ? 'x' : ''}${x % 5 === 4 && x < n - 1 ? ' br' : ''}${y % 5 === 4 && y < n - 1 ? ' bb' : ''}` }; })])] }; },
  tap: (s, i) => ({ ...s, v: put(s.v, i, (s.v[i] + 1) % 3) }), paint: (s, i, to) => s.v[i] === to || (to && s.v[i]) ? null : { ...s, v: put(s.v, i, to) },
  end: s => { const [R, C] = cut(s.v, s.n); return R.every((l, i) => runs(l).join() === s.R[i].join()) && C.every((l, i) => runs(l).join() === s.C[i].join()) ? DONE(`그림은 ${s.title}!`) : null; }, hint: s => { const i = s.v.findIndex((x, j) => (x === 1) !== !!s.sol[j]); return { ...s, v: put(s.v, i, s.sol[i] ? 1 : 2) }; },
};

/* ---------- 꼬대표 피하기 (지뢰찾기) ---------- */
const ring = (w, h, i) => { const x = i % w, y = i / w | 0; return range(9).filter(k => k !== 4).map(k => [x + k % 3 - 1, y + (k / 3 | 0) - 1]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h).map(([a, b]) => b * w + a); };
function dug(s, i) { const open = [...s.open], l = [i]; for (const c of l) { if (open[c]) continue; open[c] = 1; if (!s.n[c]) for (const j of ring(s.w, s.h, c)) if (!open[j] && !s.flag[j]) l.push(j); } return { ...s, open }; }
/** One step anybody could reason out: cells that must be safe, cells that must be mines. */
export function sure(s, mark = range(s.w * s.h).map(() => 0)) {
  const rules = range(s.w * s.h).filter(i => s.open[i] && s.n[i]).map(i => { const l = ring(s.w, s.h, i).filter(j => !s.open[j]); return [l.filter(j => !mark[j]), s.n[i] - l.filter(j => mark[j]).length]; }).filter(([l]) => l.length), safe = new Set(), bomb = new Set();
  for (const [l, k] of rules) { if (k === 0) l.forEach(j => safe.add(j)); if (k === l.length) l.forEach(j => bomb.add(j)); }
  if (!safe.size && !bomb.size) for (const [a, p] of rules) for (const [b, q] of rules) if (a !== b && a.length < b.length && a.every(j => b.includes(j))) { const rest = b.filter(j => !a.includes(j)); if (q === p) rest.forEach(j => safe.add(j)); if (q - p === rest.length) rest.forEach(j => bomb.add(j)); }
  return { safe: [...safe], bomb: [...bomb] };
}
export function fair(s) { let mark = Array(s.w * s.h).fill(0); for (;;) { if (s.open.filter(Boolean).length === s.w * s.h - s.total) return true; const { safe, bomb } = sure(s, mark); if (!safe.length && !bomb.length) return false; for (const j of bomb) mark[j] = 1; for (const j of safe) s = dug(s, j); } }
export const mine = {
  id: 'mine', name: '꼬대표 피하기', say: '들추면 한마디 하신대', kind: 'logic', levels: ['여덟 명', '열세 명', '열여덟 명'], how: ['꼬대표가 숨어 있는 칸은 들추지 마', '숫자는 둘레 여덟 칸에 숨은 꼬대표 수야', '찍지 않고 생각만으로 끝까지 풀 수 있는 판만 나와'], modes: [['dig', '들추기'], ['flag', '깃발']],
  make(lv, r) { const [w, h, total] = [[8, 8, 8], [8, 10, 13], [8, 12, 18]][lv]; for (;;) { const at = (h >> 1) * w + (w >> 1), no = [at, ...ring(w, h, at)], m = Array(w * h).fill(0); for (const i of mix(r, range(w * h).filter(i => !no.includes(i))).slice(0, total)) m[i] = 1; const s = dug({ w, h, total, m, n: m.map((_, i) => ring(w, h, i).filter(j => m[j]).length), open: m.map(() => 0), flag: m.map(() => 0) }, at); if (fair(s)) return s; } },
  view: s => ({ cols: s.w, skin: 'yard', cells: s.m.map((m, i) => ({ k: i, t: s.open[i] && !m && s.n[i] ? s.n[i] : '', c: s.open[i] ? `open n${s.n[i]}${m ? ' bad' : ''}` : s.flag[i] ? 'flag' : '', face: s.dead && m ? 'kko-mad' : '' })), note: `꼬대표 ${s.total}명 중 깃발 ${s.flag.filter(Boolean).length}개` }),
  tap(s, i, mode) { if (s.open[i]) { const l = ring(s.w, s.h, i); if (!s.n[i] || l.filter(j => s.flag[j]).length !== s.n[i]) return null; const go = l.filter(j => !s.open[j] && !s.flag[j]); return go.length ? go.reduce((t, j) => this.dig(t, j), s) : null; } if (mode === 'flag') return { ...s, flag: put(s.flag, i, 1 - s.flag[i]) }; return s.flag[i] ? null : this.dig(s, i); },
  dig: (s, i) => s.m[i] ? { ...s, dead: true, open: put(s.open, i, 1) } : dug(s, i), end: s => s.dead ? { win: false, text: '한마디만 하겠습니다' } : s.open.filter(Boolean).length === s.w * s.h - s.total ? DONE('조용히 빠져나왔다!') : null,
  hint: s => { const wrong = s.flag.findIndex((f, i) => f && !s.m[i]); if (wrong >= 0) return { ...s, flag: put(s.flag, wrong, 0) }; const { safe } = sure(s, s.m); return dug(s, safe[0] ?? s.m.findIndex((m, i) => !m && !s.open[i])); },
};

/* ---------- 누가 뭐 먹었어 (자리 추리) ---------- */
export const PEOPLE = [['mungchi', '뭉치'], ['hwik', '휙이'], ['naengi', '냉이'], ['kko', '꼬대표'], ['neo', '너 사장'], ['manse', '만세']], FOOD = ['라면', '김밥', '돈가스', '냉면', '순대', '만두'];
const orders = n => n === 1 ? [[0]] : orders(n - 1).flatMap(l => range(n).map(i => [...l.slice(0, i), n - 1, ...l.slice(i)]));
const bat = w => (w.charCodeAt(w.length - 1) - 0xac00) % 28 > 0, nth = ['첫', '두', '세', '네', '다섯'];
// a clue: [kind, a, b]; P[friend] and Q[food] are seats counted from the left
export const holds = ([t, a, b], P, Q, n) => ({ at: () => P[a] === b, end: () => P[a] === 0 || P[a] === n - 1, near: () => Math.abs(P[a] - P[b]) === 1, far: () => Math.abs(P[a] - P[b]) > 1, left: () => P[a] < P[b], ate: () => P[a] === Q[b], not: () => P[a] !== Q[b], smell: () => Math.abs(P[a] - Q[b]) === 1, dish: () => Q[a] === b, order: () => Q[a] < Q[b] })[t]();
const tell = ([t, a, b], who, food) => { const A = who[a]?.[1], B = who[b]?.[1], f = food[b], g = food[a], eun = w => w + (bat(w) ? '은' : '는'), eul = w => w + (bat(w) ? '을' : '를'), wa = w => w + (bat(w) ? '과' : '와'); return ({ at: () => `${eun(A)} 왼쪽에서 ${nth[b]} 번째야`, end: () => `${eun(A)} 맨 끝에 앉았어`, near: () => `${wa(A)} ${eun(B)} 바로 옆자리야`, far: () => `${wa(A)} ${eun(B)} 떨어져 앉았어`, left: () => `${eun(A)} ${B}보다 왼쪽이야`, ate: () => `${eun(A)} ${eul(f)} 먹었어`, not: () => `${eun(A)} ${eul(f)} 안 먹었어`, smell: () => `${A} 바로 옆에서 ${f} 냄새가 났어`, dish: () => `${eun(g)} 왼쪽에서 ${nth[b]} 번째 자리에 나왔어`, order: () => `${eun(g)} ${f}보다 왼쪽에 있어` })[t](); };
export function answers(clues, n) { const all = orders(n), first = clues.filter(c => ['at', 'end', 'near', 'far', 'left'].includes(c[0])), rest = clues.filter(c => !first.includes(c)), out = []; for (const P of all) if (first.every(c => holds(c, P, null, n))) for (const Q of all) if (rest.every(c => holds(c, P, Q, n))) { out.push([P, Q]); if (out.length > 1) return out; } return out; }
export const seat = {
  id: 'seat', name: '누가 뭐 먹었어', say: '증언만 듣고 자리 맞히기', kind: 'logic', levels: ['넷이서', '다섯이서', '말을 아끼는 다섯'], how: ['친구들이 한 줄로 앉아서 하나씩 다른 걸 먹었어', '증언을 읽고 누가 어디 앉아서 뭘 먹었는지 채워', '증언은 전부 진짜고 답은 하나뿐이야'],
  make(lv, r) {
    const n = lv ? 5 : 4, who = mix(r, PEOPLE).slice(0, n), food = mix(r, FOOD).slice(0, n), P = mix(r, range(n)), Q = mix(r, range(n)), N = range(n), pool = [];
    for (const a of N) { pool.push(['end', a]); if (lv < 2) pool.push(['at', a, P[a]], ['dish', a, Q[a]]); for (const b of N) { if (lv < 2) pool.push(['ate', a, b]); pool.push(['not', a, b], ['smell', a, b]); if (a < b) pool.push(['near', a, b], ['far', a, b]); if (a !== b) pool.push(['left', a, b], ['order', a, b]); } }
    const ok = mix(r, pool).filter(c => holds(c, P, Q, n)), few = { at: 1, dish: 1, ate: 1, not: 2 }, use = []; for (const c of ok) { if (c[0] in few && use.filter(u => u[0] === c[0]).length >= few[c[0]]) continue; use.push(c); if (use.length > 4 && answers(use, n).length === 1) break; }
    if (answers(use, n).length !== 1) return this.make(lv, r); let clues = use; for (const c of use) { const l = clues.filter(x => x !== c); if (answers(l, n).length === 1) clues = l; }
    return { n, who, food, clues, P, Q, v: Array(2 * n).fill(null), sel: 0 };
  },
  view: s => { const { n, v } = s, up = s.sel < n; return { cols: n, rows: 2, skin: 'table', cells: v.map((x, i) => ({ k: i, t: i < n ? (x === null ? '누구?' : s.who[x][1]) : x === null ? '뭐?' : s.food[x], face: i < n && x !== null ? s.who[x][0] + '-happy' : '', c: `${i < n ? 'who' : 'dish'}${i === s.sel ? ' sel' : ''}${x === null ? ' q' : ''}` })), pad: [...(up ? s.who.map(([, t], k) => ({ k, t, c: 'word' + (v.slice(0, n).includes(k) ? ' used' : '') })) : s.food.map((t, k) => ({ k, t, c: 'word' + (v.slice(n).includes(k) ? ' used' : '') }))), { k: null, t: '비우기', c: 'word' }], list: s.clues.map(c => tell(c, s.who, s.food)), note: v.includes(null) ? '' : '어딘가 안 맞아. 증언을 다시 읽어 봐' }; },
  tap: (s, i) => ({ ...s, sel: i, soft: true }),
  pad(s, k) { const up = s.sel < s.n, v = s.v.map((x, i) => k !== null && x === k && (i < s.n) === up ? null : x); v[s.sel] = k; const from = up ? 0 : s.n, free = range(s.n).map(i => (s.sel - from + i) % s.n + from).find(i => v[i] === null) ?? v.indexOf(null); return { ...s, v, sel: k === null || free < 0 ? s.sel : free, soft: false }; },
  end: s => s.v.every((x, i) => x !== null && (i < s.n ? s.P[x] === i : s.Q[x] === i - s.n)) ? DONE('전부 맞혔다!') : null, hint(s) { const i = s.v.findIndex((x, j) => x === null || (j < s.n ? s.P[x] !== j : s.Q[x] !== j - s.n)); return this.pad({ ...s, sel: i }, i < s.n ? s.P.indexOf(i) : s.Q.indexOf(i - s.n)); },
};
export const LOGIC = [queens, sun, sudoku, seat, nono, mine];
