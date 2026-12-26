(()=>{
 'use strict';
 if(window.top!==window.self||location.origin!=='https://jonathan777888.github.io')return;
 const el=id=>document.getElementById(id);
 const say=message=>{el('status').textContent=message};
 const base=document.querySelector('meta[name="jh-auth"]').content;
 const apiKey=document.querySelector('meta[name="jh-public"]').content;
 const issuer=base+'/functions/v1/synapse-connect',server=issuer+'/mcp';
 const callback='https://chatgpt.com/connector_platform_oauth_redirect';
 const p=new URLSearchParams(location.search);
 const args=Object.fromEntries(p);
 const setup=!p.size;
 const valid=!setup&&[...p.keys()].every(k=>p.getAll(k).length===1)&&args.response_type==='code'&&
   args.client_id==='https://chatgpt.com/oauth/client.json'&&args.redirect_uri===callback&&args.resource===server&&
   args.code_challenge_method==='S256'&&/^[\w-]{43}$/.test(args.code_challenge||'')&&!!args.state&&args.state.length<=4096&&
   (!args.scope||args.scope.split(/\s+/).every(x=>['studies:append','offline_access'].includes(x)));
 document.body.hidden=false;
 if(!valid&&!setup){say('Cette demande de connexion est incomplète ou invalide. Relance-la depuis ChatGPT.');return}
 el('setup').hidden=!setup;el('confirm').hidden=setup;el('server').value=server;
 el('duration').textContent=args.scope?.split(' ').includes('offline_access')?'Accès renouvelable pendant 30 jours au maximum. Tu peux le révoquer ici.':'Cet accès expire après 15 minutes.';
 el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(server);say('Adresse copiée.')}catch{el('server').select();say('Sélectionne Copier pour reprendre cette adresse.')}};
 let active=null;
 const key='sb-'+new URL(base).hostname.split('.')[0]+'-auth-token';
 const read=()=>JSON.parse(localStorage.getItem(key)||'null')?.access_token;
 // A new browser can be signed in before the first full backup is linked.
 // Never claim or restore local data here. Always verify the active account
 // remotely, and require it to match an existing local owner if present.
 const owner=()=>JSON.parse(localStorage.getItem('second-brain-sync-meta-v52')||'{}')?.userId||
   JSON.parse(localStorage.getItem(key)||'null')?.user?.id;
 function clear(){
   active=null;el('identity').textContent='';el('account').hidden=true;el('approve').disabled=true;el('manage').hidden=true;
 }
 async function check(){
   clear();el('login').hidden=true;
   try{
     const token=read();
     if(!token||!owner())throw Error();
     const r=await fetch(base+'/auth/v1/user',{headers:{apikey:apiKey,Authorization:'Bearer '+token},credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)});
     if(!r.ok)throw Error();
     const u=await r.json();
     if(!u.email_confirmed_at||u.is_anonymous!==false||!u.id||owner()!==u.id||read()!==token)throw Error();
     active={uid:u.id,token};
     el('identity').textContent=u.email;el('account').hidden=false;el('approve').disabled=!valid;
     el('manage').hidden=false;say(setup?'Session Synapse vérifiée.':'');
   }catch{clear();el('login').hidden=false;say('Ouvre Synapse et connecte ton compte dans ce navigateur, puis reviens ici.')}
 }
 async function send(path){
   if(!active||active.uid!==owner()||active.token!==read())throw Error();
   const data={account:active.uid};
   if(path==='/approve')for(const k of ['client_id','redirect_uri','response_type','resource','state','code_challenge','code_challenge_method','scope'])data[k]=args[k];
   const r=await fetch(issuer+path,{headers:{apikey:apiKey,Authorization:'Bearer '+active.token,'Content-Type':'application/json'},
     method:'POST',credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000),body:JSON.stringify(data)});
   if(!r.ok||active?.uid!==data.account||owner()!==data.account)throw Error();
   return r.json();
 }
 el('check').onclick=check;
 el('approve').onclick=async()=>{
   if(!valid||!active)return;
   el('approve').disabled=true;el('decline').disabled=true;
   try{
     const result=await send('/approve');
     const redirect=new URL(result.redirect);
     if(redirect.origin+redirect.pathname!==callback||redirect.username||redirect.password||redirect.searchParams.get('state')!==args.state||redirect.searchParams.get('iss')!==issuer||!redirect.searchParams.get('code'))throw Error();
     location.replace(redirect.href);
   }catch{el('decline').disabled=false;clear();el('login').hidden=false;say('Autorisation non confirmée. Vérifie ton compte et recommence depuis ChatGPT.')}
 };
 el('decline').onclick=()=>{
   if(!valid)return;
   const dest=new URL(callback);
   dest.search=new URLSearchParams({state:args.state,iss:issuer,error:'access_denied'});
   location.replace(dest.href);
 };
 el('disconnect').onclick=async()=>{
   if(!active||!confirm('Interrompre tous les futurs envois de ChatGPT pour ce compte ?'))return;
   try{await send('/disconnect');say('Accès révoqués. Les études sont conservées.')}
   catch{say('Révocation non confirmée. Reconnecte-toi à Synapse et réessaie.')}
 };
 window.addEventListener('storage',e=>{if(!e.key||e.key===key||e.key==='second-brain-sync-meta-v52')check()});
 window.addEventListener('pageshow',e=>{if(e.persisted)check()});
 check();
})();
