// Shared by ordinary tabs and the standalone tools opened over the map.
// Use the existing native player. No music or playback state is persisted here.
let synAudioOrigin=null,synBlock=null;
function synBlockPlayback(){
 if(!synBlock)return;
 const playing=nativeMusic&&!nativeMusic.paused&&!nativeMusic.ended;
 const label=playing?'♫ Pause':'♫ Activer';
 if(synBlock.audio.textContent!==label)synBlock.audio.textContent=label;
 synBlock.audio.title=playing?'Mettre la musique en pause':'Activer la musique de la bulle';
}
function synBlockSource(){
 if(window!==window.top)return synStudioAudio();
 if(document.documentElement.hasAttribute('data-syn-lock')){
  synAudioOrigin=null;return null;
 }
 if(document.hidden&&!backgroundAudioEnabled)return null;
 const node=synStudioAudio();
 if(node||page?.classList.contains('active')||synStudio?.box.open){
  // A silent part of the map clears the previous bubble as well.
  synAudioOrigin=node?{id:node.id,scope:workAccount()}:null;
  return node||null;
 }
 if(!synAudioOrigin)return null;
 if(synAudioOrigin.scope!==workAccount()||document.getElementById('page-backup')?.classList.contains('active')){
  synAudioOrigin=null;return null;
 }
 return nodes.get(synAudioOrigin.id)||null;
}
function synTogglePlayback(){
 if(nativeMusic&&!nativeMusic.paused)pauseNativeFromSystem();else activateNativeMusic();
 synBlockPlayback();
}
// Keep the owning document alive for trusted, standalone tools. With no
// soundtrack, preserve ordinary navigation and existing standalone URLs.
function synAudioBlock(kind,from=''){
 const tools={
  workshops:['Apprentissage biblique','./jehovah-ateliers.html'],
  guide:['Guide ECE','./field-guide.html'],
  academy:['Engineer Academy','./synapse-engineer-academy.html']
 };
 if(window!==window.top||!Object.hasOwn(tools,kind)||!musicLive||musicLive.blocked||
    musicLive.error||nativeTesting||musicScope!==workAccount()||window.synStudyAccess?.ready()===false)return false;
 if(synBlock)return true;
 const [title,src]=tools[kind];
 const box=synMinimalEl('dialog',null,document.body);
 box.id='syn-audio-block';box.setAttribute('aria-label',title);
 box.style.cssText='margin:auto;padding:0;border:0;width:100%;max-width:100%;height:100dvh;max-height:100%;overflow:hidden;background:#102335;color:white';
 const bar=synMinimalEl('div',null,box);
 bar.style.cssText='display:flex;gap:8px;align-items:center;padding:6px 10px;justify-content:space-between';
 const back=synMinimalButton(bar,'‹ Retour',()=>close());
 const caption=synMinimalEl('strong',title,bar);
 caption.style.cssText='font:600 14px system-ui;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
 const audio=synMinimalButton(bar,'♫ Pause',synTogglePlayback);
 for(const b of [back,audio])b.style.cssText='flex-shrink:0;min-height:42px;padding:6px 10px;margin:0;border-radius:10px;border:1px solid #487368;background:#153b36;color:#baf6e4;font:600 14px system-ui;cursor:pointer';
 const frame=synMinimalEl('iframe',null,box);
 frame.title=title;frame.allowFullscreen=true;
 frame.style.cssText='width:100%;flex:1;min-height:0;border:0;background:white';
 const token='syn-block-'+Date.now();
 const pop=()=>{if(history.state?.synAudioBlock!==token)close(false)};
 function close(unwind=true){
  if(synBlock?.box!==box)return;
  synBlock=null;window.removeEventListener('popstate',pop);
  if(box.open)box.close();
  box.remove();
  if(unwind&&history.state?.synAudioBlock===token)history.back();
  if(from==='vr'&&synStudio?.box.open&&synStudio.scope===ProjectCore.scope()&&window.synStudyAccess?.ready()!==false){
   synStudio.frame.pendingMap=true;synStudio.frame.resumeProject?.();
  }
 }
 synBlock={box,audio,close,scope:workAccount()};
 box.addEventListener('close',()=>close());
 frame.addEventListener('load',()=>{
  // Return links must close the tool instead of starting another Synapse
  // instance (and a second player) inside the frame.
  frame.contentDocument?.addEventListener('click',event=>{
   const a=event.target.closest('a[href]');
   if(!a||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   const u=new URL(a.href),home=new URL('./index.html',location.href);
   if(u.origin!==home.origin)return;
   if(u.pathname===new URL('./mes-projets.html',home).pathname&&kind==='academy'&&synVoiceAccountOK()){
    event.preventDefault();close();synOpenStudio(musicActive());return;
   }
   if(u.pathname!==home.pathname)return;
   event.preventDefault();close();
   if(kind==='academy'&&u.hash==='#kaizen')synMinimalKaizen();
   if(kind==='academy'&&u.hash==='#synapse')tab.click();
  });
 });
 frame.src=src+(kind==='workshops'&&from?'?from='+encodeURIComponent(from):'');
 box.showModal();box.style.display='flex';box.style.flexDirection='column';
 synBlockPlayback();
 try{
  history.pushState({...history.state,synAudioBlock:token},'');
  window.addEventListener('popstate',pop);
 }catch{} // The in-app controls also work in restricted browser histories.
 return true;
}
function synInstallBlockAudio(){
 if(window!==window.top)return;
 const guard=()=>{
  if(synBlock&&(synBlock.scope!==workAccount()||document.documentElement.hasAttribute('data-syn-lock')))synBlock.close();
  syncBubbleMusic();
 };
 window.addEventListener('secondbrain:auth-change',guard);
 new MutationObserver(guard).observe(document.documentElement,{attributes:true,attributeFilter:['data-syn-lock']});
 const account=document.getElementById('page-backup');
 if(account)new MutationObserver(guard).observe(account,{attributes:true,attributeFilter:['class']});
 document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const link=e.target.closest?.('#page-synapse .syn-panel a[href],#page-kaizen a[href]');
  if(!link||!musicLive)return;
  if(link.href===new URL('./field-guide.html',location.href).href&&synAudioBlock('guide'))e.preventDefault();
  if(link.href===new URL('./synapse-engineer-academy.html',location.href).href&&synAudioBlock('academy'))e.preventDefault();
  if(link.closest('#page-kaizen')&&['./mes-projets.html','./mes-projets.html?v=28'].some(src=>link.href===new URL(src,location.href).href)&&synVoiceAccountOK()){
   e.preventDefault();synOpenStudio(musicActive());
  }
 });
}
function synConnectBlockAudio(frame,box,scope){
  frame.openStudyBlock=kind=>{
   if(!box.open||scope!==ProjectCore.scope()||!musicLive||nativeTesting||window.synStudyAccess?.ready()===false)return false;
   if(kind==='jehovah-ateliers'&&synAudioBlock('workshops','vr')){
    frame.suspend?.();return true;
   }
   // A stale VR copy still needs the normal full navigation before edits.
   if(kind==='jehovah-hub'&&synVoiceAccountOK()&&window.SynapseFaith){
    synFaithOpen(true);return true;
   }
   return false;
  };
}
