import { digest, validate } from './contract.mjs';

function openRoom(room, grant) {
  if (room.owner !== grant.actor || room.id !== grant.roomId || grant.scope !== 'rehearsal-read')
    throw new Error('Room is outside rehearsal grant');
  return room.rollout;
}

export function demonstrate(roomA, grantA, procedure) {
  validate(procedure);
  if (grantA.actor !== 'lab-a' || openRoom(roomA, grantA) !== procedure.rollout)
    throw new Error('Invalid demonstration');
  return { phase:'demonstrated', from:'lab-a', roomId:roomA.id, procedure, revisionDigest:digest(procedure) };
}

export function teachBack(roomB, grantB, teaching) {
  const p = validate(teaching.procedure);
  if (grantB.actor !== 'lab-b' || roomB.id === teaching.roomId ||
      teaching.phase !== 'demonstrated' || teaching.from !== 'lab-a' ||
      openRoom(roomB, grantB) !== p.rollout || teaching.revisionDigest !== digest(p))
    throw new Error('Not a separate teach-back for the demonstrated revision');
  return { phase:'rehearsed', source:'lab-b', roomId:roomB.id, procedure:p, revisionDigest:digest(p) };
}
