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
    fr.style.cssText='width:100%;height:100%;border:0;display:block';fr.title='Welson ECE';fr.allow='camera; microphone; fullscreen';fr.srcdoc="<!doctype html><html lang=fr><meta charset=utf-8><meta name=viewport content=\"width=device-width,initial-scale=1\"><title>Welson · Synapse Lab ECE<\/title>\n<style>\n*{box-sizing:border-box}body{background:#f3efe6;color:#283b34;font:16px/1.5 system-ui;margin:auto;max-width:860px;padding:16px}header,nav{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}small,summary{font-size:14px}h1{font:38px Georgia;margin:10px 0}button,input,select{font:inherit;border:1px solid #cdc8b9;padding:11px;border-radius:14px;background:#fffdf7;color:inherit;max-width:100%}button,summary{cursor:pointer}button:disabled{opacity:.5}.on{background:#185749;color:white}section,details{background:#fffdf8;border-radius:20px;padding:16px;margin:14px 0}figure{margin:0;background:#1c322e;border-radius:16px;position:relative;overflow:hidden;color:white;text-align:center}video,canvas{width:100%;max-height:48vh;object-fit:contain;vertical-align:middle}#hint{padding:34px 8px}nav{justify-content:start;margin:10px 0}form{display:flex;gap:6px}input[type=text]{min-width:0;flex:1}#answer{white-space:pre-wrap;overflow-wrap:anywhere}a{color:#146251}#refs a{display:block;margin:9px 0}#status{color:#805020}#search{width:100%}summary{font-weight:600}\n<\/style>\n<header><div><small>SYNAPSE　/　LAB ECE<\/small><h1>Welson<\/h1><\/div><select id=\"level\" aria-label=\"Précision\"><option>Explication simple<\/option><option>Analyse technique<\/option><\/select><\/header>\n<figure><div id=\"hint\">Caméra éteinte<\/div><video playsinline muted autoplay hidden><\/video><canvas hidden><\/canvas><\/figure><div id=\"slot\"><\/div>\n<nav><button id=\"cam\">Ouvrir la caméra<\/button><button id=\"snap\" disabled>Capturer<\/button><button id=\"clear\" hidden>Effacer la photo<\/button><button id=\"pick\">Importer une photo<\/button><input hidden type=file accept=\"image/*\" id=\"file\"><\/nav>\n<small id=\"status\" role=status><\/small>\n<section><strong id=\"mode\">Recherche locale · 77 cours<\/strong>\n<p id=\"answer\" aria-live=polite>Quel composant ou problème veux-tu comprendre ? Indique la référence visible et ce que tu observes.<\/p>\n<div id=\"refs\"><\/div>\n<form><input type=text aria-label=\"Question\" id=\"question\" placeholder=\"Ex. capteur de pression\"><button class=on>Envoyer<\/button><\/form>\n<nav><button id=\"mic\">Dicter<\/button><button id=\"read\">Lire la réponse<\/button><button id=\"stop\">Silence<\/button><\/nav>\n<div hidden><label><input type=checkbox id=\"cloud\" disabled> Utiliser l’IA distante<\/label><br><label><input type=checkbox id=\"attach\" disabled> Joindre la photo à cette demande<\/label>\n<p><small id=\"privacy\">Sans serveur configuré, Welson recherche uniquement dans les thèmes des cours. Aucune analyse d’image locale.<\/small><\/p><\/div>\n<small>Ne manipule pas d’équipement sous tension sur la base d’une réponse. Ne partage aucune image confidentielle.<\/small><\/section>\n<details><summary>Commandes vocales et confidentialité<\/summary><p>Touche Dicter avant chaque commande. Dis « ouvre la caméra », « capture », « efface la photo », « ferme la caméra », « lis la réponse » ou pose une question. Le navigateur peut transmettre ta voix à son service de reconnaissance. Les images sont traitées localement.<\/p><\/details>\n<details><summary>Consulter les 77 cours<\/summary><input id=\"search\" placeholder=\"Thème ou code ECEA\"><div id=\"catalog\"><\/div><\/details>\n<script>\nconst courses=[[\"5305\", \"Linux System Programming and Introduction to Buildroot \", \"Advanced Embedded Linux Development\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/embedded-systems/ecea-5305-linux-system\", [\"Linux System Programming Toolchains\", \"File IO, Process Management, Basics\", \"Threads Multithreading, Introduction Buildroot\", \"Time Sockets\"]], [\"5306\", \"Linux Kernel Programming and Introduction to Yocto \", \"Advanced Embedded Linux Development\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/embedded-systems/ecea-5306-linux-kernel\", [\"Device Drivers Yocto\", \"Linux Character Drivers Debugging\", \"Concurrency Linux Kernel\", \"Kernel sleeping ioctl\"]], [\"5307\", \"Embedded System Topics and Project \", \"Advanced Embedded Linux Development\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/embedded-systems/ecea-5307-embedded-system\", [\"Final Project Overview Agile Scrum\", \"Final Project Sprint 1, Device\", \"Final Project Sprint 2, Development\", \"Final Project Sprint 3 Demo,\"]], [\"5315\", \"Concept and Practices \", \"Real-Time Embedded Systems\\u00a0Specialization (3 credits)\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5315-concept-and-practices\", [\"Exploration RT Challenges Concepts\", \"Quality Service Theory from Best\", \"Scheduling Concept Real-Time Services\", \"Overview Real-time hardware architectures software\"]], [\"5316\", \"Theory and Analysis \", \"Real-Time Embedded Systems\\u00a0Specialization (3 credits)\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5316-theory-and-analysis\", [\"Real-Time Scheduling Rate Monotonic Least\", \"Service Design Feasibility Analysis Practice\", \"Dynamic priority Earliest Deadline First\", \"Synchronization Bounded vs. Unbounded Blocking\"]], [\"5317\", \"Mission-Critical, SW Applications \", \"Real-Time Embedded Systems\\u00a0Specialization (3 credits)\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5317-mission-critical-sw-applications\", [\"Device I/O interfaces Drivers Real-time\", \"Fault Tolerant Memory Storage Mission\", \"Solving performance reliability defects real-time\", \"Difference between high availability high\"]], [\"5318\", \"Real-Time Embedded Systems Project \", \"Real-Time Embedded Systems\\u00a0Specialization (3 credits)\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5318-real-time-embedded-systems-project\", [\"RTES Project Goals Objectives\", \"Completion RTES Project Preliminary\", \"Timing Analysis \\u2014 Comparison\", \"Methods System Verification Validation\", \"Final Project Review Presentation\"]], [\"5340\", \"Sensors and Sensor Circuit Design \", \"Embedding\\u00a0Sensors and Motors\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5340-sensor-and-sensor-circuit-design\", [\"Thermal Sensors\", \"Sensor Development Kit Prototyping\", \"Rotary Flow Sensors\", \"Amplifiers Sensor Noise\", \"Course Project\"]], [\"5341\", \"Motors and Motor Control Circuits \", \"Embedding\\u00a0Sensors and Motors\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5341-motors-and-motor-control-circuits\", [\"AC Motor Design\", \"AC Motor Control\", \"DC Motors\", \"DC Motor Control Stepper\", \"Course Project\"]], [\"5342\", \"Pressure, Force, Motion, and Humidity Sensors \", \"Embedding\\u00a0Sensors and Motors\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5342-pressure-force-motion-and-humidity-sensors\", [\"Pressure Sensors\", \"Force Strain Sensors Touch\", \"Position, Acceleration, Velocity Sensors\", \"Motion, Distance, Humitidy Sensors\", \"Course Project\"]], [\"5343\", \"Sensor Manufacturing and Process Control \", \"Embedding\\u00a0Sensors and Motors\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5343-sensor-manufacturing-and-process-control\", [\"Process Control\", \"Sensor Characterization\", \"Advanced Sensors\", \"Sensor Manufacturing\", \"Course Projects\"]], [\"5346\", \"User Experience Interface\\u00a0Design for Embedded Systems \", \"Embedded Interface Design\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5346-user-experience-interface-design-embedded\", [\"UX UI\", \"UX Analysis Planning\", \"UX Research\", \"UX Design\", \"UX Verification Validation\"]], [\"5347\", \"Rapid Prototyping of Embedded Interface Designs \", \"Embedded Interface Design\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5347-rapid-prototyping-embedded-interface-designs\", [\"Rapid Prototyping\", \"Prototyping Device UIs\", \"Prototyping Embedded Devices\", \"Design IoT Devices\"]], [\"5348\", \"M2M and IoT Interface Design and Protocols \", \"Embedded Interface Design\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5345-m2m-and-iot-interface-design-and-protocols\", [\"M2M & IoT\", \"Cloud IoT\", \"Communications Protocols\", \"Other Cloud IoT Elements\"]], [\"5349\", \"Electric Vehicle Sensors \", \"Sensors for a Carbon Free World\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/embedded-systems/ecea-5349-electric-vehicle\", [\"Electric Vehicles Work\", \"Major Electrical Components\", \"Battery Charging Measurement\", \"Sensors Critical EV Performance\"]], [\"5350\", \"Wind Turbine Sensors \", \"Sensors for a Carbon Free World\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/computer-engineering-embedded-systems/ecea-5350\", [\"Wind Turbines Work\", \"Electromechanical Components\", \"Power Generation Monitoring\", \"Sensors Critical Wind Turbine Efficiency\"]], [\"5351\", \"Solar Power Sensors \", \"Sensors for a Carbon Free World\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/embedded-systems/ecea-5351-solar-power-sensors\", [\"Solar Panels Work\", \"Solar Electronic Components\", \"Power Generation\", \"Sensors Critical Solar Farm Efficiency\"]], [\"5360\", \"Introduction to FPGA Design for Embedded Systems \", \"FPGA Design for Embedded Systems\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5360-introduction-fpga-design-embedded-systems\", [\"What's this programmable logic stuff\", \"FPGA Architectures: SRAM, FLASH, Anti-fuse\", \"Programmable logic design using schematic\"]], [\"5361\", \"Hardware Description Languages for FPGA Design (0.8\\u00a0credits)\", \"FPGA Design for Embedded Systems\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5361-hardware-description-languages-fpga-design\", [\"Basics VHDL\", \"VHDL Logic Design Techniques\", \"Basics Verilog\", \"Verilog System Verilog Design Techniques\"]], [\"5362\", \"FPGA Softcore Processors and IP Acquisition \", \"FPGA Design for Embedded Systems\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5362-fpga-softcore-processors-and-ip-acquisition\", [\"Softcore Processor Development Flow\", \"Writing Software Softcore Processors\", \"IP Acquisition Integration\", \"Introducing ModelSim Simulation Verification\"]], [\"5363\", \"Building FPGA Projects (0.6\\u00a0credits)\", \"FPGA Design for Embedded Systems\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5363-fpga-capstone-building-fpga-projects\", [\"Hands on: Altera MAX10 Hardware\", \"Develop Mixed Signal System\", \"Create System on Chip NIOS\", \"Software System on Chip\"]], [\"5370\", \"Network Systems Foundations \", \"Network Systems: Principles and Practice (Linux and Cloud Networking)\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/computer-engineering-embedded-systems/ecea-5370\", [\"Link Layer\", \"Network Layer\", \"Transport Layer\", \"Application Layer\", \"Network Security\"]], [\"5371\", \"Network Principles in Practice: Linux Networking \", \"Network Systems: Principles and Practice (Linux and Cloud Networking)\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/computer-engineering-embedded-systems/ecea-5371\", [\"Linux Networking\", \"IP Layer Linux Networking\", \"Creating Gateway Linux\", \"Virtual Networking Linux\", \"Kubernetes Networking Linux\"]], [\"5372\", \"Network Principles in Practice: Cloud Networking \", \"Network Systems: Principles and Practice (Linux and Cloud Networking)\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/computer-engineering-embedded-systems/ecea-5372\", [\"Cloud Background\", \"Understanding Creating VPCs\", \"Wide Area Network (WAN)\", \"Network Services\", \"Hybrid Networks\"]], [\"5375\", \"Microcontrollers: Basic Architecture and Design \", \"MCU Architecture, Design Optimization and AI at the Edge\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ece-coursera/curriculum/computer-engineering-embedded-systems/ecea-5375-microcontrollers-basic-architecture-and-design\", [\"MCU Background Analysis\", \"MCU Components\", \"MCU Power Control Timing\", \"MCU Processors\", \"MCU Processor Details\"]], [\"5376\", \"Microcontrollers: Memory and Peripheral Interface Design \", \"MCU Architecture, Design Optimization and AI at the Edge\", null, []], [\"5377\", \"Microcontrollers: Intelligent DMA and AI at the Edge \", \"MCU Architecture, Design Optimization and AI at the Edge\", null, []], [\"5385\", \"Industrial IoT Markets and Security \", \"Developing Industrial Internet of Things\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5385-industrial-iot-markets-and-security\", [\"Market Overview, Key Skills\", \"Platforms, Software Services\", \"Top 5 application areas,\", \"Networking, wireless communication providers\", \"Security\"]], [\"5386\", \"Project Planning and Machine Learning \", \"Developing Industrial Internet of Things\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5386-project-planning-and-machine-learning\", [\"Project Planning Staffing\", \"Sensors File Systems\", \"Machine Learning\", \"Big Data Analytics\"]], [\"5387\", \"Modeling and Debugging Embedded Systems \", \"Developing Industrial Internet of Things\", \"https://www.colorado.edu/ecee/online-masters/curriculum/embedded-systems/ecea-5387-modeling-and-debugging-embedded-systems\", [\"SystemC, Trimble Engineering Guest Speakers\", \"Deep Dive: Automotive Transportation\", \"Debugging Deeply Embedded Systems, Lauterbach\", \"Promoting Technical Ideas, Learning from\"]], [\"5900\", \"Introduction to Modeling for Formal Verification \", \"Fundamentals of Model Checking\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/computer-engineering-embedded-systems/ecea-5900\", [\"Model Checking\", \"Modeling\", \"Modeling System Composition\", \"Final Project\"]], [\"5901\", \"Temporal Logic Model Checking \", \"Fundamentals of Model Checking\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/computer-engineering-embedded-systems/ecea-5901\", [\"Linear Time Properties\", \"Linear Time Logic\", \"Computation Tree Logic\", \"Symbolic CTL Model Checking\"]], [\"5902\", \"Model Checking with SAT and SMT \", \"Fundamentals of Model Checking\", null, []], [\"5934\", \"Design \", \"Engineering Genetic Circuits\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ece-coursera/curriculum/course-list\", []], [\"5935\", \"Modeling and Analysis \", \"Engineering Genetic Circuits\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ece-coursera/curriculum/course-list\", []], [\"5936\", \"Abstraction Methods \", \"Engineering Genetic Circuits\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ece-coursera/curriculum/course-list\", []], [\"5600\", \"First Order Optical System Design \", \"Optical Engineering\", \"https://www.colorado.edu/ecee/online-masters/curriculum/photonics-and-optics/ecea-5600-first-order-optical-systems-design\", [\"Geometrical Optics\", \"Optical System Design OpticStudio\", \"First Order Ray Tracing\", \"Thick Optics Mirrors\", \"First Order Ray Tracing\"]], [\"5601\", \"Optical Efficiency and Resolution \", \"Optical Engineering\", \"https://www.colorado.edu/ecee/online-masters/curriculum/photonics-and-optics/ecea-5601-optical-efficiency-and-resolution\", [\"Geometrical Optics Gaussian Beams\", \"Maxwell's Equations\", \"Impulse Responses Transfer Functions\", \"Finite Aperture Optics\", \"Radiometry\"]], [\"5602\", \"Design of High-Performance Optical Systems \", \"Optical Engineering\", \"https://www.colorado.edu/ecee/online-masters/curriculum/photonics-and-optics/ecea-5602-design-high-performance-optical-systems\", [\"Chromatic Aberrations\", \"Ray Aberrations\", \"Field Curvature Distortion\", \"Techniques Reduction Aberrations\", \"Optical Components\"]], [\"5605\", \"Light Emitting Diodes and Semiconductors Lasers \", \"Active Optical Devices\", \"https://www.colorado.edu/ecee/online-masters/curriculum/photonics-and-optics/ecea-5605-light-emitting-diodes-and-semiconductor\", [\"Semiconductor fundamentals\", \"Radiative recombination semiconductors\", \"Light Emitting Diode\", \"Fundamentals semiconductor lasers\", \"Semiconductor Laser Design\", \"Advanced Semiconductor Laser\"]], [\"5606\", \"Nanophotonics and Detectors \", \"Active Optical Devices\", \"https://www.colorado.edu/ecee/online-masters/curriculum/photonics-and-optics/ecea-5606-nanophotonics-and-detectors\", [\"Quantum Cascade Lasers\", \"Confined photons\", \"Photonic Detection\", \"Metal Insulator Semiconductor\", \"Charge-Coupled Devices (CCDs)\", \"P/N Junctions Avalanche\"]], [\"5607\", \"Displays \", \"Active Optical Devices\", \"https://www.colorado.edu/ecee/online-masters/curriculum/photonics-and-optics/ecea-5607-displays\", [\"Liquid Crystal Displays\", \"Electroluminescent Displays\", \"E-ink, Electrowetting, & Plasma Displays\"]], [\"5610\", \"Foundations of Quantum Mechanics \", \"Quantum Mechanics for Engineers\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/photonics-and-optics/ecea-5610-foundations\", [\"Wave-particle Duality Schr\\u00f6dinger\", \"One-dimensional Potential Problems\", \"Operators Measurements 1\", \"Operators Measurements 2\", \"Time Evolution Quantum\", \"Ensembles Identical Particles\"]], [\"5611\", \"Theory of Angular Momentum \", \"Quantum Mechanics for Engineers\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/photonics-and-optics/ecea-5611-theory-angular\", [\"Orbital Angular Momentum Hydrogen Atom\", \"Rotation Angular Momentum\", \"General Theory Angular Momentum\"]], [\"5612\", \"Approximation Methods \", \"Quantum Mechanics for Engineers\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/photonics-and-optics/ecea-5612-approximation\", [\"Time-independent Perturbation Theory part 1\", \"Time-dependent Perturbation Theory part 2\", \"Other Approximation Methods\"]], [\"5630\", \"Semiconductor Physics \", \"Semiconductor Devices\", \"https://www.colorado.edu/ecee/online-masters/curriculum/photonics-and-optics/ecea-5630-semiconductor-physics\", [\"Quantum Theory Semiconductors\", \"Carrier Statistics\", \"Currents Semiconductor\", \"Carrier Dynamics\"]], [\"5631\", \"Diode: pn Junction and Metal Semiconductor Contact \", \"Semiconductor Devices\", \"https://www.colorado.edu/ecee/online-masters/curriculum/photonics-and-optics/ecea-5631-diode-pn-junction-and-metal-semiconductor\", [\"PN Junction at Equilibrium\", \"PN Junction Under Bias\", \"Metal-Semiconductor Contact\", \"Optoelectronic Devices\"]], [\"5632\", \"Transistor: Field Effect Transistor and Bipolar Junction Transistor \", \"Semiconductor Devices\", \"https://www.colorado.edu/ecee/online-masters/curriculum/photonics-and-optics/ecea-5632-transistor-field-effect-transistor-and\", [\"Metal-Oxide-Semiconductor (MOS) Device\", \"MOS Field Effect Transistor (MOSFET)\", \"Bipolar Junction Transistor (BJT)\"]], [\"5700\", \"Introduction to Power Electronics (0.8\\u00a0credits)\", \"Power Electronics\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5700-introduction-power-electronics\", [\"Introduction\", \"Principles Steady State Analysis\", \"Steady-state equivalent circuit modeling, losses, efficiency\"]], [\"5701\", \"Converter Circuits \", \"Power Electronics\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5701-converter-circuits\", [\"Switch Realization\", \"Power Semiconductor Switches\", \"Discontinuous Conduction Mode\", \"Converter Circuits\"]], [\"5702\", \"Converter Control \", \"Power Electronics\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5702-converter-control\", [\"AC Equivalent Circuit Modeling\", \"Converter Transfer Functions - Part\", \"Converter Transfer Functions - Part\", \"Controller Design\"]], [\"5703\", \"Magnetics Design \", \"Power Electronics\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5703-magnetics-power-converters\", [\"Basic Magnetics\", \"AC Copper Losses\", \"Inductor Design\", \"Transformer Design\"]], [\"5705\", \"Averaged Switch Modeling and Simulation (0.8\\u00a0credits)\", \"Modeling, Control of Power Electronics\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5705-averaged-switch-modeling-and-simulation\", [\"Modeling, Control Simulation Switched-Mode Power Converters\", \"Techniques Design Oriented Analysis: Feedback Theorem\", \"Averaged Switch Modeling Averaged Circuit Simulations\"]], [\"5706\", \"Technical Design-Oriented Analysis (0.6\\u00a0credits)\", \"Modeling, Control of Power Electronics\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5706-techniques-design-oriented-analysis\", [\"Extra Element Theorem\", \"N Extra Element Theorem (NEET)\"]], [\"5707\", \"Input Filter Design \", \"Modeling, Control of Power Electronics\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5707-input-filter-design\", [\"Input Filter Design\", \"Single-Stage Input Filter Design\", \"Multi-Stage Input Filter Design\"]], [\"5708\", \"Current-Mode Control (1.2\\u00a0credits)\", \"Modeling, Control of Power Electronics\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5708-current-mode-control\", [\"Simple Model\", \"More Accurate Model\", \"High-Frequency Effects Peak Current Mode\", \"Average Current Mode Control\"]], [\"5709\", \"Modeling and Control of Single-Phase Rectifiers and Inverters \", \"Modeling, Control of Power Electronics\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5709-modctrl-1-phase-rectinv\", [\"Grid-Tied Power Electronics\", \"Control Power Factor Correction Rectifiers\", \"Modeling Control Single-Phase Inverters\"]], [\"5715\", \"Power Electronics Capstone Project (1.2\\u00a0credits)\", \"Power Electronics Project Course (1.2 credits)\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5715-capstone-design-project-power-electronics\", [\"Introduction Power Stage Design\", \"Power Stage Design Documentation\", \"Preliminary Controller Design\", \"Preliminary Controller Design Documentation\", \"Complete Design\", \"Complete Design Documentation\"]], [\"5716\", \"Open-Loop Photovoltaic Power Electronics Laboratory \", \"Photovoltaic Power Electronics\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/power-electronics/ecea-5716-open-loop\", [\"Open Loop PV Power\", \"Direct Energy Transfer System\", \"Software Tools Pulse-Width Modulator\", \"Open-Loop DC-DC Converter\", \"Simulation Averaged Switch Model\", \"Final Project: Experiment 3\"]], [\"5717\", \"Closed-Loop Photovoltaic Power Electronics Laboratory \", \"Photovoltaic Power Electronics\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/power-electronics/ecea-5717-closed-loop\", [\"Open Loop PV Power Electronics\", \"AC Modeling Measurement\", \"Experiment 4\", \"Closed-Loop Control\", \"Experiment 5\"]], [\"5718\", \"Photovoltaic Power Electronics Battery Management Laboratory \", \"Photovoltaic Power Electronics\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/power-electronics/ecea-5718-photovoltaic-power\", [\"Photovoltaic Power Electronics Battery Management\", \"Maximum Power Point Tracking\", \"Experiment 6 Report\", \"Battery Management\", \"Experiment 7 Report\"]], [\"5721\", \"Introduction to Power Switches (0.6\\u00a0credits)\", \"Power Semiconductor Devices\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/power-electronics/ecea-5721-introduction-power\", [\"Power semiconductor device basics\", \"Key power semiconductor devices\", \"Power device data sheets\", \"Power device losses switching circuits\"]], [\"5722\", \"High-Voltage p-n and Schottky Diodes \", \"Power Semiconductor Devices\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/power-electronics/ecea-5722-high-voltage-p-n-and\", [\"Semiconductor physics background\", \"Schottky diodes\", \"p-n Diodes\", \"Power diode losses\"]], [\"5723\", \"MOSFETs, IGBTs and more \", \"Power Semiconductor Devices\", null, []], [\"5724\", \"Power Device Fabrication \", \"Power Semiconductor Devices\", null, []], [\"5730\", \"Introduction to Battery-Management Systems (0.8\\u00a0credits)\", \"Algorithms for Battery Management Systems\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5730-introduction-battery-management-systems\", [\"Battery boot camp\", \"lithium-ion cells work\", \"BMS sensing high-voltage control\", \"BMS design requirements 2-5\", \"are cells made? can\"]], [\"5731\", \"Equivalent Circuit Cell Model Simulation \", \"Algorithms for Battery Management Systems\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5731-equivalent-circuit-cell-model-simulation\", [\"Defining equivalent-circuit model\", \"Identifying parameters static\", \"Identifying parameters dynamic\", \"Simulating battery packs\", \"Co-simulating battery electric-vehicle\", \"Capstone project\"]], [\"5732\", \"Battery State-of-Charge (SOC) Estimation \", \"Algorithms for Battery Management Systems\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5732-battery-state-charge-soc-estimation\", [\"importance good SOC\", \"Introducing linear Kalman\", \"Coming understand linear\", \"Cell SOC estimation\", \"Cell SOC estimation\", \"Improving computational efficiency\", \"Capstone project\"]], [\"5733\", \"Battery State-of-Health (SOH) Estimation \", \"Algorithms for Battery Management Systems\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5733-battery-state-health-soh-estimation\", [\"does lithium-ion cell\", \"Total-least-squares battery-cell capacity\", \"Simplified total-least-squares battery-cell\", \"write code different\", \"Kalman-filter approach total\", \"Capstone project\"]], [\"5734\", \"Battery Pack Balancing and Power Estimation \", \"Algorithms for Battery Management Systems\", \"https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/ecea-5734-battery-pack-balancing-and-power-estimation\", [\"Passive balancing methods\", \"Active balancing methods\", \"find available battery\", \"find available battery\", \"Future Battery-Management-System Algorithms\", \"Capstone project\"]], [\"5800\", \"Modeling of Feedback Systems \", \"Control Systems Analysis\\u00a0Specialization (3 credits)\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/systems-and-controls/ecea-5800-modeling-feedback\", [\"Control Systems Laplace Transforms\", \"Modeling Physical Systems\", \"Block Diagram Analysis Dynamic\", \"Transient Step Response Specifications\", \"Modeling From Transient Response\"]], [\"5801\", \"Frequency Domain \", \"Control Systems Analysis\\u00a0Specialization (3 credits)\", null, []], [\"5802\", \"State-Space Domain Design \", \"Control Systems Analysis\\u00a0Specialization (3 credits)\", null, []], [\"5850\", \"Kalman-Filter Boot Camp and State-Estimation Application \", \"Applied Kalman Filtering\\u00a0Specialization (3.2 credits)\", \"https://www.colorado.edu/ecee/ecea-5850-kalman-filter-boot-camp-and-state-estimation-application\", [\"purpose Kalman filter?\", \"do I need know about\", \"do I need know about\", \"State-estimation application Kalman filter\"]], [\"5851\", \"Kalman Filter Deep Dive and Target-Tracking Application \", \"Applied Kalman Filtering\\u00a0Specialization (3.2 credits)\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/systems-and-controls/ecea-5851-kalman-filter\", [\"Deriving linear Kalman filter\", \"Making linear Kalman filter bulletproof\", \"Extensions refinements linear Kalman filters\", \"Target-tracking application using linear Kalman\"]], [\"5852\", \"Nonlinear Kalman Filters, Parameter-Estimation Application \", \"Applied Kalman Filtering\\u00a0Specialization (3.2 credits)\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/systems-and-controls/ecea-5852-nonlinear-kalman\", [\"extended Kalman filter\", \"sigma-point (unscented) Kalman filter\", \"Extensions refinements nonlinear Kalman filters\", \"Parameter estimation joint estimation\"]], [\"5853\", \"Particle Filters and Navigation Application \", \"Applied Kalman Filtering\\u00a0Specialization (3.2 credits)\", \"https://www.colorado.edu/ecee/academics/online-programs/ms-ee-coursera/curriculum/systems-and-controls/ecea-5853-particle-filters\", [\"brute-force solution highly nonlinear systems\", \"approximate multidimensional integrals efficiently\", \"Developing refining particle-filter algorithm\", \"Navigation application using particle filter\"]]];\nconst $=id=>document.getElementById(id),v=document.querySelector('video'),c=document.querySelector('canvas'),note=t=>$('status').textContent=t,answer=t=>$('answer').textContent=t;\nconst norm=t=>t.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();\nfunction rank(t){\nlet a=norm(t),keys=a.split(' ').filter(k=>k.length>2&&!['une','les','des','est','pour','comment','que','welson','mon','sur','qui','avec','dans','mes'].includes(k));\nlet rules=[[/pression|humidite|mouvement/,'5342'],[/temperature|thermi|thermocouple|ntc|debit/,'5340'],[/moteur|pwm/,'5341'],[/solaire|photovol/,'5351'],[/eolien/,'5350'],[/batterie/,'5730'],[/capteur/,'5340'],[/industriel|iiot/,'5385'],[/fpga/,'5360'],[/reseau/,'5370'],[/convertisseur|boost|buck/,'5701'],[/microcontroleur/,'5375']];\nreturn courses.map(x=>[x,(a.includes(x[0])?100:0)+rules.reduce((n,[r,id],i)=>n+(id===x[0]&&r.test(a)?30-i:0),0)+keys.filter(k=>norm([x[1],x[2],...x[4]].join(' ')).includes(k)).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}\nfunction links(el,items){el.replaceChildren();for(let [id,t,g,u,h] of items){let a=document.createElement('a');a.textContent=id+' · '+t;a.href=u||'https://www.colorado.edu/ecee/academics/online-programs/ms-ece-coursera/curriculum/course-list';a.target='_blank';a.rel='noopener';el.append(a,document.createElement('br'))}}\n$('search').oninput=()=>links($('catalog'),$('search').value?rank($('search').value):courses);$('search').oninput()\nlet stream,epoch=0,rec,busy=false;\nfunction closeCam(){epoch++;stream?.getTracks().forEach(t=>t.stop());stream=null;v.srcObject=null;v.hidden=true;$('snap').disabled=true;$('cam').textContent='Ouvrir la caméra';$('hint').hidden=!c.hidden}\nfunction erase(){c.width=0;c.hidden=true;$('clear').hidden=true;$('attach').checked=false;$('attach').disabled=true;$('hint').hidden=!!stream;v.hidden=!stream}\nasync function openCam(){if(stream)return;let n=++epoch;try{let s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(n!==epoch){s.getTracks().forEach(t=>t.stop());return}stream=s;erase();v.srcObject=s;await v.play();$('snap').disabled=false;$('cam').textContent='Fermer la caméra';note('Aperçu local')}catch{closeCam();note('Caméra indisponible. Vérifie HTTPS et les permissions ou importe une photo.')}}\n$('cam').onclick=()=>stream?closeCam():openCam();\nfunction photo(src,w,h){if(!w)return;let scale=Math.min(1,1280/Math.max(w,h));c.width=w*scale;c.height=h*scale;c.getContext('2d').drawImage(src,0,0,c.width,c.height);c.hidden=false;closeCam();$('clear').hidden=false;$('attach').checked=false;$('attach').disabled=!$('cloud').checked;note('Photo locale · caméra arrêtée')}\n$('snap').onclick=()=>photo(v,v.videoWidth,v.videoHeight);$('clear').onclick=()=>{erase();note('Photo effacée')};$('pick').onclick=()=>$('file').click();$('file').onchange=async e=>{try{let img=await createImageBitmap(e.target.files[0]);photo(img,img.width,img.height);img.close()}catch{note('Format non pris en charge')}e.target.value=''};\ndocument.addEventListener('visibilitychange',()=>{if(document.hidden){closeCam();rec?.abort();window.speechSynthesis?.cancel()}})\nlet token='';\nif(false)fetch('./api/status').then(r=>r.json()).then(x=>{if(x.token){token=x.token;$('cloud').disabled=false;$('privacy').textContent='En mode IA, chaque question et les thèmes associés sont envoyés à OpenAI via ton serveur. Photo uniquement sur sélection manuelle. Frais API possibles.'}}).catch(()=>{});\n$('cloud').onchange=()=>{$('attach').checked=false;$('attach').disabled=c.hidden||!$('cloud').checked;$('mode').textContent=$('cloud').checked?'Welson · IA distante':'Recherche locale · 77 cours'};\nasync function ask(voice=false){if(busy)return;let q=$('question').value.trim(),image=!voice&&$('cloud').checked&&$('attach').checked&&!c.hidden?c.toDataURL('image/jpeg',.84):null;if(!q&&!image)return note('Indique le sujet à rechercher.');let rows=rank(q).slice(0,3);links($('refs'),rows);note('');$('attach').checked=false;\nif(!$('cloud').checked)return answer(rows.length?'Thèmes associés au cours '+rows[0][0]+' : '+(rows[0][4].join(' · ')||rows[0][2])+'\\nRecherche par mots-clés uniquement.':'Aucun thème reconnu. Essaie un code ECEA ou un terme technique anglais.');\nbusy=true;answer('Analyse en cours…');try{let r=await fetch('./api/ask',{method:'POST',headers:{'Content-Type':'application/json','X-Welson':token},body:JSON.stringify({q:q||'Décris le composant visible.',image,level:$('level').value,topics:rows.map(x=>[x[0],x[1],x[4]])})});if(!r.ok)throw Error();answer((await r.json()).reply)}catch{answer('IA indisponible. Vérifie le serveur, la clé et le quota. Les liens locaux restent accessibles.')}finally{busy=false}}\ndocument.querySelector('form').onsubmit=e=>{e.preventDefault();ask()};\n$('read').onclick=()=>{if(!window.speechSynthesis)return note('Lecture indisponible');speechSynthesis.cancel();let u=new SpeechSynthesisUtterance($('answer').textContent);u.lang='fr-CA';speechSynthesis.speak(u)};$('stop').onclick=()=>window.speechSynthesis?.cancel();\nconst SR=window.SpeechRecognition||window.webkitSpeechRecognition;\n$('mic').onclick=()=>{if(!SR)return note('Dictée indisponible. Utilise le micro du clavier.');if(rec)return rec.stop();$('stop').click();rec=new SR();rec.lang='fr-CA';rec.onstart=()=>{$('mic').textContent='Arrêter';note('Je t’écoute…')};rec.onend=()=>{rec=null;$('mic').textContent='Dicter'};rec.onerror=()=>note('Dictée interrompue. Vérifie le micro.');rec.onresult=e=>{let t=e.results[0][0].transcript,k=norm(t).replace(/^welson /,'');note(t);if(/^(stop|arrete|ferme la camera)/.test(k))window.welsonLeave();else if(/^ouvre.*camera/.test(k))openCam();else if(/^ferme.*camera/.test(k))closeCam();else if(/^(capture|prends une photo)$/.test(k))$('snap').click();else if(/^efface.*photo/.test(k))$('clear').click();else if(/^lis.*reponse/.test(k))$('read').click();else{$('question').value=t;ask(true)}};try{rec.start()}catch{rec=null;note('Micro indisponible')}};\n<\/script><style>\n#visor{position:fixed;inset:0;background:black;color:white;z-index:1000;overflow:hidden}#visor:not([hidden]){display:flex;align-items:center}#visor article{width:50%;display:grid;place-items:center}#visor aside{position:relative;width:min(45vw,92vh);aspect-ratio:1;overflow:hidden;border-radius:50%;background:#162823}#visor canvas{width:100%;height:100%;max-height:none;object-fit:cover}#visor p{position:absolute;bottom:13%;left:14%;width:72%;font:500 clamp(12px,3vh,18px)/1.3 system-ui;text-align:center;background:#102923e8;padding:6px;border-radius:10px;margin:0}#visor button{position:absolute;top:4%;left:50%;transform:translateX(-50%);padding:6px}#visor b{position:absolute;top:46%;left:50%;transform:translate(-50%,-50%);color:#afffe4}\n<\/style>\n<section><strong>Vision locale · étiquettes<\/strong><p>Centre une référence lisible, par exemple LM35 ou DHT22. Vérifie toujours la fiche du fabricant. L’analyse lit du texte, sans détecter la tension ni les pannes. Le moteur OCR se télécharge au premier usage.<\/p>\n<nav><button id=\"scan\">Lecture automatique<\/button><button id=\"helmet\" class=on>Casque VR<\/button><button id=\"exitlab\">Retour à Synapse<\/button><\/nav>\n<label>Décalage par œil <input id=\"gap\" type=range min=\"-48\" max=\"48\" value=\"-24\"><span id=\"px\">−24 px<\/span><\/label>\n<p id=\"result\" role=status>Caméra locale · aucun envoi de photo<\/p><small>En paysage, touche une vue pour dicter, ou × pour quitter et couper la caméra. Dis « stop caméra » pour arrêter. Reste assis, sans manipuler de matériel.<\/small><\/section>\n<div hidden id=\"visor\"><\/div>\n<script>\n(()=>{\nconst visor=$('visor'),out=$('result'),btn=$('scan');\nlet active=false,run=0,worker,last='',hits=0,reading=false;\nconst parts=[\n[/\\b(LM35[A-Z]*|TMP36[A-Z]*|DS18B20|DHT11|DHT22|AM2302)\\b/,5340,'Capteur de température possible. Vérifie le type de sortie dans la fiche.'],\n[/\\b(BMP280|BME280|BMP180|MPU6050)\\b/,5342,'Capteur possible. Compare la référence et le protocole du module.'],\n[/\\b(L298N|L293D|DRV8825|A4988)\\b/,5341,'Pilote moteur possible. Consulte la limite de courant du fabricant.'],\n[/\\b(ESP32\\w*|STM32\\w*|ATMEGA\\w*|RP2040|ARDUINO)\\b/,5375,'Carte ou microcontrôleur possible. Vérifie la version et le brochage.'],\n[/\\b(LM2596\\w*|XL4015|MT3608)\\b/,5701,'Convertisseur possible. Compare les plages entrée et sortie.'],\n[/\\b(LM358\\w*|LM324\\w*|TL072\\w*)\\b/,5340,'Amplificateur possible. Vérifie la référence complète du boîtier.']];\nfunction identify(t){for(let [re,id,msg] of parts){let m=t.toUpperCase().match(re);if(m)return [m[0],id,msg]}return null}\nfunction halt(){active=false;run++;btn.textContent='Lecture automatique';last='';hits=0;out.textContent='Lecture arrêtée'}\nasync function scan(n){\n if(!active||n!==run||!stream)return;\n try{\n if(!worker){window.Tesseract||await new Promise((ok,no)=>{let s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});worker=await Tesseract.createWorker('eng',1,{logger:()=>{}})}\n if(n!==run)return;\n if(!reading&&v.videoWidth){reading=true;let b=document.createElement('canvas');b.width=Math.min(960,v.videoWidth);b.height=Math.round(b.width*v.videoHeight/v.videoWidth*.6);b.getContext('2d').drawImage(v,0,v.videoHeight*.2,v.videoWidth,v.videoHeight*.6,0,0,b.width,b.height);\n let r;try{r=await worker.recognize(b)}finally{reading=false}\n if(n!==run||!stream)return;\n let m=identify(r.data.text);hits=m&&last===m[0]?hits+1:1;last=m?.[0]||'';\n out.textContent=!m?'Référence inconnue. Centre le marquage et améliore la lumière.':hits<2?'À confirmer · '+last:last+' ? '+m[2]+' ECEA '+m[1];\n if(m&&hits===2){links($('refs'),rank(String(m[1])).slice(0,1));if(window.speechSynthesis&&!speechSynthesis.speaking)speechSynthesis.speak(new SpeechSynthesisUtterance(out.textContent))}\n }\n if(active&&n===run)setTimeout(()=>scan(n),1800)\n }catch{if(n===run){halt();out.textContent='OCR indisponible. Vérifie le réseau ou saisis la référence.'}}}\nasync function start(){if(active)return;if(!stream)await openCam();if(!stream||active)return;active=true;btn.textContent='Arrêter la lecture';out.textContent='Chargement OCR…';scan(++run)}\nbtn.onclick=()=>active?halt():start();\nfunction leave(){visor.hidden=true;halt();closeCam();window.speechSynthesis?.cancel();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}\n$('exitlab').onclick=()=>{leave();if(parent!==window)parent.postMessage('welson-close',location.origin);else history.back()};\nfor(let i of [-1,1]){let a=document.createElement('article');a.innerHTML='<aside><canvas width=\"520\" height=\"520\"><\/canvas><b>＋<\/b><p><\/p><button aria-label=\"Quitter\">×<\/button><\/aside>';visor.append(a);a.querySelector('button').onclick=leave;a.querySelector('canvas').onclick=()=>$('mic').click()}\n$('gap').oninput=()=>{$('px').textContent=$('gap').value+' px';[...visor.children].forEach((a,i)=>a.style.transform='translateX('+((i?1:-1)*Number($('gap').value))+'px)')};$('gap').oninput();\nfunction draw(){if(visor.hidden)return;let w=v.videoWidth,h=v.videoHeight,z=Math.min(w,h);for(let a of visor.children){if(z)a.querySelector('canvas').getContext('2d').drawImage(v,(w-z)/2,(h-z)/2,z,z,0,0,520,520);a.querySelector('p').textContent=innerWidth<innerHeight?'Tourne le téléphone':rec?'Je t’écoute…':out.textContent}requestAnimationFrame(draw)}\n$('helmet').onclick=async()=>{visor.requestFullscreen?.().catch(()=>{});visor.hidden=false;draw();await start();if(!stream)leave()};\ndocument.addEventListener('keydown',e=>{if(e.key==='Escape')leave()});\ndocument.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});\nwindow.addEventListener('pagehide',leave);\nconst old=closeCam;closeCam=()=>{if(active)halt();old()};\nwindow.welsonLeave=leave;\n})();\n<\/script>\n<script>document.getElementById(\"slot\").append(document.querySelector(\"#scan\").closest(\"section\"))<\/script><\/html>\n";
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
