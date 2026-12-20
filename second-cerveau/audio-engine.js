/* Synapse Audio FFT — local, opt-in, read-only visualization. */
(()=>{
'use strict';
const NS='http://www.w3.org/2000/svg', SIZE=2048;
let installed=false;
const bands=(data,rate)=>[[20,250],[250,2000],[2000,8000]].map(([lo,hi])=>{
 const a=Math.max(1,Math.ceil(lo*SIZE/rate)),b=Math.min(data.length,Math.ceil(hi*SIZE/rate));
 let peak=0;for(let i=a;i<b;i++)peak=Math.max(peak,data[i]);return peak/255;
});
function install(){
 if(installed)return;
 const page=document.querySelector('#page-synapse'),menu=page?.querySelector('.syn-min-menu'),tools=page?.querySelector('.syn-min-tools');
 if(!page||!menu||!tools)return;
 installed=true;
 const el=(tag,parent,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;parent.append(e);return e};
 const button=(parent,label,fn)=>{const b=el('button',parent,label);b.type='button';b.addEventListener('click',fn);return b};
 const style=el('style',document.head);
 style.textContent='#page-synapse .syn-fft{margin:8px 0;padding:10px;border:1px solid #466785;border-radius:12px;background:#12283b;color:#e6f1ff}#page-synapse .syn-fft[hidden]{display:none!important}#page-synapse .syn-fft-controls{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#page-synapse .syn-fft select,#page-synapse .syn-fft button{min-height:40px;font-size:13px}#page-synapse .syn-fft canvas{display:block;width:100%;height:100px;margin:8px 0;background:#0a1527;border-radius:6px}#page-synapse .syn-fft p{margin:6px 0;font-size:12px}#page-synapse .syn-fft-label{color:#a9c8e7}#page-synapse [data-syn-fft-open]{color:#d4f5ff;border-color:#4eaac1}';
 const section=el('section',menu);section.className='syn-fft';section.hidden=true;section.dataset.synFft='1';
 const show=()=>{if(menu.hidden){const trigger=tools.querySelector('.syn-min-menu-button');if(trigger)trigger.click();else menu.hidden=false}section.hidden=false;section.scrollIntoView({block:'nearest'});mode.focus({preventScroll:true})};
 const open=button(tools,'Audio FFT',show);open.dataset.synFftOpen='1';
 const quick=menu.querySelector('.syn-min-quick')||menu;
 button(quick,'Audio FFT',show).dataset.synFftOpen='1';
 el('strong',section,'Synapse Audio Engine · FFT');
 el('p',section,'Analyse locale en temps réel. Aucun enregistrement ni transfert audio.');
 const controls=el('div',section);controls.className='syn-fft-controls';
 const label=el('label',controls,'Source ');
 const mode=el('select',label);mode.setAttribute('aria-label','Source audio FFT');
 for(const [value,name] of [['music','Musique active'],['mic','Microphone']]){
  const o=el('option',mode,name);o.value=value;
 }
 const start=button(controls,'Démarrer',()=>launch());
 const stopBtn=button(controls,'Arrêter',()=>stop());stopBtn.disabled=true;
 button(controls,'Fermer',()=>{stop();section.hidden=true});
 const canvas=el('canvas',section);canvas.width=512;canvas.height=120;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Spectre des fréquences audio');
 const legend=el('p',section,'Graves · Médiums · Aigus');legend.className='syn-fft-label';
 const status=el('p',section,'Analyse arrêtée.');status.setAttribute('role','status');status.dataset.synFftStatus='1';
 const metrics=el('p',section,'FFT : 2 048 échantillons');metrics.dataset.synFftMetrics='1';
 let ctx=null,analyser=null,source=null,stream=null,raf=0,generation=0,running=false,music=null,musicUrl='',data=null,lastText='',lastMetric=0;
 function report(s){if(s!==lastText){status.textContent=s;lastText=s}}
 function clearHalo(){page.querySelectorAll('[data-syn-fft-halo]').forEach(n=>n.remove())}
 function paint(vals){
  const g=canvas.getContext('2d');if(!g)return;
  g.fillStyle='#0a1527';g.fillRect(0,0,512,120);
  for(let j=0;j<48;j++){
   const bins=data?.length||0,lo=Math.max(1,Math.floor(j*j*bins/2304)),hi=Math.max(lo+1,Math.floor((j+1)**2*bins/2304));
   let v=0;if(data)for(let i=lo;i<Math.min(hi,data.length);i++)v=Math.max(v,data[i]);
   const h=Math.max(2,v/255*112);
   const hz=lo*(ctx?.sampleRate||48000)/SIZE;g.fillStyle=hz<250?'#38bdf8':hz<2000?'#818cf8':'#c084fc';g.fillRect(j*10.65+1,118-h,8,h)
  }
  const marble=page.querySelector('[data-marble]');
  if(!marble||matchMedia('(prefers-reduced-motion: reduce)').matches){clearHalo();return}
  let halo=marble.querySelector('[data-syn-fft-halo]');
  if(!halo){
   halo=document.createElementNS(NS,'g');halo.dataset.synFftHalo='1';halo.setAttribute('pointer-events','none');halo.setAttribute('aria-hidden','true');
   const pos=marble.querySelector('circle');if(!pos)return;
   halo.setAttribute('transform','translate('+pos.getAttribute('cx')+' '+pos.getAttribute('cy')+')');
   for(let i=0;i<3;i++){const c=document.createElementNS(NS,'circle');c.setAttribute('fill','none');c.setAttribute('stroke',['#38bdf8','#818cf8','#c084fc'][i]);c.setAttribute('stroke-width','1.6');halo.append(c)}
   marble.prepend(halo)
  }
  Array.from(halo.children).forEach((c,i)=>{c.setAttribute('r',String(24+7*i+5*vals[i]));c.setAttribute('opacity',String(.18+.75*vals[i]))})
 }
 function releaseInput(){
  try{source?.disconnect()}catch{}
  stream?.getTracks().forEach(t=>t.stop());source=null;stream=null;music=null;musicUrl='';
 }
 function stop(message='Analyse arrêtée.'){
  generation++;running=false;cancelAnimationFrame(raf);releaseInput();
  const old=ctx;ctx=null;analyser=null;data=null;if(old&&old.state!=='closed')old.close().catch(()=>{});
  start.disabled=false;mode.disabled=false;stopBtn.disabled=true;clearHalo();
  const g=canvas.getContext('2d');if(g)g.clearRect(0,0,canvas.width,canvas.height);
  metrics.textContent='FFT : 2 048 échantillons';report(message);
 }
 function findMusic(){
  // The VR viewport can be nested in the same-origin workspace; search only Synapse players.
  let w=window;for(let i=0;i<4;i++){
   try{const p=w.document.querySelector('#page-synapse');const a=p&&Array.from(p.querySelectorAll('audio')).find(x=>!x.paused&&!x.ended&&x.readyState>=2);
    if(a)return a;if(w===w.parent)break;w=w.parent;
   }catch{break}
  }return null;
 }
 function attach(s){
  stream=s;source=ctx.createMediaStreamSource(s);source.connect(analyser);
 }
 function tick(token){
  if(!running||token!==generation)return;
  if(document.hidden||!page.isConnected||!page.classList.contains('active')){stop('Analyse arrêtée : Synapse n’est plus visible.');return}
  try{
   if(mode.value==='music'){
    const a=findMusic(),url=a?.currentSrc||a?.src||'';
    if(a!==music||url!==musicUrl||stream?.getAudioTracks().every(t=>t.readyState==='ended')){
     releaseInput();
     if(a){
      const capture=a.captureStream||a.mozCaptureStream;
      if(!capture){stop('Analyse de musique indisponible sur ce navigateur. Essaie le microphone.');return}
      music=a;musicUrl=url;const s=capture.call(a);stream=s;
      if(s.getAudioTracks().length)attach(s);
     }
    }
    if(stream&&!source&&stream.getAudioTracks().length)attach(stream);
    report(source?'Analyse de la musique active.':'En attente : démarre une musique dans Synapse.');
   }else if(stream?.getAudioTracks().every(t=>t.readyState==='ended')){stop('Microphone déconnecté.');return}
   analyser.getByteFrequencyData(data);if(!source)data.fill(0);
   const vals=bands(data,ctx.sampleRate);paint(vals);
   if(performance.now()-lastMetric>500){
    lastMetric=performance.now();let peak=0,k=0;for(let i=1;i<data.length;i++)if(data[i]>peak){peak=data[i];k=i}
    metrics.textContent='FFT : '+SIZE+' · '+(ctx.sampleRate/SIZE).toFixed(1)+' Hz/bin · pic : '+(peak>12?Math.round(k*ctx.sampleRate/SIZE)+' Hz':'—');
   }
   raf=requestAnimationFrame(()=>tick(token))
  }catch{stop('Analyse indisponible. La lecture audio reste inchangée.')}
 }
 async function launch(){
  if(running||start.disabled)return;
  const token=++generation;start.disabled=true;mode.disabled=true;stopBtn.disabled=false;
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('Audio API');
   ctx=new Audio();analyser=ctx.createAnalyser();analyser.fftSize=SIZE;analyser.smoothingTimeConstant=.72;data=new Uint8Array(analyser.frequencyBinCount);
   await ctx.resume();if(token!==generation)return;
   if(mode.value==='mic'){
    report('Autorisation du microphone demandée…');
    const s=await navigator.mediaDevices.getUserMedia({audio:true});
    if(token!==generation||document.hidden||!page.classList.contains('active')){s.getTracks().forEach(t=>t.stop());if(token===generation)stop();return}
    attach(s);report('Analyse du microphone active.');
   }
   running=true;tick(token)
  }catch(e){if(token===generation)stop(e?.name==='NotAllowedError'?'Microphone non autorisé.':'Impossible de démarrer l’analyse sur ce navigateur.')}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(running||start.disabled))stop()});
 window.addEventListener('pagehide',()=>stop());
}
function ready(){
 install();if(!installed){const observer=new MutationObserver(()=>{install();if(installed)observer.disconnect()});observer.observe(document.body,{childList:true,subtree:true})}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
