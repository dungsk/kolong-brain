// 코롱 보드게임방, the screen. It knows no rules: every game gives view(state), and takes tap, swipe, drag, paint or pad back (js/board/*.js).
import { DUEL, range } from './board/duel.js';
import { LOGIC } from './board/logic.js';
import { MOVE } from './board/move.js';
import { mulberry32, seedFrom, dayIndex, kstDate } from './core.js';
import { pic } from '../../kolong/js/friends.js';

const $ = id => document.getElementById(id), KEY = 'kolong-board-v1', SHELF = { logic: LOGIC, move: MOVE, duel: DUEL }, ALL = [...LOGIC, ...MOVE, ...DUEL], gameOf = id => ALL.find(g => g.id === id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; }, log = k => { try { count(k); } catch { /* counter blocked */ } };
// { won: { id: [times per level] }, day: { date, done: { id: seconds } } }
let store = { won: {}, day: {} }; try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.won && s.day) store = s; } catch { /* first visit */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private window */ } }, wins = id => (store.won[id] || []).reduce((a, b) => a + (b || 0), 0);
const show = id => { for (const m of document.querySelectorAll('main')) m.hidden = m.id !== id; $(id).focus({ preventScroll: true }); scrollTo(0, 0); }, clock = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;

/* ---------- a board, big or as a thumbnail ---------- */
const crops = new Map(), crop = face => pic(...face.split('-')), face = id => id === 'korong' ? pic('korong') : crop(id);
function draw(host, v, live) {
  let g = host.firstElementChild; if (!g || g.childElementCount !== v.cells.length) { g = el('div'); host.className = host.id ? '' : host.className; host.replaceChildren(g); for (const c of v.cells) g.append(el(live && !c.off ? 'button' : 'div')); }
  host.classList.add('b'); g.className = `g ${v.skin}${v.head ? ' headed' : ''}`; const m = v.rows || Math.ceil(v.cells.length / v.cols); g.style.setProperty('--n', v.cols); g.style.setProperty('--m', v.skin === 'lot' ? 6 : m); g.style.gridTemplateColumns = g.style.gridTemplateRows = v.head ? `${v.head}fr repeat(${v.cols}, minmax(0, 1fr))` : ''; if (v.head) g.style.setProperty('--h', v.head); if (live) host.style.setProperty('--w', v.head ? 1 : v.cols / (v.skin === 'lot' ? 6 : m));
  v.cells.forEach((c, i) => {
    const n = g.children[i], now = JSON.stringify(c); if (n.dataset.v === now) return; n.dataset.v = now; n.className = c.c || ''; n.style.gridArea = c.area || ''; if (n.tagName === 'BUTTON') { n.type = 'button'; n.dataset.i = i; n.ariaLabel = label(v, c, i); }
    const kids = []; if (c.face) kids.push(el('img', { src: face(c.face), alt: '', draggable: false })); if (c.crop) { const [f, k, x, y] = c.crop, p = el('i'); p.style.backgroundImage = `url("${crop(f)}")`; p.style.backgroundPosition = `${x * 100 / (k - 1)}% ${y * 100 / (k - 1)}%`; kids.push(p); }
    for (const l of c.layers || []) { const p = el('i', { className: l.c }, String(l.t)); if (l.w) p.style.setProperty('--k', l.w + '%'); kids.push(p); }
    if (c.t !== undefined && c.t !== '') kids.push(v.skin === 'walk' || v.skin === 'photo' ? el('span', {}, String(c.t)) : String(c.t)); n.replaceChildren(...kids);
  });
}
const SAY = { p1: '내 돌', p2: '친구 돌', can: '놓을 수 있음', sun: '해', moon: '달', x: '가위표', ink: '칠함', flag: '깃발', open: '들춤', wall: '벽', box: '상자', goal: '도착점', lit: '켜짐', bean: '콩', back: '뒤집힌 카드', on: '지나온 칸', hero: '휙이 차', car: '차', sel: '고름', gap: '빈칸' };
const label = (v, c, i) => [v.cells.length > 8 && !c.area ? `${((i / (v.cols + (v.head ? 1 : 0))) | 0) + (v.head ? 0 : 1)}줄 ${i % (v.cols + (v.head ? 1 : 0)) + (v.head ? 0 : 1)}칸` : `${i + 1}번`, ...(c.c || '').split(/\s+/).map(k => SAY[k]).filter(Boolean), c.layers ? c.layers.map(l => l.t).join(', ') || '빔' : c.t || ''].filter(x => x !== '').join(' ');

