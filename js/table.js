// One thinking game on the desk. It knows no rules: a game gives view(state) and takes a key back (js/mind/*.js); this draws the paper and keeps the clock.
import { el } from './ui.js';
import { room, it, who } from './room.js';
import { pic } from '../../kolong/js/friends.js';
import { NAME, FRIENDS, ITEM, range } from './mind/kit.js';

const bar = (t, v, cls) => { const i = el('i'); i.style.width = v + '%'; return el('div', { className: 'hp ' + cls }, el('span', {}, t), el('div', {}, i)); };
const MARK = ['', '진짜', '거짓말'], CELL = { 0: '', 1: '✕', 2: '○', 3: '✕' };

function grid(t, put) {
  const n = t.n, out = [], at = (r, c, node) => { node.style.gridArea = `${r} / ${c}`; out.push(node); }, head = (id, kind) => el('div', { className: 'th' }, kind === 'who' ? who(id, 'happy', NAME[id]) : kind === 'thing' ? it(id) : el('span', {}, id));
  range(n).forEach(i => { at(1, 2 + i, head(t.places[i])); at(1, 2 + n + i, head(t.things[i], 'thing')); at(2 + i, 1, head(t.who[i], 'who')); at(2 + n + i, 1, head(t.things[i], 'thing')); });
  const block = (b, r0, c0, row, col) => range(n * n).forEach(i => { const c = t.cell(b, i), y = i / n | 0, x = i % n; at(r0 + y, c0 + x, el('button', { type: 'button', className: `c${c.v}${x === 0 ? ' bl' : ''}${y === 0 ? ' bt' : ''}`, 'data-k': c.k, 'aria-label': `${row(y)}, ${col(x)}: ${['빈칸', '아님', '맞음', '지워짐'][c.v]}`, onclick: () => put(c.k) }, CELL[c.v])); });
  block('fp', 2, 2, y => NAME[t.who[y]], x => t.places[x]); block('ft', 2, 2 + n, y => NAME[t.who[y]], x => ITEM[t.things[x]]); block('tp', 2 + n, 2, y => ITEM[t.things[y]], x => t.places[x]);
  const g = el('div', { className: 'alibi' }, ...out); g.style.setProperty('--n', n); return g;
}

/** Everything a view can hold, top to bottom. */
function paper(v, put) {
  const p = [], add = (...x) => p.push(...x.filter(Boolean));
  if (v.dots) add(el('ol', { className: 'dots', 'aria-label': `${v.dots.filter(d => d === 'ok' || d === 'no').length + (v.done ? 0 : 1)}번째, 모두 ${v.dots.length}개` }, ...v.dots.map(d => el('li', { className: d }))));
  if (v.part) add(el('span', { className: 'part ' + { 기억: 'memory', 추리: 'reason', 논증: 'argue' }[v.part] }, v.part));
  add(el('h2', { className: v.claim ? 'claim' : '' }, v.ask)); if (v.small) add(el('p', { className: 'small' }, v.small));
  if (v.duel) { add(el('div', { className: 'duel' + (v.duel.hit === null ? '' : ' hit' + v.duel.hit) }, bar(`${NAME[v.duel.who]} 고집`, v.duel.foe, 'foe'), bar('내 체면', v.duel.me, 'me'))); }
  if (v.rope !== undefined) { const r = el('div', { className: 'rope' }, who('korong', v.rope < 0 ? 'cry' : 'happy'), el('div', {}, el('i')), who('kko', v.rope > 0 ? 'cry' : 'smug')); r.style.setProperty('--pull', `${Math.max(-6, Math.min(6, v.rope)) * -7}%`); add(r); }
  if (v.fact) add(el('p', { className: 'fact' }, v.fact));
  if (v.scene) add(room(v.scene)); if (v.done && v.again) add(room(v.again));
  if (v.house) add(el('ol', { className: 'house', 'aria-hidden': 'true' }, ...v.house.map(h => el('li', { className: h }))));
  if (v.notes) add(el('div', { className: 'notes' }, ...v.notes.map(n => el('div', {}, el('b', {}, n.at), el('p', {}, n.t)))));
  if (v.say) add(el('ul', { className: 'talk' + (v.say.length > 1 ? ' many' : '') }, ...v.say.map(b => el('li', { className: b.big ? 'big' : '' }, who(b.who, b.mood), b.k ? el('button', { type: 'button', className: 'm' + (b.mark || 0), 'data-k': b.k, disabled: !!v.done, onclick: () => put(b.k) }, b.t, el('small', {}, MARK[b.mark || 0] || '누르면 메모')) : el('p', {}, b.t)))));
  if (v.bridge) add(el('div', { className: 'bridge' }, who(v.who, v.mood), el('p', {}, v.bridge[0]), el('p', { className: 'hole' }, v.done ? v.keys.find(k => k.c === 'right').t : '여기 한마디가 빠졌어'), el('p', {}, v.bridge[1])));
  if (v.text) add(el('div', { className: 'given' }, ...v.text.map(t => el('p', {}, t)), el('p', { className: 'then' }, v.then)));
  if (v.face) { const f = el('div', { className: 'pass' }, who(v.face.id, 'happy', NAME[v.face.id]), el('b', {}, NAME[v.face.id])); f.dataset.i = v.face.i; add(f, el('p', { className: 'small' }, `${v.score}. 남은 친구 ${v.left}`)); }
  if (v.tests) add(el('ul', { className: 'tests' }, ...v.tests.map(t => el('li', { className: t.ok ? 'ok' : 'no' }, el('b', {}, t.t.join(' ')), el('span', {}, t.ok ? '통과' : '안 돼')))));
  if (v.dial) add(el('div', { className: 'dial' }, ...v.dial.map((d, i) => el('div', {}, el('button', { type: 'button', 'data-k': 'u' + i, 'aria-label': `${i + 1}번째 수 올리기`, onclick: () => put('u' + i) }, '+'), el('b', {}, String(d)), el('button', { type: 'button', 'data-k': 'd' + i, 'aria-label': `${i + 1}번째 수 내리기`, onclick: () => put('d' + i) }, '-')))));
  const key = k => el('button', { type: 'button', className: `key ${k.c || ''}`, 'data-k': k.k, disabled: !!k.off, onclick: () => put(k.k) }, k.face ? who(k.face, 'happy') : null, k.item ? it(k.item) : null, el('span', {}, String(k.t)));
  const keys = v.keys.length ? el('div', { className: `keys${v.cols ? ' n' + v.cols : ''}${v.lines ? ' lines' : ''}${v.keys.some(k => k.face || k.item) ? ' pics' : ''}` }, ...v.keys.map(key)) : null;
  if (v.table) add(el('div', { className: 'sheetwork' }, el('ol', { className: 'clues' }, ...v.clues.map(c => el('li', {}, el('button', { type: 'button', onclick: e => e.currentTarget.classList.toggle('used') }, c)))), el('div', {}, grid(v.table, put), v.note ? el('p', { className: 'note' }, v.note) : null, keys)));
  else add(v.lines ? el('div', { className: 'speaker' }, who(v.who, v.mood), keys) : keys);
  if (v.rules) add(el('h3', {}, '규칙은 이 중 하나'), el('div', { className: 'keys rules' }, ...v.rules.map(r => el('button', { type: 'button', className: `key${r.on ? ' on' : ''}${r.dead ? ' dead' : ''}`, 'data-k': r.k, 'aria-pressed': String(r.on), onclick: () => put(r.k) }, r.t))), v.tell ? el('button', { type: 'button', className: 'go', 'data-k': v.tell.k, onclick: () => put(v.tell.k) }, v.tell.t) : null);
  if (v.after) add(el('div', { className: `after ${v.after.ok ? 'ok' : v.after.mid ? 'mid' : 'no'}`, role: 'status' }, el('b', {}, v.after.word || (v.after.late ? '시간 끝!' : v.after.ok ? '맞았어!' : '아니야')), el('p', {}, v.after.why), el('button', { type: 'button', className: 'go', 'data-k': 'next', onclick: () => put('next') }, '다음')));
  return p;
}

