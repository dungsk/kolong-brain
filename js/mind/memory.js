// 기억 서랍: look once and tell, put words in a house, and the one you saw a moment ago.
import { range, pick, mix, some, NAME, FRIENDS, ITEM, THINGS, iga, eun, eul, series, choices } from './kit.js';

/* ---------- 목격자 ---------- */
export const MOOD = { happy: '웃고 있었어', cry: '울고 있었어', mad: '화나 있었어', sleep: '자고 있었어', wow: '놀라 있었어' };
export const SKY = { sun: '해가 떠 있었어', rain: '비가 오고 있었어', moon: '달이 떠 있었어', snow: '눈이 오고 있었어' };
/** A room with people in it: who, what each one holds, the face each one makes, the clock and the window. */
export function scene(r, n, moods = true) { const who = some(r, FRIENDS, n), things = some(r, THINGS, n); return { sky: pick(r, Object.keys(SKY)), hour: 1 + Math.floor(r() * 12), people: who.map((id, i) => ({ id, item: things[i], mood: moods ? pick(r, Object.keys(MOOD)) : 'happy' })) }; }
const face = id => ({ t: NAME[id], face: id }), thing = id => ({ t: ITEM[id], item: id });
const ask = (r, ask, right, wrong, to, why) => { const l = mix(r, [right, ...wrong]); return { ask, keys: l.map(x => ({ k: x, ...to(x) })), right, why }; };
/** Every question that can be asked about a room, mixed. */
export function questions(r, sc, moods = true) {
  const p = sc.people, ids = p.map(x => x.id), items = p.map(x => x.item), gone = FRIENDS.filter(x => !ids.includes(x)), out = [];
  for (const x of p) {
    out.push(ask(r, `${eul(ITEM[x.item])} 들고 있던 건 누구?`, x.id, some(r, ids.filter(i => i !== x.id), 3), face, `${eul(ITEM[x.item])} 든 건 ${NAME[x.id]}`));
    out.push(ask(r, `${eun(NAME[x.id])} 뭘 들고 있었지?`, x.item, [...some(r, items.filter(i => i !== x.item), 2), pick(r, THINGS.filter(i => !items.includes(i)))], thing, `${eun(NAME[x.id])} ${eul(ITEM[x.item])} 들고 있었어`));
    if (moods) out.push(ask(r, `${eun(NAME[x.id])} 어떤 얼굴이었지?`, x.mood, some(r, Object.keys(MOOD).filter(m => m !== x.mood), 3), m => ({ t: MOOD[m] }), `${eun(NAME[x.id])} ${MOOD[x.mood]}`));
  }
  if (gone.length) out.push(ask(r, '그 자리에 없던 건 누구?', gone[0], some(r, ids, 3), face, `${eun(NAME[gone[0]])} 사진에 없었어`));
  out.push(ask(r, '시계는 몇 시였지?', sc.hour, some(r, range(12).map(i => i + 1).filter(h => h !== sc.hour), 3), h => ({ t: `${h}시` }), `시계는 ${sc.hour}시`), ask(r, '창밖 날씨는?', sc.sky, Object.keys(SKY).filter(k => k !== sc.sky), k => ({ t: SKY[k] }), SKY[sc.sky]));
  return mix(r, out);
}
const spread = (l, n) => { const seen = new Set(), out = []; for (const q of [...l, ...l]) { const kind = q.ask.replace(/^\S+( 사장은)? /, ''); if (out.length < n && !out.includes(q) && (!seen.has(kind) || out.length >= seen.size + 1 || seen.size > 4)) { seen.add(kind); out.push(q); } } for (const q of l) if (out.length < n && !out.includes(q)) out.push(q); return out; };
export const witness = series({
  id: 'scene', name: '목격자', say: '잠깐 보고 다 맞히기', skill: 'memory', levels: ['네 마리', '다섯 마리', '여섯 마리'], how: ['방을 잠깐 보여 주고 치워', '누가 뭘 들었는지, 시계랑 창밖까지 봐 둬', '다섯 개 물어보는데 네 개 맞히면 통과'],
  tip: '전부 외우려고 하지 마. "냉이가 생선 들고 울고 있다"처럼 한 명을 한 문장으로 묶으면 셋이 하나로 줄어.', need: () => 4,
  deal(lv, r) { const sc = scene(r, 4 + lv, lv > 0); return { scene: sc, intro: { ask: '잘 봐 둬. 금방 치운다', scene: sc, wait: [11000, 11000, 10000][lv] }, qs: spread(questions(r, sc, lv > 0), 5) }; },
});

