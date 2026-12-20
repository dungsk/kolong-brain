// 추리 서랍: the alibi table, one liar among friends, and the doorman's secret rule. Every case is checked to have one answer.
import { range, pick, mix, some, NAME, FRIENDS, ITEM, THINGS, iga, eun, eul, josa, series } from './kit.js';

/* ---------- 알리바이 표 ---------- */
export const PLACES = ['부엌', '옥상', '화장실', '거실', '주차장', '창고'];
const perms = l => (l.length < 2 ? [l] : l.flatMap((x, i) => perms([...l.slice(0, i), ...l.slice(i + 1)]).map(p => [x, ...p])));
// clue: [kind, a, b, c]. p = place of each friend, t = thing of each friend
const TEST = { fp: ([, f, x], p) => p[f] === x, nfp: ([, f, x], p) => p[f] !== x, ft: ([, f, x], p, t) => t[f] === x, nft: ([, f, x], p, t) => t[f] !== x, tp: ([, x, y], p, t) => p[t.indexOf(x)] === y, ntp: ([, x, y], p, t) => p[t.indexOf(x)] !== y, or: ([, f, g, x], p) => p[f] === x || p[g] === x };
const worlds = n => { const l = perms(range(n)); return l.flatMap(p => l.map(t => [p, t])); }, WORLD = {};
export const fits = (n, clues) => (WORLD[n] ||= worlds(n)).filter(([p, t]) => clues.every(c => TEST[c[0]](c, p, t)));
const say = (s, [k, a, b, c]) => { const f = NAME[s.who[a]], pl = i => s.places[i], th = i => ITEM[s.things[i]]; return { fp: () => `${eun(f)} ${pl(b)}에 있었다`, nfp: () => `${eun(f)} ${pl(b)}에 간 적이 없다`, ft: () => `${eun(f)} ${eul(th(b))} 들고 있었다`, nft: () => `${eun(f)} ${eul(th(b))} 만진 적이 없다`, tp: () => `${eul(th(a))} 든 친구는 ${pl(b)}에 있었다`, ntp: () => `${pl(b)}에서는 ${eul(th(a))} 본 사람이 없다`, or: () => `${pl(c)}에 있던 건 ${f} 아니면 ${NAME[s.who[b]]}` }[k](); };
const BLOCK = ['fp', 'ft', 'tp'];
export const alibi = {
  id: 'who', name: '알리바이 표', say: '누가 어디서 뭘 들고 있었나', skill: 'reason', levels: ['세 명', '네 명', '네 명, 짠 단서'], how: ['친구마다 장소 하나, 물건 하나씩', '칸을 누르면 가위표, 한 번 더 누르면 동그라미', '동그라미를 치면 그 줄은 알아서 지워져', '부엌에 있던 친구가 케이크 범인이야'],
  tip: '맞는 걸 찾지 말고 아닌 걸 지워. 한 줄에 칸이 하나만 남으면 그게 답이야. 세 번째 표(물건과 장소)까지 이어서 봐야 풀리는 단서가 꼭 있어.',
  make(lv, r) {
    const n = lv ? 4 : 3;
    for (;;) {
      const p = mix(r, range(n)), t = mix(r, range(n)), all = []; for (const i of range(n)) for (const j of range(n)) { all.push([p[i] === j ? 'fp' : 'nfp', i, j], [t[i] === j ? 'ft' : 'nft', i, j], [p[t.indexOf(i)] === j ? 'tp' : 'ntp', i, j]); if (i !== j) all.push(['or', ...mix(r, [i, j]), p[i]]); }
      const straight = c => BLOCK.includes(c[0]), most = [1, 2, 1][lv], clues = []; let left = fits(n, []);
      for (const c of mix(r, all)) { if (left.length < 2) break; if (straight(c) && clues.filter(straight).length >= most) continue; const next = left.filter(([p, t]) => TEST[c[0]](c, p, t)); if (next.length < left.length) { clues.push(c); left = next; } }
      if (left.length > 1) continue; let l = [...clues]; for (const c of clues) { const w = l.filter(x => x !== c); if (fits(n, w).length === 1) l = w; } if (l.length > [5, 8, 9][lv]) continue;
      const s = { lv, n, who: some(r, FRIENDS, n), places: ['부엌', ...some(r, PLACES.slice(1), n - 1)], things: some(r, THINGS, n), p, t, v: { fp: Array(n * n).fill(0), ft: Array(n * n).fill(0), tp: Array(n * n).fill(0) } }; return { ...s, raw: mix(r, l), clues: l.map(c => say(s, c)) };
    }
  },
  view(s) { const { n } = s, dead = (b, i) => range(n).some(j => (j !== i % n && s.v[b][(i / n | 0) * n + j] === 2) || (j !== (i / n | 0) && s.v[b][j * n + i % n] === 2)), full = ['fp', 'ft'].every(b => s.v[b].filter(x => x === 2).length === n); return { ask: '부엌 케이크를 먹은 건 누구?', clues: s.clues, table: { n, who: s.who, places: s.places, things: s.things, cell: (b, i) => ({ k: b + i, v: s.v[b][i] || (dead(b, i) ? 3 : 0) }) }, note: full ? '어딘가 안 맞아. 단서를 하나씩 다시 대 봐' : '', keys: [{ k: 'hint', t: '한 칸 알려 줘' }, { k: 'clean', t: '다 지우기' }], cols: 2 }; },
  press(s, k) {
    if (k === 'clean') return { ...s, v: { fp: s.v.fp.map(() => 0), ft: s.v.ft.map(() => 0), tp: s.v.tp.map(() => 0) } };
    const { n } = s, put = (v, b, i, x) => ({ ...v, [b]: v[b].map((y, j) => (j === i ? x : x === 2 && y === 2 && (j % n === i % n || (j / n | 0) === (i / n | 0)) ? 0 : y)) });
    if (k === 'hint') { const at = right(s).find(([b, i]) => s.v[b][i] !== 2); return at ? { ...s, v: put(s.v, ...at, 2), helped: (s.helped || 0) + 1 } : null; }
    const b = String(k).slice(0, 2), i = +String(k).slice(2); if (!s.v[b] || !(i < n * n)) return null; return { ...s, v: put(s.v, b, i, (s.v[b][i] + 1) % 3) };
  },
  end(s) { return right(s).every(([b, i]) => s.v[b][i] === 2) ? { win: true, score: [1, 1], text: `범인은 ${NAME[s.who[s.p.indexOf(0)]]}!`, more: `${ITEM[s.things[s.t[s.p.indexOf(0)]]]}까지 들고 있었네${s.helped ? `. 알려 준 칸 ${s.helped}개` : ''}`, face: s.who[s.p.indexOf(0)] } : null; },
  solve: s => { const at = right(s).find(([b, i]) => s.v[b][i] !== 2); return at[0] + at[1]; },
};
const right = s => [...range(s.n).map(i => ['fp', i * s.n + s.p[i]]), ...range(s.n).map(i => ['ft', i * s.n + s.t[i]])];