/* ---------- the hall ---------- */
const today = () => kstDate(Date.now()), POOL = [['queens', 'path'], ['sun', 'sudoku', 'nono'], ['seat', 'lamp', 'park', 'mine', 'juice']];
/** Three for everybody in the country: the same boards on the same day. */
const daily = (d = dayIndex(today())) => POOL.map(l => l[d % l.length]), doneToday = () => store.day.date === today() ? store.day.done : {};
let drawn = false;
function hall() {
  clearTimeout(think); g = null; history.replaceState(null, '', location.pathname); const all = ALL.filter(x => wins(x.id)).length, done = doneToday(), three = daily(), left = three.filter(id => done[id] === undefined).length;
  $('lead').textContent = all ? `${ALL.length}가지 중에 ${all}가지를 깼어` : '혼자 와도 되는 곳. 스무 가지 있고 자리값은 없어';
  $('todaySay').textContent = left === 3 ? '오늘은 누구나 똑같은 판이야. 친구랑 시간을 견줘 봐' : left ? `${left}판 남았어` : `세 판 다 깸. 합쳐서 ${clock(three.reduce((a, id) => a + done[id], 0))}`; $('send').hidden = left > 0;
  $('today').querySelector('ol').replaceChildren(...three.map(id => { const x = gameOf(id), b = el('span', { className: 'b' }), ok = done[id] !== undefined; draw(b, x.view(x.make(...seedOf(id)))); return el('li', { className: ok ? 'ok' : '' }, el('button', { type: 'button', onclick: () => open(id, 'day') }, el('span', { className: 'mini' }, b), el('b', {}, x.name), el('small', {}, ok ? clock(done[id]) : x.say))); }));
  for (const [k, l] of Object.entries(SHELF)) { const box = $(k).querySelector('div'); if (!drawn) box.replaceChildren(...l.map(x => { const b = el('span', { className: 'b' }); draw(b, x.view(sample(x))); return el('button', { type: 'button', className: 'lid', onclick: () => open(x.id) }, el('span', { className: 'mini' }, b), el('b', {}, x.name), el('small', {}, x.say), el('small', { className: 'won' })); })); l.forEach((x, i) => { const n = wins(x.id); box.children[i].lastChild.textContent = n ? `${n}번 이김` : ''; }); }
  drawn = true; show('hall');
}
const seedOf = (id, d = dayIndex(today())) => [gameOf(id).levels.length > 2 ? 1 : 0, mulberry32(seedFrom(d * 31 + id.length * 7 + id.charCodeAt(0)))];
// thumbnails show a game in the middle, not an empty board
function sample(x) { const r = mulberry32(20261220); let s = x.make(0, r); if (x.kind === 'duel') for (let i = 0; i < 9 && !x.end(s); i++) { const l = s.b.map((_, k) => x.tap(s, k)).filter(Boolean); s = s.turn === 2 ? x.rival(s, 1, r) : l[Math.floor(r() * l.length)]; } else if (x.hint) for (let i = 0; i < ({ queens: 3, nono: 26, sun: 9, seat: 4, path: 13 }[x.id] || 0); i++) s = x.hint(s); else if (x.id === 'pair') for (const k of [0, 1, 2, 3, 4, 5]) s = x.tap(s, k); else if (x.id === 'merge') for (let i = 0; i < 60; i++) { const t = x.swipe(s, 0, ['left', 'down', 'left', 'up', 'right'][i % 5]); if (t && !x.end(t)) s = t; } return s; }

