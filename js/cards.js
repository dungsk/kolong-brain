// 코롱 카드방, the screen. Rules and advice live in js/card/*.js; here they become cards, buttons and one line from Korong after every choice.
import { rank, suit, SUIT, SUIT_NAME, rankName, nameOf, deck } from './card/deck.js';
import * as P from './card/poker.js';
import * as B from './card/blackjack.js';
import * as I from './card/indian.js';
import * as O from './card/onecard.js';
import * as D from './card/drill.js';
import { judge, jot, empty, habit } from './card/notes.js';
import { kstDate } from './core.js';
import { reward } from './bones.js';
import { pic } from '../../kolong/js/friends.js';

const $ = id => document.getElementById(id), KEY = 'kolong-cards-v1', rnd = () => Math.random(), one = l => l[Math.floor(Math.random() * l.length)], T = '\uFE0E', show = (n, ...k) => $(n).replaceChildren(...k);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; }, btn = (text, onclick, props = {}, ...kids) => el('button', { type: 'button', onclick, ...props }, text, ...kids);
// { plays: {id: n}, best: {id: number}, notes: {id: notes}, who: friend }
let store = { plays: {}, best: {}, notes: {}, who: 'hwik' }; try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.plays && s.best && s.notes && P.WHO[s.who]) store = s; } catch { /* first visit */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private window */ } };
const plus = n => `${n > 0 ? '+' : ''}${Math.round(n * 10) / 10}`, bones = n => n < .95 ? '조금' : `${Math.round(n)}개쯤`, pct = p => Math.round(p * 100) + '%';

/* ---------- a card ---------- */
const COURT = { 11: ['hwik', 'smug'], 12: ['naengi', 'smug'], 13: ['kko', 'smug'], 14: ['korong', 'happy'] };
function paper(c, cls = '', onclick) {
  const tag = onclick ? 'button' : 'div', base = { className: 'c ' + cls, ...(onclick ? { type: 'button', onclick } : { role: 'img' }) };
  if (c === null) return el('div', { className: base.className + ' none' });
  if (c === 'back' || c === '?') return el(tag, { ...base, className: base.className + ' back', ariaLabel: '뒤집힌 카드' }, c === '?' && el('b', {}, '?'));
  const joker = O.joker(c), face = joker ? ['manse', c === 53 ? 'wow' : 'sleep'] : COURT[rank(c)], mark = joker ? '★' : SUIT[suit(c)] + T, red = c === 53 || (!joker && (suit(c) === 1 || suit(c) === 2));
  return el(tag, { ...base, className: base.className + (red ? ' r' : ''), ariaLabel: nameOf(c) }, el('b', {}, joker ? '조' : rankName(rank(c)), el('i', {}, mark)), face ? el('img', { src: pic(...face), alt: '', draggable: false }) : el('i', {}, mark));
}
const number = (n, cls) => el('div', { className: 'c num ' + cls }, el('b', {}, String(n))), row = (cls, ...k) => el('div', { className: 'cards ' + cls }, ...k), cap = (...k) => el('p', { className: 'cap' }, ...k);

/* ---------- friends ---------- */
const NAME = { hwik: '휙이', manse: '만세', naengi: '냉이' }, TRAIT = { hwik: '막 지름', manse: '다 따라옴', naengi: '깐깐함' }, TALK = {
  hwik: { start: ['빨리 줘, 빨리!', '생각은 걸고 나서 하는 거야'], fold: ['에이, 다음 판!', '안 해! 다음!'], call: ['가자!', '일단 받아!'], check: ['넘겨!', '빨리빨리'], raise: ['더 걸어!', '겁나지? 나도 몰라!', '출발!'], win: ['봤지?', '이겼다! 왜지?'], lose: ['한 판 더!', '어? 어어?'] },
  manse: { start: ['천천히 하자꾸나', '(눈을 감고 카드를 받는다)'], fold: ['이건 좀 쉬어야겠다', '(잔다)'], call: ['한번 보자꾸나', '끝까지 봐야 잠이 오지'], check: ['흠, 그냥 가자', '(끄덕인다)'], raise: ['300년 만에 좋은 게 왔구나', '이번엔 안 졸려'], win: ['허허', '옛날에도 이렇게 이겼단다'], lose: ['잠깐 졸았구나', '한 100년 쉬자'] },
  naengi: { start: ['추우니까 짧게 하자', '표정 다 보여'], fold: ['이건 아니야', '따뜻한 데로 갈래'], call: ['거짓말이지?', '보여 줘'], check: ['넘길게', '흠'], raise: ['너 지금 약해', '계산 끝났어', '더 걸게'], win: ['춥고, 내가 이겼어', '그럴 줄 알았어'], lose: ['목도리가 눈을 가렸어', '다시 해'] },
}, MOOD = { lose: 'cry', win: 'happy', fold: 'mad', raise: 'smug', start: 'happy' }, last = s => [...s.log].reverse().find(e => e.who === 'ai');
/** Which line the friend says now. */
const spoke = s => { const e = last(s); return s.end ? (s.end.gain > 0 ? 'lose' : s.end.gain ? 'win' : 'check') : !e ? 'start' : e.k === 'fold' ? 'fold' : e.k === 'call' ? (e.toCall ? 'call' : 'check') : 'raise'; };

