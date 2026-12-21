/* Minimal Synapse layout: rearrange existing controls without replacing their handlers or storage. */
function synMinimalEl(tag,text,parent,cls){
 const el=document.createElement(tag);if(text!==null&&text!==undefined)el.textContent=text;if(cls)el.className=cls;if(parent)parent.append(el);return el;
}
function synMinimalButton(parent,text,action){
 const button=synMinimalEl('button',text,parent);button.type='button';button.addEventListener('click',action);return button;
}
// Use the Academy's own matching rule. Never insert or restore a private map node.
function synLabMatches(n){
 return !n.center&&(academyIsEngineering(n.label)||/\bsynapse[\s-]*(vr|rv)\b|\bengineering lab\b/i.test(n.label));
}
function synOpenVR(){
 const fft=page?.querySelector('[data-syn-fft]');if(fft?.querySelector('select')?.value==='mic')Array.from(fft.querySelectorAll('button')).find(b=>b.textContent==='Arrêter'&&!b.disabled)?.click();
 try{
  const cloud=window.SecondBrainCloudV52;
  if(cloud?.hasOtherAccountData?.()||cloud?.isRestorePending?.()){
   msg('Vérifie ton compte ou termine la restauration avant d’ouvrir la carte VR.');return;
  }
 }catch{msg('Vérifie ton compte Synapse avant d’ouvrir la carte VR.');return}
 synOpenStudio(musicActive(),null,true);
}
function synLabOpenBubble(){
 if(location.hash==='#apprentissage-projet'){
  const id=new URLSearchParams(location.search).get('projet');
  requestAnimationFrame(()=>{if(id&&ProjectCore.records().some(p=>p.id===id))synStudy(id)});
  return;
 }
 if(location.hash==='#synapse-compte-vr'){
  const reveal=()=>{
   document.querySelector('button.tab[data-page="backup"]')?.click();
   const box=document.getElementById('secondBrainCloudV52');
   if(!box)return;
   const back=synMinimalButton(box,'Retour à Synapse VR',synOpenVR);
   back.className='btn';box.prepend(back);
   requestAnimationFrame(()=>box.scrollIntoView({block:'start'}));
  };
  if(document.readyState==='complete')reveal();else window.addEventListener('load',reveal,{once:true});
  return;
 }
 if(location.hash==='#synapse-bible'){
  tab.click();
  history.replaceState(history.state,'','#synapse');
  requestAnimationFrame(()=>{if(canOpenBibleCanvas())openBibleCanvas()});
  return;
 }
 if(location.hash==='#synapse-vr'){
  document.querySelector('.tab[data-page="synapse"]')?.click();
  history.replaceState(history.state,'','#synapse');
  requestAnimationFrame(synOpenVR);
  return;
 }
 const office=location.hash==='#bureau-software';
 if(!office&&location.hash!=='#synapse-lab')return;
 document.querySelector('.tab[data-page="synapse"]')?.click();
 requestAnimationFrame(()=>{
  if(!page.classList.contains('active')||(!office&&location.hash!=='#synapse-lab'))return;
  const target=synSoftware()||graph.nodes.find(synLabMatches);
  if(office){if(target)inspect(target);synOpenStudio(target);return}
  if(target){
   camera.x=w()/2-target.x*camera.z;camera.y=h()/2-target.y*camera.z;inspect(target);
   panel.querySelector('[data-syn-lab]')?.scrollIntoView({block:'nearest'});
  }else{
   if($('.syn-min-menu',page)?.hidden)$('.syn-min-menu-button',page)?.click();
   msg('Ouvre « Mes projets » dans le menu.');
  }
 });
}
function synMinimalGroup(parent,title){
 const details=synMinimalEl('details',null,parent,'syn-min-group');synMinimalEl('summary',title,details);return details;
}
function synMinimalCloseMenu(){
 const menu=$('.syn-min-menu',page),button=$('.syn-min-menu-button',page);
 if(menu&&button){menu.hidden=true;button.setAttribute('aria-expanded','false');button.textContent='☰ Menu'}
}
function synMinimalKaizen(){
 synMinimalCloseMenu();
 if(window.SynapseKaizen?.open)window.SynapseKaizen.open();
 else{const t=document.querySelector('.tab[data-page="kaizen"]');if(t)t.click();else msg('Kaizen est en cours de chargement. Réessaie.')}
}
function synMinimalUpdate(active,points){
 const focus=$('[data-min-focus]',page),level=$('[data-min-level]',page);
 const name=active?.label||'En chemin',rank='Niv. '+(1+Math.floor(points/100));
 if(focus&&focus.textContent!==name)focus.textContent=name;
 if(level&&level.textContent!==rank)level.textContent=rank;
}
function synMinimalInstall(){
 const controls=$('.syn-full-controls',page);
 if(!controls||$('.syn-minimal',page))return;
 const original=Array.from(controls.children);
 const top=synMinimalEl('section',null,null,'syn-minimal');
 const heading=synMinimalEl('div',null,top,'syn-min-heading');
 const brand=synMinimalEl('div',null,heading);
 synMinimalEl('h2','✦ SYNAPSE',brand);
 synMinimalEl('p','Jéhovah au centre · une action à la fois',brand,'syn-min-purpose');
 const level=synMinimalEl('strong','Niv. 1',heading,'syn-min-level');level.dataset.minLevel='1';level.title='Niveau des missions Synapse (pas le niveau Engineer Academy)';
 const context=synMinimalEl('div',null,top,'syn-min-context');synMinimalEl('span','Attention : ',context);synMinimalEl('strong','Jéhovah',context).dataset.minFocus='1';
 const tools=synMinimalEl('div',null,top,'syn-min-tools');
 const wrap=fn=>()=>{synMinimalCloseMenu();fn()};
 synMinimalButton(tools,'◎ Centre',wrap(()=>home()));
 const vr=synMinimalButton(tools,'Ma carte VR',wrap(synOpenVR));vr.className='syn-min-vr';
 synMinimalButton(tools,'Kaizen',synMinimalKaizen);
 synMinimalButton(tools,'Historique',wrap(()=>window.SynapseArchiveBridge.history()));
 synMinimalButton(tools,'＋ Bulle',wrap(()=>editBubble(nodes.get('centre'),true)));
 const menuButton=synMinimalButton(tools,'☰ Menu',()=>{
  const opening=menu.hidden;menu.hidden=!opening;menuButton.setAttribute('aria-expanded',String(opening));menuButton.textContent=opening?'✕ Menu':'☰ Menu';
 });
 menuButton.className='syn-min-menu-button';menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-controls','syn-min-menu');
 const menu=synMinimalEl('div',null,top,'syn-min-menu');menu.id='syn-min-menu';menu.hidden=true;
 const quick=synMinimalEl('div',null,menu,'syn-min-quick');
 synMinimalButton(quick,'Mes projets',()=>synOpenStudio(synSoftware()));
 synMinimalButton(quick,'Missions',wrap(()=>openMissions()));
 synMinimalButton(quick,'Compétences',wrap(()=>openSkills()));
 synMinimalButton(quick,'Archiver une bulle',wrap(()=>window.SynapseArchiveBridge.choose()));
 synMinimalButton(quick,'Tout voir',wrap(()=>fit()));
 const groups={
  study:synMinimalGroup(menu,'Apprentissage et étude biblique'),
  music:synMinimalGroup(menu,'Musique et ambiance'),
  cloud:synMinimalGroup(menu,'Cloud et synchronisation'),
  settings:synMinimalGroup(menu,'Réglages et outils de la carte'),
  about:synMinimalGroup(menu,'Sens de Synapse et progression')
 };
 for(const element of original){
  let group=groups.settings;
  if(element.matches('.syn-bible-access,.syn-mission-hud'))group=groups.study;
  else if(element.querySelector('[data-synapse-cloud-toggle]'))group=groups.cloud;
  else if(element.matches('.syn-worship,.syn-bubble-music-now,.syn-move-bar'))group=groups.music;
  else if(element.matches('.syn-h,.syn-attention'))group=groups.about;
  group.append(element);
 }
 if(!groups.cloud.querySelector('[data-synapse-cloud-toggle]')){synMinimalEl('p','Les sauvegardes restent accessibles dans le menu principal du Second Cerveau.',groups.cloud);}
 controls.prepend(top);synVoiceInstall();
 const style=document.createElement('style');style.id='syn-minimal-v1-css';style.textContent=
 '#page-synapse .syn-minimal{min-width:0;margin:0 0 9px;padding:10px 8px 2px;color:#edf3ff}'+
 '#page-synapse .syn-min-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}'+
 '#page-synapse .syn-min-heading h2{font-size:clamp(20px,4vw,28px);margin:0;letter-spacing:.06em}'+
 '#page-synapse .syn-min-purpose{font-size:12px;line-height:1.35;margin:4px 0 0;color:#d9c7a0}'+
 // Mission XP remains available in missions; the header is reserved for the private personal assessment.
 '#page-synapse .syn-min-level{display:none!important}'+
 '#page-synapse .syn-min-context{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin:12px 0 8px;font-size:12px;color:#aab9d6}'+
 '#page-synapse .syn-min-context strong{color:#eff7ff;overflow-wrap:anywhere}'+
 '#page-synapse .syn-min-tools{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}'+
 '#page-synapse .syn-min-tools button{font-size:12px;padding:7px 5px;min-height:42px;white-space:normal;overflow-wrap:anywhere}'+
 '#page-synapse .syn-min-menu{border:1px solid #3e5273;background:#15223a;border-radius:12px;padding:9px;margin-top:9px;max-height:42dvh;overflow:auto;overscroll-behavior:contain}'+
 '#page-synapse .syn-min-menu[hidden]{display:none!important}'+
 '#page-synapse .syn-min-quick{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px}'+
 '#page-synapse .syn-min-quick button{font-size:12px;min-height:40px}'+
 '#page-synapse .syn-min-group{border-top:1px solid #41516c;padding:6px 0;min-width:0}'+
 '#page-synapse .syn-min-group>summary{cursor:pointer;font-size:13px;font-weight:750;padding:7px 3px;color:#dfe9ff}'+
 '#page-synapse .syn-min-group .syn-h{display:block}#page-synapse .syn-min-group .syn-score{margin-top:8px;overflow-wrap:anywhere}'+
 '#page-synapse .syn-min-group .syn-attention{display:flex;flex-wrap:wrap}'+
 '#page-synapse:not(.syn-full-active) .syn-stage{height:clamp(340px,68dvh,820px);min-height:0}'+
 '#page-synapse .syn-panel .syn-skill-tabs{display:flex;flex-wrap:wrap;gap:5px}'+
 '#page-synapse .syn-panel .syn-skill-tabs button{font-size:12px;min-height:40px;margin:0}'+
 '#page-synapse .syn-panel .syn-min-group{margin-top:10px}'+
 '#page-synapse .syn-panel .syn-min-next{padding:8px;border-radius:9px;background:#18372f;color:#d5f5e6;margin:8px 0;font-size:12px}'+
 '#page-synapse .syn-panel .syn-min-next p{margin:4px 0}'+
 '#page-synapse .syn-foot{font-size:11px;padding:5px 6px}'+
 '#page-synapse .syn-min-tools .syn-min-vr{background:#185450;border:1px solid #6bf2cc;color:#d9fff4;font-weight:750}'+
 '@media(max-width:590px){#page-synapse .syn-minimal{padding:8px 3px 1px}#page-synapse .syn-min-tools{grid-template-columns:repeat(3,minmax(0,1fr))}#page-synapse .syn-min-tools button{font-size:12px;min-height:38px}}'+
 '@media(prefers-reduced-motion:reduce){#page-synapse .syn-minimal *{scroll-behavior:auto}}';
 document.head.append(style);
 const refreshDesk=()=>panel?.querySelector('[data-desk-mission]')?.refreshScore?.();
 window.addEventListener('storage',refreshDesk);window.addEventListener('pageshow',refreshDesk);
 synDecemberStudy();synStudyInstall();window.addEventListener('hashchange',synLabOpenBubble);
 synLabOpenBubble();
 // The originals are moved, not cloned; IDs, event handlers and form values remain intact.
 const foot=$('.syn-foot',page);
 if(foot){const count=$('[data-count]',foot),links=$('[data-links]',foot),state=$('.syn-status',foot);if(count&&links&&state){foot.replaceChildren(document.createTextNode('Touche une bulle pour agir. · '),count,document.createTextNode(' idées · '),links,document.createTextNode(' liens · '),state)}}
}
function synMinimalBubble(n,mode){
 const title=$('h3',panel),close=$('.syn-panel-close',panel),tabs=$('.syn-skill-tabs',panel);
 if(!title)return;
 const original=Array.from(panel.children);
 const primary=new Set([title,close,tabs]);
 const activeSection=mode==='skills'?$('[data-skills]',panel):mode?$('[data-missions]',panel):null;
 if(activeSection)primary.add(activeSection);
 if(n.center){const bible=$('[data-do="bible-canvas"]',panel);if(bible)primary.add(bible)}
 if(tabs)title.after(tabs);
 if(!mode&&synLabMatches(n))primary.delete(tabs);
 if(!n.center&&!mode&&!synLabMatches(n)){
  const next=synMinimalEl('div',null,null,'syn-min-next');
  const stats=missionStats(n),todo=missions(n).find(m=>!m.done);
  synMinimalEl('strong',todo?'Prochaine mission':'Prochain petit pas',next);
  synMinimalEl('p',todo?todo.title:'Choisis une petite amélioration concrète.',next);
  synMinimalEl('p',stats.done+'/'+stats.total+' missions accomplies',next);
  synMinimalButton(next,'Kaizen',()=>{if(window.SynapseKaizen?.open)window.SynapseKaizen.open(n.sourceId??n.id);else msg('Kaizen en cours de chargement.')});
  (tabs||title).after(next);
 }
 const more=synMinimalGroup(panel,n.center?'Sens du centre et autres actions':'Détails et autres actions');
 for(const child of original)if(!primary.has(child))more.append(child);
 if(!mode&&synLabMatches(n)){
  const lab=synMinimalEl('a',null,null);
  lab.href='#bureau-software';lab.onclick=e=>{e.preventDefault();synOpenStudio(n)};lab.dataset.synLab='1';
  lab.style.cssText='display:block;margin:10px 0;clear:both;border:1px solid #387b76;background:#133637;color:#88f2d3;border-radius:12px;padding:11px 14px;text-decoration:none;font-size:15px';
  synMinimalEl('strong','Bureau VR · Mes projets →',lab);
  const info=synMinimalEl('small','Ouvrir un projet ou en créer un',lab);
  info.style.cssText='display:block;margin-top:3px;color:#c6e5ea;font-size:12px';
  title.after(lab);
  if(academyIsEngineering(n.label)){
   lab.dataset.deskMission='1';
   const paint=()=>{
    const {projects,versions,total}=ProjectCore.summary();
    info.textContent=projects?projects+' projet(s) · '+versions+' version(s) · '+total+' XP locaux':'Créer, développer et améliorer mes projets';
   };
   lab.refreshScore=paint;paint();
  }
 }
}

