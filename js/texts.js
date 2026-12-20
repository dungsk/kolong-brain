// Everything Korong says in the brain app, in one place so the words can be polished without touching the logic.
// Pure: no DOM, storage or network. Voice: Korong is a puppy friend who talks in warm 반말, teases a little, never scares.
// Rule texts always carry a worked example so someone who has never played can follow.
import { LEVEL_NAME } from './core.js';

// pick a line by a number (seed or count) so the same game always gets the same line
export const pick = (list, n) => list[Math.abs(Math.floor(n)) % list.length];

export const HOME_SAY = [
  '머리 쓰는 놀이 한 판 할래? 지는 쪽이 간식 양보하기다.',
  '오늘은 내가 좀 날카로워. 코끝이 촉촉하거든.',
  '방송 나가려면 연습이 최고래. 내가 상대해 줄게, 봐주진 않고.',
  '어제 진 거 아직 기억해. 오늘은 갚아 줄 차례야.',
  '숫자만 보면 꼬리가 저절로 흔들려. 얼른 골라 봐!',
];

// Korong's words after a game, from Korong's side (you won = Korong lost)
export const AFTER = {
  win: [
    '으앙, 졌다. 방금 그 수는 나도 생각 못 했어.',
    '이번 판은 네 거야. 다음엔 귀 쫑긋 세우고 덤빌게.',
    '인정! 꼬리 내리고 박수 쳐 줄게. 짝짝.',
    '어떻게 알았어? 내 머릿속을 몰래 들여다본 거지?',
  ],
  loss: [
    '헤헤, 내가 이겼다! 간식은 내가 먹을게.',
    '아깝지? 한 끗 차이였어. 그래도 이긴 건 나야.',
    '코롱이 두뇌, 오늘도 쌩쌩하네. 한 판 더 해서 갚아 봐.',
    '복기 카드 꼭 봐. 어디서 갈렸는지 거기 다 적어 놨어.',
  ],
  draw: [
    '비겼네. 서로 생각이 똑같았나 봐.',
    '무승부라니, 이건 다시 붙어야 해. 그냥은 못 넘어가.',
    '둘 다 똑똑해서 탈이야. 한 판 더?',
  ],
};
export const MEMORY_AFTER = {
  win: ['목표 넘었다! 네 기억력, 나보다 낫다니 좀 분해.', '이 정도면 방송에서도 안 밀리겠는걸. 기록 갱신까지 가 보자.'],
  loss: ['여기까지! 목표엔 조금 모자랐어. 그래도 어제의 너보단 나을걸.', '기억은 연습한 만큼 늘어. 아래 복기에서 어디서 놓쳤는지 보자.'],
};

export const TEASE = {
  baseball: ['내 숫자는 꽁꽁 숨겨 놨어. 맞혀 볼 테면 맞혀 봐.', '난 벌써 몇 개 지웠는데, 너는?', '스트라이크 하나에 꼬리 한 번 흔들게.'],
  auction: ['큰 카드 아껴 두는 중이야. 진짜인지는 몰라도.', '홀짝만 봐도 네 손패가 보인다, 보여.', '뼈다귀는 다 내 거야. 냄새부터 다르거든.'],
  digits: ['눈 크게 떠. 금방 사라진다?', '소리 내서 따라 읽으면 덜 까먹어.'],
  grid: ['반짝하고 꺼질 거야. 모양으로 기억해 봐.', '칸 위치를 그림처럼 찍어 둬.'],
};

// ---- rules (with a worked example) ----
export const RULES = {
  baseball: {
    title: '숫자 야구는 이렇게 해',
    lines: [
      '나와 코롱이가 1부터 9까지 숫자 중 서로 다른 세 개로 비밀 수를 하나씩 정해. 0은 안 써.',
      '매 턴 둘이 동시에 상대 비밀 수를 하나씩 불러. 숫자와 자리가 둘 다 맞으면 스트라이크, 숫자는 있는데 자리가 다르면 볼이야. 하나도 없으면 아웃.',
      '예를 들어 비밀 수가 482인데 428을 부르면 4는 자리까지 맞아서 1스트라이크, 2와 8은 숫자만 맞아서 2볼이야.',
      '먼저 3스트라이크를 받는 쪽이 이겨. 같은 턴에 둘 다 맞히면 비기고, 12턴이 지나도 못 맞히면 그것도 무승부.',
    ],
  },
  auction: {
    title: '뼈다귀 경매는 이렇게 해',
    lines: [
      '둘 다 1부터 9까지 숫자 카드를 한 장씩 들고 시작해. 뼈다귀 카드 1~9는 섞어서 엎어 둬.',
      '매 라운드 뼈다귀 한 장을 뒤집고, 둘이 몰래 카드 한 장씩 동시에 내. 큰 수를 낸 쪽이 그 뼈다귀를 가져가.',
      '예를 들어 뼈다귀 7이 나왔을 때 내가 8, 코롱이가 5를 냈다면 7개는 내 거야. 쓴 카드는 다시 못 써.',
      '같은 수를 내면 그 뼈다귀는 다음 라운드에 얹혀. 다음 뼈다귀가 3이면 7+3, 10개를 두고 붙는 거지. 마지막 라운드에서 비기면 아무도 못 가져가.',
      '라운드가 끝나면 누가 이겼는지와 상대 카드가 홀수인지 짝수인지만 알려 줘. 숫자는 게임이 끝나야 다 보여.',
      '9라운드 뒤 뼈다귀를 더 많이 모은 쪽이 이겨. 전부 합치면 45개라 23개면 확실히 이긴 거야.',
    ],
  },
  digits: {
    title: '숫자 기억은 이렇게 해',
    lines: [
      '숫자 몇 개가 잠깐 보였다가 사라져. 사라지면 본 그대로 입력해.',
      '예를 들어 5 8 2 7이 떴다면 5827을 적으면 돼. 맞히면 다음엔 한 자리 늘어난 다섯 개가 나와.',
      '어려움에서는 거꾸로 말해야 해. 5 8 2 7이 떴다면 7285야.',
      '틀리면 같은 길이로 한 번 더 기회를 줘. 두 번 연속 틀리면 거기서 끝이야.',
      '숫자는 16개까지 늘어나. 16개를 다 맞히면 거기서 끝이야.',
    ],
  },
  grid: {
    title: '불 켜진 창문은 이렇게 해',
    lines: [
      '밤에 창문 몇 개에 불이 들어왔다가 꺼져. 꺼지면 불 켜졌던 창문을 눌러.',
      '누르는 순서는 상관없어. 예를 들어 세 칸이 켜졌다면 아무 순서로나 세 칸을 고르면 돼.',
      '어려움에서는 하나씩 켜져. 켜진 순서대로 눌러야 해.',
      '맞히면 켜지는 칸이 하나 늘어. 두 번 연속 틀리면 끝나.',
    ],
  },
};
export const goalText = (game, level, goal) =>
  `${LEVEL_NAME[level]} 목표는 ${goal}${game === 'digits' ? '자리' : '칸'}까지 맞히는 거야. 넘기면 네 승리!`;

