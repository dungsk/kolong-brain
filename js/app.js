// App shell: home (game list, today's quiz, practice log), routing (#home #play/<id>/<level> #quiz #stats), ?dev=1 panel + notes.
// The practice log lives in this device's localStorage under one key (plan.md A1). Rules and numbers come from core.js.
import { $, el, toast } from './ui.js';
import { reward } from './bones.js';
import * as C from './core.js';
import * as T from './texts.js';
import { GAMES, byId } from './games/registry.js';
import { startPlay } from './play.js';
import { devGame, devQuiz, devPlain, strategyFor } from './dev-view.js';

const KEY = 'kolong-brain';
const params = new URLSearchParams(location.search);
const DEV = params.get('dev') === '1';
const FIXED_SEED = /^\d+$/.test(params.get('seed') || '') ? Number(params.get('seed')) : null; // for tests and shared practice
const main = $('main');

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

// ---- screens ----
let playing = null;
function hello(sprite, text) {
  return el('div', { className: 'hello', 'aria-hidden': 'true' }, el('img', { src: `sprites/${sprite}.webp`, alt: '' }), el('p', { className: 'say' }, text));
}

async function home() {
  devScreen = { id: 'home', name: '홈', data: () => devPlain('홈', [['기록 수', String(save.records.length)], ['열린 레벨', GAMES.map(g => `${g.name} ${C.openLevels(save, g.id).length}`).join(', ')]]) };
  const timer = el('label', { className: 'hm-timer' }, el('input', { type: 'checkbox', checked: !!save.timer, onchange: e => store({ ...save, timer: e.target.checked }) }),
    ' 타이머 모드 (야구 한 턴 30초, 경매 한 라운드 15초)');
  const cards = C.homeList(save, GAMES).map(g => el('article', { className: 'card hm-game', 'data-game': g.id },
    el('h3', {}, g.name), el('p', { className: 'muted' }, g.blurb),
    el('details', { className: 'hm-rules' }, el('summary', {}, '규칙 보기'), ...T.RULES[g.id].lines.map(l => el('p', {}, l))),
    el('div', { className: 'hm-levels', role: 'group', 'aria-label': `${g.name} 난이도` }, ...C.LEVELS.map(lv => {
      const open = g.levels.includes(lv);
      return el('a', { className: 'btn small' + (lv === 'easy' ? '' : ' plain') + (open ? '' : ' hm-locked'), ...(open ? { href: `#play/${g.id}/${lv}` } : {}),
        'data-level': lv, 'aria-disabled': open ? 'false' : 'true', title: open ? '' : '아래 레벨을 한 번 이기면 열려' }, open ? C.LEVEL_NAME[lv] : `${C.LEVEL_NAME[lv]} 잠김`);
    }))));
  const quizCard = el('article', { className: 'card hm-quiz', hidden: true });
  main.replaceChildren(hello('main', T.pick(T.HOME_SAY, C.dayIndex(C.kstDate(Date.now())))), quizCard, ...cards, timer,
    el('p', { className: 'muted center hm-note' }, '레벨은 쉬움부터 열려 있어. 한 번 이기면 다음 레벨이 열려.'));
  refreshDev();
  const q = await loadQuiz();
  if (!q) return;
  const t = todayQuiz(q, Date.now()), day = save.quiz[t.date];
  const done = day ? Object.keys(day.answers).length : 0;
  quizCard.hidden = false;
  quizCard.replaceChildren(el('h3', {}, '오늘의 퀴즈'),
    el('p', { className: 'muted' }, done >= t.items.length ? '오늘 세 문제는 다 풀었어. 다시 풀기는 연습으로만 남아.' : `상황판단 세 문제. 첫 답만 기록돼. 지금 ${done}/${t.items.length}`),
    el('a', { className: 'btn', href: '#quiz' }, done ? '이어서 보기' : '풀러 가기'));
}

function play(id, level) {
  const game = byId(id);
  if (!game || !C.openLevels(save, id).includes(level)) { location.hash = '#home'; return; }
  const seed = FIXED_SEED ?? C.seedFrom(Date.now());
  devScreen = { id, name: game.name, data: () => (playing && playing.state() ? devGame(game, playing.state(), level) : devPlain(game.name, [['상태', '시작 전']])) };
  main.replaceChildren();
  startPlay(main, { game, level, seed, timer: !!save.timer,
    record: rec => store(C.addRecord(save, rec)),
    onState: () => refreshDev(),
    again: () => { FIXED_SEED == null ? route() : play(id, level); } }).then(p => { playing = p; refreshDev(); });
}

