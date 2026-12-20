// 코롱 보드게임방, the games of moving things. Boards are either searched (levels.js) or played backwards from a finished one, so all of them can be solved.
import { range, pick, mix, put } from './duel.js';
import { CARS, PARCELS } from './levels.js';
const DONE = text => ({ win: true, text }), STEP = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/* ---------- 차 좀 빼 주세요 ---------- */
const spots = c => range(c[2]).map(i => c[3] ? c[1] * 6 + c[0] + i : (c[1] + i) * 6 + c[0]);
export function slid(cars, k, d) { const c = cars[k], g = new Set(cars.flatMap((x, i) => i === k ? [] : spots(x))), at = c[3] ? 0 : 1; let v = c[at]; for (let n = Math.abs(d), s = Math.sign(d); n; n--) { const t = put(c, at, v + s); if (t[at] < 0 || t[at] + c[2] > 6 || spots(t).some(i => g.has(i))) break; v += s; } return v === c[at] ? null : put(cars, k, put(c, at, v)); }
/** The shortest way out, as a list of boards. Only the moving coordinate of each car changes, so a board is one number: fast enough for a hint on a phone. */
export function wayOut(cars) {
  const start = cars.map(c => c[3] ? c[0] : c[1]), num = p => p.reduce((n, v) => n * 7 + v, 0), from = new Map([[num(start), -1]]), l = [start], g = new Uint8Array(36), at = (k, v) => cars[k][3] ? cars[k][1] * 6 + v : v * 6 + cars[k][0];
  for (let i = 0; i < l.length; i++) {
    const p = l[i]; if (p[0] === 4) { const out = []; for (let j = i; j >= 0; j = from.get(num(l[j]))) out.unshift(cars.map((c, k) => c[3] ? [l[j][k], c[1], c[2], 1] : [c[0], l[j][k], c[2], 0])); return out; }
    g.fill(0); p.forEach((v, k) => { for (let n = 0; n < cars[k][2]; n++) g[at(k, v + n)] = 1; });
    const go = (k, v) => { const q = put(p, k, v), key = num(q); if (!from.has(key)) { from.set(key, i); l.push(q); } };
    p.forEach((v, k) => { for (let x = v - 1; x >= 0 && !g[at(k, x)]; x--) go(k, x); for (let x = v + cars[k][2]; x < 6 && !g[at(k, x)]; x++) go(k, x - cars[k][2] + 1); });
  }
  return null;
}
export const park = {
  id: 'park', name: '차 좀 빼 주세요', say: '휙이 차가 못 나가고 있어', kind: 'move', levels: ['쉬움', '보통', '어려움'], how: ['차는 앞뒤로만 움직여. 끌거나, 누르고 갈 곳을 눌러', '휙이의 주황 차를 오른쪽 출구로 내보내'],
  make: (lv, r) => { const [par, ...l] = pick(r, CARS[lv]).split(' '); return { par: +par, n: 0, cars: l.map(c => c.split('').map(Number)) }; },
  view: s => ({ cols: 6, skin: 'lot', cells: [...range(36).map(i => ({ k: i, area: `${(i / 6 | 0) + 1}/${i % 6 + 1}`, c: i === 17 ? 'exit' : '' })), ...s.cars.map((c, k) => ({ k: 'c' + k, area: `${c[1] + 1}/${c[0] + 1}/${c[1] + 1 + (c[3] ? 1 : c[2])}/${c[0] + 1 + (c[3] ? c[2] : 1)}`, c: `car${k ? ' v' + k % 6 : ' hero'}${c[3] ? ' hz' : ''}${s.sel === k ? ' sel' : ''}`, face: k ? '' : 'hwik-mad' }))], note: `${s.n}번 움직임. 제일 적게는 ${s.par}번` }),
  tap(s, k) { if (typeof k === 'string') return { ...s, sel: +k.slice(1), soft: true }; if (s.sel === undefined) return null; const c = s.cars[s.sel], x = k % 6, y = k / 6 | 0; if (c[3] ? y !== c[1] : x !== c[0]) return null; const p = c[3] ? x : y, a = c[3] ? c[0] : c[1]; return this.slide(s, s.sel, p < a ? p - a : p - a - c[2] + 1); },
  slide: (s, k, d) => { const cars = d ? slid(s.cars, k, d) : null; return cars && { ...s, cars, sel: k, n: s.n + 1, soft: false }; },
  swipe(s, k, dir, n) { if (typeof k !== 'string') return null; const c = s.cars[+k.slice(1)], [dx, dy] = STEP[dir]; return (c[3] ? dx : dy) ? this.slide(s, +k.slice(1), (dx + dy) * n) : null; },
  end: s => s.cars[0][0] === 4 ? DONE(s.n <= s.par ? '제일 적게 움직였다!' : '나갔다!') : null, hint: s => { const p = wayOut(s.cars); return p?.[1] ? { ...s, cars: p[1], n: s.n + 1, soft: false } : null; },
};

