const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const script=fs.readFileSync(path.join(__dirname,'audio-engine.js'),'utf8');
const fixture='<!doctype html><meta charset="utf-8"><div id="page-synapse" class="active"><div class="syn-min-tools"><button class="syn-min-menu-button" onclick="document.querySelector(\'.syn-min-menu\').hidden=!document.querySelector(\'.syn-min-menu\').hidden">Menu</button></div><div class="syn-min-menu" hidden><div class="syn-min-quick"></div></div><svg width="300" height="200"><g data-marble><circle cx="100" cy="80" r="12"/></g></svg><audio loop></audio></div><script src="/audio-engine.js"></script>';
function wav(){
 const rate=48000,n=rate*2,b=Buffer.alloc(44+n*2);
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(12000*Math.sin(2*Math.PI*440*i/rate)),44+i*2);return b;
}
(async()=>{
 const server=http.createServer((req,res)=>{if(req.url==='/audio-engine.js'){res.setHeader('Content-Type','text/javascript');res.end(script)}else if(req.url==='/tone.wav'){res.setHeader('Content-Type','audio/wav');res.end(wav())}else{res.setHeader('Content-Type','text/html');res.end(fixture)}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{}),args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
  const origin='http://127.0.0.1:'+server.address().port;
  const context=await browser.newContext({permissions:['microphone']});const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const native=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);window.fftTracks=[];navigator.mediaDevices.getUserMedia=async(...args)=>{const s=await native(...args);window.fftTracks.push(...s.getTracks());return s}});
  await page.goto(origin);await page.locator('.syn-min-tools [data-syn-fft-open]').click();
  await page.getByRole('button',{name:'Démarrer',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('[data-syn-fft-status]').textContent.includes('En attente'));
  await page.evaluate(async()=>{const a=document.querySelector('audio');a.src='/tone.wav';await a.play()});
  await page.waitForFunction(()=>{const t=document.querySelector('[data-syn-fft-metrics]').textContent,m=t.match(/pic : (\d+) Hz/);return m&&Math.abs(Number(m[1])-440)<30});
  assert(await page.locator('[data-syn-fft-halo]').count());
  await page.getByRole('button',{name:'Arrêter',exact:true}).click();
  assert.equal(await page.locator('[data-syn-fft-halo]').count(),0);
  assert.equal(await page.evaluate(()=>document.querySelector('audio').paused),false,'FFT stop must not pause music');
  await page.getByLabel('Source audio FFT').selectOption('mic');
  await page.getByRole('button',{name:'Démarrer',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('[data-syn-fft-status]').textContent.includes('microphone active'));
  await page.waitForFunction(()=>window.fftTracks.some(t=>t.readyState==='live'));
  await page.evaluate(()=>document.querySelector('#page-synapse').classList.remove('active'));
  await page.waitForFunction(()=>window.fftTracks.every(t=>t.readyState==='ended'));
  assert.equal(await page.locator('[data-syn-fft-halo]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS: real browser FFT 440 Hz, halo, playback unchanged, microphone consent and automatic track release');
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
