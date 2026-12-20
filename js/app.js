// 코롱 탐정 사무소, the shell: the office (today's case and three drawers), a game on the desk, the log, ?dev=1 panel + notes.
// Addresses: #case, #<game id>, #quiz, #stats. The old #play/<id>/<level> still works.
// The practice log lives in this device's localStorage under one key (plan.md A1). Rules and numbers come from core.js.
import { $, el, toast, copyText } from './ui.js';
import { NAME, iga, eul } from './mind/kit.js';
import { pic } from '../../kolong/js/friends.js';
import { reward } from './bones.js';
import * as C from './core.js';
import * as T from './texts.js';
import { GAMES, byId } from './games/registry.js';
import { MEMORY } from './mind/memory.js';
import { REASON } from './mind/reason.js';
import { ARGUE } from './mind/argue.js';
import { daily, parts } from './mind/case.js';
import { mount } from './table.js';
import { cover } from './covers.js';
import { startPlay } from './play.js';
import { devGame, devQuiz, devPlain, strategyFor } from './dev-view.js';

const KEY = 'kolong-brain';
const params = new URLSearchParams(location.search);
const DEV = params.get('dev') === '1';
const FIXED_SEED = /^\d+$/.test(params.get('seed') || '') ? Number(params.get('seed')) : null; // for tests and shared practice
const main = $('desk'), log = k => { try { count(k); } catch (e) { /* counter blocked */ } };
// the four older games keep their own rules and screens (play.js); here they are files like the others
const old = (id, name, say) => ({ id, name, say, old: true, levels: ['쉬움', '보통', '어려움'], how: T.RULES[id].lines });
const QUIZ = { id: 'quiz', name: '오늘의 세 문제', say: '회사 시험식 상황 문제', levels: ['오늘'] };
const DRAWERS = [
  ['memory', '기억', '기억 서랍', '본 것, 들은 것, 놔둔 것', [...MEMORY, old('digits', '숫자 기억', '외우고, 거꾸로도 대기'), old('grid', '불 켜진 창문', '누구 집에 불이 켜졌더라')]],
  ['reason', '추리', '추리 서랍', '아닌 것을 지우면 남는 것', [...REASON, old('baseball', '숫자 야구', '세 자리 먼저 맞히기'), old('auction', '뼈다귀 경매', '코롱이 손패 읽기'), QUIZ]],
  ['argue', '논증', '논증 서랍', '목소리 말고 이유로 이기기', ARGUE],
];
const gameOf = id => (id === 'case' ? daily : DRAWERS.flatMap(d => d[4]).find(g => g.id === id)), drawerOf = id => DRAWERS.find(d => d[4].some(g => g.id === id));
const rankOf = ([, part, , , games]) => C.rank(C.points(save, games.map(g => g.id), part));

let save = load();
function load() { try { return C.parseSave(localStorage.getItem(KEY)); } catch (e) { return C.emptySave(); } }
function store(next) {
  save = next;
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { toast('이 기기에 기록을 남기지 못했어. 저장 공간을 확인해 줘.'); }
}

// ---- quiz data (written by another worker; the app runs without it and hides the quiz) ----
let quizMod = null;
async function loadQuiz() {
  if (quizMod !== null) return quizMod;
  try {
    const [d, q] = await Promise.all([import('./quiz/data.js'), import('./quiz/quiz.js')]);
    quizMod = { items: d.QUESTIONS, types: d.TYPES || {}, todaySet: q.todaySet };
  } catch (e) { quizMod = false; }
  return quizMod;
}
// the set comes from quiz.js (KST day); the record key is the same KST date
function todayQuiz(q, now) {
  const t = q.todaySet(new Date(now));
  return { date: C.kstDate(now), set: t.set, items: t.questions.filter(Boolean) };
}
const typeName = t => (quizMod && quizMod.types[t]) || t;