/* ---------- the games: each one says how to start, what can be pressed, what the table looks like and how to explain the advice ---------- */
const betName = (o, k) => k === 'fold' ? '접기' : k === 'call' ? (o.toCall ? '받기' : '그냥 넘기기') : null;
let dealt = 0;
const HOLD = { id: 'holdem', name: '텍사스 홀덤', say: '친구 하나랑 열 판', mark: ['K', 3], face: ['kko', 'smug'], rounds: 10, rivals: true, unit: '개',
  how: ['내 카드 두 장과 가운데 다섯 장 중에서 제일 좋은 다섯 장을 만들어', '그냥 넘기거나, 걸거나, 상대가 건 만큼 받거나, 접을 수 있어', '매 판 뼈다귀 100개로 새로 시작하고, 열 판 동안 딴 걸 더해', '센 순서: 스트레이트 플러시, 포카드, 풀하우스, 플러시, 스트레이트, 트리플, 투페어, 원페어', '훈수는 상대가 지금까지 한 행동과 버릇으로 계산해. 상대 카드를 훔쳐보지는 않아'],
  start: (_, i) => P.deal(rnd, store.who, i % 2 ? 'ai' : 'me'), turn: s => s.turn, rival: s => P.rival(s, rnd), act: P.act, coach: s => P.coach(s, rnd), gain: s => s.end.gain,
  moves: s => { const o = P.options(s); return o.can.map(k => ({ k, t: betName(o, k) || (k === 'pot' && o.allin ? '다 걸기' : k === 'half' ? '조금 걸기' : '크게 걸기'), sub: k === 'fold' ? '' : k === 'call' ? (o.toCall ? `${o.toCall}개` : '') : `${o.toCall + o.by[k]}개` })); },
  view: s => {
    const b = P.board(s), from = dealt, open = s.end && !s.end.fold, win = open ? Math.sign(s.end.me - s.end.ai) : 0; dealt = b.length;
    return [row('', ...(open ? s.ai : ['back', 'back']).map(c => paper(c, 'low' + (win < 0 ? ' win' : '')))), cap('가운데 ', el('b', {}, `${P.pot(s)}개`)), row('', ...[0, 1, 2, 3, 4].map(i => paper(b[i] ?? null, 'mid' + (i >= from ? ' new' : '')))), row('', ...s.me.map(c => paper(c, 'big' + (win > 0 ? ' win' : '')))), cap(b.length ? `지금 ${P.handName(P.score([...s.me, ...b]))}` : s.btn === 'me' ? '이번 판은 내가 먼저' : '이번 판은 상대가 먼저')];
  },
  why: (s, c) => `이길 확률 ${pct(c.eq)}. ` + (c.need ? `${pct(c.need)}만 넘으면 받을 만해` : c.eq > .6 ? '앞서는 중이야' : c.eq < .4 ? '밀리는 중이야' : '반반이야'), loss: n => `뼈다귀 ${bones(n)}`,
  ended: s => s.end.fold ? (s.end.fold === 'me' ? '접었어' : `${NAME[s.who]}가 접었어`) : `나 ${P.handName(s.end.me)}, ${NAME[s.who]} ${P.handName(s.end.ai)}`, spot: s => `${s.me.map(c => rankName(rank(c)) + SUIT[suit(c)] + T).join(' ')} 들고` };