// a slow phone must not burn the clock while the picture is still coming; four seconds is the most it waits
const shown = box => Promise.race([Promise.all([...box.querySelectorAll('img')].map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 4000))]);

/** Puts a game on `host`. onEnd(result, lastState) is called once. Returns { stop }. */
export function mount(host, { game, lv, rng, opt, onEnd }) {
  let s = game.make(lv, rng, opt), clock = 0, turn = 0, over = false; const used = new Set();
  const fuse = el('div', { className: 'fuse', hidden: true, 'aria-hidden': 'true' }, el('i')), body = el('div', { className: 'paper' }); host.replaceChildren(fuse, body);
  function draw(soft) {
    const v = game.view(s), held = document.activeElement?.closest?.('.paper')?.contains(body) ? document.activeElement.dataset.k : null, read = [...body.querySelectorAll('.clues .used')].map(b => b.textContent);
    if (soft && v.face) { const b = body.querySelector('.key'); b.replaceWith(paper(v, put).find(n => n.classList?.contains('keys')).firstChild); return; } // keep the face walking
    body.replaceChildren(...paper(v, put)); for (const b of body.querySelectorAll('.clues button')) if (read.includes(b.textContent)) b.classList.add('used');
    const next = body.querySelector('[data-k=next]'), same = held && body.querySelector(`[data-k="${CSS.escape(held)}"]:not(:disabled)`); if (next) { next.focus({ preventScroll: true }); requestAnimationFrame(() => next.scrollIntoView({ block: 'nearest', behavior: 'smooth' })); } else if (same) same.focus({ preventScroll: true });
    if (soft) return; clearTimeout(clock); fuse.hidden = !v.wait; const me = ++turn, i = fuse.firstChild; i.style.animation = 'none';
    if (v.wait) shown(body).then(() => { if (over || me !== turn) return; void i.offsetWidth; i.style.animation = `burn ${v.wait}ms linear forwards`; clock = setTimeout(() => put('tick'), v.wait); });
  }
  function put(k) {
    if (over) return; const t = game.press(s, k); if (!t) { if (body.querySelector('[data-k="ask"]') && k === 'ask') { body.querySelector('[data-k="ask"] span').textContent = '그건 벌써 물어봤어. 숫자를 바꿔 봐'; } else if (s.step === 'sum') { body.classList.remove('shake'); void body.offsetWidth; body.classList.add('shake'); } return; }
    const tall = body.querySelector('[data-k=next]'); s = t; used.add(k); const e = game.end(s); if (e) { over = true; clearTimeout(clock); fuse.hidden = true; body.replaceChildren(); onEnd(e, s); return; } draw(!!s.soft); if (tall) host.scrollIntoView({ block: 'nearest' });
    if (navigator.vibrate && k === 'same') navigator.vibrate(20);
  }
  const type = e => { if (over || e.metaKey || e.ctrlKey || e.altKey || !host.isConnected || !/^[1-9]$/.test(e.key)) return; const b = body.querySelectorAll('.keys:not(.rules) .key:not(:disabled)')[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } };
  addEventListener('keydown', type); for (const id of FRIENDS) for (const m of ['happy', 'smug']) new Image().src = pic(id, m); draw();
  return { stop() { over = true; clearTimeout(clock); removeEventListener('keydown', type); }, state: () => s };
}