/* ---------- 기억의 집 ---------- */
export const SPOTS = ['현관', '신발장', '거울', '소파', '텔레비전', '창문', '식탁', '냉장고', '싱크대', '세탁기', '침대', '옷장'];
export const WORDS = ['낙타', '수박', '트럼펫', '김밥', '선풍기', '오징어', '탁구공', '신호등', '붕어빵', '빨간 내복', '눈사람', '왕관', '두부', '드라이기', '펭귄', '소화기', '냄비', '양말', '공룡', '식빵', '장독대', '우체통', '호랑이', '리모컨', '바나나', '훌라후프', '문어', '돋보기', '캐리어', '고무장갑'];
export const ACTS = ['트로트를 부르고 있다', '이를 닦고 있다', '사표를 쓰고 있다', '코를 골고 있다', '춤을 추고 있다', '울면서 라면을 먹고 있다', '요가를 하고 있다', '길을 막고 서 있다', '주인 행세를 하고 있다', '나를 째려보고 있다', '셀카를 찍고 있다', '월세를 내라고 한다', '택배를 뜯고 있다', '면접을 보고 있다', '빨래를 개고 있다', '혼자 생일 파티를 하고 있다', '전화를 안 끊는다', '물구나무를 서고 있다'];
const sum = r => { const a = 12 + Math.floor(r() * 38), b = 3 + Math.floor(r() * 16), right = a + b; return { ask: `${a} 더하기 ${b}`, ...choices(r, right, some(r, [right - 10, right + 10, right - 1, right + 1, right + 2], 3)) }; };
const recall = (r, put, i) => ({ ask: `${SPOTS[put[i].spot]}에는 뭐가 있었지?`, ...choices(r, put[i].word, [...some(r, put.filter((_, j) => j !== i).map(p => p.word), 2), pick(r, WORDS.filter(w => !put.some(p => p.word === w)))]) });
/** Put a word at each stop of a walk through a house, do some sums, walk again. opt.again = the list from an earlier day: only the second walk. */
export const palace = {
  id: 'palace', name: '기억의 집', say: '집 안에 단어 숨기고 다시 찾기', skill: 'memory', levels: ['다섯 개', '여덟 개', '열두 개'], how: ['현관부터 한 바퀴 돌면서 물건을 하나씩 놔', '둘 중 더 웃긴 장면을 골라. 머릿속으로 진짜 그려 봐', '덧셈 세 개로 머리를 비운 다음 다시 한 바퀴', '여덟 할 넘게 찾으면 통과'],
  tip: '순서가 있는 장소에 엉뚱한 장면을 놓는 방법이야. 기억력 대회 선수들도 이걸 써. 발표할 내용도 집에 놔 봐.',
  make(lv, r, opt) {
    if (opt?.again) return { lv, put: opt.again, step: 'call', at: 0, got: [], calls: mix(r, range(opt.again.length)).map(i => ({ i, ...recall(r, opt.again, i) })), sums: [], again: true };
    const n = [5, 8, 12][lv], spots = some(r, range(SPOTS.length), n).sort((a, b) => a - b), words = some(r, WORDS, n), acts = mix(r, ACTS), put = spots.map((spot, i) => ({ spot, word: words[i], acts: [acts[i], acts[(i + n) % acts.length] === acts[i] ? acts[i + 1] : acts[(i + n) % acts.length]] }));
    return { lv, put, step: 'put', at: 0, got: [], sums: range(3).map(() => sum(r)), calls: range(n).map(i => ({ i, ...recall(r, put, i) })) };
  },
  view(s) {
    const line = (p, a) => `${SPOTS[p.spot]}에서 ${iga(p.word)} ${a}`, n = s.put.length;
    if (s.step === 'put') { const p = s.put[s.at]; return { ask: `${SPOTS[p.spot]}에 ${eul(p.word)} 놓자`, small: `${s.at + 1}/${n}. 더 웃긴 쪽으로`, house: s.put.map((_, i) => (i < s.at ? 'ok' : i === s.at ? 'at' : '')), keys: p.acts.map((a, i) => ({ k: i, t: line(p, a) })) }; }
    if (s.step === 'sum') { const q = s.sums[s.at]; return { ask: q.ask, small: '머리 비우는 중', keys: q.keys, cols: 2 }; }
    const q = s.calls[s.at], p = s.put[q.i], done = s.took !== undefined;
    return { ask: q.ask, small: s.again ? '지난번에 놔둔 집이야' : '다시 현관부터', dots: s.calls.map((_, i) => (i < s.got.length ? (s.got[i] ? 'ok' : 'no') : i === s.at ? 'at' : '')), cols: 2, done, keys: q.keys.map(k => ({ ...k, off: done, c: done ? (k.k === q.right ? 'right' : k.k === s.took ? 'wrong' : 'off') : '' })), after: done ? { ok: s.got.at(-1), why: line(p, p.act ?? p.acts[0]) } : null };
  },
  press(s, k) {
    if (s.step === 'put') { if (k !== 0 && k !== 1) return null; const put = s.put.map((p, i) => (i === s.at ? { ...p, act: p.acts[k] } : p)), last = s.at + 1 === put.length; return { ...s, put, at: last ? 0 : s.at + 1, step: last ? 'sum' : 'put' }; }
    if (s.step === 'sum') { if (k !== s.sums[s.at].right) return null; const last = s.at === 2; return { ...s, at: last ? 0 : s.at + 1, step: last ? 'call' : 'sum' }; }
    const q = s.calls[s.at]; if (s.took !== undefined) return k === 'next' ? { ...s, at: s.at + 1, took: undefined, over: s.at + 1 >= s.calls.length } : null;
    return q.keys.some(x => x.k === k) ? { ...s, took: k, got: [...s.got, k === q.right] } : null;
  },
  end(s) { if (!s.over) return null; const n = s.got.filter(Boolean).length, all = s.calls.length, win = n >= all * .8; return { win, score: [n, all], text: n === all ? '집이 통째로 남아 있네!' : win ? '거의 다 찾았다!' : '몇 개는 집을 나갔어', keep: s.again ? null : s.put }; },
  solve: s => (s.step === 'put' ? 0 : s.step === 'sum' ? s.sums[s.at].right : s.took !== undefined ? 'next' : s.calls[s.at].right),
};