// ---- dev panel (?dev=1 only) ----
let devScreen = { id: 'home', name: '홈', data: () => devPlain('홈', [['기록 수', String(save.records.length)]]) };
let strategy = null, notes = null;
const devBody = el('div', { className: 'dv-body' }), devStrat = el('div', { className: 'dv-strat' });
function drawTable(model) {
  return [el('summary', {}, `개발자 보기: ${model.title}`),
    ...model.sections.map(s => el('section', { className: 'dv-sec' }, el('h4', {}, s.h),
      el('table', {}, el('tbody', {}, ...s.rows.map(([k, v]) => el('tr', {}, el('th', {}, k), el('td', {}, v)))))))];
}
function refreshDev() {
  if (!DEV) return;
  devBody.replaceChildren(el('details', { id: 'devPanel', className: 'card dv', open: true }, ...drawTable(devScreen.data())));
  const st = strategyFor(strategy, devScreen.id);
  devStrat.hidden = !st;
  devStrat.replaceChildren(...(st ? [el('details', { className: 'card dv dv-st', open: true }, el('summary', {}, `전략: ${st.title}`),
    ...st.sections.map(s => el('section', { className: 'dv-sec' }, el('h4', {}, s.h), ...s.lines.map(l => el('p', {}, l)))))] : []));
  if (notes) notes.refresh();
}
async function mountDev() {
  const notesHost = el('div', { id: 'devNotes' });
  $('devHost').append(devBody, devStrat, notesHost);
  const { mountDevNotes } = await import('./devnotes.js');
  notes = mountDevNotes(notesHost, { app: '두뇌', screen: () => devScreen.name });
  // private strategy notes are read only on this machine, so the public site never asks for a file it does not have
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {
    try { const r = await fetch('dev-private/strategy.json', { cache: 'no-store' }); strategy = r.ok ? await r.json() : null; } catch (e) { strategy = null; }
  }
  refreshDev();
}

// ---- the office ----
let playing = null;
const today = () => C.kstDate(Date.now()), caseRng = date => C.mulberry32(C.seedFrom(C.dayIndex(date) * 37 + 11));
const won = id => (save.mind[id]?.w || []).reduce((a, b) => a + b, 0), clock = s => (s < 60 ? `${s}초` : `${s / 60 | 0}분${s % 60 ? ` ${s % 60}초` : ''}`), dayName = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;

