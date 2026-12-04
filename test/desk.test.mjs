import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, transition, replay } from '../simulation.mjs';
const flow = (s, actions) => actions.reduce((x, a) => transition(x, a), s);
const approve = s => flow(s, ['teach', 'repeat', 'approve']);
test('distinct rehearse, approve, run and independently verify', () => {
  const s = flow(initial(), ['teach', 'repeat', 'approve', 'run', 'verify']);
  assert.equal(s.result.label, 'Verified');
  assert.equal(s.attempts, 1);
  assert.equal(s.log.length, 5);
  assert.equal(transition(s, 'run'), s);
});
for (const [fixture, expected] of [['stale','Unverified'],['missing','Unverified'],['wrong','Rejected']]) {
  test(fixture + ' readback cannot pass', () => {
    const s = flow(approve(transition(initial(), 'fixture', fixture)), ['run', 'verify']);
    assert.equal(s.result.label, expected);
  });
}
test('editing invalidates approval and forces new teach-back', () => {
  const before = approve(initial());
  const after = transition(before, 'edit');
  assert.equal(after.grant, null);
  assert.equal(after.version, 2);
  assert.equal(transition(after, 'run'), after);
  assert.equal(transition(after, 'approve'), after);
  assert.equal(flow(after, ['repeat', 'approve', 'run']).attempts, 1);
});
test('the observation is pinned at attempt, and replay does not run work', () => {
  const s = transition(approve(initial()), 'run');
  assert.equal(transition(s, 'fixture', 'stale'), s);
  const copy = replay(s);
  copy.push('tamper');
  assert.equal(s.log.length, 4);
  assert.equal(s.attempts, 1);
  assert.deepEqual(transition(s, 'reset'), initial());
});
test('invalid fixtures, grants and ordering fail closed', () => {
  const s = initial();
  for (const a of ['run', 'verify', 'approve', 'repeat']) assert.equal(transition(s, a), s);
  assert.equal(transition(s, 'fixture', '__proto__'), s);
  const valid = approve(s);
  const wrong = { ...valid, grant: { version: valid.version, workspace: 'other' } };
  assert.equal(transition(wrong, 'run'), wrong);
});
