// Lit cells screen. play.js times the show phase and sends 'seen'; this only draws and collects taps.
import { el } from '../ui.js';
import { pic } from '../../../kolong/js/friends.js';

export function render(host, view, { onMove }) {
  const picked = new Set(), inOrder = view.level === 'hard', FACE = ['korong', 'hwik', 'naengi', 'manse', 'mungchi', 'neo', 'kko'];
  const n = view.side * view.side, lit = new Set(view.show || []);
  const go = el('button', { className: 'btn', type: 'button', disabled: true, onclick: () => onMove(inOrder ? [...picked] : [...picked].sort((a, b) => a - b)) }, '확인');
  const cells = Array.from({ length: n }, (_, i) => el('button', {
    className: 'mem-cell' + (lit.has(i) ? ' lit' : ''), type: 'button', disabled: view.phase !== 'recall' || view.over, 'data-cell': i,
    'aria-label': `${Math.floor(i / view.side) + 1}행 ${(i % view.side) + 1}열`,
    onclick: e => {
      if (picked.has(i)) picked.delete(i); else if (picked.size < view.size) picked.add(i);
      cells.forEach((c, j) => { c.classList.toggle('on', picked.has(j)); if (inOrder) c.textContent = picked.has(j) ? [...picked].indexOf(j) + 1 : ''; });
      go.disabled = picked.size !== view.size;
    } }));
  for (const [k, i] of (view.show || []).entries()) { const face = el('img', { src: pic(FACE[(i * 3 + view.size) % 7], 'wow'), alt: '' }); cells[i].append(face); if (inOrder) { cells[i].style.animationDelay = face.style.animationDelay = `${k * .7 + .2}s`; cells[i].classList.add('late'); } }
  const board = el('div', { className: 'mem-board' }, ...cells);
  board.style.setProperty('--side', view.side);
  const last = view.rounds.at(-1);
  host.replaceChildren(el('div', { className: 'card mem' },
    el('div', { className: 'mem-head' }, el('span', { className: 'pl-chip' }, `${view.size}칸`), el('span', { className: 'pl-chip' }, `최고 ${view.best} / 목표 ${view.goal}`),
      view.fails ? el('span', { className: 'pl-chip hot' }, '한 번 더 기회') : null),
    board,
    view.over ? null : el('p', { className: 'muted' }, view.phase === 'show' ? inOrder ? '켜지는 순서를 잘 봐 둬' : '켜진 창문을 잘 봐 둬' : inOrder ? `켜진 순서대로 ${view.size}개를 눌러` : `불 켜졌던 창문 ${view.size}개를 골라`),
    view.over || view.phase === 'show' ? null : el('div', { className: 'row end' }, go),
    last ? el('p', { className: 'muted mem-last' }, last.ok ? '방금 판 정답!' : '방금 판은 틀렸어.') : null));
}
