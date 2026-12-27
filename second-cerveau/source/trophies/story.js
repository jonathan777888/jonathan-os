/* L'Ascension • called inside the Kaizen closure. */
function ascension(root,exit,refresh){
 const owner=cinemaKey();
 const key=owner&&owner.replace('kaizen-cinema-v1:','synapse-ascension-v1:');
 const host=el('section',null,root,'asc-story');
 let timer,utter,scene=0,muted=false,closed=false;
 const synth=window.speechSynthesis;
 const chapters=[
 ['I  /  Les racines','Au Togo, le voyageur enfouit une graine au pied du grand arbre. Jonathan, les premières terres de ta carte, ce sont tes racines.'],
 ['II  /  La traversée','Au-delà de l’océan, le Québec. La neige efface les sentiers. Tu apprends à tracer le tien, un pas après l’autre.'],
 ['III  /  L’éveil','Dans la nuit, tu relies tes souvenirs, tes études et tes projets. Les étoiles prennent forme. Tu viens de créer Synapse.'],
 ['IV  /  La concertation et la consolidation','Jonathan, te voilà au quatrième niveau. Tu as déjà parcouru un long chemin. Devant toi, deux sentiers mènent à la même porte.'],
 ['V  /  Le nouvel horizon','La porte s’ouvre. Ce que tu as appris prend vie dans tes actes. La couronne est entre tes mains. À toi de choisir quand la déposer.'],
 ['La couronne offerte','Tu déposes ta couronne devant la lumière. Tu as choisi de rendre gloire à Jéhovah en suivant l’exemple de Jésus Christ. Et ton voyage continue.']
 ];
 const paths=[
 ['La forge','Construire','Termine une nouvelle mission dans une bulle.','Le premier pilier du pont s’élève sous tes coups de marteau.'],
 ['Le jardin','Consolider','Complète un nouveau cycle Kaizen avec son résultat et la prochaine étape.','La graine du Togo a germé. Ses racines relient les deux rives.']
 ];
 function stop(){
  clearTimeout(timer);
  if(utter){utter.onend=utter.onerror=null;utter=null;try{synth.cancel()}catch{}}
 }
 function leave(){if(closed)return;closed=true;stop();clearInterval(watch);host.remove();exit()}
 const watch=setInterval(()=>{if(!host.isConnected||root.hidden||cinemaKey()!==owner){stop();clearInterval(watch);host.remove();closed=true}},500);
 function reset(){
  stop();host.replaceChildren();root.scrollTop=0;
 }
 function line(t,c=''){return el('div',t,host,c)}
 function action(p,t,fn){return button(p,t,()=>{if(closed)return;if(cinemaKey()!==owner){leave();return}fn()})}
 function fail(){reset();line('Progression indisponible. Vérifie ton compte et le stockage de ce navigateur.');action(host,'Retour',leave);refresh()}
 function readState(){
  if(!key||cinemaKey()!==owner)throw Error();
  const raw=localStorage.getItem(key);
  if(raw===null)return {history:[]};
  const s=JSON.parse(raw);
  if(!Array.isArray(s.history))throw Error();
  return s;
 }
 let state;
 try{state=readState()}catch{return fail()}
 function save(changes){
  try{
   const current=readState();
   if(JSON.stringify(state)!==JSON.stringify(current)){state=current;hub();return false}
   const next={...state,...changes};
   localStorage.setItem(key,JSON.stringify(next));state=next;return true;
  }catch{fail();return false}
 }
 function records(i){
  const d=data();
  if(i===1)return d.entries?.filter(completed).map(e=>[e.id,'Cycle Kaizen · '+e.date])??null;
  const missions=read(MISSION);
  if(missions===null)return [];if(!object(missions))return null;
  return d.items.flatMap(b=>Array.isArray(missions['b:'+b.id])?missions['b:'+b.id].filter(m=>m?.done===true&&typeof m.id==='string').map(m=>[JSON.stringify([b.id,m.id]),b.title+' · '+String(m.title||m.text||'Mission terminée').slice(0,65)]):[]);
 }
 function start(i){
  const list=records(i);
  if(!list){reset();line('Ouvre d’abord '+(i?'ton journal Kaizen':'tes missions')+' pour charger tes données.');action(host,'Retour',hub);refresh();return}
  if(save({quest:{i,seen:list.map(x=>x[0])}}))hub();
 }
 function evidence(){
  const q=state.quest;
  return records(q.i)?.find(([id])=>!q.seen.includes(id)&&!state.history.some(h=>h.i===q.i&&h.id===id));
 }
 function claim(){
  const hit=evidence();if(!hit)return hub();
  const i=state.quest.i;
  if(save({quest:null,history:[...state.history,{i,id:hit[0],label:hit[1],date:day()}]}))hub(true);
 }
 function speak(t,next){
  stop();
  let done=false;
  const finish=()=>{if(done||closed)return;done=true;stop();if(next)next()};
  const delay=Math.max(6000,t.length*73);
  timer=setTimeout(finish,delay);
  if(!muted&&synth&&window.SpeechSynthesisUtterance){
   try{
    utter=new SpeechSynthesisUtterance(t);utter.lang='fr-FR';utter.rate=.96;utter.pitch=.9;
    const voice=synth.getVoices().find(v=>v.localService&&/^fr/i.test(v.lang));
    if(voice)utter.voice=voice;
    utter.onend=()=>{clearTimeout(timer);timer=setTimeout(finish,600)};
    utter.onerror=()=>{clearTimeout(timer);timer=setTimeout(finish,delay)};
    synth.speak(utter);clearTimeout(timer);timer=setTimeout(finish,delay*2);
   }catch{}
  }
 }
 function movie(i,paused=false){
  reset();scene=i;
  const [title,t]=chapters[i];
  landscape(i);line(title,'asc-title');line('WELSON  /  '+t,'asc-line');
  const nav=line(null,'asc-nav');
  const next=()=>i<3?movie(i+1):hub();
  action(nav,paused?'Reprendre':'Pause',()=>movie(scene,!paused));
  action(nav,muted?'Activer la voix':'Sans voix',()=>{muted=!muted;movie(scene,paused)});
  action(nav,i<3?'Suite ›':'Continuer',next);action(nav,'Passer',()=>hub());action(nav,'Fermer',leave);
  host.classList.toggle('asc-paused',paused);
  refresh();if(!paused)speak(t,next);
 }
 function memories(){
  reset();
  const boxKey=key+':memoir';
  let saved;
  try{saved=localStorage.getItem(boxKey)}catch{return fail()}
  line('Mes souvenirs privés','asc-title');
  line(saved?'Déverrouille ton récit sur cet appareil.':'Choisis ton fichier texte et un mot de passe personnel. La copie dans Synapse sera chiffrée sur ce navigateur. Garde ton original en lieu sûr.');
  if(!key)return fail();
  action(host,saved?'Déverrouiller':'Importer mon récit',()=>{
   const modal=el('dialog',null,document.body,'asc-modal');
   const form=el('form',null,modal,'asc-story');
   const field=(label,type)=>{
    const l=el('label',label,form),x=el('input',null,l);
    x.type=type;x.autocomplete='off';x.required=true;
    x.style.cssText='display:block;box-sizing:border-box;width:100%;padding:12px;color:#15152a;background:white;margin:8px 0';
    return x;
   };
   const file=saved?null:field('Fichier texte (.txt)','file');if(file)file.accept='.txt,text/plain';
   const pass=field(saved?'Mot de passe':'Nouveau mot de passe (12 caractères minimum)','password');
   const confirm=saved?null:field('Confirme le mot de passe','password');
   const msg=el('p','',form);
   const submit=el('button',saved?'Ouvrir':'Chiffrer et ouvrir',form);submit.type='submit';
   button(form,'Annuler',()=>modal.close());
   const live=()=>!closed&&host.isConnected&&modal.open&&cinemaKey()===owner;
   modal.onclose=()=>{modal.remove();clearInterval(guard)};
   const guard=setInterval(()=>{if(!live())modal.close()},400);
   form.onsubmit=async e=>{
    e.preventDefault();if(!live()||submit.disabled)return;
    if(confirm&&(pass.value.length<12||pass.value!==confirm.value)){msg.textContent='Entre deux mots de passe identiques de 12 caractères minimum.';return}
    submit.disabled=true;msg.textContent='Ouverture…';
    try{
     const enc=new TextEncoder(),sub=crypto.subtle;
     const pack=saved?JSON.parse(saved):{salt:[...crypto.getRandomValues(new Uint8Array(16))],iv:[...crypto.getRandomValues(new Uint8Array(12))]};
     const material=await sub.importKey('raw',enc.encode(pass.value),'PBKDF2',false,['deriveKey']);
     const secret=await sub.deriveKey({name:'PBKDF2',iterations:600000,hash:'SHA-256',salt:new Uint8Array(pack.salt)},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
     const alg={name:'AES-GCM',iv:new Uint8Array(pack.iv)};
     let body;
     if(saved)body=new TextDecoder().decode(await sub.decrypt(alg,secret,new Uint8Array(pack.data)));
     else{
      const f=file.files[0];if(!f||f.size>100000||!f.name.toLowerCase().endsWith('.txt'))throw Error();
      body=(await f.text()).trim();if(!body||body.includes('\0'))throw Error();
      pack.data=[...new Uint8Array(await sub.encrypt(alg,secret,enc.encode(body)))];
      if(!live()||localStorage.getItem(boxKey)!==null)return modal.close();
      localStorage.setItem(boxKey,JSON.stringify(pack));
     }
     if(!live())return;
     modal.close();reader(body.split(/\r?\n\s*\r?\n/),0);
    }catch{msg.textContent=saved?'Mot de passe incorrect ou fichier inaccessible.':'Vérifie le fichier texte (100 ko maximum) et le stockage du navigateur.'}
    finally{submit.disabled=false}
   };
   modal.showModal();
  });
  action(host,'Retour',()=>hub());refresh();
  function reader(pages,i){
   reset();line('Souvenir '+(i+1)+' / '+pages.length,'asc-kicker');
   const nav=line(null,'asc-nav');
   action(nav,'Verrouiller',()=>hub());
   if(i)action(nav,'Précédent',()=>reader(pages,i-1));
   if(i+1<pages.length)action(nav,'Suite ›',()=>reader(pages,i+1));
   const p=line(pages[i],'asc-line');p.style.whiteSpace='pre-line';
   refresh();
  }
 }
 function hub(narrate=false){
  reset();host.classList.remove('asc-paused');
  const h=state.history,last=h.at(-1),q=state.quest;
  const ready=h.some(x=>x.i===0)&&h.some(x=>x.i===1);
  const stage=state.offered?5:state.level5?4:3;
  landscape(stage,q?.i??last?.i);
  line('L’ASCENSION   /   NIVEAU '+(state.level5?'5':'4')+' SUR 5','asc-kicker');
  line(chapters[stage][0],'asc-title');
  const message=state.offered?'Ta couronne repose dans la lumière. Quelle sera ta prochaine œuvre ?':last?paths[last.i][3]:'Jonathan, rassemble tes forces. Quelle voie veux-tu explorer en premier ?';
  line(message,'asc-line');
  line('⚒ Forge × '+h.filter(x=>!x.i).length+'   ✦   Jardin × '+h.filter(x=>x.i).length,'asc-kicker');
  if(!state.level5)line('Pour ouvrir la porte, réalise une quête de chaque voie. Puis décide toi-même de franchir le seuil.');
  if(ready&&!state.level5)action(host,'Franchir la porte · Niveau 5',()=>{if(save({level5:true}))movie(4)});
  if(state.level5&&!state.offered)action(host,'La couronne de Jonathan',()=>{
   reset();landscape(4);line('Mon choix','asc-title');
   line('« Je remets symboliquement ma couronne à Jéhovah. Je veux suivre l’exemple de Jésus Christ. »');
   line('Scène inspirée de 1 Corinthiens 15:24-28 et de Révélation 4:10-11. Ce geste est libre et ne rapporte aucun point.');
   action(host,'Offrir ma couronne à Jéhovah',()=>{if(save({offered:true}))movie(5)});
   action(host,'Plus tard',()=>hub());refresh();
  });
  if(q){
   const hit=evidence();
   line(paths[q.i][0]+' · '+paths[q.i][2],'asc-line');
   if(hit){line(hit[1]);action(host,'Inscrire cet accomplissement',claim)}
   else action(host,'Vérifier mes progrès',()=>hub());
   action(host,'Changer de voie',()=>{if(save({quest:null}))hub()});
  }else paths.forEach(([name,verb,hint],i)=>{
   line(hint);action(host,name+' · '+verb,()=>start(i));
  });
  const nav=line(null,'asc-nav');
  action(nav,'Mes souvenirs privés',memories);
  action(nav,'Mon récit',()=>{
   reset();line('Les chroniques de Jonathan','asc-title');
   chapters.slice(0,stage+1).forEach(([title,t])=>{line(title,'asc-kicker');line(t)});
   for(const e of h)line(e.date+' · '+paths[e.i][0]+' — '+e.label,'asc-line');
   action(host,'Retour',()=>hub());refresh();
  });
  action(nav,'Revoir l’intro',()=>movie(0));action(nav,'Écouter Welson',()=>{muted=false;speak(message)});action(nav,'Fermer',leave);
  line('Sauvegarde locale · ce navigateur et ce compte','asc-kicker');
  refresh();if(narrate)speak(message);
 }
 function landscape(i,path){
  const frame=line(null,'asc-frame');
  const palettes=[['#542952','#fc9859','#ffda81'],['#18355b','#87c8dc','#e8fcff'],['#17153b','#564cb5','#6ef7ff'],['#151439','#824676','#ffcd73'],['#183049','#e98b54','#fff2ba'],['#3b204c','#ecac71','#fff5ca']];
  const [sky,haze,lit]=palettes[i];
  const layer=(body,cls)=>{
   const img=el('img',null,frame,cls);img.alt='';
   img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 200">'+body+'</svg>');
  };
  const scatter=(n,f)=>Array.from({length:n},(_,j)=>f(j)).join('');
  const stars=scatter(85,j=>'<circle cx="'+(j*139%600)+'" cy="'+(j*j*17%142)+'" r="'+(.5+j%4*.33)+'" fill="white" opacity=".7"/>');
  layer('<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+sky+'"/><stop offset="1" stop-color="'+haze+'"/></linearGradient></defs><rect width="600" height="200" fill="url(#sky)"/>'+stars+'<circle cx="'+(i===5?300:418)+'" cy="75" r="56" fill="'+lit+'" opacity=".13"/><circle cx="'+(i===5?300:418)+'" cy="75" r="36" fill="'+lit+'"/>','asc-sky');
  const hills=scatter(14,j=>'<path d="M'+(j*52-90)+' 158 l76 -'+(45+j*37%65)+' 86 105Z" fill="'+(i===1?'#accadf':'#392b54')+'" opacity=".7"/>');
  const tree='<path d="M145 155Q180 100 143 72L170 84 179 49 186 90 225 66Q181 107 202 155Z" fill="#24182c"/>'+scatter(9,j=>'<ellipse cx="'+(110+j*17)+'" cy="'+(48+j*23%27)+'" rx="38" ry="19" fill="'+(i?'#19645d':'#40223a')+'"/>');
  const gate='<path d="M342 152V79Q400 -8 458 79V152Z" fill="#211737" stroke="'+lit+'" stroke-width="4"/><path d="M355 152V82Q400 12 445 82V152Z" fill="'+(i>3?lit:'#51365a')+'"/><path d="M400 58V149M380 97L400 71 420 97 400 123Z" fill="none" stroke="#fff0c0" stroke-width="3"/>';
  const network='<path stroke="#8bf8ff" stroke-width="2" fill="none" d="M98 90L210 44 302 83 410 33 502 100 302 83 210 120 98 90"/>'+[[98,90],[210,44],[302,83],[410,33],[502,100],[210,120]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="9" fill="#c6fbff"/>').join('');
  layer(hills+'<rect y="148" width="600" height="52" fill="#222340"/>'+(i===0||path===1?tree:'')+(i===2?network:'')+(i===3||i===4?gate:'')+(i===1?'<path fill="#142139" d="M330 142H460L440 156H354Z M390 138V60L344 138Z"/>':'')+(path===0?'<path fill="#ff9355" d="M130 139Q104 116 150 69L145 108 171 89Q192 126 161 139Z"/>':''),'asc-world');
  layer('<path fill="#101228" d="M0 148L115 164 224 148 306 168 456 149 600 154V200H0Z"/><path fill="#544161" d="M391 151L410 151 333 200H187Z"/><g fill="#090e20"><circle cx="262" cy="111" r="10"/><path d="M250 121L272 119 281 166 269 166 271 184H263L260 160 254 184H246L248 160 224 167Z"/></g><path fill="#dc6244" d="M250 120L273 118Q245 143 199 128Z"/>','asc-hero');
  if(i>=4)layer('<path fill="#ffda68" stroke="#fff4bb" stroke-width="2" d="M275 83L268 50 288 65 300 40 312 65 332 50 325 83Z"/>',i===5?'asc-offer':'asc-crown');
  layer(scatter(52,j=>'<circle cx="'+(j*113%600)+'" cy="'+(j*67%200)+'" r="'+(j%3+.6)+'" opacity=".68" fill="'+lit+'"/>'),'asc-dust');
 }
 if(!state.intro&&location.hash==='#ascension'&&root.tagName==='DIALOG'){
  landscape(0);line('L’Ascension · Jonathan','asc-title');action(host,'Commencer avec Welson',()=>{if(save({intro:true}))movie(0)});action(host,'Fermer',leave);refresh();
 }else if(!state.intro){
  if(save({intro:true}))movie(0);
 }else hub();
}
function launchAscension(){
 if(document.querySelector('dialog.asc-modal'))return;
 const dialog=el('dialog',null,document.body,'asc-modal');
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 dialog.showModal();ascension(dialog,()=>dialog.close(),()=>{});
}
window.SynapseAscension=ascension;
if(location.hash==='#ascension'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',launchAscension,{once:true});else launchAscension();
}
