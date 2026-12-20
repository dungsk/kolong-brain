// 코롱 탐정 사무소, shared parts of the thinking games. Pure: no DOM, storage or network; randomness only from the rng passed in.
// Every game is { id, name, say, skill, levels, how, tip, make(lv, r, opt), view(s), press(s, k), end(s), solve(s) }.
// view(s) says what is on the paper (ask, say, text, scene, table, keys ...) and js/table.js draws it. solve(s) is the key a perfect player presses.
export const range = n => [...Array(n).keys()];
export const pick = (r, l) => l[Math.floor(r() * l.length)];
export const mix = (r, l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const some = (r, l, n) => mix(r, l).slice(0, n);

export const NAME = { korong: '코롱이', hwik: '휙이', naengi: '냉이', manse: '만세', mungchi: '뭉치', neo: '너 사장', kko: '꼬대표' };
export const FRIENDS = Object.keys(NAME);
export const ITEM = { umbrella: '우산', coffee: '커피', cake: '케이크', balloon: '풍선', letter: '편지', fish: '생선', book: '책', flower: '꽃', gift: '선물', bulb: '전구' };
export const THINGS = Object.keys(ITEM);

/** The right particle after a word: josa('냉이', '을', '를') is '냉이를'. */
export const josa = (w, closed, open) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? closed : open); };
export const iga = w => josa(w, '이', '가'), eun = w => josa(w, '은', '는'), eul = w => josa(w, '을', '를');

/**
 * Most games are a short pile of questions: choose, see why, go on.
 * deal(lv, r, opt) gives { qs, intro?, ... }. A question is { ask, keys, right, why, part?, wait?, say?, text?, scene?, ... }; everything else on it goes to the screen as it is.
 * need(n) is how many right answers make a win.
 */
export function series(cfg) {
  const now = s => s.qs[s.at];
  return {
    ...cfg,
    make(lv, r, opt) { const d = cfg.deal(lv, r, opt); return { ...d, lv, at: 0, got: [], took: undefined, marks: {}, open: !d.intro }; },
    view(s) {
      if (!s.open) return { ...s.intro, keys: [{ k: 'go', t: s.intro.go || '다 봤어', c: 'main' }] };
      const q = now(s), done = s.took !== undefined, extra = cfg.extra?.(s) || {};
      return { ...q, ...extra, wait: done ? 0 : q.wait, dots: s.qs.map((x, i) => (i < s.got.length ? (s.got[i] ? 'ok' : 'no') : i === s.at ? 'at' : '')), say: q.say?.map((b, i) => ({ ...b, mark: s.marks[i] })), done,
        keys: q.keys.map(k => ({ ...k, c: done ? (k.k === q.right ? 'right' : k.k === s.took ? 'wrong' : 'off') : '', off: done })), after: done ? { ok: s.got.at(-1), late: s.took === null, why: q.why } : null };
    },
    press(s, k) {
      if (!s.open) return k === 'go' || k === 'tick' ? { ...s, open: true } : null;
      const q = now(s);
      if (s.took !== undefined) return k === 'next' ? { ...s, at: s.at + 1, took: undefined, marks: {}, over: s.at + 1 >= s.qs.length || !!cfg.stop?.(s) } : null;
      if (k === 'tick') return q.wait ? { ...s, took: null, got: [...s.got, false] } : null;
      if (String(k).startsWith('mark')) { const i = +k.slice(4); return { ...s, marks: { ...s.marks, [i]: ((s.marks[i] || 0) + 1) % 3 }, soft: true }; }
      return q.keys.some(x => x.k === k) ? { ...s, took: k, got: [...s.got, k === q.right] } : null;
    },
    end(s) { if (!s.over) return null; const n = s.got.filter(Boolean).length, all = s.qs.length, win = cfg.win ? cfg.win(s) : n >= cfg.need(all); return { win, score: [n, all], text: cfg.word?.(s, win, n) || (n === all ? '하나도 안 틀렸다!' : win ? '통과!' : '조금 모자랐어') }; },
    solve: s => (!s.open ? 'go' : s.took !== undefined ? 'next' : now(s).right),
  };
}
export const keysOf = l => l.map((t, i) => ({ k: i, t }));
/** Mixes the choices and keeps track of the right one: choices(r, '맞는 말', ['틀린 말', ...]) */
export function choices(r, right, wrong) { const l = mix(r, [right, ...wrong]); return { keys: keysOf(l), right: l.indexOf(right) }; }
