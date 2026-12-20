// Digit span screen. play.js times the show phase and sends 'seen'; this only draws.
import { el } from '../ui.js';
import { keypad } from './keypad.js';

export function render(host, view, { onMove }) {
  const head = el('div', { className: 'mem-head' }, el('span', { className: 'pl-chip' }, `${view.size}자리`),
    view.level === 'hard' ? el('span', { className: 'pl-chip hot' }, '거꾸로') : null, el('span', { className: 'pl-chip' }, `최고 ${view.best} / 목표 ${view.goal}`), view.fails ? el('span', { className: 'pl-chip hot' }, '한 번 더 기회') : null);
  let body;
  if (view.over) body = el('p', { className: 'muted' }, '끝! 아래에서 결과를 봐.');
  else if (view.phase === 'show') body = el('div', { className: 'mem-show', 'aria-live': 'polite' }, ...[...view.show].map(d => el('span', {}, d)));
  else body = keypad({ digits: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], length: view.size, label: '확인', onSubmit: onMove }).node;
  const last = view.rounds.at(-1);
  host.replaceChildren(el('div', { className: 'card mem' }, head,
    body,
    last ? el('p', { className: 'muted mem-last' }, last.ok ? `방금 ${last.answer} 정답!` : `방금 정답은 ${last.answer}, 네 답은 ${last.mine}`) : null));
}