/* ---------- 택배 밀기 (창고지기) ---------- */
const walk = (s, to) => { const from = new Map([[s.me, null]]), l = [s.me]; for (const c of l) { if (c === to) return true; for (const d of [1, -1, 7, -7]) if (!s.wall[c + d] && !s.box.includes(c + d) && !from.has(c + d)) { from.set(c + d, c); l.push(c + d); } } return false; };
export const box = {
  id: 'box', name: '택배 밀기', say: '당기기는 없어, 밀기만', kind: 'move', levels: ['상자 둘', '상자 셋', '머리 아픈 셋'], how: ['코롱이가 상자를 전부 동그라미 위로 밀어', '가고 싶은 바닥을 누르면 걸어가고, 옆에 있는 상자를 누르면 밀어', '구석에 박힌 상자는 못 꺼내. 그럴 땐 되돌리기'],
  make: (lv, r) => { const [par, me, map] = pick(r, PARCELS[lv]), at = (...c) => range(49).filter(i => c.includes(map[i])); return { par, me, n: 0, wall: range(49).map(i => +(map[i] === '#')), goal: at('.', '*'), box: at('$', '*') }; },
  view: s => ({ cols: 7, skin: 'store', cells: s.wall.map((w, i) => ({ k: i, c: `${w ? 'wall' : ''}${s.goal.includes(i) ? ' goal' : ''}${s.box.includes(i) ? ' box' : ''}`, face: i === s.me ? 'korong' : '' })), note: `${s.n}번 밀었음. 제일 적게는 ${s.par}번` }),
  push: (s, d) => { const to = s.me + d; if (s.wall[to]) return null; if (!s.box.includes(to)) return { ...s, me: to }; if (s.wall[to + d] || s.box.includes(to + d)) return null; return { ...s, me: to, n: s.n + 1, box: s.box.map(b => b === to ? to + d : b) }; },
  tap(s, i) { if (s.wall[i] || i === s.me) return null; if ([1, -1, 7, -7].includes(i - s.me)) return this.push(s, i - s.me); return !s.box.includes(i) && walk(s, i) ? { ...s, me: i } : null; },
  swipe(s, k, dir, n) { const [dx, dy] = STEP[dir]; let t = s; for (const _ of range(n)) { const u = this.push(t, dx + dy * 7); if (!u) break; t = u; } return t === s ? null : t; },
  end: s => s.box.every(b => s.goal.includes(b)) ? DONE('배송 끝!') : null,
};

