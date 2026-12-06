// Repo-level checks: pure files stay pure, dev-private stays out of git, shared files match kolong-saju, words stay clean.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const read = f => readFileSync(f, 'utf8');
const code = f => read(f).split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');

test('pure modules never touch the browser', () => {
  const files = ['js/core.js', 'js/texts.js', 'js/dev-view.js',
    ...readdirSync('js/games').filter(f => f.endsWith('.js') && !f.endsWith('-view.js')).map(f => 'js/games/' + f),
    ...(existsSync('js/quiz') ? readdirSync('js/quiz').filter(f => f.endsWith('.js')).map(f => 'js/quiz/' + f) : [])];
  for (const f of files) assert.doesNotMatch(code(f), /\b(document|window|localStorage|sessionStorage|navigator)\b|\bfetch\(/, `${f} touches the browser; move that to play.js or app.js`);
});

test('dev-private is ignored by git and never tracked', () => {
  assert.match(read('.gitignore'), /^dev-private\/$/m);
  const ignored = spawnSync('git', ['check-ignore', '-q', 'dev-private/strategy.json']);
  assert.equal(ignored.status, 0, 'git check-ignore dev-private/strategy.json failed');
  const tracked = spawnSync('git', ['ls-files', 'dev-private'], { encoding: 'utf8' });
  assert.equal(tracked.stdout.trim(), '');
  const sw = read('sw.js');
  assert.doesNotMatch(sw.slice(sw.indexOf('const SHELL'), sw.indexOf('const PRIVATE')), /dev-private/);
  assert.match(sw, /PRIVATE\.test\(url\.pathname\)\) return;/, 'sw.js must skip dev-private/ requests');
});

test('shared files are byte-identical to kolong-saju', () => {
  const shared = ['CLAUDE.md', 'css/base.css', 'css/devnotes.css', 'js/bones.js', 'js/ui.js', 'js/devnotes.js', 'js/devnotes-core.js',
    'tools/pre-commit', 'tools/lint.mjs', 'tools/install-hooks.sh', 'tools/korong-art.sha256', 'tools/test.mjs', 'tools/make_icons.py'];
  const other = '../kolong-saju/';
  if (!existsSync(other)) return;
  for (const f of shared) assert.ok(readFileSync(f).equals(readFileSync(other + f)), `${f} differs from kolong-saju; copy it over`);
});

// words Korong never says: stock AI phrases, translationese, scary words
const BANNED = ['결론적으로', '시사하는 바', '되어지', '~을 통해', '을 통해', '를 통해', '도움이 되셨', '궁금한 점', '최적의', '혁신', '여정', '다양한', '중요합니다', '—', '·하', '불행', '위험해', '망했'];
test('Korong lines: no stock phrases, no repeated sentence frames, ASCII console', async () => {
  const T = await import('../js/texts.js');
  const lines = [...T.HOME_SAY, ...Object.values(T.AFTER).flat(), ...Object.values(T.MEMORY_AFTER).flat(), ...Object.values(T.TEASE).flat(),
    ...Object.values(T.RULES).flatMap(r => [r.title, ...r.lines]), ...Object.values(T.NO_FORK), ...Object.values(T.TIMEOUT), ...Object.values(T.REWARD_SAY)];
  for (const l of lines) for (const b of BANNED) assert.ok(!l.includes(b), `"${b}" in: ${l}`);
  // the same opening two words twice in one list reads like a template
  for (const list of [T.HOME_SAY, ...Object.values(T.AFTER), ...Object.values(T.TEASE)]) {
    const heads = list.map(l => l.split(' ').slice(0, 2).join(' '));
    assert.equal(new Set(heads).size, heads.length, 'repeated opening: ' + heads.join(' / '));
  }
  for (const f of ['js/play.js', 'js/app.js', 'js/dev-view.js', ...readdirSync('js/games').map(f => 'js/games/' + f)])
    for (const m of read(f).matchAll(/console\.\w+\((.*)\)/g)) assert.doesNotMatch(m[1], /[^\x00-\x7f]/, f);
  for (const r of Object.values(T.RULES)) assert.ok(r.lines.some(l => l.includes('예를 들어')), r.title + ' needs an example');
});
