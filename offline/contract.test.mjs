import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { run } from './demo.mjs';
import { digest, spec } from './contract.mjs';
import { demonstrate, teachBack } from './rehearsal.mjs';
import { approve, execute } from './execution.mjs';
import { project } from './observer.mjs';

const roomA = { id:'a', owner:'lab-a', rollout:42 };
const roomB = { id:'b', owner:'lab-b', rollout:42 };
const grant = room => ({ actor:room.owner, roomId:room.id, scope:'rehearsal-read' });
const proc = spec(), rd=digest(proc);
const consent = {actor:'fixture-owner',revisionDigest:rd,target:proc.target,expiresAt:875};
const teaching = demonstrate(roomA,grant(roomA),proc);
const offer = teachBack(roomB,grant(roomB),teaching);
const approval = approve(offer,consent,870);

test('offline composition records procedure, independent evidence, one read and cleanup', () => {
  const b=run();
  assert.equal(b.projection.verdict,'verified');
  assert.equal(b.attempt.performed,true);
  assert.equal(b.retry.performed,false);
  assert.equal(b.cleanup.removed,true);
  assert.ok(Object.values(b.donors).every(x=>!x.runtimeAdapter && /^[0-9a-f]{40}$/.test(x.sha)));
});
for (const scenario of ['stale','missing','wrong']) {
  test('independent observer withholds verification for '+scenario,()=>{
    assert.equal(run(scenario).projection.verdict,'unverified');
  });
}
test('teach-back cannot inherit A’s room or reuse one room identity',()=>{
  assert.throws(()=>teachBack(roomA,grant(roomB),teaching),/separate/);
  assert.throws(()=>teachBack({...roomB,id:'a'},{...grant(roomB),roomId:'a'},teaching),/separate/);
  assert.throws(()=>teachBack(roomB,grant(roomA),teaching),/separate/);
});
test('an offer cannot approve itself; approval is bound to revision and scope',()=>{
  assert.throws(()=>approve(offer,offer,870),/fixture-owner/);
  assert.throws(()=>approve(offer,{...consent,target:'wrong'},870),/fixture-owner/);
  const input={approval, now:870, destination:proc.target,procedure:proc};
  assert.throws(()=>execute({...input,procedure:spec(2)}),/out-of-scope/);
  assert.throws(()=>execute({...input,now:875}),/out-of-scope/);
  assert.throws(()=>execute({...input,destination:'wrong'}),/out-of-scope/);
});
test('interruption after claim leads to unknown across processes, not a duplicate read',()=>{
  const dir=mkdtempSync(join(tmpdir(),'4090-test-'));
  try {
    const request={procedure:proc,approval,now:870,destination:proc.target,journalDir:dir,replicaPath:join(dir,'unused')};
    assert.throws(()=>execute({...request,afterClaim(){throw new Error('interrupt');}}),/interrupt/);
    const program=`import { execute } from './offline/execution.mjs';console.log(JSON.stringify(execute(${JSON.stringify(request)})));`;
    const child=spawnSync(process.execPath,['--input-type=module','-e',program],{cwd:new URL('../',import.meta.url),encoding:'utf8'});
    assert.equal(child.status,0,child.stderr);
    assert.equal(JSON.parse(child.stdout).outcome,'unknown');
    assert.equal(readdirSync(dir).length,1);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
test('replay uses receipts only, not the destination or an executor claim of success',()=>{
  const b=run();
  assert.deepEqual(project(b),b.projection);
  assert.equal(project({...b,observation:null}).verdict,'unverified');
  assert.equal(project({...b,observation:{...b.observation,observed:{...b.observation.observed,utcMinute:852}}}).verdict,'unverified');
  const dir=mkdtempSync(join(tmpdir(),'4090-replay-'));
  try {
    const receipt=join(dir,'receipt.json');
    writeFileSync(receipt,JSON.stringify(b));
    const child=spawnSync(process.execPath,['offline/demo.mjs','replay',receipt],{cwd:new URL('../',import.meta.url),encoding:'utf8'});
    assert.equal(child.status,0,child.stderr);
    assert.deepEqual(JSON.parse(child.stdout),b.projection);
    assert.deepEqual(readdirSync(dir),['receipt.json']);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