/* ---------- 주스 나누기 (물 정렬), 감투 옮기기 (하노이) ---------- */
const JUICE = ['딸기', '메론', '포도', '귤', '우유', '수박', '콜라', '레몬'], top = t => t[t.length - 1], even = t => !t.length || (t.length === 4 && t.every(x => x === t[0]));
export function poured(t, a, b) { const A = t[a], B = t[b]; if (a === b || !A.length || B.length === 4 || (B.length && top(B) !== top(A))) return null; const x = [...A], y = [...B], c = top(A); while (x.length && top(x) === c && y.length < 4) y.push(x.pop()); return t.map((g, i) => i === a ? x : i === b ? y : g); }
export function sorted(t) { const seen = new Set(); let left = 40000; const go = (t, path) => { if (t.every(even)) return path; if (!left--) return null; const k = t.map(g => g.join('')).sort().join('|'); if (seen.has(k)) return null; seen.add(k); for (const a of t.keys()) { if (even(t[a])) continue; for (const b of t.keys()) { if (!t[b].length && t[a].every(x => x === t[a][0])) continue; const n = poured(t, a, b); if (n) { const p = go(n, [...path, [a, b]]); if (p) return p; } } } return null; }; return go(t, []); }
export const juice = {
  id: 'juice', name: '주스 나누기', say: '섞은 사람 누구야', kind: 'move', levels: ['네 가지', '여섯 가지', '여덟 가지'], how: ['컵을 누르고 부을 컵을 눌러', '맨 위가 같은 주스거나 빈 컵일 때만 부을 수 있어', '컵마다 한 가지만 남기면 끝'],
  make: (lv, r) => { const n = 4 + lv * 2; for (;;) { const l = mix(r, range(n * 4).map(i => i >> 2)), t = [...range(n).map(i => l.slice(i * 4, i * 4 + 4)), [], []]; if (!t.some(g => g.length && even(g)) && sorted(t)) return { t, n: 0 }; } },
  view: s => ({ cols: Math.min(5, Math.ceil(s.t.length / 2)), rows: Math.ceil(s.t.length / Math.min(5, Math.ceil(s.t.length / 2))) * 1.9, skin: 'cups', cells: s.t.map((g, i) => ({ k: i, c: `cup${s.sel === i ? ' sel' : ''}${g.length && even(g) ? ' full' : ''}`, layers: g.map(x => ({ t: JUICE[x], c: 'j' + x })) })), note: `${s.n}번 부음` }),
  tap: (s, i) => { if (s.sel === undefined || s.sel === null) return s.t[i].length ? { ...s, sel: i, soft: true } : null; if (s.sel === i) return { ...s, sel: null, soft: true }; const t = poured(s.t, s.sel, i); return t ? { t, n: s.n + 1 } : s.t[i].length ? { ...s, sel: i, soft: true } : null; },
  end: s => s.t.every(even) ? DONE('깔끔하게 나눴다!') : null, // the rest of the way is kept, so one hint after another arrives instead of going round
  hint: s => { const p = s.plan?.length ? s.plan : sorted(s.t); return p?.length ? { t: poured(s.t, ...p[0]), n: s.n + 1, plan: p.slice(1) } : null; },
};
export const hats = {
  id: 'hats', name: '감투 옮기기', say: '큰 감투 위에 작은 감투만', kind: 'move', levels: ['세 개', '네 개', '다섯 개'], how: ['꼬대표 감투를 전부 맨 오른쪽으로 옮겨', '한 번에 맨 위 하나만. 작은 감투 위에 큰 감투는 못 올려'],
  make: lv => ({ t: [range(lv + 3).map(i => lv + 3 - i), [], []], n: 0, all: lv + 3 }), view: s => ({ cols: 3, rows: 2.4, skin: 'pegs', cells: s.t.map((g, i) => ({ k: i, c: `peg${s.sel === i ? ' sel' : ''}${i === 2 ? ' aim' : ''}`, layers: g.map(x => ({ t: x, c: 'hat j' + x, w: 34 + x * 12 })) })), note: `${s.n}번 옮김. 제일 적게는 ${2 ** s.all - 1}번` }),
  tap: (s, i) => { if (s.sel === undefined || s.sel === null) return s.t[i].length ? { ...s, sel: i, soft: true } : null; if (s.sel === i) return { ...s, sel: null, soft: true }; const x = top(s.t[s.sel]); if (s.t[i].length && top(s.t[i]) < x) return { ...s, sel: i, soft: true }; return { ...s, t: s.t.map((g, k) => k === s.sel ? g.slice(0, -1) : k === i ? [...g, x] : g), sel: null, n: s.n + 1, soft: false }; },
  end: s => s.t[2].length === s.all ? DONE(s.n === 2 ** s.all - 1 ? '제일 적게 옮겼다!' : '승진!') : null,
};