function home() {
  $('office').hidden = false; $('table').hidden = true; document.title = '코롱 탐정 사무소';
  devScreen = { id: 'home', name: '홈', data: () => devPlain('홈', [['기록 수', String(save.records.length)], ['서랍', DRAWERS.map(d => `${d[1]} ${rankOf(d).name}`).join(', ')]]) };
  const date = today(), c = daily.make(0, caseRng(date)), done = save.cases[date], run = C.streak(save, date);
  $('lead').textContent = T.pick(T.HOME_SAY, C.dayIndex(date));
  // everyone makes the same face here: the faces in the photo are a question later
  $('today').replaceChildren(el('div', { className: 'lineup' }, ...c.intro.scene.people.map(p => el('img', { src: pic(p.id, 'smug'), alt: NAME[p.id] }))),
    el('div', { className: 'brief' }, el('p', { className: 'day' }, `${dayName(date)} 사건${run > 1 ? `, ${run}일째 출근 중` : ''}`), el('h2', {}, `${iga(c.loot)} 사라졌다`),
      el('p', {}, done ? `${done.win ? '네가 해결했어' : '범인을 놓쳤어'}. ${Object.entries(done.parts).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(', ')}, ${clock(done.secs)}` : '범인은 이 넷 중 하나야. 사진을 보고, 거짓말을 잡고, 변명까지 꺾으면 끝. 삼 분이면 돼'),
      el('a', { className: 'go', href: '#case' }, done ? '사건 다시 보기' : '사건 맡기'), done ? el('button', { type: 'button', className: 'send', onclick: e => brag(done, date, e.currentTarget) }, '친구한테 넘기기') : null));
  $('drawers').replaceChildren(...DRAWERS.map(d => {
    const [id, , name, say, games] = d, k = rankOf(d), bar = el('i'); bar.style.width = `${k.part * 100}%`;
    return el('section', { className: 'drawer ' + id }, el('div', { className: 'front' }, el('h2', {}, name), el('p', {}, say), el('div', { className: 'grade' }, el('b', {}, k.name), el('span', { className: 'meter' }, bar), el('small', {}, k.next ? `${k.next}까지 ${k.left}점` : '꼭대기'))),
      el('div', { className: 'files' }, ...games.map(g => { const n = won(g.id); return el('a', { className: 'file', href: '#' + g.id, 'data-game': g.id }, cover(g.id), el('b', {}, g.name), el('small', {}, g.say), n ? el('small', { className: 'won' }, `${n}번 해결`) : null); })));
  }));
  const kept = save.house, hours = kept ? (Date.now() - kept.at) / 36e5 : 0; $('again').hidden = hours < 6;
  if (hours >= 6) $('again').replaceChildren(el('p', {}, el('b', {}, `${hours < 18 ? '아까' : hours < 36 ? '어제' : `${Math.round(hours / 24)}일 전에`} 집에 놔둔 물건 ${kept.put.length}개`), '아직 기억나? 잊을 만할 때 꺼내 봐야 오래 남아'), el('a', { className: 'go', href: '#palace/again' }, '찾으러 가기'));
  refreshDev();
}
async function brag(rec, date, btn) {
  const text = `코롱 탐정 사무소, ${dayName(date)} 사건\n${Object.entries(rec.parts).map(([k, [a, b]]) => `${k} ${'O'.repeat(a)}${'X'.repeat(b - a)}`).join('  ')}\n${clock(rec.secs)} 걸림. 범인은 말 안 해 줌\nhttps://dungsk.github.io/kolong-brain/#case`;
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  if (await copyText(text)) { const was = btn.textContent; btn.textContent = '글을 복사했어'; setTimeout(() => { btn.textContent = was; }, 2000); } else toast('복사가 안 됐어. 한 번 더 눌러 줘');
}

