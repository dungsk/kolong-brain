// Bone auction screen: the revealed prize, my cards, and what each past round showed (winner + odd/even only).
import { el } from '../ui.js';

const RES = { win: '내 것', loss: '코롱이 것', tie: '이월' };

export function render(host, view, { onMove }) {
  const top = el('div', { className: 'au-top' },
    el('div', { className: 'au-prize' }, el('small', {}, view.over ? '경매 끝' : `${view.round + 1}라운드 뼈다귀`),
      el('b', {}, view.over ? '-' : String(view.stake)),
      view.carry ? el('small', {}, `이번 ${view.prize} + 이월 ${view.carry}`) : el('small', {}, view.over ? '' : '이번에 걸린 개수')),
    el('div', { className: 'au-score' }, el('span', {}, '나'), el('b', {}, String(view.score.mine)), el('span', {}, '코롱이'), el('b', {}, String(view.score.theirs))));
  const rest = el('p', { className: 'muted au-rest' }, view.over ? `상품 순서: ${view.shown.join(' ')}` : `아직 안 나온 뼈다귀: ${view.restPrizes.join(' ') || '없음'}`);
  const hand = view.over ? null : el('div', { className: 'au-hand', role: 'group', 'aria-label': '내 카드' },
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(c => el('button', { className: 'au-card', type: 'button', disabled: !view.hand.includes(c), 'data-card': c,
      'aria-label': `${c} 내기`, onclick: () => onMove(c) }, String(c))));
  const hist = el('ol', { className: 'au-hist' }, ...view.history.map((h, i) => el('li', { className: 'au-' + h.result },
    el('span', {}, `${i + 1}R 뼈다귀 ${h.stake}`), el('span', {}, `내 ${h.mine}`),
    el('span', {}, h.theirs != null ? `코롱이 ${h.theirs}` : `코롱이 ${h.theirOdd ? '홀' : '짝'}`), el('b', {}, RES[h.result]))));
  host.replaceChildren(el('div', { className: 'card au' }, top, rest, hand,
    view.history.length ? el('h4', { className: 'pl-h4' }, '지난 라운드') : null, view.history.length ? hist : null));
}