async function quiz() {
  const q = await loadQuiz();
  if (!q) { main.replaceChildren(hello('tired', '퀴즈 문제를 아직 못 가져왔어. 조금 뒤에 다시 와 줘.'), el('a', { className: 'btn plain', href: '#home' }, '홈으로')); return; }
  const t = todayQuiz(q, Date.now());
  devScreen = { id: 'quiz', name: '퀴즈', data: () => devQuiz(t) };
  const opened = Date.now();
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
      if (C.quizPerfect(save, t.date, t.items.map(x => x.id)) && reward(C.quizRewardId(t.date), C.REWARD, '두뇌 대결 오늘의 퀴즈 3문제 정답')) toast(T.REWARD_SAY.quiz);
      refreshDev();
    };
    draw();
    return box;
  });
  main.replaceChildren(hello('front', '오늘 세 문제야. 처음 고른 답만 기록되니까 천천히 읽고 골라.'), ...cards, el('a', { className: 'btn plain', href: '#home' }, '홈으로'));
  refreshDev();
}

async function stats() {
  devScreen = { id: 'stats', name: '기록', data: () => devPlain('연습 기록', [['기록 수', String(save.records.length)], ['퀴즈 날짜 수', String(Object.keys(save.quiz).length)]]) };
  const gs = C.gameStats(save, GAMES);
  const bar = rate => { const b = el('span', { className: 'st-bar' }, el('i', {})); b.firstChild.style.width = `${rate || 0}%`; return b; };
  const cards = gs.map(g => el('article', { className: 'card st', 'data-game': g.id }, el('h3', {}, g.name),
    g.n ? el('table', { className: 'st-table' }, el('thead', {}, el('tr', {}, ...['레벨', '승', '무', '패', '승률', ''].map(h => el('th', {}, h)))),
      el('tbody', {}, ...g.rows.filter(r => r.n).map(r => el('tr', {}, el('td', {}, C.LEVEL_NAME[r.level] + (r.timer ? ' 타이머' : '')),
        el('td', {}, String(r.win)), el('td', {}, String(r.draw)), el('td', {}, String(r.loss)), el('td', {}, `${r.rate}%`), el('td', {}, bar(r.rate)))))) : el('p', { className: 'muted' }, '아직 한 판도 안 했어.'),
    g.tries && g.tries.n ? el('p', {}, `맞힌 판 평균 시도: 최근 10판 ${g.tries.last10}번, 전체 ${g.tries.all}번`) : null,
    g.memory && g.n ? el('p', {}, `최고 ${g.memory.best}${g.id === 'digits' ? '자리' : '칸'}, 라운드 정답률 ${g.memory.accuracy ?? 0}%, 최근 판 최고 기록: ${g.memory.trend.join(' → ')}`) : null));
  const q = await loadQuiz();
  const qs = q ? C.quizStats(save, q.items) : [];
  const quizCard = q ? el('article', { className: 'card st', 'data-game': 'quiz' }, el('h3', {}, '오늘의 퀴즈'),
    qs.length ? el('table', { className: 'st-table' }, el('thead', {}, el('tr', {}, ...['유형', '푼 수', '정답률', '평균 시간'].map(h => el('th', {}, h)))),
      el('tbody', {}, ...qs.map(r => el('tr', {}, el('td', {}, typeName(r.type)), el('td', {}, String(r.n)), el('td', {}, `${r.rate}%`), el('td', {}, `${r.secs}초`))))) : el('p', { className: 'muted' }, '아직 푼 문제가 없어.')) : null;
  main.replaceChildren(hello('default', '이 기기에 남은 연습 기록이야. 최근 300판까지 모아 둬.'), ...cards, quizCard, el('a', { className: 'btn plain', href: '#home' }, '홈으로'));
  refreshDev();
}

function route() {
  if (playing) { playing.stop(); playing = null; }
  const [name, id, level] = location.hash.slice(1).split('/');
  if (name === 'play') play(id, level || 'easy');
  else if (name === 'quiz') quiz();
  else if (name === 'stats') stats();
  else home();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
if (DEV) mountDev();
route();
if ('serviceWorker' in navigator && !DEV && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
