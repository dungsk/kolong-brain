// Test-only brute-force models, one per question id.
// A model gets the question and returns 5 booleans, one per q.choices entry in data order.
// Verdicts are keyed by the choice TEXT (or a value parsed from it), never by position, so a reordered
// or reworded choice changes the result or throws. Tests then require exactly one true, at q.answer.
// "Must be true" questions: enumerate every world that meets the conditions; a claim is true iff it holds in all.

function perms(a) {
  if (a.length <= 1) return [a.slice()];
  const out = [];
  a.forEach((x, i) => { for (const p of perms(a.filter((_, j) => j !== i))) out.push([x, ...p]); });
  return out;
}
function bits(n) {
  const out = [];
  for (let m = 0; m < 1 << n; m++) out.push(Array.from({ length: n }, (_, i) => !!(m >> i & 1)));
  return out;
}
const unique = (vals) => { if (new Set(vals).size !== 1) throw new Error('value not unique: ' + vals); return vals[0]; };
// Strict: "7개", "29점", "10,350원", "462". Anything else throws so a reworded choice is noticed.
const num = (s) => {
  const m = String(s).match(/^([\d,]+)(개|점|원)?$/);
  if (!m) throw new Error('cannot read a number from choice "' + s + '"');
  return Number(m[1].replace(/,/g, ''));
};

// Look up each choice text in a { text: boolean } table. Unknown text throws, so edits must update the model.
function judge(q, table) {
  return q.choices.map((c) => {
    if (!(c in table)) throw new Error(q.id + ': model has no verdict for choice "' + c + '"');
    return table[c];
  });
}
// { text: predicate(world) } -> { text: holds in every world }; booleans pass through (global claims).
function mustTable(worlds, preds) {
  if (!worlds.length) throw new Error('no world satisfies the conditions');
  const t = {};
  for (const [k, p] of Object.entries(preds)) t[k] = typeof p === 'function' ? worlds.every(p) : p;
  return t;
}
const must = (q, worlds, preds) => judge(q, mustTable(worlds, preds));
const byValue = (q, v) => q.choices.map((c) => num(c) === v);
const byText = (q, s) => q.choices.map((c) => c === s);