const INDI = { id: 'indian', name: '인디언 포커', say: '내 카드만 못 보는 게임', mark: ['A', 0], face: ['naengi', 'wow'], rounds: I.ROUNDS, rivals: true, unit: '개',
  how: ['내 카드는 상대만 보이고, 나는 상대 카드만 보여. 숫자가 큰 쪽이 이겨', '1부터 10까지 두 장씩 스무 장을 섞어서 열 판에 다 써. 나온 카드를 외우면 유리해', '10을 들고 접으면 벌로 5개를 더 내', '상대가 세게 걸면 내 카드가 낮아 보인다는 뜻일 수도 있고, 거짓말일 수도 있어', '서른 개씩 들고 시작해. 열 판이 끝나거나 한쪽이 다 잃으면 끝'],
  start: (s, i) => i ? I.next(s) : I.deal(rnd, store.who), turn: s => s.turn, rival: s => I.rival(s, rnd), act: I.act, coach: s => I.coach(s), gain: s => s.end.gain, done: s => s.end.last,
  moves: s => I.options(s).map(k => ({ k, t: betName(s, k) || `${I.BY[k]}개 ${s.toCall ? '더 ' : ''}걸기`, sub: k === 'call' && s.toCall ? `${s.toCall}개` : s.toCall && I.BY[k] ? `모두 ${s.toCall + I.BY[k]}개` : '' })),
  view: s => { const won = w => s.end?.win === w ? ' win' : '', seat = (who, card, name) => el('div', { className: 'side' }, card, el('span', { className: 'cap' }, `${name} `, el('b', {}, `${s.chips[who]}개`))); return [cap('가운데 ', el('b', {}, `${s.end ? 0 : s.pot}개`)), el('div', { className: 'seats' }, seat('ai', number(s.card.ai, 'huge' + won('ai')), NAME[s.who]), seat('me', s.end ? number(s.card.me, 'huge new' + won('me')) : paper('?', 'huge'), '나'))]; },
  why: (s, c) => `내가 이길 확률 ${pct(c.eq)}. ` + (last(s) ? `${NAME[s.who]} 행동을 보면 내 카드는 ${Math.round(c.guess.reduce((a, p, i) => a + p * (i + 1), 0))} 근처야` : s.gone.length ? `나온 카드는 ${[...s.gone].sort((a, b) => a - b).join(', ')}` : `${s.card.ai}보다 큰 카드가 몇 장 남았는지 세어 봐`), loss: n => `뼈다귀 ${bones(n)}`,
  ended: s => (s.end.how === 'fold' ? (s.end.by === 'me' ? '접었어' : `${NAME[s.who]}가 접었어`) : s.end.win === 'me' ? '이겼어' : s.end.win ? '졌어' : '비겼어') + `. 내 카드는 ${s.card.me}` + (s.end.fine ? `, 10을 접어서 벌 ${s.end.fine}개` : ''), spot: s => `상대가 ${s.card.ai}일 때` };