// ---- review cards ("갈림길") ----
const where = { front: '앞쪽', middle: '가운데', back: '뒤쪽' };
export function baseballFork(m) {
  if (m.note === 'contradiction')
    return `${m.turn}턴의 ${m.mine}은 앞에서 받은 단서와 맞지 않는 수였어. 이미 답이 될 수 없는 숫자를 부른 셈이라 정보만 새어 나갔지. ` +
      `그때 ${m.best}를 불렀다면 남은 후보가 평균 ${m.bestExp}개로 줄었을 거야.`;
  return `${m.turn}턴에 ${m.mine}을 불러서 후보 ${m.before}개가 ${m.left}개로 줄었어. ` +
    `${m.best}였다면 평균 ${m.bestExp}개까지 줄일 수 있었는데, 네 질문은 평균 ${m.mineExp}개가 남는 질문이었어.`;
}
export function auctionFork(m) {
  const top = m.dist.slice().sort((a, b) => b.p - a.p)[0];
  return `${m.turn}라운드 뼈다귀 ${m.stake}개를 두고 ${m.mine}을 냈지. 내 계산으로는 ${m.best}가 더 나았어. ` +
    `기대 뼈다귀로 치면 ${m.loss}개쯤 손해 봤어.${top ? ` 나라면 거기서 ${top.card}을 제일 자주 내(${top.p}%).` : ''}`;
}
export function memoryMiss(game, m) {
  if (game === 'digits') {
    const d = m.note;
    const parts = d.parts.map(p => where[p]).join(', ');
    return `${m.turn}번째 판에서 처음 틀렸어. 정답은 ${m.best}, 네 답은 ${m.mine || '(빈칸)'}. ` +
      (d.first ? `${parts}에서 무너졌어. ${d.first === 'back' ? '끝부분은 소리로 한 번 더 되뇌어 두면 덜 날아가.' : d.first === 'front' ? '첫 숫자부터 흔들렸으니 두세 개씩 묶어서 외워 봐.' : '가운데가 제일 잘 빠져. 앞 묶음과 뒤 묶음 사이에 숨을 한 번 쉬어 봐.'}` : '길이가 달랐어.');
  }
  if (m.note.missed.length + m.note.wrong.length === 0) return `${m.turn}번째 판에서 처음 틀렸어. 창문은 다 맞았는데 순서가 달랐어. 눈으로 선을 이어 그리듯이 따라가 봐.`;
  const d = m.note, cell = c => `${Math.floor(c / d.side) + 1}행 ${(c % d.side) + 1}열`;
  return `${m.turn}번째 판에서 처음 틀렸어. ` +
    (d.missed.length ? `놓친 칸은 ${d.missed.map(cell).join(', ')}. ` : '') +
    (d.wrong.length ? `잘못 누른 칸은 ${d.wrong.map(cell).join(', ')}. ` : '') +
    '켜진 칸을 이어서 도형처럼 보면 훨씬 오래 남아.';
}
export const NO_FORK = {
  baseball: '이번 판은 크게 손해 본 질문이 없었어. 매 턴 후보를 잘 줄였다는 뜻이야.',
  auction: '내 계산과 크게 다른 카드가 없었어. 이 정도면 카드 배분이 탄탄했던 거야.',
  memory: '한 번도 안 틀렸어! 이건 나도 할 말이 없네.',
};

export const TIMER_NOTE = { baseball: '한 턴 30초', auction: '한 라운드 15초' };
export const TIMEOUT = {
  baseball: '시간이 다 돼서 이번 턴은 질문 없이 넘어갔어.',
  auction: '시간이 다 돼서 남은 카드 중 제일 작은 걸 냈어.',
};
export const REWARD_SAY = {
  win: '오늘 첫 승리 기념으로 뼈다귀 10개를 평원에 보내 뒀어.',
  quiz: '오늘의 퀴즈 세 문제를 첫 답으로 다 맞혔어! 뼈다귀 10개 챙겨 가.',
};
