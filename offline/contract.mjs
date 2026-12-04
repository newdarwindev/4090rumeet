import { createHash } from 'node:crypto';
export const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const target = 'replica-a';
export function spec(revision = 1) {
  if (!Number.isSafeInteger(revision) || revision < 1) throw new Error('Invalid revision');
  return { revision, rollout: 42, event: 'ML-042', strictlyAfterUtcMinute: 870, target, scope: 'read-once' };
}
export function validate(p) {
  if (!p || digest(p) !== digest(spec(p.revision))) throw new Error('Unrecognized procedure contract');
  return p;
}