const JACK = { id: 'black', name: '블랙잭', say: '정답이 있는 열 판', mark: ['J', 2], face: ['hwik', 'smug'], rounds: 10, unit: '개',
  how: ['21에 가까운 쪽이 이기고, 21을 넘으면 바로 져', 'A는 1이나 11, 그림 카드는 10이야', '딜러는 17이 될 때까지 무조건 받아. 먼저 보이는 건 한 장', '두 배는 딱 한 장만 더 받고 두 배로 거는 것, 나누기는 같은 카드 두 장을 두 판으로 나누는 것', '판마다 10개를 걸어. 고민할 게 있는 패만 나와. 카드는 뽑을 때마다 새로 섞어'],
  start: () => B.deal(rnd), turn: () => 'me', act: (s, k) => B.act(s, k, rnd), coach: s => B.coach(s), gain: s => s.end.gain * 10,
  moves: s => B.moves(s).map(k => ({ k, t: { hit: '한 장 더', stand: '멈추기', double: '두 배', split: '나누기' }[k] })),
  view: s => {
    const sum = h => { const { n, soft } = B.total(h); return n > 21 ? `${n}, 넘었어` : soft && n < 21 && !s.end ? `${n - 10} 또는 ${n}` : String(n); };
    return [cap('딜러 ', el('b', {}, s.end ? sum(s.house) : String(B.total([s.up]).n))), row('tight', ...(s.end ? s.house : [s.up, 'back']).map(c => paper(c, 'mid'))), ...s.hands.flatMap((h, i) => [row('tight', ...h.cards.map((c, j) => paper(c, (s.split || h.cards.length > 3 ? 'mid' : 'big') + (j > 1 && j === h.cards.length - 1 ? ' new' : '') + (s.end && s.end.gains[i] > 0 ? ' win' : '')))), cap(s.split ? `${i + 1}번 패${!s.end && i === s.i ? ' 차례' : ''} ` : '나 ', el('b', {}, sum(h.cards)), h.bet > 1 ? ' 두 배' : '')])];
  },
  why: (s, c) => `딜러가 21을 넘길 확률 ${pct(c.bust)}. ` + (c.bust > .35 ? '딜러가 약해 보여' : c.bust < .24 ? '딜러가 세 보여' : '딜러는 보통이야'), loss: n => `평균 뼈다귀 ${n < .1 ? (n * 10).toFixed(1) + '개' : bones(n * 10)}`,
  ended: s => s.end.gain > 0 ? '땄어' : s.end.gain ? '잃었어' : '본전이야', spot: s => `${B.total(s.hands[s.i].cards).n}인데 딜러가 ${B.total([s.up]).n}일 때` };
let seven = null, note = '', topWas;
const topic = who => who ? `${['', '휙이', '냉이'][who]}가` : '내가';
const ONE = { id: 'one', name: '원카드', say: '휙이, 냉이랑 셋이서', mark: ['Q', 1], face: ['naengi', 'smug'], rounds: 1, unit: '', blind: true,
  how: ['앞 카드와 무늬나 숫자가 같으면 낼 수 있어. 먼저 다 내면 이겨', '2는 두 장, A는 세 장, 흑백 조커는 다섯 장, 컬러 조커는 일곱 장 먹이기', '먹이기는 같은 숫자로 받아치거나, 2에는 같은 무늬 A로도 받아쳐. 조커는 어디든 나가고, 흑백 조커 위에는 컬러 조커만', 'J는 다음 사람 건너뛰기, Q는 방향 바꾸기, K는 한 번 더, 7은 무늬 바꾸기', '훈수는 안 보이는 카드를 400번 섞어서 끝까지 둬 본 결과야'],
  start: () => { seven = topWas = null; note = '같은 무늬나 숫자를 내'; return O.deal(rnd); }, turn: s => s.turn ? 'ai' : 'me', coach: s => O.coach(s, rnd), gain: s => s.end.win ? -1 : 1, rival: s => ONE.act(s, O.pick(s, rnd)),
  act: (s, k) => { const c = parseInt(k), who = topic(s.turn), t = O.act(s, k, rnd); seven = null; note = k === 'draw' ? `${who} ${s.atk ? `${s.atk}장 먹었어` : '한 장 가져갔어'}` : `${who} ${nameOf(c)}${O.HIT(c) ? `. 다음 사람 ${t.atk}장!` : k.includes(':') ? `. 이제 ${SUIT_NAME[t.suit]}` : ''}`; return t; },
  moves: s => seven !== null ? [0, 1, 2, 3].map(q => ({ k: `${seven}:${q}`, t: SUIT[q] + T, aria: SUIT_NAME[q] })) : [{ k: 'draw', t: s.atk ? `${s.atk}장 먹기` : '한 장 가져오기', wide: true }],
  view: s => {
    const ok = s.turn || s.end ? [] : O.moves(s), hand = [...s.hands[0]].sort((a, b) => a - b), fresh = topWas !== s.top; topWas = s.top;
    const seat = i => el('div', { className: 'seat' + (s.turn === i && !s.end ? ' now' : '') }, el('img', { src: pic(i === 1 ? 'hwik' : 'naengi', s.end ? (s.end.win === i ? 'happy' : 'cry') : s.hands[i].length < 3 ? 'smug' : 'happy'), alt: '' }), el('span', {}, `${i === 1 ? '휙이' : '냉이'} ${s.hands[i].length}장`), row('tight', ...(s.end ? s.hands[i].slice(0, 4) : ['back']).map(c => paper(c, 'tiny'))));
    const mine = c => { const l = ok.filter(k => parseInt(k) === c), b = paper(c, `${hand.length > 10 ? 'tiny' : 'mid'}${l.length ? ' ok' : ''}${seven === c ? ' sel' : ''}`, () => { if (l.length > 1) { seven = seven === c ? null : c; render(); } else play(l[0]); }); b.disabled = !l.length; return b; };
    return [el('div', { className: 'seats' }, seat(1), seat(2)), row('', paper(s.top, 'big' + (fresh ? ' new' : ''))), cap(note), !s.end && !s.atk && !s.any && !O.joker(s.top) && s.suit !== suit(s.top) && cap(el('span', { className: 'tag' }, `지금은 ${SUIT_NAME[s.suit]}`)), row('', ...hand.map(mine))].filter(Boolean);
  },
  why: (s, c) => `제일 좋은 수로 두면 이길 확률 ${Math.round(Math.max(...Object.values(c.ev)))}%쯤`, loss: n => `100판에 ${Math.round(n)}판`, ended: s => `${topic(s.end.win)} 먼저 다 냈어`, spot: () => '' };