/* ---------- 아까 그 애 (n-back) ---------- */
export const TARGETS = 6;
export const back = {
  id: 'back', name: '아까 그 애', say: '지나간 얼굴 붙잡기', skill: 'memory', levels: ['바로 앞', '두 명 앞', '세 명 앞'], how: ['친구들이 한 명씩 지나가', '정해진 만큼 앞에 지나간 애랑 같으면 눌러', '여섯 번 나와. 네 번 잡으면 통과. 잘못 누르면 하나 깎여'],
  tip: '얼굴 말고 이름을 속으로 불러 봐. "냉이, 만세, 냉이" 하고 세 박자로 끊으면 손이 먼저 나가.',
  make(lv, r) {
    const n = lv + 1, len = 20 + n, at = new Set(); const cast = some(r, FRIENDS, 5); while (at.size < TARGETS) at.add(n + Math.floor(r() * (len - n)));
    const seq = []; for (let i = 0; i < len; i++) seq.push(at.has(i) ? seq[i - n] : pick(r, cast.filter(f => f !== seq[i - n]))); return { lv, n, seq, i: -1, hit: 0, bad: 0, hits: [] };
  },
  view(s) { if (s.i < 0) return { ask: `${['바로 앞', '두 명 앞', '세 명 앞'][s.lv]}에 지나간 애랑 같으면 눌러`, small: s.lv ? `예: 냉이, 만세,${s.lv > 1 ? ' 뭉치,' : ''} 냉이. 마지막 냉이에서 누르기` : '예: 냉이, 냉이. 두 번째 냉이에서 누르기', keys: [{ k: 'go', t: '시작', c: 'main' }] }; return { ask: '아까 그 애야?', face: { id: s.seq[s.i], i: s.i }, score: `잡은 수 ${s.hit}/${TARGETS}${s.bad ? `, 헛손질 ${s.bad}` : ''}`, left: s.seq.length - s.i - 1, wait: [2000, 2300, 2500][s.lv], keys: [{ k: 'same', t: s.tap ? (s.tap === 'ok' ? '잡았다!' : '아니야') : '아까 그 애다!', c: `main ${s.tap === 'no' ? 'wrong' : s.tap === 'ok' ? 'right' : ''}`, off: !!s.tap }] }; },
  press(s, k) {
    if (s.i < 0) return k === 'go' ? { ...s, i: 0 } : null; const hit = s.i >= s.n && s.seq[s.i] === s.seq[s.i - s.n];
    if (k === 'same') return s.tap ? null : { ...s, tap: hit ? 'ok' : 'no', hit: s.hit + hit, bad: s.bad + !hit, soft: true };
    return k === 'tick' ? { ...s, i: s.i + 1, tap: null, soft: false, over: s.i + 1 >= s.seq.length } : null;
  },
  end(s) { if (!s.over) return null; const n = Math.max(0, s.hit - s.bad), win = n >= 4; return { win, score: [n, TARGETS], text: n === TARGETS ? '한 명도 안 놓쳤다!' : win ? '눈썰미 있네!' : '다들 지나가 버렸어' }; },
  solve: s => (s.i < 0 ? 'go' : !s.tap && s.i >= s.n && s.seq[s.i] === s.seq[s.i - s.n] ? 'same' : 'tick'),
};
export const MEMORY = [witness, palace, back];
