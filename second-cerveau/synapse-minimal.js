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
 try{
  const cloud=window.SecondBrainCloudV52;
  if(cloud?.hasOtherAccountData?.()||cloud?.isRestorePending?.()){
   msg('Vérifie ton compte ou termine la restauration avant d’ouvrir la carte VR.');return;
  }
 }catch{msg('Vérifie ton compte Synapse avant d’ouvrir la carte VR.');return}
 location.assign('./mes-projets.html?v=26#carte');
}
function synLabOpenBubble(){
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
 if(location.hash!=='#synapse-lab')return;
 document.querySelector('.tab[data-page="synapse"]')?.click();
 requestAnimationFrame(()=>{
  if(!page.classList.contains('active')||location.hash!=='#synapse-lab')return;
  const target=graph.nodes.find(n=>!n.center&&academyIsEngineering(n.label))||graph.nodes.find(synLabMatches);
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
 synMinimalButton(quick,'Mes projets',()=>location.assign('./mes-projets.html'));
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
 controls.prepend(top);
 const style=document.createElement('style');style.id='syn-minimal-v1-css';style.textContent=
 '#page-synapse .syn-minimal{min-width:0;margin:0 0 9px;padding:10px 8px 2px;color:#edf3ff}'+
 '#page-synapse .syn-min-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}'+
 '#page-synapse .syn-min-heading h2{font-size:clamp(20px,4vw,28px);margin:0;letter-spacing:.06em}'+
 '#page-synapse .syn-min-purpose{font-size:12px;line-height:1.35;margin:4px 0 0;color:#d9c7a0}'+
 '#page-synapse .syn-min-level{flex-shrink:0;border-radius:12px;border:1px solid #53698d;background:#1b2d48;color:#e2edff;padding:8px 10px;font-size:13px}'+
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
 window.addEventListener('hashchange',synLabOpenBubble);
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
  lab.href='./mes-projets.html';lab.dataset.synLab='1';
  lab.style.cssText='display:block;margin:10px 0;clear:both;border:1px solid #387b76;background:#133637;color:#88f2d3;border-radius:12px;padding:11px 14px;text-decoration:none;font-size:15px';
  synMinimalEl('strong','Mes projets →',lab);
  const info=synMinimalEl('small','Synapse VR 2D · Voix et clavier',lab);
  info.style.cssText='display:block;margin-top:3px;color:#c6e5ea;font-size:12px';
  title.after(lab);
  if(academyIsEngineering(n.label)){
   const mission=synMinimalEl('a',null,null);
   mission.href='./mes-projets.html?v=26#missions';mission.dataset.deskMission='1';
   mission.style.cssText=lab.style.cssText+';background:#252944;border-color:#665595;color:#dfd5ff';
   synMinimalEl('strong','Missions Software & DevOps →',mission);
   const info=synMinimalEl('small',null,mission);
   info.style.cssText='display:block;margin-top:3px;color:#e5ddff;font-size:12px';
   const paint=()=>{
    const {cards,total}=MissionCore.summary();
    info.textContent=cards.length?total+' XP locaux · '+cards.map(c=>c.name+' ('+c.ref+')').join(' · '):'Synapse VR 2D · 11 étapes chronométrées';
   };
   mission.refreshScore=paint;paint();title.after(mission);
  }
 }
}
