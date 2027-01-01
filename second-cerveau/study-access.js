// The site contains a blank public form. For browser profiles already linked to
// Synapse, require a server-verified account before displaying saved answers.
// This is session privacy, not encryption of the local browser profile.
(()=>{
 'use strict';
 const root=document.documentElement, meta='second-brain-sync-meta-v52';
 const workshop=document.currentScript.hasAttribute('data-workshop');
 // The study inbox is independent of full-profile backup. On a first sign-in
 // an unlinked workshop must also pass the remote check before loading.
 const owner=()=>{
  try{
   const linked=JSON.parse(localStorage.getItem(meta)||'{}')?.userId;
   if(linked||!workshop)return linked||'';
   const base=document.querySelector('meta[name="jh-auth"]').content;
   const session=JSON.parse(localStorage.getItem('sb-'+new URL(base).hostname.split('.')[0]+'-auth-token')||'null');
   return session?.access_token&&session.user?.id||'';
  }catch{return 'unavailable'}
 };
 let id=owner(),revision=0,verified='',gate,panel,holder;
 const text=t=>{if(gate)gate.querySelector('p').textContent=t};
 function lock(){
  root.setAttribute('data-syn-lock','');
  verified='';
  if(!document.body)return;
  for(const child of document.body.children){
   if(child===gate||child.tagName==='SCRIPT'||child.tagName==='STYLE')continue;
   if(!child.inert){child.inert=true;child.setAttribute('data-jh-inert','')}
  }
  if(!gate){
   gate=document.createElement('section');gate.id='jhWait';
   gate.innerHTML='<strong>SYNAPSE</strong><h1>Espace privé</h1><p role="status">Vérification du compte lié à ce navigateur…</p><div></div><button type="button">Réessayer</button>';
   gate.querySelector('button').onclick=()=>location.reload();document.body.prepend(gate)
  }
  const login=document.getElementById('secondBrainCloudV52');
  if(login&&!gate.contains(login)){
   holder=document.createComment('Synapse Cloud');login.before(holder);panel=login;gate.querySelector('div').append(login)
  }
 }
 function open(uid){
  if(uid!==id||owner()!==uid)return;
  if(verified===uid&&!root.hasAttribute('data-syn-lock'))return;
  if(panel&&holder?.isConnected)holder.replaceWith(panel);
  panel=holder=null;gate?.remove();gate=null;
  document.querySelectorAll('[data-jh-inert]').forEach(n=>{n.inert=false;n.removeAttribute('data-jh-inert')});
  verified=uid;root.removeAttribute('data-syn-lock');
  if(workshop&&!document.getElementById('atelierV44'))window.dispatchEvent(new Event('jh-workshop-ready'));
  window.dispatchEvent(new Event('resize'));
  if(!workshop&&['#welson-agri','#agripilot'].includes(location.hash)&&!document.getElementById('welson-agri'))window.dispatchEvent(new Event('hashchange'));
  if(!workshop&&/^#(jehovah(-vr)?|mise-en-pratique)$/.test(location.hash)&&!document.querySelector('#jhCenter[open]'))window.dispatchEvent(new Event('hashchange'));
 }
 const matches=()=>!root.hasAttribute('data-syn-lock')&&(!id&&!owner()||!!verified&&verified===owner());
 // The workshop can only download a signed-in user's incoming study packs.
 // No local answer, note or drawing is included in the request.
 const account=()=>workshop&&verified&&matches()&&verified===id?verified:'';
 async function studies(offset=0){
  const uid=account();
  if(!uid)throw Error('Session requise');
  const url=document.querySelector('meta[name="jh-auth"]').content;
  const stored=JSON.parse(localStorage.getItem('sb-'+new URL(url).hostname.split('.')[0]+'-auth-token')||'null');
  if(!stored?.access_token)throw Error('Session expirée');
  const target=new URL('/rest/v1/synapse_connect_studies',url);
  target.search=new URLSearchParams({select:'user_id,delivery_id,created_at,pack',user_id:'eq.'+uid,order:'created_at.desc,delivery_id.desc',limit:'40',offset:String(offset)});
  const r=await fetch(target,{method:'GET',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
   signal:AbortSignal.timeout(12000),headers:{apikey:document.querySelector('meta[name="jh-public"]').content,
   Authorization:'Bearer '+stored.access_token}});
  if(!r.ok||account()!==uid)throw Error('Lecture indisponible');
  const records=await r.json();
  if(account()!==uid)throw Error('Session modifiée');
  return records;
 }
 window.synStudyAccess=Object.freeze(workshop?{ready:matches,account,studies}:{ready:matches});
 function loggedOut(reason){
  lock();text(reason);
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
  if(workshop&&gate&&!gate.querySelector('a')){
   const a=document.createElement('a');a.href='./index.html#jehovah';a.textContent='Se connecter dans Synapse';gate.querySelector('div').append(a)
  }
 }
 async function check(){
  const job=++revision,linked=owner();
  if(!linked&&!id)return;
  if(id&&linked!==id){loggedOut('Le profil a changé. Recharge cette page.');return}
  id=linked;
  if(!verified)lock();
  let uid='';
  try{
   if(workshop){
    // Verify the session before permitting the study reader to load.
    const url=document.querySelector('meta[name="jh-auth"]').content;
    const raw=localStorage.getItem('sb-'+new URL(url).hostname.split('.')[0]+'-auth-token');
    const token=JSON.parse(raw||'null')?.access_token;
    if(token){
     const r=await fetch(url+'/auth/v1/user',{credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000),
      headers:{apikey:document.querySelector('meta[name="jh-public"]').content,Authorization:'Bearer '+token}});
     if(r.ok){const u=await r.json();if(!u.is_anonymous)uid=u.id}
    }
   }else {
    const cloud=window.SecondBrainCloudV52;
    if(cloud?.getAccountId?.()===id&&!cloud?.hasOtherAccountData?.())uid=await cloud.verifyStudyAccount();
   }
  }catch{}
  if(job!==revision)return;
  if(uid&&uid===id&&owner()===id)open(uid);
  else loggedOut('Connecte le compte associé à cet appareil pour retrouver tes réponses. Une connexion Internet est nécessaire.')
 }
 if(id)lock();
 document.addEventListener('DOMContentLoaded',()=>{if(id){lock();setTimeout(check,0)}},{once:true});
 window.addEventListener('secondbrain:auth-change',()=>{
  if(!(owner()||id))return;
  if(!window.SecondBrainCloudV52?.getAccountId?.()||window.SecondBrainCloudV52?.getAccountId?.()!==(owner()||id)){
   ++revision;loggedOut('Connecte-toi avec le compte associé à cet appareil.');
  }
  setTimeout(check,0)
 });
 window.addEventListener('storage',e=>{
  if(!id&&!owner())return;
  if(e.key===null||e.key===meta||/^sb-.+-auth-token$/.test(e.key)){
   if(!e.newValue||owner()!==id){++revision;loggedOut('La session a changé. Vérifie ton compte.')}
   setTimeout(check,0)
  }
 });
 window.addEventListener('pageshow',e=>{if(e.persisted&&(id||owner())){lock();check()}});
 window.addEventListener('pagehide',()=>{if(id||owner())root.setAttribute('data-syn-lock','')});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(id||owner()))check()});
})();

