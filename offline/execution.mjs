import { openSync, closeSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { digest, target, validate } from './contract.mjs';

export function approve(offer, consent, now) {
  const p = validate(offer.procedure);
  if (offer.phase !== 'rehearsed' || offer.source !== 'lab-b' ||
      offer.revisionDigest !== digest(p) || !consent || consent.actor !== 'fixture-owner' ||
      consent.revisionDigest !== digest(p) || consent.target !== p.target ||
      !Number.isSafeInteger(consent.expiresAt) || !Number.isSafeInteger(now) || consent.expiresAt <= now)
    throw new Error('Separate fixture-owner approval of this exact revision and target required');
  return { actor:consent.actor, revisionDigest:digest(p), target:p.target, expiresAt:consent.expiresAt };
}

export function execute({ journalDir, procedure, approval, destination, now, replicaPath, afterClaim }) {
  const p = validate(procedure);
  if (!approval || approval.actor !== 'fixture-owner' || approval.revisionDigest !== digest(p) ||
      approval.target !== target || destination !== target ||
      !Number.isSafeInteger(approval.expiresAt) || !Number.isSafeInteger(now) || now >= approval.expiresAt)
    throw new Error('Stale or out-of-scope approval');
  const key = digest(approval);
  const claimPath = join(journalDir, key + '.claim.json');
  const receiptPath = join(journalDir, key + '.read.json');
  let fd;
  try { fd = openSync(claimPath, 'wx', 0o600); }
  catch (e) {
    if (e.code !== 'EEXIST') throw e;
    if (!isReceiptAvailable(receiptPath)) return { key, outcome:'unknown', retry:false, performed:false };
    return { key, outcome:'already-recorded', retry:false, performed:false };
  }
  try { writeFileSync(fd, JSON.stringify({ key, target:destination, revisionDigest:digest(p) })); }
  finally { closeSync(fd); }
  afterClaim?.();
  readFileSync(replicaPath); // one authorized read, with no authority to set the final verdict
  const receipt = { key, outcome:'read-attempted', target:destination, revisionDigest:digest(p), performed:true };
  writeFileSync(receiptPath, JSON.stringify(receipt), { flag:'wx', mode:0o600 });
  return receipt;
}

function isReceiptAvailable(path) {
  try { return JSON.parse(readFileSync(path,'utf8')).outcome === 'read-attempted'; }
  catch (e) { if (e.code === 'ENOENT' || e instanceof SyntaxError) return false; throw e; }
}
