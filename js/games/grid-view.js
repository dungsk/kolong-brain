// Lit cells screen. play.js times the show phase and sends 'seen'; this only draws and collects taps.
import { el } from '../ui.js';

export function render(host, view, { onMove }) {
  const picked = new Set();
  const n = view.side * view.side, lit = new Set(view.show || []);
  const go = el('button', { className: 'btn', type: 'button', disabled: true, onclick: () => onMove([...picked].sort((a, b) => a - b)) }, '확인');
  const cells = Array.from({ length: n }, (_, i) => el('button', {
    className: 'mem-cell' + (lit.has(i) ? ' lit' : ''), type: 'button', disabled: view.phase !== 'recall' || view.over, 'data-cell': i,
    'aria-label': `${Math.floor(i / view.side) + 1}행 ${(i % view.side) + 1}열`,
    onclick: e => {
      if (picked.has(i)) picked.delete(i); else if (picked.size < view.size) picked.add(i);
      e.currentTarget.classList.toggle('on', picked.has(i));
      go.disabled = picked.size !== view.size;
    } }));
  const board = el('div', { className: 'mem-board' }, ...cells);
  board.style.setProperty('--side', view.side);
  const last = view.rounds.at(-1);
  host.replaceChildren(el('div', { className: 'card mem' },
    el('div', { className: 'mem-head' }, el('span', { className: 'pl-chip' }, `${view.size}칸`), el('span', { className: 'pl-chip' }, `최고 ${view.best} / 목표 ${view.goal}`),
      view.fails ? el('span', { className: 'pl-chip hot' }, '한 번 더 기회') : null),
    board,
    view.over ? null : el('p', { className: 'muted' }, view.phase === 'show' ? '켜진 칸을 잘 봐 둬.' : `켜졌던 칸 ${view.size}개를 골라.`),
    view.over || view.phase === 'show' ? null : el('div', { className: 'row end' }, go),
    last ? el('p', { className: 'muted mem-last' }, last.ok ? '방금 판 정답!' : '방금 판은 틀렸어.') : null));
}