/* ---------- 산책 한 바퀴 (한붓그리기) ---------- */
const beside = (n, a, b) => Math.abs(a % n - b % n) + Math.abs((a / n | 0) - (b / n | 0)) === 1;
export const path = {
  id: 'path', name: '산책 한 바퀴', say: '모든 칸을 한 번씩만', kind: 'move', levels: ['동네', '공원', '둘레길'], how: ['1에서 출발해서 숫자 순서대로 지나가', '모든 칸을 딱 한 번씩 밟으면 끝', '쓱 끌어도 되고 한 칸씩 눌러도 돼. 지나온 칸을 누르면 거기로 돌아가'],
  make(lv, r) { const n = 5 + lv; let p = range(n * n).map(i => (i / n | 0) % 2 ? (i / n | 0) * n + n - 1 - i % n : i); for (let t = 0; t < n * n * 12; t++) { if (r() < .5) p.reverse(); const e = p[0], l = p.filter((c, k) => k > 1 && beside(n, c, e)); if (!l.length) continue; const k = p.indexOf(pick(r, l)); p = [...p.slice(0, k).reverse(), ...p.slice(k)]; } const m = 5 + lv * 2, at = [0, ...mix(r, range(n * n - 2)).slice(0, m - 2).map(i => i + 1).sort((a, b) => a - b), n * n - 1]; return { n, sol: p, num: Object.fromEntries(at.map((k, i) => [p[k], i + 1])), m, path: [p[0]] }; },
  view: s => { const on = new Map(s.path.map((c, i) => [c, i])), dir = (a, b) => b === undefined ? '' : b === a + 1 ? ' r' : b === a - 1 ? ' l' : b > a ? ' d' : ' u'; return { cols: s.n, skin: 'walk', cells: range(s.n * s.n).map(i => { const k = on.get(i); return { k: i, t: s.num[i] || '', c: k === undefined ? '' : `on${dir(i, s.path[k - 1])}${dir(i, s.path[k + 1])}`, face: k === s.path.length - 1 ? 'korong' : '' }; }), note: `${s.path.length}/${s.n * s.n}칸` }; },
  step: (s, i) => { const e = s.path.at(-1), next = Math.max(...s.path.map(c => s.num[c] || 0)) + 1; return beside(s.n, e, i) && !s.path.includes(i) && (!s.num[i] || (s.num[i] === next && (next < s.m || s.path.length === s.n * s.n - 1))) ? { ...s, path: [...s.path, i] } : null; },
  tap(s, i) { const k = s.path.indexOf(i); if (k >= 0) return k === s.path.length - 1 ? null : { ...s, path: s.path.slice(0, k + 1) }; const e = s.path.at(-1), { n } = s, d = i % n === e % n ? Math.sign(i - e) * n : (i / n | 0) === (e / n | 0) ? Math.sign(i - e) : 0; if (!d) return null; let t = s; for (let c = e + d; ; c += d) { t = this.step(t, c); if (!t || c === i) return t; } },
  drag(s, i) { return s.path.at(-2) === i ? { ...s, path: s.path.slice(0, -1) } : this.step(s, i); }, end: s => s.path.length === s.n * s.n ? DONE('한 바퀴 다 돌았다!') : null,
  hint: s => { let k = 0; while (k < s.path.length && s.path[k] === s.sol[k]) k++; return { ...s, path: s.sol.slice(0, k + 1) }; },
};

/* ---------- 껑충 콩 (페그) ---------- */
const HOLE = range(49).filter(i => { const x = i % 7, y = i / 7 | 0; return (x > 1 && x < 5) || (y > 1 && y < 5); }), hop = range(4).map(k => [1, -1, 7, -7][k]), inside = (a, b) => HOLE.includes(b) && (Math.abs(a - b) % 7 === 0 || (a / 7 | 0) === (b / 7 | 0));
const jumps = b => HOLE.filter(i => b[i]).flatMap(i => hop.filter(d => inside(i, i + 2 * d) && b[i + d] && !b[i + 2 * d]).map(d => [i, d]));
export const peg = {
  id: 'peg', name: '껑충 콩', say: '뛰어넘으면 사라져', kind: 'move', levels: ['일곱 알', '열한 알', '열여섯 알'], how: ['콩을 누르고 두 칸 건너 빈칸을 누르면, 뛰어넘은 콩이 사라져', '마지막에 한 알만 남기면 끝'],
  make: (lv, r) => { const n = [7, 11, 16][lv]; for (;;) { const b = Array(49).fill(0); b[pick(r, HOLE)] = 1; let c = 1; while (c < n) { const l = HOLE.filter(i => b[i]).flatMap(i => hop.filter(d => inside(i, i + 2 * d) && !b[i + d] && !b[i + 2 * d]).map(d => [i, d])); if (!l.length) break; const [i, d] = pick(r, l); b[i] = 0; b[i + d] = b[i + 2 * d] = 1; c++; } if (c === n) return { b }; } },
  view: s => { const l = s.sel === undefined ? [] : jumps(s.b).filter(([i]) => i === s.sel).map(([i, d]) => i + 2 * d); return { cols: 7, skin: 'holes', cells: range(49).map(i => HOLE.includes(i) ? { k: i, c: `hole${s.b[i] ? ' bean' : ''}${s.sel === i ? ' sel' : ''}${l.includes(i) ? ' can' : ''}` } : { off: 1, c: 'none' }), note: `${s.b.filter(Boolean).length}알 남음` }; },
  tap: (s, i) => { if (s.b[i]) return { ...s, sel: i, soft: true }; const d = (i - s.sel) / 2; if (s.sel === undefined || !jumps(s.b).some(([a, e]) => a === s.sel && e === d)) return null; const b = [...s.b]; b[s.sel] = b[s.sel + d] = 0; b[i] = 1; return { b, sel: i }; },
  end: s => { const n = s.b.filter(Boolean).length; return n === 1 ? DONE('딱 한 알!') : jumps(s.b).length ? null : { win: false, text: `${n}알이 남았어`, soft: true }; },
};