const DRILL = [{ id: 'gone', name: '빠진 카드', say: '안 나온 한 장 찾기', mark: ['10', 0], face: ['korong', 'wow'], how: ['카드가 한 장씩 빠르게 지나가', '다 지나가면 안 나온 카드를 골라', '맞히면 점점 빨라지고 빠진 장수가 늘어. 세 번 틀리면 끝'] }, { id: 'who', name: '누가 이겼나', say: '홀덤 패 보고 10초', mark: ['9', 1], face: ['manse', 'wow'], how: ['가운데 다섯 장과 손에 든 두 장으로 제일 좋은 다섯 장을 만들어', '왼쪽과 오른쪽 중에 이긴 쪽을 골라. 비기는 판도 섞여 있어', '열 문제, 하나에 10초'] }];
const GAMES = [INDI, HOLD, JACK, ONE], gameOf = id => [...GAMES, ...DRILL].find(g => g.id === id);

/* ---------- the hall ---------- */
const best = g => { const n = store.best[g.id]; return !(n > 0) ? '' : g.id === 'gone' ? `최고 ${n}번 맞힘` : g.id === 'who' ? `최고 10개 중 ${n}개` : g.id === 'one' ? `${n}번 이김` : `최고 ${plus(n)}개`; };
const view = id => { for (const m of document.querySelectorAll('main')) m.hidden = m.id !== id; $(id).focus({ preventScroll: true }); scrollTo(0, 0); };
function hall() {
  stop(); g = null; document.body.className = ''; history.replaceState(null, '', location.pathname); const all = Object.values(store.notes), seen = all.reduce((a, x) => a + x.seen, 0), good = all.reduce((a, x) => a + x.good, 0);
  $('lead').textContent = seen < 10 ? '한 수 둘 때마다 코롱이가 더 좋은 수를 알려 줘. 거는 건 뼈다귀뿐' : `지금까지 ${seen}번 골라서 ${good}번 잘 골랐어`;
  for (const [id, l] of [['games', GAMES], ['drills', DRILL]]) show(id, ...l.map(x => btn('', () => open(x.id), { className: 'pick' }, el('em', { style: x.mark[1] % 3 ? 'color:var(--pip)' : '' }, x.mark[0], el('i', {}, SUIT[x.mark[1]] + T)), el('img', { src: pic(...x.face), alt: '' }), el('b', {}, x.name), el('small', {}, x.say), best(x) && el('small', { className: 'best' }, best(x)))));
  const l = GAMES.filter(x => store.notes[x.id]).map(x => [x, habit(store.notes[x.id]), store.notes[x.id]]).filter(x => x[1]);
  $('habit').querySelector('ul').replaceChildren(...(l.length ? l.map(([x, t, k]) => el('li', {}, el('b', {}, x.blind ? `${x.name} ${t.score}점` : `${x.name} ${t.score}점. ${t.title}`), x.blind ? `${k.seen}번 골라서 ${k.good}번 잘 골랐어` : t.text)) : [el('li', {}, '한 게임에서 열 번쯤 고르면 자주 하는 실수가 여기 적혀')])); view('hall');
}