/* ---------- 거짓말쟁이 ---------- */
// a statement: [kind, x, y]. c = who ate it, lie(i) = is i a liar
const TRUE = { ate: ([, x], c) => c === x, not: ([, x], c) => c !== x, lies: ([, x], c, lie) => lie(x), real: ([, x], c, lie) => !lie(x), or: ([, x, y], c) => c === x || c === y };
const subsets = (n, k) => range(1 << n).filter(m => range(n).filter(i => m >> i & 1).length === k);
/** Every [culprit, liars] that fits what they said when exactly k of them lie. */
export const cases = (said, k) => range(said.length).flatMap(c => subsets(said.length, k).filter(m => said.every((s, i) => TRUE[s[0]](s, c, j => m >> j & 1) === !(m >> i & 1))).map(m => [c, m]));
const speak = (ids, [k, x, y], i) => { const a = NAME[ids[x]]; return k === 'ate' ? `${iga(a)} 먹었어` : k === 'not' ? (x === i ? '나는 안 먹었어' : `${eun(a)} 안 먹었어`) : k === 'lies' ? `${a} 말은 거짓말이야` : k === 'real' ? `${a} 말은 진짜야` : `${a} 아니면 ${iga(NAME[ids[y]])} 먹었어`; };
export function lineup(r, n, k) {
  for (;;) {
    const ids = some(r, FRIENDS, n), said = range(n).map(i => { const o = mix(r, range(n).filter(j => j !== i)), kind = pick(r, ['ate', 'not', 'not', 'lies', 'lies', 'real', n > 3 ? 'or' : 'ate']); return [kind, kind === 'not' && r() < .5 ? i : o[0], o[1]]; }); if (new Set(said.map(String)).size < n || said.filter((s, i) => s[0] === 'not' && s[1] === i).length > 1) continue;
    const w = cases(said, k), who = [...new Set(w.map(x => x[0]))]; if (who.length !== 1) continue;
    const c = who[0], liars = range(n).filter(i => w[0][1] >> i & 1).map(i => NAME[ids[i]]), many = josa(`${liars.map((x, i) => (i < liars.length - 1 ? josa(x, '이랑', '랑') : x)).join(' ')}`, '이야', '야');
    return { ids, said, c, why: `${iga(NAME[ids[c]])} 먹었다고 쳐야 거짓말이 딱 ${k}명이 돼${w.length === 1 ? `. 거짓말은 ${many}` : ''}. 다른 친구를 범인으로 놓으면 앞뒤가 안 맞아` };
  }
}
export const liar = series({
  id: 'liar', name: '거짓말쟁이', say: '누군가는 거짓말 중', skill: 'reason', levels: ['세 명', '네 명', '다섯 명, 둘이 거짓말'], how: ['친구들이 한마디씩 해. 거짓말하는 친구 수는 정해져 있어', '말풍선을 누르면 진짜, 거짓말을 적어 둘 수 있어', '세 건 중 두 건 맞히면 통과'],
  tip: '한 명을 범인으로 놓고 끝까지 따라가 봐. 거짓말 수가 안 맞으면 그 친구는 범인이 아니야. 이게 귀류법이야.', need: () => 2,
  deal: (lv, r) => ({ qs: range(3).map(() => { const n = 3 + lv, k = lv > 1 ? 2 : 1, l = lineup(r, n, k); return { ask: `${k === 1 ? '한 명만' : '두 명이'} 거짓말이야. 푸딩은 누가 먹었지?`, say: l.said.map((x, i) => ({ who: l.ids[i], mood: pick(r, ['smug', 'happy', 'wow', 'mad']), t: speak(l.ids, x, i), k: 'mark' + i })), keys: l.ids.map((id, i) => ({ k: i, t: NAME[id] })), right: l.c, why: l.why, cols: n > 3 ? 2 : 3 }; }) }),
});