// ---- a game on the desk ----
const level = { id: '', lv: 0 };
function table(g, pickLevel) {
  const d = drawerOf(g.id), many = pickLevel && g.levels.length > 1;
  $('office').hidden = true; $('table').hidden = false; document.title = `${g.name}, 코롱 탐정 사무소`; $('table').className = d ? d[0] : 'case'; $('name').textContent = g.name;
  $('how').replaceChildren(...(g.how || []).map(t => el('li', {}, t))); $('help').hidden = !g.how; $('how').hidden = !g.how || !!save.mind[g.id] || g.id === 'case'; $('help').setAttribute('aria-expanded', String(!$('how').hidden));
  $('levels').hidden = !many; $('levels').className = g.levels.length > 3 ? 'six' : '';
  $('levels').replaceChildren(...(many ? g.levels.map((t, i) => el('button', { type: 'button', 'aria-pressed': String(i === level.lv), 'data-level': i, onclick: () => pickLevel(i) }, t, save.mind[g.id]?.w[i] ? el('i', { 'aria-label': '해결함' }, '✓') : null)) : []));
  $('timer').hidden = !(g.id in T.TIMER_NOTE); $('timer').firstElementChild.checked = !!save.timer; $('timer').lastChild.textContent = ` 시간 재기 (${T.TIMER_NOTE[g.id]})`;
}
const stop = () => { if (playing) playing.stop(); playing = null; };
/** Plays `g`. The level is the first one not won yet, unless the person picked one. */
function play(g, lv, again) {
  stop(); const w = save.mind[g.id]?.w || [], first = g.levels.findIndex((_, i) => !w[i]);
  if (level.id !== g.id || lv !== undefined) { level.id = g.id; level.lv = lv ?? (first < 0 ? g.levels.length - 1 : first); }
  table(g, again ? null : i => play(g, i)); log('brain-' + g.id); const now = level.lv, seed = FIXED_SEED ?? C.seedFrom(Date.now());
  if (g.old) {
    const key = C.LEVELS[now], game = byId(g.id), mine = {}; playing = { stop() { mine.gone = true; } }; const me = playing;
    devScreen = { id: g.id, name: g.name, data: () => (playing?.state?.() ? devGame(game, playing.state(), key) : devPlain(g.name, [['상태', '시작 전']])) };
    startPlay(main, { game, level: key, seed, timer: !!save.timer, record: rec => { const was = rankOf(drawerOf(g.id)); store(C.logMind(C.addRecord(save, rec), g.id, now, rec.result === 'win')); grew(g, was); $('how').hidden = true; }, onState: () => refreshDev(), again: () => play(g) })
      .then(p => { if (mine.gone || playing !== me) p.stop(); else playing = p; refreshDev(); });
    return;
  }
  const isCase = g.id === 'case', date = today(), began = Date.now();
  devScreen = { id: g.id, name: g.name, data: () => devPlain(g.name, [['단계', g.levels[now]], ['씨앗', String(seed)]]) };
  playing = mount(main, { game: g, lv: now, rng: isCase ? caseRng(date) : C.mulberry32(seed), opt: again ? { again: save.house.put } : undefined, onEnd: (e, s) => finish(g, now, e, s, { date, secs: Math.max(1, Math.round((Date.now() - began) / 1000)), again }) });
  refreshDev();
}
/** Says so when a drawer went up a rank, and gives the rank now. */
function grew(g, was) { const d = drawerOf(g.id), k = rankOf(d); if (k.i > was.i) toast(`${d[1]} ${k.name} 달성!`, 3.5); return k; }
function finish(g, lv, e, s, { date, secs, again }) {
  const d = drawerOf(g.id), was = d && rankOf(d), isCase = g.id === 'case', first = isCase && !save.cases[date];
  if (isCase) store(C.logCase(save, date, { parts: parts(s), secs, win: e.win })); else store(C.logMind(save, g.id, lv, e.win));
  if (e.keep) store({ ...save, house: { put: e.keep, at: Date.now() } });
  if (again) store({ ...save, house: e.win ? null : { ...save.house, at: Date.now() } });
  const k = d && grew(g, was), up = e.win && !again && lv < g.levels.length - 1, paid = e.win && reward(C.winRewardId(date), C.REWARD, '탐정 사무소 오늘 첫 해결');
  const score = isCase ? Object.entries(parts(s)).map(([n, [a, b]]) => `${n} ${a}/${b}`).join(', ') : ['who', 'door', 'fight'].includes(g.id) ? '' : `${e.score[1]}개 중 ${e.score[0]}개`;
  const line = [isCase && e.win ? `범인은 ${NAME[s.bad]}. ${eul(s.loot)} 돌려받았어` : e.more, score, isCase || g.id === 'who' ? `${clock(secs)} 걸림` : ''].filter(Boolean).join('. ');
  main.replaceChildren(el('section', { className: 'verdict ' + (e.win ? 'win' : 'lose'), 'data-result': e.win ? 'win' : 'loss' },
    el('img', { src: isCase ? pic(s.bad, e.win ? 'cry' : 'smug') : e.face ? pic(e.face, e.win ? 'cry' : 'smug') : pic('korong', e.win ? 'love' : 'cry'), alt: '' }), el('span', { className: 'stamp', 'aria-hidden': 'true' }, e.win ? '해결' : '미제'),
    el('h2', { tabIndex: -1 }, e.text), el('p', {}, line), isCase && !first ? el('p', { className: 'small' }, '오늘 기록은 처음 푼 걸로 남아') : null, e.win && e.keep ? el('p', { className: 'small' }, '내일 다시 와. 안 잊었는지 물어볼게') : null,
    paid ? el('p', { className: 'small' }, '오늘 첫 해결이라 평원에 뼈다귀 10개를 보냈어') : null),
  ...(g.tip ? [el('section', { className: 'tip' }, el('h3', {}, '탐정 수첩'), el('p', {}, g.tip))] : []),
  el('div', { className: 'acts' }, isCase ? el('button', { type: 'button', className: 'go', onclick: ev => brag(save.cases[date], date, ev.currentTarget) }, '친구한테 넘기기') : again ? null : el('button', { type: 'button', className: 'go', onclick: () => play(g, up ? lv + 1 : lv) }, up ? `다음: ${g.levels[lv + 1]}` : '한 판 더'),
    el('a', { className: 'plain', href: '#home' }, k ? `${d[1]} ${k.name}. 사무소로` : '서랍 열어 보기')));
  $('how').hidden = true; main.querySelector('h2').focus({ preventScroll: true }); scrollTo(0, 0); refreshDev();
}