// The bubble keeps ownership of the audio element. The workspace is never
// recreated on a round trip to the map or the existing learning tab.
let synStudio=null,synStudioNode=null,synStudyLink=null;
function synStudioPlayback(){
 if(!synStudio?.box.open)return;
 const playing=nativeMusic&&!nativeMusic.paused&&!nativeMusic.ended;
 const label=playing?'♫ Pause':'♫ Activer';
 if(synStudio.audio.textContent!==label)synStudio.audio.textContent=label;
 synStudio.audio.title=playing?'Mettre la musique en pause':'Activer la musique de la bulle';
}
function synStudioAudio(){
 if(window.frameElement?.id==='synapseLiveVR'&&window.frameElement.parentAudio)return null;
 if(document.hidden&&!backgroundAudioEnabled)return null;
 const normal=page?.classList.contains('active');
 if(synStudioNode&&(synStudio?.box.open||synVr?.resting()||
   (synStudyLink&&document.getElementById('page-learning')?.classList.contains('active'))))
   return nodes.get(synStudioNode)||null;
 return normal?attentionNode(edges.get(xp.edge),xp.t,nodes):null;
}
function synSoftware(){
 return graph.nodes.find(n=>!n.center&&/^software\b/i.test(n.label))||
 graph.nodes.find(n=>!n.center&&academyIsEngineering(n.label));
}
function synStudyPaint(){
 const target=document.getElementById('page-learning');
 if(!target)return;
 document.getElementById('syn-study-project')?.remove();
 let items;
 try{items=ProjectCore.records()}catch{return}
 if(!items.length)return;
 const rec=items.find(p=>p.id===synStudyLink)||items[0];
 const card=synMinimalEl('section',null,null);card.id='syn-study-project';
 card.style.cssText='grid-column:1/-1;background:#102335;color:#ebf5ff;border:1px solid #397975;border-radius:16px;padding:16px;margin-bottom:16px;overflow-wrap:anywhere;text-align:left';
 target.prepend(card);
 const title=synMinimalEl('strong','Software · Mon projet du jour',card);title.style.color='#92efda';
 const label=synMinimalEl('div',rec.name+' · '+ProjectCore.steps[rec.index][0],card);
 label.style.cssText='font-size:1.14em;margin:8px 0;font-weight:700';
 synMinimalEl('div',rec.focus||rec.goal,card);
 synMinimalEl('p',ProjectCore.steps[rec.index][2],card);
 const last=rec.practice?.at(-1);
 if(last)synMinimalEl('p','Dernière note · '+last.day+' · '+last.text,card);
 const actions=synMinimalEl('div',null,card);
 actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
 const status=synMinimalEl('small','',card);
 function button(label,fn){
  const b=synMinimalButton(actions,label,fn);
  b.style.cssText='color:#ccfff4;background:#18504f;border:1px solid #50988f;border-radius:10px;min-height:42px;padding:8px 12px;cursor:pointer';
 }
 button('Utiliser ce sujet',()=>{
  const topic=document.getElementById('learnTopic'),exercise=document.getElementById('learnPractice');
  if(!topic||!exercise||topic.value.trim()||Array.from(target.querySelectorAll('textarea')).some(e=>e.value.trim())){
   status.textContent='Ta fiche actuelle est conservée. Pour une fiche vide, utilise « Nouveau sujet » après avoir enregistré ton travail.';return;
  }
  topic.value=rec.name+' · '+ProjectCore.steps[rec.index][0];
  topic.dispatchEvent(new Event('input',{bubbles:true}));
  if(!exercise.value.trim()){
   exercise.value=(rec.focus||rec.goal)+'\n'+ProjectCore.steps[rec.index][2];
   exercise.dispatchEvent(new Event('input',{bubbles:true}));
  }
  status.textContent='Sujet et exercice ajoutés. Complète la fiche avec tes propres mots.';
  topic.focus();
 });
 button('Reprendre le Bureau',()=>{
  tab.click();synOpenStudio(synSoftware(),rec.id);
 });
}
function synStudy(id){
 const learn=document.querySelector('button.tab[data-page="learning"]');
 if(!learn||!document.getElementById('page-learning'))return false;
 synStudyLink=id;
 if(synStudio?.box.open)synStudio.box.close();
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(pseudoFullscreen)exitOverlayFullscreen();
 learn.click();synStudyPaint();syncBubbleMusic(true);
 requestAnimationFrame(()=>document.getElementById('syn-study-project')?.scrollIntoView({block:'start'}));
 return true;
}
function synOpenStudio(n,id,map=false){
 if(synVr)return;
 const cloud=window.SecondBrainCloudV52;
 if(cloud?.hasOtherAccountData?.()||cloud?.isRestorePending?.()){msg('Termine la restauration de ton compte avant de reprendre.');return}
 const scope=ProjectCore.scope();
 if(synStudio&&scope!==synStudio.scope){synStudio.box.remove();synStudio=null}
 if(!synStudio){
  const box=synMinimalEl('dialog',null,document.body);box.id='syn-software-desk';
  box.setAttribute('aria-label','Bureau de la bulle Software');
  synMinimalEl('style',[
   '#syn-software-desk{padding:0;margin:auto;width:100vw;max-width:100%;height:100dvh;max-height:100%;border:0;background:#091322;color:#edf7ff;overflow:hidden}',
   '#syn-software-desk[open]{display:flex;flex-direction:column}',
   '#syn-software-desk::backdrop{background:#061122}',
   '#syn-software-desk .syn-dock{display:flex;align-items:center;gap:8px;padding:6px 10px;background:#11243b;border-bottom:1px solid #284058}',
   '#syn-software-desk strong{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14px}',
   '#syn-software-desk button{margin:0;padding:6px 10px;min-height:38px;background:#1a3349;color:#9df8df;border-radius:10px;border:1px solid #35605f;cursor:pointer;font:600 14px system-ui}',
   '#syn-software-desk iframe{display:block;flex:1;width:100%;min-height:0;border:none}'
  ].join(''),document.head);
  const bar=synMinimalEl('div',null,box,'syn-dock');
  const back=()=>{frame.suspend?.();box.close();synStudyLink=null;synStudioNode=null;syncBubbleMusic(true);
   panel?.querySelector('[data-desk-mission]')?.refreshScore?.()};
  synMinimalButton(bar,'‹ Synapse',back);
  const caption=synMinimalEl('strong','Software · Bureau',bar);
  const audio=synMinimalButton(bar,'♫ Son',()=>{
   if(nativeMusic&&!nativeMusic.paused)pauseNativeFromSystem();else activateNativeMusic();
   synStudioPlayback();
  });
  const frame=synMinimalEl('iframe',null,box);
  frame.id='synSoftwareWorkspace';frame.title='Mes projets · Software et DevOps';
  frame.allowFullscreen=true;
  frame.returnToMap=back;
  frame.voiceMusic=action=>{if(box.open&&scope===ProjectCore.scope()&&synVoiceAccountOK()&&['stop','play'].includes(action)){synVoiceMusic(action);synStudioPlayback();return true}return false};
  frame.chooseAudio=id=>{
   const node=nodes.get(id);
   if(!box.open||scope!==ProjectCore.scope())return;
   synStudioNode=node?.id||null;
   caption.textContent=(node?.label||'Synapse')+' · Bureau';
   syncBubbleMusic(true);
  };
  frame.studyProject=pid=>{
   if(scope!==ProjectCore.scope()||!ProjectCore.records().some(p=>p.id===pid))return false;
   frame.suspend?.();return synStudy(pid);
  };
  box.addEventListener('cancel',ev=>{ev.preventDefault();back()});
  synStudio={box,frame,caption,scope,audio};
  frame.src='./mes-projets.html?v=31-voice-motion';
 }
 const {box,frame,caption,audio}=synStudio;
 synStudyLink=null;synStudioNode=n?.id||musicActive()?.id||null;
 caption.textContent=(n?.label||'Software')+' · Bureau';
 if(!box.open)box.showModal();
 syncBubbleMusic(true);
 synStudioPlayback();
 frame.pendingMap=map;frame.pendingProject=id||null;
 frame.resumeProject?.();
}
function synStudyPause(){
 const page=document.getElementById('page-learning');
 if(!page||document.getElementById('syn-pause'))return;
 const dialog=document.createElement('dialog');
 dialog.id='syn-pause';
 dialog.setAttribute('aria-labelledby','syn-pause-title');
 dialog.innerHTML=`<style>
 #syn-pause{box-sizing:border-box;width:min(92vw,440px);max-height:88dvh;overflow:auto;background:#102335;color:#eef7ff;border:1px solid #528c89;border-radius:20px;padding:22px;text-align:left;font:16px/1.5 system-ui}
 #syn-pause::backdrop{background:#03101ddd}
 #syn-pause strong,#syn-pause a{color:#98efdb}
 #syn-pause h2{font-size:22px;margin:6px 0 16px;color:white}
 #syn-pause input,#syn-pause button,#syn-focus button{box-sizing:border-box;min-height:44px;border-radius:10px;padding:10px;background:#17384a;color:white;border:1px solid #568782;font:inherit}
 #syn-pause input,#syn-pause button{display:block;width:100%;margin-top:9px}
 #syn-pause button:first-of-type{background:#98efdb;color:#092331;font-weight:bold}
 #syn-focus{grid-column:1/-1;display:flex;align-items:center;flex-wrap:wrap;gap:10px;padding:12px;background:#102335;color:#eef7ff;border-radius:14px;overflow-wrap:anywhere}
 </style>
 <strong>Avant ma séance</strong>
 <h2 id="syn-pause-title">Je vais le faire pour Jéhovah.</h2>
 <p><strong>1 · Lire</strong><br>Lis <a href="https://www.jw.org/fr/bibliothèque/bible/bible-etude/livres/proverbes/21/#v20021005" target="_blank" rel="noopener noreferrer">Proverbes 21:5</a> ou un passage de ton choix.</p>
 <p><strong>2 · Méditer</strong><br>Comment appliquer cette pensée à mon activité ?</p>
 <p><strong>3 · Prier</strong><br>Prends un moment pour parler à Jéhovah.</p>
 <label for="syn-intent"><strong>4 · Choisir un objectif</strong></label>
 <input id="syn-intent" autocomplete="off" maxlength="160" placeholder="Expliquer la FFT avec mes mots">
 <button type="button">Commencer · 25 min</button>
 <button type="button">Continuer sans minuteur</button>
 <button type="button">Passer cette préparation</button>`;
 const bar=document.createElement('section');
 bar.id='syn-focus';
 bar.innerHTML='<button type="button">Préparer ma séance</button><span style="flex:1;min-width:110px"></span><time></time><button type="button" hidden>Terminer</button>';
 page.prepend(bar);document.body.append(dialog);
 const [prepare,stop]=bar.querySelectorAll('button'), label=bar.querySelector('span'),clock=bar.querySelector('time'),input=dialog.querySelector('input');
 const [begin,free,skip]=dialog.querySelectorAll('button');
 let prepared=false,timer,active=false,pending=null,replay=null;
 function reset(){
  prepared=false;clearInterval(timer);active=false;stop.hidden=true;clock.textContent=label.textContent=input.value='';pending=null;
 }
 function show(action=null){
  if(dialog.open)return;
  pending=action;dialog.showModal();dialog.scrollTop=0;
 }
 function finish(timed,pass=false){
  const action=pending;pending=null;dialog.close();
  if(!pass){
   const goal=input.value.trim();reset();prepared=!action;active=true;stop.hidden=false;label.textContent=goal||'Séance en cours';
   if(timed){
    const end=Date.now()+1500000;
    const tick=()=>{
     const left=Math.max(0,Math.ceil((end-Date.now())/1000));
     clock.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
     if(!left){prepared=false;clearInterval(timer);active=false;clock.textContent='Pause de 5 min';}
    };
    timer=setInterval(tick,1000);tick();
   }
  }
  if(action?.isConnected){replay=action;try{action.click()}finally{replay=null}}
 }
 prepare.onclick=()=>show();stop.onclick=reset;
 begin.onclick=()=>finish(true);free.onclick=()=>finish(false);skip.onclick=()=>finish(false,true);
 dialog.oncancel=()=>{pending=null};
 window.addEventListener('secondbrain:auth-change',()=>{dialog.close();reset()});
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('button');
  if(!b||b===replay||bar.contains(b))return;
  if(b.matches('.tab[data-page="learning"]')){
   requestAnimationFrame(()=>{if(!active&&page.classList.contains('active'))show()});return;
  }
  if(!page.contains(b))return;
  const title=b.textContent.trim().replace(/^[^a-zÀ-ÿ]+/i,'');
  if(/^(nouveau sujet|nouvelle activité|nouvelle séance|utiliser ce sujet|commencer|démarrer|lancer (la séance|l.exercice|le quiz))/i.test(title)){
   if(prepared){prepared=false;return}
   e.preventDefault();e.stopImmediatePropagation();show(b);
  }
 },true);
 if(page.classList.contains('active'))show();
}
function synStudyInstall(){
 if(window!==window.top)return;
 synStudyPause();
 const checkAccount=()=>{
  if(synStudio&&synStudio.scope!==ProjectCore.scope()){
   synStudio.frame.suspend?.();synStudio.box.remove();synStudio=null;
   synStudioNode=synStudyLink=null;syncBubbleMusic();
  }
  if(document.getElementById('page-learning')?.classList.contains('active'))synStudyPaint();
 };
 window.addEventListener('secondbrain:auth-change',checkAccount);
 document.addEventListener('click',e=>{
  const dest=e.target.closest?.('button.tab[data-page]')?.dataset.page;
  if(!dest)return;
  if(dest==='learning')requestAnimationFrame(synStudyPaint);
  else if(synStudyLink){synStudyLink=null;synStudioNode=null;requestAnimationFrame(()=>syncBubbleMusic())}
 },true);
 window.addEventListener('storage',checkAccount);
}