/* ---------- 퇴근 전 불 끄기 ---------- */
const flick = (b, i) => b.map((v, j) => i === j || beside(5, i, j) ? 1 - v : v);
export const lamp = {
  id: 'lamp', name: '퇴근 전 불 끄기', say: '하나 끄면 옆이 켜져', kind: 'move', levels: ['대리', '과장', '부장'], how: ['불을 누르면 그 칸과 위아래 양옆이 같이 바뀌어', '전부 끄면 퇴근'],
  make: (lv, r) => { const todo = mix(r, range(25)).slice(0, [3, 6, 11][lv]), b = todo.reduce(flick, Array(25).fill(0)); return b.some(Boolean) ? { b, todo, n: 0 } : { b: flick(b, 12), todo: [12], n: 0 }; }, view: s => ({ cols: 5, skin: 'night', cells: s.b.map((v, i) => ({ k: i, c: v ? 'lit' : '' })), note: `${s.n}번 누름` }),
  tap: (s, i) => ({ b: flick(s.b, i), n: s.n + 1, todo: s.todo.includes(i) ? s.todo.filter(x => x !== i) : [...s.todo, i] }), end: s => s.b.some(Boolean) ? null : DONE('퇴근!'), hint(s) { return this.tap(s, s.todo[0]); },
};