/* ---------- a game on the table ---------- */
let g = null, s, n, sum, timer = 0, tick = 0, advice, heard, worst, right, all;
const stop = () => { clearTimeout(timer); clearTimeout(tick); }, later = (f, ms) => { clearTimeout(timer); timer = setTimeout(f, ms); };
function open(id) { g = gameOf(id); try { count('cards'); } catch { /* counter blocked */ } history.replaceState(null, '', '#' + id); document.body.className = 'on'; $('name').textContent = g.name; show('how', ...g.how.map(t => el('li', {}, t))); $('how').hidden = !!store.plays[id]; $('help').setAttribute('aria-expanded', String(!$('how').hidden)); view('table'); begin(); }
function begin() { stop(); n = sum = right = all = 0; worst = s = null; for (const id of ['over', 'coach', 'rival', 'who', 'hint']) $(id).hidden = true; if (DRILL.includes(g)) ready(); else next(); }
function next() { s = g.start(s, n++); $('coach').hidden = true; dealt = 0; if (g.rivals) talk(); turn(); }
const talk = () => { const k = spoke(s); $('rival').hidden = false; $('face').src = pic(store.who, MOOD[k] || 'smug'); $('talk').textContent = one(TALK[store.who][k]); };
function render() {
  const mine = !s.end && g.turn(s) === 'me', l = s.end ? [] : g.moves(s), top = heard && judge(advice, l[0].k in advice.ev ? l[0].k : 'draw').best;
  show('felt', ...g.view(s)); show('score', el('span', {}, g.rounds > 1 ? `${n}번째 판, 모두 ${g.rounds}판` : ''), el('b', {}, g === INDI || !g.unit ? '' : `${plus(sum)}${g.unit}`));
  $('who').hidden = !g.rivals || n > 1 || s.log.some(e => e.who === 'me'); if (g.rivals) show('who', ...Object.keys(NAME).map(w => btn(NAME[w], () => { store.who = w; save(); begin(); }, { ariaPressed: String(w === store.who) }, el('small', {}, TRAIT[w]))));
  $('acts').className = seven !== null && g === ONE ? 'four' : l.length === 3 ? 'three' : ''; show('acts', ...l.map(m => btn(m.t, () => play(m.k), { disabled: !mine, className: (m.wide ? 'wide ' : '') + (top === m.k ? 'top' : ''), ariaLabel: m.aria || null }, m.sub && el('small', {}, m.sub)))); $('hint').hidden = !mine || heard;
}
// the advice is worked out while the player thinks, so pressing a card never waits for it
const think = () => advice ||= g.coach(s);
function turn() {
  clearTimeout(tick); advice = null; heard = false; if (s.end) return settle(); render(); if (g.turn(s) === 'me') { tick = setTimeout(think, 60); return; }
  later(() => { s = g.rival(s); if (g.rivals && !s.end) talk(); turn(); }, g === ONE ? 900 : 750);
}
const labelOf = k => g === ONE ? (k === 'draw' ? '가져오기' : nameOf(parseInt(k)) + (k.includes(':') ? `, 무늬는 ${SUIT_NAME[+k.split(':')[1]]}` : '')) : g.moves(s).find(m => m.k === k).t;
const DO = { fold: '접는 게', half: '조금 거는 게', pot: '크게 거는 게', small: '2개 거는 게', big: '5개 거는 게', hit: '한 장 더 받는 게', stand: '멈추는 게', double: '두 배 거는 게', split: '나누는 게', draw: '가져오는 게' }, doing = k => DO[k] || (k === 'call' ? (g.moves(s).some(m => m.k === 'fold') ? '받는 게' : '그냥 넘기는 게') : `${nameOf(parseInt(k))} 내는 게`);
function tell(bad, head, text) { $('coach').hidden = false; $('coach').className = bad ? 'bad' : ''; $('dog').src = pic('korong', bad ? 'wow' : 'happy'); $('coach').querySelector('p').replaceChildren(el('b', {}, head), text); }
function play(k) {
  if (s.end || g.turn(s) !== 'me') return; const c = think(), j = judge(c, k);
  if (Object.keys(c.ev).length > 1) {
    if (!heard) { store.notes[g.id] = jot(store.notes[g.id] || empty(), k, j, !g.blind); all++; right += j.ok; if (!j.ok && (!worst || j.loss > worst.loss)) worst = { loss: j.loss, text: `${g.rounds > 1 ? `${n}번째 판, ` : ''}${g.spot(s)} ${labelOf(k)} 말고 ${labelOf(j.best)}`.trim(), gain: g.loss(j.loss) }; save(); }
    if (j.ok) tell(false, k === j.best ? '나도 그거!' : '그것도 좋아', g.why(s, c)); else tell(true, `${doing(j.best)} ${g.loss(j.loss)} 나았어`, g.why(s, c));
  }
  s = g.act(s, k); turn();
}
function settle() {
  const gain = g.gain(s), end = g.done ? g.done(s) : n >= g.rounds; sum += gain; if (g.rivals) talk(); render(); if (gain > 0) navigator.vibrate?.(25);
  $('felt').append(cap(g.ended(s), g.unit && el('b', {}, ` ${plus(gain)}`))); if (end) later(finish, g.rounds > 1 ? 1100 : 700); else show('acts', btn('다음 판', next, { className: 'wide top' }));
}
function close(word, mean, happy, brag) { store.plays[g.id] = (store.plays[g.id] || 0) + 1; save(); const paid = reward('brain:card:' + kstDate(Date.now()), 10, '카드방에서 한 판'); show('acts'); show('rue'); $('hint').hidden = true; $('cheer').src = pic('korong', happy ? 'love' : 'cry'); $('word').textContent = word; $('mean').textContent = mean + (paid ? '. 평원에 뼈다귀 10개 보냈어' : ''); $('send').dataset.t = `코롱 카드방 ${g.name}\n${brag}`; $('over').hidden = false; setTimeout(() => $('over').scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); }
function finish() {
  const score = all ? Math.round(100 * right / all) : null; store.best[g.id] = g === ONE ? (store.best.one || 0) + (sum > 0) : Math.max(store.best[g.id] ?? -Infinity, sum);
  close(g === ONE ? (sum > 0 ? '이겼다!' : '졌어') : `${plus(sum)}개`, score === null ? '이번엔 훈수를 먼저 들어서 점수는 없어' : `훈수 점수 ${score}점. ${all}번 골라서 ${right}번 잘 골랐어`, sum > 0, (g.unit ? `뼈다귀 ${plus(sum)}개` : sum > 0 ? '이겼어' : '졌어') + (score === null ? '' : `, 훈수 점수 ${score}점`));
  if (all) show('rue', el('li', {}, el('b', {}, worst ? '제일 아까운 순간' : '아까운 순간이 하나도 없어'), worst ? `${worst.text}. ${worst.gain} 차이` : sum > 0 ? '이대로만 하면 돼' : '졌어도 운이 없었던 거야'));
}