function synDecemberStudy(){
 const page=document.getElementById('page-schedule');
 if(!page||page.querySelector('#cross-study'))return;
 const end=Date.parse('2026-12-22T00:00:00-05:00');
 if(Date.now()<end-86400000||Date.now()>=end)return;
 const lessons=[
 ['Face à la tentation','Genèse 3:1-6 · Genèse 39:7-12','Matthieu 4:1-11 · Jacques 1:13-15','Dans les Conférences, Cassien compare l’esprit à un moulin. Que choisit-on de lui donner à moudre ?','Quelle différence vois-tu entre la réaction d’Ève et celle de Joseph ?','Comment Jésus répond-il à chaque proposition ?','Quel geste pourrais-tu préparer pour changer de direction à temps ?'],
 ['Solitude et compagnie','1 Rois 19:1-18 · Psaume 25:16','Luc 5:15-16 · Marc 6:30-32 · Hébreux 10:24-25','Dans Nouvelles semences de contemplation, Merton examine les raisons de chercher la solitude.','De quoi Élie a-t-il besoin avant de poursuivre sa route ?','Quand Jésus se retire-t-il seul et quand invite-t-il ses amis à se reposer avec lui ?','Ce soir, quel moment de calme ou de compagnie te ferait du bien ?'],
 ['Repentir et pardon','Psaume 51:1-12 · Isaïe 55:6-7','Luc 15:11-24 · 2 Corinthiens 7:9-11 · 1 Jean 2:1-2','Dans La Sagesse du désert, le panier percé de Moïse rappelle aux anciens leurs propres fautes avant de juger un frère.','Que demande David à Jéhovah au verset 10 ?','Quel geste du père dans la parabole de Jésus éclaire le retour de son fils ?','Quel changement concret peux-tu choisir avec douceur ?'],
 ['Maîtrise de soi','Proverbes 4:23 · Daniel 6:10','Matthieu 26:40-41 · Galates 5:22-23 · Philippiens 4:8 · Révélation 2:10','Benoît propose un rythme de vie régulier. Dans les Apophtegmes, Poemen illustre par le vent les pensées qui surgissent.','Que t’apprend la régularité de Daniel ?','Comment Jésus tient-il compte de la fatigue de ses disciples ?','Quelle habitude simple veux-tu essayer ce soir pour orienter ton attention ?'],
 ['Bilan et prière','Psaume 103:13-14','Philippiens 4:6-7','Relis le passage qui t’a le plus touché.','Quelle qualité de Jéhovah as-tu remarquée ?','Quelle action veux-tu retenir pour ce soir ?','Que souhaites-tu confier à Jéhovah dans ta prière ?']
 ];
 const original=document.createDocumentFragment();
 while(page.firstChild)original.append(page.firstChild);
 const card=document.createElement('article');
 card.id='cross-study';
 card.style.cssText='grid-column:1/-1;box-sizing:border-box;width:100%;max-width:720px;margin:auto;padding:clamp(16px,4vw,32px);background:#102335;color:#eff9ff;border-radius:20px;line-height:1.6;overflow-wrap:anywhere';
 page.append(card);
 let i=0;
 function paint(){
 const k=Math.floor(i/3),l=lessons[k];
 card.innerHTML=`<b style="color:#98efdb">21 DÉCEMBRE · ÉTUDE BIBLIQUE</b>
 <h2 style="color:white;margin:8px 0">${l[0]}</h2>
 <div>Étape ${k+1}/5 · ${k===4?'10 min':'25 min puis 5 min de pause'} · À ton rythme</div>
 <progress style="width:100%;accent-color:#98efdb" max="15" value="${i+1}"></progress>
 <p style="color:white"><b>Lectures croisées</b><br>${l[1]}<br>${l[2]}</p>
 <p style="color:#b9d7e6">${l[3]}</p>
 <div aria-live="polite" style="background:#18384a;padding:16px;border-radius:14px;margin:16px 0"><small>Question ${i%3+1}/3</small><br><strong style="color:white">${l[i%3+4]}</strong></div>
 <div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button">Retour</button><button type="button">${i===14?'Terminer':i%3===2?'Après la pause →':'Question suivante →'}</button></div>`;
 const [prev,next]=card.querySelectorAll('button');
 for(const b of [prev,next])b.style.cssText='min-height:44px;background:#98efdb;color:#092331;border:0;padding:10px 16px;border-radius:12px;font-weight:bold';
 const modes=[
 ['Étudier avec ChatGPT','Explique brièvement le contexte des passages et leur lien. Pose ensuite la question indiquée sans donner la réponse.'],
 ['Approfondir','Cherche deux passages complémentaires dans des livres différents. Explique le lien et les limites de la comparaison avec les lectures proposées. Termine par une question d’application.'],
 ['Tester mes connaissances','Propose un quiz progressif de trois questions sur ces lectures, une à la fois. Attends ma réponse avant chaque correction et cite le verset pertinent. Ne révèle pas les réponses à l’avance.']
 ];
 const toolsBox=document.createElement('div');
 toolsBox.style.cssText='margin-top:18px;display:grid;gap:9px;min-width:0';
 const tip=document.createElement('small');
 tip.textContent='Chaque lien ouvre ChatGPT avec la consigne et les références de cette question. Si la conversation est vide, copie la consigne ci-dessous et colle-la dans ChatGPT.';
 const details=document.createElement('details');
 const summary=document.createElement('summary');
 summary.textContent='Voir et copier la consigne';
 const field=document.createElement('textarea');
 field.readOnly=true;field.rows=6;field.setAttribute('aria-label','Consigne pour ChatGPT');
 field.style.cssText='width:100%;box-sizing:border-box;background:#fff;color:#102335;font-size:16px';
 const copy=document.createElement('button');
 copy.type='button';copy.textContent='Copier la consigne';
 copy.style.cssText=next.style.cssText;
 const status=document.createElement('div');
 status.setAttribute('role','status');
 const select=document.createElement('select');
 select.setAttribute('aria-label','Mode d’étude');
 select.style.cssText='width:100%;min-height:44px;background:white;color:#102335;font-size:16px';
 const prompts=modes.map((m,index)=>{
 const prompt=['Guide-moi en français simple dans cette étude biblique. Privilégie la Traduction du monde nouveau sur jw.org. Distingue le texte biblique, son interprétation et les pistes pratiques. Ne suppose rien sur ma vie.',
 'Thème : '+l[0], 'Lectures : '+l[1]+' · '+l[2], 'Piste de réflexion : '+l[3], 'Question : '+l[i%3+4],m[1],'Une seule question à la fois. Attends ma réponse.'].join('\n');
 const link=document.createElement('a');
 link.textContent=m[0];link.href='https://chatgpt.com/?q='+encodeURIComponent(prompt);
 link.target='_blank';link.rel='noopener noreferrer';
 link.style.cssText='display:block;text-align:center;padding:12px;border:1px solid #98efdb;border-radius:12px;color:#98efdb;font-weight:bold';
 link.onclick=()=>{select.selectedIndex=index;select.onchange()};
 toolsBox.append(link);
 const option=document.createElement('option');option.textContent=m[0];select.append(option);
 return prompt;
 });
 select.onchange=()=>{field.value=prompts[select.selectedIndex];status.textContent=''};
 select.onchange();
 copy.onclick=async()=>{
 try{await navigator.clipboard.writeText(field.value);status.textContent='Consigne copiée.'}
 catch{field.focus();field.select();status.textContent='Utilise la commande Copier de ton appareil.'}
 };
 details.append(summary,select,field,copy,status);
 toolsBox.append(tip,details);card.append(toolsBox);
 prev.disabled=!i;prev.style.opacity=i?1:.4;
 prev.onclick=()=>{i--;paint()};
 next.onclick=()=>{
 if(i<14){i++;paint();return}
 card.innerHTML='<h2 style="color:white">Étude terminée</h2><p style="color:white">Prends un moment pour te reposer.</p><button type="button">Relire les passages</button>';
 card.querySelector('button').onclick=()=>{i=0;paint()};
 };
 }
 paint();
 function restore(){
 if(Date.now()<end)return;
 card.replaceWith(original);
 document.removeEventListener('visibilitychange',restore);
 }
 setTimeout(restore,end-Date.now()+100);
 document.addEventListener('visibilitychange',restore);
}
