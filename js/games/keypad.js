// Number pad shared by baseball and digit span screens. Screen-only helper (DOM), no rules here.
import { el } from '../ui.js';

// opts: { digits: ['1'..], length, distinct, label, onSubmit(code), extra: [buttons] }
export function keypad(opts) {
  let code = '';
  const slots = el('div', { className: 'kp-slots', 'aria-live': 'polite' });
  const submit = el('button', { className: 'btn kp-go', type: 'button', disabled: true, onclick: () => opts.onSubmit(code) }, opts.label);
  const keys = opts.digits.map(d => el('button', { className: 'kp-key', type: 'button', onclick: () => press(d) }, d));
  function draw() {
    const n = Math.max(opts.length, code.length);
    slots.replaceChildren(...Array.from({ length: n }, (_, i) => el('span', { className: 'kp-slot' + (code[i] ? ' on' : '') }, code[i] || '')));
    submit.disabled = code.length !== opts.length;
    keys.forEach(k => { k.disabled = code.length >= opts.length || (opts.distinct && code.includes(k.textContent)); });
  }
  function press(d) { if (code.length < opts.length) { code += d; draw(); } }
  const back = el('button', { className: 'kp-key kp-back', type: 'button', 'aria-label': '하나 지우기', onclick: () => { code = code.slice(0, -1); draw(); } }, '지우기');
  draw();
  return {
    node: el('div', { className: 'kp' }, slots, el('div', { className: 'kp-grid' }, ...keys, back), el('div', { className: 'kp-acts' }, ...(opts.extra || []), submit)),
    set(c) { code = c.slice(0, opts.length); draw(); },
  };
}
