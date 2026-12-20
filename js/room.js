// The room in the picture. Shared by the desk (table.js) and the fronts of the files (covers.js).
import { el } from './ui.js';
import { pic } from '../../kolong/js/friends.js';
import { NAME, ITEM } from './mind/kit.js';

export const it = id => el('img', { className: 'it', src: `items/${id}.svg`, alt: ITEM[id] });
export const who = (id, mood, alt = '') => el('img', { src: pic(id, mood), alt, draggable: false });
/** The room in the picture: a window, a clock, and the people with their things. */
export function room(sc, small) {
  const hand = (deg, cls) => { const i = el('i', { className: cls }); i.style.transform = `rotate(${deg}deg)`; return i; }, n = sc.people.length;
  return el('div', { className: `room p${n}${small ? ' tiny' : ''}`, role: 'img', 'aria-label': small ? '' : sc.people.map(p => `${NAME[p.id]}, ${ITEM[p.item]}`).join('. ') },
    el('div', { className: 'pane ' + sc.sky }, el('i')), el('div', { className: 'clock' }, ...[12, 3, 6, 9].map(h => el('b', {}, String(h))), hand(sc.hour * 30, 'hh'), hand(0, 'mm')),
    el('div', { className: 'folk' }, ...sc.people.map(p => el('figure', {}, who(p.id, p.mood), it(p.item)))));
}
