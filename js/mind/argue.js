// 논증 서랍: catch the bent line, win a quarrel, weigh facts, see what really follows, and find the line nobody said.
import { range, pick, mix, some, NAME, josa, iga, eun, eul, series, choices, keysOf } from './kit.js';
import { KIND, BENT, FIGHT, PULL, GAP } from './words.js';

/* ---------- 억지 잡기 ---------- */
const MIXED = { 2: [4, 2] }; // the hard level mixes in lines that are perfectly fine
export const bent = series({
  id: 'bent', name: '억지 잡기', say: '세 마디 중에 어디가 이상해?', skill: 'argue', levels: ['어디가 억지', '왜 억지', '멀쩡한 말도 섞임'], how: ['친구가 세 마디를 해. 억지인 한 마디를 눌러', '둘째 단계부터는 왜 억지인지도 골라', '셋째 단계에는 멀쩡한 말도 섞여 있어. 생사람 잡지 마'],
  tip: '이상한 말을 들으면 "그래서 그게 이 얘기랑 무슨 상관이지?"부터 물어봐. 억지는 거의 다 여기서 걸려.', need: n => Math.ceil(n * .7),
  deal(lv, r) {
    const odd = BENT.filter(b => b[3] >= 0), kinds = some(r, Object.keys(KIND), lv ? 4 : 6), l = kinds.map(k => pick(r, odd.filter(b => b[4] === k))), set = lv === 2 ? mix(r, [...l, ...some(r, BENT.filter(b => b[3] < 0), 2)]) : l;
    return { qs: set.flatMap(([who, mood, lines, at, kind, back]) => {
      const order = lines.map((t, i) => ({ k: i, t })), fine = at < 0, why = fine ? '억지가 없어. 이유가 주장을 제대로 받쳐 주고 있어' : `${KIND[kind].t}. 어려운 말로는 ${KIND[kind].real}. 이렇게 받아쳐: "${back}"`;
      const first = { ask: '어디가 억지야?', who, mood, lines: true, keys: [...order, ...(lv === 2 ? [{ k: -1, t: '억지 없음', c: 'plain' }] : [])], right: at, why }; if (!lv || fine) return [first];
      const names = choices(r, KIND[kind].t, some(r, Object.keys(KIND).filter(k => k !== kind), 2).map(k => KIND[k].t)); return [{ ...first, why: lv === 2 ? why : `"${lines[at]}" 여기가 억지야` }, ...(lv === 2 ? [] : [{ ask: '왜 억지야?', say: [{ who, mood, t: lines[at] }], ...names, why }])];
    }) };
  },
});

/* ---------- 말싸움 ---------- */
export const POWER = [0, 15, 30], HURT = 34;
export const fight = {
  id: 'fight', name: '말싸움 한 판', say: '고집 센 친구 꺾기', skill: 'argue', levels: FIGHT.map(f => `${NAME[f[0]]}: ${f[1]}`), how: ['친구가 우기면 셋 중 제일 센 대답을 골라', '제대로 찌르면 친구 고집이 확 깎이고, 억지로 받으면 내 체면이 깎여', '네 번 안에 고집을 다 깎으면 이겨'],
  tip: '상대를 깎지 말고 말을 깎아. 맞는 부분은 맞다고 하고, 그 말이 기대고 있는 다리 하나만 빼면 돼.',
  make(lv, r) { const [who, , open, rounds] = FIGHT[lv]; return { lv, who, open, qs: rounds.map(([t, mood, ...a]) => ({ t, mood, a: mix(r, a) })), at: 0, foe: 100, me: 100, good: 0, took: undefined }; },
  view(s) {
    const q = s.qs[s.at], done = s.took !== undefined, a = done && q.a[s.took]; return { ask: FIGHT[s.lv][1], duel: { who: s.who, foe: s.foe, me: s.me, hit: done ? a[1] : null }, say: [{ who: s.who, mood: done ? ['smug', 'mad', 'cry'][a[1]] : q.mood, t: q.t, big: true }], small: s.at || done ? '' : `"${s.open}"`, done, keys: q.a.map(([t, p], i) => ({ k: i, t, off: done, c: done ? (p === 2 ? 'right' : i === s.took ? 'wrong' : 'off') : '' })),
      after: done ? { ok: a[1] === 2, mid: a[1] === 1, word: ['내 체면만 깎였어', '살짝 흔들렸어', '제대로 찔렀다!'][a[1]], why: a[2] } : null };
  },
  press(s, k) { if (s.took !== undefined) return k === 'next' ? { ...s, at: s.at + 1, took: undefined, over: s.foe <= 0 || s.me <= 0 || s.at + 1 >= s.qs.length } : null; const a = s.qs[s.at].a[k]; return a ? { ...s, took: k, foe: Math.max(0, s.foe - POWER[a[1]]), me: Math.max(0, s.me - (a[1] ? 0 : HURT)), good: s.good + (a[1] === 2) } : null; },
  end(s) { if (!s.over) return null; const win = s.foe <= 0, f = NAME[s.who]; return { win, score: [s.good, s.qs.length], text: win ? `${iga(f)} 졌다고 했어!` : s.me <= 0 ? '체면이 바닥났어' : `${eun(f)} 아직 우기는 중`, more: win ? (s.good === 4 ? '네 번 다 제대로 찔렀어' : '고집이 바닥났어') : `고집이 ${s.foe} 남았어`, face: s.who }; },
  solve: s => (s.took !== undefined ? 'next' : s.qs[s.at].a.findIndex(a => a[1] === 2)),
};

