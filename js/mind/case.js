// 오늘의 사건: one short case a day, the same for everybody. Two questions for the eyes, two for the head, two for the mouth.
import { range, pick, mix, some, NAME, FRIENDS, ITEM, THINGS, iga, eun, eul, series, choices } from './kit.js';
import { scene, questions, SKY } from './memory.js';
import { signs } from './reason.js';
import { EXCUSE } from './words.js';

// [what is gone, whose]
export const LOOT = [['마지막 붕어빵', 'mungchi'], ['꼬대표 마이크', 'kko'], ['냉이 목도리', 'naengi'], ['만세 지팡이', 'manse'], ['거실 리모컨', 'korong'], ['휙이 머리띠', 'hwik'], ['너 사장 열쇠 꾸러미', 'neo'], ['생일 케이크 초', 'mungchi'], ['와이파이 비밀번호 쪽지', 'naengi'], ['회식비 봉투', 'kko'], ['전기장판 코드', 'naengi'], ['한 짝뿐인 슬리퍼', 'manse']];
const HIDE = ['냉장고', '소파 밑', '신발장', '화분 뒤', '세탁기', '빵 상자', '피아노 안', '장롱'];
const other = (r, l, x) => pick(r, l.filter(y => y !== x));
/** Four people each tell one thing about the picture; exactly one of them is wrong about it, and that is the thief. */
function testimony(r, sc) {
  const p = sc.people, thief = Math.floor(r() * p.length), kinds = mix(r, ['self', 'self', 'sky', 'hour']);
  const tell = (i, lie) => { const me = p[i]; let kind = kinds[i]; const it = x => `난 ${eul(ITEM[x])} 들고 있었어`; return kind === 'sky' ? `그때 창밖에 ${SKY[lie ? other(r, Object.keys(SKY), sc.sky) : sc.sky]}` : kind === 'hour' ? `시계가 ${lie ? (sc.hour + 2 + Math.floor(r() * 7)) % 12 + 1 : sc.hour}시였어` : it(lie ? other(r, p.map(x => x.item), me.item) : me.item); };
  const t = p.map((_, i) => tell(i, i === thief)); return { thief, t };
}
export const daily = series({
  id: 'case', name: '오늘의 사건', skill: 'case', levels: ['오늘'], how: ['사진을 잠깐 보고 기억해', '사진과 다른 말을 한 친구가 범인이야. 숨긴 곳도 찾아내', '범인이 우기면 말로 이겨', '누구나 똑같은 사건이라 친구랑 견줄 수 있어'], tip: '', need: () => 4,
  deal(lv, r) {
    const [loot, owner] = pick(r, LOOT), pool = scene(r, 5), people = pool.people.filter(p => p.id !== owner).slice(0, 4), sc = { ...pool, people }, ids = people.map(p => p.id), { thief, t } = testimony(r, sc), bad = ids[thief];
    const told = t.join(' '), eyes = questions(r, sc).filter(q => !/얼굴|없던/.test(q.ask) || true), faces = eyes.filter(q => /어떤 얼굴/.test(q.ask)), holds = eyes.filter(q => /들고 있던 건|없던/.test(q.ask) && !q.ask.includes(ITEM[people[thief].item]));
    const spots = some(r, HIDE, 3), note = signs(r, spots), [a, b] = some(r, EXCUSE, 2), talk = e => ({ part: '논증', ask: `${iga(NAME[bad])} 우긴다. 뭐라고 할까?`, say: [{ who: bad, mood: pick(r, ['mad', 'cry', 'smug']), t: e[0], big: true }], ...choices(r, e[2], e[3]), why: e[4] });
    return { loot, owner, bad, told, intro: { ask: `${iga(loot)} 사라졌다!`, small: '없어지기 직전에 찍힌 사진이야. 구석구석 봐 둬', scene: sc, wait: 14000 },
      qs: [{ part: '기억', ...faces[0] }, { part: '기억', ...holds[0] },
        { part: '추리', ask: '사진이랑 다른 말을 한 건 누구?', say: ids.map((id, i) => ({ who: id, mood: i % 2 ? 'smug' : 'happy', t: t[i] })), keys: ids.map(id => ({ k: id, t: NAME[id], face: id })), cols: 4, right: bad, why: `${iga(NAME[bad])} 사진이랑 다른 말을 했어. 사진을 다시 봐`, again: sc },
        { part: '추리', ask: '쪽지 세 장 중 딱 한 장만 진짜야. 어디 숨겼지?', notes: range(3).map(i => ({ at: spots[i], t: note.text[i] })), keys: spots.map((t, i) => ({ k: i, t })), cols: 3, right: note.at, why: note.why }, talk(a), talk(b)] };
  },
  word: (s, win, n) => (n === 6 ? '사건 완벽 해결!' : win ? '사건 해결!' : `${iga(NAME[s.bad])} 도망갔어`),
});
/** right answers per part: { 기억: [2, 2], ... } */
export const parts = s => s.qs.reduce((o, q, i) => { const p = o[q.part] ||= [0, 0]; p[1]++; if (s.got[i]) p[0]++; return o; }, {});
