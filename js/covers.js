// What is drawn on the front of each file: a taste of the game, small enough for a thumb. Sizes are in cqw so one drawing fits a phone and a desk.
import { el } from './ui.js';
import { pic } from '../../kolong/js/friends.js';
import { room } from './room.js';
import { scene } from './mind/memory.js';
import { mulberry32 } from './core.js';

const face = (id, mood, cls = '') => el('img', { src: pic(id, mood), alt: '', loading: 'lazy', className: cls }), box = (cls, ...k) => el('div', { className: cls }, ...k), b = (t, cls = '') => el('b', { className: cls }, t), bub = t => el('p', { className: 'q' }, t);
const window5 = (on, f) => box('cv-flat', ...Array.from({ length: 16 }, (_, i) => el('i', { className: on.includes(i) ? 'on' : '' }, ...(f[i] ? [face(...f[i])] : []))));
const COVER = {
  scene: () => room(scene(mulberry32(12), 4), true),
  palace: () => box('cv-word', b('냉장고에서 낙타가 이를 닦고 있다')),
  back: () => box('cv-walk', face('naengi', 'happy'), face('manse', 'happy'), face('naengi', 'wow')),
  digits: () => box('cv-num', b('5'), b('8'), b('2'), b('7')),
  grid: () => window5([2, 5, 11, 12], { 2: ['hwik', 'wow'], 5: ['naengi', 'mad'], 11: ['mungchi', 'happy'], 12: ['kko', 'sleep'] }),
  who: () => box('cv-tab', ...['', '부엌', '옥상', '창고'].map(t => b(t)), face('hwik', 'happy'), b('✕'), b('○', 'o'), b('✕'), face('mungchi', 'smug'), b('○', 'o'), b('✕'), b('✕'), face('naengi', 'mad'), b('✕'), b('✕'), b('○', 'o')),
  liar: () => box('cv-two', face('neo', 'smug'), bub('내가 안 먹었어'), bub('쟤 말 거짓말이야'), face('hwik', 'mad')),
  door: () => box('cv-door', face('manse', 'smug'), b('2 4 6'), el('span', { className: 'ok' }, '통과'), b('3 3 9'), el('span', {}, '안 돼')),
  baseball: () => box('cv-ball', b('4'), b('8'), b('2'), el('span', {}, '1S 2B')),
  auction: () => box('cv-card', b('3'), b('9'), b('6')),
  quiz: () => box('cv-word', b('반드시 참인 것은?')),
  bent: () => box('cv-one', bub('다들 사니까 안전합니다'), face('neo', 'smug')),
  fight: () => box('cv-vs', face('korong', 'mad'), b('!'), face('kko', 'mad')),
  pull: () => box('cv-pull', face('korong', 'happy'), el('i'), face('kko', 'cry')),
  sure: () => box('cv-word', b('모든 고양이는 부장님이다'), el('span', {}, '그러니까?')),
  gap: () => box('cv-gap', b('젖었다'), el('i', {}, '?'), b('비가 왔다')),
};
export const cover = id => el('span', { className: 'cover', 'aria-hidden': 'true' }, COVER[id]());
