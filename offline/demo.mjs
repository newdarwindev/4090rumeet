import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { digest, spec } from './contract.mjs';
import { demonstrate, teachBack } from './rehearsal.mjs';
import { approve, execute } from './execution.mjs';
import { inspect, project } from './observer.mjs';

const donors = JSON.parse(readFileSync(new URL('./donors.json', import.meta.url),'utf8'));
const cases = Object.freeze({fresh:872, stale:852, missing:null, wrong:872});

export function run(scenario='fresh') {
  if (!Object.hasOwn(cases,scenario)) throw new Error('Choose fresh, stale, missing or wrong');
  const root=mkdtempSync(join(tmpdir(),'4090-release-'));
  const replicaPath=join(root,'replica.json');
  let bundle;
  try {
    mkdirSync(join(root,'journal'));
    const p=spec(), rd=digest(p), now=870;
    const rooms=[{owner:'lab-a',id:'desk-a',rollout:42},{owner:'lab-b',id:'desk-b',rollout:42}];
    const grant = room => ({ actor:room.owner, roomId:room.id, scope:'rehearsal-read' });
    const teaching=demonstrate(rooms[0],grant(rooms[0]),p);
    const rehearsal=teachBack(rooms[1],grant(rooms[1]),teaching);
    const approval=approve(rehearsal,{actor:'fixture-owner',revisionDigest:rd,target:p.target,expiresAt:now+5},now);
    const record=cases[scenario] === null ? null : {workspace:scenario === 'wrong' ? 'replica-b' : 'replica-a',rollout:42,event:'ML-042',utcMinute:cases[scenario]};
    writeFileSync(replicaPath,JSON.stringify(record),{flag:'wx'});
    const request={journalDir:join(root,'journal'),procedure:p,approval,destination:p.target,now,replicaPath};
    const attempt=execute(request);
    const retry=execute(request);
    const observation=inspect(replicaPath,p);
    bundle={schema:1,evidenceTier:'fixture-contracts-only',scenario,donors,teaching,rehearsal,approval,attempt,retry,observation};
  } finally { rmSync(root,{recursive:true,force:true}); }
  return {...bundle,cleanup:{removed:!existsSync(root)},projection:project(bundle)};
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv[2] === 'replay') {
    if (!process.argv[3]) throw new Error('Provide a saved JSON receipt path');
    console.log(JSON.stringify(project(JSON.parse(readFileSync(process.argv[3],'utf8'))),null,2));
  } else console.log(JSON.stringify(run(process.argv[2]),null,2));
}
