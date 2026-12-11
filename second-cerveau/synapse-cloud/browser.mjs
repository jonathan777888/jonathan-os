import { syncBubble } from './core.mjs?v=2';

export const stampKey=(scope,id)=>'synapse-sync-stamp-v1:'+JSON.stringify([scope,id]);
const baseKey=(scope,id)=>'synapse-sync-base-v1:'+JSON.stringify([scope,id]);
const archiveKey=(scope,id)=>'synapse-sync-archive-v1:'+JSON.stringify([scope,id,crypto.randomUUID()]);
const profileKey=(scope,id)=>'synapse-music-v1:'+JSON.stringify([scope,id]);

// Queue all operations in one IDB transaction. The account is checked again at
// the exact point of any local write. A failed archive/write aborts the batch.
async function transaction(openDB,mode,operation) {
  const db=await openDB();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('tracks',mode),store=tx.objectStore('tracks');
    let result, failure;
    const abort=e=>{failure=e;try{tx.abort()}catch{}};
    tx.oncomplete=()=>{db.close();resolve(result)};
    tx.onerror=tx.onabort=()=>{db.close();reject(failure||tx.error||Error('Local transaction failed'))};
    try{operation(store,x=>{result=x},abort)}catch(e){abort(e)}
  });
}
function readAll(store,keys,done,abort){
  const values=[];let remaining=keys.length;
  keys.forEach((key,i)=>{
    const req=store.get(key);
    req.onsuccess=()=>{try{values[i]=req.result??null;if(--remaining===0)done(values)}catch(e){abort(e)}};
    req.onerror=()=>abort(req.error||Error('Local read failed'));
  });
}
export function makeLocal({openDB,scope,guardSync}) {
  return {
    read(id){
      return transaction(openDB,'readonly',(store,done,abort)=>{
        readAll(store,[profileKey(scope,id),baseKey(scope,id),stampKey(scope,id)],([record,base,stamp])=>done({record,base,stamp}),abort);
      });
    },
    finish(id,stamp,base,replacement,accountId){
      return transaction(openDB,'readwrite',(store,done,abort)=>{
        readAll(store,[profileKey(scope,id),stampKey(scope,id)],([previous,now])=>{
          guardSync(accountId);
          if(accountId!==scope||stamp!==now){done(false);return}
          if(replacement!==undefined){
            if(previous)store.put(previous,archiveKey(scope,id));
            store.put(replacement,profileKey(scope,id));
            store.put(crypto.randomUUID(),stampKey(scope,id));
          }
          store.put(base,baseKey(scope,id));done(true);
        },abort);
      });
    }
  };
}
// Copy, never move, legacy local profiles. Do not replace an existing account profile.
export async function copyLocal({openDB,scope,id,guardSync}){
  return transaction(openDB,'readwrite',(store,done,abort)=>{
    readAll(store,[profileKey('local',id),profileKey(scope,id)],([old,current])=>{
      guardSync(scope);
      if(!old||current){done(false);return}
      store.put(old,profileKey(scope,id));store.put(crypto.randomUUID(),stampKey(scope,id));done(true);
    },abort);
  });
}
export async function syncLibrary({openDB,ids,accountId,remote,guard,guardSync,restoreOnly=false,onProgress=()=>{}}){
  const local=makeLocal({openDB,scope:accountId,guardSync});
  const result={same:0,push:0,pull:0,conflict:0,'local-changed':0,errors:0};
  await guard(accountId);
  const remoteIds=await remote.listIds();
  const all=[...new Set(restoreOnly?remoteIds:[...remoteIds,...ids])];
  let completed=0;onProgress(completed,all.length);
  for(const bubbleId of all){
    await guard(accountId);
    try{
      const r=await syncBubble({bubbleId,accountId,local,remote,guard,restoreOnly});
      result[r.status]++;
    }catch{result.errors++}
    onProgress(++completed,all.length);
  }
  return {...result,total:all.length};
}
