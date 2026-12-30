const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

test('question navigation draws the target and scrolls the question panel, not the page top', () => {
  const source = fs.readFileSync(path.join(__dirname, '../js/03-exam-and-reports.js'), 'utf8');
  const code = source.match(/function go\(i\)\{[^\n]+\}/)?.[0];
  assert.ok(code);
  const calls = [];
  const ctx = vm.createContext({
    active: { qs: [{}, {}, {}] }, idx: 0,
    tickTime: () => calls.push('tick'),
    drawQuestion: () => calls.push('draw'),
    $: id => {
      assert.equal(id, 'exam');
      return {querySelector: selector => {
        assert.equal(selector, '.exam-layout > .panel');
        return {scrollIntoView: options => calls.push(JSON.parse(JSON.stringify(options)))};
      }};
    },
  });
  vm.runInContext(code, ctx);
  ctx.go(1);
  assert.equal(ctx.idx, 1);
  assert.deepEqual(calls, ['tick', 'draw', {block:'start', behavior:'auto'}]);
  ctx.go(-1);
  ctx.go(3);
  assert.equal(calls.length, 3);
  assert.equal(ctx.idx, 1);
});

test('test timer and question timer retain existing live-update IDs', () => {
  const source = fs.readFileSync(path.join(__dirname, '../js/03-exam-and-reports.js'), 'utf8');
  assert.match(source, /class="ml-quiz-timer ml-quiz-total"/);
  assert.match(source, /class="ml-quiz-timer ml-question-timer"/);
  assert.match(source, /id="remaining"/);
  assert.match(source, /id="qtime"/);
  assert.match(source, /onclick="finishExam\(false\)"/);
});
