/* Shared French/English Synapse command grammar: no arbitrary execution. */
const SynapseVoiceNavigation=(()=>{
 const normalize=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,' ').replace(/[^a-z0-9\s-]/g,' ').replace(/[-\s]+/g,' ').trim();
 function parse(raw){
  const q=normalize(raw).replace(/^(?:synapse|welson)\s+/,'').replace(/\s+(?:s il te plait|please)$/,'');
  const exact={
   'ramene moi au centre':'center','retour au centre':'center','reviens au centre':'center','va au centre':'center','jehovah':'center','centre':'center','retour a jehovah':'center','ramene moi a jehovah':'center','go home':'center','return to center':'center',
   'montre mes trophees':'trophies','ouvre mes trophees':'trophies','affiche mes trophees':'trophies','mes trophees':'trophies','trophees':'trophies','show trophies':'trophies',
   'lis mes notes':'read','lis la note':'read','lis cette note':'read','lis les notes':'read','read my notes':'read',
   'arrete la lecture':'stopRead','arrete de lire':'stopRead','stop reading':'stopRead',
   'arrete la musique':'stopMusic','coupe la musique':'stopMusic','mets la musique en pause':'stopMusic','pause musique':'stopMusic','stop music':'stopMusic',
   'reprends la musique':'playMusic','active la musique':'playMusic','joue la musique':'playMusic','play music':'playMusic',
   'ouvre ma carte':'fit','ouvre la carte':'fit','montre la carte':'fit','tout voir':'fit','affiche la carte':'fit','show map':'fit',
   'zoom avant':'zoomIn','agrandis la carte':'zoomIn','zoom in':'zoomIn','zoom arriere':'zoomOut','reduis la carte':'zoomOut','zoom out':'zoomOut',
   'ouvre kaizen':'kaizen','montre kaizen':'kaizen','open kaizen':'kaizen',
   'ouvre mes projets':'projects','montre mes projets':'projects','mes projets':'projects','open projects':'projects',
   'ouvre synapse vr':'vr','ouvre la carte vr':'vr','mode vr':'vr','open vr':'vr',
   'ouvre le lien':'link','ouvre le lien associe':'link','open link':'link',
   'aide vocale':'help','commandes vocales':'help','voice help':'help'
  };
  if(Object.hasOwn(exact,q))return {kind:exact[q]};
  let m=q.match(/^(?:ouvre|montre|affiche|open|show) (?:la bulle |bulle |the bubble )?(.+)$/);
  if(m)return {kind:'open',name:m[1]};
  m=q.match(/^(?:va vers|va dans|va a|aller a|aller vers|rejoins|deplace moi vers|deplace moi dans|go to) (?:la bulle |bulle |the bubble )?(.+)$/);
  if(m)return {kind:'visit',name:m[1]};
  return null;
 }
 function resolve(list,name,software){
  const key=normalize(name),compact=x=>normalize(x).replace(/\s/g,'');
  if(!key)return null;
  if(['software','logiciel','software engineer'].includes(key)&&software)return software;
  const target=/^(?:agri|agro)\s*pilot(?:e)?$/.test(key)?'agripilot':compact(key);
  const matches=list.filter(n=>{const label=compact(n.label);return label===target||(target==='agripilot'&&/^(?:agri|agro)pilot(?:e)?$/.test(label))});
  if(matches.length===1)return matches[0];if(matches.length>1)return null;
  const prefix=list.filter(n=>normalize(n.label).startsWith(key+' '));
  return prefix.length===1?prefix[0]:null;
 }
 function dispatch(raw,a){
  const cmd=parse(raw);if(!cmd)return false;
  if(!a.allowed()){a.say('Commande bloquée : termine l’action ou vérifie ton compte.');return true}
  if(cmd.kind==='open'||cmd.kind==='visit'){
   const n=resolve(a.nodes(),cmd.name,a.software());
   if(!n){a.say('Bulle introuvable ou ambiguë. Prononce son nom exact.');return true}
   a[cmd.kind](n);a.say((cmd.kind==='open'?'Bulle ouverte : ':'Navigation vers : ')+n.label+(cmd.kind==='open'&&n.link?' · le lien associé est disponible.':''));
   return true;
  }
  if(typeof a[cmd.kind]==='function')a[cmd.kind]();else a.say('Commande indisponible dans cette vue.');
  return true;
 }
 return {normalize,parse,resolve,dispatch};
})();
if(typeof module!=='undefined')module.exports=SynapseVoiceNavigation;

