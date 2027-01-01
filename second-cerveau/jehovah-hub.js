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
function show(){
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
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(!dialog.querySelector('.jhInside').hidden)show();else back()});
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
}
window.SynapseFaith={open};
})();
