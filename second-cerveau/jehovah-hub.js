(()=>{
'use strict';
if(window!==window.top||window.SynapseFaith)return;
const $=s=>document.querySelector(s);
const art={
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 pen:'M13 20H4V5h10m-5 9 10-10 3 3-10 10-4 1 1-4Zm7-7 3 3',
 links:'M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2m2 6a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 sun:'M2 18h20M5 21h14M6 18a6 6 0 1 1 12 0M12 3v4M4 7l2.5 2.5M20 7l-2.5 2.5M2 13l1 .5M22 13l-1 .5',
 heart:'M12 21 3.5 12A5.6 5.6 0 0 1 12 5a5.6 5.6 0 0 1 8.5 7Z',
 day:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M9 15l2 2 4-4',
 plant:'M12 21v-8Q2 14 3 5q9-1 9 8M12 17q0-9 9-9 1 9-9 9M8 21h8',
 flag:'M5 22V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
 chat:'M21 13a5 5 0 0 1-5 5H9l-6 4V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5ZM7 9h10m-10 4h6',
 close:'M6 6l12 12M18 6 6 18',arrow:'m9 5 7 7-7 7',back:'m11 5-7 7 7 7M4 12h16',
 shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6'
};
const icon=n=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.65" aria-hidden="true"><path d="'+art[n]+'"/></svg>';
const groups=[
 ['Étudier',[
 ['library','book','Bibliothèque biblique','Explorer les 66 livres'],
 ['canvas','pen','Bible Study Canvas','Annoter un passage ou dessiner'],
 ['cross','links','Études croisées','Relier des passages autour de 5 thèmes'],
 ['workshops','grid','20 ateliers bibliques','Études reçues et réponses sur cet appareil']]],
 ['Prier et réfléchir',[
 ['discern','book','Que demander à Jéhovah ?','Examiner mes motivations et préparer ma prière'],
 ['prayer','sun','Prière','Pour moi, pour les autres et pour remercier'],
 ['jesus-relation','heart','Ma relation avec Jésus','Nutriments, bilan et sauvegardes'],
 ['review','day','Bilan du jour','Faire le point sur ma journée']]],
 ['Suivre mon cheminement',[
 ['level','plant','Mettre en pratique','Choisir un geste et le relier à ma journée'],
 ['combat','flag','Jours de combat','Revoir mon calendrier'],
 ['agent-ia','chat','Analyse avec l’Agent IA','Choisir les sources de ma réflexion']]]
];
let dialog,actions,returnBar,sourcePage,fromVR=false,request=0;
const tab=id=>$('.tab[data-page="'+id+'"]');
const route=hash=>history.replaceState(history.state,'',location.pathname+location.search+hash);
const titles=Object.fromEntries(groups.flatMap(g=>g[1].map(v=>[v[0],v[2]])));
function message(s){const e=dialog.querySelector('[role=status]');e.textContent=s;e.hidden=!s}
let guideSession;
function show(){
 guideSession?.dispose();guideSession=null;
 const account=window.SecondBrainCloudV52?.getAccountId?.();
 dialog.querySelector('[data-mode]').textContent=account?'Compte Synapse':'Mode local';
 dialog.querySelector('[data-note]').textContent=account?
 'Les études reçues sont liées à ton compte. Tes réponses personnelles aux ateliers restent sur cet appareil.':
 'Sans connexion, toute personne qui utilise ce profil de navigateur peut voir les réponses enregistrées ici.';
 dialog.querySelector('[data-lock]').textContent=account?'Se déconnecter':'Se connecter';
 dialog.querySelector('[data-vr]').hidden=!fromVR;
 dialog.querySelector('.jhHome').hidden=false;dialog.querySelector('.jhInside').hidden=true;
 dialog.querySelector('.jhInside').replaceChildren();
 message('');dialog.scrollTop=0;
}
function back(){
 ++request;
 if(dialog.open)dialog.close();
 route('#synapse');
 if(fromVR){fromVR=false;actions.returnVR();return}
 actions.returnToMap();
}
function resetPage(){
 returnBar?.remove();returnBar=null;sourcePage=null;
 document.querySelectorAll('.jhIsolated').forEach(el=>el.classList.remove('jhIsolated'));
 document.querySelectorAll('.jhFocus').forEach(el=>el.classList.remove('jhFocus'));
}
function resume(){
 if(location.hash==='#mise-en-pratique')route('#synapse');
 resetPage();
 tab('synapse')?.click();
 open({...actions,vr:fromVR});
}
function frameTool(dest,focus,label){
 const target=$('#page-'+dest);
 if(!target||!tab(dest)){message('Ce bloc n’est pas disponible. Recharge Synapse.');return}
 resetPage();
 if(dialog.open)dialog.close();
 route('#synapse');
 if(dest==='bible-canvas')actions.bible();else tab(dest).click();
 if(!target.classList.contains('active')){resume();message('Ramène la bille Moi au centre pour ouvrir ce bloc.');return}
 sourcePage=target;
 const section=focus?$(focus):null;
 if(section&&section.parentElement===target){target.classList.add('jhIsolated');section.classList.add('jhFocus')}
 returnBar=document.createElement('div');returnBar.className='jhReturn';
 const button=document.createElement('button');button.type='button';button.innerHTML=icon('back')+'Espace Jéhovah';button.onclick=resume;
 const info=document.createElement('span');info.textContent=label;
 returnBar.append(button,info,ransomReminder());target.prepend(returnBar);
 if(dest==='agent-ia'){
  target.querySelectorAll('[data-agent-source="relation"],[data-agent-source="bible"],[data-agent-source="reviews"]').forEach(x=>x.checked=false);
  const note=document.createElement('p');note.textContent='Coche uniquement les sources que tu veux utiliser pour cette réflexion. Les prières et les réponses des ateliers restent à part.';returnBar.append(note);
 }
 requestAnimationFrame(()=>{if(sourcePage!==target)return;returnBar.scrollIntoView({block:'start',behavior:'instant'});button.focus({preventScroll:true})});
}
function launch(id){
 message('');
 if(id==='discern'){openPrayerGuide();return}
 if(id==='library'){
  const lib=$('#page-learning .sbopen')||$('.sbopen');if(lib)lib.click();else message('Bibliothèque en chargement. Réessaie dans un instant.');return
 }
 if(id==='cross'){
  const area=dialog.querySelector('.jhInside');area.replaceChildren();
  const button=document.createElement('button');button.type='button';button.className='jhBack';button.innerHTML=icon('back')+'Espace Jéhovah';button.onclick=show;
  dialog.querySelector('.jhHome').hidden=true;area.hidden=false;
  area.append(button);actions.cross(area);dialog.scrollTop=0;button.focus();return
 }
 if(id==='workshops'){
  const from=fromVR?'centre-vr':'centre';
  if(!actions.workshops?.(from))location.assign('./jehovah-ateliers.html?from='+from);
  return
 }
 if(id==='canvas'){
  if(!actions.canvasReady()){
   const box=dialog.querySelector('[role=status]');message('Pour ouvrir Bible Canvas, ramène la bille « Moi » dans la bulle Jéhovah.');
   const btn=document.createElement('button');btn.type='button';btn.textContent='Ramener Moi et ouvrir';btn.className='jhBring';
   btn.onclick=()=>{
    if(!actions.comeHome()){message('Reviens à la carte et vérifie le compte actif avant de déplacer la bille.');return}
    const token=++request,began=performance.now();
    message('Retour de la bille au centre…');
    function wait(){
     if(token!==request||!dialog.open)return;
     if(actions.moving()&&performance.now()-began<25000){requestAnimationFrame(wait);return}
     if(actions.canvasReady())launch(id);
     else message('Ramène la bille au centre sur la carte et réessaie.');
    }
    requestAnimationFrame(wait)
   };
   box.append(btn);box.scrollIntoView({block:'nearest'});btn.focus({preventScroll:true});return
  }
  frameTool('bible-canvas',null,titles[id]);return
 }
 if(id==='level'||id==='combat'){
  frameTool('map',id==='level'?'#spiritualLadderCard':'#combatDaysCard',titles[id]);
  if(id==='level'&&sourcePage?.classList.contains('active')&&!fromVR)route('#mise-en-pratique');
  return
 }
 if(id==='account'){frameTool('backup','#secondBrainCloudV52','Compte Synapse');return}
 if(['prayer','jesus-relation','review','agent-ia'].includes(id))frameTool(id,null,titles[id])
}
function ransomReminder(){
 const box=document.createElement('aside');box.className='jhRansom';box.setAttribute('aria-label','Rappel du sacrifice de Jésus-Christ');
 const light=document.createElement('i');light.setAttribute('aria-hidden','true');
 const words=document.createElement('div');
 const text=document.createElement('p');text.textContent="C’est grâce à l’amour de Jéhovah et au sacrifice de Jésus-Christ que je peux me rapprocher de mon Père céleste.";
 const verse=document.createElement('small');verse.textContent='Jésus est le chemin vers le Père · Jean 14:6';
 words.append(text,verse);box.append(light,words);return box;
}
function create(){
 dialog=document.createElement('dialog');dialog.id='jhCenter';dialog.setAttribute('aria-labelledby','jhTitle');
 dialog.innerHTML='<div class="jhHome"><header class="jhHead"><div class="jhTop"><span>SYNAPSE <i></i> ESPACE PERSONNEL</span><button type="button" data-close aria-label="Fermer et revenir à la carte">'+icon('close')+'</button></div>'+
 '<h1 id="jhTitle">Jéhovah</h1><p>Un temps pour étudier, prier et réfléchir.</p>'+
 '<svg class="jhSprig" aria-hidden="true" viewBox="0 0 220 145"><g fill="none" stroke="currentColor" stroke-width="1.5"><path d="M32 152Q89 98 143 76T217 8M91 104Q136 80 210 107M91 106Q129 56 113 23"/><path d="M65 122Q27 109 38 74Q59 91 65 122ZM78 116Q111 110 133 133Q98 135 78 116ZM107 83Q77 72 78 38Q100 50 107 83ZM117 58Q104 20 120 6Q131 34 117 58ZM123 85Q143 76 149 36Q123 54 123 85ZM143 77Q174 43 203 61Q179 81 143 77ZM169 91Q181 77 214 92Q193 102 169 91ZM144 92Q141 116 174 123Q163 105 144 92ZM169 62Q162 24 189 19Q190 42 169 62Z" fill="currentColor" fill-opacity=".15"/></g></svg></header>'+
 '<div class="jhGrid">'+groups.map(([name,items],k)=>'<section><h2><span>0'+(k+1)+'</span>'+name+'</h2>'+items.map(([id,g,label,sub])=>'<button type="button" data-jh="'+id+'"><i>'+icon(g)+'</i><span><b>'+label+'</b><small>'+sub+'</small></span>'+icon('arrow')+'</button>').join('')+'</section>').join('')+'</div>'+
 '<div role="status" hidden></div><footer>'+icon('shield')+'<div><b data-mode></b><span data-note></span><details><summary>Confidentialité</summary><p>Les copies conservées dans ce navigateur ne sont pas chiffrées par Synapse. Utilise un profil personnel et déconnecte-toi après usage. Les bilans, la relation avec Jésus et Bible Canvas sont désactivés par défaut comme sources de l’Agent IA.</p></details></div><button type="button" data-lock></button></footer><button type="button" class="jhBack" data-vr>Retour à la carte VR</button></div><div class="jhInside" hidden></div>';
 const practice=dialog.querySelector('[data-jh="level"]');
 practice.className='jhPractice';
 dialog.querySelector('.jhHead').after(practice);
 dialog.prepend(ransomReminder());
 document.body.append(dialog);
 dialog.addEventListener('click',e=>{
  const btn=e.target.closest('button');if(!btn)return;
  if(btn.dataset.jh)launch(btn.dataset.jh);
  else if(btn.hasAttribute('data-close')||btn.hasAttribute('data-vr'))back();
  else if(btn.hasAttribute('data-lock')){
   if(window.SecondBrainCloudV52?.getAccountId?.()){
    if(confirm('Fermer ta session sur cet appareil ? Les modifications non synchronisées resteront sur cet appareil.'))$('#cloudSignOutV52')?.click();
   }else launch('account')
  }
 });
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(guideSession){guideSession.exit();return}if(!dialog.querySelector('.jhInside').hidden)show();else back()});
 document.addEventListener('click',e=>{
  if(!sourcePage||!e.target.closest('.tab[data-page]'))return;
  if(location.hash==='#mise-en-pratique')route('');
  resetPage();
 },true);
 window.addEventListener('secondbrain:auth-change',()=>{if(dialog.open&&dialog.querySelector('.jhInside').hidden)show()});
}
function open(opts){
 const practicePending=location.hash==='#mise-en-pratique';
 actions=opts;fromVR=!!opts.vr;resetPage();
 if(!dialog)create();
 route(fromVR?'#jehovah-vr':'#jehovah');
 show();
 if(!dialog.open)dialog.showModal();
 if(practicePending)launch('level');
 else if(new URLSearchParams(location.search).get('guide')==='priere'){
  const url=new URL(location.href);url.searchParams.delete('guide');
  history.replaceState(history.state,'',url);
  launch('discern');
 }
}
// Only the final text can leave this view, by explicit addition to the
// existing Prayer draft. No automatic history, analysis or progress event.
function openPrayerGuide(){
 const area=dialog.querySelector('.jhInside');
 const cloud=()=>window.SecondBrainCloudV52;
 const owner=()=>cloud()?.getAccountId?.()||'';
 const account=owner();
 const ready=()=>owner()===account && window.synStudyAccess?.ready()!==false &&
   !cloud()?.hasOtherAccountData?.()&&!cloud()?.isRestorePending?.();
 if(!ready()){message('Attends la fin de la vérification du profil.');return}
 const topics=[
  // Title, passage, book/chapter, context, possible words, possible action.
  ['Ce qui me préoccupe','Psaume 62:8','19/62',
   'Le psalmiste invite chacun à ouvrir son cœur à Dieu. Tu peux commencer par dire ce que tu ressens, même sans connaître la solution.',
   'Aide-moi à comprendre ce dont j’ai besoin aujourd’hui.','Nommer ce qui me pèse et ce qui est à ma portée.'],
  ['Une décision ou mes études','Jacques 1:5','59/1',
   'Jacques invite celui qui manque de sagesse à la demander. Tu peux demander du discernement pour apprendre ou choisir, sans présumer du résultat.',
   'Donne-moi la sagesse de reconnaître ce que je dois encore apprendre.','Noter une question précise et demander conseil.'],
  ['Le travail et mes projets','Éphésiens 4:28','49/4',
   'Paul encourage le travail honnête pour pouvoir aussi partager. Tu peux parler d’un poste précis et de tes besoins. Ce passage ne garantit aucune embauche.',
   'Aide-moi à trouver un travail honnête et à présenter mes capacités avec sincérité.','Préparer un exemple concret de mon travail pour une candidature.'],
  ['Mes besoins quotidiens','Matthieu 6:11, 31-34','40/6',
   'Jésus nous apprend à demander le pain de ce jour. La nourriture, le logement et les soucis matériels ont leur place dans ta prière.',
   'Aide-moi à trouver ce qui me manque aujourd’hui et à accepter de l’aide.','Identifier mon besoin le plus urgent et une personne à qui en parler.'],
  ['L’argent et la générosité','Proverbes 30:8, 9','20/30',
   'Agour demande de quoi vivre et réfléchit aux effets du manque comme de l’abondance sur sa fidélité.',
   'Aide-moi à utiliser ce que j’ai avec sagesse et à partager selon mes moyens.','Revoir une dépense en tenant compte de mes besoins réels.'],
  ['Un changement de vie','Néhémie 1:11','16/1',
   'Néhémie a demandé que sa démarche auprès du roi réussisse. Tu peux exprimer un souhait précis tout en restant ouvert à plusieurs issues.',
   'Donne-moi le courage de faire cette démarche et la souplesse de revoir mon projet.','Vérifier une information avant de prendre ma décision.'],
  ['L’inquiétude et la paix','Philippiens 4:6, 7','50/4',
   'Paul invite à présenter ses demandes avec reconnaissance. La paix de Dieu peut protéger notre cœur même quand une difficulté demeure.',
   'Aide-moi à retrouver la paix pendant que j’attends une réponse.','Parler de mon inquiétude à une personne de confiance.'],
  ['La force dans une épreuve','2 Corinthiens 12:7-10','47/12',
   'Paul a demandé trois fois que son épreuve cesse. Il a reçu de la force pour la traverser. Tu peux demander à la fois du soulagement et du soutien.',
   'Je voudrais que cette épreuve cesse. Donne-moi la force de traverser cette journée.','Choisir une tâche que je peux alléger ou confier à quelqu’un.'],
  ['La santé et la souffrance','2 Rois 20:1-7','12/20',
   'Ézéchias a parlé de sa maladie à Jéhovah. Son récit permet de parler de nos souffrances sans promettre une guérison à chacun.',
   'Soulage ma souffrance et aide-moi à rechercher les soins et le soutien dont j’ai besoin.','Préparer une question pour un professionnel de santé.'],
  ['La foi','Luc 17:5, 6','42/17',
   'Les apôtres eux-mêmes ont demandé davantage de foi. Tu peux exprimer tes doutes avec franchise.',
   'Aide-moi à te faire confiance même quand j’ignore ce qui va arriver.','Relire une parole de Jésus qui me donne du courage.'],
  ['L’esprit saint','Luc 11:9-13','42/11',
   'Jésus encourage à demander l’esprit saint au Père. Pense à une situation concrète où tu as besoin de son aide.',
   'Donne-moi ton esprit saint pour agir avec douceur et patience.','Faire une pause avant de répondre à une remarque difficile.'],
  ['Le pardon et un nouveau départ','Psaume 51:1-4, 10-12','19/51',
   'David reconnaît sa faute et demande un cœur pur. Tu peux demander pardon et réfléchir à une réparation possible.',
   'Pardonne-moi et aide-moi à changer ce qui m’a conduit à agir ainsi.','Choisir une manière honnête de réparer le tort causé.'],
  ['Résister à une tentation','Matthieu 26:40, 41','40/26',
   'Jésus invite ses disciples à rester vigilants et à prier. Reconnaître sa vulnérabilité aide à préparer un geste concret.',
   'Aide-moi à reconnaître le moment où je suis vulnérable et à m’éloigner de la tentation.','Préparer une autre activité pour un moment difficile.'],
  ['Mes priorités et le Royaume','Matthieu 6:9-13, 33','40/6',
   'Dans la prière modèle, Jésus place le nom de son Père, le Royaume et la volonté de Dieu avant les besoins quotidiens. Les deux ont leur place.',
   'Aide-moi à faire une place à ton Royaume dans les décisions de ma journée.','Réserver un moment pour lire la Bible ou aider quelqu’un.'],
  ['Parler de ma foi','Actes 4:29-31','44/4',
   'Face aux menaces, les disciples demandent le courage de continuer à parler de la parole de Dieu.',
   'Aide-moi à parler de ma foi avec courage et à écouter avec respect.','Préparer une pensée biblique simple à partager.'],
  ['Prier pour quelqu’un','1 Timothée 2:1-4','54/2',
   'Paul encourage à prier pour toutes sortes de personnes. Tu peux penser à un besoin précis sans décider à la place de l’autre.',
   'Aide cette personne dans ce qu’elle traverse et montre-moi comment la soutenir.','Lui demander de quelle aide elle aurait besoin.','Others'],
  ['Une relation difficile','Matthieu 5:44, 45','40/5',
   'Jésus invite à prier même pour ceux qui nous traitent mal. Tu peux demander leur bien tout en gardant des limites qui te protègent.',
   'Aide-moi à ne pas rendre le mal et à chercher la paix en sécurité.','Choisir une réponse calme ou prendre de la distance.','Others'],
  ['Remercier Jéhovah','1 Thessaloniciens 5:16-18','52/5',
   'Paul encourage à remercier Dieu en toutes circonstances. Tu peux évoquer une joie simple sans minimiser une difficulté.',
   'Merci pour le bien que j’ai reçu. Aide-moi à en faire profiter quelqu’un.','Remercier une personne pour un geste précis.','Gratitude']
 ];
 const root=document.createElement('div');root.className='jhGuide';
 dialog.querySelector('.jhHome').hidden=true;
 area.replaceChildren(root);area.hidden=false;
 const add=(parent,tag,value,cls)=>{
  const e=document.createElement(tag);if(cls)e.className=cls;
  if(value)e.textContent=value;parent.append(e);return e;
 };
 const btn=(parent,label,run,cls='')=>{
  const b=add(parent,'button',label,cls);b.type='button';b.onclick=run;return b;
 };
 const passage=(parent,ref,chapter,summary)=>{
  const box=add(parent,'div',null,'jgReading');
  const a=add(box,'a',ref+' ↗');
  a.href='https://wol.jw.org/fr/wol/b/r30/lp-f/nwt/'+chapter;
  a.target='_blank';a.rel='noopener noreferrer';
  a.setAttribute('aria-label','Lire '+ref+' dans la Traduction du monde nouveau, nouvel onglet');
  add(box,'p',summary);
 };
 const top=add(root,'div',null,'jgRow');
 const trigger=dialog.querySelector('[data-jh="discern"]');
 const leave=()=>{
  show();trigger.focus();trigger.scrollIntoView({block:'nearest'});
 };
 const answers=['','','',''];
 let idx=0,custom=null;
 const dirty=()=>answers.some(v=>v.trim())||custom!==null;
 const consent=()=>!dirty()||confirm('Effacer les réponses de cette réflexion et le texte préparé ?');
 const exit=()=>{if(consent())leave()};
 btn(top,'← Espace Jéhovah',exit,'jhBack');
 btn(top,'Recommencer',()=>{if(consent()){answers.fill('');custom=null;idx=0;render(0)}},'jgLink');
 const heading=add(root,'h2','Que demander à Jéhovah ?');heading.id='jgHeading';
 dialog.setAttribute('aria-labelledby','jgHeading');
 const stage=add(root,'div');
 const abort=new AbortController();
 const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal});
 const check=()=>{if(!ready())show()};
 listen(window,'secondbrain:auth-change',check);
 listen(window,'storage',check);
 listen(window,'pagehide',show);
 listen(dialog,'close',()=>{if(!dialog.open)show()});
 const guard=new MutationObserver(check);
 guard.observe(document.documentElement,{attributes:true,attributeFilter:['data-syn-lock']});
 guideSession={exit,dispose(){
  abort.abort();guard.disconnect();answers.fill('');custom=null;
  dialog.setAttribute('aria-labelledby','jhTitle');root.remove();
 }};
 function compose(){
  const lines=[answers[0].trim(),answers[2].trim()].filter(Boolean);
  return lines.length?['Jéhovah, mon Père,',...lines,'Que ta volonté se fasse. Au nom de Jésus Christ, amen.'].join('\n\n'):'';
 }
 function transfer(value,kind,notice){
  if(!ready()||!root.isConnected){show();return}
  const field=$('#prayer'+kind),date=$('#prayerDate');
  if(!field||!date||!tab('prayer')||!$('#page-prayer')){
   notice.textContent='Journal indisponible. Tu peux sélectionner ton texte pour le copier.';return;
  }
  const prior=field.value;
  const extra=value.trim();
  if(!extra){notice.textContent='Écris d’abord quelques mots dans ta prière.';return}
  if(prior.trimEnd()===extra||prior.trimEnd().endsWith('\n\n'+extra)){
   notice.textContent='Ce texte est déjà à la fin du brouillon.';return
  }
  const selected=date.value;
  const label={Personal:'Prière personnelle',Others:'Prière pour les autres',Gratitude:'Prière de reconnaissance'}[kind];
  if(!confirm('Ajouter uniquement la prière à « '+label+' » ('+selected+') ? Le brouillon existant sera conservé. Le journal enregistre sur cet appareil et peut être synchronisé selon tes réglages. Les notes de réflexion restent ici et seront effacées.'))return;
  if(!ready()||!root.isConnected){show();return}
  // Do not overwrite a newer prayer from another tab or a restored profile.
  const key='second-brain-prayer-v23-current';
  try{
   const stored=JSON.parse(localStorage.getItem(key)||'null');
   if(selected!==date.value||field.value!==prior||!selected||
     (stored&&(stored.date!==selected||['Personal','Others','Gratitude'].some(k=>
       (stored[k.toLowerCase()]||'')!==$('#prayer'+k).value)))||
     (!stored&&['Personal','Others','Gratitude'].some(k=>$('#prayer'+k).value))){
    notice.textContent='Le brouillon a changé. Copie ta prière avant de rouvrir le journal.';return
   }
   const next=prior+(prior?'\n\n':'')+extra;
   field.value=next;
   field.dispatchEvent(new Event('input',{bubbles:true}));
   if(JSON.parse(localStorage.getItem(key)||'null')?.[kind.toLowerCase()]!==next)throw Error();
  }catch{
   field.value=prior;
   notice.textContent='Ajout non confirmé. Ton texte reste disponible ici pour le copier.';return
  }
  show();launch('prayer');
  requestAnimationFrame(()=>{field.scrollIntoView({block:'center'});field.focus({preventScroll:true})});
 }
 function render(n){
  stage.replaceChildren();
  const [label,ref,chapter,summary,idea,action,target='Personal']=topics[idx];
  const thanks=target==='Gratitude',others=target==='Others';
  const names=['Mon sujet','Mes motivations','Ma demande','Mon prochain geste','Ma prière'];
  const meta=add(stage,'div',null,'jgMeta');
  add(meta,'span',n<4?'Question '+(n+1)+' sur 4':'Relecture');
  add(meta,'span',n===0?'Prier et réfléchir':label);
  const bar=add(stage,'div',null,'jgSteps');bar.setAttribute('aria-hidden','true');
  for(let b=0;b<4;b++)add(bar,'span',null,b<=n?'jgFilled':'');
  if(!n){
   const l=add(stage,'label','Choisis un sujet','jgCaption');l.htmlFor='jgSubject';
   const s=add(stage,'select');s.id='jgSubject';
   topics.forEach(([name],i)=>s.add(new Option(name,i)));s.selectedIndex=idx;
   s.onchange=()=>{
    const next=s.selectedIndex;
    if(!consent()){s.selectedIndex=idx;return}
    answers.fill('');custom=null;idx=next;render(0);stage.querySelector('select').focus({preventScroll:true});
   };
  }
  const question=add(stage,'h3',[
    thanks?'Pour quoi veux-tu remercier Jéhovah ?':others?'Que souhaites-tu confier à Jéhovah pour cette personne ?':'Qu’aimerais-tu confier à Jéhovah ?',
    thanks?'Pourquoi ce bienfait compte-t-il pour toi ?':others?'Quel bien souhaites-tu à cette personne ?':'Si Jéhovah t’accordait ce que tu demandes, qu’en ferais-tu ?',
    thanks?'Comment aimerais-tu exprimer ta gratitude ?':'Quelle aide peux-tu demander, même si les choses se passent autrement ?',
    'Quel petit geste peux-tu faire aujourd’hui ?','Mes mots pour prier'
  ][n]);question.tabIndex=-1;question.id='jgQuestion';
  const field=(value,placeholder,change)=>{
   const f=add(stage,'textarea');f.value=value;f.placeholder=placeholder;
   f.rows=n===4?8:3;f.autocomplete='off';f.spellcheck=false;
   f.setAttribute('aria-labelledby','jgQuestion');f.oninput=()=>change(f.value);return f;
  };
  const note=message=>add(stage,'p',message,'jgHint');
  if(n<4){
   if(n===0)passage(stage,ref,chapter,summary);
   if(n===1)passage(stage,...(thanks?
    ['Psaume 103:2','19/103','Prends le temps de te rappeler ce que tu as reçu et ce que cela a changé pour toi.']:
    ['Jacques 4:3','59/4','Jacques invite à examiner nos intentions. Avoir un besoin personnel est légitime. Tu peux reconnaître plusieurs motivations et réfléchir aux effets sur les autres.']));
   if(n===2){
    passage(stage,'1 Jean 5:14','62/5','Jean nous invite à demander selon la volonté de Dieu. Une demande sincère laisse ouverte la façon dont Jéhovah y répondra.');
    add(stage,'p',ref+' · '+summary,'jgHint');
   }
   if(n===3)passage(stage,'Jacques 2:17','59/2','La foi se manifeste par des actes. Choisis une action qui dépend de toi, même toute petite.');
   const f=field(answers[n],['Parle à Jéhovah avec tes propres mots…','Mes raisons, mes hésitations…','Écris une phrase à adresser à Jéhovah…','Aujourd’hui, je peux…'][n],v=>answers[n]=v);
   if(n===2||n===3){
    const hint=add(stage,'div',null,'jgIdea');
    add(hint,'span',(n===2?'Exemple de prière':'Exemple de geste')+' · '+(n===2?idea:action));
    const use=btn(hint,'Utiliser cet exemple',()=>{
     if(!f.value.trim()){f.value=n===2?idea:action;answers[n]=f.value;use.hidden=true;f.focus()}
    },'jgLink');
    use.hidden=!!f.value.trim();f.addEventListener('input',()=>use.hidden=!!f.value.trim());
   }
   note(n===1||n===3?'Note personnelle, exclue du texte de la prière.':'Tu peux répondre en silence ou écrire une phrase pour ta prière.');
   const nav=add(stage,'div',null,'jgRow');
   if(n)btn(nav,'Précédent',()=>render(n-1));
   btn(nav,n===3?'Relire ma prière':'Continuer →',()=>render(n+1),'jgPrimary');
  }else{
   const generated=compose();
   const f=field(custom??generated,'Jéhovah, mon Père…',v=>{custom=v;save.disabled=!v.trim()});
   if(custom!==null&&custom!==generated){
    note('Tes retouches sont conservées. Tu peux reprendre les phrases des questions 1 et 3.');
    btn(stage,'Recomposer avec mes réponses',()=>{if(confirm('Remplacer le texte retouché par tes réponses actuelles ?')){custom=null;render(n)}},'jgLink');
   }
   const recap=add(stage,'div',null,'jgRecap');
   add(recap,'strong',ref+' · '+label);
   answers.forEach((v,i)=>{
    if(!v.trim()||i===0||i===2)return;
    add(recap,'small',names[i]);add(recap,'p',v);
   });
   note('Tu peux prier ici. Seul le texte que tu choisis d’ajouter rejoindra ton brouillon dans Prière. Le journal peut être synchronisé selon tes réglages.');
   const notice=add(stage,'div');notice.setAttribute('aria-live','polite');
   const nav=add(stage,'div',null,'jgRow');
   btn(nav,'Précédent',()=>render(3));
   const save=btn(nav,'Ajouter au brouillon',()=>transfer(f.value,target,notice),'jgPrimary');
   save.disabled=!f.value.trim();
   btn(stage,'Terminer et effacer',exit,'jgLink');
  }
  add(stage,'p','Réflexion temporaire · Effacée en quittant le guide.','jgPrivacy');
  dialog.scrollTop=0;question.focus({preventScroll:true});
 }
 render(0);
}
window.SynapseFaith={open};
})();