async function quiz() {
  const q = await loadQuiz();
  if (!q) { table(QUIZ); main.replaceChildren(el('p', { className: 'small' }, '문제를 아직 못 가져왔어. 조금 뒤에 다시 와 줘.')); return; }
  const t = todayQuiz(q, Date.now());
  devScreen = { id: 'quiz', name: '퀴즈', data: () => devQuiz(t) };
  table(QUIZ); log('brain-quiz'); const opened = Date.now();
  const cards = t.items.map((item, k) => {
    const box = el('article', { className: 'card qz', 'data-id': item.id });
    const draw = () => {
      const first = (save.quiz[t.date] || { answers: {} }).answers[item.id];
      const choices = item.choices.map((c, i) => el('button', { type: 'button', className: 'qz-choice' + (first && i === item.answer ? ' right' : '') + (first && i === first.choice && !first.ok ? ' wrong' : ''),
        'data-choice': i, onclick: () => choose(i) }, el('b', {}, `${i + 1}`), el('span', {}, c)));
      box.replaceChildren(
        el('div', { className: 'qz-head' }, el('span', { className: 'pl-chip' }, `${k + 1}번`), el('span', { className: 'pl-chip' }, typeName(item.type)), el('span', { className: 'pl-chip' }, '★'.repeat(item.level || 1))),
        el('h3', {}, item.title), ...item.body.map(l => el('p', { className: 'qz-body' }, l)),
        el('div', { className: 'qz-choices' }, ...choices),
        first ? el('div', { className: 'qz-sol' }, el('p', { className: 'qz-verdict' }, first.ok ? '첫 답 정답! 이건 기록에 남았어.' : `첫 답은 ${first.choice + 1}번이었어. 정답은 ${item.answer + 1}번.`),
          el('h4', {}, '풀이'), el('ol', {}, ...item.steps.map(s => el('li', {}, s))),
          el('h4', {}, '왜 이 답이야?'), el('p', {}, item.why), el('h4', {}, '흔한 함정'), el('p', {}, item.trap),
          el('p', { className: 'muted' }, '다른 선택지를 눌러 봐도 기록은 그대로야. 연습으로만 봐.')) : null);
    };
    const choose = i => {
      const ok = i === item.answer, before = save;
      store(C.answerQuiz(save, t.date, t.set, item.id, i, ok, Date.now() - opened));
      if (save === before) { toast(ok ? '이번엔 맞혔네! 연습이라 기록은 안 바뀌어.' : '아쉽다. 연습이라 기록은 그대로야.'); return; }
      draw();
      const day = save.quiz[t.date].answers; if (Object.keys(day).length === t.items.length) store(C.logMind(save, 'quiz', 1, C.quizPerfect(save, t.date, t.items.map(x => x.id))));
      if (C.quizPerfect(save, t.date, t.items.map(x => x.id)) && reward(C.quizRewardId(t.date), C.REWARD, '두뇌 대결 오늘의 퀴즈 3문제 정답')) toast(T.REWARD_SAY.quiz);
      refreshDev();
    };
    draw();
    return box;
  });
  main.replaceChildren(el('p', { className: 'small' }, '처음 고른 답만 기록돼. 천천히 읽고 골라'), ...cards);
  refreshDev();
}

