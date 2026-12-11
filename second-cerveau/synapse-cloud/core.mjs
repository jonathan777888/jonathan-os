// Synapse Cloud: isolated, append-only, per-bubble audio synchronization.
export const MAX_BYTES = 30 * 1024 * 1024;
const hashPattern = /^[0-9a-f]{64}$/;
const idPattern = /^(centre|node:[A-Za-z0-9_-]{1,120})$/;
const accountPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function digest(blob) {
  const bytes = await globalThis.crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
}
export function normalize(p) {
  if (p === null) return null;
  if (!p || !['auto', 'off', 'file'].includes(p.mode) || !Number.isFinite(p.volume) || p.volume < 0 || p.volume > 1) throw Error('Invalid audio profile');
  const q = {mode:p.mode, volume:p.volume};
  if (p.mode === 'file') {
    if (typeof p.name !== 'string' || !p.name.length || p.name.length > 255 || typeof p.mime !== 'string' || !/^(audio\/[A-Za-z0-9.+_-]+|application\/octet-stream)$/.test(p.mime) || !hashPattern.test(p.sha256) || !Number.isSafeInteger(p.size) || p.size < 1 || p.size > MAX_BYTES) throw Error('Invalid audio metadata');
    Object.assign(q, {name:p.name, mime:p.mime, sha256:p.sha256, size:p.size});
  }
  return q;
}
export async function describe(record) {
  if (record == null) return null;
  const p = {mode:record.mode, volume:record.volume ?? .25};
  if (p.mode === 'file') {
    const b = record.blob;
    if (!(b instanceof Blob) || !b.size || b.size > MAX_BYTES) throw Error('Missing or oversized audio');
    Object.assign(p, {name:record.name, mime:b.type || 'application/octet-stream', sha256:await digest(b), size:b.size});
  }
  return normalize(p);
}
const equal = (a,b) => JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
export function plan(local, remote, base) {
  if (remote === null && base !== null) return 'conflict'; // Cloud history unexpectedly missing.
  if (equal(local,remote)) return 'same';
  if (local === null) return 'pull'; // Missing local record is never a deletion.
  if (equal(remote,base)) return 'push';
  if (equal(local,base)) return 'pull';
  return 'conflict';
}
async function verify(blob, profile) {
  if (!(blob instanceof Blob) || blob.size !== profile.size || await digest(blob) !== profile.sha256) throw Error('Audio integrity check failed');
  return new Blob([blob], {type:profile.mime});
}
// local.read -> {record,base,stamp}; local.finish must atomically compare stamp,
// verify the account, update the checkpoint, and optionally write a downloaded record.
// Existing local records are never deleted by this engine.
export async function syncBubble({bubbleId, accountId, local, remote, guard, restoreOnly=false}) {
  if (!idPattern.test(bubbleId) || !accountPattern.test(accountId)) throw Error('Invalid identity');
  await guard(accountId);
  const entry = await local.read(bubbleId);
  const current = await describe(entry.record);
  const row = await remote.latest(bubbleId);
  if (row && (!Number.isSafeInteger(row.revision) || row.revision < 1 || row.revision >= 2147483647)) throw Error('Invalid revision');
  const incoming = row ? normalize(row.profile) : null;
  if (row && incoming === null) throw Error('Invalid cloud record');
  // Recovery does not overwrite existing profiles or upload changes.
  // Do not acknowledge a different remote revision against an existing local record.
  if (restoreOnly && current !== null) return {status:equal(current,incoming)?'same':'conflict'};
  const action = plan(current,incoming,entry.base ?? null);
  if (restoreOnly && action !== 'pull') return {status:action==='same'?'same':'conflict'};
  await guard(accountId);
  if (action === 'conflict') return {status:'conflict'};
  if (action === 'push') {
    if (current.mode === 'file') await remote.upload(current,entry.record.blob);
    await guard(accountId);
    if (!await remote.append(bubbleId,(row?.revision ?? 0)+1,current)) return {status:'conflict'};
  }
  let replacement;
  if (action === 'pull') {
    replacement = {mode:incoming.mode,volume:incoming.volume};
    if (incoming.mode === 'file') Object.assign(replacement,{name:incoming.name,blob:await verify(await remote.download(incoming),incoming)});
  }
  await guard(accountId);
  const acknowledged = await local.finish(bubbleId,entry.stamp,action === 'push' ? current : incoming,replacement,accountId);
  return {status:acknowledged ? action : 'local-changed'};
}
// Uses the existing authenticated browser client, never a service-role key.
export function makeSupabaseRemote(client, accountId, guard, {readOnly=false}={}) {
  if (!accountPattern.test(accountId)) throw Error('Invalid account');
  const table = 'synapse_audio_revisions', bucket = client.storage.from('synapse-private-audio-v1');
  const check = () => guard(accountId);
  const path = p => accountId + '/' + normalize(p).sha256;
  async function download(p) {
    await check(); const r = await bucket.download(path(p)); await check();
    if (r.error) throw r.error;
    return verify(r.data,p);
  }
  return {
    // Enumerate only actual cloud audio records, including ones whose bubbles
    // are not loaded in the current map. Stable ordering and explicit pagination.
    async listIds() {
      const ids=new Set(),pageSize=500;
      for(let offset=0;offset<50000;offset+=pageSize){
        await check();
        const r=await client.from(table).select('bubble_id').eq('user_id',accountId)
          .order('bubble_id',{ascending:true}).order('revision',{ascending:true}).range(offset,offset+pageSize-1);
        await check();if(r.error)throw r.error;
        if(!Array.isArray(r.data))throw Error('Invalid audio index');
        for(const row of r.data){if(!idPattern.test(row.bubble_id))throw Error('Invalid audio index');ids.add(row.bubble_id)}
        if(r.data.length<pageSize)return [...ids];
      }
      throw Error('Audio history exceeds index limit');
    },
    async latest(id) {
      if (!idPattern.test(id)) throw Error('Invalid bubble');
      await check(); const r = await client.from(table).select('revision,profile').eq('user_id',accountId).eq('bubble_id',id).order('revision',{ascending:false}).limit(1).maybeSingle(); await check();
      if (r.error) throw r.error; return r.data ?? null;
    },
    async download(p) { return download(p); },
    async upload(p,blob) {
      if(readOnly)throw Error('Recovery cannot upload');
      await verify(blob,p); await check();
      const r = await bucket.upload(path(p),blob,{upsert:false,contentType:p.mime,cacheControl:'0'}); await check();
      // A duplicate content hash is safe only if the existing bytes verify.
      if (r.error) { try { await download(p); } catch { throw r.error; } }
      else await download(p);
    },
    async append(id,revision,profile) {
      if(readOnly)throw Error('Recovery cannot append');
      if (!idPattern.test(id) || !Number.isSafeInteger(revision) || revision < 1 || revision > 2147483647) throw Error('Invalid revision');
      await check(); const r = await client.from(table).insert({user_id:accountId,bubble_id:id,revision,profile:normalize(profile)}); await check();
      if (r.error?.code === '23505') return false;
      if (r.error) throw r.error; return true;
    }
  };
}