/* ---------- a game on the table ---------- */
let g = null, lv = 0, s, past, mode, think = 0, start, spent, isDay, over, helped;
const RIVAL = [['hwik', '휙이'], ['naengi', '냉이'], ['manse', '만세']], TALK = {
  hwik: { start: '일단 놓고 생각하자!', go: ['여기!', '빨리빨리!', '생각은 손이 하는 거야', '어, 거기 놓게?'], win: '이겼다! 뭘로 이겼지?', lose: '한 판 더! 빨리!', draw: '비긴 것도 빠르네' },
  naengi: { start: '추우니까 빨리 끝내자', go: ['거기 둘 줄 알았어', '흠', '그 수는 좀 그렇다', '발 시려'], win: '춥고, 네가 졌어', lose: '목도리 때문에 안 보였어', draw: '재미없게 비겼네' },
  manse: { start: '1726년부터 이 판을 뒀지', go: ['(눈을 감고 놓는다)', '옛날에는 말이다...', '다 봤다', '(잔다. 그런데 손이 움직인다)'], win: '300년 연습했단다', lose: '허허, 100년 만에 졌구나', draw: '한 100년 더 두자꾸나' },
};
const rnd = () => Math.random(), one = l => l[Math.floor(Math.random() * l.length)];
function open(id, day) { g = gameOf(id); isDay = day === 'day'; const n = store.won[id] || []; lv = isDay ? seedOf(id)[0] : Math.min(g.kind === 'duel' ? 2 : g.levels.length - 1, n.filter(Boolean).length); $('how').hidden = wins(id) > 0; $('name').textContent = g.name; $('how').replaceChildren(...g.how.map(t => el('li', {}, t))); $('help').setAttribute('aria-expanded', String(!$('how').hidden)); if (!isDay) history.replaceState(null, '', '#' + id); log('board'); show('table'); fresh(); }
function fresh() {
  clearTimeout(think); s = isDay ? g.make(...seedOf(g.id)) : g.make(lv, rnd); past = []; mode = g.modes?.[0][0]; start = 0; spent = 0; over = helped = false; $('board').replaceChildren(); $('over').hidden = true; const duel = g.kind === 'duel'; $('rival').hidden = !duel;
  const names = duel ? RIVAL.map(r => r[1]) : g.levels; $('levels').hidden = isDay; $('levels').replaceChildren(...names.map((t, i) => el('button', { type: 'button', onclick: () => { lv = i; fresh(); } }, t))); [...$('levels').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === lv)));
  if (duel) talk('start', 'smug'); $('modes').hidden = !g.modes; $('modes').replaceChildren(...(g.modes || []).map(([k, t]) => el('button', { type: 'button', onclick: () => { mode = k; paintModes(); } }, t))); paintModes(); $('hint').hidden = !g.hint; $('undo').hidden = !!g.noUndo; $('fresh').textContent = isDay ? '처음부터' : '새 판'; $('fresh').hidden = false; render();
}
const paintModes = () => [...$('modes').children].forEach((b, i) => b.setAttribute('aria-pressed', String(g.modes[i][0] === mode)));
function talk(k, mood) { const [id] = RIVAL[lv], t = TALK[id][k]; $('face').src = pic(id, mood); $('talk').textContent = Array.isArray(t) ? one(t) : t; }
function render() {
  const v = g.view(s); draw($('board'), v, true); $('note').textContent = v.note || ''; $('list').hidden = !v.list; if (v.list && $('list').dataset.v !== v.list.join()) { $('list').dataset.v = v.list.join(); $('list').replaceChildren(...v.list.map(t => el('li', {}, t))); }
  $('pad').hidden = !v.pad || over; if (v.pad) $('pad').replaceChildren(...v.pad.map(p => el('button', { type: 'button', className: p.c, onclick: () => put(g.pad(s, p.k)) }, String(p.t)))); $('undo').disabled = !past.length; $('hint').disabled = over;
}
/** Every change goes through here: remember the old board, draw, look for the end, let the friend answer. soft changes (choosing a cell) are not worth an undo. */
function put(t) {
  if (!t || over) return false; start ||= Date.now(); if (!t.soft) past.push(s); s = t; render(); const e = g.end(s); if (e) { finish(e); return true; }
  if (s.turn === 2) think = setTimeout(answer, 420); return true;
}
function answer() { s = g.rival(s, lv, rnd); if (Math.random() < .3 || past.length < 4) talk('go', one(['smug', 'happy', 'wow'])); render(); const e = g.end(s); if (e) finish(e); else if (s.turn === 2) think = setTimeout(answer, 620); }
function finish(e) {
  clearTimeout(think); over = !e.soft; const sec = Math.max(1, Math.round((Date.now() - start) / 1000)), duel = g.kind === 'duel'; $('pad').hidden = over || $('pad').hidden; $('hint').disabled = over;
  if (e.win) { const w = store.won[g.id] ||= []; w[lv] = (w[lv] || 0) + 1; if (isDay) { if (store.day.date !== today()) store.day = { date: today(), done: {} }; store.day.done[g.id] ??= sec + helped * 30; } save(); navigator.vibrate?.(30); $('note').textContent = ''; }
  if (duel) talk(e.win ? 'lose' : e.win === null ? 'draw' : 'win', e.win ? 'cry' : 'happy'); $('cheer').src = duel ? pic('korong', e.win ? 'love' : e.win === null ? 'happy' : 'cry') : e.win ? pic('korong', 'love') : pic(g.id === 'mine' ? 'kko' : 'korong', 'mad'); $('word').textContent = e.text;
  $('mean').textContent = duel ? (e.win ? (lv < 2 ? `다음 상대는 ${RIVAL[lv + 1][1]}` : '만세를 이긴 건 100년 만이야') : '되돌리기로 한 수 물러도 돼') : e.win ? `${clock(sec)} 걸렸어${isDay && helped ? `. 힌트 ${helped}번은 30초씩 더해` : ''}` : '되돌리기를 누르면 이어서 할 수 있어';
  const left = isDay ? daily().find(id => doneToday()[id] === undefined) : null, up = e.win && !isDay && lv < (duel ? 2 : g.levels.length - 1); $('more').textContent = !e.win ? '새 판' : isDay ? (left ? `다음 판: ${gameOf(left).name}` : '세 판 끝! 자랑하러 가기') : up ? (duel ? `${RIVAL[lv + 1][1]} 나와` : `${g.levels[lv + 1]} 해 보기`) : '한 판 더';
  $('more').onclick = () => { if (e.win && isDay) return left ? open(left, 'day') : hall(); if (up) lv++; fresh(); }; $('over').hidden = false; setTimeout(() => $('over').scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
}
$('undo').onclick = () => { if (!past.length) return; clearTimeout(think); s = past.pop(); while (s.turn === 2 && past.length) s = past.pop(); over = false; $('over').hidden = true; render(); };
$('hint').onclick = () => { const t = g.hint?.(s); if (t) { helped++; put(t); } else $('note').textContent = '여기서는 길이 안 보여. 되돌리기를 눌러 봐'; };
$('fresh').onclick = () => fresh(); $('leave').onclick = hall; $('help').onclick = () => { const h = $('how'); h.hidden = !h.hidden; $('help').setAttribute('aria-expanded', String(!h.hidden)); };

/* ---------- fingers: a tap, a swipe from a cell, or a line drawn over cells ---------- */
let from = null; const board = $('board'), keyOf = n => { const i = n?.closest?.('#board button')?.dataset.i; return i === undefined ? undefined : g.view(s).cells[i].k; }, under = e => keyOf(document.elementFromPoint(e.clientX, e.clientY));
const busy = () => !g || over || s.turn === 2, DIR = (x, y) => Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down';
board.addEventListener('pointerdown', e => { const k = keyOf(e.target); if (busy() || (k === undefined && !g.swipe) || e.button) return; from = { k, x: e.clientX, y: e.clientY, last: k, moved: false, id: e.pointerId }; });
addEventListener('pointermove', e => {
  if (!from || e.pointerId !== from.id || busy()) return; if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) from.moved = true; if (!from.moved) return;
  const k = under(e); if (k === undefined || k === from.last) return;
  if (g.drag) { const t = g.drag(s, k); if (t) { from.last = k; from.drew = true; put(t); } }
  else if (g.paint) { if (from.ink === undefined) { const t = g.tap(s, from.k); if (!t) return; put(t); from.ink = s.v[from.k]; from.drew = true; } from.last = k; const t = !over && g.paint(s, k, from.ink); if (t) put(t); }
});
addEventListener('pointerup', e => {
  const f = from; from = null; if (!f || e.pointerId !== f.id || busy()) return; const x = e.clientX - f.x, y = e.clientY - f.y;
  if (f.moved && g.swipe) { const cell = board.firstElementChild.clientWidth / g.view(s).cols, d = DIR(x, y); if (Math.max(Math.abs(x), Math.abs(y)) > 18) put(g.swipe(s, f.k, d, Math.max(1, Math.round(Math.max(Math.abs(x), Math.abs(y)) / cell)))); f.drew = true; }
  if (f.drew || f.moved) eat = Date.now();
});
addEventListener('pointercancel', () => { from = null; });
let eat = 0; // a click that follows a swipe is not a tap
board.addEventListener('click', e => { if (Date.now() - eat < 80 || busy()) return; const k = keyOf(e.target); if (k !== undefined) put(g.tap(s, k, mode)); });
board.addEventListener('contextmenu', e => { if (g?.modes) { e.preventDefault(); const k = keyOf(e.target); if (k !== undefined && !busy()) put(g.tap(s, k, g.modes[1][0])); } });
addEventListener('keydown', e => { if (!g || $('table').hidden || busy()) return; const d = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]; if (d && g.swipe) { e.preventDefault(); put(g.swipe(s, s.sel !== undefined && g.id === 'park' ? 'c' + s.sel : 0, d, 1)); } else if (d) { const b = [...board.querySelectorAll('button')], i = b.indexOf(document.activeElement), c = g.view(s).cols, to = b[i + { left: -1, right: 1, up: -c, down: c }[d]]; if (i >= 0 && to) { e.preventDefault(); to.focus(); } } else if (/^[0-9]$/.test(e.key) && g.id === 'sudoku' && +e.key <= s.n) put(g.pad(s, +e.key)); });

$('send').onclick = async () => {
  const done = doneToday(), l = daily(), text = `코롱 보드게임방 오늘의 세 판\n${l.map(id => `${gameOf(id).name} ${clock(done[id])}`).join('\n')}\n합쳐서 ${clock(l.reduce((a, id) => a + done[id], 0))}. 너는?\nhttps://dungsk.github.io/kolong-brain/board.html`, b = $('send');
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); b.textContent = '글을 복사했어'; setTimeout(() => { b.textContent = '친구한테 자랑하기'; }, 2000); } } catch { /* closed the sheet */ }
};
const go = () => { const id = location.hash.slice(1); if (gameOf(id)) open(id); else hall(); }; addEventListener('hashchange', () => { if (location.hash) go(); }); go();
