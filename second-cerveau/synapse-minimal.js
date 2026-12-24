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
 synDecemberStudy();synStudyHistoryLink();synStudyInstall();window.addEventListener('hashchange',synLabOpenBubble);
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
  const wel=synMinimalEl('button','Welson · Caméra ECE / VR');
  wel.type='button';wel.style.cssText=lab.style.cssText;lab.after(wel);
  wel.onclick=ev=>{
    ev.stopPropagation();
    const d=document.createElement('dialog'),fr=document.createElement('iframe');
    d.style.cssText='padding:0;border:0;width:100vw;height:100dvh;max-width:100vw;max-height:100dvh';
    fr.style.cssText='width:100%;height:100%;border:0;display:block';fr.title='Welson ECE';fr.allow='camera; microphone; fullscreen';fr.srcdoc=decodeURIComponent("%3C!doctype%20html%3E%3Chtml%20lang%3Dfr%3E%3Cmeta%20charset%3Dutf-8%3E%3Cmeta%20name%3Dviewport%20content%3D%22width%3Ddevice-width%2Cinitial-scale%3D1%22%3E%3Ctitle%3EWelson%20%C2%B7%20Synapse%20Lab%20ECE%3C%2Ftitle%3E%0A%3Cstyle%3E%0A*%7Bbox-sizing%3Aborder-box%7Dbody%7Bbackground%3A%23f3efe6%3Bcolor%3A%23283b34%3Bfont%3A16px%2F1.5%20system-ui%3Bmargin%3Aauto%3Bmax-width%3A860px%3Bpadding%3A16px%7Dheader%2Cnav%7Bdisplay%3Aflex%3Balign-items%3Acenter%3Bjustify-content%3Aspace-between%3Bgap%3A8px%3Bflex-wrap%3Awrap%7Dsmall%2Csummary%7Bfont-size%3A14px%7Dh1%7Bfont%3A38px%20Georgia%3Bmargin%3A10px%200%7Dbutton%2Cinput%2Cselect%7Bfont%3Ainherit%3Bborder%3A1px%20solid%20%23cdc8b9%3Bpadding%3A11px%3Bborder-radius%3A14px%3Bbackground%3A%23fffdf7%3Bcolor%3Ainherit%3Bmax-width%3A100%25%7Dbutton%2Csummary%7Bcursor%3Apointer%7Dbutton%3Adisabled%7Bopacity%3A.5%7D.on%7Bbackground%3A%23185749%3Bcolor%3Awhite%7Dsection%2Cdetails%7Bbackground%3A%23fffdf8%3Bborder-radius%3A20px%3Bpadding%3A16px%3Bmargin%3A14px%200%7Dfigure%7Bmargin%3A0%3Bbackground%3A%231c322e%3Bborder-radius%3A16px%3Bposition%3Arelative%3Boverflow%3Ahidden%3Bcolor%3Awhite%3Btext-align%3Acenter%7Dvideo%2Ccanvas%7Bwidth%3A100%25%3Bmax-height%3A48vh%3Bobject-fit%3Acontain%3Bvertical-align%3Amiddle%7D%23hint%7Bpadding%3A34px%208px%7Dnav%7Bjustify-content%3Astart%3Bmargin%3A10px%200%7Dform%7Bdisplay%3Aflex%3Bgap%3A6px%7Dinput%5Btype%3Dtext%5D%7Bmin-width%3A0%3Bflex%3A1%7D%23answer%7Bwhite-space%3Apre-wrap%3Boverflow-wrap%3Aanywhere%7Da%7Bcolor%3A%23146251%7D%23refs%20a%7Bdisplay%3Ablock%3Bmargin%3A9px%200%7D%23status%7Bcolor%3A%23805020%7D%23search%7Bwidth%3A100%25%7Dsummary%7Bfont-weight%3A600%7D%0A%3C%2Fstyle%3E%0A%3Cheader%3E%3Cdiv%3E%3Csmall%3ESYNAPSE%E3%80%80%2F%E3%80%80LAB%20ECE%3C%2Fsmall%3E%3Ch1%3EWelson%3C%2Fh1%3E%3C%2Fdiv%3E%3Cselect%20id%3D%22level%22%20aria-label%3D%22Pr%C3%A9cision%22%3E%3Coption%3EExplication%20simple%3C%2Foption%3E%3Coption%3EAnalyse%20technique%3C%2Foption%3E%3C%2Fselect%3E%3C%2Fheader%3E%0A%3Cfigure%3E%3Cdiv%20id%3D%22hint%22%3ECam%C3%A9ra%20%C3%A9teinte%3C%2Fdiv%3E%3Cvideo%20playsinline%20muted%20autoplay%20hidden%3E%3C%2Fvideo%3E%3Ccanvas%20hidden%3E%3C%2Fcanvas%3E%3C%2Ffigure%3E%3Cdiv%20id%3D%22slot%22%3E%3C%2Fdiv%3E%0A%3Cnav%3E%3Cbutton%20id%3D%22cam%22%3EOuvrir%20la%20cam%C3%A9ra%3C%2Fbutton%3E%3Cbutton%20id%3D%22snap%22%20disabled%3ECapturer%3C%2Fbutton%3E%3Cbutton%20id%3D%22clear%22%20hidden%3EEffacer%20la%20photo%3C%2Fbutton%3E%3Cbutton%20id%3D%22pick%22%3EImporter%20une%20photo%3C%2Fbutton%3E%3Cinput%20hidden%20type%3Dfile%20accept%3D%22image%2F*%22%20id%3D%22file%22%3E%3C%2Fnav%3E%0A%3Csmall%20id%3D%22status%22%20role%3Dstatus%3E%3C%2Fsmall%3E%0A%3Csection%3E%3Cstrong%20id%3D%22mode%22%3ERecherche%20locale%20%C2%B7%2077%20cours%3C%2Fstrong%3E%0A%3Cp%20id%3D%22answer%22%20aria-live%3Dpolite%3EQuel%20composant%20ou%20probl%C3%A8me%20veux-tu%20comprendre%20%3F%20Indique%20la%20r%C3%A9f%C3%A9rence%20visible%20et%20ce%20que%20tu%20observes.%3C%2Fp%3E%0A%3Cdiv%20id%3D%22refs%22%3E%3C%2Fdiv%3E%0A%3Cform%3E%3Cinput%20type%3Dtext%20aria-label%3D%22Question%22%20id%3D%22question%22%20placeholder%3D%22Ex.%20capteur%20de%20pression%22%3E%3Cbutton%20class%3Don%3EEnvoyer%3C%2Fbutton%3E%3C%2Fform%3E%0A%3Cnav%3E%3Cbutton%20id%3D%22mic%22%3EDicter%3C%2Fbutton%3E%3Cbutton%20id%3D%22read%22%3ELire%20la%20r%C3%A9ponse%3C%2Fbutton%3E%3Cbutton%20id%3D%22stop%22%3ESilence%3C%2Fbutton%3E%3C%2Fnav%3E%0A%3Cdiv%20hidden%3E%3Clabel%3E%3Cinput%20type%3Dcheckbox%20id%3D%22cloud%22%20disabled%3E%20Utiliser%20l%E2%80%99IA%20distante%3C%2Flabel%3E%3Cbr%3E%3Clabel%3E%3Cinput%20type%3Dcheckbox%20id%3D%22attach%22%20disabled%3E%20Joindre%20la%20photo%20%C3%A0%20cette%20demande%3C%2Flabel%3E%0A%3Cp%3E%3Csmall%20id%3D%22privacy%22%3ESans%20serveur%20configur%C3%A9%2C%20Welson%20recherche%20uniquement%20dans%20les%20th%C3%A8mes%20des%20cours.%20Aucune%20analyse%20d%E2%80%99image%20locale.%3C%2Fsmall%3E%3C%2Fp%3E%3C%2Fdiv%3E%0A%3Csmall%3ENe%20manipule%20pas%20d%E2%80%99%C3%A9quipement%20sous%20tension%20sur%20la%20base%20d%E2%80%99une%20r%C3%A9ponse.%20Ne%20partage%20aucune%20image%20confidentielle.%3C%2Fsmall%3E%3C%2Fsection%3E%0A%3Cdetails%3E%3Csummary%3ECommandes%20vocales%20et%20confidentialit%C3%A9%3C%2Fsummary%3E%3Cp%3ETouche%20Dicter%20avant%20chaque%20commande.%20Dis%20%C2%AB%20ouvre%20la%20cam%C3%A9ra%20%C2%BB%2C%20%C2%AB%20capture%20%C2%BB%2C%20%C2%AB%20efface%20la%20photo%20%C2%BB%2C%20%C2%AB%20ferme%20la%20cam%C3%A9ra%20%C2%BB%2C%20%C2%AB%20lis%20la%20r%C3%A9ponse%20%C2%BB%20ou%20pose%20une%20question.%20Le%20navigateur%20peut%20transmettre%20ta%20voix%20%C3%A0%20son%20service%20de%20reconnaissance.%20Les%20images%20sont%20trait%C3%A9es%20localement.%3C%2Fp%3E%3C%2Fdetails%3E%0A%3Cdetails%3E%3Csummary%3EConsulter%20les%2077%20cours%3C%2Fsummary%3E%3Cinput%20id%3D%22search%22%20placeholder%3D%22Th%C3%A8me%20ou%20code%20ECEA%22%3E%3Cdiv%20id%3D%22catalog%22%3E%3C%2Fdiv%3E%3C%2Fdetails%3E%0A%3Cscript%3E%0Aconst%20courses%3D%5B%5B%225305%22%2C%20%22Linux%20System%20Programming%20and%20Introduction%20to%20Buildroot%20%22%2C%20%22Advanced%20Embedded%20Linux%20Development%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fembedded-systems%2Fecea-5305-linux-system%22%2C%20%5B%22Linux%20System%20Programming%20Toolchains%22%2C%20%22File%20IO%2C%20Process%20Management%2C%20Basics%22%2C%20%22Threads%20Multithreading%2C%20Introduction%20Buildroot%22%2C%20%22Time%20Sockets%22%5D%5D%2C%20%5B%225306%22%2C%20%22Linux%20Kernel%20Programming%20and%20Introduction%20to%20Yocto%20%22%2C%20%22Advanced%20Embedded%20Linux%20Development%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fembedded-systems%2Fecea-5306-linux-kernel%22%2C%20%5B%22Device%20Drivers%20Yocto%22%2C%20%22Linux%20Character%20Drivers%20Debugging%22%2C%20%22Concurrency%20Linux%20Kernel%22%2C%20%22Kernel%20sleeping%20ioctl%22%5D%5D%2C%20%5B%225307%22%2C%20%22Embedded%20System%20Topics%20and%20Project%20%22%2C%20%22Advanced%20Embedded%20Linux%20Development%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fembedded-systems%2Fecea-5307-embedded-system%22%2C%20%5B%22Final%20Project%20Overview%20Agile%20Scrum%22%2C%20%22Final%20Project%20Sprint%201%2C%20Device%22%2C%20%22Final%20Project%20Sprint%202%2C%20Development%22%2C%20%22Final%20Project%20Sprint%203%20Demo%2C%22%5D%5D%2C%20%5B%225315%22%2C%20%22Concept%20and%20Practices%20%22%2C%20%22Real-Time%20Embedded%20Systems%5Cu00a0Specialization%20(3%20credits)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5315-concept-and-practices%22%2C%20%5B%22Exploration%20RT%20Challenges%20Concepts%22%2C%20%22Quality%20Service%20Theory%20from%20Best%22%2C%20%22Scheduling%20Concept%20Real-Time%20Services%22%2C%20%22Overview%20Real-time%20hardware%20architectures%20software%22%5D%5D%2C%20%5B%225316%22%2C%20%22Theory%20and%20Analysis%20%22%2C%20%22Real-Time%20Embedded%20Systems%5Cu00a0Specialization%20(3%20credits)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5316-theory-and-analysis%22%2C%20%5B%22Real-Time%20Scheduling%20Rate%20Monotonic%20Least%22%2C%20%22Service%20Design%20Feasibility%20Analysis%20Practice%22%2C%20%22Dynamic%20priority%20Earliest%20Deadline%20First%22%2C%20%22Synchronization%20Bounded%20vs.%20Unbounded%20Blocking%22%5D%5D%2C%20%5B%225317%22%2C%20%22Mission-Critical%2C%20SW%20Applications%20%22%2C%20%22Real-Time%20Embedded%20Systems%5Cu00a0Specialization%20(3%20credits)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5317-mission-critical-sw-applications%22%2C%20%5B%22Device%20I%2FO%20interfaces%20Drivers%20Real-time%22%2C%20%22Fault%20Tolerant%20Memory%20Storage%20Mission%22%2C%20%22Solving%20performance%20reliability%20defects%20real-time%22%2C%20%22Difference%20between%20high%20availability%20high%22%5D%5D%2C%20%5B%225318%22%2C%20%22Real-Time%20Embedded%20Systems%20Project%20%22%2C%20%22Real-Time%20Embedded%20Systems%5Cu00a0Specialization%20(3%20credits)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5318-real-time-embedded-systems-project%22%2C%20%5B%22RTES%20Project%20Goals%20Objectives%22%2C%20%22Completion%20RTES%20Project%20Preliminary%22%2C%20%22Timing%20Analysis%20%5Cu2014%20Comparison%22%2C%20%22Methods%20System%20Verification%20Validation%22%2C%20%22Final%20Project%20Review%20Presentation%22%5D%5D%2C%20%5B%225340%22%2C%20%22Sensors%20and%20Sensor%20Circuit%20Design%20%22%2C%20%22Embedding%5Cu00a0Sensors%20and%20Motors%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5340-sensor-and-sensor-circuit-design%22%2C%20%5B%22Thermal%20Sensors%22%2C%20%22Sensor%20Development%20Kit%20Prototyping%22%2C%20%22Rotary%20Flow%20Sensors%22%2C%20%22Amplifiers%20Sensor%20Noise%22%2C%20%22Course%20Project%22%5D%5D%2C%20%5B%225341%22%2C%20%22Motors%20and%20Motor%20Control%20Circuits%20%22%2C%20%22Embedding%5Cu00a0Sensors%20and%20Motors%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5341-motors-and-motor-control-circuits%22%2C%20%5B%22AC%20Motor%20Design%22%2C%20%22AC%20Motor%20Control%22%2C%20%22DC%20Motors%22%2C%20%22DC%20Motor%20Control%20Stepper%22%2C%20%22Course%20Project%22%5D%5D%2C%20%5B%225342%22%2C%20%22Pressure%2C%20Force%2C%20Motion%2C%20and%20Humidity%20Sensors%20%22%2C%20%22Embedding%5Cu00a0Sensors%20and%20Motors%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5342-pressure-force-motion-and-humidity-sensors%22%2C%20%5B%22Pressure%20Sensors%22%2C%20%22Force%20Strain%20Sensors%20Touch%22%2C%20%22Position%2C%20Acceleration%2C%20Velocity%20Sensors%22%2C%20%22Motion%2C%20Distance%2C%20Humitidy%20Sensors%22%2C%20%22Course%20Project%22%5D%5D%2C%20%5B%225343%22%2C%20%22Sensor%20Manufacturing%20and%20Process%20Control%20%22%2C%20%22Embedding%5Cu00a0Sensors%20and%20Motors%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5343-sensor-manufacturing-and-process-control%22%2C%20%5B%22Process%20Control%22%2C%20%22Sensor%20Characterization%22%2C%20%22Advanced%20Sensors%22%2C%20%22Sensor%20Manufacturing%22%2C%20%22Course%20Projects%22%5D%5D%2C%20%5B%225346%22%2C%20%22User%20Experience%20Interface%5Cu00a0Design%20for%20Embedded%20Systems%20%22%2C%20%22Embedded%20Interface%20Design%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5346-user-experience-interface-design-embedded%22%2C%20%5B%22UX%20UI%22%2C%20%22UX%20Analysis%20Planning%22%2C%20%22UX%20Research%22%2C%20%22UX%20Design%22%2C%20%22UX%20Verification%20Validation%22%5D%5D%2C%20%5B%225347%22%2C%20%22Rapid%20Prototyping%20of%20Embedded%20Interface%20Designs%20%22%2C%20%22Embedded%20Interface%20Design%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5347-rapid-prototyping-embedded-interface-designs%22%2C%20%5B%22Rapid%20Prototyping%22%2C%20%22Prototyping%20Device%20UIs%22%2C%20%22Prototyping%20Embedded%20Devices%22%2C%20%22Design%20IoT%20Devices%22%5D%5D%2C%20%5B%225348%22%2C%20%22M2M%20and%20IoT%20Interface%20Design%20and%20Protocols%20%22%2C%20%22Embedded%20Interface%20Design%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5345-m2m-and-iot-interface-design-and-protocols%22%2C%20%5B%22M2M%20%26%20IoT%22%2C%20%22Cloud%20IoT%22%2C%20%22Communications%20Protocols%22%2C%20%22Other%20Cloud%20IoT%20Elements%22%5D%5D%2C%20%5B%225349%22%2C%20%22Electric%20Vehicle%20Sensors%20%22%2C%20%22Sensors%20for%20a%20Carbon%20Free%20World%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fembedded-systems%2Fecea-5349-electric-vehicle%22%2C%20%5B%22Electric%20Vehicles%20Work%22%2C%20%22Major%20Electrical%20Components%22%2C%20%22Battery%20Charging%20Measurement%22%2C%20%22Sensors%20Critical%20EV%20Performance%22%5D%5D%2C%20%5B%225350%22%2C%20%22Wind%20Turbine%20Sensors%20%22%2C%20%22Sensors%20for%20a%20Carbon%20Free%20World%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fcomputer-engineering-embedded-systems%2Fecea-5350%22%2C%20%5B%22Wind%20Turbines%20Work%22%2C%20%22Electromechanical%20Components%22%2C%20%22Power%20Generation%20Monitoring%22%2C%20%22Sensors%20Critical%20Wind%20Turbine%20Efficiency%22%5D%5D%2C%20%5B%225351%22%2C%20%22Solar%20Power%20Sensors%20%22%2C%20%22Sensors%20for%20a%20Carbon%20Free%20World%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fembedded-systems%2Fecea-5351-solar-power-sensors%22%2C%20%5B%22Solar%20Panels%20Work%22%2C%20%22Solar%20Electronic%20Components%22%2C%20%22Power%20Generation%22%2C%20%22Sensors%20Critical%20Solar%20Farm%20Efficiency%22%5D%5D%2C%20%5B%225360%22%2C%20%22Introduction%20to%20FPGA%20Design%20for%20Embedded%20Systems%20%22%2C%20%22FPGA%20Design%20for%20Embedded%20Systems%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5360-introduction-fpga-design-embedded-systems%22%2C%20%5B%22What's%20this%20programmable%20logic%20stuff%22%2C%20%22FPGA%20Architectures%3A%20SRAM%2C%20FLASH%2C%20Anti-fuse%22%2C%20%22Programmable%20logic%20design%20using%20schematic%22%5D%5D%2C%20%5B%225361%22%2C%20%22Hardware%20Description%20Languages%20for%20FPGA%20Design%20(0.8%5Cu00a0credits)%22%2C%20%22FPGA%20Design%20for%20Embedded%20Systems%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5361-hardware-description-languages-fpga-design%22%2C%20%5B%22Basics%20VHDL%22%2C%20%22VHDL%20Logic%20Design%20Techniques%22%2C%20%22Basics%20Verilog%22%2C%20%22Verilog%20System%20Verilog%20Design%20Techniques%22%5D%5D%2C%20%5B%225362%22%2C%20%22FPGA%20Softcore%20Processors%20and%20IP%20Acquisition%20%22%2C%20%22FPGA%20Design%20for%20Embedded%20Systems%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5362-fpga-softcore-processors-and-ip-acquisition%22%2C%20%5B%22Softcore%20Processor%20Development%20Flow%22%2C%20%22Writing%20Software%20Softcore%20Processors%22%2C%20%22IP%20Acquisition%20Integration%22%2C%20%22Introducing%20ModelSim%20Simulation%20Verification%22%5D%5D%2C%20%5B%225363%22%2C%20%22Building%20FPGA%20Projects%20(0.6%5Cu00a0credits)%22%2C%20%22FPGA%20Design%20for%20Embedded%20Systems%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5363-fpga-capstone-building-fpga-projects%22%2C%20%5B%22Hands%20on%3A%20Altera%20MAX10%20Hardware%22%2C%20%22Develop%20Mixed%20Signal%20System%22%2C%20%22Create%20System%20on%20Chip%20NIOS%22%2C%20%22Software%20System%20on%20Chip%22%5D%5D%2C%20%5B%225370%22%2C%20%22Network%20Systems%20Foundations%20%22%2C%20%22Network%20Systems%3A%20Principles%20and%20Practice%20(Linux%20and%20Cloud%20Networking)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fcomputer-engineering-embedded-systems%2Fecea-5370%22%2C%20%5B%22Link%20Layer%22%2C%20%22Network%20Layer%22%2C%20%22Transport%20Layer%22%2C%20%22Application%20Layer%22%2C%20%22Network%20Security%22%5D%5D%2C%20%5B%225371%22%2C%20%22Network%20Principles%20in%20Practice%3A%20Linux%20Networking%20%22%2C%20%22Network%20Systems%3A%20Principles%20and%20Practice%20(Linux%20and%20Cloud%20Networking)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fcomputer-engineering-embedded-systems%2Fecea-5371%22%2C%20%5B%22Linux%20Networking%22%2C%20%22IP%20Layer%20Linux%20Networking%22%2C%20%22Creating%20Gateway%20Linux%22%2C%20%22Virtual%20Networking%20Linux%22%2C%20%22Kubernetes%20Networking%20Linux%22%5D%5D%2C%20%5B%225372%22%2C%20%22Network%20Principles%20in%20Practice%3A%20Cloud%20Networking%20%22%2C%20%22Network%20Systems%3A%20Principles%20and%20Practice%20(Linux%20and%20Cloud%20Networking)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fcomputer-engineering-embedded-systems%2Fecea-5372%22%2C%20%5B%22Cloud%20Background%22%2C%20%22Understanding%20Creating%20VPCs%22%2C%20%22Wide%20Area%20Network%20(WAN)%22%2C%20%22Network%20Services%22%2C%20%22Hybrid%20Networks%22%5D%5D%2C%20%5B%225375%22%2C%20%22Microcontrollers%3A%20Basic%20Architecture%20and%20Design%20%22%2C%20%22MCU%20Architecture%2C%20Design%20Optimization%20and%20AI%20at%20the%20Edge%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ece-coursera%2Fcurriculum%2Fcomputer-engineering-embedded-systems%2Fecea-5375-microcontrollers-basic-architecture-and-design%22%2C%20%5B%22MCU%20Background%20Analysis%22%2C%20%22MCU%20Components%22%2C%20%22MCU%20Power%20Control%20Timing%22%2C%20%22MCU%20Processors%22%2C%20%22MCU%20Processor%20Details%22%5D%5D%2C%20%5B%225376%22%2C%20%22Microcontrollers%3A%20Memory%20and%20Peripheral%20Interface%20Design%20%22%2C%20%22MCU%20Architecture%2C%20Design%20Optimization%20and%20AI%20at%20the%20Edge%22%2C%20null%2C%20%5B%5D%5D%2C%20%5B%225377%22%2C%20%22Microcontrollers%3A%20Intelligent%20DMA%20and%20AI%20at%20the%20Edge%20%22%2C%20%22MCU%20Architecture%2C%20Design%20Optimization%20and%20AI%20at%20the%20Edge%22%2C%20null%2C%20%5B%5D%5D%2C%20%5B%225385%22%2C%20%22Industrial%20IoT%20Markets%20and%20Security%20%22%2C%20%22Developing%20Industrial%20Internet%20of%20Things%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5385-industrial-iot-markets-and-security%22%2C%20%5B%22Market%20Overview%2C%20Key%20Skills%22%2C%20%22Platforms%2C%20Software%20Services%22%2C%20%22Top%205%20application%20areas%2C%22%2C%20%22Networking%2C%20wireless%20communication%20providers%22%2C%20%22Security%22%5D%5D%2C%20%5B%225386%22%2C%20%22Project%20Planning%20and%20Machine%20Learning%20%22%2C%20%22Developing%20Industrial%20Internet%20of%20Things%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5386-project-planning-and-machine-learning%22%2C%20%5B%22Project%20Planning%20Staffing%22%2C%20%22Sensors%20File%20Systems%22%2C%20%22Machine%20Learning%22%2C%20%22Big%20Data%20Analytics%22%5D%5D%2C%20%5B%225387%22%2C%20%22Modeling%20and%20Debugging%20Embedded%20Systems%20%22%2C%20%22Developing%20Industrial%20Internet%20of%20Things%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fembedded-systems%2Fecea-5387-modeling-and-debugging-embedded-systems%22%2C%20%5B%22SystemC%2C%20Trimble%20Engineering%20Guest%20Speakers%22%2C%20%22Deep%20Dive%3A%20Automotive%20Transportation%22%2C%20%22Debugging%20Deeply%20Embedded%20Systems%2C%20Lauterbach%22%2C%20%22Promoting%20Technical%20Ideas%2C%20Learning%20from%22%5D%5D%2C%20%5B%225900%22%2C%20%22Introduction%20to%20Modeling%20for%20Formal%20Verification%20%22%2C%20%22Fundamentals%20of%20Model%20Checking%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fcomputer-engineering-embedded-systems%2Fecea-5900%22%2C%20%5B%22Model%20Checking%22%2C%20%22Modeling%22%2C%20%22Modeling%20System%20Composition%22%2C%20%22Final%20Project%22%5D%5D%2C%20%5B%225901%22%2C%20%22Temporal%20Logic%20Model%20Checking%20%22%2C%20%22Fundamentals%20of%20Model%20Checking%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fcomputer-engineering-embedded-systems%2Fecea-5901%22%2C%20%5B%22Linear%20Time%20Properties%22%2C%20%22Linear%20Time%20Logic%22%2C%20%22Computation%20Tree%20Logic%22%2C%20%22Symbolic%20CTL%20Model%20Checking%22%5D%5D%2C%20%5B%225902%22%2C%20%22Model%20Checking%20with%20SAT%20and%20SMT%20%22%2C%20%22Fundamentals%20of%20Model%20Checking%22%2C%20null%2C%20%5B%5D%5D%2C%20%5B%225934%22%2C%20%22Design%20%22%2C%20%22Engineering%20Genetic%20Circuits%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ece-coursera%2Fcurriculum%2Fcourse-list%22%2C%20%5B%5D%5D%2C%20%5B%225935%22%2C%20%22Modeling%20and%20Analysis%20%22%2C%20%22Engineering%20Genetic%20Circuits%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ece-coursera%2Fcurriculum%2Fcourse-list%22%2C%20%5B%5D%5D%2C%20%5B%225936%22%2C%20%22Abstraction%20Methods%20%22%2C%20%22Engineering%20Genetic%20Circuits%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ece-coursera%2Fcurriculum%2Fcourse-list%22%2C%20%5B%5D%5D%2C%20%5B%225600%22%2C%20%22First%20Order%20Optical%20System%20Design%20%22%2C%20%22Optical%20Engineering%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fphotonics-and-optics%2Fecea-5600-first-order-optical-systems-design%22%2C%20%5B%22Geometrical%20Optics%22%2C%20%22Optical%20System%20Design%20OpticStudio%22%2C%20%22First%20Order%20Ray%20Tracing%22%2C%20%22Thick%20Optics%20Mirrors%22%2C%20%22First%20Order%20Ray%20Tracing%22%5D%5D%2C%20%5B%225601%22%2C%20%22Optical%20Efficiency%20and%20Resolution%20%22%2C%20%22Optical%20Engineering%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fphotonics-and-optics%2Fecea-5601-optical-efficiency-and-resolution%22%2C%20%5B%22Geometrical%20Optics%20Gaussian%20Beams%22%2C%20%22Maxwell's%20Equations%22%2C%20%22Impulse%20Responses%20Transfer%20Functions%22%2C%20%22Finite%20Aperture%20Optics%22%2C%20%22Radiometry%22%5D%5D%2C%20%5B%225602%22%2C%20%22Design%20of%20High-Performance%20Optical%20Systems%20%22%2C%20%22Optical%20Engineering%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fphotonics-and-optics%2Fecea-5602-design-high-performance-optical-systems%22%2C%20%5B%22Chromatic%20Aberrations%22%2C%20%22Ray%20Aberrations%22%2C%20%22Field%20Curvature%20Distortion%22%2C%20%22Techniques%20Reduction%20Aberrations%22%2C%20%22Optical%20Components%22%5D%5D%2C%20%5B%225605%22%2C%20%22Light%20Emitting%20Diodes%20and%20Semiconductors%20Lasers%20%22%2C%20%22Active%20Optical%20Devices%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fphotonics-and-optics%2Fecea-5605-light-emitting-diodes-and-semiconductor%22%2C%20%5B%22Semiconductor%20fundamentals%22%2C%20%22Radiative%20recombination%20semiconductors%22%2C%20%22Light%20Emitting%20Diode%22%2C%20%22Fundamentals%20semiconductor%20lasers%22%2C%20%22Semiconductor%20Laser%20Design%22%2C%20%22Advanced%20Semiconductor%20Laser%22%5D%5D%2C%20%5B%225606%22%2C%20%22Nanophotonics%20and%20Detectors%20%22%2C%20%22Active%20Optical%20Devices%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fphotonics-and-optics%2Fecea-5606-nanophotonics-and-detectors%22%2C%20%5B%22Quantum%20Cascade%20Lasers%22%2C%20%22Confined%20photons%22%2C%20%22Photonic%20Detection%22%2C%20%22Metal%20Insulator%20Semiconductor%22%2C%20%22Charge-Coupled%20Devices%20(CCDs)%22%2C%20%22P%2FN%20Junctions%20Avalanche%22%5D%5D%2C%20%5B%225607%22%2C%20%22Displays%20%22%2C%20%22Active%20Optical%20Devices%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fphotonics-and-optics%2Fecea-5607-displays%22%2C%20%5B%22Liquid%20Crystal%20Displays%22%2C%20%22Electroluminescent%20Displays%22%2C%20%22E-ink%2C%20Electrowetting%2C%20%26%20Plasma%20Displays%22%5D%5D%2C%20%5B%225610%22%2C%20%22Foundations%20of%20Quantum%20Mechanics%20%22%2C%20%22Quantum%20Mechanics%20for%20Engineers%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fphotonics-and-optics%2Fecea-5610-foundations%22%2C%20%5B%22Wave-particle%20Duality%20Schr%5Cu00f6dinger%22%2C%20%22One-dimensional%20Potential%20Problems%22%2C%20%22Operators%20Measurements%201%22%2C%20%22Operators%20Measurements%202%22%2C%20%22Time%20Evolution%20Quantum%22%2C%20%22Ensembles%20Identical%20Particles%22%5D%5D%2C%20%5B%225611%22%2C%20%22Theory%20of%20Angular%20Momentum%20%22%2C%20%22Quantum%20Mechanics%20for%20Engineers%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fphotonics-and-optics%2Fecea-5611-theory-angular%22%2C%20%5B%22Orbital%20Angular%20Momentum%20Hydrogen%20Atom%22%2C%20%22Rotation%20Angular%20Momentum%22%2C%20%22General%20Theory%20Angular%20Momentum%22%5D%5D%2C%20%5B%225612%22%2C%20%22Approximation%20Methods%20%22%2C%20%22Quantum%20Mechanics%20for%20Engineers%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fphotonics-and-optics%2Fecea-5612-approximation%22%2C%20%5B%22Time-independent%20Perturbation%20Theory%20part%201%22%2C%20%22Time-dependent%20Perturbation%20Theory%20part%202%22%2C%20%22Other%20Approximation%20Methods%22%5D%5D%2C%20%5B%225630%22%2C%20%22Semiconductor%20Physics%20%22%2C%20%22Semiconductor%20Devices%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fphotonics-and-optics%2Fecea-5630-semiconductor-physics%22%2C%20%5B%22Quantum%20Theory%20Semiconductors%22%2C%20%22Carrier%20Statistics%22%2C%20%22Currents%20Semiconductor%22%2C%20%22Carrier%20Dynamics%22%5D%5D%2C%20%5B%225631%22%2C%20%22Diode%3A%20pn%20Junction%20and%20Metal%20Semiconductor%20Contact%20%22%2C%20%22Semiconductor%20Devices%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fphotonics-and-optics%2Fecea-5631-diode-pn-junction-and-metal-semiconductor%22%2C%20%5B%22PN%20Junction%20at%20Equilibrium%22%2C%20%22PN%20Junction%20Under%20Bias%22%2C%20%22Metal-Semiconductor%20Contact%22%2C%20%22Optoelectronic%20Devices%22%5D%5D%2C%20%5B%225632%22%2C%20%22Transistor%3A%20Field%20Effect%20Transistor%20and%20Bipolar%20Junction%20Transistor%20%22%2C%20%22Semiconductor%20Devices%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fphotonics-and-optics%2Fecea-5632-transistor-field-effect-transistor-and%22%2C%20%5B%22Metal-Oxide-Semiconductor%20(MOS)%20Device%22%2C%20%22MOS%20Field%20Effect%20Transistor%20(MOSFET)%22%2C%20%22Bipolar%20Junction%20Transistor%20(BJT)%22%5D%5D%2C%20%5B%225700%22%2C%20%22Introduction%20to%20Power%20Electronics%20(0.8%5Cu00a0credits)%22%2C%20%22Power%20Electronics%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5700-introduction-power-electronics%22%2C%20%5B%22Introduction%22%2C%20%22Principles%20Steady%20State%20Analysis%22%2C%20%22Steady-state%20equivalent%20circuit%20modeling%2C%20losses%2C%20efficiency%22%5D%5D%2C%20%5B%225701%22%2C%20%22Converter%20Circuits%20%22%2C%20%22Power%20Electronics%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5701-converter-circuits%22%2C%20%5B%22Switch%20Realization%22%2C%20%22Power%20Semiconductor%20Switches%22%2C%20%22Discontinuous%20Conduction%20Mode%22%2C%20%22Converter%20Circuits%22%5D%5D%2C%20%5B%225702%22%2C%20%22Converter%20Control%20%22%2C%20%22Power%20Electronics%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5702-converter-control%22%2C%20%5B%22AC%20Equivalent%20Circuit%20Modeling%22%2C%20%22Converter%20Transfer%20Functions%20-%20Part%22%2C%20%22Converter%20Transfer%20Functions%20-%20Part%22%2C%20%22Controller%20Design%22%5D%5D%2C%20%5B%225703%22%2C%20%22Magnetics%20Design%20%22%2C%20%22Power%20Electronics%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5703-magnetics-power-converters%22%2C%20%5B%22Basic%20Magnetics%22%2C%20%22AC%20Copper%20Losses%22%2C%20%22Inductor%20Design%22%2C%20%22Transformer%20Design%22%5D%5D%2C%20%5B%225705%22%2C%20%22Averaged%20Switch%20Modeling%20and%20Simulation%20(0.8%5Cu00a0credits)%22%2C%20%22Modeling%2C%20Control%20of%20Power%20Electronics%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5705-averaged-switch-modeling-and-simulation%22%2C%20%5B%22Modeling%2C%20Control%20Simulation%20Switched-Mode%20Power%20Converters%22%2C%20%22Techniques%20Design%20Oriented%20Analysis%3A%20Feedback%20Theorem%22%2C%20%22Averaged%20Switch%20Modeling%20Averaged%20Circuit%20Simulations%22%5D%5D%2C%20%5B%225706%22%2C%20%22Technical%20Design-Oriented%20Analysis%20(0.6%5Cu00a0credits)%22%2C%20%22Modeling%2C%20Control%20of%20Power%20Electronics%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5706-techniques-design-oriented-analysis%22%2C%20%5B%22Extra%20Element%20Theorem%22%2C%20%22N%20Extra%20Element%20Theorem%20(NEET)%22%5D%5D%2C%20%5B%225707%22%2C%20%22Input%20Filter%20Design%20%22%2C%20%22Modeling%2C%20Control%20of%20Power%20Electronics%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5707-input-filter-design%22%2C%20%5B%22Input%20Filter%20Design%22%2C%20%22Single-Stage%20Input%20Filter%20Design%22%2C%20%22Multi-Stage%20Input%20Filter%20Design%22%5D%5D%2C%20%5B%225708%22%2C%20%22Current-Mode%20Control%20(1.2%5Cu00a0credits)%22%2C%20%22Modeling%2C%20Control%20of%20Power%20Electronics%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5708-current-mode-control%22%2C%20%5B%22Simple%20Model%22%2C%20%22More%20Accurate%20Model%22%2C%20%22High-Frequency%20Effects%20Peak%20Current%20Mode%22%2C%20%22Average%20Current%20Mode%20Control%22%5D%5D%2C%20%5B%225709%22%2C%20%22Modeling%20and%20Control%20of%20Single-Phase%20Rectifiers%20and%20Inverters%20%22%2C%20%22Modeling%2C%20Control%20of%20Power%20Electronics%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5709-modctrl-1-phase-rectinv%22%2C%20%5B%22Grid-Tied%20Power%20Electronics%22%2C%20%22Control%20Power%20Factor%20Correction%20Rectifiers%22%2C%20%22Modeling%20Control%20Single-Phase%20Inverters%22%5D%5D%2C%20%5B%225715%22%2C%20%22Power%20Electronics%20Capstone%20Project%20(1.2%5Cu00a0credits)%22%2C%20%22Power%20Electronics%20Project%20Course%20(1.2%20credits)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5715-capstone-design-project-power-electronics%22%2C%20%5B%22Introduction%20Power%20Stage%20Design%22%2C%20%22Power%20Stage%20Design%20Documentation%22%2C%20%22Preliminary%20Controller%20Design%22%2C%20%22Preliminary%20Controller%20Design%20Documentation%22%2C%20%22Complete%20Design%22%2C%20%22Complete%20Design%20Documentation%22%5D%5D%2C%20%5B%225716%22%2C%20%22Open-Loop%20Photovoltaic%20Power%20Electronics%20Laboratory%20%22%2C%20%22Photovoltaic%20Power%20Electronics%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fpower-electronics%2Fecea-5716-open-loop%22%2C%20%5B%22Open%20Loop%20PV%20Power%22%2C%20%22Direct%20Energy%20Transfer%20System%22%2C%20%22Software%20Tools%20Pulse-Width%20Modulator%22%2C%20%22Open-Loop%20DC-DC%20Converter%22%2C%20%22Simulation%20Averaged%20Switch%20Model%22%2C%20%22Final%20Project%3A%20Experiment%203%22%5D%5D%2C%20%5B%225717%22%2C%20%22Closed-Loop%20Photovoltaic%20Power%20Electronics%20Laboratory%20%22%2C%20%22Photovoltaic%20Power%20Electronics%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fpower-electronics%2Fecea-5717-closed-loop%22%2C%20%5B%22Open%20Loop%20PV%20Power%20Electronics%22%2C%20%22AC%20Modeling%20Measurement%22%2C%20%22Experiment%204%22%2C%20%22Closed-Loop%20Control%22%2C%20%22Experiment%205%22%5D%5D%2C%20%5B%225718%22%2C%20%22Photovoltaic%20Power%20Electronics%20Battery%20Management%20Laboratory%20%22%2C%20%22Photovoltaic%20Power%20Electronics%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fpower-electronics%2Fecea-5718-photovoltaic-power%22%2C%20%5B%22Photovoltaic%20Power%20Electronics%20Battery%20Management%22%2C%20%22Maximum%20Power%20Point%20Tracking%22%2C%20%22Experiment%206%20Report%22%2C%20%22Battery%20Management%22%2C%20%22Experiment%207%20Report%22%5D%5D%2C%20%5B%225721%22%2C%20%22Introduction%20to%20Power%20Switches%20(0.6%5Cu00a0credits)%22%2C%20%22Power%20Semiconductor%20Devices%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fpower-electronics%2Fecea-5721-introduction-power%22%2C%20%5B%22Power%20semiconductor%20device%20basics%22%2C%20%22Key%20power%20semiconductor%20devices%22%2C%20%22Power%20device%20data%20sheets%22%2C%20%22Power%20device%20losses%20switching%20circuits%22%5D%5D%2C%20%5B%225722%22%2C%20%22High-Voltage%20p-n%20and%20Schottky%20Diodes%20%22%2C%20%22Power%20Semiconductor%20Devices%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fpower-electronics%2Fecea-5722-high-voltage-p-n-and%22%2C%20%5B%22Semiconductor%20physics%20background%22%2C%20%22Schottky%20diodes%22%2C%20%22p-n%20Diodes%22%2C%20%22Power%20diode%20losses%22%5D%5D%2C%20%5B%225723%22%2C%20%22MOSFETs%2C%20IGBTs%20and%20more%20%22%2C%20%22Power%20Semiconductor%20Devices%22%2C%20null%2C%20%5B%5D%5D%2C%20%5B%225724%22%2C%20%22Power%20Device%20Fabrication%20%22%2C%20%22Power%20Semiconductor%20Devices%22%2C%20null%2C%20%5B%5D%5D%2C%20%5B%225730%22%2C%20%22Introduction%20to%20Battery-Management%20Systems%20(0.8%5Cu00a0credits)%22%2C%20%22Algorithms%20for%20Battery%20Management%20Systems%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5730-introduction-battery-management-systems%22%2C%20%5B%22Battery%20boot%20camp%22%2C%20%22lithium-ion%20cells%20work%22%2C%20%22BMS%20sensing%20high-voltage%20control%22%2C%20%22BMS%20design%20requirements%202-5%22%2C%20%22are%20cells%20made%3F%20can%22%5D%5D%2C%20%5B%225731%22%2C%20%22Equivalent%20Circuit%20Cell%20Model%20Simulation%20%22%2C%20%22Algorithms%20for%20Battery%20Management%20Systems%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5731-equivalent-circuit-cell-model-simulation%22%2C%20%5B%22Defining%20equivalent-circuit%20model%22%2C%20%22Identifying%20parameters%20static%22%2C%20%22Identifying%20parameters%20dynamic%22%2C%20%22Simulating%20battery%20packs%22%2C%20%22Co-simulating%20battery%20electric-vehicle%22%2C%20%22Capstone%20project%22%5D%5D%2C%20%5B%225732%22%2C%20%22Battery%20State-of-Charge%20(SOC)%20Estimation%20%22%2C%20%22Algorithms%20for%20Battery%20Management%20Systems%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5732-battery-state-charge-soc-estimation%22%2C%20%5B%22importance%20good%20SOC%22%2C%20%22Introducing%20linear%20Kalman%22%2C%20%22Coming%20understand%20linear%22%2C%20%22Cell%20SOC%20estimation%22%2C%20%22Cell%20SOC%20estimation%22%2C%20%22Improving%20computational%20efficiency%22%2C%20%22Capstone%20project%22%5D%5D%2C%20%5B%225733%22%2C%20%22Battery%20State-of-Health%20(SOH)%20Estimation%20%22%2C%20%22Algorithms%20for%20Battery%20Management%20Systems%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5733-battery-state-health-soh-estimation%22%2C%20%5B%22does%20lithium-ion%20cell%22%2C%20%22Total-least-squares%20battery-cell%20capacity%22%2C%20%22Simplified%20total-least-squares%20battery-cell%22%2C%20%22write%20code%20different%22%2C%20%22Kalman-filter%20approach%20total%22%2C%20%22Capstone%20project%22%5D%5D%2C%20%5B%225734%22%2C%20%22Battery%20Pack%20Balancing%20and%20Power%20Estimation%20%22%2C%20%22Algorithms%20for%20Battery%20Management%20Systems%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fonline-masters%2Fcurriculum%2Fpower-electronics%2Fecea-5734-battery-pack-balancing-and-power-estimation%22%2C%20%5B%22Passive%20balancing%20methods%22%2C%20%22Active%20balancing%20methods%22%2C%20%22find%20available%20battery%22%2C%20%22find%20available%20battery%22%2C%20%22Future%20Battery-Management-System%20Algorithms%22%2C%20%22Capstone%20project%22%5D%5D%2C%20%5B%225800%22%2C%20%22Modeling%20of%20Feedback%20Systems%20%22%2C%20%22Control%20Systems%20Analysis%5Cu00a0Specialization%20(3%20credits)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fsystems-and-controls%2Fecea-5800-modeling-feedback%22%2C%20%5B%22Control%20Systems%20Laplace%20Transforms%22%2C%20%22Modeling%20Physical%20Systems%22%2C%20%22Block%20Diagram%20Analysis%20Dynamic%22%2C%20%22Transient%20Step%20Response%20Specifications%22%2C%20%22Modeling%20From%20Transient%20Response%22%5D%5D%2C%20%5B%225801%22%2C%20%22Frequency%20Domain%20%22%2C%20%22Control%20Systems%20Analysis%5Cu00a0Specialization%20(3%20credits)%22%2C%20null%2C%20%5B%5D%5D%2C%20%5B%225802%22%2C%20%22State-Space%20Domain%20Design%20%22%2C%20%22Control%20Systems%20Analysis%5Cu00a0Specialization%20(3%20credits)%22%2C%20null%2C%20%5B%5D%5D%2C%20%5B%225850%22%2C%20%22Kalman-Filter%20Boot%20Camp%20and%20State-Estimation%20Application%20%22%2C%20%22Applied%20Kalman%20Filtering%5Cu00a0Specialization%20(3.2%20credits)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Fecea-5850-kalman-filter-boot-camp-and-state-estimation-application%22%2C%20%5B%22purpose%20Kalman%20filter%3F%22%2C%20%22do%20I%20need%20know%20about%22%2C%20%22do%20I%20need%20know%20about%22%2C%20%22State-estimation%20application%20Kalman%20filter%22%5D%5D%2C%20%5B%225851%22%2C%20%22Kalman%20Filter%20Deep%20Dive%20and%20Target-Tracking%20Application%20%22%2C%20%22Applied%20Kalman%20Filtering%5Cu00a0Specialization%20(3.2%20credits)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fsystems-and-controls%2Fecea-5851-kalman-filter%22%2C%20%5B%22Deriving%20linear%20Kalman%20filter%22%2C%20%22Making%20linear%20Kalman%20filter%20bulletproof%22%2C%20%22Extensions%20refinements%20linear%20Kalman%20filters%22%2C%20%22Target-tracking%20application%20using%20linear%20Kalman%22%5D%5D%2C%20%5B%225852%22%2C%20%22Nonlinear%20Kalman%20Filters%2C%20Parameter-Estimation%20Application%20%22%2C%20%22Applied%20Kalman%20Filtering%5Cu00a0Specialization%20(3.2%20credits)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fsystems-and-controls%2Fecea-5852-nonlinear-kalman%22%2C%20%5B%22extended%20Kalman%20filter%22%2C%20%22sigma-point%20(unscented)%20Kalman%20filter%22%2C%20%22Extensions%20refinements%20nonlinear%20Kalman%20filters%22%2C%20%22Parameter%20estimation%20joint%20estimation%22%5D%5D%2C%20%5B%225853%22%2C%20%22Particle%20Filters%20and%20Navigation%20Application%20%22%2C%20%22Applied%20Kalman%20Filtering%5Cu00a0Specialization%20(3.2%20credits)%22%2C%20%22https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ee-coursera%2Fcurriculum%2Fsystems-and-controls%2Fecea-5853-particle-filters%22%2C%20%5B%22brute-force%20solution%20highly%20nonlinear%20systems%22%2C%20%22approximate%20multidimensional%20integrals%20efficiently%22%2C%20%22Developing%20refining%20particle-filter%20algorithm%22%2C%20%22Navigation%20application%20using%20particle%20filter%22%5D%5D%5D%3B%0Aconst%20%24%3Did%3D%3Edocument.getElementById(id)%2Cv%3Ddocument.querySelector('video')%2Cc%3Ddocument.querySelector('canvas')%2Cnote%3Dt%3D%3E%24('status').textContent%3Dt%2Canswer%3Dt%3D%3E%24('answer').textContent%3Dt%3B%0Aconst%20norm%3Dt%3D%3Et.toLowerCase().normalize('NFD').replace(%2F%5B%5Cu0300-%5Cu036f%5D%2Fg%2C'').replace(%2F%5B%5Ea-z0-9%5D%2B%2Fg%2C'%20').trim()%3B%0Afunction%20rank(t)%7B%0Alet%20a%3Dnorm(t)%2Ckeys%3Da.split('%20').filter(k%3D%3Ek.length%3E2%26%26!%5B'une'%2C'les'%2C'des'%2C'est'%2C'pour'%2C'comment'%2C'que'%2C'welson'%2C'mon'%2C'sur'%2C'qui'%2C'avec'%2C'dans'%2C'mes'%5D.includes(k))%3B%0Alet%20rules%3D%5B%5B%2Fpression%7Chumidite%7Cmouvement%2F%2C'5342'%5D%2C%5B%2Ftemperature%7Cthermi%7Cthermocouple%7Cntc%7Cdebit%2F%2C'5340'%5D%2C%5B%2Fmoteur%7Cpwm%2F%2C'5341'%5D%2C%5B%2Fsolaire%7Cphotovol%2F%2C'5351'%5D%2C%5B%2Feolien%2F%2C'5350'%5D%2C%5B%2Fbatterie%2F%2C'5730'%5D%2C%5B%2Fcapteur%2F%2C'5340'%5D%2C%5B%2Findustriel%7Ciiot%2F%2C'5385'%5D%2C%5B%2Ffpga%2F%2C'5360'%5D%2C%5B%2Freseau%2F%2C'5370'%5D%2C%5B%2Fconvertisseur%7Cboost%7Cbuck%2F%2C'5701'%5D%2C%5B%2Fmicrocontroleur%2F%2C'5375'%5D%5D%3B%0Areturn%20courses.map(x%3D%3E%5Bx%2C(a.includes(x%5B0%5D)%3F100%3A0)%2Brules.reduce((n%2C%5Br%2Cid%5D%2Ci)%3D%3En%2B(id%3D%3D%3Dx%5B0%5D%26%26r.test(a)%3F30-i%3A0)%2C0)%2Bkeys.filter(k%3D%3Enorm(%5Bx%5B1%5D%2Cx%5B2%5D%2C...x%5B4%5D%5D.join('%20')).includes(k)).length%5D).filter(x%3D%3Ex%5B1%5D).sort((a%2Cb)%3D%3Eb%5B1%5D-a%5B1%5D).map(x%3D%3Ex%5B0%5D)%7D%0Afunction%20links(el%2Citems)%7Bel.replaceChildren()%3Bfor(let%20%5Bid%2Ct%2Cg%2Cu%2Ch%5D%20of%20items)%7Blet%20a%3Ddocument.createElement('a')%3Ba.textContent%3Did%2B'%20%C2%B7%20'%2Bt%3Ba.href%3Du%7C%7C'https%3A%2F%2Fwww.colorado.edu%2Fecee%2Facademics%2Fonline-programs%2Fms-ece-coursera%2Fcurriculum%2Fcourse-list'%3Ba.target%3D'_blank'%3Ba.rel%3D'noopener'%3Bel.append(a%2Cdocument.createElement('br'))%7D%7D%0A%24('search').oninput%3D()%3D%3Elinks(%24('catalog')%2C%24('search').value%3Frank(%24('search').value)%3Acourses)%3B%24('search').oninput()%0Alet%20stream%2Cepoch%3D0%2Crec%2Cbusy%3Dfalse%3B%0Afunction%20closeCam()%7Bepoch%2B%2B%3Bstream%3F.getTracks().forEach(t%3D%3Et.stop())%3Bstream%3Dnull%3Bv.srcObject%3Dnull%3Bv.hidden%3Dtrue%3B%24('snap').disabled%3Dtrue%3B%24('cam').textContent%3D'Ouvrir%20la%20cam%C3%A9ra'%3B%24('hint').hidden%3D!c.hidden%7D%0Afunction%20erase()%7Bc.width%3D0%3Bc.hidden%3Dtrue%3B%24('clear').hidden%3Dtrue%3B%24('attach').checked%3Dfalse%3B%24('attach').disabled%3Dtrue%3B%24('hint').hidden%3D!!stream%3Bv.hidden%3D!stream%7D%0Aasync%20function%20openCam()%7Bif(stream)return%3Blet%20n%3D%2B%2Bepoch%3Btry%7Blet%20s%3Dawait%20navigator.mediaDevices.getUserMedia(%7Bvideo%3A%7BfacingMode%3A%7Bideal%3A'environment'%7D%7D%2Caudio%3Afalse%7D)%3Bif(n!%3D%3Depoch)%7Bs.getTracks().forEach(t%3D%3Et.stop())%3Breturn%7Dstream%3Ds%3Berase()%3Bv.srcObject%3Ds%3Bawait%20v.play()%3B%24('snap').disabled%3Dfalse%3B%24('cam').textContent%3D'Fermer%20la%20cam%C3%A9ra'%3Bnote('Aper%C3%A7u%20local')%7Dcatch%7BcloseCam()%3Bnote('Cam%C3%A9ra%20indisponible.%20V%C3%A9rifie%20HTTPS%20et%20les%20permissions%20ou%20importe%20une%20photo.')%7D%7D%0A%24('cam').onclick%3D()%3D%3Estream%3FcloseCam()%3AopenCam()%3B%0Afunction%20photo(src%2Cw%2Ch)%7Bif(!w)return%3Blet%20scale%3DMath.min(1%2C1280%2FMath.max(w%2Ch))%3Bc.width%3Dw*scale%3Bc.height%3Dh*scale%3Bc.getContext('2d').drawImage(src%2C0%2C0%2Cc.width%2Cc.height)%3Bc.hidden%3Dfalse%3BcloseCam()%3B%24('clear').hidden%3Dfalse%3B%24('attach').checked%3Dfalse%3B%24('attach').disabled%3D!%24('cloud').checked%3Bnote('Photo%20locale%20%C2%B7%20cam%C3%A9ra%20arr%C3%AAt%C3%A9e')%7D%0A%24('snap').onclick%3D()%3D%3Ephoto(v%2Cv.videoWidth%2Cv.videoHeight)%3B%24('clear').onclick%3D()%3D%3E%7Berase()%3Bnote('Photo%20effac%C3%A9e')%7D%3B%24('pick').onclick%3D()%3D%3E%24('file').click()%3B%24('file').onchange%3Dasync%20e%3D%3E%7Btry%7Blet%20img%3Dawait%20createImageBitmap(e.target.files%5B0%5D)%3Bphoto(img%2Cimg.width%2Cimg.height)%3Bimg.close()%7Dcatch%7Bnote('Format%20non%20pris%20en%20charge')%7De.target.value%3D''%7D%3B%0Adocument.addEventListener('visibilitychange'%2C()%3D%3E%7Bif(document.hidden)%7BcloseCam()%3Brec%3F.abort()%3Bwindow.speechSynthesis%3F.cancel()%7D%7D)%0Alet%20token%3D''%3B%0Aif(false)fetch('.%2Fapi%2Fstatus').then(r%3D%3Er.json()).then(x%3D%3E%7Bif(x.token)%7Btoken%3Dx.token%3B%24('cloud').disabled%3Dfalse%3B%24('privacy').textContent%3D'En%20mode%20IA%2C%20chaque%20question%20et%20les%20th%C3%A8mes%20associ%C3%A9s%20sont%20envoy%C3%A9s%20%C3%A0%20OpenAI%20via%20ton%20serveur.%20Photo%20uniquement%20sur%20s%C3%A9lection%20manuelle.%20Frais%20API%20possibles.'%7D%7D).catch(()%3D%3E%7B%7D)%3B%0A%24('cloud').onchange%3D()%3D%3E%7B%24('attach').checked%3Dfalse%3B%24('attach').disabled%3Dc.hidden%7C%7C!%24('cloud').checked%3B%24('mode').textContent%3D%24('cloud').checked%3F'Welson%20%C2%B7%20IA%20distante'%3A'Recherche%20locale%20%C2%B7%2077%20cours'%7D%3B%0Aasync%20function%20ask(voice%3Dfalse)%7Bif(busy)return%3Blet%20q%3D%24('question').value.trim()%2Cimage%3D!voice%26%26%24('cloud').checked%26%26%24('attach').checked%26%26!c.hidden%3Fc.toDataURL('image%2Fjpeg'%2C.84)%3Anull%3Bif(!q%26%26!image)return%20note('Indique%20le%20sujet%20%C3%A0%20rechercher.')%3Blet%20rows%3Drank(q).slice(0%2C3)%3Blinks(%24('refs')%2Crows)%3Bnote('')%3B%24('attach').checked%3Dfalse%3B%0Aif(!%24('cloud').checked)return%20answer(rows.length%3F'Th%C3%A8mes%20associ%C3%A9s%20au%20cours%20'%2Brows%5B0%5D%5B0%5D%2B'%20%3A%20'%2B(rows%5B0%5D%5B4%5D.join('%20%C2%B7%20')%7C%7Crows%5B0%5D%5B2%5D)%2B'%5CnRecherche%20par%20mots-cl%C3%A9s%20uniquement.'%3A'Aucun%20th%C3%A8me%20reconnu.%20Essaie%20un%20code%20ECEA%20ou%20un%20terme%20technique%20anglais.')%3B%0Abusy%3Dtrue%3Banswer('Analyse%20en%20cours%E2%80%A6')%3Btry%7Blet%20r%3Dawait%20fetch('.%2Fapi%2Fask'%2C%7Bmethod%3A'POST'%2Cheaders%3A%7B'Content-Type'%3A'application%2Fjson'%2C'X-Welson'%3Atoken%7D%2Cbody%3AJSON.stringify(%7Bq%3Aq%7C%7C'D%C3%A9cris%20le%20composant%20visible.'%2Cimage%2Clevel%3A%24('level').value%2Ctopics%3Arows.map(x%3D%3E%5Bx%5B0%5D%2Cx%5B1%5D%2Cx%5B4%5D%5D)%7D)%7D)%3Bif(!r.ok)throw%20Error()%3Banswer((await%20r.json()).reply)%7Dcatch%7Banswer('IA%20indisponible.%20V%C3%A9rifie%20le%20serveur%2C%20la%20cl%C3%A9%20et%20le%20quota.%20Les%20liens%20locaux%20restent%20accessibles.')%7Dfinally%7Bbusy%3Dfalse%7D%7D%0Adocument.querySelector('form').onsubmit%3De%3D%3E%7Be.preventDefault()%3Bask()%7D%3B%0A%24('read').onclick%3D()%3D%3E%7Bif(!window.speechSynthesis)return%20note('Lecture%20indisponible')%3BspeechSynthesis.cancel()%3Blet%20u%3Dnew%20SpeechSynthesisUtterance(%24('answer').textContent)%3Bu.lang%3D'fr-CA'%3BspeechSynthesis.speak(u)%7D%3B%24('stop').onclick%3D()%3D%3Ewindow.speechSynthesis%3F.cancel()%3B%0Aconst%20SR%3Dwindow.SpeechRecognition%7C%7Cwindow.webkitSpeechRecognition%3B%0A%24('mic').onclick%3D()%3D%3E%7Bif(!SR)return%20note('Dict%C3%A9e%20indisponible.%20Utilise%20le%20micro%20du%20clavier.')%3Bif(rec)return%20rec.stop()%3B%24('stop').click()%3Brec%3Dnew%20SR()%3Brec.lang%3D'fr-CA'%3Brec.onstart%3D()%3D%3E%7B%24('mic').textContent%3D'Arr%C3%AAter'%3Bnote('Je%20t%E2%80%99%C3%A9coute%E2%80%A6')%7D%3Brec.onend%3D()%3D%3E%7Brec%3Dnull%3B%24('mic').textContent%3D'Dicter'%7D%3Brec.onerror%3D()%3D%3Enote('Dict%C3%A9e%20interrompue.%20V%C3%A9rifie%20le%20micro.')%3Brec.onresult%3De%3D%3E%7Blet%20t%3De.results%5B0%5D%5B0%5D.transcript%2Ck%3Dnorm(t).replace(%2F%5Ewelson%20%2F%2C'')%3Bnote(t)%3Bif(%2F%5E(stop%7Carrete%7Cferme%20la%20camera)%2F.test(k))window.welsonLeave()%3Belse%20if(%2F%5Eouvre.*camera%2F.test(k))openCam()%3Belse%20if(%2F%5Eferme.*camera%2F.test(k))closeCam()%3Belse%20if(%2F%5E(capture%7Cprends%20une%20photo)%24%2F.test(k))%24('snap').click()%3Belse%20if(%2F%5Eefface.*photo%2F.test(k))%24('clear').click()%3Belse%20if(%2F%5Elis.*reponse%2F.test(k))%24('read').click()%3Belse%7B%24('question').value%3Dt%3Bask(true)%7D%7D%3Btry%7Brec.start()%7Dcatch%7Brec%3Dnull%3Bnote('Micro%20indisponible')%7D%7D%3B%0A%3C%2Fscript%3E%3Cstyle%3E%0A%23visor%7Bposition%3Afixed%3Binset%3A0%3Bbackground%3Ablack%3Bcolor%3Awhite%3Bz-index%3A1000%3Boverflow%3Ahidden%7D%23visor%3Anot(%5Bhidden%5D)%7Bdisplay%3Aflex%3Balign-items%3Acenter%7D%23visor%20article%7Bwidth%3A50%25%3Bdisplay%3Agrid%3Bplace-items%3Acenter%7D%23visor%20aside%7Bposition%3Arelative%3Bwidth%3Amin(45vw%2C92vh)%3Baspect-ratio%3A1%3Boverflow%3Ahidden%3Bborder-radius%3A50%25%3Bbackground%3A%23162823%7D%23visor%20canvas%7Bwidth%3A100%25%3Bheight%3A100%25%3Bmax-height%3Anone%3Bobject-fit%3Acover%7D%23visor%20p%7Bposition%3Aabsolute%3Bbottom%3A13%25%3Bleft%3A14%25%3Bwidth%3A72%25%3Bfont%3A500%20clamp(12px%2C3vh%2C18px)%2F1.3%20system-ui%3Btext-align%3Acenter%3Bbackground%3A%23102923e8%3Bpadding%3A6px%3Bborder-radius%3A10px%3Bmargin%3A0%7D%23visor%20button%7Bposition%3Aabsolute%3Btop%3A4%25%3Bleft%3A50%25%3Btransform%3AtranslateX(-50%25)%3Bpadding%3A6px%7D%23visor%20b%7Bposition%3Aabsolute%3Btop%3A46%25%3Bleft%3A50%25%3Btransform%3Atranslate(-50%25%2C-50%25)%3Bcolor%3A%23afffe4%7D%0A%3C%2Fstyle%3E%0A%3Csection%3E%3Cstrong%3EWelson%20%C2%B7%20Vision%20locale%3C%2Fstrong%3E%3Cp%3EChoisis%20le%20mode%20avant%20de%20lancer%20la%20cam%C3%A9ra.%20L%E2%80%99IA%20compare%20la%20sc%C3%A8ne%20%C3%A0%2011%20cat%C3%A9gories%20et%20propose%20une%20observation%20%C3%A0%20voix%20haute.%20R%C3%A9sultats%20incertains%2C%20aucune%20d%C3%A9tection%20de%20tension.%20Premier%20t%C3%A9l%C3%A9chargement%20volumineux%2C%20Wi-Fi%20recommand%C3%A9.%20Images%20trait%C3%A9es%20sur%20l%E2%80%99appareil.%3C%2Fp%3E%3Cselect%20id%3D%22engine%22%20aria-label%3D%22Mode%20de%20vision%22%3E%3Coption%20value%3D%22clip%22%3EIA%20visuelle%20%C2%B7%20CLIP%3C%2Foption%3E%3Coption%20value%3D%22ocr%22%3E%C3%89tiquettes%20%C2%B7%20OCR%3C%2Foption%3E%3C%2Fselect%3E%0A%3Cnav%3E%3Cbutton%20id%3D%22scan%22%3ELecture%20automatique%3C%2Fbutton%3E%3Cbutton%20id%3D%22helmet%22%20class%3Don%3ECasque%20VR%3C%2Fbutton%3E%3Cbutton%20id%3D%22exitlab%22%3ERetour%20%C3%A0%20Synapse%3C%2Fbutton%3E%3C%2Fnav%3E%0A%3Clabel%3ED%C3%A9calage%20par%20%C5%93il%20%3Cinput%20id%3D%22gap%22%20type%3Drange%20min%3D%22-48%22%20max%3D%2248%22%20value%3D%22-24%22%3E%3Cspan%20id%3D%22px%22%3E%E2%88%9224%20px%3C%2Fspan%3E%3C%2Flabel%3E%0A%3Cp%20id%3D%22result%22%20role%3Dstatus%3ECam%C3%A9ra%20locale%20%C2%B7%20aucun%20envoi%20de%20photo%3C%2Fp%3E%3Csmall%3EEn%20paysage%2C%20touche%20une%20vue%20pour%20dicter%2C%20ou%20%C3%97%20pour%20quitter%20et%20couper%20la%20cam%C3%A9ra.%20Dis%20%C2%AB%20stop%20cam%C3%A9ra%20%C2%BB%20pour%20arr%C3%AAter.%20Reste%20assis%2C%20sans%20manipuler%20de%20mat%C3%A9riel.%3C%2Fsmall%3E%3C%2Fsection%3E%0A%3Cdiv%20hidden%20id%3D%22visor%22%3E%3C%2Fdiv%3E%0A%3Cscript%3E%0A(()%3D%3E%7B%0Aconst%20visor%3D%24('visor')%2Cout%3D%24('result')%2Cbtn%3D%24('scan')%3B%0Alet%20active%3Dfalse%2Crun%3D0%2Cworker%2Clast%3D''%2Chits%3D0%2Creading%3Dfalse%3B%0Aconst%20parts%3D%5B%0A%5B%2F%5Cb(LM35%5BA-Z%5D*%7CTMP36%5BA-Z%5D*%7CDS18B20%7CDHT11%7CDHT22%7CAM2302)%5Cb%2F%2C5340%2C'Capteur%20de%20temp%C3%A9rature%20possible.%20V%C3%A9rifie%20le%20type%20de%20sortie%20dans%20la%20fiche.'%5D%2C%0A%5B%2F%5Cb(BMP280%7CBME280%7CBMP180%7CMPU6050)%5Cb%2F%2C5342%2C'Capteur%20possible.%20Compare%20la%20r%C3%A9f%C3%A9rence%20et%20le%20protocole%20du%20module.'%5D%2C%0A%5B%2F%5Cb(L298N%7CL293D%7CDRV8825%7CA4988)%5Cb%2F%2C5341%2C'Pilote%20moteur%20possible.%20Consulte%20la%20limite%20de%20courant%20du%20fabricant.'%5D%2C%0A%5B%2F%5Cb(ESP32%5Cw*%7CSTM32%5Cw*%7CATMEGA%5Cw*%7CRP2040%7CARDUINO)%5Cb%2F%2C5375%2C'Carte%20ou%20microcontr%C3%B4leur%20possible.%20V%C3%A9rifie%20la%20version%20et%20le%20brochage.'%5D%2C%0A%5B%2F%5Cb(LM2596%5Cw*%7CXL4015%7CMT3608)%5Cb%2F%2C5701%2C'Convertisseur%20possible.%20Compare%20les%20plages%20entr%C3%A9e%20et%20sortie.'%5D%2C%0A%5B%2F%5Cb(LM358%5Cw*%7CLM324%5Cw*%7CTL072%5Cw*)%5Cb%2F%2C5340%2C'Amplificateur%20possible.%20V%C3%A9rifie%20la%20r%C3%A9f%C3%A9rence%20compl%C3%A8te%20du%20bo%C3%AEtier.'%5D%5D%3B%0Afunction%20identify(t)%7Bfor(let%20%5Bre%2Cid%2Cmsg%5D%20of%20parts)%7Blet%20m%3Dt.toUpperCase().match(re)%3Bif(m)return%20%5Bm%5B0%5D%2Cid%2Cmsg%5D%7Dreturn%20null%7D%0Aconst%20scenes%3D%5B%0A%5B'an%20electronic%20printed%20circuit%20board'%2C'Carte%20%C3%A9lectronique%20possible.%20Cadre%20le%20nom%20de%20la%20carte%20et%20sa%20version.'%2C5375%5D%2C%0A%5B'a%20digital%20multimeter%20with%20test%20leads'%2C'Multim%C3%A8tre%20possible.%20Cadre%20l%E2%80%99%C3%A9cran%20et%20le%20s%C3%A9lecteur%20sans%20les%20toucher.'%2C5340%5D%2C%0A%5B'an%20oscilloscope%20displaying%20waveforms'%2C'Oscilloscope%20possible.%20Rep%C3%A8re%20les%20%C3%A9chelles%20de%20temps%20et%20de%20tension.'%2C5340%5D%2C%0A%5B'an%20electric%20motor'%2C'Moteur%20possible.%20Cherche%20sa%20plaque%20signal%C3%A9tique%20%C3%A0%20distance.'%2C5341%5D%2C%0A%5B'a%20solar%20panel'%2C'Panneau%20solaire%20possible.%20Observe%20les%20zones%20ombrag%C3%A9es%20%C3%A0%20distance.'%2C5351%5D%2C%0A%5B'a%20battery%20pack'%2C'Batterie%20possible.%20Rel%C3%A8ve%20la%20r%C3%A9f%C3%A9rence%20sans%20la%20manipuler.'%2C5730%5D%2C%0A%5B'an%20electrical%20breaker%20panel'%2C'Tableau%20%C3%A9lectrique%20possible.%20Reste%20%C3%A0%20distance%20et%20ne%20l%E2%80%99ouvre%20pas.'%2C5700%5D%2C%0A%5B'a%20solderless%20breadboard%20with%20jumper%20wires'%2C'Plaque%20de%20prototypage%20possible.%20Compare%20visuellement%20les%20rang%C3%A9es%20au%20sch%C3%A9ma.'%2C5340%5D%2C%0A%5B'an%20industrial%20pressure%20gauge'%2C'Manom%C3%A8tre%20possible.%20Rep%C3%A8re%20son%20unit%C3%A9%20et%20sa%20plage.'%2C5342%5D%2C%0A%5B'a%20computer%20monitor%20or%20laptop%20screen'%2C'%C3%89cran%20possible.%20Rel%C3%A8ve%20le%20message%20affich%C3%A9.'%2C5305%5D%2C%0A%5B'a%20bundle%20of%20electrical%20cables'%2C'C%C3%A2bles%20possibles.%20Observe%20les%20%C3%A9tiquettes%20sans%20toucher%20aux%20connexions.'%2C5370%5D%2C%0A%5B'a%20room%20with%20furniture'%5D%2C%5B'a%20person%20or%20hand'%5D%2C%5B'a%20blurry%20dark%20image'%5D%2C%5B'an%20unrelated%20everyday%20object'%5D%5D%3B%0Aasync%20function%20visionWorker()%7B%0Atry%7B%0A%20const%20%7Bpipeline%2CRawImage%2Cenv%7D%3Dawait%20import('https%3A%2F%2Fcdn.jsdelivr.net%2Fnpm%2F%40huggingface%2Ftransformers%403.7.2%2Fdist%2Ftransformers.min.js')%3B%0A%20env.allowLocalModels%3Dfalse%3Benv.backends.onnx.wasm.numThreads%3D1%3B%0A%20const%20model%3Dawait%20pipeline('zero-shot-image-classification'%2C'Xenova%2Fclip-vit-base-patch32'%2C%7Bdevice%3A'wasm'%2Cdtype%3A'q8'%2Cprogress_callback%3Ap%3D%3E%7Bif(p.status%3D%3D%3D'progress'%26%26p.total)postMessage(%7Bpct%3AMath.floor(p.progress)%7D)%7D%7D)%3B%0A%20self.onmessage%3Dasync%20e%3D%3E%7Btry%7Bconst%20%7Bpixels%2Clabels%7D%3De.data%3Blet%20r%3Dawait%20model(new%20RawImage(pixels%2C224%2C224%2C4).rgb()%2Clabels)%3BpostMessage(%7Br%7D)%7Dcatch%7BpostMessage(%7Berror%3Atrue%7D)%7D%7D%3B%0A%20postMessage(%7Bready%3Atrue%7D)%0A%7Dcatch%7BpostMessage(%7Berror%3Atrue%7D)%7D%7D%0Alet%20brain%2Ctick%2Ctimeout%2Cspoken%3D''%3B%0Afunction%20decide(r)%7Blet%20row%3Dscenes.find(a%3D%3Ea%5B0%5D%3D%3D%3Dr%5B0%5D%3F.label)%3Breturn%20row%3F.%5B1%5D%26%26r%5B0%5D.score%3E%3D.45%26%26r%5B0%5D.score-r%5B1%5D.score%3E%3D.18%3Frow%3Anull%7D%0Afunction%20vision(n)%7B%0A%20const%20fail%3D()%3D%3E%7Bif(n!%3D%3Drun)return%3Bhalt()%3Bout.textContent%3D'IA%20indisponible.%20V%C3%A9rifie%20le%20r%C3%A9seau%20ou%20s%C3%A9lectionne%20%C3%89tiquettes.'%7D%3B%0A%20try%7B%0A%20const%20url%3DURL.createObjectURL(new%20Blob(%5B'('%2BvisionWorker.toString()%2B')()'%5D%2C%7Btype%3A'text%2Fjavascript'%7D))%3B%0A%20brain%3Dnew%20Worker(url%2C%7Btype%3A'module'%7D)%3BURL.revokeObjectURL(url)%3Bbrain.onerror%3Dfail%3B%0A%20let%20tmp%3Ddocument.createElement('canvas')%3Btmp.width%3Dtmp.height%3D224%3Blet%20ctx%3Dtmp.getContext('2d'%2C%7BwillReadFrequently%3Atrue%7D)%3B%0A%20function%20send()%7Bif(n!%3D%3Drun%7C%7C!stream)return%3Blet%20w%3Dv.videoWidth%2Ch%3Dv.videoHeight%2Cz%3DMath.min(w%2Ch)%3Bif(!z%7C%7Cv.readyState%3C2)%7Btick%3DsetTimeout(send%2C400)%3Breturn%7D%0A%20ctx.drawImage(v%2C(w-z)%2F2%2C(h-z)%2F2%2Cz%2Cz%2C0%2C0%2C224%2C224)%3Blet%20pixels%3Dctx.getImageData(0%2C0%2C224%2C224).data%3Bbrain.postMessage(%7Bpixels%2Clabels%3Ascenes.map(a%3D%3Ea%5B0%5D)%7D%2C%5Bpixels.buffer%5D)%3Btimeout%3DsetTimeout(fail%2C60000)%7D%0A%20timeout%3DsetTimeout(fail%2C240000)%3B%0A%20brain.onmessage%3D(%7Bdata%3Ad%7D)%3D%3E%7Bif(n!%3D%3Drun)return%3Bif(d.error)return%20fail()%3Bif(d.pct!%3Dnull)%7Bout.textContent%3D'Mod%C3%A8le%20IA%20%C2%B7%20fichier%20'%2Bd.pct%2B'%20%25'%3Breturn%7D%0A%20clearTimeout(timeout)%3Bif(d.ready)%7Bout.textContent%3D'Analyse%20en%20cours%E2%80%A6'%3Bsend()%3Breturn%7D%0A%20let%20row%3Ddecide(d.r)%3Bhits%3Drow%26%26row%5B0%5D%3D%3D%3Dlast%3Fhits%2B1%3A1%3Blast%3Drow%3F.%5B0%5D%7C%7C''%3B%0A%20if(!row%7C%7Chits%3C2)%7Bout.textContent%3Drow%3F'V%C3%A9rification%20en%20cours%E2%80%A6'%3A'Identification%20incertaine.%20Garde%20la%20cible%20au%20centre.'%3Bif(!row)spoken%3D''%7D%0A%20else%7Bout.textContent%3Drow%5B1%5D%3Blinks(%24('refs')%2Crank(String(row%5B2%5D)).slice(0%2C1))%3Bif(spoken!%3D%3Dlast%26%26!rec%26%26window.speechSynthesis%26%26!speechSynthesis.speaking)%7Blet%20u%3Dnew%20SpeechSynthesisUtterance(row%5B1%5D)%3Bu.lang%3D'fr-CA'%3BspeechSynthesis.speak(u)%3Bspoken%3Dlast%7D%7D%0A%20tick%3DsetTimeout(send%2C2500)%7D%0A%20%7Dcatch%7Bfail()%7D%7D%0Afunction%20halt()%7Bbrain%3F.terminate()%3Bbrain%3Dnull%3BclearTimeout(tick)%3BclearTimeout(timeout)%3Bspoken%3D''%3B%24('engine').disabled%3Dfalse%3Bwindow.speechSynthesis%3F.cancel()%3Bactive%3Dfalse%3Brun%2B%2B%3Bbtn.textContent%3D'Lecture%20automatique'%3Blast%3D''%3Bhits%3D0%3Bout.textContent%3D'Lecture%20arr%C3%AAt%C3%A9e'%7D%0Aasync%20function%20scan(n)%7B%0A%20if(!active%7C%7Cn!%3D%3Drun%7C%7C!stream)return%3B%0A%20try%7B%0A%20if(!worker)%7Bwindow.Tesseract%7C%7Cawait%20new%20Promise((ok%2Cno)%3D%3E%7Blet%20s%3Ddocument.createElement('script')%3Bs.src%3D'https%3A%2F%2Fcdn.jsdelivr.net%2Fnpm%2Ftesseract.js%405.1.1%2Fdist%2Ftesseract.min.js'%3Bs.onload%3Dok%3Bs.onerror%3Dno%3Bdocument.head.append(s)%7D)%3Bworker%3Dawait%20Tesseract.createWorker('eng'%2C1%2C%7Blogger%3A()%3D%3E%7B%7D%7D)%7D%0A%20if(n!%3D%3Drun)return%3B%0A%20if(!reading%26%26v.videoWidth)%7Breading%3Dtrue%3Blet%20b%3Ddocument.createElement('canvas')%3Bb.width%3DMath.min(960%2Cv.videoWidth)%3Bb.height%3DMath.round(b.width*v.videoHeight%2Fv.videoWidth*.6)%3Bb.getContext('2d').drawImage(v%2C0%2Cv.videoHeight*.2%2Cv.videoWidth%2Cv.videoHeight*.6%2C0%2C0%2Cb.width%2Cb.height)%3B%0A%20let%20r%3Btry%7Br%3Dawait%20worker.recognize(b)%7Dfinally%7Breading%3Dfalse%7D%0A%20if(n!%3D%3Drun%7C%7C!stream)return%3B%0A%20let%20m%3Didentify(r.data.text)%3Bhits%3Dm%26%26last%3D%3D%3Dm%5B0%5D%3Fhits%2B1%3A1%3Blast%3Dm%3F.%5B0%5D%7C%7C''%3B%0A%20out.textContent%3D!m%3F'R%C3%A9f%C3%A9rence%20inconnue.%20Centre%20le%20marquage%20et%20am%C3%A9liore%20la%20lumi%C3%A8re.'%3Ahits%3C2%3F'%C3%80%20confirmer%20%C2%B7%20'%2Blast%3Alast%2B'%20%3F%20'%2Bm%5B2%5D%2B'%20ECEA%20'%2Bm%5B1%5D%3B%0A%20if(m%26%26hits%3D%3D%3D2)%7Blinks(%24('refs')%2Crank(String(m%5B1%5D)).slice(0%2C1))%3Bif(window.speechSynthesis%26%26!speechSynthesis.speaking)speechSynthesis.speak(new%20SpeechSynthesisUtterance(out.textContent))%7D%0A%20%7D%0A%20if(active%26%26n%3D%3D%3Drun)setTimeout(()%3D%3Escan(n)%2C1800)%0A%20%7Dcatch%7Bif(n%3D%3D%3Drun)%7Bhalt()%3Bout.textContent%3D'OCR%20indisponible.%20V%C3%A9rifie%20le%20r%C3%A9seau%20ou%20saisis%20la%20r%C3%A9f%C3%A9rence.'%7D%7D%7D%0Aasync%20function%20start()%7Bif(active)return%3Blet%20prior%3Drun%3Bif(!stream)await%20openCam()%3Bif(!stream%7C%7Cactive%7C%7Cprior!%3D%3Drun)return%3Bactive%3Dtrue%3Bbtn.textContent%3D'Arr%C3%AAter%20la%20lecture'%3B%24('engine').disabled%3Dtrue%3Bif(%24('engine').value%3D%3D%3D'clip')%7Bout.textContent%3D'Chargement%20de%20CLIP%E2%80%A6'%3Bvision(%2B%2Brun)%3Breturn%7Dout.textContent%3D'Chargement%20OCR%E2%80%A6'%3Bscan(%2B%2Brun)%7D%0Abtn.onclick%3D()%3D%3Eactive%3Fhalt()%3Astart()%3B%0Afunction%20leave()%7Bvisor.hidden%3Dtrue%3Bhalt()%3BcloseCam()%3Bwindow.speechSynthesis%3F.cancel()%3Bif(document.fullscreenElement)document.exitFullscreen().catch(()%3D%3E%7B%7D)%7D%0A%24('exitlab').onclick%3D()%3D%3E%7Bleave()%3Bif(parent!%3D%3Dwindow)parent.postMessage('welson-close'%2Clocation.origin)%3Belse%20history.back()%7D%3B%0Afor(let%20i%20of%20%5B-1%2C1%5D)%7Blet%20a%3Ddocument.createElement('article')%3Ba.innerHTML%3D'%3Caside%3E%3Ccanvas%20width%3D%22520%22%20height%3D%22520%22%3E%3C%2Fcanvas%3E%3Cb%3E%EF%BC%8B%3C%2Fb%3E%3Cp%3E%3C%2Fp%3E%3Cbutton%20aria-label%3D%22Quitter%22%3E%C3%97%3C%2Fbutton%3E%3C%2Faside%3E'%3Bvisor.append(a)%3Ba.querySelector('button').onclick%3Dleave%3Ba.querySelector('canvas').onclick%3D()%3D%3E%24('mic').click()%7D%0A%24('gap').oninput%3D()%3D%3E%7B%24('px').textContent%3D%24('gap').value%2B'%20px'%3B%5B...visor.children%5D.forEach((a%2Ci)%3D%3Ea.style.transform%3D'translateX('%2B((i%3F1%3A-1)*Number(%24('gap').value))%2B'px)')%7D%3B%24('gap').oninput()%3B%0Afunction%20draw()%7Bif(visor.hidden)return%3Blet%20w%3Dv.videoWidth%2Ch%3Dv.videoHeight%2Cz%3DMath.min(w%2Ch)%3Bfor(let%20a%20of%20visor.children)%7Bif(z)a.querySelector('canvas').getContext('2d').drawImage(v%2C(w-z)%2F2%2C(h-z)%2F2%2Cz%2Cz%2C0%2C0%2C520%2C520)%3Ba.querySelector('p').textContent%3DinnerWidth%3CinnerHeight%3F'Tourne%20le%20t%C3%A9l%C3%A9phone'%3Arec%3F'Je%20t%E2%80%99%C3%A9coute%E2%80%A6'%3Aout.textContent%7DrequestAnimationFrame(draw)%7D%0A%24('helmet').onclick%3Dasync()%3D%3E%7Bvisor.hidden%3Dfalse%3Bvisor.requestFullscreen%3F.().catch(()%3D%3E%7B%7D)%3Bdraw()%3Bawait%20start()%3Bif(!stream)leave()%7D%3B%0Adocument.addEventListener('keydown'%2Ce%3D%3E%7Bif(e.key%3D%3D%3D'Escape')leave()%7D)%3B%0Adocument.addEventListener('visibilitychange'%2C()%3D%3E%7Bif(document.hidden)leave()%7D)%3B%0Awindow.addEventListener('pagehide'%2Cleave)%3B%0Aconst%20old%3DcloseCam%3BcloseCam%3D()%3D%3E%7Bif(active)halt()%3Bold()%7D%3B%0Awindow.welsonLeave%3Dleave%3Bdocument.addEventListener('fullscreenchange'%2C()%3D%3E%7Bif(!document.fullscreenElement%26%26!visor.hidden)leave()%7D)%3B%0A%7D)()%3B%0A%3C%2Fscript%3E%0A%3Cscript%3Edocument.getElementById(%22slot%22).append(document.querySelector(%22%23scan%22).closest(%22section%22))%3C%2Fscript%3E%3C%2Fhtml%3E%0A");
    const receive=e=>{if(e.source===fr.contentWindow&&e.data==='welson-close')d.close()};
    window.addEventListener('message',receive);
    d.onclose=()=>{window.removeEventListener('message',receive);fr.contentWindow?.welsonLeave?.();d.remove()};
    document.body.append(d);d.append(fr);d.showModal();
  };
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
  frame.src='./mes-projets.html?v=33-clarte';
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