const SYN_VOICE_HELP='Ouvre Software · Va vers Jéhovah · Ramène-moi au centre · Montre mes trophées · Lis mes notes · Arrête la musique · Reprends la musique · Ouvre Kaizen · Ouvre mes projets · Tout voir.';
function synVoiceAccountOK(){
 try{const cloud=window.SecondBrainCloudV52;return !cloud?.hasOtherAccountData?.()&&!cloud?.isRestorePending?.()}catch{return false}
}
function synVoiceSelection(){return (panel&&!panel.hidden?nodes.get(chosen):null)||attentionNode(edges.get(xp.edge),xp.t,nodes)}
function synVoiceRead(n,say){
 if(!n?.body?.trim()){say('Aucune note à lire.');return}
 // Never send private notes to a remote synthesis voice.
 const synth=window.speechSynthesis;
 const voice=synth?.getVoices().find(v=>v.localService&&/^fr(?:-|_)/i.test(v.lang))||synth?.getVoices().find(v=>v.localService);
 if(!synth||!voice||!window.SpeechSynthesisUtterance){say('Lecture locale indisponible. La note reste affichée.');return}
 synth.cancel();const u=new SpeechSynthesisUtterance(n.body.slice(0,4000));u.voice=voice;u.lang=voice.lang;synth.speak(u);say('Lecture locale : '+n.label);
}
function synVoiceMusic(action){
 if(action==='stop'){
  if(!nativeMuted)muteNativeMusic();
  else stopBubbleMusic();
  stopWorship();stopWorkAudio();
 }else activateNativeMusic();
}
function synVoiceVisit2D(n){
 if(!n)return;
 const start=edges.get(xp.edge);
 if(start){
  const path=SynapseTravel.route(graph,start,xp.t,n.id);
  for(const step of path){if(edges.get(step.edge.id)!==step.edge)break;xp.edge=step.edge.id;xp.t=step.end;score()}
  save();
 }
 if(n.center)home();else{camera.x=w()/2-n.x*camera.z;camera.y=h()/2-n.y*camera.z;draw()}
 inspect(n);syncBubbleMusic(true);
}
function synVoice2D(raw,say){
 const a={
  allowed:()=>page?.classList.contains('active')&&!document.hidden&&synVoiceAccountOK()&&!(panel&&!panel.hidden&&panel.querySelector('.syn-bubble-form'))&&!synStudio?.box.open,
  say,nodes:()=>graph.nodes,software:synSoftware,
  open:n=>{synMinimalCloseMenu();camera.x=w()/2-n.x*camera.z;camera.y=h()/2-n.y*camera.z;inspect(n)},
  visit:n=>{synMinimalCloseMenu();synVoiceVisit2D(n)},
  center:()=>{synMinimalCloseMenu();synVoiceVisit2D(nodes.get('centre'));say('Retour au centre.')},
  trophies:()=>{const n=synSoftware();if(!n){say('Bulle Software introuvable.');return}inspect(n);const reward=panel.querySelector('[data-academy-rewards]');if(reward){let p=reward.parentElement;while(p&&p!==panel){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement}reward.scrollIntoView({block:'nearest'})}say('Trophées Software.')},
  read:()=>{const n=synVoiceSelection();if(n)inspect(n);synVoiceRead(n,say)},
  stopRead:()=>{window.speechSynthesis?.cancel();say('Lecture arrêtée.')},
  stopMusic:()=>{synVoiceMusic('stop');say('Musique arrêtée.')},
  playMusic:()=>{synVoiceMusic('play');say('Musique demandée. Active le son manuellement si le navigateur le bloque.')},
  fit:()=>{synMinimalCloseMenu();panel.hidden=true;fit();say('Carte entière.')},
  zoomIn:()=>zoom(1.35),zoomOut:()=>zoom(1/1.35),
  kaizen:()=>synMinimalKaizen(),projects:()=>synOpenStudio(synSoftware()),vr:()=>synOpenVR(),
  link:()=>{const n=synVoiceSelection();if(!n?.link){say('Aucun lien associé.');return}inspect(n);const link=Array.from(panel.querySelectorAll('a')).find(a=>a.textContent==='Ouvrir le lien associé');if(link){let p=link.parentElement;while(p&&p!==panel){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement}link.focus();link.scrollIntoView({block:'nearest'});say('Sélectionne le lien pour l’ouvrir.')}else say('Lien indisponible.')},
  help:()=>say(SYN_VOICE_HELP)
 };
 if(!SynapseVoiceNavigation.dispatch(raw,a))say('Commande non reconnue. Essaie « Ouvre Software » ou « Aide vocale ».');
}
function synVoiceVR(raw,{allowed,editing,details,visit,current,close,run,trophies,tell,outside,projects,update,frame}){
 const report=message=>tell(message);
 return SynapseVoiceNavigation.dispatch(raw,{
  allowed:()=>allowed()&&!editing()&&synVoiceAccountOK()&&!(panel&&!panel.hidden&&panel.querySelector('.syn-bubble-form')),
  say:report,nodes:()=>graph.nodes,software:synSoftware,
  open:n=>{details(n);update()},visit:n=>{close();visit(n)},
  center:()=>run('home'),trophies,fit:()=>run('fit'),zoomIn:()=>run('plus'),zoomOut:()=>run('minus'),
  read:()=>{const n=(panel&&!panel.hidden?nodes.get(chosen):null)||current();if(n)details(n);synVoiceRead(n,report)},
  stopRead:()=>{window.speechSynthesis?.cancel();report('Lecture arrêtée.')},
  stopMusic:()=>{if(frame.parentAudio)frame.voiceMusic?.('stop');else synVoiceMusic('stop');report('Musique arrêtée.')},
  playMusic:()=>{if(frame.parentAudio)frame.voiceMusic?.('play');else synVoiceMusic('play');report('Musique demandée.')},
  kaizen:()=>outside('kaizen'),projects,vr:()=>report('Tu es déjà dans Synapse VR.'),
  link:()=>{const n=(panel&&!panel.hidden?nodes.get(chosen):null)||current();if(!n?.link){report('Aucun lien associé.');return}details(n);const link=Array.from(panel.querySelectorAll('a')).find(a=>a.textContent==='Ouvrir le lien associé');if(link){for(let p=link.parentElement;p&&p!==panel;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;link.scrollIntoView({block:'nearest'});update();report('Vise le lien associé pour l’ouvrir.')}else report('Lien indisponible.')},
  help:()=>report(SYN_VOICE_HELP)
 });
}
function synVoiceInstall(){
 // The VR workspace already owns the microphone; do not request one in its child iframe.
 if(window.frameElement?.id==='synapseLiveVR'||page.querySelector('[data-syn-voice]'))return;
 const tools=page.querySelector('.syn-min-tools'),menu=page.querySelector('.syn-min-menu');if(!tools||!menu)return;
 const section=synMinimalEl('section',null,menu,'syn-voice');section.dataset.synVoice='1';section.hidden=true;
 const style=synMinimalEl('style',null,document.head);style.textContent='#page-synapse .syn-voice{margin:8px 0;padding:10px;border:1px solid #43758c;border-radius:12px;background:#12283b;color:#e6f1ff}#page-synapse .syn-voice[hidden]{display:none!important}#page-synapse .syn-voice p{font-size:12px;margin:6px 0}#page-synapse .syn-voice-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#page-synapse .syn-voice-row input{flex:1;min-width:125px;max-width:100%;font-size:16px}#page-synapse [data-syn-voice-open]{color:#9ef5dd;border-color:#4eaac1}';
 const open=()=>{if(menu.hidden)tools.querySelector('.syn-min-menu-button')?.click();section.hidden=false;section.scrollIntoView({block:'nearest'})};
 synMinimalButton(tools,'🎙 Voix',open).dataset.synVoiceOpen='1';
 synMinimalButton(menu.querySelector('.syn-min-quick')||menu,'Commandes vocales',open).dataset.synVoiceOpen='1';
 synMinimalEl('strong','Commandes vocales · Synapse',section);
 synMinimalEl('p','Le navigateur peut transmettre ta voix à son service de reconnaissance. Ne dicte aucun secret. Le microphone ne démarre que sur demande.',section);
 const row=synMinimalEl('div',null,section,'syn-voice-row');
 const input=synMinimalEl('input',null,row);input.type='text';input.placeholder='Ex. Ouvre Software';input.setAttribute('aria-label','Commande écrite Synapse');input.maxLength=200;
 const status=synMinimalEl('p','Prêt.',section);status.dataset.synVoiceStatus='1';status.setAttribute('role','status');
 const transcript=synMinimalEl('p','',section);transcript.dataset.synVoiceTranscript='1';
 const say=t=>{status.textContent=t;msg(t)};
 let rec=null,epoch=0,timer=0;const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 const cancel=(notice='')=>{epoch++;clearTimeout(timer);const old=rec;rec=null;try{old?.abort()}catch{};mic.textContent='🎙 Écouter';mic.setAttribute('aria-pressed','false');if(notice)say(notice)};
 const execute=raw=>{const text=String(raw||'').trim();if(!text)return;transcript.textContent='Commande : '+text.slice(0,200);synVoice2D(text,say)};
 const written=synMinimalButton(row,'Exécuter',()=>{cancel();execute(input.value)});input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();written.click()}});
 const mic=synMinimalButton(row,'🎙 Écouter',()=>{
  if(rec){cancel('Écoute arrêtée.');return}
  if(!Speech){say('Reconnaissance vocale indisponible. Utilise la commande écrite ou la dictée clavier.');return}
  if(!page.classList.contains('active')||document.hidden||!synVoiceAccountOK()){say('Ouvre Synapse et vérifie ton compte.');return}
  // Stop the optional FFT microphone stream before starting recognition.
  const fft=page.querySelector('[data-syn-fft]');const fftMode=fft?.querySelector('select');if(fftMode?.value==='mic')Array.from(fft.querySelectorAll('button')).find(b=>b.textContent==='Arrêter'&&!b.disabled)?.click();
  try{
   const current=rec=new Speech(),token=++epoch;current.lang='fr-CA';current.continuous=false;current.interimResults=false;current.maxAlternatives=1;
   mic.textContent='Arrêter l’écoute';mic.setAttribute('aria-pressed','true');say('Je t’écoute…');
   current.onresult=e=>{if(rec!==current||epoch!==token)return;const result=e.results?.[e.resultIndex||0];if(!result||result.isFinal===false)return;const text=result[0]?.transcript;cancel();execute(text)};
   current.onerror=e=>{if(rec===current)cancel(e.error==='not-allowed'?'Micro refusé. Utilise la commande écrite.':'Reconnaissance indisponible. Essaie la dictée clavier.')};
   current.onend=()=>{if(rec===current)cancel('Écoute terminée.')};
   current.start();timer=setTimeout(()=>{if(rec===current)cancel('Écoute terminée.')},15000);
  }catch{cancel('Micro indisponible. Essaie la commande écrite.')}
 });mic.setAttribute('aria-pressed','false');
 if(!Speech)mic.title='Reconnaissance non prise en charge par ce navigateur';
 synMinimalButton(row,'Fermer',()=>{cancel();section.hidden=true});
 const help=synMinimalEl('details',null,section);synMinimalEl('summary','Exemples',help);synMinimalEl('p',SYN_VOICE_HELP,help);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();window.speechSynthesis?.cancel()}});
 window.addEventListener('pagehide',()=>{cancel();window.speechSynthesis?.cancel()});
 new MutationObserver(()=>{if(menu.hidden||!page.classList.contains('active')||!synVoiceAccountOK()){if(rec)cancel('Écoute arrêtée.')}}).observe(page,{subtree:true,attributes:true,attributeFilter:['class','hidden']});
}