export const MODELS = {
  c1: (q) => {
    const W = bits(5).filter(([K, D, B, C, U]) => (!K || B) && (D !== C) && (!B || !U) && U);
    return must(q, W, {
      '보리는 산책을 나갔다.': ([, , B]) => B,
      '단비는 산책을 나갔다.': ([, D]) => D,
      '코롱이는 산책을 나가지 않았다.': ([K]) => !K,
      '산책을 나간 친구는 세 명이다.': (w) => w.filter(Boolean).length === 3,
      '콩이는 산책을 나가지 않았다.': ([, , , C]) => !C,
    });
  },
  c2: (q) => {
    const W = bits(5).filter(([A, B, C, D, E]) =>
      [A, B, C, D, E].filter(Boolean).length === 2 && (!A || B) && (C || D) && !(B && D) && !E);
    return must(q, W, {
      'A에 뼈다귀가 있다.': ([A]) => A,
      'B에 뼈다귀가 있다.': ([, B]) => B,
      'D에 뼈다귀가 없다.': ([, , , D]) => !D,
      'C에 뼈다귀가 있다.': ([, , C]) => C,
      'B와 C에 뼈다귀가 있다.': ([, B, C]) => B && C,
    });
  },
  c3: (q) => {
    // places of [K, D(anbi), B, C(ongi), U(dubu)]
    const W = perms([1, 2, 3, 4, 5]).filter(([K, D, B, C, U]) => B < K && D === 3 && C === U + 1 && K !== 5);
    return must(q, W, {
      '코롱이는 1등이다.': ([K]) => K === 1,
      '두부는 2등이다.': ([, , , , U]) => U === 2,
      '보리는 단비보다 늦게 들어왔다.': ([, D, B]) => B > D,
      '두부는 코롱이보다 먼저 들어왔다.': ([K, , , , U]) => U < K,
      '콩이는 꼴찌다.': ([, , , C]) => C === 5,
    });
  },
  c4: (q) => {
    // i = K, D, B, C. snacks 0 bone 1 potato 2 cheese 3 apple; mats 0 red 1 blue 2 yellow 3 green
    const W = [];
    for (const s of perms([0, 1, 2, 3])) for (const m of perms([0, 1, 2, 3])) {
      const ok = [0, 1, 2, 3].every((i) => (s[i] !== 0 || m[i] === 0) && (m[i] !== 3 || s[i] === 3))
        && s[0] !== 2 && s[0] !== 3 && m[1] === 1 && s[2] === 1 && m[3] !== 2;
      if (ok) W.push({ s, m });
    }
    return must(q, W, {
      '단비는 치즈를 골랐다.': (w) => w.s[1] === 2,
      '보리는 초록 방석에 앉았다.': (w) => w.m[2] === 3,
      '콩이는 치즈를 골랐다.': (w) => w.s[3] === 2,
      '코롱이는 파란 방석에 앉았다.': (w) => w.m[0] === 1,
      '단비는 사과를 골랐다.': (w) => w.s[1] === 3,
    });
  },
  c5: (q) => {
    const W = bits(6).filter(([A, B, C, D, E, F]) =>
      [A, B, C, D, E, F].filter(Boolean).length === 3 && (!A || !B) && (C || D) && (B !== E) && D === F);
    return must(q, W, {
      'D는 결승에 오른다.': ([, , , D]) => D,
      'E는 결승에 오른다.': ([, , , , E]) => E,
      'F가 떨어지면 B는 오른다.': ([, B, , , , F]) => F || B,
      '가능한 진출자 조합은 두 가지다.': W.length === 2,
      'A와 C는 함께 오르거나 함께 떨어진다.': ([A, , C]) => A === C,
    });
  },
  c6: (q) => {
    const ys = [];
    for (let r = 0; r <= 12; r++) for (let b = 0; b <= 12; b++) {
      const y = 12 - r - b;
      if (y >= 0 && r > b && y > r && b >= 2 && y - r >= 3) ys.push(y);
    }
    return byValue(q, unique(ys));
  },
  c7: (q) => {
    // A friend is a type: bit0 ball, bit1 water, bit2 nap, bit3 snack. A world is a non-empty set of types present.
    const has = (t, k) => !!(t >> k & 1);
    const W = [];
    for (let set = 1; set < 1 << 16; set++) {
      const ts = []; for (let t = 0; t < 16; t++) if (set >> t & 1) ts.push(t);
      if (ts.every((t) => !has(t, 0) || has(t, 1)) && ts.some((t) => has(t, 2) && !has(t, 1)) && ts.every((t) => !has(t, 3) || has(t, 0))) W.push(ts);
    }
    return must(q, W, {
      '간식을 먹은 친구는 모두 낮잠을 잤다.': (ts) => ts.every((t) => !has(t, 3) || has(t, 2)),
      '낮잠을 잔 친구 중에는 간식을 먹지 않은 친구가 있다.': (ts) => ts.some((t) => has(t, 2) && !has(t, 3)),
      '물을 마신 친구는 모두 공놀이를 했다.': (ts) => ts.every((t) => !has(t, 1) || has(t, 0)),
      '낮잠을 잔 친구 중에는 간식을 먹은 친구가 있다.': (ts) => ts.some((t) => has(t, 2) && has(t, 3)),
      '물을 마시지 않은 친구는 모두 낮잠을 잤다.': (ts) => ts.every((t) => has(t, 1) || has(t, 2)),
    });
  },
  c8: (q) => {
    const ok = (s) => {
      const [a, b, c] = [...s].map(Number);
      return [a, b, c].every((d) => d >= 1 && d <= 6) && new Set([a, b, c]).size === 3
        && a + b + c === 12 && a === 2 * c && b > a && b > c;
    };
    const sols = [];
    for (let n = 111; n <= 666; n++) if (ok(String(n))) sols.push(n);
    return byValue(q, unique(sols));
  },

  r1: (q) => {
    const days = [[2, 3, 0], [1, 1, 2], [3, 0, 1], [3, 1, 2]]; // walks, ball games, barks
    const total = days.reduce((s, [w, p, bark]) => s + Math.min(10, 3 * w + 2 * p) - bark, 0);
    return byValue(q, total);
  },
  r2: (q) => {
    const bath = 8000 + 500 * Math.ceil((134 - 100) / 10); // weight in tenths of kg
    const nails = 3000 / 2;
    return byValue(q, (bath + nails) * 9 / 10);
  },
  r3: (q) => {
    const places = ['숲', '강가', '언덕'];
    const ballots = [['숲', '강가', '언덕'], ['숲', '언덕', '강가'], ['숲', '강가', '언덕'], ['언덕', '강가', '숲'], ['강가', '언덕', '숲']];
    const score = {}, last = {};
    for (const p of places) { score[p] = 0; last[p] = 0; }
    for (const b of ballots) { b.forEach((p, i) => { score[p] += 3 - i; }); last[b[2]] += 1; }
    const left = places.filter((p) => last[p] < 2);
    let res = '갈 곳이 없다.';
    if (left.length) {
      const best = Math.max(...left.map((p) => score[p]));
      res = unique(left.filter((p) => score[p] === best)) + ', ' + best + '점';
    }
    return byText(q, res);
  },
  r4: (q) => {
    const items = [4, 3, 3, 2, 1];
    const price = (w) => (w <= 2 ? 3000 : w <= 5 ? 4500 : w <= 10 ? 7000 : Infinity);
    let best = Infinity;
    for (let code = 0; code < 5 ** 5; code++) {
      const box = [0, 0, 0, 0, 0];
      let c = code; for (const w of items) { box[c % 5] += w; c = Math.floor(c / 5); }
      const used = box.filter((w) => w > 0);
      best = Math.min(best, used.reduce((s, w) => s + price(w), 0) - (used.length >= 3 ? 1000 : 0));
    }
    return byValue(q, best);
  },
  r5: (q) => {
    const yards = { 작은: 'small', 가운데: 'middle', 큰: 'big' };
    const allowed = ({ kg, months, guardian }) => {
      if (months < 12 || kg < 5) return ['small'];
      if (kg < 15) return ['middle'];
      return guardian ? ['big', 'middle'] : ['big'];
    };
    // parse "이름(14kg, 30개월[, 보호자와 함께|혼자])가 X 마당에 들어갔다."
    return q.choices.map((c) => {
      const m = c.match(/^[가-힣]+\((\d+)kg, (\d+)개월(?:, (보호자와 함께|혼자))?\)가 (작은|가운데|큰) 마당에 들어갔다\.$/);
      if (!m) throw new Error(q.id + ': cannot parse choice "' + c + '"');
      return allowed({ kg: +m[1], months: +m[2], guardian: m[3] === '보호자와 함께' }).includes(yards[m[4]]);
    });
  },
  r6: (q) => {
    const seq = 'OOOXOOOO-OO'.split('');
    let total = 0, run = 0;
    for (const r of seq) {
      if (r === 'O') { run += 1; total += 3; if (run % 3 === 0) total += 2; }
      else { run = 0; if (r === 'X') total -= 1; }
    }
    return byValue(q, total);
  },
  r7: (q) => {
    const ring = ['코롱이', '단비', '보리', '콩이', '두부', '쫑이', '밤이'];
    const out = []; let i = 0;
    while (ring.length > 1) { i = (i + 2) % ring.length; out.push(ring.splice(i, 1)[0]); }
    return byText(q, out[3] + ', ' + ring[0]);
  },

  s1: (q) => {
    // weekday 0..4 of [K, D, B, C, U]
    const W = perms([0, 1, 2, 3, 4]).filter(([K, D, B, C, U]) => D === 2 && K === B + 1 && C !== 0 && U !== 4);
    return must(q, W, {
      '코롱이는 화요일이다.': ([K]) => K === 1,
      '두부는 목요일이다.': ([, , , , U]) => U === 3,
      '보리는 월요일이다.': ([, , B]) => B === 0,
      '콩이는 금요일이다.': ([, , , C]) => C === 4,
      '콩이는 두부보다 늦은 요일이다.': ([, , , C, U]) => C > U,
    });
  },
  s2: (q) => {
    const W = [];
    for (const k of [9, 10, 11, 12]) for (const [d, b, c] of perms([9, 10, 11, 12, 13].filter((h) => h !== k && h !== k + 1))) {
      if (k < 12 && d < b && (c === 12 || c === 13) && d !== 9) W.push({ k, d, b, c });
    }
    return must(q, W, {
      '단비는 11시에 한다.': (w) => w.d === 11,
      '코롱이는 10시에 시작한다.': (w) => w.k === 10,
      '보리는 13시에 한다.': (w) => w.b === 13,
      '콩이는 12시에 한다.': (w) => w.c === 12,
      '9시 칸은 보리가 쓴다.': (w) => w.b === 9,
    });
  },
  s3: (q) => {
    const W = perms([1, 2, 3, 4, 5]).filter(([K, D, B, C, U]) => (K === 1 || K === 5) && Math.abs(D - K) !== 1 && C === U - 1 && B !== 2);
    return must(q, W, {
      '보리는 4번에 앉는다.': ([, , B]) => B === 4,
      '두부는 맨 끝 의자에 앉지 않는다.': ([, , , , U]) => U !== 1 && U !== 5,
      '코롱이는 5번에 앉는다.': ([K]) => K === 5,
      '콩이는 2번에 앉는다.': ([, , , C]) => C === 2,
      '단비는 보리 옆에 앉는다.': ([, D, B]) => Math.abs(D - B) === 1,
    });
  },
  s4: (q) => {
    const W = [];
    for (let code = 0; code < 3 ** 6; code++) {
      const w = []; let c = code; for (let i = 0; i < 6; i++) { w.push('ABC'[c % 3]); c = Math.floor(c / 3); }
      if (w.every((x, i) => i === 0 || x !== w[i - 1]) && w.filter((x) => x === 'A').length === 3 && w[0] === w[5] && w[2] === 'C') W.push(w);
    }
    const cnt = (w, x) => w.filter((y) => y === x).length;
    return must(q, W, {
      '화요일은 C다.': (w) => w[1] === 'C',
      '금요일은 B다.': (w) => w[4] === 'B',
      'B는 두 번 간다.': (w) => cnt(w, 'B') === 2,
      '화요일은 B다.': (w) => w[1] === 'B',
      'C는 한 번 간다.': (w) => cnt(w, 'C') === 1,
    });
  },
  s5: (q) => {
    const closeFrom = 15 * 60, closeTo = 16 * 60; // closed on [15:00, 16:00); ending exactly 15:00 is fine
    const homeAt = (t) => {
      let s = t + 25;
      if (s < closeTo && s + 40 > closeFrom) s = closeTo; // wait until it opens
      return s + 40 + 15 + 20 + 30;
    };
    let latest = -1;
    for (let t = 12 * 60; t <= 17 * 60; t++) if (homeAt(t) <= 17 * 60) latest = t;
    return q.choices.map((c) => {
      const m = c.match(/^(\d+)시 (\d+)분$/);
      if (!m) throw new Error(q.id + ': cannot read a time from choice "' + c + '"');
      return +m[1] * 60 + +m[2] === latest;
    });
  },
  s6: (q) => {
    const acts = ['목욕', '밥', '산책', '낮잠', '공놀이'];
    const sols = perms(acts).filter((p) => {
      const at = (x) => p.indexOf(x);
      return at('산책') < at('밥') && at('목욕') === at('공놀이') + 1 && at('낮잠') === at('밥') + 1 && at('산책') !== 0;
    });
    return byText(q, unique(sols.map((p) => p[2])));
  },
  s7: (q) => {
    // true = sun team, for [K, D, B, C, U, J]
    const W = bits(6).filter(([K, D, B, C, U, J]) =>
      [K, D, B, C, U, J].filter(Boolean).length === 3 && K !== D && U === J && (!B || C) && C === K);
    return must(q, W, {
      '코롱이는 해 팀이다.': ([K]) => K,
      '두부는 달 팀이다.': ([, , , , U]) => !U,
      '보리와 두부는 같은 팀이다.': ([, , B, , U]) => B === U,
      '보리와 단비는 다른 팀이다.': ([, D, B]) => B !== D,
      '나누는 방법은 네 가지다.': W.length === 4,
    });
  },
  s8: (q) => {
    const W = perms([1, 2, 3, 4, 5]).filter(([K, D, B, C, U]) => K > D && C > K && Math.abs(B - C) !== 1 && U !== 1 && U !== 5 && D !== 1);
    return must(q, W, {
      '코롱이는 4층에 산다.': ([K]) => K === 4,
      '두부는 3층에 산다.': ([, , , , U]) => U === 3,
      '보리는 1층에 산다.': ([, , B]) => B === 1,
      '단비는 2층에 산다.': ([, D]) => D === 2,
      '코롱이와 두부는 바로 위아래 층이다.': ([K, , , , U]) => Math.abs(K - U) === 1,
    });
  },

  t1: (q) => {
    const names = ['코롱이', '단비', '보리'];
    const sols = [];
    for (const x of names) {
      const say = [x !== '코롱이', x === '보리'];
      say.push(!say[1]);
      if (say.filter(Boolean).length === 1) sols.push(x + '가 먹었고, ' + names[say.indexOf(true)] + '가 참말을 했다.');
    }
    return byText(q, unique(sols));
  },
  t2: (q) => {
    // everyone is one of the two tribes (stated in the passage); true = truth-teller, for [K, D, B]
    const W = bits(3).filter(([K, D, B]) => {
      const n = [K, D, B].filter(Boolean).length;
      return K === (n === 1) && D === !K && B === (D === B);
    });
    return byText(q, unique(W.map(tribeSentence(['코롱이', '단비', '보리']))));
  },
  t3: (q) => {
    const names = ['코롱이', '단비', '보리', '콩이', '두부'];
    const sols = names.filter((x) => {
      const borisSay = x !== '보리';
      const say = [x === '보리', x !== '콩이', borisSay, x === '단비', borisSay];
      return say.filter((s) => !s).length === 1;
    });
    return byText(q, unique(sols));
  },
  t4: (q) => {
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    const raccoonLies = (d) => [1, 3, 5].includes(d);
    const foxLies = (d) => [2, 4, 6].includes(d);
    const sols = [];
    for (let d = 0; d < 7; d++) {
      const y = (d + 6) % 7, t = (d + 1) % 7;
      const raccoonSays = !foxLies(y); // yesterday the fox told the truth
      const foxSays = raccoonLies(t); // tomorrow the raccoon lies
      if (raccoonSays === !raccoonLies(d) && foxSays === !foxLies(d)) sols.push(days[d]);
    }
    return byText(q, unique(sols) + '요일');
  },
  t5: (q) => {
    const W = perms(['bone', 'ball', 'empty']).filter((p) => {
      const say = [p[0] !== 'ball', p[1] !== 'empty', p[0] === 'bone'];
      return say.filter(Boolean).length === 1;
    });
    return must(q, W, {
      '뼈다귀는 1번에 있다.': (p) => p[0] === 'bone',
      '3번 상자에 공이 있다.': (p) => p[2] === 'ball',
      '2번 상자는 비어 있다.': (p) => p[1] === 'empty',
      '뼈다귀는 3번에 있다.': (p) => p[2] === 'bone',
      '1번 상자에 공이 있다.': (p) => p[0] === 'ball',
    });
  },
  t6: (q) => {
    // everyone is one of the two tribes; true = truth-teller, for [K, D, B, C]
    const names = ['코롱이', '단비', '보리', '콩이'];
    const W = bits(4).filter(([K, D, B, C]) => K === (!D || !B) && D === (!K || C) && B === !C && C === (B !== C));
    const liars = unique(W.map((w) => names.filter((_, i) => !w[i]).join(', ')));
    return byText(q, liars || '거짓족은 없다.');
  },
  t7: (q) => {
    // only these three ran (stated in the passage)
    const names = ['코롱이', '단비', '보리'];
    const sols = perms([1, 2, 3]).filter(([K, D, B]) =>
      [[K === 1, D === 3], [D === 2, B === 1], [B === 1, K === 3]].every(([a, b]) => a !== b))
      .map((r) => [1, 2, 3].map((place) => names[r.indexOf(place)]).join(', '));
    return byText(q, unique(sols));
  },
};

// Builds the Korean sentence for a tribe assignment, e.g. "코롱이만 거짓족이다." or "셋 다 참말족이다."
function tribeSentence(names) {
  return (w) => {
    const liars = names.filter((_, i) => !w[i]);
    const honest = names.filter((_, i) => w[i]);
    if (!liars.length) return '셋 다 참말족이다.';
    if (!honest.length) return '셋 다 거짓족이다.';
    if (liars.length === 1) return liars[0] + '만 거짓족이다.';
    if (honest.length === 1) return honest[0] + '만 참말족이다.';
    return liars.join('와 ') + '가 거짓족이다.';
  };
}