function synStudyHistoryLink(){
 const host=document.getElementById('page-schedule');
 if(!host||document.getElementById('syn-study-completed'))return;
 const key='second-brain-bible-canvas-v18-history';
 const box=document.createElement('aside');
 box.id='syn-study-completed';
 box.setAttribute('aria-live','polite');
 const wrap=document.createElement('div');
 wrap.style.cssText='grid-column:1/-1;display:flex;align-items:flex-start;justify-content:center;gap:clamp(10px,2vw,28px);flex-wrap:wrap;width:100%;min-width:0';
 const lesson=host.querySelector('#cross-study');
 if(lesson){
  lesson.before(wrap);wrap.append(box,lesson);
  lesson.style.cssText+=';flex:1 1 360px;min-width:0;margin:0';
 }else{host.prepend(wrap);wrap.append(box)}
 box.style.cssText='box-sizing:border-box;width:clamp(142px,17vw,190px);padding:18px 10px;border-radius:20px;background:#102335;color:white;text-align:center;font:600 16px/1.4 system-ui;overflow-wrap:anywhere';
 const cloud=()=>window.SecondBrainCloudV52;
 const account=()=>cloud()?.getAccountId?.()||'';
 const localMark='synapse:guest:study:2026-12-21:01';
 let guestDone=false;
 try{guestDone=localStorage.getItem(localMark)==='done'}catch{}
 let owner='',remote=[],last='',nextRead=0,serial=0;
 function parse(raw){try{const a=JSON.parse(raw);return Array.isArray(a)?a:[]}catch{return []}}
 async function pull(id,ticket){
  try{
   const session=await cloud().getSession();
   if(!session?.access_token||session.user?.id!==id||ticket!==serial)return;
   const url=new URL('https://wuhbalxjpcfemsxdnggp.supabase.co/rest/v1/second_brain_sync');
   url.searchParams.set('select','history:payload->>'+key);
   url.searchParams.set('user_id','eq.'+id);
   const res=await fetch(url,{cache:'no-store',headers:{apikey:'sb_publishable_mPFAK_h6L8JjUQRuVx5RVg_odLPQNRn',Authorization:'Bearer '+session.access_token}});
   if(!res.ok)return;
   const rows=await res.json();
   if(ticket!==serial||account()!==id)return;
   remote=parse(rows[0]?.history);last='';refresh();
  }catch{}
 }
 function refresh(){
  const id=account();
  if(owner!==id){owner=id;remote=[];serial++;nextRead=0;last=''}
  if(id&&Date.now()>=nextRead&&!document.hidden&&host.classList.contains('active')){
   nextRead=Date.now()+60000;pull(id,++serial);
  }
  let raw='';
  try{if(!cloud()?.hasOtherAccountData?.())raw=localStorage.getItem(key)||''}catch{}
  const state=id+'|'+guestDone+'|'+raw+'|'+!!lesson?.isConnected;
  if(state===last)return;
  last=state;
  const done=remote.concat(parse(raw)).map(r=>r?.state).filter(s=>typeof s?.title==='string'&&(s.schedule?.completed===true||/ — Étude terminée$/iu.test(s.title))&&/^\d{4}-\d{2}-\d{2}$/.test(s.date)).sort((a,b)=>b.date.localeCompare(a.date));
  const current=lesson?.isConnected?done.find(s=>s.date==='2026-12-21'&&s.title.split(' — ')[0]==='Face à la tentation'):done[0];
  box.replaceChildren();
  const guest=!current&&!id&&guestDone;
  function toggleMark(){
   const toggle=document.createElement('button');
   toggle.type='button';toggle.textContent=guest?'Annuler sur cet appareil':'Marquer à 5/5';
   toggle.style.cssText='display:block;width:100%;margin:10px auto;padding:10px 4px;border:0;border-radius:10px;background:#98efdb;color:#102335;font-weight:bold;cursor:pointer';
   toggle.onclick=()=>{
    if(account())return refresh();
    guestDone=!guestDone;
    try{if(guestDone)localStorage.setItem(localMark,'done');else localStorage.removeItem(localMark)}catch{}
    refresh();
   };
   box.append(toggle);
  }
  if(!current&&!guest){
   box.textContent=id?'Progression en attente de synchronisation':'Ma progression';
   if(!id){
    const hint=document.createElement('small');
    hint.style.cssText='display:block;margin:8px 0;color:#98efdb';
    hint.textContent='Face à la tentation · 21/12/2026';
    box.append(hint);toggleMark();
    box.append('Sur cet appareil. Connecte-toi pour retrouver ton suivi cloud.');
   }
   const login=document.querySelector('button.tab[data-page="backup"]');
   if(login){const btn=document.createElement('button');btn.type='button';btn.textContent='Mon compte';btn.onclick=()=>login.click();box.append(document.createElement('br'),btn)}
   return;
  }
  const ring=document.createElement('div'),label=document.createElement('div'),name=document.createElement('small');
  ring.style.cssText='box-sizing:border-box;width:85%;aspect-ratio:1;margin:0 auto 12px;border:11px solid #98efdb;border-radius:50%;display:grid;place-items:center;font-size:clamp(24px,3vw,34px);font-weight:800';
  ring.textContent='5/5';ring.setAttribute('role','progressbar');ring.setAttribute('aria-valuemax','5');ring.setAttribute('aria-valuenow','5');ring.setAttribute('aria-label',current?.title||'Face à la tentation');
  label.textContent='Étude terminée';
  name.style.cssText='display:block;color:#98efdb;margin-top:8px';
  name.textContent=guest?'Face à la tentation · 21/12/2026 · Sur cet appareil':current.title.split(' — ')[0]+' · '+current.date.split('-').reverse().join('/');
  box.append(ring,label,name);if(guest)toggleMark();
 }
 refresh();
 window.addEventListener('storage',refresh);
 window.addEventListener('secondbrain:auth-change',refresh);
 window.addEventListener('focus',refresh);
 document.addEventListener('visibilitychange',refresh);
 document.addEventListener('click',()=>requestAnimationFrame(refresh));
 setInterval(()=>{if(!document.hidden&&host.classList.contains('active'))refresh()},2000);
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
 for(const item of Array.from(page.childNodes))if(!item.classList?.contains('sbopen'))original.append(item);
 const card=document.createElement('article');
 card.id='cross-study';
 card.style.cssText='grid-column:1/-1;box-sizing:border-box;width:100%;max-width:720px;margin:auto;padding:clamp(16px,4vw,32px);background:#102335;color:#eff9ff;border-radius:20px;line-height:1.6;overflow-wrap:anywhere';
 page.append(card);
 let i=0;
 function paint(){
 const k=Math.floor(i/3),l=lessons[k];
 card.innerHTML=`<b style="color:#98efdb">21 DÉCEMBRE · ÉTUDE BIBLIQUE</b>
 <h2 style="color:white;margin:8px 0">${l[0]}</h2>
 <div>Parcours de lecture · Thème ${k+1} sur 5 · ${k===4?'10 min':'25 min puis 5 min de pause'} · À ton rythme</div>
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
 const layout=card.parentElement; if(layout!==page){layout.after(original);card.remove()}else card.replaceWith(original);
 document.removeEventListener('visibilitychange',restore);
 }
 setTimeout(restore,end-Date.now()+100);
 document.addEventListener('visibilitychange',restore);
}

// Independent reading workspace. No personal notes or cloud writes.
function synBibleLibrary(){
 if(window!==window.top||document.getElementById('syn-bible'))return;
 const hosts=['page-learning','page-schedule'].map(id=>document.getElementById(id)).filter(Boolean);
 if(!hosts.length)return;
 const books=`Genèse|50|12:1-3|Galates 3:8|La promesse à Abraham
Exode|40|12:21-28|1 Corinthiens 5:7|La Pâque
Lévitique|27|19:18|Matthieu 22:39|Aimer son prochain
Nombres|36|21:4-9|Jean 3:14-15|Le serpent de cuivre
Deutéronome|34|6:4-9|Marc 12:29-30|Aimer Jéhovah
Josué|24|2:1-14|Hébreux 11:31|La foi de Rahab
Juges|21|6:11-16|Hébreux 11:32-34|Gédéon et le courage
Ruth|4|4:13-22|Matthieu 1:5-6|La famille de David
1 Samuel|31|21:1-6|Marc 2:25-26|David et les pains
2 Samuel|24|7:12-16|Luc 1:32-33|Le trône de David
1 Rois|22|19:9-18|Romains 11:2-5|Élie et le sentiment d’être seul
2 Rois|25|5:1-14|Luc 4:27|La guérison de Naamân
1 Chroniques|29|16:8-15|Psaume 105:1-8|Se souvenir des actes de Dieu
2 Chroniques|36|36:22-23|Esdras 1:1-4|La proclamation de Cyrus
Esdras|10|7:10|Jacques 1:22|Étudier et agir
Néhémie|13|8:1-8|Actes 8:30-35|Expliquer une lecture
Esther|10|4:13-16|Proverbes 31:8-9|Parler pour autrui
Job|42|42:1-6|Jacques 5:11|L’endurance de Job
Psaumes|150|110:1|Matthieu 22:41-46|Le Seigneur de David
Proverbes|31|3:11-12|Hébreux 12:5-6|La correction
Ecclésiaste|12|4:9-12|Hébreux 10:24-25|Le soutien mutuel
Chant de Salomon|8|8:6-7|1 Corinthiens 13:4-8|La force de l’amour
Isaïe|66|53:7-8|Actes 8:32-35|Le serviteur souffrant
Jérémie|52|31:31-34|Hébreux 8:8-12|La nouvelle alliance
Lamentations|5|3:21-26|Romains 15:4|Espérer dans l’épreuve
Ézéchiel|48|34:11-16|Jean 10:11-16|Le berger
Daniel|12|7:13-14|Marc 14:62|Le Fils de l’homme
Osée|14|6:6|Matthieu 9:13|La miséricorde
Joël|3|2:28-32|Actes 2:16-21|L’esprit répandu
Amos|9|9:11-12|Actes 15:13-18|Les nations
Abdias|1|1:11-15|Proverbes 24:17|Le malheur d’autrui
Jonas|4|1:17|Matthieu 12:40|Le signe de Jonas
Michée|7|5:2|Matthieu 2:4-6|Bethléem
Nahum|3|1:15|Isaïe 52:7|L’annonce de la paix
Habacuc|3|2:4|Romains 1:17|La foi
Sophonie|3|3:9|Romains 15:5-6|Servir ensemble
Aggée|2|2:6-7|Hébreux 12:26-28|Ce qui demeure
Zacharie|14|9:9|Matthieu 21:4-5|L’entrée du roi
Malachie|4|3:1|Marc 1:2-4|Préparer le chemin
Matthieu|28|4:1-4|Deutéronome 8:3|Répondre à la tentation
Marc|16|6:30-32|1 Rois 19:5-8|Le repos
Luc|24|4:16-21|Isaïe 61:1-2|La bonne nouvelle
Jean|21|1:1-5|Genèse 1:1-5|Le commencement
Actes|28|17:10-12|Proverbes 2:1-5|Examiner les Écritures
Romains|16|4:1-5|Genèse 15:6|La foi d’Abraham
1 Corinthiens|16|10:1-6|Exode 14:21-31|Apprendre du passé
2 Corinthiens|13|8:13-15|Exode 16:16-18|Le partage
Galates|6|5:13-14|Lévitique 19:18|Liberté et amour
Éphésiens|6|6:1-3|Exode 20:12|Le respect des parents
Philippiens|4|4:6-9|Psaume 55:22|Confier ses inquiétudes
Colossiens|4|3:12-14|Proverbes 19:11|Pardonner
1 Thessaloniciens|5|5:11|Hébreux 3:13|S’encourager
2 Thessaloniciens|3|3:7-12|Proverbes 14:23|Le travail
1 Timothée|6|6:6-10|Proverbes 30:7-9|Le contentement
2 Timothée|4|3:14-17|Psaume 119:105|L’utilité des Écritures
Tite|3|2:6-8|1 Timothée 4:12|Donner l’exemple
Philémon|1|1:15-17|Galates 3:28|Accueillir un frère
Hébreux|13|11:17-19|Genèse 22:1-14|Abraham et Isaac
Jacques|5|1:13-15|Genèse 3:1-6|Le désir et le choix
1 Pierre|5|2:21-25|Isaïe 53:4-9|Suivre Jésus
2 Pierre|3|3:8-9|Psaume 90:4|La patience
1 Jean|5|4:7-12|Jean 13:34-35|L’amour fraternel
2 Jean|1|1:5-6|Jean 14:15|Amour et obéissance
3 Jean|1|1:5-8|Hébreux 13:2|L’hospitalité
Jude|1|1:14-15|Genèse 5:21-24|Hénoch
Révélation|22|21:1-5|Isaïe 65:17-19|Une création nouvelle`.split('\n').map(x=>x.split('|'));
 const stages=['Origines et Loi','Histoire d’Israël','Poésie et sagesse','Prophètes','Vie de Jésus','Premiers chrétiens et lettres','Révélation'];
 const authors=['Benoît de Nursie · La Règle de saint Benoît — rythme de vie et repos','Jean Cassien · Les Conférences — attention et discernement','Les Apophtegmes des Pères du désert — réactions aux pensées','Thomas Merton · Nouvelles semences de contemplation — solitude et relations','Thomas Merton · La Sagesse du désert — humilité et compassion'];
 const delays=[1,3,7,14,30];
 const stage=n=>[5,17,22,39,43,65,66].findIndex(x=>n<x);
 const day=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000};
 const box=document.createElement('dialog');
 box.id='syn-bible';box.setAttribute('aria-label','Parcours biblique');
 document.body.append(box);
 const style=document.createElement('style');
 style.textContent=`
 #syn-bible{width:min(94vw,700px);max-width:94vw;max-height:90dvh;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;border:1px solid #477b81;background:#0d2031;color:#eefaff;border-radius:20px;padding:0;text-align:left;font:16px/1.5 system-ui;overflow-wrap:anywhere}
 #syn-bible::backdrop{background:#04101ce0}
 #syn-bible *{box-sizing:border-box}
 #syn-bible section{display:block;padding:16px}
 #syn-bible .sbrow{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0}
 #syn-bible .sbhead{display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:2;background:#102c42;padding:10px 16px;color:#a3efdc}
 #syn-bible :is(button,a,select,textarea),button.sbopen{font:inherit;background:#18394e;color:white;border:1px solid #5c9195;padding:10px 12px;border-radius:12px;min-height:44px;max-width:100%;white-space:normal;cursor:pointer}
 #syn-bible :is(a,button.primary),button.sbopen{display:inline-block;background:#a3efdc;color:#092331;text-decoration:none;font-weight:650}
 button.sbopen{grid-column:1/-1;margin:8px 0}
 #syn-bible :is(select,textarea,progress){display:block;width:100%;margin:6px 0 12px;accent-color:#93eddb}
 #syn-bible :is(p,h2,h3,summary){color:inherit;margin:10px 0}
 #syn-bible h2{font-size:22px}
 #syn-bible :is(small,label){color:#c5dcea}
 #syn-bible details{border-top:1px solid #335065;margin-top:12px}
 #syn-bible summary{cursor:pointer;font-weight:bold}
 #syn-bible .sbpanel{padding:14px;background:#183449;border-radius:14px;margin:12px 0}
 #syn-bible button:disabled{opacity:.48;cursor:default}
 `;
 document.head.append(style);
 function el(p,t,s,c){const v=document.createElement(t);if(s!=null)v.textContent=s;if(c)v.className=c;p.append(v);return v}
 function btn(p,s,fn,c){const v=el(p,'button',s,c);v.type='button';v.onclick=fn;return v}
 function row(p){return el(p,'div',null,'sbrow')}
 function link(p,s,url){const a=el(p,'a',s);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
 function choose(p,title,items,value,change){
 const label=el(p,'label',title),s=el(label,'select');
 items.forEach(([k,v])=>{const o=el(s,'option',v);o.value=k});
 s.value=value;s.onchange=()=>change(Number(s.value));return s
 }
 const head=el(box,'div',null,'sbhead');el(head,'b','PARCOURS · 66 LIVRES');btn(head,'Fermer',()=>box.close());
 const wrap=el(box,'section');
 let key,data,b=0,ch=1,q=0,mode=0,author=0,failed=false,review=false;
 function account(){return 'syn-bible-v1:'+(typeof ProjectCore!=='undefined'&&typeof ProjectCore.scope==='function'?ProjectCore.scope():typeof workAccount==='function'?workAccount():'local')}
 function read(){
 key=account();failed=false;data={};
 try{data=JSON.parse(localStorage.getItem(key)||'{}');if(!data||typeof data!=='object')data={}}catch{failed=true}
 }
 function save(){
 if(key!==account()){box.close();return}
 try{localStorage.setItem(key,JSON.stringify(data));failed=false}catch{failed=true}
 }
 const id=()=>b+'.'+ch;
 function list(){
 const out=[];
 books.forEach((book,n)=>{for(let j=1;j<=Number(book[1]);j++){
 const r=data[n+'.'+j];if(r&&Number.isInteger(r.start)&&Number.isInteger(r.step)&&r.step>=0&&r.step<=5)out.push({n,j,r,due:r.step<5?Math.max(r.start+delays[r.step],(r.last??r.start)+1):Infinity})
 }});return out
 }
 function jump(n,j,rev=false){b=n;ch=j;review=rev;q=0;mode=rev?2:0;drawBibleLibrary();box.scrollTop=0}
 function drawBibleLibrary(){
 wrap.replaceChildren();
 const records=list(),today=day(),due=records.filter(x=>x.due<=today).sort((x,y)=>x.due-y.due);
 const counts=books.map((_,n)=>records.filter(x=>x.n===n).length);
 const book=books[b],label=book[0]+' '+ch,cur=records.find(x=>x.n===b&&x.j===ch);
 const done=counts.filter((x,n)=>x===Number(books[n][1])).length;
 el(wrap,'small',records.length+' / 1 189 chapitres étudiés · '+done+' / 66 livres terminés');
 const meter=el(wrap,'progress');meter.max=1189;meter.value=records.length;meter.setAttribute('aria-label','Chapitres étudiés');
 el(wrap,'small',failed?'Stockage indisponible. Garde la fenêtre ouverte.':'Suivi sur cet appareil uniquement · aucune réponse enregistrée.');
 const rev=el(wrap,'details');el(rev,'summary','Révisions du jour · '+due.length);
 el(rev,'p','Rappels à J+1, 3, 7, 14 et 30. Une révision par chapitre et par jour au maximum. Les rappels apparaissent ici.');
 const next=records.filter(x=>x.due>today&&Number.isFinite(x.due)).sort((x,y)=>x.due-y.due)[0];
 if(next)el(rev,'small','Prochaine échéance le '+new Date(next.due*86400000).toLocaleDateString('fr-CA',{timeZone:'UTC'}));
 const queue=row(rev);due.slice(0,12).forEach(x=>btn(queue,books[x.n][0]+' '+x.j+' · J+'+delays[x.r.step],()=>jump(x.n,x.j,true)));
 if(due.length>12)el(rev,'small','Les 12 premières révisions sont affichées.');
 choose(wrap,'Étape',stages.map((s,n)=>[n,(n+1)+' · '+s]),stage(b),v=>jump(books.findIndex((_,n)=>stage(n)===v),1));
 choose(wrap,'Livre',books.map((x,n)=>[n,x[0]+' · '+counts[n]+'/'+x[1]]).filter(([n])=>stage(n)===stage(b)),b,v=>jump(v,1));
 choose(wrap,'Chapitre',Array.from({length:+book[1]},(_,i)=>[i+1,(i+1)+(data[b+'.'+(i+1)]?' · étudié':'')]),ch,v=>jump(b,v));
 const routine=el(wrap,'details');el(routine,'summary','Séance de 60 minutes · rythme adaptable');
 el(routine,'p','5 min de prière · 25 min de lecture · 5 min de pause · 15 min de croisements · 5 min de comparaison avec un ouvrage · 5 min d’application et de prière.');
 el(wrap,'h2',(review?'Révision · ':'')+label);
 link(wrap,'Lire sur JW.org ↗','https://wol.jw.org/fr/wol/b/r30/lp-f/nwt/'+(b+1)+'/'+ch);
 const cross=book[0]+' '+book[2]+' ↔ '+book[3]+' · '+book[4];
 const focus=el(wrap,'div',null,'sbpanel');el(focus,'b','Croisement du livre');el(focus,'p',cross);
 el(focus,'small','Relis les deux passages en contexte. Quel lien observes-tu et où s’arrête la comparaison ?');
 choose(wrap,'Ouvrage à comparer',authors.map((s,n)=>[n,s]),author,v=>{author=v;drawBibleLibrary()});
 const questions=['Qui parle ou agit dans ce chapitre ? À qui et dans quelles circonstances ?','Comment résumerais-tu le chapitre avec tes mots ? Quel verset appuie ton résumé ?','Que révèle ce passage sur Jéhovah ou sur les choix humains ?','Quel autre passage éclaire ce chapitre ? Comment son contexte diffère-t-il ?','Que peux-tu rapprocher de l’ouvrage choisi ? Où vois-tu une différence ?','Quel geste concret pourrais-tu essayer aujourd’hui ?'];
 const block=el(wrap,'div',null,'sbpanel');block.setAttribute('aria-live','polite');
 el(block,'small','Question '+(q+1)+' / '+questions.length);el(block,'p',questions[q]);
 const nav=row(block);btn(nav,'Retour',()=>{q--;drawBibleLibrary()}).disabled=q===0;
 if(q<5)btn(nav,'Question suivante',()=>{q++;drawBibleLibrary()},'primary');
 else el(block,'small','Fin de la séance · fais le bilan avec tes propres mots.');
 const modes=[['Étudier avec ChatGPT','Explique brièvement le contexte historique, le genre et les personnages, puis pose la question choisie sans donner sa réponse.'],['Approfondir','Cherche deux passages qui éclairent précisément ce chapitre, dans deux autres livres bibliques. Explique le lien et ses limites. Si une prophétie est évoquée, distingue texte et interprétations.'],['Tester mes connaissances','Fais un quiz progressif de trois questions sur ce chapitre. Attends ma réponse avant chaque correction et cite le verset pertinent.']];
 choose(wrap,'Accompagnement',modes.map(([s],n)=>[n,s]),mode,v=>{mode=v;drawBibleLibrary()});
 const prompt=['Guide-moi en français simple dans une étude de '+label+'. Privilégie la Traduction du monde nouveau sur jw.org. Vérifie les références.','Repère pour le livre entier (ne force pas de lien avec le chapitre) : '+cross,'Question de départ : '+questions[q],'Piste facultative : '+authors[author]+'. Compare seulement si pertinent. Distingue le texte biblique, les interprétations et l’application. Ne fabrique aucune citation.',modes[mode][1],'Une question à la fois. Attends ma réponse.'].join('\n');
 el(wrap,'small','Le lien transmet cette consigne à ChatGPT dans l’adresse. Tu peux aussi la copier.');
 const show=el(wrap,'details');el(show,'summary','Voir ou copier la consigne');const field=el(show,'textarea');field.rows=6;field.readOnly=true;field.value=prompt;field.setAttribute('aria-label','Consigne');
 btn(show,'Copier',async e=>{const target=e.currentTarget;try{await navigator.clipboard.writeText(prompt);target.textContent='Copié'}catch{field.focus();field.select();target.textContent='Sélectionné · utilise Copier'}});
 link(row(wrap),modes[mode][0]+' ↗','https://chatgpt.com/?q='+encodeURIComponent(prompt));
 const actions=row(wrap);
 if(!cur)btn(actions,'Marquer comme étudié',()=>{data[id()]={start:day(),step:0};data.resume=[b,ch];save();drawBibleLibrary()},'primary');
 else{
 if(cur.due<=today)btn(actions,'Valider la révision J+'+delays[cur.r.step],()=>{cur.r.step++;cur.r.last=day();save();review=false;drawBibleLibrary()},'primary');
 else el(actions,'small',cur.r.step===5?'Cinq révisions terminées':'Chapitre étudié · '+cur.r.step+'/5 révisions');
 btn(actions,'Annuler le suivi du chapitre',()=>{if(confirm('Retirer uniquement le suivi de '+label+' et ses révisions ?')){delete data[id()];save();drawBibleLibrary()}});
 }
 if(ch<+book[1]||b<65)btn(actions,'Chapitre suivant →',()=>{const n=ch<+book[1]?b:b+1,j=n===b?ch+1:1;data.resume=[n,j];save();jump(n,j)});
 }
 function open(){
 if(!key||key!==account()||!failed)read();
 const [n,j]=Array.isArray(data.resume)?data.resume:[0,1];
 author=0;
 if(Number.isInteger(n)&&books[n]&&Number.isInteger(j)&&j>=1&&j<=+books[n][1])jump(n,j);else jump(0,1);
 box.showModal();
 }
 hosts.forEach(h=>{const launch=btn(h,'Bibliothèque biblique · 66 livres',open,'sbopen');h.prepend(launch)});
 window.addEventListener('secondbrain:auth-change',()=>{box.close();wrap.replaceChildren();key=null;data={}});
 window.addEventListener('storage',e=>{if(e.key===key&&box.open){read();drawBibleLibrary()}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',synBibleLibrary,{once:true});
else synBibleLibrary();
