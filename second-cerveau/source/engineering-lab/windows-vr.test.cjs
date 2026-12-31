'use strict';
// Isolated simulation of Windows enumeration, media capture, and paired signaling.
// No external network, installed driver, or user's saved data is used.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const source=fs.readFileSync(process.argv[2]||path.join(__dirname,'../../synapse-minimal.js'),'utf8');
new vm.Script(source);
const a=source.indexOf('function synScreenPC('),b=source.indexOf('\nfunction ',a+1);
assert.ok(a>=0&&b>a);
const runtime=source.slice(a,b);
function fixture({invite='',count=1,denied=false,saved=null}={}){
 const els={},calls=[],preferences=new Map(),screens=new EventTarget();let host,transport,peer,shared='',captureSurface='monitor';
 if(saved)preferences.set('synapse-vr-pc-optics-v1',JSON.stringify(saved));
 const ctx=new Proxy({drawImage(...p){calls.push(['draw',...p.slice(1)])},translate(...p){calls.push(['translate',...p])},arc(...p){calls.push(['arc',...p])}},{
  get:(o,k)=>k in o?o[k]:()=>{}
 });
 const el=(name)=>({name,style:{},checked:false,value:'',hidden:false,disabled:false,isConnected:true,classList:{toggle(){}},
  setAttribute(){},addEventListener(){},append(){},replaceChildren(){},getContext:()=>ctx,showModal(){this.open=true},close(){this.open=false;this.onclose?.()},remove(){this.isConnected=false},scrollIntoView(){},play:()=>Promise.resolve(),pause(){},setPointerCapture(){},textContent:''});
 const lookup=id=>els[id]??=el(id);
 const shadow={getElementById:lookup,querySelector:()=>lookup('dialog'),set innerHTML(html){
  for(const m of html.matchAll(/id="([^"]+)"/g))lookup(m[1]);
  for(const m of html.matchAll(/<input[^>]*id="([^"]+)"[^>]*>/g)){
   const input=lookup(m[1]);input.value=m[0].match(/value="([^"]+)"/)?.[1]||'';input.checked=/\schecked[\s>]/.test(m[0])
  }
  for(const m of html.matchAll(/<select id="([^"]+)"><option value="([^"]+)"/g))lookup(m[1]).value=m[2];
 }};
 const document={getElementById:id=>id==='syn-vrs-host'&&host?.isConnected?host:null,createElement:name=>{
  const e=el(name);if(name==='div'&&!host){host=e;e.attachShadow=()=>shadow}return e
 },body:{append(){}},head:{append(){throw Error('QR should be stubbed')}},querySelector:()=>({textContent:"const SUPABASE_URL='https://test.supabase.co';const SUPABASE_KEY='sb_publishable_test'"}),addEventListener(){},hidden:false};
 screens.screens=Array.from({length:count},(_,i)=>({isPrimary:i===0,availLeft:i*1920,availTop:0,availWidth:1920,availHeight:1080}));
 const track=()=>({kind:'video',stopped:false,contentHint:'',getSettings:()=>({displaySurface:captureSurface,width:1920,height:1080}),stop(){this.stopped=true}});
 class FakeSocket{
  constructor(){transport=this;this.readyState=1;queueMicrotask(()=>this.onopen?.())}
  send(raw){const m=JSON.parse(raw);calls.push(['socket',m.event]);if(m.event==='phx_join'){
    this.topic=m.topic;queueMicrotask(()=>this.onmessage?.({data:JSON.stringify({topic:m.topic,event:'phx_reply',ref:'1',payload:{status:'ok'}})}))
   }if(m.event==='broadcast')this.last=m.payload.payload}
  close(){this.readyState=3}
 }
 class FakePeer{
  constructor(){peer=this;this.iceGatheringState='complete'}
  addTransceiver(){calls.push(['transceiver'])}
  createDataChannel(){return{send(){}}}
  async setRemoteDescription(){}
  addTrack(track){calls.push(['senderTrack',track]);return{getParameters:()=>({encodings:[{}]}),setParameters:async p=>{calls.push(['params',JSON.parse(JSON.stringify(p))])}}}
  async createAnswer(){return{type:'answer',sdp:'v=0\r\na=candidate:test'}}
  async createOffer(){return{type:'offer',sdp:'v=0\r\na=candidate:test'}}
  async setLocalDescription(desc){this.localDescription=desc}
  async getStats(){return new Map([['video',{type:'inbound-rtp',kind:'video',framesPerSecond:19}]])}
  close(){this.connectionState='closed'}
 }
 const screen={availLeft:0,availTop:0};
 const context={document,screen,matchMedia:()=>({matches:false}),navigator:{mediaDevices:{async getDisplayMedia(options){
  calls.push(['capture',options]);const t=track();calls.push(['track',t]);return{active:true,getTracks:()=>[t],getVideoTracks:()=>[t]}
 }}},getScreenDetails:async()=>{if(denied)throw Error('denied');return screens},window:null,location:{origin:'https://synapse.test',pathname:'/synapse-cloud-pilot/',hash:invite?'#ecran-pc='+invite:''},history:{replaceState(){}},
  localStorage:{getItem:k=>preferences.get(k),setItem:(k,v)=>preferences.set(k,v)},crypto:webcrypto,isSecureContext:true,RTCPeerConnection:FakePeer,WebSocket:FakeSocket,
  qrcode:()=>({addData(t){shared=t},make(){},getModuleCount:()=>21,isDark:()=>false}),open:()=>null,
  MediaStream:class{constructor(tracks){this.tracks=tracks}},AbortController,TextEncoder,TextDecoder,Uint8Array,Uint32Array,btoa,atob,
  addEventListener(){},requestAnimationFrame:fn=>{context.nextPaint=fn;return 1},cancelAnimationFrame(){},
  setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},queueMicrotask,devicePixelRatio:3};
 context.window=context;vm.createContext(context);vm.runInContext(runtime,context);
 context.synScreenPC(invite);lookup('view').clientWidth=800;lookup('view').clientHeight=360;lookup('screen').videoWidth=1920;lookup('screen').videoHeight=1080;lookup('screen').readyState=3;lookup('screen').currentTime=1;
 return{els,lookup,calls,preferences,screens,context,get shared(){return shared},get transport(){return transport},get peer(){return peer},set surface(s){captureSurface=s},track};
}
const wait=()=>new Promise(r=>setImmediate(r));
async function until(fn){for(let n=0;n<100;n++){if(fn())return;await new Promise(r=>setTimeout(r,5))}throw Error('Simulated event timed out')}
async function signalTo(f,bits,p){
 const key=await webcrypto.subtle.importKey('raw',Uint8Array.from(bits.slice(24).match(/../g),b=>parseInt(b,16)),'AES-GCM',false,['encrypt','decrypt']);
 const iv=webcrypto.getRandomValues(new Uint8Array(12));
 const data=await webcrypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(p)));
 await f.transport.onmessage({data:JSON.stringify({topic:f.transport.topic,event:'broadcast',payload:{event:'link',payload:{iv:Buffer.from(iv).toString('base64'),data:Buffer.from(data).toString('base64')}}})});
}
async function readSignal(f,bits){
 const p=f.transport.last,key=await webcrypto.subtle.importKey('raw',Uint8Array.from(bits.slice(24).match(/../g),b=>parseInt(b,16)),'AES-GCM',false,['encrypt','decrypt']);
 const plain=await webcrypto.subtle.decrypt({name:'AES-GCM',iv:Buffer.from(p.iv,'base64')},key,Buffer.from(p.data,'base64'));return JSON.parse(new TextDecoder().decode(plain))
}
(async()=>{
 const pc=fixture(),e=pc.els;
 assert.equal(e.displayMode.value,'extend');assert.equal(e.pair.disabled,true);
 await e.detect.onclick();assert.match(e.displayStatus.textContent,/Un seul écran/);assert.equal(e.pair.disabled,true);assert.equal(e.manualExtend.disabled,true);
 pc.screens.screens.push({isPrimary:false,availLeft:1920,availTop:0,availWidth:1920,availHeight:1080});
 pc.screens.dispatchEvent(new Event('screenschange'));assert.match(e.displayStatus.textContent,/2 écrans/);assert.equal(e.pair.disabled,false);
 e.quality.value='high';await e.pair.onclick();await until(()=>pc.shared);
 const bits=pc.shared.split('#ecran-pc=')[1],id='a'.repeat(24);
 await signalTo(pc,bits,{type:'offer',id,pin:'123456',sdp:'v=0\r\na=candidate:test'});
 assert.equal(e.select.hidden,false);
 pc.surface='window';await e.select.onclick();assert.match(e.notice.textContent,/Écran entier/);assert.equal(pc.calls.find(x=>x[0]==='track')[1].stopped,true);assert.equal(e.confirm.hidden,true);
 pc.surface='monitor';await e.select.onclick();assert.equal(e.verifyExtend.hidden,false);assert.equal(e.confirm.disabled,true);
 const capture=pc.calls.filter(x=>x[0]==='capture').at(-1)[1];assert.equal(capture.video.width.ideal,2560);assert.equal(capture.video.frameRate.max,20);assert.equal(capture.video.displaySurface,'monitor');assert.equal(capture.audio,false);
 await e.confirm.onclick();assert.equal(pc.peer,undefined);
 e.verifiedScreen.checked=true;e.verifiedScreen.onchange();assert.equal(e.confirm.disabled,false);await e.confirm.onclick();
 const enc=pc.calls.find(x=>x[0]==='params')[1];assert.equal(enc.degradationPreference,'maintain-resolution');assert.equal(enc.encodings[0].maxBitrate,16000000);assert.equal(enc.encodings[0].scaleResolutionDownBy,1);
 const answer=await readSignal(pc,bits);assert.equal(answer.mode,'extend');
 pc.peer.connectionState='connected';pc.peer.onconnectionstatechange();assert.match(e.step.textContent,/Écran transmis/);
 pc.screens.screens.pop();pc.screens.dispatchEvent(new Event('screenschange'));assert.match(e.notice.textContent,/deuxième écran a disparu/);assert.equal(pc.calls.filter(x=>x[0]==='track').at(-1)[1].stopped,true);
 const fallback=fixture({denied:true});await fallback.els.detect.onclick();assert.match(fallback.els.displayStatus.textContent,/indisponible/);assert.equal(fallback.els.pair.disabled,true);
 fallback.els.manualExtend.checked=true;fallback.els.manualExtend.onchange();assert.equal(fallback.els.pair.disabled,false);
 fallback.els.manualExtend.checked=false;fallback.els.displayMode.value='mirror';fallback.els.displayMode.onchange();assert.equal(fallback.els.pair.disabled,false);
 fallback.els.quality.value='responsive';
 await fallback.els.pair.onclick();await until(()=>fallback.shared);await signalTo(fallback,fallback.shared.split('#ecran-pc=')[1],{type:'offer',id,pin:'123456',sdp:'v=0\r\na=candidate:test'});
 fallback.surface='window';await fallback.els.select.onclick();assert.equal(fallback.els.verifyExtend.hidden,true);assert.equal(fallback.els.confirm.disabled,false);assert.equal(fallback.calls.find(x=>x[0]==='capture')[1].video.displaySurface,undefined);
 await fallback.els.confirm.onclick();
 const mirror=await readSignal(fallback,fallback.shared.split('#ecran-pc=')[1]);
 assert.equal(mirror.mode,'mirror');assert.equal(mirror.responsive,true);
 const low=fallback.calls.find(x=>x[0]==='capture')[1].video;
 assert.deepEqual([low.width.max,low.height.max,low.frameRate.max],[1280,720,60]);
 assert.equal(fallback.calls.find(x=>x[0]==='params')[1].degradationPreference,'maintain-framerate');
 assert.equal(fallback.calls.find(x=>x[0]==='senderTrack')[1].contentHint,'motion');
 const saved=[-31,105,7,true],mobile=fixture({invite:bits,saved});
 assert.deepEqual(JSON.parse(mobile.preferences.get('synapse-vr-pc-optics-v1')),saved);
 await mobile.els.join.onclick();await until(()=>mobile.transport?.last);const offer=await readSignal(mobile,bits);await signalTo(mobile,bits,{...answer,id:offer.id});
 mobile.peer.ontrack({track:mobile.track()});mobile.peer.connectionState='connected';mobile.peer.onconnectionstatechange();
 await wait();assert.match(mobile.els.receiveQuality.textContent,/1920 × 1080/);assert.match(mobile.els.receiveQuality.textContent,/Bureau étendu/);assert.equal(mobile.els.enter.hidden,false);
 mobile.els.enter.onclick();const draws=()=>mobile.calls.filter(x=>x[0]==='draw');assert.equal(draws().length,2);assert.deepEqual(draws()[0],draws()[1]);assert.equal(draws()[0][3],1920);
 assert.deepEqual(mobile.calls.filter(x=>x[0]==='translate').map(x=>x.slice(1)),[[231,187],[569,187]]);
 assert.equal(mobile.els.view.width,2400); // native DPR, previous optical alignment untouched
 mobile.context.nextPaint();assert.equal(draws().length,2);
 mobile.els.reading.onclick();mobile.context.nextPaint();assert.equal(draws().length,4);assert.equal(draws()[2][3],960);assert.deepEqual(draws()[2],draws()[3]);
 mobile.els.contrast.onclick();assert.equal(mobile.els.view.style.filter,'contrast(1.12)');
 assert.deepEqual(JSON.parse(mobile.preferences.get('synapse-vr-pc-optics-v1')),saved);
 mobile.els.flat.onclick();
 // A new frame triggers exactly one pair of draws. A slider change is
 // coalesced even on a still image. No callback survives closing the viewer.
 const next=fixture({invite:bits,saved}),v=next.els.screen;
 let token=0,frames=new Map(),controls=new Map();
 v.requestVideoFrameCallback=fn=>{frames.set(++token,fn);return token};
 v.cancelVideoFrameCallback=id=>frames.delete(id);
 next.context.requestAnimationFrame=fn=>{controls.set(++token,fn);return token};
 next.context.cancelAnimationFrame=id=>controls.delete(id);
 const flush=q=>{assert.equal(q.size,1);const [id,fn]=q.entries().next().value;q.delete(id);fn()};
 await next.els.join.onclick();await until(()=>next.transport?.last);
 const offer2=await readSignal(next,bits);
 await signalTo(next,bits,{...mirror,id:offer2.id});
 const receiver={jitterBufferTarget:null};
 next.peer.ontrack({track:next.track(),receiver});
 assert.equal(receiver.jitterBufferTarget,20);
 next.els.enter.onclick();
 const pairs=()=>next.calls.filter(c=>c[0]==='draw');
 assert.equal(pairs().length,2);assert.equal(controls.size,0);assert.equal(frames.size,1);
 assert.ok(next.els.view.width*next.els.view.height<2105000);
 flush(frames);
 assert.equal(pairs().length,4);assert.deepEqual(pairs()[2],pairs()[3]);
 next.els.reading.onclick();next.els.reading.onclick();
 flush(controls);assert.equal(pairs().length,6);assert.equal(pairs()[4][3],640);
 assert.equal(controls.size,0);
 next.els.right.onclick();next.els.flat.onclick();
 assert.equal(frames.size+controls.size,0);
 next.els.demo.onclick();assert.equal(frames.size+controls.size,0);
 next.els.grow.onclick();flush(controls);assert.equal(controls.size,0);
 next.els.flat.onclick();
 console.log('PASS: responsive capture, frame callbacks, static zoom, calibration, fallback and cleanup');
 console.log('Windows VR: simulated extended and mirror flows, screen removal, encrypted handshake, quality profiles and optical calibration passed');
})().catch(e=>{console.error(e);process.exitCode=1});