function stats() {
  table({ id: 'stats', name: '수사 일지', levels: [] });
  devScreen = { id: 'stats', name: '기록', data: () => devPlain('연습 기록', [['기록 수', String(save.records.length)], ['퀴즈 날짜 수', String(Object.keys(save.quiz).length)]]) };
  const olds = Object.fromEntries(C.gameStats(save, GAMES).map(g => [g.id, g])), cases = Object.values(save.cases);
  const extra = { baseball: g => (g.tries?.n ? `맞힌 판은 평균 ${g.tries.all}번 만에` : ''), digits: g => (g.memory?.best ? `최고 ${g.memory.best}자리` : ''), grid: g => (g.memory?.best ? `최고 ${g.memory.best}칸` : '') };
  main.replaceChildren(el('p', { className: 'small' }, `이 기기에만 남아. 맡은 사건 ${cases.length}건, 해결 ${cases.filter(c => c.win).length}건`), ...DRAWERS.map(d => {
    const k = rankOf(d), rows = d[4].filter(g => save.mind[g.id]);
    return el('section', { className: 'book ' + d[0], 'data-skill': d[0] }, el('h2', {}, `${d[1]} ${k.name}`), el('p', { className: 'small' }, k.next ? `${k.next}까지 ${k.left}점` : '꼭대기야'),
      rows.length ? el('ul', {}, ...rows.map(g => { const m = save.mind[g.id]; return el('li', {}, el('b', {}, g.name), el('span', { className: 'run', role: 'img', 'aria-label': `최근 ${m.last.length}판 중 ${m.last.filter(Boolean).length}번 이김` }, ...m.last.map(x => el('i', { className: x ? 'ok' : '' }))), el('small', {}, [`${m.n}판에 ${won(g.id)}번 해결`, extra[g.id]?.(olds[g.id])].filter(Boolean).join(', '))); })) : el('p', {}, '아직 안 열어 본 서랍이야'));
  }), el('p', { className: 'small' }, '첫 단계를 이기면 1점, 둘째는 2점, 셋째부터 3점. 한 단계에 다섯 번까지만 쳐 줘. 오늘의 사건에서 한 분야를 다 맞혀도 1점이야'));
  refreshDev();
}

function route() {
  stop(); const [name, id, lv] = location.hash.slice(1).split('/'); level.id = '';
  if (name === 'play' && gameOf(id)) play(gameOf(id), Math.max(0, C.LEVELS.indexOf(lv)));
  else if (name === 'quiz') quiz();
  else if (name === 'stats') stats();
  else if (name === 'palace' && id === 'again' && save.house) play(gameOf('palace'), Math.max(0, [5, 8, 12].indexOf(save.house.put.length)), true);
  else if (gameOf(name)) play(gameOf(name));
  else home();
  window.scrollTo(0, 0);
}
const showHow = on => { $('how').hidden = !on; $('help').setAttribute('aria-expanded', String(on)); };
$('help').onclick = () => showHow($('how').hidden);
main.addEventListener('click', e => { if (e.target.closest('[data-k=go],[data-k=next]')) showHow(false); }); // read once, then give the room back to the game
$('timer').firstElementChild.onchange = e => { store({ ...save, timer: e.target.checked }); if (level.id) play(gameOf(level.id), level.lv); };
addEventListener('hashchange', route);
if (DEV) mountDev();
route();
if ('serviceWorker' in navigator && !DEV && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
