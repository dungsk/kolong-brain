// Developer panel content (?dev=1). Pure: takes game state and returns { title, sections: [{ h, rows: [[label, value]] }] }.
// app.js draws it with textContent. Named dev-view.js (not dev.js) because lint only lets dev.js import core/texts;
// purity here is checked by tests/repo.test.mjs instead.
import { LEVEL_NAME } from './core.js';
import B, { candidates, rankGuesses } from './games/baseball.js';
import A, { think, belief, marginals } from './games/auction.js';

const r2 = x => Math.round(x * 100) / 100;
const pc = x => Math.round(x * 100) + '%';

function baseball(s, level) {
  const clues = who => s.history.filter(h => h[who]).map(h => ({ guess: h[who], ...h.res[who] }));
  const mine = candidates(clues('me')), ais = candidates(clues('ai'));
  const ai = B.aiMove(B.view(s, 'ai'), 'hard', () => 0.5);
  const myBest = mine.length > 300 ? [] : rankGuesses(mine).slice(0, 5);
  return [
    { h: '내 쪽', rows: [['남은 후보 수', String(mine.length)], ['후보 예시', mine.slice(0, 8).join(' ') || '없음'],
      ...myBest.map((g, i) => [`최선 질문 ${i + 1}`, `${g.move} (기대 남은 ${r2(g.value)}개)`])] },
    { h: `코롱이 쪽 (지금 레벨 ${LEVEL_NAME[level]}, 아래는 어려움 기준 계산)`, rows: [['코롱이 남은 후보 수', String(ais.length)],
      ...ai.why.candidates.map((c, i) => [`상위 질문 ${i + 1}`, `${c.move} (기대 남은 ${r2(c.value)}개)`])] },
    { h: '비밀 수', rows: [['내 비밀 수', s.secret.me], ['코롱이 비밀 수', s.secret.ai]] },
  ];
}

function auction(s) {
  if (s.over) return [{ h: '끝난 판', rows: [['점수', `나 ${s.score.me} : 코롱이 ${s.score.ai}`], ['상품 순서', s.prizes.join(' ')]] }];
  const t = think(A.view(s, 'ai'));
  const myBel = marginals(belief(A.view(s, 'me')));
  return [
    { h: '코롱이가 보는 내 손패', rows: [['가능한 손패 경우 수', String(t.hands)],
      ...t.cols.map(c => [`카드 ${c}`, `쥐고 있을 확률 ${pc(t.marg[c])}, 낼 것 같은 확률 ${pc(t.y[t.cols.indexOf(c)])}`])] },
    { h: '코롱이 혼합 전략 (어려움 기준)', rows: t.mine.map((c, i) => [`카드 ${c}`, `확률 ${pc(t.x[i])}, 평가값 ${r2(t.values[i])}`]) },
    { h: '상대 읽기', rows: [['모름(균형 전략)', pc(t.read.unknown)], ...t.read.styles.map(st => [st.name, pc(st.post)])] },
    { h: '내가 보는 코롱이 손패', rows: [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(c => myBel[c] > 0).map(c => [`카드 ${c}`, `쥐고 있을 확률 ${pc(myBel[c])}`]) },
    { h: '숨은 값', rows: [['코롱이 손패', [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(c => s.hands.ai & (1 << (c - 1))).join(' ')], ['상품 순서', s.prizes.join(' ')]] },
  ];
}

function memory(s) {
  return [{ h: '지금 판', rows: [['단계', s.over ? '끝' : s.phase === 'show' ? '보여 주는 중' : '떠올리는 중'], ['정답', fmt(s.answer)],
    ['지금 길이', String(s.size)], ['최고', String(s.best)], ['연속 실패', String(s.fails)], ['시드', String(s.seed)]] }];
}

// game screen: state of the running game; review rows when the game is over
export function devGame(game, s, level) {
  const sections = game.id === 'baseball' ? baseball(s, level) : game.id === 'auction' ? auction(s) : memory(s);
  if (game.isOver(s)) {
    const rv = game.review(s);
    sections.push({ h: '복기 전체', rows: rv.moments.length ? rv.moments.map(m => [`${m.turn}`, `내 수 ${fmt(m.mine)}, 더 나은 수 ${fmt(m.best)}, 손해 ${m.loss}` +
      (m.before != null ? `, 후보 ${m.before}→${m.left}` : '') + (m.note === 'contradiction' ? ', 모순' : '')]) : [['기록', '없음']] });
  }
  return { title: `${game.name} (${LEVEL_NAME[level]})`, sections };
}
const fmt = x => (x == null ? '없음' : Array.isArray(x) ? x.join(',') : String(x));

export function devQuiz(info) {
  if (!info) return { title: '오늘의 퀴즈', sections: [{ h: '데이터', rows: [['상태', '퀴즈 파일이 아직 없어요']] }] };
  return { title: '오늘의 퀴즈', sections: [{ h: `${info.date} 세트 ${info.set}`, rows: info.items.map(q => [q.id, `${q.type}, 난이도 ${q.level}, 정답 ${q.answer + 1}번`]) }] };
}

export function devPlain(title, rows) {
  return { title, sections: [{ h: '저장 상태', rows }] };
}

// strategy.json (plan.md 7): only the sections of the current screen; anything malformed is treated as missing
export function strategyFor(json, screenId) {
  const sc = json && json.v === 1 && json.screens && json.screens[screenId];
  if (!sc || !Array.isArray(sc.sections)) return null;
  const sections = sc.sections.filter(x => x && typeof x.h === 'string' && Array.isArray(x.lines))
    .map(x => ({ h: x.h, lines: x.lines.filter(l => typeof l === 'string') }));
  return sections.length ? { title: typeof sc.title === 'string' ? sc.title : '전략', sections } : null;
}