/* ---------- drills ---------- */
let lives, hits;
const press = (text, f) => { $('acts').className = ''; show('acts', btn(text, f, { className: 'wide top' })); };
function ready() { hits = 0; lives = 3; show('score'); show('felt', row('', ...(g.id === 'gone' ? [9, 10, 'back', 12] : [12, 25]).map(c => paper(c, g.id === 'gone' ? 'mid' : 'big')))); press('시작', () => { $('how').hidden = true; n = 0; if (g.id === 'gone') flash(); else ask(); }); }
const record = (id, unit) => { const old = store.best[id] || 0; store.best[id] = Math.max(old, hits); return hits > old ? '최고 기록이야' : `최고 기록은 ${old}${unit}`; };
function flash() {
  const m = D.missing(hits, rnd); let i = 0; $('coach').hidden = true; show('acts'); show('score', el('span', {}, `${hits}번 맞힘`), el('b', {}, `기회 ${lives}번`)); scrollTo(0, 0);
  show('felt', cap(`${m.suits.map(x => SUIT_NAME[x]).join(', ')}에서 ${m.gone.length}장이 빠졌어`), row('', paper('back', 'huge'))); const step = () => { if (i === m.seen.length) return pickGone(m); show('felt', cap(`${m.seen.length - i}장 남음`), row('', paper(m.seen[i++], 'huge new'))); later(step, m.ms); }; later(step, 1300);
}
function pickGone(m) {
  const got = [], all = deck().filter(c => m.suits.includes(suit(c))), k = m.gone.length;
  const grade = () => {
    const ok = m.gone.every(c => got.includes(c)); [...cards.children].forEach((b, i) => { const was = m.gone.includes(all[i]), my = got.includes(all[i]); b.disabled = true; b.style.filter = was || my ? 'none' : ''; b.classList.remove('sel'); if (was) b.classList.add('win'); else if (my) b.classList.add('miss'); });
    if (ok) { hits++; tell(false, '맞았어!', hits < D.STEPS.length ? '다음은 조금 더 어려워' : '이게 제일 빠른 거야'); } else { lives--; tell(true, `안 나온 건 ${m.gone.map(nameOf).join(', ')}`, lives ? `기회 ${lives}번 남았어` : '기회를 다 썼어'); }
    if (lives) press('다음', flash); else press('결과 보기', () => close(`${hits}번 맞힘`, record('gone', '번'), hits > 2, `빠진 카드를 ${hits}번 맞혔어`));
  };
  const cards = row('', ...all.map(c => paper(c, all.length > 13 ? 'tiny' : 'mid', e => { if (got.includes(c) || got.length === k) return; got.push(c); e.currentTarget.classList.add('sel'); if (got.length === k) grade(); }))); show('felt', cap(k > 1 ? `안 나온 카드 ${k}장은?` : '안 나온 카드는?'), cards);
}
function ask() {
  if (n === 10) return close(`10문제 중 ${hits}개`, record('who', '개'), hits > 6, `10문제 중 ${hits}개 맞혔어`); n++;
  const d = D.duel(rnd), bar = el('i'), side = (c, name) => el('div', { className: 'side' }, row('tight', ...c.map(x => paper(x, 'duo'))), el('span', { className: 'cap' }, name)); $('coach').hidden = true; show('score', el('span', {}, `${n}번째, 모두 10문제`), el('b', {}, `${hits}개 맞힘`));
  show('felt', el('div', { className: 'fuse' }, bar), row('', ...d.board.map(c => paper(c, 'mid'))), el('div', { className: 'seats' }, side(d.a, '왼쪽'), side(d.b, '오른쪽')));
  const burn = bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 10000, fill: 'forwards' }), answer = k => {
    stop(); burn.pause(); const ok = k === d.win, x = P.handName(d.x), y = P.handName(d.y); hits += ok; $('felt').querySelectorAll('.side').forEach((b, i) => { if (d.win === 'ab'[i] || d.win === 'tie') b.querySelectorAll('.c').forEach(c => c.classList.add('win')); });
    tell(!ok, ok ? '맞았어!' : `${k ? '' : '시간 끝. '}${d.win === 'tie' ? '비긴 거야' : `${d.win === 'a' ? '왼쪽' : '오른쪽'}이 이겼어`}`, `왼쪽 ${x}, 오른쪽 ${y}${d.win !== 'tie' && x === y ? '. 나머지 카드에서 갈렸어' : ''}`); press(n === 10 ? '결과 보기' : '다음', ask);
  };
  later(() => answer(null), 10000); $('acts').className = 'three'; show('acts', btn('왼쪽', () => answer('a')), btn('비김', () => answer('tie')), btn('오른쪽', () => answer('b')));
}

$('hint').onclick = () => { const c = think(); heard = true; tell(false, `나라면 ${labelOf(judge(c, Object.keys(c.ev)[0]).best)}`, g.why(s, c)); render(); };
$('more').onclick = () => { scrollTo(0, 0); begin(); }; $('leave').onclick = hall; $('help').onclick = () => { const h = $('how'); h.hidden = !h.hidden; $('help').setAttribute('aria-expanded', String(!h.hidden)); if (!h.hidden) scrollTo(0, 0); };
$('send').onclick = async () => { const text = `${$('send').dataset.t}. 너는?\nhttps://dungsk.github.io/kolong-brain/cards.html#${g.id}`, b = $('send'); try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); b.textContent = '글을 복사했어'; setTimeout(() => { b.textContent = '친구한테 자랑하기'; }, 2000); } } catch { /* closed the sheet */ } };
const go = () => { const id = location.hash.slice(1); if (gameOf(id)) open(id); else hall(); }; addEventListener('hashchange', () => { if (location.hash) go(); }); go();
