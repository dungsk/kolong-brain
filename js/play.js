// Game screen: runs one game from the registry (turns, AI, timers), then shows the result, review cards and saves the record.
// Rules and AI stay in js/games/<id>.js; drawing stays in js/games/<id>-view.js. This file only wires them together.
import { el, toast } from './ui.js';
import { reward } from './bones.js';
import * as C from './core.js';
import * as T from './texts.js';

const TIMER_SECS = { baseball: 30, auction: 15 };
const SPRITE = { win: 'lying', loss: 'main-hearts', draw: 'curious' };

// opts: { game, level, timer, seed, record(rec), onState(state) }
export async function startPlay(host, opts) {
  const { game, level } = opts;
  const mod = await import(`./games/${game.id}-view.js`);
  const seed = opts.seed;
  const timed = !!opts.timer && TIMER_SECS[game.id] != null;
  const goal = game.players.length === 1 ? game.view(game.init(seed, { level })).goal : null;
  const rules = T.RULES[game.id];
  const hello = el('div', { className: 'hello', 'aria-hidden': 'true' }, el('img', { src: 'sprites/curious.webp', alt: '' }),
    el('p', { className: 'say' }, T.pick(T.TEASE[game.id], seed)));
  const info = el('details', { className: 'card pl-rules' }, el('summary', {}, rules.title),
    ...rules.lines.map(l => el('p', {}, l)), goal ? el('p', { className: 'pl-goal' }, T.goalText(game.id, level, goal)) : null,
    timed ? el('p', { className: 'pl-goal' }, `타이머 켜짐: ${T.TIMER_NOTE[game.id]}. ${T.TIMEOUT[game.id]}`) : null);
  const clock = el('div', { className: 'pl-clock', hidden: true, role: 'timer' });
  const body = el('div', { className: 'pl-body' });
  const after = el('div', { className: 'pl-after' });
  host.replaceChildren(hello, el('div', { className: 'pl-title' }, el('h2', {}, game.name), el('span', { className: 'pl-chip' }, C.LEVEL_NAME[level])), info, clock, body, after);

  let state = null, moves = [], token = 0, timers = [];
  const aiRng = C.mulberry32((seed ^ 0x9e3779b9) >>> 0);
  const clear = () => { timers.forEach(t => clearTimeout(t) || clearInterval(t)); timers = []; clock.hidden = true; };

  function begin(initOpts) {
    state = game.init(seed, { ...initOpts, level });
    moves = [];
    draw();
  }
  function draw() {
    clear();
    const mine = ++token, v = game.view(state, 'me');
    mod.render(body, v, { onMove: m => { if (mine === token) step(m); } });
    opts.onState && opts.onState(state);
    if (game.isOver(state)) return;
    if (v.phase === 'show') timers.push(setTimeout(() => { if (mine === token) step('seen'); }, v.showMs));
    if (timed) {
      let left = TIMER_SECS[game.id];
      const tick = () => { clock.hidden = false; clock.textContent = `남은 시간 ${left}초`; clock.classList.toggle('hot', left <= 5); };
      tick();
      timers.push(setInterval(() => {
        left--; tick();
        if (left <= 0 && mine === token) { toast(T.TIMEOUT[game.id]); step(game.id === 'auction' ? v.hand[0] : null); }
      }, 1000));
    }
  }
  function step(myMove) {
    clear();
    const m = { me: myMove };
    if (game.toMove(state).includes('ai')) m.ai = game.aiMove(game.view(state, 'ai'), level, aiRng).move;
    moves.push(m);
    state = game.apply(state, m);
    draw();
    if (game.isOver(state)) finish();
  }

  function finish() {
    const winner = game.winner(state), result = C.resultOf(winner), now = Date.now(), date = C.kstDate(now);
    const rec = { gameId: game.id, level, seed, opts: game.id === 'baseball' ? { mySecret: state.secret.me } : {}, moves, result,
      stats: game.stats(state), timer: timed, date, at: now };
    opts.record(rec);
    const paid = result === 'win' && reward(C.winRewardId(date), C.REWARD, '두뇌 대결 오늘 첫 승리');
    const solo = game.players.length === 1;
    const say = solo ? T.pick(T.MEMORY_AFTER[result === 'win' ? 'win' : 'loss'], seed) : T.pick(T.AFTER[result], seed);
    const title = solo ? (result === 'win' ? `목표 달성! 최고 ${state.best}` : `최고 ${state.best}, 목표 ${goal}`)
      : { win: '내가 이겼다', loss: '코롱이 승리', draw: '무승부' }[result];
    const rv = game.review(state);
    const forks = solo ? rv.moments : rv.moments.filter(m => rv.summary.forks.includes(m.turn));
    const forkText = m => (game.id === 'baseball' ? T.baseballFork(m) : game.id === 'auction' ? T.auctionFork(m) : T.memoryMiss(game.id, m));
    const noFork = T.NO_FORK[solo ? 'memory' : game.id];
    after.replaceChildren(el('section', { className: 'card pl-result', 'data-result': result },
      el('div', { className: 'pl-res-top' }, el('img', { src: `sprites/${SPRITE[result]}.webp`, alt: '' }),
        el('div', {}, el('h3', {}, title), el('p', {}, say))),
      paid ? el('p', { className: 'pl-bone' }, T.REWARD_SAY.win) : null,
      el('h4', { className: 'pl-h4' }, '갈림길'),
      ...(forks.length ? forks.map(m => el('p', { className: 'pl-fork' }, forkText(m))) : [el('p', { className: 'pl-fork' }, noFork)]),
      el('div', { className: 'row' },
        el('a', { className: 'btn', href: `#play/${game.id}/${level}` , onclick: e => { e.preventDefault(); opts.again(); } }, '한 판 더'),
        el('a', { className: 'btn plain', href: '#home' }, '다른 놀이'))));
    if (paid) toast(T.REWARD_SAY.win);
  }

  if (mod.setup) mod.setup(body, { onReady: secret => begin({ mySecret: secret }), randomCode: game.randomCodes(seed) });
  else begin({});
  return { stop: () => { token++; clear(); }, state: () => state };
}
