// Number baseball screen: draws the view and reports my guess. No rules here (baseball.js decides everything).
import { el } from '../ui.js';
import { keypad } from './keypad.js';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
export const resText = r => (!r ? '패스' : r.s === 0 && r.b === 0 ? '아웃' : [r.s ? `${r.s}S` : '', r.b ? `${r.b}B` : ''].filter(Boolean).join(' '));

// before the game: pick my secret, or let Korong roll one
export function setup(host, { onReady, randomCode }) {
  const kp = keypad({ digits: DIGITS, length: 3, distinct: true, label: '이걸로 시작', onSubmit: onReady,
    extra: [el('button', { className: 'btn plain small', type: 'button', onclick: () => kp.set(randomCode()) }, '아무거나')] });
  host.replaceChildren(el('div', { className: 'card pl-setup' },
    el('h3', { className: 'pl-h' }, '내 비밀 수 정하기'),
    el('p', { className: 'muted' }, '1~9에서 서로 다른 숫자 세 개를 골라. 코롱이는 이 숫자를 모르는 채로 맞히러 와.'),
    kp.node));
}

function list(title, rows, cls) {
  return el('div', { className: 'bb-col ' + cls }, el('h4', {}, title),
    rows.length ? el('ol', {}, ...rows.map((r, i) => el('li', {}, el('span', { className: 'bb-n' }, `${i + 1}`),
      el('b', {}, r.guess || '---'), el('span', { className: 'bb-r' + (r.res && r.res.s === 3 ? ' hit' : '') }, resText(r.res)))))
      : el('p', { className: 'muted' }, '아직 없음'));
}

export function render(host, view, { onMove }) {
  const head = el('div', { className: 'bb-head' },
    el('span', { className: 'pl-chip' }, `내 비밀 수 ${view.mySecret}`),
    el('span', { className: 'pl-chip' }, `${Math.min(view.turn + 1, view.maxTurns)} / ${view.maxTurns}턴`),
    view.theirSecret ? el('span', { className: 'pl-chip hot' }, `코롱이 수 ${view.theirSecret}`) : null);
  const cols = el('div', { className: 'bb-cols' }, list('내 질문', view.mine, 'me'), list('코롱이 질문', view.theirs, 'ai'));
  const pad = view.over ? null : keypad({ digits: DIGITS, length: 3, distinct: true, label: '부르기', onSubmit: onMove }).node;
  host.replaceChildren(el('div', { className: 'card bb' }, head, cols,
    el('p', { className: 'muted bb-legend' }, 'S는 스트라이크(숫자와 자리 모두 맞음), B는 볼(숫자만 맞음).'), pad));
}
