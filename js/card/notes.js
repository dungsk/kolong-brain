// What the coach writes down: was the choice close enough to the best one, and which mistake keeps coming back. Pure.
const KIND = { half: 'raise', pot: 'raise', small: 'raise', big: 'raise' }, kind = k => KIND[k] || k;
export function judge({ ev, slack }, k) { const best = Object.keys(ev).reduce((a, b) => ev[b] > ev[a] ? b : a), loss = ev[best] - ev[k]; return { best, loss, ok: loss <= slack }; }
/** { seen: choices, good: good ones, slips: { "fold>call": times } }, first what I did, then what was better. */
export const empty = () => ({ seen: 0, good: 0, slips: {} });
export function jot(n, k, j, named = true) { const t = { seen: n.seen + 1, good: n.good + j.ok, slips: { ...n.slips } }; if (!j.ok && named) { const id = `${kind(k)}>${kind(j.best)}`; t.slips[id] = (t.slips[id] || 0) + 1; } return t; }
const SAY = {
  'fold>call': ['겁이 많아', '받아도 되는 자리에서 접었어'], 'fold>raise': ['좋은 패를 버려', '세게 걸 자리에서 접었어'], 'call>fold': ['미련이 많아', '접을 자리에서 따라갔어'], 'call>raise': ['너무 얌전해', '더 걸어도 되는데 참았어'], 'raise>call': ['손이 먼저 나가', '참을 자리에서 질렀어'], 'raise>fold': ['허세가 세', '접을 자리에서 질렀어'], 'raise>raise': ['크기를 못 맞춰', '거는 크기가 어긋났어'],
  'hit>stand': ['욕심이 많아', '멈출 자리에서 한 장 더 받았어'], 'stand>hit': ['몸을 사려', '더 받을 자리에서 멈췄어'], 'hit>double': ['기회를 흘려', '두 배 걸 자리에서 그냥 받았어'], 'stand>double': ['기회를 흘려', '두 배 걸 자리에서 멈췄어'], 'double>hit': ['두 배를 좋아해', '그냥 받을 자리에서 두 배를 걸었어'], 'double>stand': ['두 배를 좋아해', '멈출 자리에서 두 배를 걸었어'],
  'split>hit': ['막 나눠', '안 나눌 패를 나눴어'], 'split>stand': ['막 나눠', '그대로 둘 패를 나눴어'], 'split>double': ['막 나눠', '두 배 걸 패를 나눴어'], 'hit>split': ['나눌 줄을 몰라', '나눌 패를 그냥 받았어'], 'stand>split': ['나눌 줄을 몰라', '나눌 패에서 멈췄어'], 'double>split': ['나눌 줄을 몰라', '나눌 패에 두 배를 걸었어'],
};
/** The habit worth fixing first, once there is enough to go on. */
export function habit(n) {
  if (n.seen < 10) return null; const score = Math.round(100 * n.good / n.seen), top = Object.entries(n.slips).filter(x => SAY[x[0]]).sort((a, b) => b[1] - a[1])[0];
  return !top || top[1] < 2 ? { score, title: '나쁜 버릇이 안 보여', text: `${n.seen}번 골라서 ${n.good}번 잘 골랐어` } : { score, title: SAY[top[0]][0], text: `${SAY[top[0]][1]}. ${n.seen}번 중 ${top[1]}번` };
}
