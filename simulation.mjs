const fixtures = Object.freeze({
  fresh: { event: 'ML-042', minute: 872, workspace: 'replica-a' },
  stale: { event: 'ML-042', minute: 852, workspace: 'replica-a' },
  missing: null,
  wrong: { event: 'ML-042', minute: 872, workspace: 'replica-b' },
});
const own = (obj, key) => Object.hasOwn(obj, key);
const append = (s, event, patch = {}) => ({ ...s, ...patch, log: [...s.log, event] });

export function initial() {
  return { phase: 'idle', version: 1, fixture: 'fresh', grant: null,
    result: null, attempts: 0, log: [] };
}

export function observe(s) {
  const observation = fixtures[s.fixture];
  if (!observation) return { label: 'Unverified', reason: 'The replica has no arrival receipt.' };
  if (observation.workspace !== 'replica-a') return { label: 'Rejected', reason: 'The receipt came from the wrong workspace.' };
  if (observation.minute <= 870) return { label: 'Unverified', reason: 'The receipt predates the 14:30 rehearsal.' };
  return { label: 'Verified', reason: 'ML-042 arrived at 14:32 UTC in the authorized replica.' };
}

export function transition(s, action, input) {
  switch (action) {
    case 'fixture':
      if (!own(fixtures, input) || input === s.fixture || s.phase === 'run' || s.phase === 'verified') return s;
      return append(s, 'Fixture observation changed: ' + input + '. The procedure and its scope did not change.', { fixture: input });
    case 'teach':
      return s.phase === 'idle' ? append(s, 'Lab A demonstrated revision 42 and the ML-042 freshness rule.', { phase: 'taught' }) : s;
    case 'repeat':
      return s.phase === 'taught' ? append(s, 'Lab B explained the rule and repeated it on a disposable desk under its own rehearsal grant.', { phase: 'repeated' }) : s;
    case 'approve':
      return s.phase === 'repeated' ? append(s, 'Owner approved v' + s.version + ': read replica-a once; no writes.', { phase: 'approved', grant: { version: s.version, workspace: 'replica-a' } }) : s;
    case 'edit':
      if (!['repeated', 'approved'].includes(s.phase)) return s;
      return append(s, 'Procedure advanced to v' + (s.version + 1) + '. Teach-back and approval must be repeated.', { phase: 'taught', version: s.version + 1, grant: null });
    case 'run':
      if (s.phase !== 'approved' || s.grant?.version !== s.version || s.grant.workspace !== 'replica-a') return s;
      return append(s, 'Runspindle fixture attempted one read in replica-a. Approval was consumed; no writes.', { phase: 'run', grant: null, attempts: s.attempts + 1 });
    case 'verify': {
      if (s.phase !== 'run') return s;
      const result = observe(s);
      return append(s, 'Independent observer: ' + result.label + '. ' + result.reason, { phase: 'verified', result });
    }
    case 'reset': return initial();
    default: return s;
  }
}

export function replay(s) { return [...s.log]; }
