// Local loopback only. Two Chromium pages, an animated test pattern instead
// of a real desktop and an in-process channel in place of the public relay.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'public');
function fixtures(useNetwork){
  if(location.host!=='localhost'||window!==window.top)return;
  window.WebSocket=class{
    constructor(){
      this.readyState=1;
      this.channel=new BroadcastChannel('local-screen-tests');
      this.channel.onmessage=event=>this.onmessage?.({data:event.data});
      setTimeout(()=>this.onopen?.(),0);
    }
    send(data){
      const m=JSON.parse(data);
      if(m.event==='phx_join')queueMicrotask(()=>this.onmessage?.({data:JSON.stringify({
        topic:m.topic,event:'phx_reply',ref:'1',payload:{status:'ok'}
      })}));
      if(m.event==='broadcast')this.channel.postMessage(data);
    }
    close(){this.readyState=3;this.channel.close()}
  };
  window.qrcode=()=>({addData(s){window.invitation=s},make(){},getModuleCount:()=>1,isDark:()=>false});
  function pattern(){
    const source=document.createElement('canvas');source.width=640;source.height=360;
    const c=source.getContext('2d');
    let n=0;
    function frame(){
      c.fillStyle='#16885e';c.fillRect(0,0,640,360);
      c.fillStyle='white';c.fillRect(n++%500,20,60,30);
    }
    frame();
    const timer=setInterval(frame,33),stream=source.captureStream(30);
    window.testTrack=stream.getVideoTracks()[0];window.stopPattern=()=>clearInterval(timer);
    return stream;
  }
  navigator.mediaDevices.getDisplayMedia=async options=>{
    window.testCapture=options.video;
    return pattern();
  };
  // The isolated runner has no WebRTC network interface. Use a real video
  // track in the receiving tab and simulate only the peer transport.
  if(!useNetwork)window.RTCPeerConnection=class{
    constructor(){
      this.iceGatheringState='complete';
      this.bus=new BroadcastChannel('test-control');
      this.bus.onmessage=e=>this.ctrl?.onmessage?.({data:e.data});
    }
    createDataChannel(){this.ctrl={send:data=>this.bus.postMessage(data)};return this.ctrl}
    addTransceiver(){}
    addTrack(){return {}}
    createOffer(){return {type:'offer',sdp:'v=0\r\na=candidate:test'}}
    createAnswer(){return {...this.createOffer(),type:'answer'}}
    setLocalDescription(description){this.localDescription=description}
    setRemoteDescription(description){
      if(description.type==='offer'){this.ondatachannel?.({channel:this.createDataChannel()});return}
      this.ontrack({track:pattern().getVideoTracks()[0]});
      this.connectionState='connected';this.onconnectionstatechange();
    }
    getStats(){return new Map()}
    close(){
      this.connectionState='closed';
      this.bus.close();window.stopPattern?.();window.testTrack?.stop();
    }
  };
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  window.draws=0;
  CanvasRenderingContext2D.prototype.drawImage=function(...args){
    if(this.canvas.id==='view'&&args[0]?.id==='screen')window.draws++;
    return draw.apply(this,args);
  };
}
async function test(browser,dir){
  const ctx=await browser.newContext({viewport:{width:940,height:485}});
  ctx.setDefaultTimeout(12000);
  const errors=[];
  ctx.on('weberror',ev=>errors.push(ev.error().message));
  await ctx.route('**/*',route=>{
    const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
    if(url.host!=='localhost'||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return route.abort();
    return route.fulfill({path:file});
  });
  const useNetwork=process.env.REAL_RTC==='1';
  await ctx.addInitScript(fixtures,useNetwork);
  const pc=await ctx.newPage(),phone=await ctx.newPage(),main='http://localhost/'+dir+'index.html';
  const view=p=>p.locator('#syn-vrs-host');
  try{
    await pc.goto(main+'#ecran-pc');
    await view(pc).locator('#displayMode').selectOption('mirror');
    await view(pc).locator('#quality').selectOption('responsive');
    await view(pc).locator('#pair').click();
    await pc.waitForFunction(()=>!!window.invitation);
    const invitation=await pc.evaluate(()=>window.invitation);
    assert.ok(invitation.startsWith(main+'#ecran-pc='));
    await phone.goto(invitation);
    await view(phone).locator('#join').click();
    await view(pc).locator('#select').click();
    assert.equal(await pc.evaluate(()=>testCapture.frameRate.max),60);
    await view(pc).locator('#confirm').click();
    await view(phone).locator('#enter').click();
    await phone.waitForFunction(()=>draws>=12);
    assert.match(await view(phone).locator('#receiveQuality').textContent(),/Réactif/);
    const colors=await view(phone).locator('#view').evaluate(canvas=>{
      const c=canvas.getContext('2d');
      return [.25,.75].map(x=>Array.from(c.getImageData(canvas.width*x,canvas.height/2,1,1).data));
    });
    for(const [,g,b] of colors)assert.ok(g>100&&g>b);
    const count=await phone.evaluate(()=>draws);
    assert.equal(count%2,0);
    await view(phone).locator('#view').click();
    if(!await view(phone).locator('#reading').isVisible())await view(phone).locator('#view').click();
    await view(phone).locator('#reading').click();
    await phone.waitForFunction(n=>draws>=n+4,count);
    await view(phone).locator('#flat').click();
    const stopped=await phone.evaluate(()=>draws);
    await phone.waitForTimeout(250);
    assert.equal(await phone.evaluate(()=>draws),stopped);
    await view(phone).locator('#disconnect').click();
    await pc.waitForFunction(()=>window.testTrack.readyState==='ended');
    await pc.evaluate(()=>stopPattern());
    assert.deepEqual(errors,[]);
    console.log('PASS',dir||'stable',useNetwork?'WebRTC loopback':'Simulated transport','stereo frames, zoom, flat view, stream stop');
  }finally{await ctx.close()}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  try{for(const dir of ['','synapse-cloud-pilot/'])await test(browser,dir)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