/* ---------- 문지기 ---------- */
export const RULES = [['점점 커진다', (a, b, c) => a < b && b < c], ['점점 작아진다', (a, b, c) => a > b && b > c], ['다 짝수다', (...l) => l.every(x => x % 2 === 0)], ['다 홀수다', (...l) => l.every(x => x % 2)], ['셋이 다 다르다', (a, b, c) => a !== b && b !== c && a !== c], ['같은 숫자가 있다', (a, b, c) => a === b || b === c || a === c], ['간격이 똑같다', (a, b, c) => b - a === c - b], ['합이 10보다 크다', (a, b, c) => a + b + c > 10], ['합이 15보다 작다', (a, b, c) => a + b + c < 15], ['합이 짝수다', (a, b, c) => (a + b + c) % 2 === 0], ['합이 홀수다', (a, b, c) => (a + b + c) % 2 === 1], ['첫 수가 짝수다', a => a % 2 === 0], ['첫 수가 홀수다', a => a % 2 === 1], ['마지막이 첫 수보다 크다', (a, b, c) => c > a], ['가운데가 제일 크다', (a, b, c) => b > a && b > c], ['다 7보다 작다', (...l) => l.every(x => x < 7)], ['다 3보다 크다', (...l) => l.every(x => x > 3)], ['앞의 둘을 더하면 마지막 수다', (a, b, c) => a + b === c], ['3이 들어 있다', (...l) => l.includes(3)], ['마지막 수가 5보다 크다', (a, b, c) => c > 5]];
const TRIPLES = range(729).map(i => [1 + (i / 81 | 0), 1 + (i / 9 | 0) % 9, 1 + i % 9]), pass = (id, t) => RULES[id][1](...t);
const left = s => s.cands.filter(id => s.tests.every(q => pass(id, q.t) === q.ok));
/** The question that splits the rules still alive most evenly. */
const best = ids => { let b = null, low = 99; for (const t of TRIPLES) { const n = ids.filter(id => pass(id, t)).length, d = Math.abs(ids.length / 2 - n); if (d < low) { low = d; b = t; } } return b; };
export const door = {
  id: 'door', name: '문지기의 규칙', say: '왜 쟤만 들여보내지', skill: 'reason', levels: ['후보 넷', '후보 여섯', '후보 여덟'], how: ['만세가 숫자 세 개를 보고 문을 열어 줘. 규칙은 안 알려 줘', '숫자를 바꿔 가며 물어보고, 아래 목록에서 규칙을 골라', '물어볼 수 있는 횟수가 정해져 있어'],
  tip: '될 것 같은 것만 물어보면 계속 "통과"만 나와서 아무것도 안 줄어. 틀릴 것 같은 걸 물어봐야 후보가 지워져. 사람들이 제일 많이 하는 실수야.',
  make(lv, r) {
    for (;;) {
      const t = pick(r, TRIPLES), ok = mix(r, range(RULES.length).filter(id => pass(id, t))), n = [4, 6, 8][lv]; if (ok.length < n) continue; const cands = ok.slice(0, n), truth = pick(r, cands), limit = [3, 4, 4][lv];
      const worst = (ids, k) => { if (ids.length < 2) return true; if (!k) return false; const q = best(ids), yes = ids.filter(id => pass(id, q)), no = ids.filter(id => !pass(id, q)); return no.length > 0 && yes.length > 0 && worst(yes, k - 1) && worst(no, k - 1); }; if (!worst(cands, limit)) continue;
      return { lv, cands, truth, limit, cur: t, tests: [{ t, ok: true }], sel: null };
    }
  },
  view(s) { const n = s.limit - (s.tests.length - 1), alive = left(s); return { ask: n ? `${n}번 더 물어볼 수 있어` : '이제 규칙을 말해 줘', dial: n ? s.cur : null, tests: s.tests, keys: [...(n ? [{ k: 'ask', t: '이 숫자로 물어보기', c: 'main' }] : [])], rules: s.cands.map(id => ({ k: 'r' + id, t: RULES[id][0], on: s.sel === id, dead: !s.lv && !alive.includes(id) })), tell: s.sel !== null ? { k: 'tell', t: '이 규칙이야!' } : null }; },
  press(s, k) {
    const m = /^([udr])(\d+)$/.exec(k); if (m && m[1] !== 'r') { const i = +m[2], cur = [...s.cur]; cur[i] = (cur[i] - 1 + (m[1] === 'u' ? 1 : 8)) % 9 + 1; return { ...s, cur, soft: true }; }
    if (m) return s.cands.includes(+m[2]) ? { ...s, sel: +m[2], soft: true } : null; if (k === 'ask') return s.tests.length > s.limit || s.tests.some(q => q.t.join() === s.cur.join()) ? null : { ...s, tests: [...s.tests, { t: s.cur, ok: pass(s.truth, s.cur) }], soft: false }; return k === 'tell' && s.sel !== null ? { ...s, over: true } : null;
  },
  end(s) { if (!s.over) return null; const win = s.sel === s.truth, l = left(s).length, used = s.tests.length - 1, all = s.tests.slice(1).every(q => q.ok); return { win, score: [win ? 1 : 0, 1], text: win ? (l > 1 ? '맞았는데, 반은 운이야' : '규칙을 잡았다!') : `규칙은 "${RULES[s.truth][0]}"`, more: l > 1 ? `그때 남은 후보가 ${l}개였어${used > 1 && all ? '. 통과할 것만 물어봐서 그래' : ''}` : win ? `${used}번 물어보고 후보를 하나로 줄였어` : '네가 들은 대답이랑 안 맞는 규칙을 골랐어' }; },
  solve(s) { const l = left(s); if (l.length < 2 || s.tests.length > s.limit) return s.sel === l[0] ? 'tell' : 'r' + l[0]; const q = best(l), i = range(3).find(i => q[i] !== s.cur[i]); return i === undefined ? 'ask' : 'u' + i; },
};
export const REASON = [alibi, liar, door];
/* one sign out of three is true: where is it? used by the case of the day */
export function signs(r, spots) { for (;;) { const l = range(3).map(i => { const j = pick(r, range(3)), on = r() < .5; return [i, j, on]; }); const ok = range(3).filter(at => l.filter(([, j, on]) => (at === j) === on).length === 1); if (ok.length !== 1 || new Set(l.map(([, j, on]) => j + '' + on)).size < 3) continue; const true1 = l.find(([, j, on]) => (ok[0] === j) === on)[0]; return { at: ok[0], text: l.map(([i, j, on]) => (i === j ? (on ? '여기 있음' : '여기 없음') : `${spots[j]}에 ${on ? '있음' : '없음'}`)), why: `${spots[ok[0]]}에 있어야 진짜 쪽지가 딱 한 장(${spots[true1]})이 돼` }; } }