/* ---------- 친구 합치기 (2048), 사진 맞추기 (15 퍼즐), 짝 찾기 ---------- */
const FACES = ['korong', 'mungchi-happy', 'hwik-happy', 'naengi-smug', 'neo-smug', 'kko-happy', 'manse-sleep', 'mungchi-wow', 'hwik-wow', 'naengi-wow', 'kko-wow'], rand = n => { let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const born = s => { const l = range(16).filter(i => !s.b[i]), q = s.q + 1; return { ...s, q, b: put(s.b, l[Math.floor(rand(q * 7919) * l.length)], rand(q * 104729) < .9 ? 1 : 2) }; };
const squash = (b, dir) => { const o = Array(16).fill(0), [dx, dy] = STEP[dir]; for (const k of range(4)) { const at = range(4).map(i => dx ? k * 4 + (dx < 0 ? i : 3 - i) : (dy < 0 ? i : 3 - i) * 4 + k), l = at.map(i => b[i]).filter(Boolean), m = []; while (l.length) { const x = l.shift(); m.push(l[0] === x ? (l.shift(), x + 1) : x); } m.forEach((x, i) => { o[at[i]] = x; }); } return o; };
export const merge = {
  id: 'merge', name: '친구 합치기', say: '밀어서 같은 친구끼리', kind: 'move', levels: ['256까지', '512까지', '1024까지'], how: ['판을 밀면 전부 그쪽으로 몰려가', '같은 친구가 부딪치면 하나로 합쳐지고 숫자가 두 배', '목표 숫자를 만들면 끝'], make: (lv, r) => born(born({ b: Array(16).fill(0), q: Math.floor(r() * 1e6), aim: 8 + lv })),
  view: s => ({ cols: 4, skin: 'tiles', cells: s.b.map((x, i) => ({ k: i, t: x ? 2 ** x : '', c: x ? 'm' + x : '', face: x ? FACES[(x - 1) % FACES.length] : '' })), note: `목표 ${2 ** s.aim}. 지금 제일 큰 건 ${2 ** Math.max(...s.b)}` }), tap: () => null, swipe: (s, k, dir) => { const b = squash(s.b, dir); return b.join() === s.b.join() ? null : born({ ...s, b }); },
  end: s => Math.max(...s.b) >= s.aim ? DONE(`${2 ** s.aim} 만들었다!`) : Object.keys(STEP).some(d => squash(s.b, d).join() !== s.b.join()) ? null : { win: false, text: '꽉 찼어' },
};
const PHOTO = ['mungchi-happy', 'hwik-smug', 'naengi-smug', 'kko-mad', 'neo-smug', 'manse-sleep', 'hwik-wow', 'kko-wow'];
export const photo = {
  id: 'photo', name: '사진 맞추기', say: '얼굴이 조각났어', kind: 'move', levels: ['아홉 조각', '열여섯 조각'], how: ['빈칸과 같은 줄에 있는 조각을 누르면 밀려', '작은 숫자를 차례대로 놓으면 사진이 맞춰져'],
  make(lv, r) { const n = 3 + lv; let s = { n, b: range(n * n), face: pick(r, PHOTO), k: 0 }, last = -1; for (let t = 0; t < n * n * 14; t++) { const e = s.b.indexOf(n * n - 1), l = range(n * n).filter(i => beside(n, i, e) && i !== last); last = e; s = this.tap(s, pick(r, l)); } return this.end(s) ? this.make(lv, r) : { ...s, k: 0 }; },
  view: s => { const z = s.n * s.n - 1, all = s.b.every((x, i) => x === i); return { cols: s.n, skin: 'photo', cells: s.b.map((x, i) => x === z && !all ? { k: i, c: 'gap' } : { k: i, t: all ? '' : x + 1, c: 'bit', crop: [s.face, s.n, x % s.n, x / s.n | 0] }), note: `${s.k}번 밀었음` }; },
  tap: (s, i) => { const { n } = s, e = s.b.indexOf(n * n - 1), d = i === e ? 0 : i % n === e % n ? Math.sign(i - e) * n : (i / n | 0) === (e / n | 0) ? Math.sign(i - e) : 0; if (!d) return null; const b = [...s.b]; for (let c = e; c !== i; c += d) [b[c], b[c + d]] = [b[c + d], b[c]]; return { ...s, b, k: s.k + 1 }; }, end: s => s.b.every((x, i) => x === i) ? DONE('얼굴 복구!') : null,
};
const CARD = ['mungchi-happy', 'mungchi-cry', 'hwik-happy', 'hwik-mad', 'naengi-smug', 'naengi-sleep', 'kko-happy', 'kko-mad', 'neo-smug', 'neo-cry', 'manse-sleep', 'manse-wow'];
export const pair = {
  id: 'pair', name: '짝 찾기', say: '같은 친구, 같은 표정', kind: 'move', levels: ['여섯 쌍', '여덟 쌍', '열 쌍'], how: ['두 장을 뒤집어서 같은 그림이면 가져와', '같은 친구라도 표정이 다르면 다른 카드야'], make: (lv, r) => { const l = mix(r, CARD).slice(0, 6 + lv * 2); return { c: mix(r, [...l, ...l]), got: [], up: [], n: 0 }; },
  view: s => ({ cols: 4, skin: 'cards', cells: s.c.map((f, i) => { const on = s.got.includes(i) || s.up.includes(i); return { k: i, c: on ? 'face' + (s.got.includes(i) ? ' got' : '') : 'back', face: on ? f : '' }; }), note: `${s.n}번 뒤집음` }),
  tap: (s, i) => { if (s.got.includes(i)) return null; const up = s.up.length === 2 ? [] : s.up; if (up.includes(i)) return null; const now = [...up, i]; if (now.length === 1) return { ...s, up: now }; return s.c[now[0]] === s.c[i] ? { ...s, got: [...s.got, ...now], up: [], n: s.n + 1 } : { ...s, up: now, n: s.n + 1 }; }, end: s => s.got.length === s.c.length ? DONE(`${s.n}번 만에 다 찾았다!`) : null, noUndo: true,
};
export const MOVE = [park, path, juice, box, lamp, peg, merge, photo, hats, pair];
