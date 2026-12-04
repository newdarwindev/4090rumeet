import { readFileSync } from 'node:fs';
import { digest, validate } from './contract.mjs';

export function inspect(replicaPath, procedure) {
  const p = validate(procedure);
  const record = JSON.parse(readFileSync(replicaPath, 'utf8'));
  let verdict = 'unverified', reason;
  if (!record) reason = 'missing';
  else if (record.workspace !== p.target || record.event !== p.event || record.rollout !== p.rollout) reason = 'mismatch';
  else if (!Number.isSafeInteger(record.utcMinute)) reason = 'invalid-time';
  else if (record.utcMinute <= p.strictlyAfterUtcMinute) reason = 'stale';
  else { verdict = 'verified'; reason = 'fresh'; }
  return { emitter:'fixture-observer', revisionDigest:digest(p), observed:record, verdict, reason };
}

export function project(bundle) {
  const p = validate(bundle.rehearsal.procedure);
  const rd = digest(p), attempt = bundle.attempt, observed = bundle.observation;
  const bound = bundle.rehearsal.revisionDigest === rd &&
    bundle.approval.revisionDigest === rd && bundle.approval.target === p.target &&
    attempt.revisionDigest === rd && attempt.target === p.target &&
    attempt.key === digest(bundle.approval) && attempt.outcome === 'read-attempted' &&
    observed?.emitter === 'fixture-observer' && observed.revisionDigest === rd;
  const event = observed?.observed;
  const fresh = event?.workspace === p.target && event.event === p.event && event.rollout === p.rollout &&
    Number.isSafeInteger(event.utcMinute) && event.utcMinute > p.strictlyAfterUtcMinute;
  return { revision:p.revision, target:p.target, verdict:bound && fresh && observed.verdict === 'verified' ? 'verified' : 'unverified',
    reason:bound ? (fresh ? observed.reason : 'fresh-matching-receipt-required') : 'receipt-chain-incomplete' };
}
