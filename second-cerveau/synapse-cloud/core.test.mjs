import test from 'node:test';
import assert from 'node:assert/strict';
import {plan,describe,syncBubble,normalize} from './core.mjs';
const A={mode:'off',volume:.3},B={mode:'auto',volume:.4},C={mode:'off',volume:.5};
const accountId='11111111-1111-1111-1111-111111111111',bubbleId='node:test';
test('empty stores agree',()=>assert.equal(plan(null,null,null),'same'));
test('initial local profile is pushed',()=>assert.equal(plan(A,null,null),'push'));
test('fresh device downloads remote profile',()=>assert.equal(plan(null,A,null),'pull'));
test('known remote changes are pulled',()=>assert.equal(plan(A,B,A),'pull'));
test('local changes are pushed',()=>assert.equal(plan(B,A,A),'push'));
test('concurrent edits are not overwritten',()=>assert.equal(plan(B,C,A),'conflict'));
test('missing cloud history stops synchronization',()=>assert.equal(plan(A,null,A),'conflict'));
test('invalid metadata rejected',()=>assert.throws(()=>normalize({mode:'off',volume:2})));
function fixture({record=null,base=null,row=null,blob=null,ack=true,append=true,guard=async()=>{}}={}){
 let writes=0,uploads=0,finished=0,replacement;
 const local={read:async()=>({record,base,stamp:'stamp'}),finish:async(id,s,b,r)=>{finished++;replacement=r;return ack}};
 const remote={latest:async()=>row,upload:async()=>{uploads++},append:async()=>{writes++;return append},download:async()=>blob};
 return {args:{bubbleId,accountId,local,remote,guard},get:()=>({writes,uploads,finished,replacement})};
}
test('file upload then revision append',async()=>{
 const record={mode:'file',volume:.4,name:'sample.mp3',blob:new Blob(['fiction'],{type:'audio/mpeg'})};
 const f=fixture({record});assert.equal((await syncBubble(f.args)).status,'push');assert.equal(f.get().uploads,1);assert.equal(f.get().writes,1);
});
test('file pull verifies bytes',async()=>{
 const blob=new Blob(['fiction'],{type:'audio/mpeg'}),record={mode:'file',volume:.4,name:'sample.mp3',blob},p=await describe(record);
 const f=fixture({row:{revision:1,profile:p},blob});assert.equal((await syncBubble(f.args)).status,'pull');assert.equal(await f.get().replacement.blob.text(),'fiction');
});
test('corrupt audio does not touch local state',async()=>{
 const p=await describe({mode:'file',volume:.4,name:'sample.mp3',blob:new Blob(['fiction'],{type:'audio/mpeg'})});
 const f=fixture({row:{revision:1,profile:p},blob:new Blob(['corrupt'],{type:'audio/mpeg'})});await assert.rejects(syncBubble(f.args));assert.equal(f.get().finished,0);
});
test('duplicate concurrent revision is a conflict',async()=>{
 const f=fixture({record:A,append:false});assert.equal((await syncBubble(f.args)).status,'conflict');assert.equal(f.get().finished,0);
});
test('changed local stamp is reported',async()=>{
 const f=fixture({record:A,ack:false});assert.equal((await syncBubble(f.args)).status,'local-changed');
});
test('account guard prevents local and remote writes',async()=>{
 const f=fixture({record:A,guard:async()=>{throw Error('Account changed')}});await assert.rejects(syncBubble(f.args));assert.equal(f.get().writes,0);assert.equal(f.get().finished,0);
});

test('read-only recovery fills a missing local file without uploading',async()=>{
 const blob=new Blob(['fiction'],{type:'audio/mpeg'});
 const p=await describe({mode:'file',volume:.4,name:'sample.mp3',blob});
 const f=fixture({row:{revision:1,profile:p},blob});
 const r=await syncBubble({...f.args,restoreOnly:true});
 assert.equal(r.status,'pull');assert.equal(f.get().writes,0);assert.equal(f.get().uploads,0);assert.equal(await f.get().replacement.blob.text(),'fiction');
});
test('read-only recovery does not overwrite an existing different profile',async()=>{
 const f=fixture({record:A,base:A,row:{revision:2,profile:B}});
 assert.equal((await syncBubble({...f.args,restoreOnly:true})).status,'conflict');
 assert.equal(f.get().finished,0);assert.equal(f.get().writes,0);
});
test('read-only recovery does not upload a local-only profile',async()=>{
 const f=fixture({record:A});
 assert.equal((await syncBubble({...f.args,restoreOnly:true})).status,'conflict');
 assert.equal(f.get().writes,0);assert.equal(f.get().finished,0);
});
test('read-only identical existing profile needs no writes',async()=>{
 const f=fixture({record:A,row:{revision:1,profile:A}});
 assert.equal((await syncBubble({...f.args,restoreOnly:true})).status,'same');assert.equal(f.get().finished,0);
});
test('read-only recovery rejects corrupt blob before local write',async()=>{
 const p=await describe({mode:'file',volume:.4,name:'sample.mp3',blob:new Blob(['fiction'],{type:'audio/mpeg'})});
 const f=fixture({row:{revision:1,profile:p},blob:new Blob(['corrupt'],{type:'audio/mpeg'})});
 await assert.rejects(syncBubble({...f.args,restoreOnly:true}));assert.equal(f.get().finished,0);
});