/* ---------- 말 줄다리기 ---------- */
const SIDE = [{ k: 1, t: '힘이 돼' }, { k: 0, t: '상관없어' }, { k: -1, t: '깎아 먹어' }];
export const pull = series({
  id: 'pull', name: '말 줄다리기', say: '이 사실은 누구 편?', skill: 'argue', levels: ['천천히', '한 줄에 12초', '한 줄에 8초'], how: ['주장이 하나 있고 사실이 하나씩 나와', '주장에 힘이 되는지, 깎아 먹는지, 상관없는지 골라', '여섯 개 중 다섯 개 맞히면 줄을 당겨'],
  tip: '"이 사실이 진짜라면 주장을 더 믿게 되나?" 하고 물어봐. 똑같으면 상관없는 거야. 그럴듯한 숫자에 속지 마.', need: () => 5,
  deal(lv, r) { const [claim, ...facts] = pick(r, PULL); return { qs: mix(r, facts).map(([t, side, why]) => ({ ask: claim, claim: true, fact: t, keys: SIDE, cols: 3, right: side, why, wait: [0, 12000, 8000][lv] })) }; },
  extra: s => ({ rope: s.got.reduce((a, b) => a + (b ? 1 : -1), 0) }),
});

/* ---------- 그래서 맞아? ---------- */
// groups are regions of a drawing: region m holds the things in group i when bit i of m is set; a world is the set of regions with something in them
const GROUPS = ['고양이', '부장님', '붕어빵', '좀비', '천재', '유튜버', '가수', '귀신', '로봇', '대학생', '슈퍼스타', '너구리', '스파이', '외계인', '요리사', '도둑'];
const HOLD = { all: ([, a, b], W) => W.every(m => !(m >> a & 1) || m >> b & 1), none: ([, a, b], W) => W.every(m => !(m >> a & 1 && m >> b & 1)), some: ([, a, b], W) => W.some(m => m >> a & 1 && m >> b & 1), some_not: ([, a, b], W) => W.some(m => m >> a & 1 && !(m >> b & 1)) };
const MODELS = {}, models = n => MODELS[n] ||= range(1 << (1 << n) - 1).map(x => range((1 << n) - 1).filter(i => x >> i & 1).map(i => i + 1)).filter(W => range(n).every(g => W.some(m => m >> g & 1))).sort((a, b) => a.length - b.length);
/** null when the conclusion always follows, or else the smallest world where the premises hold and it does not. */
export const breaks = (n, given, then) => models(n).find(W => given.every(g => HOLD[g[0]](g, W)) && !HOLD[then[0]](then, W)) || null;
const line = (w, [k, a, b]) => ({ all: `모든 ${eun(w[a])} ${josaIda(w[b])}`, none: `${w[a]} 중에 ${eun(w[b])} 하나도 없다`, some: `어떤 ${eun(w[a])} ${josaIda(w[b])}`, some_not: `어떤 ${eun(w[a])} ${iga(w[b])} 아니다` })[k], josaIda = w => iga(w).endsWith('이') && iga(w) !== w ? `${w}이다` : `${w}다`;
function figure(r, lv) {
  const n = lv > 1 ? 4 : 3, form = () => pick(r, lv ? ['all', 'all', 'none', 'some', 'some_not'] : ['all', 'all', 'some', 'none']), flip = (a, b) => (r() < .5 ? [a, b] : [b, a]), want = r() < .5;
  for (;;) { const given = range(n - 1).map(i => [form(), ...flip(i, i + 1)]), then = [form(), ...flip(0, n - 1)]; if (given.filter(g => g[0] === 'all').length < 1 || !models(n).some(W => given.every(g => HOLD[g[0]](g, W)))) continue; const W = breaks(n, given, then); if (!W === want) { const w = some(r, GROUPS, n); return { lines: mix(r, given).map(g => line(w, g)), then: line(w, then), ok: want, why: want ? '앞의 말을 다 지키면서 결론만 틀리게 만들 수가 없어. 그러니까 꼭 맞아' : wrongWorld(w, then, W) }; } }
}
const wrongWorld = (w, [k, a, b], W) => { const g = `${iga(w[a])}`; return k === 'all' ? `${w[a]}인데 ${iga(w[b])} 아닌 애가 하나쯤 있어도 앞의 말은 다 지켜져` : k === 'none' ? `${w[a]}이면서 ${w[b]}인 애가 하나쯤 있어도 앞의 말은 다 지켜져` : k === 'some' ? `${josa(w[a], '이랑', '랑')} ${iga(w[b])} 한 명도 안 겹치는 세상이어도 앞의 말은 다 지켜져` : `${g} 전부 ${w[b]}인 세상이어도 앞의 말은 다 지켜져`; };
const EVENT = [['비가 오면', '비가 온다', '비가 왔다', '비가 안 왔다'], ['휙이가 뛰면', '휙이가 뛴다', '휙이가 뛰었다', '휙이가 안 뛰었다'], ['만세가 깨면', '만세가 깬다', '만세가 깼다', '만세가 안 깼다'], ['냉이가 화를 내면', '냉이가 화를 낸다', '냉이가 화를 냈다', '냉이가 화를 안 냈다'], ['꼬대표가 노래하면', '꼬대표가 노래한다', '꼬대표가 노래했다', '꼬대표가 노래를 안 했다'], ['라면이 끓으면', '라면이 끓는다', '라면이 끓었다', '라면이 안 끓었다'], ['알람이 울리면', '알람이 울린다', '알람이 울렸다', '알람이 안 울렸다'], ['코롱이가 짖으면', '코롱이가 짖는다', '코롱이가 짖었다', '코롱이가 안 짖었다'], ['택배가 오면', '택배가 온다', '택배가 왔다', '택배가 안 왔다'], ['뭉치가 춤추면', '뭉치가 춤춘다', '뭉치가 춤췄다', '뭉치가 춤을 안 췄다']];
function ifs(r, lv) {
  const e = some(r, EVENT, 3), long = lv > 0 && r() < .6, last = long ? 2 : 1, way = pick(r, ['go', 'back', 'turn', 'no']), lines = range(last).map(i => `${e[i][0]} ${e[i + 1][1]}`), a = e[0], b = e[last];
  const [fact, then, ok, why] = { go: [a[2], b[2], true, '말한 방향 그대로 따라간 거야'], no: [b[3], a[3], true, `${a[2].slice(0, -1)}면 ${b[2]}고 했잖아. 뒤가 없었으니 앞도 없었던 거야. 이게 대우야`], turn: [b[2], a[2], false, `${eun('그건')} 거꾸로야. 다른 일 때문에 ${b[2].slice(0, -1)}을 수도 있어`], back: [a[3], b[3], false, `${a[0]} 어떻게 되는지만 말했어. ${a[3].slice(0, -1)}을 때 얘기는 한 적이 없어`] }[way];
  return { lines: [...lines, `오늘 ${fact}`], then, ok, why: way === 'no' ? '뒤의 일이 없었으면 앞의 일도 없었던 거야. 있었다면 뒤따라왔을 테니까. 이게 대우야' : way === 'turn' ? '거꾸로 읽은 거야. 다른 이유로도 그렇게 될 수 있어' : way === 'back' ? `"${a[0]}" 어떻게 되는지만 말했지, 아닐 때 얘기는 한 적이 없어` : why };
}
export const sure = series({
  id: 'sure', name: '그래서 맞아?', say: '꼭 맞는 결론만 통과', skill: 'argue', levels: ['천천히', '헷갈리는 말', '세 마디, 25초'], how: ['앞의 말이 다 진짜라고 쳐. 이상해도 믿어', '그러면 결론도 꼭 맞는지, 아닐 수도 있는지 골라', '"어떤"은 하나는 있다는 뜻이고, 여기 나오는 무리에는 누구든 한 명은 있어'],
  tip: '말이 이상한지 보지 말고 구멍이 있는지 봐. 앞의 말은 다 지키면서 결론만 틀리는 장면을 하나라도 그리면 "아닐 수도"야.', need: n => Math.ceil(n * .8),
  deal: (lv, r) => ({ qs: range(6).map(i => { const q = i % 2 ? figure(r, lv) : ifs(r, lv); return { ask: '이 결론, 꼭 맞아?', text: q.lines, then: `그러니까 ${q.then}`, keys: [{ k: 1, t: '꼭 맞아' }, { k: 0, t: '아닐 수도 있어' }], cols: 2, right: q.ok ? 1 : 0, why: q.why, wait: lv > 1 ? 25000 : 0 }; }) }),
});

/* ---------- 빠진 말 ---------- */
export const gap = series({
  id: 'gap', name: '빠진 말 찾기', say: '말 안 하고 넘어간 것', skill: 'argue', levels: ['네 문제', '여섯 문제', '열두 문제 다'], how: ['이유에서 결론으로 바로 뛰었어. 가운데 말 한마디가 빠졌어', '그 말이 없으면 결론이 무너지는 걸 골라'],
  tip: '고른 말을 거꾸로 뒤집어서 넣어 봐. 그때 결론이 무너지면 그게 빠진 말이야. 아무렇지도 않으면 장식이고.', need: n => Math.ceil(n * .75),
  deal: (lv, r) => ({ qs: some(r, GAP, [4, 6, 12][lv]).map(([who, why1, then, line, wrong, why]) => ({ ask: '둘 사이에 빠진 말은?', who, mood: 'smug', bridge: [why1, then], ...choices(r, line, wrong), why })) }),
});
export const ARGUE = [bent, fight, pull, sure, gap];
