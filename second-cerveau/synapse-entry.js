/* Synapse - carte neuronale integree au Second Cerveau.
 * Les idees proviennent de second-brain-current (navigateur de l'utilisateur).
 * Aucun contenu personnel n'est publie dans le depot.
 */
(() => {
'use strict';
const PAGE='synapse', STORE='second-brain-synapse-v5-progress', SOURCE='second-brain-current';
const COLORS=['#e38db9','#f1be74','#6bdfc8','#9cb3ff','#bba1ff','#6dcdf5'];
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>Number.isFinite(x)?x:0;
let graph={nodes:[],edges:[]},nodes=new Map(),edges=new Map(),parentEdges=new Map();
let xp={xp:0,returns:0,edge:null,t:.7,atCenter:false,away:true,furthest:0};
let camera={x:0,y:0,z:1},stage,svg,layer,tab,page,panel,status,drag,ready=false,chosen=null;
let moveBubbles=false;
let pseudoFullscreen=false,previousPageOverflow='',previousScrollY=0,lastStageSize=null;
let centerInside=false,centerClickPending=false,centerSoundEnabled=true,centerAudio=null;

/* Mission progress is independent of the spiritual centre and historic return XP. */
const MISSION_STORE='second-brain-synapse-missions-v1', DIFFICULTIES=['Découverte','Application','Maîtrise'];
let missionData=Object.create(null),missionStorageOK=true,missionPulseTimer;
function loadMissions(){
 try{
  const raw=JSON.parse(localStorage.getItem(MISSION_STORE)||'{}');
  missionData=Object.create(null);
  for(const [key,items] of Object.entries(raw||{})){
   if(!key.startsWith('b:')||!Array.isArray(items))continue;
   missionData[key]=items.filter(m=>m&&typeof m.id==='string'&&typeof m.title==='string'&&typeof m.goal==='string'&&Number.isInteger(m.difficulty)&&m.difficulty>=0&&m.difficulty<=2).map(m=>({id:m.id,title:m.title,goal:m.goal,difficulty:m.difficulty,done:m.done===true,evidence:String(m.evidence||''),assessment:['easy','balanced','hard'].includes(m.assessment)?m.assessment:'balanced',completedAt:String(m.completedAt||'')}));
  }
 }catch{missionStorageOK=false;msg('Missions : sauvegarde illisible, aucune écriture automatique.')}
}
function saveMissions(){if(!missionStorageOK)return false;try{localStorage.setItem(MISSION_STORE,JSON.stringify(missionData));return true}catch{msg('Sauvegarde des missions impossible. Vérifie le stockage du navigateur.');return false}}
function missionKey(n){return 'b:'+String(n.sourceId??n.id)}
function missions(n){return !n||n.center?[]:missionData[missionKey(n)]||[]}
function missionStats(n){const list=missions(n),done=list.filter(m=>m.done).length;return{total:list.length,done,ratio:list.length?done/list.length:0}}
function missionPoints(){return Object.values(missionData).flat().reduce((v,m)=>v+(m.done?10*(m.difficulty+1):0),0)}
function nextDifficulty(n){
 const last=missions(n).filter(m=>m.done).slice().sort((a,b)=>b.completedAt.localeCompare(a.completedAt))[0];
 return last?Math.max(0,Math.min(2,last.difficulty+(last.assessment==='easy'?1:last.assessment==='hard'?-1:0))):0;
}
function missionActive(n){return !n.center&&attentionNode(edges.get(xp.edge),xp.t,nodes)?.id===n.id}
function syncMissionPanel(active){
 if(!panel||panel.hidden)return;
 const section=$('[data-missions]',panel);if(!section)return;
 const enabled=!!active&&!active.center&&active.id===section.dataset.missions;
 const label=$('[data-mission-focus]',section);
 if(label){const text=enabled?'Bulle active : tu peux valider tes missions.':'Amène la bille Moi dans cette bulle pour valider une mission.';if(label.textContent!==text)label.textContent=text;}
 for(const button of section.querySelectorAll('[data-mission-validate]'))button.disabled=!enabled||!missionStorageOK;
}
function pulseMission(){
 if(!stage||stage.classList.contains('syn-motion-paused')||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 clearTimeout(missionPulseTimer);stage.classList.remove('syn-mission-celebrate');
 void stage.offsetWidth;stage.classList.add('syn-mission-celebrate');
 missionPulseTimer=setTimeout(()=>stage?.classList.remove('syn-mission-celebrate'),850);
}
function missionElement(tag,text,parent){const el=document.createElement(tag);if(text!=null)el.textContent=text;if(parent)parent.append(el);return el}
function missionField(form,title,tag,placeholder){
 const label=missionElement('label',title,form),field=missionElement(tag,null,label);
 if(tag!=='select'){field.required=true;field.placeholder=placeholder||'';field.maxLength=tag==='textarea'?700:180;if(tag==='textarea')field.rows=2}
 return field;
}
function missionSelect(select,options){options.forEach(([value,label])=>{const option=missionElement('option',label,select);option.value=value})}

function openMissions(){
 const active=attentionNode(edges.get(xp.edge),xp.t,nodes), selected=nodes.get(chosen);
 if(active&&!active.center){inspect(active,true);return}
 if(selected&&!selected.center){inspect(selected,true);return}
 chosen=null;panel.replaceChildren();
 const heading=missionElement('h3','Choisir une bulle pour ses missions',panel);
 const close=missionElement('button','Fermer',panel);close.type='button';close.onclick=()=>{panel.hidden=true;draw()};
 missionElement('p','Choisis un domaine. Tu peux préparer une mission sans déplacer la bille ; pour la valider, amène la bille Moi dans cette bulle.',panel);
 const list=missionElement('div',null,panel);list.className='syn-mission-chooser';
 for(const n of graph.nodes.filter(n=>!n.center)){
  const stats=missionStats(n),button=missionElement('button',n.label+' · '+stats.done+'/'+stats.total,list);
  button.type='button';button.onclick=()=>inspect(n,true);
 }
 if(!graph.nodes.some(n=>!n.center)){
  missionElement('p','Aucune autre bulle disponible. Charge ta carte ou crée une première bulle.',panel);
  const add=missionElement('button','＋ Créer une bulle',panel);add.type='button';add.onclick=()=>editBubble(nodes.get('centre'),true);
 }
 panel.hidden=false;panel.scrollTop=0;close.focus();
}
function syncMissionHud(active){
 const text=$('[data-mission-hud]',page);if(!text)return;
 const n=active&&!active.center?active:nodes.get(chosen);
 if(!n||n.center){text.textContent='Choisis une bulle pour créer tes missions.';return}
 const stats=missionStats(n);
 text.textContent=n.label+' · '+stats.done+'/'+stats.total+' missions · '+Math.round(stats.ratio*100)+' %';
}

function renderMissions(n){
 if(!n||n.center)return;
 const section=missionElement('section',null,panel);section.className='syn-missions';section.dataset.missions=n.id;
 missionElement('h4','Missions de cette bulle',section);
 const stats=missionStats(n),percent=Math.round(stats.ratio*100);
 missionElement('p',stats.done+' / '+stats.total+' missions accomplies · '+percent+' %',section);
 const bar=missionElement('progress',null,section);bar.max=100;bar.value=percent;bar.setAttribute('aria-label','Progression des missions');
 missionElement('p','',section).dataset.missionFocus='1';
 missionElement('p','Difficulté suggérée : '+DIFFICULTIES[nextDifficulty(n)]+' (ajustable).',section);
 const list=missions(n);
 for(const m of list){
  const item=missionElement('div',null,section);item.className='syn-mission-item';
  missionElement('strong',(m.done?'✓ ':'')+m.title,item);
  missionElement('p','Critère : '+m.goal+' · '+DIFFICULTIES[m.difficulty],item);
  if(m.done){missionElement('p','Résultat déclaré : '+m.evidence+' · +'+(10*(m.difficulty+1))+' XP',item);continue}
  const details=missionElement('details',null,item);missionElement('summary','Valider cette mission',details);
  const form=missionElement('form',null,details);form.className='syn-bubble-form';
  const evidence=missionField(form,'Résultat obtenu / preuve','textarea','Ex. 4 bonnes réponses sur 5');
  const rating=missionField(form,'Comment était le défi ?','select');
  missionSelect(rating,[['balanced','Adapté'],['easy','Trop facile'],['hard','Trop difficile']]);
  const button=missionElement('button','Mission accomplie',form);button.type='submit';button.dataset.missionValidate='1';
  const error=missionElement('p','',form);error.setAttribute('role','alert');
  form.addEventListener('submit',event=>{
   event.preventDefault();
   if(!missionActive(n)){error.textContent='Reviens dans cette bulle avant de valider.';return}
   if(m.done||!evidence.value.trim())return;
   const old={...m};m.done=true;m.evidence=evidence.value.trim();m.assessment=rating.value;m.completedAt=new Date().toISOString();
   if(!saveMissions()){Object.assign(m,old);error.textContent='Mission non enregistrée. Vérifie le stockage.';return}
   inspect(nodes.get(n.id)||n);pulseMission();msg('Mission accomplie : +'+(10*(m.difficulty+1))+' XP. Retour au centre à ton rythme.');
  });
  const remove=missionElement('button','Retirer la mission',item);remove.type='button';
  remove.onclick=()=>{if(m.done||!window.confirm('Retirer cette mission non accomplie ?'))return;const key=missionKey(n),previous=missionData[key];missionData[key]=previous.filter(x=>x.id!==m.id);if(!saveMissions()){missionData[key]=previous;return}inspect(nodes.get(n.id)||n)};
 }
 const details=missionElement('details',null,section);details.open=!list.length;missionElement('summary','＋ Nouvelle mission',details);
 const form=missionElement('form',null,details);form.className='syn-bubble-form';
 const title=missionField(form,'Mission','input','Ex. Réviser un chapitre');
 const goal=missionField(form,'Critère de réussite','textarea','Ex. Expliquer les 4 concepts sans mes notes');
 const difficulty=missionField(form,'Difficulté','select');
 missionSelect(difficulty,DIFFICULTIES.map((v,i)=>[String(i),v]));difficulty.value=String(nextDifficulty(n));
 const submit=missionElement('button','Créer la mission',form);submit.type='submit';submit.disabled=!missionStorageOK;
 const error=missionElement('p','',form);error.setAttribute('role','alert');
 form.addEventListener('submit',event=>{
  event.preventDefault();if(!title.value.trim()||!goal.value.trim())return;
  const key=missionKey(n),previous=missionData[key]||[],id=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  missionData[key]=[...previous,{id,title:title.value.trim(),goal:goal.value.trim(),difficulty:Number(difficulty.value),done:false,evidence:'',assessment:'balanced',completedAt:''}];
  if(!saveMissions()){missionData[key]=previous;error.textContent='La mission n’a pas été sauvegardée.';return}
  inspect(nodes.get(n.id)||n);msg('Mission enregistrée. Le critère de réussite guidera ta progression.');
 });
 missionElement('p','Les XP reflètent les missions déclarées accomplies, pas une mesure automatique de maîtrise ni de spiritualité.',section);
}


/* Competence paths: evidence, self-assessment, autonomy and spaced recall.
 * Separate local store; no modification of the existing mind map or mission history. */
const SKILL_STORE='second-brain-synapse-skills-v1';
const SKILL_LEVELS=['Découverte','Compréhension','Application','Maîtrise'];
const SKILL_CRITERIA=['Identifier le sujet et expliquer sa définition avec ses mots.','Expliquer les mécanismes, distinguer les notions et donner un exemple.','Résoudre un cas concret, justifier les choix et vérifier le résultat.','Réussir un nouveau défi sans aide, expliquer les erreurs possibles et transférer la compétence.'];
const SKILL_METHODS=['Rappel actif','Explication orale / Feynman','Exercice pratique','Simulation / étude de cas','Lecture et synthèse'];
let skillData=Object.create(null),skillStorageOK=true;
function loadSkills(){
 try{
  const raw=JSON.parse(localStorage.getItem(SKILL_STORE)||'{}');
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('invalid store');
  skillData=Object.create(null);skillStorageOK=true;
  for(const [key,items] of Object.entries(raw)){
   if(!key.startsWith('b:')||!Array.isArray(items))continue;
   skillData[key]=items.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&Array.isArray(x.attempts)).map(x=>({id:x.id,title:x.title,purpose:String(x.purpose||''),criteria:Array.from({length:4},(_,i)=>String(x.criteria?.[i]||SKILL_CRITERIA[i])),createdAt:String(x.createdAt||''),attempts:x.attempts.filter(a=>a&&Number.isInteger(a.level)&&a.level>=0&&a.level<4&&typeof a.at==='string'&&Number.isFinite(a.score)&&a.score>=0&&a.score<=100&&['passed','retry'].includes(a.result)).map(a=>({...a,review:a.review===true}))}));
  }
 }catch{skillStorageOK=false;msg('Compétences : sauvegarde illisible, écriture suspendue.')}
}
function saveSkills(){if(!skillStorageOK)return false;try{localStorage.setItem(SKILL_STORE,JSON.stringify(skillData));return true}catch{msg('Impossible de sauvegarder les compétences.');return false}}
function skills(n){return !n||n.center?[]:skillData[missionKey(n)]||[]}
function skillStage(k){
 let level=0;
 for(let i=0;i<4;i++){
  if(!k.attempts.some(a=>!a.review&&a.level===i&&a.result==='passed'))break;
  level++;
 }
 return level;
}
function skillReview(k,now=Date.now()){
 if(skillStage(k)===0)return null;
 const last=k.attempts.filter(a=>a.result==='passed').slice().sort((a,b)=>b.at.localeCompare(a.at))[0];
 if(!last)return null;
 const due=Date.parse(last.at)+3*86400000;
 return Number.isFinite(due)?{due,ready:now>=due,level:Math.max(0,skillStage(k)-1)}:null;
}
function skillFeedback(a){
 if(a.result!=='passed')return a.challenge==='hard'?'Fractionne le problème en deux, revois un exemple puis réessaie.':'Repère l’erreur, reformule le principe et tente un nouvel exemple.';
 if(a.challenge==='easy')return 'Augmente la complexité ou essaie un contexte différent, sans tes notes.';
 if(a.challenge==='hard')return 'Consolide cet acquis avec un exercice similaire avant de poursuivre.';
 return 'Garde ta méthode ; essaie maintenant un défi de niveau suivant, ou une révision différée.';
}
function skillPass(level,score,autonomy,criterion){return criterion&&score>=80&&(level!==3||autonomy==='alone')}
function skillMetrics(items){
 const attempts=items.flatMap(k=>k.attempts),regular=attempts.filter(a=>!a.review),reviews=attempts.filter(a=>a.review);
 const passed=regular.filter(a=>a.result==='passed'),alone=passed.filter(a=>a.autonomy==='alone');
 return {skills:items.length,mastered:items.filter(k=>skillStage(k)===4).length,attempts:regular.length,mean:regular.length?Math.round(regular.reduce((v,a)=>v+a.score,0)/regular.length):null,autonomy:passed.length?Math.round(alone.length/passed.length*100):null,reviews:reviews.length,retained:reviews.length?Math.round(reviews.filter(a=>a.result==='passed').length/reviews.length*100):null,minutes:attempts.reduce((v,a)=>v+(Number(a.minutes)||0),0)};
}
function skillButton(parent,text,onClick){const b=missionElement('button',text,parent);b.type='button';b.onclick=onClick;return b}
function syncSkillPanel(active){
 const section=panel&&!panel.hidden?panel.querySelector('[data-skills]'):null;if(!section)return;
 const enabled=!!active&&!active.center&&active.id===section.dataset.skills&&skillStorageOK;
 const hint=section.querySelector('[data-skill-focus]');
 if(hint)hint.textContent=enabled?'Bulle active : tu peux enregistrer tes résultats.':'Déplace la bille Moi dans cette bulle pour enregistrer un résultat.';
 section.querySelectorAll('[data-skill-submit]').forEach(b=>b.disabled=!enabled);
}
function openSkills(){
 const active=attentionNode(edges.get(xp.edge),xp.t,nodes),selected=nodes.get(chosen);
 if(active&&!active.center){inspect(active,'skills');return}
 if(selected&&!selected.center){inspect(selected,'skills');return}
 chosen=null;panel.replaceChildren();missionElement('h3','Arbres de compétences',panel);
 skillButton(panel,'Fermer',()=>{panel.hidden=true;draw()});
 missionElement('p','Choisis la bulle dans laquelle tu souhaites développer une compétence.',panel);
 const list=missionElement('div',null,panel);list.className='syn-mission-chooser';
 for(const n of graph.nodes.filter(n=>!n.center)){const m=skillMetrics(skills(n));skillButton(list,n.label+' · '+m.mastered+'/'+m.skills+' maîtrisées',()=>inspect(n,'skills'))}
 if(!graph.nodes.some(n=>!n.center))missionElement('p','Crée ou charge une bulle dans ta carte pour commencer.',panel);
 panel.hidden=false;panel.scrollTop=0;
}
function skillMetricRow(parent,name,value){
 const row=missionElement('div',null,parent);row.className='syn-skill-metric';missionElement('span',name,row);missionElement('strong',String(value),row);
}
function openSkillReport(){
 chosen=null;panel.replaceChildren();missionElement('h3','Bilan des apprentissages',panel);skillButton(panel,'Fermer',()=>{panel.hidden=true;draw()});
 const section=missionElement('section',null,panel);section.className='syn-missions syn-skills';
 const all=graph.nodes.filter(n=>!n.center).flatMap(n=>skills(n)),m=skillMetrics(all);
 const ms=graph.nodes.filter(n=>!n.center).map(n=>missionStats(n));
 skillMetricRow(section,'Missions accomplies',ms.reduce((v,x)=>v+x.done,0)+' / '+ms.reduce((v,x)=>v+x.total,0));
 skillMetricRow(section,'Compétences maîtrisées (déclarées)',m.mastered+' / '+m.skills);
 skillMetricRow(section,'Tentatives',m.attempts);
 skillMetricRow(section,'Score moyen déclaré',m.mean===null?'—':m.mean+' %');
 skillMetricRow(section,'Réussites sans aide',m.autonomy===null?'—':m.autonomy+' %');
 skillMetricRow(section,'Rétention (révisions)',m.retained===null?'—':m.retained+' % · '+m.reviews+' tests');
 skillMetricRow(section,'Temps déclaré',m.minutes+' min');
 const due=all.filter(k=>skillReview(k)?.ready).length;
 skillMetricRow(section,'Révisions suggérées à J+3',due);
 missionElement('p','Ces chiffres reposent sur tes propres évaluations. Ils ne sont pas une note de cours ni une mesure spirituelle. Aucune pénalité de repos.',section);
 const back=skillButton(section,'Choisir une compétence',openSkills);panel.hidden=false;panel.scrollTop=0;back.focus();
}
function renderSkillAttempt(parent,n,k,level,review=false){
 const details=missionElement('details',null,parent);details.open=!review;
 missionElement('summary',review?'Révision sans notes':'Préparer et évaluer le défi',details);
 const form=missionElement('form',null,details);form.className='syn-bubble-form';
 missionElement('p','Critère : '+k.criteria[level],form);
 const method=missionField(form,'Méthode','select');missionSelect(method,SKILL_METHODS.map(v=>[v,v]));
 const task=missionField(form,'Défi concret choisi','textarea','Ex. Expliquer le concept à voix haute sans mes notes.');
 const evidence=missionField(form,'Résultat / preuve','textarea','Ex. 4/5 réponses correctes ; voici ce qui m’a posé problème.');
 const score=missionField(form,'Score estimé (0 à 100)','input');score.type='number';score.min='0';score.max='100';score.step='1';score.placeholder='80';
 const minutes=missionField(form,'Temps consacré en minutes (facultatif)','input');minutes.type='number';minutes.min='0';minutes.max='1440';minutes.required=false;
 const autonomy=missionField(form,'Autonomie','select');missionSelect(autonomy,[['guided','Avec aide / notes'],['partial','Avec un peu d’aide'],['alone','Sans aide ni notes']]);
 const challenge=missionField(form,'Difficulté ressentie','select');missionSelect(challenge,[['balanced','Adaptée'],['easy','Trop facile'],['hard','Trop difficile']]);
 const criterion=missionField(form,'Critère de réussite atteint ?','select');missionSelect(criterion,[['no','Pas encore'],['yes','Oui, d’après ma vérification']]);
 const feedback=missionField(form,'Ce qui a marché / à améliorer','textarea','Décris une réussite, une erreur et la prochaine action.');
 const control=missionElement('button','Enregistrer le résultat',form);control.type='submit';control.dataset.skillSubmit='1';
 const error=missionElement('p','',form);error.setAttribute('role','alert');
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!missionActive(n)){error.textContent='Amène la bille Moi dans cette bulle.';return}
  if(!review&&skillStage(k)!==level){error.textContent='Le niveau a changé. Actualise le panneau.';return}
  if(review&&!skillReview(k)?.ready){error.textContent='La prochaine révision J+3 n’est pas encore proposée.';return}
  const value=Number(score.value);
  if(!score.value||!Number.isFinite(value)||value<0||value>100||![task,evidence,feedback].every(x=>x.value.trim())){error.textContent='Complète le défi, le résultat, le score et le bilan.';return}
  const passed=skillPass(level,value,autonomy.value,criterion.value==='yes');
  const attempt={level,review,at:new Date().toISOString(),method:method.value,task:task.value.trim(),evidence:evidence.value.trim(),score:value,minutes:Math.min(1440,Math.max(0,Number(minutes.value)||0)),autonomy:autonomy.value,challenge:challenge.value,reflection:feedback.value.trim(),result:passed?'passed':'retry'};
  k.attempts.push(attempt);
  if(!saveSkills()){k.attempts.pop();error.textContent='Résultat non enregistré.';return}
  inspect(nodes.get(n.id)||n,'skills');
  if(passed)pulseMission();
  msg((passed?'Étape validée selon ton évaluation. ':'Entraînement enregistré sans pénalité. ')+skillFeedback(attempt));
 });
}
function renderSkills(n){
 if(!n||n.center)return;
 const section=missionElement('section',null,panel);section.className='syn-missions syn-skills';section.dataset.skills=n.id;
 missionElement('h4','Arbre de compétences',section);
 missionElement('p','Découvrir → comprendre → appliquer → maîtriser. Les étapes sont validées par tes résultats, pas par le temps passé.',section);
 missionElement('p','',section).dataset.skillFocus='1';
 const items=skills(n);
 for(const k of items){
  const item=missionElement('article',null,section);item.className='syn-mission-item';
  missionElement('strong',k.title,item);missionElement('p',k.purpose,item);
  const level=skillStage(k);
  const path=missionElement('div',null,item);path.className='syn-skill-path';
  for(let i=0;i<4;i++){
   const step=missionElement('div',null,path);step.className='syn-skill-step';step.dataset.state=i<level?'passed':i===level?'current':'later';
   missionElement('strong',(i<level?'✓ ':i===level?'→ ':'○ ')+SKILL_LEVELS[i],step);missionElement('p',k.criteria[i],step);
  }
  const last=k.attempts[k.attempts.length-1];
  if(last){missionElement('p','Dernier résultat : '+last.score+' % · '+(last.result==='passed'?'validé':'à retravailler')+' · '+last.reflection,item);missionElement('p','Conseil : '+skillFeedback(last),item)}
  if(level<4)renderSkillAttempt(item,n,k,level);
  else missionElement('p','Parcours terminé selon tes critères. Vérifie la rétention sur un nouveau défi.',item);
  const review=skillReview(k);
  if(review){missionElement('p',review.ready?'Révision J+3 disponible : vérifie ce que tu retiens.':'Prochaine révision suggérée : '+new Date(review.due).toLocaleDateString('fr-CA'),item);if(review.ready)renderSkillAttempt(item,n,k,review.level,true)}
  if(k.attempts.length){
   const history=missionElement('details',null,item);missionElement('summary','Historique des essais ('+k.attempts.length+')',history);
   for(const a of k.attempts.slice().reverse()){missionElement('p',new Date(a.at).toLocaleDateString('fr-CA')+' · '+(a.review?'Révision':SKILL_LEVELS[a.level])+' · '+a.score+' %\n'+a.task+'\n'+a.evidence+'\n'+a.reflection,history)}
  }
 }
 const details=missionElement('details',null,section);details.open=!items.length;missionElement('summary','＋ Nouvelle compétence',details);
 const form=missionElement('form',null,details);form.className='syn-bubble-form';
 const title=missionField(form,'Compétence','input','Ex. Segmentation du marché');
 const purpose=missionField(form,'Pourquoi la développer ?','textarea','Ex. Être capable de défendre mes décisions.');
 const criteria=SKILL_CRITERIA.map((v,i)=>{const f=missionField(form,'Critère – '+SKILL_LEVELS[i],'textarea');f.value=v;return f});
 const add=missionElement('button','Créer le parcours',form);add.type='submit';add.disabled=!skillStorageOK;
 const error=missionElement('p','',form);error.setAttribute('role','alert');
 form.addEventListener('submit',event=>{
  event.preventDefault();if(![title,purpose,...criteria].every(f=>f.value.trim()))return;
  const key=missionKey(n),prev=skillData[key]||[],id=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  skillData[key]=[...prev,{id,title:title.value.trim(),purpose:purpose.value.trim(),criteria:criteria.map(f=>f.value.trim()),createdAt:new Date().toISOString(),attempts:[]}];
  if(!saveSkills()){skillData[key]=prev;error.textContent='Parcours non sauvegardé.';return}
  inspect(nodes.get(n.id)||n,'skills');msg('Compétence créée. Commence par un défi de découverte.');
 });
 missionElement('p','Règle initiale, ajustable par le projet : critère atteint et score déclaré ≥80 %. La maîtrise demande une démonstration sans aide. Aucun XP spirituel.',section);
}

function tree(){
 try{const s=JSON.parse(localStorage.getItem(SOURCE)||'null');if(s?.tree?.children)return s.tree}catch{}
 try{if(typeof state!=='undefined'&&state?.tree?.children)return state.tree}catch{}
 return null;
}
function convert(root){
 const result={nodes:[{id:'centre',label:'Jéhovah',x:0,y:0,color:'#ffd48a',center:true,body:"Jéhovah au centre. Les liens symbolisent Jésus-Christ.\n\nÉsaïe 26:3 — Traduction du monde nouveau\n« Tu protégeras ceux qui s’appuient complètement sur toi ; tu leur accorderas une paix constante, car c’est en toi qu’ils mettent leur confiance. »",link:'https://www.jw.org/fr/la-bible-et-vous/versets-bibliques/isaie-26-3/'}],edges:[]};
 const used=new Set(['centre']),ox=num(root.x),oy=num(root.y);
 let k=0;
 function walk(n,parent,color,depth){
   if(result.nodes.length>400||depth>45)return;
   let id=String(n.id||'n'+(++k));if(used.has(id))id+='_'+(++k);used.add(id);
   result.nodes.push({id,sourceId:n.id==null?null:String(n.id),label:String(n.title||'Idée'),x:num(n.x)-ox,y:num(n.y)-oy,color,center:false,body:String(n.body||''),link:String(n.link||'')});
   result.edges.push({id:parent+'-'+id,a:parent,b:id,color});
   (Array.isArray(n.children)?n.children:[]).forEach(c=>walk(c,id,color,depth+1));
 }
 (root.children||[]).forEach((c,i)=>walk(c,'centre',COLORS[i%COLORS.length],1));
 return result;
}
function loadXp(){try{const p=JSON.parse(localStorage.getItem(STORE)||'null');if(!p)return;
 xp.xp=Number.isSafeInteger(p.xp)&&p.xp>=0?p.xp:0;
 xp.returns=Number.isSafeInteger(p.returns)&&p.returns>=0?p.returns:0;
 xp.edge=typeof p.edge==='string'?p.edge:null;
 xp.t=Number.isFinite(p.t)?Math.min(1,Math.max(0,p.t)):.7;
 xp.atCenter=!!p.atCenter;xp.away=!!p.away;xp.furthest=num(p.furthest);
 }catch{}}
function save(){try{localStorage.setItem(STORE,JSON.stringify(xp))}catch{msg('Stockage bloqué : exporte une copie XP.')}}
function msg(s){if(status)status.textContent=s}
function w(){return Math.max(220,svg?.clientWidth||stage?.clientWidth||600)}
function h(){return Math.max(270,svg?.clientHeight||stage?.clientHeight||480)}
function refresh(){
 const r=tree();
 centerClickPending=false;centerInside=false;
 if(!r){graph={nodes:[],edges:[]};nodes=new Map();edges=new Map();parentEdges=new Map();draw();syncQuickMusicPicker();msg('Carte introuvable. Charge tes données dans l’onglet Carte.');return}
 graph=convert(r);nodes=new Map(graph.nodes.map(n=>[n.id,n]));edges=new Map(graph.edges.map(e=>[e.id,e]));parentEdges=new Map(graph.edges.map(e=>[e.b,e]));
 if(!edges.has(xp.edge)){xp.edge=graph.edges[0]?.id||null;xp.t=.7;xp.atCenter=false;xp.away=true;xp.furthest=0}
 const currentEdge=edges.get(xp.edge);if(currentEdge){const p=pos(currentEdge,xp.t);centerInside=Math.hypot(p.x,p.y)<=41;}
 $('[data-count]',page).textContent=graph.nodes.length-1;$('[data-links]',page).textContent=graph.edges.length;
 if(!ready){home();ready=true}
 draw();syncQuickMusicPicker();save();msg('Vue synchronisée : connexions normales seulement.');
}
function coords(e,nodeMap=nodes){
 const a=nodeMap.get(e.a),b=nodeMap.get(e.b);if(!a||!b)return null;
 const dx=b.x-a.x,dy=b.y-a.y;
 return {a,b,c:{x:a.x+dx*.36-dy*.052,y:a.y+dy*.36+dx*.052},d:{x:a.x+dx*.64-dy*.052,y:a.y+dy*.64+dx*.052}};
}
function pos(e,t,nodeMap=nodes){
 const g=coords(e,nodeMap);if(!g)return{x:0,y:0};
 const v=1-t;
 return {x:v*v*v*g.a.x+3*v*v*t*g.c.x+3*v*t*t*g.d.x+t*t*t*g.b.x,y:v*v*v*g.a.y+3*v*v*t*g.c.y+3*v*t*t*g.d.y+t*t*t*g.b.y};
}
function path(e){const g=coords(e);return g?'M '+g.a.x+' '+g.a.y+' C '+g.c.x+' '+g.c.y+' '+g.d.x+' '+g.d.y+' '+g.b.x+' '+g.b.y:''}
function nearest(e,x,y){
 let best={d:Infinity,t:0};
 for(let i=0;i<=75;i++){const t=i/75,p=pos(e,t),d=(p.x-x)**2+(p.y-y)**2;if(d<best.d)best={d,t}}
 const left=Math.max(0,best.t-.014),right=Math.min(1,best.t+.014);
 for(let i=0;i<10;i++){const t=left+(right-left)*i/9,p=pos(e,t),d=(p.x-x)**2+(p.y-y)**2;if(d<best.d)best={d,t}}
 return best;
}
// Follow the existing child-to-parent connections, never a shortcut through other branches.
function returnRoute(edge,t){
 if(!edge)return [];
 const route=[],seen=new Set();
 let e=edge,end=Math.max(0,Math.min(1,t));
 while(e&&!seen.has(e.id)&&route.length<46){
  seen.add(e.id);route.push({e,t:end});
  if(e.a==='centre')break;
  e=parentEdges.get(e.a);end=1;
 }
 return route[route.length-1]?.e.a==='centre'?route:[];
}
function drawReturnGuidance(){
 const hint=$('[data-return-hint]',page),edge=edges.get(xp.edge);
 const p=edge?pos(edge,xp.t):null,away=!!p&&Math.hypot(p.x,p.y)>41;
 const route=away?returnRoute(edge,xp.t):[];
 if(hint)hint.hidden=!route.length;
 if(!route.length)return '';
 let html='<g data-return-guide="1" pointer-events="none" aria-hidden="true">';
 for(const {e,t} of route){
  if(t<=.001)continue;
  const a=pos(e,0),b=pos(e,t),length=Math.hypot(b.x-a.x,b.y-a.y);
  if(length<1)continue;
  const points=Array.from({length:17},(_,i)=>{const p=pos(e,t*i/16);return p.x+','+p.y}).join(' ');
  html+='<polyline points="'+points+'" fill="none" stroke="#ffd48a" stroke-width="5" stroke-linecap="round" opacity=".45"/>';
  const startPadding=e.a==='centre'?47:31,endPadding=t<.999?20:31;
  if(length<=startPadding+endPadding)continue;
  const count=Math.min(4,Math.max(1,Math.ceil((length-startPadding-endPadding)*camera.z/95)));
  const size=Math.max(9,Math.min(24,13/camera.z));
  for(let i=0;i<count;i++){
   const u=t*(startPadding+(length-startPadding-endPadding)*(i+.5)/count)/length;
   const p=pos(e,u),before=pos(e,Math.max(0,u-.008)),after=pos(e,Math.min(t,u+.008));
   const angle=Math.atan2(before.y-after.y,before.x-after.x)*180/Math.PI;
   html+='<g data-return-arrow="1" transform="translate('+p.x+' '+p.y+') rotate('+angle+') scale('+size/13+')"><path d="M -7 -7 L 1 0 L -7 7 M 1 -7 L 9 0 L 1 7" fill="none" stroke="#171e35" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M -7 -7 L 1 0 L -7 7 M 1 -7 L 9 0 L 1 7" fill="none" stroke="#ffdb92" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>';
  }
 }
 return html+'</g>';
}
// Bible Canvas is unlocked by the actual marble position, not by selecting the centre or panning.
function isBibleCanvasUnlocked(edge,t,nodeMap){
 if(!edge||!nodeMap.has(edge.a)||!nodeMap.has(edge.b)||!Number.isFinite(t))return false;
 const p=pos(edge,t,nodeMap);
 return Math.hypot(p.x,p.y)<=41;
}
function canOpenBibleCanvas(){
 const root=tree();if(!root)return false;
 const snapshot=convert(root),nodeMap=new Map(snapshot.nodes.map(n=>[n.id,n]));
 return isBibleCanvasUnlocked(snapshot.edges.find(e=>e.id===xp.edge),xp.t,nodeMap);
}
function syncBibleCanvasAccess(){
 const unlocked=isBibleCanvasUnlocked(edges.get(xp.edge),xp.t,nodes);
 const access=$('[data-bible-access]',page);
 if(access){access.classList.toggle('syn-bible-ready',unlocked);const label=$('[data-bible-state]',access);label.textContent=unlocked?'Tu es dans la bulle Jéhovah.':'Ramène la bille Moi dans Jéhovah pour étudier la Bible.';}
 for(const button of $$('[data-do="bible-canvas"]',page)){
  button.disabled=!unlocked;
  button.textContent=unlocked?'📖 Ouvrir Bible Canvas':'🔒 Bible Canvas verrouillé';
  button.setAttribute('aria-disabled',String(!unlocked));
  button.title=unlocked?'Commencer ou reprendre une étude biblique':'Déplace la bille Moi dans la bulle Jéhovah pour ouvrir Bible Canvas.';
 }
}
function openBibleCanvas(){
 const bibleTab=$('.tab[data-page="bible-canvas"]');
 if(!bibleTab){msg('Bible Canvas est introuvable.');return}
 bibleTab.click();
}
function guardBibleCanvasNavigation(event){
 const target=event.target?.closest?.('.tab[data-page="bible-canvas"]');
 if(!target)return;
 if(!canOpenBibleCanvas()){
  event.preventDefault();event.stopImmediatePropagation();
  tab.click();
  requestAnimationFrame(()=>{msg('Bible Canvas : ramène la bille Moi dans la bulle Jéhovah pour accéder à ton étude.');});
  return;
 }
 if(pseudoFullscreen)exitOverlayFullscreen();
 if(document.fullscreenElement===page)document.exitFullscreen?.().catch(()=>{});
}
// One temporary intention at a time; the permanent centre has priority.
function attentionNode(edge,t,nodeMap){
 if(!edge||!Number.isFinite(t)||!nodeMap.has(edge.a)||!nodeMap.has(edge.b))return null;
 const p=pos(edge,t,nodeMap);
 if(Math.hypot(p.x,p.y)<=41)return nodeMap.get('centre')||null;
 let active=null,best=Infinity;
 for(const id of [edge.a,edge.b]){
  const n=nodeMap.get(id);if(!n||n.center)continue;
  const distance=Math.hypot(p.x-n.x,p.y-n.y);
  if(distance<=26&&distance<best){active=n;best=distance}
 }
 return active;
}
function syncAttentionDisplay(active){
 const label=$('[data-attention-label]',page),detail=$('[data-attention-detail]',page);
 const name=active?active.label:'En chemin';
 const meaning=active?.center?'Ma source permanente et la finalité de mes actions':active?'Une intention temporaire, pour Jéhovah à travers Jésus-Christ':'Une seule intention à la fois, pour Jéhovah.';
 if(label&&label.textContent!==name)label.textContent=name;
 if(detail&&detail.textContent!==meaning)detail.textContent=meaning;
}
function draw(){
 if(!svg)return;const active=attentionNode(edges.get(xp.edge),xp.t,nodes);syncAttentionDisplay(active);syncBibleCanvasAccess();syncMissionPanel(active);syncSkillPanel(active);syncMissionHud(active);syncWorship();svg.setAttribute('viewBox','0 0 '+w()+' '+h());
 if(!graph.nodes.length){const hint=$('[data-return-hint]',page);if(hint)hint.hidden=true;layer.innerHTML='<text x="50%" y="50%" text-anchor="middle" fill="#bbcae8">Aucune carte disponible</text>';return}
 let html='<g transform="translate('+camera.x+' '+camera.y+') scale('+camera.z+')">';
 for(const e of graph.edges)html+='<path d="'+path(e)+'" stroke="'+e.color+'" stroke-width="2.8" stroke-linecap="round" opacity="'+(e.id===xp.edge?'.85':'.3')+'" fill="none"/>';
 html+=drawReturnGuidance();
 graph.nodes.forEach((n,i)=>{
  const r=n.center?41:26,lab=n.label.length>17?n.label.slice(0,16)+'…':n.label,focused=active?.id===n.id;
  const opacity=n.center||focused?'1':'.52',color=n.center?'#ffd48a':n.color;
  html+='<g data-node="'+i+'"'+(focused?' data-active-focus="1"':'')+' role="button" tabindex="0" opacity="'+opacity+'" style="cursor:pointer" aria-label="'+esc(n.label)+(focused?' — attention actuelle':'')+'">';
  if(focused)html+='<circle cx="'+n.x+'" cy="'+n.y+'" r="'+(r+15)+'" fill="'+color+'" opacity=".17"/><circle cx="'+n.x+'" cy="'+n.y+'" r="'+(r+7)+'" fill="none" stroke="'+color+'" stroke-width="1.5" opacity=".7"/>';
  const stats=missionStats(n);
  const ks=skills(n), mastered=ks.filter(k=>skillStage(k)===4).length;
  if(!n.center&&ks.length)html+='<text data-skill-count="1" x="'+n.x+'" y="'+(n.y-r-10)+'" fill="#b7a5ff" text-anchor="middle" font-size="9">'+mastered+'/'+ks.length+' comp.</text>';
  if(!n.center&&stats.total){
   const perimeter=2*Math.PI*(r+5);
   html+='<circle data-mission-ring="1" cx="'+n.x+'" cy="'+n.y+'" r="'+(r+5)+'" fill="none" stroke="#68809d" stroke-width="3" opacity=".65"/>';
   if(stats.done)html+='<circle cx="'+n.x+'" cy="'+n.y+'" r="'+(r+5)+'" fill="none" stroke="#7ee2b8" stroke-width="3" stroke-linecap="round" stroke-dasharray="'+(perimeter*stats.ratio)+' '+perimeter+'" transform="rotate(-90 '+n.x+' '+n.y+')"/>';
   html+='<text x="'+n.x+'" y="'+(n.y+r+17)+'" fill="#c5f4df" text-anchor="middle" font-size="9">'+Math.round(stats.ratio*100)+' %</text>';
  }
  html+='<circle cx="'+n.x+'" cy="'+n.y+'" r="'+(r+9)+'" fill="'+color+'" opacity="'+(focused?'.22':'.1')+'"/>'+
    '<circle cx="'+n.x+'" cy="'+n.y+'" r="'+r+'" fill="'+(focused?'#282645':'#111b31')+'" stroke="'+color+'" stroke-width="'+(focused?3.5:n.center?3:1.6)+'"/>'+
    '<text x="'+n.x+'" y="'+(n.y+4)+'" fill="#f5f7ff" font-size="'+(n.center?11:9)+'" font-weight="700" text-anchor="middle" pointer-events="none">'+esc(lab)+'</text></g>';
 });
 if(xp.edge&&edges.has(xp.edge)){
  const p=pos(edges.get(xp.edge),xp.t);
  html+='<g data-marble="1" aria-label="Bille Moi" style="cursor:grab"><circle cx="'+p.x+'" cy="'+p.y+'" r="22" fill="#af92ff" opacity=".16"/>'+
    '<circle cx="'+p.x+'" cy="'+p.y+'" r="12" fill="#f2e6ff" stroke="#9873e2" stroke-width="3"/>'+
    '<circle cx="'+(p.x-4)+'" cy="'+(p.y-4)+'" r="3" fill="#fff"/>'+
    '<text x="'+(p.x+17)+'" y="'+(p.y-11)+'" fill="#e9ddff" font-size="12" font-weight="800">Moi</text></g>';
 }
 layer.innerHTML=html+'</g>';
 const points=missionPoints();$('[data-xp]',page).textContent=points+' XP missions';
 $('[data-level]',page).textContent='Niveau '+(1+Math.floor(points/100));
 $('[data-zoom]',page).textContent=Math.round(camera.z*100)+' %';
}
function home(){camera.z=w()<720?.67:.9;camera.x=w()/2;camera.y=h()/2;draw()}
function fit(){
 if(!graph.nodes.length)return;
 const xs=graph.nodes.map(n=>n.x),ys=graph.nodes.map(n=>n.y);
 const minx=Math.min(...xs)-100,maxx=Math.max(...xs)+100,miny=Math.min(...ys)-100,maxy=Math.max(...ys)+100;
 camera.z=Math.min(1.15,Math.max(.13,Math.min((w()-25)/(maxx-minx),(h()-25)/(maxy-miny))));
 camera.x=w()/2-(minx+maxx)/2*camera.z;camera.y=h()/2-(miny+maxy)/2*camera.z;draw();
}
function zoom(v){const cx=w()/2,cy=h()/2,z=camera.z;camera.z=Math.max(.17,Math.min(2.6,z*v));camera.x=cx-(cx-camera.x)*camera.z/z;camera.y=cy-(cy-camera.y)*camera.z/z;draw()}
function world(e){const r=svg.getBoundingClientRect();const matrix=svg.getScreenCTM?.();if(matrix&&typeof DOMPoint==='function'){try{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());return{x:(p.x-camera.x)/camera.z,y:(p.y-camera.y)/camera.z}}catch{}}return{x:(e.clientX-r.left-camera.x)/camera.z,y:(e.clientY-r.top-camera.y)/camera.z}}
function setMoveBubbles(enabled){
 moveBubbles=!!enabled;
 for(const button of $('[data-do="move-bubbles"]',page)){button.setAttribute('aria-pressed',String(moveBubbles));button.textContent=moveBubbles?'✓ Terminer le déplacement':'↔ Déplacer les bulles'}
 const hint=$('[data-move-hint]',page);if(hint)hint.textContent=moveBubbles?'Glisse une bulle avec ton doigt. Jéhovah reste fixe.':'Active ce mode pour réorganiser les bulles.';
 stage.classList.toggle('syn-move-bubbles',moveBubbles);
 if(moveBubbles){panel.hidden=true;chosen=null}
 msg(moveBubbles?'Mode déplacement : fais glisser une bulle. Jéhovah reste fixe.':'Mode exploration : déplace la bille Moi sur les liens.');
 draw();
}
function finishBubbleDrag(d,cancelled){
 const n=nodes.get(d.nodeId);if(!n)return;
 if(cancelled||!d.moved){n.x=d.ox;n.y=d.oy;draw();return}
 const x=n.x,y=n.y;
 const result=typeof window.editSynapseBubble==='function'?window.editSynapseBubble({mode:'move',id:n.sourceId,x,y}):{ok:false,error:'Éditeur indisponible. Recharge la page.'};
 if(!result?.ok){n.x=d.ox;n.y=d.oy;draw();msg(result?.error||'Position non enregistrée.');return}
 refresh();msg('Position de « '+n.label+' » enregistrée.');
}
// A short, quiet click on entry, independent of XP and never repeated while inside.
function flushCenterClick(){
 if(!centerClickPending||!centerInside||!centerSoundEnabled||centerAudio?.state!=='running')return;
 centerClickPending=false;
 try{
  const t=centerAudio.currentTime,osc=centerAudio.createOscillator(),gain=centerAudio.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(820,t);osc.frequency.exponentialRampToValueAtTime(340,t+.055);
  gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.11,t+.005);gain.gain.exponentialRampToValueAtTime(.001,t+.075);
  osc.connect(gain);gain.connect(centerAudio.destination);
  osc.onended=()=>{osc.disconnect();gain.disconnect()};osc.start(t);osc.stop(t+.08);
 }catch{}
}

/* Original, quiet instrumental worship ambience. No recordings or external streams.
 * Plays only while the actual marble is inside the visible centre. */
const WORSHIP_PREF='second-brain-synapse-worship-v1';
let worshipEnabled=true,worshipVolume=.30,worshipBus=null,worshipTimer=null,worshipNext=0,worshipChord=0;
const WORSHIP_CHORDS=[[48,55,60,64,67],[45,52,57,60,64],[41,48,57,60,65],[43,50,55,62,67],[48,55,62,64,67],[40,52,55,59,64],[41,48,53,60,69],[43,50,55,60,62]];
function loadWorship(){
 try{const v=JSON.parse(localStorage.getItem(WORSHIP_PREF)||'null');if(v){worshipEnabled=v.enabled!==false;if(Number.isFinite(v.volume))worshipVolume=Math.max(0,Math.min(1,v.volume))}}catch{}
}
function saveWorship(){try{localStorage.setItem(WORSHIP_PREF,JSON.stringify({enabled:worshipEnabled,volume:worshipVolume}))}catch{}}
function worshipAtCentre(){return !!page?.classList.contains('active')&&!document.hidden&&isBibleCanvasUnlocked(edges.get(xp.edge),xp.t,nodes)}
function shouldPlayWorship(enabled,volume,visible,inside,running){return enabled&&volume>0&&visible&&inside&&running}
function worshipAllowed(){return !musicOverride(musicActive())&&shouldPlayWorship(worshipEnabled,worshipVolume,!!page?.classList.contains('active')&&!document.hidden,worshipAtCentre(),centerAudio?.state==='running')}
function worshipGain(target,bus=worshipBus){
 if(!bus||!centerAudio)return;
 const t=centerAudio.currentTime,g=bus.gain;
 if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);else{g.cancelScheduledValues(t);g.setValueAtTime(g.value,t)}
 g.linearRampToValueAtTime(target,t+.55);
}
function worshipVoice(bus,note,at,duration,amplitude,pad=false){
 const ctx=centerAudio;if(!ctx||!bus)return;
 const oscillator=ctx.createOscillator(),env=ctx.createGain();
 oscillator.type=pad?'sine':'triangle';
 oscillator.frequency.value=440*Math.pow(2,(note-69)/12);
 const attack=pad?1.8:.035,tail=pad?1.6:Math.min(1.5,duration*.8),peak=at+attack,end=at+duration;
 env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(amplitude,peak);
 env.gain.setTargetAtTime(amplitude*.18,peak,pad?2.5:.30);
 env.gain.setTargetAtTime(0,Math.max(peak,end-tail),tail/4);
 oscillator.connect(env);env.connect(bus);
 oscillator.onended=()=>{oscillator.disconnect();env.disconnect()};
 oscillator.start(at);oscillator.stop(end+.1);
}
function scheduleWorship(){
 if(!worshipAllowed()){stopWorship();syncWorshipControls();return}
 const t=centerAudio.currentTime;
 if(worshipNext<t-.1)worshipNext=t+.06;
 while(worshipNext<t+.3){
  const chord=WORSHIP_CHORDS[worshipChord%WORSHIP_CHORDS.length],at=worshipNext;
  chord.slice(0,4).forEach((n,i)=>worshipVoice(worshipBus,n,at,6.8,i===0?.075:.042,true));
  const pattern=[chord[1]+12,chord[3]+12,chord[4]+12,chord[2]+12,chord[3]+12];
  pattern.forEach((n,i)=>worshipVoice(worshipBus,n,at+.45+i*1.25,2.3,i===2?.09:.065));
  worshipNext+=7.2;worshipChord++;
 }
}
function startWorship(){
 if(worshipBus||!worshipAllowed())return;
 try{
  worshipBus=centerAudio.createGain();worshipBus.gain.value=0;worshipBus.connect(centerAudio.destination);
  worshipGain(worshipVolume*.55);worshipNext=centerAudio.currentTime+.07;worshipChord=0;
  scheduleWorship();worshipTimer=setInterval(scheduleWorship,240);
 }catch{stopWorship()}
}
function stopWorship(){
 if(worshipTimer!==null){clearInterval(worshipTimer);worshipTimer=null}
 if(!worshipBus)return;
 const old=worshipBus;worshipBus=null;
 try{worshipGain(0,old);setTimeout(()=>{try{old.disconnect()}catch{}},650)}catch{try{old.disconnect()}catch{}}
}
function syncWorshipControls(){
 if(!page)return;
 const toggle=page.querySelector('[data-worship-toggle]'),label=page.querySelector('[data-worship-state]');
 const name=worshipEnabled?'Musique worship : active':'Musique worship : coupée';
 if(toggle&&toggle.textContent!==name){toggle.textContent=name;toggle.setAttribute('aria-pressed',String(worshipEnabled))}
 const statusText=!worshipEnabled?'Désactivée':!worshipVolume?'Volume coupé':!worshipAtCentre()?'En attente de la bulle Jéhovah':musicOverride(musicActive())?'Musique personnelle de Jéhovah prioritaire.':musicLive?.kind==='worship'&&musicLive.blocked?'Appuie sur Activer le son.':musicLive?.kind==='worship'&&nativeMusic&&!nativeMusic.paused?'♫ Ambiance instrumentale en cours':'En attente du son';
 if(label&&label.textContent!==statusText)label.textContent=statusText;
}

/* Work soundtrack: native HTML audio, local file only, stable bubble assignment. */
const WORK_AUDIO_PREF='second-brain-synapse-work-audio-v1';
let workEnabled=true,workVolume=.35,workTarget=null,workRecord=null,workPlayer=null,workURL=null,workError='',workNotice='',workLoading=false,workGeneration=0,workPending=false,workNeedsGesture=false,workPlayToken=0,workOptionsSignature='';
let workScope=null,workLegacyAvailable=false;
function workAccount(){return window.SecondBrainCloudV52?.getAccountId()||'local'}
function privateAudio(action,record,replace=false){
 const b=window.SecondBrainCloudV52;
 if(!b?.privateWorkAudio||workScope==='local'||workScope!==workAccount())throw Error('Compte indisponible.');
 return b.privateWorkAudio(action,record,replace);
}
function workLabel(n){return String(n?.label||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
function workNode(n,target=workTarget){
 if(!n||n.center)return false;
 return target!==null?String(n.sourceId??n.id)===target:/\b(travail|work|emploi)\b/i.test(workLabel(n));
}
function workAtBubble(){return !!page?.classList.contains('active')&&!document.hidden&&workNode(attentionNode(edges.get(xp.edge),xp.t,nodes))}
function workAllowed(){return !musicOverride(musicActive())&&workScope===workAccount()&&workEnabled&&workVolume>0&&workAtBubble()}
function loadWorkPrefs(){
 try{const v=JSON.parse(localStorage.getItem(WORK_AUDIO_PREF)||'null');if(v){workEnabled=v.enabled!==false;if(Number.isFinite(v.volume))workVolume=Math.max(0,Math.min(1,v.volume));workTarget=typeof v.target==='string'?v.target:null}}catch{}
}
function saveWorkPrefs(){try{localStorage.setItem(WORK_AUDIO_PREF,JSON.stringify({enabled:workEnabled,volume:workVolume,target:workTarget}))}catch{}}
function workDB(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('second-brain-synapse-local-audio',1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('tracks'))request.result.createObjectStore('tracks')};
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||Error('Stockage indisponible'));
 });
}
async function workDBRead(){
 const db=await workDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('tracks','readonly'),request=tx.objectStore('tracks').get('work');
  let result=null;request.onsuccess=()=>{result=request.result||null};tx.oncomplete=()=>{db.close();resolve(result)};
  tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('Lecture impossible'))};
 });
}
async function workDBWrite(record){
 const db=await workDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('tracks','readwrite'),store=tx.objectStore('tracks');
  if(record)store.put(record,'work');else store.delete('work');
  tx.oncomplete=()=>{db.close();resolve()};
  tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('Enregistrement impossible'))};
 });
}
function stopWorkAudio(){
 ++workPlayToken;workPending=false;workNeedsGesture=false;
 if(workPlayer){workPlayer.pause();try{workPlayer.currentTime=0}catch{}}
}
function setWorkTrack(record){
 stopWorkAudio();
 if(workPlayer){workPlayer.removeAttribute('src');workPlayer.load()}
 if(workURL){URL.revokeObjectURL(workURL);workURL=null}
 workRecord=record;workError='';
 if(!record)return;
 try{
  if(!workPlayer){
   workPlayer=document.createElement('audio');workPlayer.preload='metadata';workPlayer.loop=true;
   workPlayer.setAttribute('playsinline','');workPlayer.hidden=true;page.append(workPlayer);
   workPlayer.addEventListener('playing',()=>{if(!workAllowed()){stopWorkAudio();return}workNeedsGesture=false;syncWorkControls()});
   workPlayer.addEventListener('error',()=>{if(workRecord&&workPlayer.error){workError='Fichier illisible. Réimporte le MP3 original.';syncWorkControls()}});
  }
  workURL=URL.createObjectURL(record.blob);workPlayer.src=workURL;workPlayer.volume=workVolume;workPlayer.load();
 }catch{workError='Ce navigateur ne peut pas charger le fichier audio.'}
}
async function loadWorkTrack(){
 const scope=workAccount(),gen=++workGeneration;
 workScope=scope;workLoading=true;workLegacyAvailable=false;workNotice='';setWorkTrack(null);syncWorkControls();
 const current=()=>gen===workGeneration&&scope===workAccount();
 try{
  if(scope==='local'){
   const local=await workDBRead();if(current())setWorkTrack(local?.blob instanceof Blob?local:null);
  }else{
   const remote=await privateAudio('read');if(!current())return;
   setWorkTrack(remote);
   if(!remote){
    try{const legacy=await workDBRead();if(current()&&!window.SecondBrainCloudV52?.hasOtherAccountData())workLegacyAvailable=legacy?.blob instanceof Blob&&legacy.blob.size>0;}catch{}
   }
  }
 }catch{if(current())workNotice=scope==='local'?'Stockage local indisponible.':'Musique privée indisponible. Actualise pour réessayer.'}
 finally{if(current()){workLoading=false;syncWorkAudio()}}
}
function workAccountChanged(){
 if(workScope===workAccount())return;
 ++workGeneration;setWorkTrack(null);workLegacyAvailable=false;workLoading=true;syncWorkControls();
 setTimeout(()=>{if(workScope!==workAccount())loadWorkTrack()},0);
}
async function migrateWorkTrack(){
 if(workLoading||!workLegacyAvailable||workScope==='local'||workScope!==workAccount()||window.SecondBrainCloudV52?.hasOtherAccountData())return;
 if(!window.confirm('Sauvegarder le MP3 déjà importé dans ton compte privé ?'))return;
 const gen=++workGeneration,scope=workScope;workLoading=true;workNotice='';syncWorkControls();
 const current=()=>gen===workGeneration&&scope===workAccount();
 try{
  const legacy=await workDBRead();if(!current())return;
  if(!(legacy?.blob instanceof Blob)||!legacy.blob.size)throw Error('Fichier absent.');
  await privateAudio('write',legacy,false);if(!current())return;
  const remote=await privateAudio('read');if(!current())return;
  if(!remote)throw Error('Vérification impossible.');
  setWorkTrack(remote);workLegacyAvailable=false;workNotice='Musique synchronisée avec ton compte.';
 }catch{if(current())workNotice='Transfert non confirmé. Actualise ou réessaie.'}
 finally{if(current()){workLoading=false;syncWorkAudio()}}
}
function startWorkAudio(gesture=false){
 if(!workAllowed()||!workPlayer||!workRecord||workError)return;
 if(!workPlayer.paused||workPending||(!gesture&&workNeedsGesture))return;
 const player=workPlayer,token=++workPlayToken;
 workPending=true;workNeedsGesture=false;
 try{
  player.volume=workVolume;const result=player.play();
  Promise.resolve(result).then(()=>{if(token!==workPlayToken)return;workPending=false;if(!workAllowed())stopWorkAudio();syncWorkControls()}).catch(e=>{if(token!==workPlayToken)return;workPending=false;if(e?.name==='NotAllowedError'){workNeedsGesture=true}else if(e?.name!=='AbortError'){workNeedsGesture=true;workNotice='Lecture interrompue. Appuie sur Activer le son pour réessayer.'}syncWorkControls()});
 }catch{workPending=false;workNeedsGesture=true;syncWorkControls()}
}
function syncWorkTargets(){
 if(!page)return;
 const select=page.querySelector('[data-work-audio-target]');if(!select)return;
 const candidates=graph.nodes.filter(n=>!n.center);
 const signature=JSON.stringify([workTarget,candidates.map(n=>[String(n.sourceId??n.id),n.label])]);
 if(signature===workOptionsSignature)return;workOptionsSignature=signature;
 select.replaceChildren();const auto=document.createElement('option');auto.value='';auto.textContent='Automatique : Travail';select.append(auto);
 for(const n of candidates){const option=document.createElement('option');option.value=String(n.sourceId??n.id);option.textContent=n.label;select.append(option)}
 if(workTarget!==null&&!candidates.some(n=>String(n.sourceId??n.id)===workTarget)){const missing=document.createElement('option');missing.value=workTarget;missing.textContent='Bulle enregistrée introuvable';select.append(missing)}
 select.value=workTarget??'';
}
function syncWorkControls(){
 if(!page)return;syncWorkTargets();
 const label=page.querySelector('[data-work-audio-state]'),toggle=page.querySelector('[data-work-audio-toggle]'),play=page.querySelector('[data-work-audio-play]');
 const text=workEnabled?'Musique Travail : active':'Musique Travail : coupée';
 if(toggle&&toggle.textContent!==text){toggle.textContent=text;toggle.setAttribute('aria-pressed',String(workEnabled))}
 if(play)play.disabled=!workRecord||!workAtBubble()||!workEnabled||workVolume===0;
 const logged=workScope!==null&&workScope!=='local'&&workScope===workAccount();
 const upload=page.querySelector('[data-work-audio-file]'),migrate=page.querySelector('[data-work-audio-migrate]'),reload=page.querySelector('[data-work-audio-refresh]'),clear=page.querySelector('[data-work-audio-clear]');
 if(upload)upload.disabled=workLoading||workScope!==workAccount();
 if(migrate){migrate.hidden=!logged||!workLegacyAvailable;migrate.style.display=migrate.hidden?'none':'';migrate.disabled=workLoading}
 if(reload){reload.hidden=!logged;reload.style.display=reload.hidden?'none':'';reload.disabled=workLoading}
 if(clear){clear.disabled=workLoading||!workRecord;clear.textContent=logged?'Retirer partout':'Retirer'}
 const active=attentionNode(edges.get(xp.edge),xp.t,nodes),target=graph.nodes.find(n=>workNode(n));
 let stateText=workError||(workLoading?'Chargement du fichier…':!workRecord?(logged?(workLegacyAvailable?'Synchronise le MP3 déjà importé.':'Aucune musique sur ce compte. Importe-la une seule fois.'):'Connecte ton compte pour synchroniser, ou importe en local.'):!target?'2. Choisis la bulle à associer.':!workEnabled?'Musique désactivée':!workVolume?'Volume coupé':!workAtBubble()?'3. Déplace Moi dans '+target.label+' (actuelle : '+(active?.label||'En chemin')+').':musicOverride(active)?'Musique de la bulle prioritaire : '+musicDescription(active):musicLive?.kind==='work'&&musicLive.blocked?'Appuie sur Activer le son.':musicLive?.kind==='work'&&nativeMusic&&!nativeMusic.paused&&!musicLive.pending?'♫ Lecture en boucle : '+workRecord.name:'En attente de lecture…');
 if(workNotice)stateText+=' '+workNotice;
 if(label&&label.textContent!==stateText)label.textContent=stateText;
}
function syncWorkAudio(gesture=false){stopWorkAudio();syncBubbleMusic(gesture);syncWorkControls()}
async function importWorkTrack(file){
 if(!file||workLoading||workScope!==workAccount())return;
 if(file.size>30*1024*1024||file.size===0||(!file.type.startsWith('audio/')&&!/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name))){workNotice='Choisis un fichier audio de 30 Mo maximum.';syncWorkControls();return}
 const scope=workScope;
 const target=graph.nodes.find(n=>workNode(n)&&musicId(n)===musicId(musicActive()))||graph.nodes.find(n=>workNode(n));
 const syncAccount=scope!=='local'&&window.confirm('Remplacer aussi la musique Travail de ton compte sur tes autres appareils ? Annuler conserve le changement sur cet appareil uniquement.');
 if(target){
  const accepted=await importBubbleTrack(target,file,workVolume);
  if(!accepted||scope!==workAccount()||scope!==workScope)return;
  workNotice='Nouvelle musique de '+target.label+' active sur cet appareil.';syncWorkControls();
  if(scope!=='local'&&!syncAccount)return;
 }else if(scope!=='local'&&!syncAccount){workNotice='Choisis la bulle Travail avant de remplacer sa musique.';syncWorkControls();return}
 const gen=++workGeneration;workLoading=true;workNotice='';syncWorkControls();
 const current=()=>gen===workGeneration&&scope===workAccount();
 try{
  const record={blob:file,name:file.name};
  if(scope==='local'){
   setWorkTrack(record);syncWorkAudio(true);await workDBWrite(record);
   if(current())workNotice='Enregistrée localement. Connecte ton compte pour synchroniser.';
  }else{
   await privateAudio('write',record,true);if(!current())return;
   const remote=await privateAudio('read');if(!current())return;
   if(!remote)throw Error('Vérification impossible.');
   setWorkTrack(record);workLegacyAvailable=false;workNotice='Musique sauvegardée dans ton compte privé.';
  }
 }catch{if(current())workNotice=target?'Nouvelle piste choisie sur cet appareil ; synchronisation de la piste Travail non confirmée.':scope==='local'?'Sauvegarde locale impossible.':'Envoi non confirmé. Réessaie.'}
 finally{if(current()){workLoading=false;syncWorkAudio(true)}}
}
async function clearWorkTrack(){
 if(workLoading||!workRecord||workScope!==workAccount())return;
 const scope=workScope,gen=++workGeneration;workLoading=true;workNotice='';syncWorkControls();
 const current=()=>gen===workGeneration&&scope===workAccount();
 try{
  if(scope==='local')await workDBWrite(null);else{await privateAudio('delete');if(!current())return;if(await privateAudio('read'))throw Error('Suppression non confirmée.');}
  if(!current())return;
  setWorkTrack(null);workLegacyAvailable=false;workNotice=scope==='local'?'Musique retirée de cet appareil.':'Musique retirée du compte.';
 }catch{if(current())workNotice='Suppression non confirmée. Réessaie.'}
 finally{if(current()){workLoading=false;syncWorkAudio()}}
}

/* Music per bubble, preserving the existing private Work track and centre worship. */
const BUBBLE_MUSIC_PREFIX='synapse-music-v1:';
let musicScope=null,musicEpoch=0,musicLoading=false,musicBusy=false,musicMap=new Map(),musicLive=null,musicNotice='';
let pendingMusicUpload=null;
const BACKGROUND_AUDIO_PREF='second-brain-synapse-background-audio-v1';
let backgroundAudioEnabled=true;
function loadBackgroundAudio(){try{backgroundAudioEnabled=localStorage.getItem(BACKGROUND_AUDIO_PREF)!=='off'}catch{}}
function toggleBackgroundAudio(){backgroundAudioEnabled=!backgroundAudioEnabled;try{localStorage.setItem(BACKGROUND_AUDIO_PREF,backgroundAudioEnabled?'on':'off')}catch{}syncWorship();musicUI()}
function musicId(n){return n?.center?'centre':n?'node:'+String(n.sourceId??n.id):null}
function musicKey(scope,id){return BUBBLE_MUSIC_PREFIX+JSON.stringify([scope,id])}
function musicActive(){return page?.classList.contains('active')&&(!document.hidden||backgroundAudioEnabled)?attentionNode(edges.get(xp.edge),xp.t,nodes):null}
function musicProfile(n){return musicScope===workAccount()?musicMap.get(musicId(n))||null:null}
function musicKind(n,p=musicProfile(n),legacy=!!workRecord){
 if(!n||p?.mode==='off')return 'off';
 if(p?.mode==='file')return p.blob instanceof Blob&&p.blob.size?'file':'unavailable';
 if(n.center)return 'worship';if(workNode(n)&&legacy)return 'work';return 'original';
}
function musicOverride(n){return ['off','file'].includes(musicProfile(n)?.mode)}
function musicVolume(n,p=musicProfile(n),kind=musicKind(n,p)){return kind==='worship'?worshipVolume:kind==='work'?workVolume:Number.isFinite(p?.volume)?Math.max(0,Math.min(1,p.volume)):.25}
function musicStyle(id){let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);h>>>=0;return {shift:h%9-4,interval:5.8+((h>>>8)%6)*.46,offset:(h>>>16)%WORSHIP_CHORDS.length,pattern:(h>>>24)%3}}
async function musicRead(scope){
 const db=await workDB();return new Promise((resolve,reject)=>{
 const tx=db.transaction('tracks','readonly'),req=tx.objectStore('tracks').openCursor(),map=new Map();
 req.onsuccess=()=>{const c=req.result;if(!c)return;try{if(typeof c.key==='string'&&c.key.startsWith(BUBBLE_MUSIC_PREFIX)){const [owner,id]=JSON.parse(c.key.slice(BUBBLE_MUSIC_PREFIX.length));if(owner===scope&&typeof id==='string'&&['auto','file','off'].includes(c.value?.mode))map.set(id,c.value)}}catch{}c.continue()};
 tx.oncomplete=()=>{db.close();resolve(map)};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('Lecture impossible'))}})
}
async function musicWrite(scope,id,value){
 const db=await workDB();return new Promise((resolve,reject)=>{
 const tx=db.transaction('tracks','readwrite'),store=tx.objectStore('tracks'),key=musicKey(scope,id);
 const req=store.get(key);
 req.onsuccess=()=>{try{if(scope!==workAccount())throw Error('Compte changé');if(req.result)store.put(req.result,'synapse-sync-archive-v1:'+JSON.stringify([scope,id,crypto.randomUUID()]));store.put(value||{mode:'auto',volume:.25},key);store.put(crypto.randomUUID(),'synapse-sync-stamp-v1:'+JSON.stringify([scope,id]));}catch{tx.abort()}};
 req.onerror=()=>tx.abort();
 tx.oncomplete=()=>{db.close();resolve()};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('Sauvegarde impossible'))}})
}

async function loadBubbleMusic(){
 const scope=workAccount(),epoch=++musicEpoch;stopBubbleMusic();musicScope=scope;musicMap=new Map();musicLoading=true;musicBusy=false;musicNotice='';musicUI();
 try{const result=await musicRead(scope);if(epoch===musicEpoch&&scope===workAccount())musicMap=result}
 catch{if(epoch===musicEpoch)musicNotice='Bibliothèque locale indisponible.'}
 finally{if(epoch===musicEpoch&&scope===workAccount()){musicLoading=false;syncWorship();refreshMusicPanel()}}
}
function musicAccountChanged(){if(musicScope!==workAccount())loadBubbleMusic()}

// Synapse Cloud is opt-in per authenticated account and device.
// Keep original local audio intact; only use the separate versioned cloud namespace.
let synCloudRunning=false,synCloudTimer=null;
const synCloudConsent=scope=>'synapse-cloud-consent-v1:'+scope;
function synCloudEnabled(scope=workAccount()){try{return scope!=='local'&&localStorage.getItem(synCloudConsent(scope))==='yes'}catch{return false}}
function synCloudStatus(message){
 const scope=workAccount(),enabled=synCloudEnabled(scope),toggle=page?.querySelector('[data-synapse-cloud-toggle]'),label=page?.querySelector('[data-synapse-cloud-status]');
 if(toggle)toggle.textContent=enabled?'Suspendre Synapse Cloud':'Activer Synapse Cloud';
 if(label)label.textContent=message||(scope==='local'?'Connecte ton compte e-mail.':enabled?'Synchronisation automatique activée sur cet appareil.':'Audio local · activation Cloud facultative.');
}
function scheduleSynCloud(delay=1500){
 clearTimeout(synCloudTimer);
 if(synCloudEnabled()&&!document.hidden)synCloudTimer=setTimeout(()=>syncSynapseCloud(),delay);
}
async function syncSynapseCloud(forceReadOnly=false){
 const scope=workAccount(),epoch=musicEpoch;
 if(!synCloudEnabled(scope)||synCloudRunning||musicLoading||musicBusy||document.hidden||musicScope!==scope)return;
 const current=()=>scope===workAccount()&&epoch===musicEpoch&&synCloudEnabled(scope);
 synCloudRunning=true;synCloudStatus('Vérification de la bibliothèque privée…');
 try{
  const connection=await window.SecondBrainCloudV52.synapseAudioConnection(forceReadOnly===true);
  if(!current()||connection.accountId!==scope)throw Error('Compte changé.');
  const {syncLibrary}=await import('./synapse-cloud/browser.mjs?v=2');
  const guardSync=id=>{if(!current())throw Error('Synchronisation suspendue.');connection.guardSync(id)};
  const guard=async id=>{guardSync(id);await connection.guard(id);guardSync(id)};
  const ids=[...musicMap.keys()];
  const result=await syncLibrary({openDB:workDB,ids,accountId:scope,remote:connection.remote,guard,guardSync,restoreOnly:connection.readOnly,
   onProgress:(n,total)=>{if(current())synCloudStatus((connection.readOnly?'Récupération privée':'Synapse Cloud')+' : '+n+'/'+total+' profil(s) vérifié(s).')}});
  if(!current())return;
  // Refresh even if this pass made no new pulls: an earlier pass may have finished
  // while a user edit was busy.
  if(!musicBusy){const next=await musicRead(scope);if(current()&&!musicBusy){musicMap=next;syncWorship();refreshMusicPanel();musicUI()}}
  const prefix=connection.readOnly?'Récupération seule (carte inchangée)':'Cloud audio';
  synCloudStatus(prefix+' · '+result.total+' profil(s), '+result.push+' envoi(s), '+result.pull+' réception(s), '+result.same+' identique(s), '+result.conflict+' conflit(s), '+result.errors+' erreur(s), '+result['local-changed']+' modifié(s) pendant le transfert. Les versions sont conservées.');
 }catch{if(current())synCloudStatus('Récupération interrompue. Vérifie le compte e-mail, la connexion ou un éventuel conflit de compte. Les musiques locales restent disponibles.')}
 finally{synCloudRunning=false}
}
async function copyLegacySynapseCloud(){
 const scope=workAccount(),epoch=musicEpoch;
 if(!synCloudEnabled(scope)||synCloudRunning||musicLoading||musicBusy||musicScope!==scope)return;
 if(!window.confirm('Copier les musiques locales vers le compte connecté ? Les copies originales restent sur cet appareil. Vérifie ton compte e-mail.'))return;
 synCloudRunning=true;
 const current=()=>scope===workAccount()&&epoch===musicEpoch&&synCloudEnabled(scope);
 try{
  const c=await window.SecondBrainCloudV52.synapseAudioConnection();
  if(c.readOnly)throw Error('Termine la synchronisation générale avant de copier les musiques locales vers le compte.');
  const {copyLocal}=await import('./synapse-cloud/browser.mjs?v=2');
  const guardSync=id=>{if(!current()||c.accountId!==scope)throw Error('Compte changé.');c.guardSync(id)};
  const legacy=await musicRead('local');let copied=0;
  for(const id of legacy.keys()){guardSync(scope);if(await copyLocal({openDB:workDB,scope,id,guardSync}))copied++}
  if(current()&&!musicBusy){const next=await musicRead(scope);if(current()&&!musicBusy){musicMap=next;syncWorship();refreshMusicPanel();musicUI()}}
  if(current())synCloudStatus(copied+' profil(s) local(aux) copié(s) sans écrasement.');
 }catch{if(current())synCloudStatus('Copie arrêtée. Les originaux restent disponibles.')}
 finally{synCloudRunning=false;if(current())scheduleSynCloud()}
}
function installSynapseCloud(){
 const toggle=page.querySelector('[data-synapse-cloud-toggle]');
 toggle.addEventListener('click',()=>{
  const scope=workAccount();if(scope==='local'){synCloudStatus('Connecte d’abord ton compte e-mail.');return}
  if(synCloudEnabled(scope)){localStorage.removeItem(synCloudConsent(scope));clearTimeout(synCloudTimer);synCloudStatus();return}
  if(!window.confirm('Activer la sauvegarde privée des musiques de tes bulles pour ce compte ? Les versions précédentes sont conservées.'))return;
  localStorage.setItem(synCloudConsent(scope),'yes');scheduleSynCloud(0);synCloudStatus();
 });
 page.querySelector('[data-synapse-cloud-now]').addEventListener('click',()=>syncSynapseCloud());
 page.querySelector('[data-synapse-cloud-recover]').addEventListener('click',()=>{if(!synCloudEnabled()){synCloudStatus('Active d’abord Synapse Cloud.');return}if(synCloudRunning){synCloudStatus('Une synchronisation est déjà en cours.');return}syncSynapseCloud(true)});
 page.querySelector('[data-synapse-cloud-copy-local]').addEventListener('click',copyLegacySynapseCloud);
 window.addEventListener('secondbrain:auth-change',()=>{synCloudStatus();scheduleSynCloud(3000)});
 window.addEventListener('online',()=>scheduleSynCloud());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleSynCloud()});
 setInterval(()=>{if(page?.classList.contains('active'))syncSynapseCloud()},60000);
 synCloudStatus();scheduleSynCloud();
}

/* One persistent native audio element for all soundtracks. Original ambient WAVs
 * are rendered locally, so no Web Audio context is required for music playback. */
let nativeMusic=null,nativeURL=null,nativeToken=0,nativeTesting=false,nativeTestTimeout=null,nativeTestResult='',nativeMuted=false,nativePaused=false;
let mediaSessionKey='',mediaSessionState='';
const originalCache=new Map();
function originalWav(id,test=false){
 const style=musicStyle(id),rate=16000,seconds=test?2:16,count=rate*seconds,bytes=new ArrayBuffer(44+count*2),view=new DataView(bytes);
 const tag=(i,t)=>{for(let j=0;j<t.length;j++)view.setUint8(i+j,t.charCodeAt(j))};
 tag(0,'RIFF');view.setUint32(4,36+count*2,true);tag(8,'WAVE');tag(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,count*2,true);
 const center=id==='centre',shift=center?0:style.shift,base=center?0:style.offset,patterns=[[1,3,4,2],[3,2,4,1],[2,4,3,1]],seq=patterns[center?0:style.pattern];
 const freq=n=>440*Math.pow(2,(n-69)/12),chords=Array.from({length:4},(_,i)=>WORSHIP_CHORDS[(base+i)%WORSHIP_CHORDS.length].map(n=>freq(n+shift))),twopi=2*Math.PI;
 for(let i=0;i<count;i++){
  const t=i/rate;let sample;
  if(test){const e=Math.min(1,t/.12,(seconds-t)/.18);sample=e*(.23*Math.sin(twopi*440*t)+.10*Math.sin(twopi*660*t))}
  else {const bar=Math.min(3,Math.floor(t/4)),u=t-bar*4,f=chords[bar],env=Math.min(1,u/.5,(4-u)/.55);let pad=0;for(let j=0;j<4;j++)pad+=Math.sin(twopi*f[j]*u)*(j===0?.065:.036);
   const step=Math.min(3,Math.floor(u)),v=u-step,h=f[seq[step]]*2,pluck=Math.min(1,v/.035)*Math.exp(-v*3.4);
   sample=env*pad+pluck*(.14*Math.sin(twopi*h*v)+.025*Math.sin(twopi*h*2*v))}
  const fade=test?1:Math.min(1,t/.08,(seconds-t)/.12);
  view.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,sample*fade))*32767),true)
 }
 return new Blob([bytes],{type:'audio/wav'});
}
function cachedOriginal(id){
 if(!originalCache.has(id)){if(originalCache.size>=8)originalCache.delete(originalCache.keys().next().value);originalCache.set(id,originalWav(id))}
 return originalCache.get(id)
}
function pauseNativeFromSystem(){
 if(nativeTesting){nativeTestResult='Test arrêté.';nativePaused=true;finishNativeTest();return}
 nativePaused=true;if(nativeMusic)nativeMusic.pause();musicUI()
}
function installMediaControls(){
 const session=navigator.mediaSession;if(!session)return;
 for(const [name,handler] of [['play',activateNativeMusic],['pause',pauseNativeFromSystem],['stop',()=>{nativeMuted=true;nativePaused=false;syncBubbleMusic()}]]){try{session.setActionHandler(name,handler)}catch{}}
}
function syncMediaSession(n){
 try{
  const session=navigator.mediaSession;if(!session)return;
  const current=!!musicLive&&!!nativeMusic&&!nativeTesting;
  const title=current?musicDescription(n):'',key=current?musicLive.id+'|'+title:'';
  if(mediaSessionKey!==key){mediaSessionKey=key;if(typeof MediaMetadata!=='undefined')session.metadata=current?new MediaMetadata({title,artist:'Second Cerveau',album:'Synapse'}):null}
  const next=current?(nativeMusic.paused?'paused':'playing'):'none';
  if(mediaSessionState!==next){mediaSessionState=next;session.playbackState=next}
 }catch{}
}
function getNativeMusic(){
 if(nativeMusic)return nativeMusic;
 const a=document.createElement('audio');a.preload='auto';a.setAttribute('playsinline','');a.hidden=true;a.loop=true;page.append(a);nativeMusic=a;installMediaControls();
 for(const name of ['playing','pause','timeupdate','loadedmetadata','waiting','volumechange'])a.addEventListener(name,()=>{if(name==='playing'&&musicLive){musicLive.blocked=false;musicLive.error=''}musicUI()});
 a.addEventListener('error',()=>{if(!a.error)return;if(musicLive)musicLive.error='Format audio illisible ou non pris en charge (code '+a.error.code+').';if(nativeTesting){nativeTestResult='Échec du test audio.';finishNativeTest()}musicUI()});
 a.addEventListener('ended',()=>{if(nativeTesting){nativeTestResult='Test terminé : le lecteur a lu le son.';finishNativeTest()}});
 return a
}
function releaseNativeMusic(){
 ++nativeToken;
 if(nativeMusic){nativeMusic.pause();nativeMusic.removeAttribute('src');nativeMusic.load()}
 if(nativeURL){URL.revokeObjectURL(nativeURL);nativeURL=null}
 syncMediaSession(null);
}
function stopBubbleMusic(){
 if(nativeTesting)return;
 musicLive=null;releaseNativeMusic()
}
function finishNativeTest(){
 if(!nativeTesting)return;nativeTesting=false;if(nativeTestTimeout!=null){clearTimeout(nativeTestTimeout);nativeTestTimeout=null}
 releaseNativeMusic();musicLive=null;musicUI();syncBubbleMusic(false)
}
function playNative(gesture=false){
 const m=musicLive,a=nativeMusic;if(!m||!a||nativePaused||m.pending||(!a.paused&&!a.ended)||m.error||(!gesture&&m.blocked))return;
 const token=nativeToken;m.pending=true;m.blocked=false;
 try{Promise.resolve(a.play()).then(()=>{if(token!==nativeToken||musicLive!==m)return;m.pending=false;m.blocked=false;musicUI()}).catch(e=>{if(token!==nativeToken||musicLive!==m)return;m.pending=false;m.blocked=true;if(e?.name==='NotSupportedError')m.error='Format audio non pris en charge.';musicUI()})}
 catch{m.pending=false;m.blocked=true;musicUI()}
}
function nativeChoice(n){
 const p=musicProfile(n);let kind=musicKind(n,p,!!workRecord&&workScope===workAccount()),v=musicVolume(n,p,kind);
 if(n?.center&&!worshipEnabled)kind='off';
 if(kind==='work'&&!workEnabled)kind='off';
 if(nativeMuted)kind='off';
 return {n,p,kind,id:musicId(n),v,blob:kind==='file'?p.blob:kind==='work'?workRecord?.blob:null}
}
function syncBubbleMusic(gesture=false){
 if(!page||nativeTesting)return;
 const c=nativeChoice(musicActive());
 if(!c.id||c.kind==='off'||c.kind==='unavailable'||!c.v){if(musicLive)stopBubbleMusic();musicUI();return}
 const old=musicLive,identity=c.kind==='work'||c.kind==='file'?c.blob:c.p;
 if(old&&(old.id!==c.id||old.kind!==c.kind||old.identity!==identity))stopBubbleMusic();
 if(!musicLive){
  try{const a=getNativeMusic();const blob=c.kind==='file'||c.kind==='work'?c.blob:cachedOriginal(c.id);if(!blob?.size)throw Error('Piste absente');
   nativeURL=URL.createObjectURL(blob);musicLive={id:c.id,kind:c.kind,identity,pending:false,blocked:false,error:''};a.loop=true;a.volume=c.v;a.src=nativeURL;a.load()
  }catch{musicNotice='Impossible de préparer cette piste.';musicUI();return}
 }
 nativeMusic.volume=c.v;playNative(gesture);musicUI()
}
function testNativeSound(target){
 if(nativeTesting){nativeTestResult='Test arrêté.';finishNativeTest();return}
 const n=target?.center||target?.id?target:musicActive(),p=musicProfile(n),kind=musicKind(n,p),personal=kind==='file'||kind==='work',track=kind==='file'?p:kind==='work'?workRecord:null;
 if(target?.center&&!personal){nativeTestResult='Aucun MP3 personnel pour Jéhovah. Choisis un fichier.';musicUI();return}
 stopBubbleMusic();stopWorship();stopWorkAudio();nativeTesting=true;nativeTestResult=personal?'Test du fichier : '+track.name:'Test du lecteur : bip';
 try{
  const a=getNativeMusic(),blob=personal?track.blob:originalWav('test',true);
  nativeURL=URL.createObjectURL(blob);a.src=nativeURL;a.loop=false;a.volume=personal?Math.max(.15,musicVolume(n,p)):.55;a.load();const token=nativeToken;
  Promise.resolve(a.play()).then(()=>{if(nativeTesting&&token===nativeToken){nativeTestResult=personal?'Lecture du MP3 : '+track.name:'Test : lecture autorisée.';musicUI()}}).catch(e=>{if(nativeTesting&&token===nativeToken){nativeTestResult='Test bloqué : '+(e?.name||'lecture refusée');finishNativeTest()}});
  nativeTestTimeout=setTimeout(()=>{if(nativeTesting){nativeTestResult=a.currentTime>.1?(personal?'MP3 testé : '+track.name:'Test : lecture détectée.'):'Test : aucun son lu.';finishNativeTest()}},personal?12000:6000)
 }catch{nativeTestResult='Impossible de lancer le test audio.';finishNativeTest()}
 musicUI()
}
function activateNativeMusic(){if(nativeTesting)finishNativeTest();nativeMuted=false;nativePaused=false;nativeTestResult='';syncBubbleMusic(true)}
function playCentreMusic(){
 const centre=graph.nodes.find(n=>n.center);
 if(!centre||musicId(musicActive())!==musicId(centre)){
  musicNotice='Ramène la bille Moi dans Jéhovah pour écouter sa musique en continu.';musicUI();return;
 }
 worshipEnabled=true;saveWorship();
 musicNotice='Lecture continue de la musique de Jéhovah. '+(backgroundAudioEnabled?'Arrière-plan activé.':'Arrière-plan désactivé.');
 activateNativeMusic();syncWorshipControls()
}
function muteNativeMusic(){nativeMuted=!nativeMuted;nativePaused=false;if(nativeTesting){nativeTestResult='Test arrêté.';finishNativeTest()}syncBubbleMusic(!nativeMuted)}
function musicDescription(n){if(!n)return 'En chemin · silence';const p=musicProfile(n),kind=musicKind(n,p);return n.label+' · '+(kind==='file'?String(p.name||'MP3 personnel'):kind==='unavailable'?'MP3 indisponible — réimporte le fichier':kind==='off'?'Silence':kind==='worship'?'Worship calme':kind==='work'?String(workRecord?.name||'Musique Travail'):'Ambiance instrumentale originale')}
function syncQuickMusicPicker(){
 if(!page)return;
 const select=page.querySelector('[data-quick-music-target]'),button=page.querySelector('[data-quick-music-change]');if(!select||!button)return;
 const key=JSON.stringify(graph.nodes.map(n=>[musicId(n),n.label]));
 if(select.dataset.optionsKey!==key){
  const previous=select.value;select.replaceChildren();
  for(const n of graph.nodes){const o=document.createElement('option');o.value=musicId(n);o.textContent=n.label;select.append(o)}
  select.dataset.optionsKey=key;
  const fallback=musicId(musicActive()||nodes.get(chosen)||graph.nodes[0]);
  select.value=graph.nodes.some(n=>musicId(n)===previous)?previous:fallback||'';
 }
 select.disabled=!graph.nodes.length;
 button.disabled=!select.value||musicLoading||musicBusy||musicScope!==workAccount();
 const selected=graph.nodes.find(n=>musicId(n)===select.value),info=page.querySelector('[data-quick-music-current]'),notice=page.querySelector('[data-quick-music-notice]');
 const description=selected?musicDescription(selected):'Choisis une bulle';if(info&&info.textContent!==description)info.textContent=description;
 const message=musicLoading?'Chargement des musiques…':musicNotice;if(notice&&notice.textContent!==message)notice.textContent=message;
}
function musicUI(){
 if(!page)return;
 syncQuickMusicPicker();
 const a=page.querySelector('[data-bubble-music-now]'),b=panel?.querySelector('[data-bubble-music-status]'),diagnosis=page.querySelector('[data-native-audio-diagnosis]'),mute=page.querySelector('[data-native-audio-mute]'),test=page.querySelector('[data-native-audio-test]');
 const n=musicActive(),text=musicDescription(n),status=nativeTesting?'Test en cours':nativeMuted?'Son coupé':nativePaused?'En pause : appuie sur Activer le son.':!n?'Moi est entre les bulles : silence':musicLive?.error|| (musicLive?.blocked?'Lecture bloquée : appuie sur Activer le son.':musicLive?.pending?'Ouverture du lecteur…':musicLive&&nativeMusic&&!nativeMusic.paused?'♫ Lecture · '+Math.floor(nativeMusic.currentTime||0)+' / '+(Number.isFinite(nativeMusic.duration)?Math.round(nativeMusic.duration):'…')+' s':nativeChoice(n).kind==='unavailable'?'MP3 indisponible : sélectionne de nouveau ton fichier.':nativeChoice(n).kind==='off'||!nativeChoice(n).v?'Musique désactivée / volume nul':'Appuie sur Activer le son.');
 syncMediaSession(n);
 const bg=page.querySelector('[data-background-audio]');if(bg){const label=backgroundAudioEnabled?'♫ Arrière-plan : actif':'♫ Arrière-plan : coupé';if(bg.textContent!==label)bg.textContent=label;bg.setAttribute('aria-pressed',String(backgroundAudioEnabled))}
 if(a&&a.textContent!==text)a.textContent=text;
 if(diagnosis){const d=status+(nativeTestResult?' · '+nativeTestResult:'');if(diagnosis.textContent!==d)diagnosis.textContent=d}
 if(b){const d=musicNotice?musicNotice+' · '+status:status;if(b.textContent!==d)b.textContent=d}
 if(mute){const v=nativeMuted?'Réactiver':'Couper le son';if(mute.textContent!==v)mute.textContent=v;mute.setAttribute('aria-pressed',String(nativeMuted))}
 if(test){const v=nativeTesting?'Arrêter le test':['file','work'].includes(musicKind(n))?'Tester le MP3 actif':'Tester le lecteur (bip)';if(test.textContent!==v)test.textContent=v}
 const ready=!musicLoading&&!musicBusy&&musicScope===workAccount();
 const change=page.querySelector('[data-change-active-music]'),centre=page.querySelector('[data-change-centre-music]'),notice=page.querySelector('[data-direct-music-notice]');
 if(change){change.disabled=!ready||!n;const label=n?'♫ Changer la musique : '+n.label:'♫ Changer la musique (choisis une bulle)';if(change.textContent!==label)change.textContent=label}
 const cn=graph.nodes.find(x=>x.center),centreFile=page.querySelector('[data-centre-bubble-file]'),centreName=page.querySelector('[data-centre-bubble-name]');
 if(centre)centre.disabled=!ready||!cn;
 if(centreFile)centreFile.disabled=!ready||!cn;
 if(centreName){const name=cn?musicDescription(cn):'Jéhovah · chargement';if(centreName.textContent!==name)centreName.textContent=name;}
 if(notice){const message=musicLoading?'Chargement des musiques…':musicBusy?(musicNotice||'Enregistrement de la musique…'):musicNotice;if(notice.textContent!==message)notice.textContent=message;}
}
function refreshMusicPanel(){const sec=panel&&!panel.hidden?panel.querySelector('[data-bubble-music-settings]'):null;if(sec){const n=graph.nodes.find(x=>musicId(x)===sec.dataset.bubbleMusicSettings);if(n)openBubbleMusic(n)}}
async function changeMusicProfile(n,record){
 record=record||{mode:'auto',volume:.25};
 if(!n||musicLoading||musicBusy||musicScope!==workAccount()){musicNotice='Compte ou bibliothèque en cours de chargement. Réessaie après le chargement.';musicUI();return}
 const scope=musicScope,epoch=musicEpoch,id=musicId(n),current=()=>epoch===musicEpoch&&scope===workAccount();
 const isFile=record?.mode==='file';
 musicBusy=true;musicNotice='';
 if(isFile){
  musicMap.set(id,record);nativeMuted=false;nativePaused=false;
  if(n.center){worshipEnabled=true;saveWorship()}
  if(nativeTesting){nativeTesting=false;clearTimeout(nativeTestTimeout);nativeTestTimeout=null;musicLive=null;releaseNativeMusic()}
  if(musicActive()&&musicId(musicActive())===id){stopWorship();stopWorkAudio();stopBubbleMusic();syncBubbleMusic(true)}
  musicNotice='MP3 sélectionné : '+n.label+' · '+record.name;
 }
 musicUI();
 try{
  await musicWrite(scope,id,record);if(!current())return;scheduleSynCloud();
  if(!isFile){if(record)musicMap.set(id,record);else musicMap.delete(id)}
  musicNotice=isFile?'Musique enregistrée : '+n.label+' · '+record.name+'.':'Réglage sauvegardé sur cet appareil.';
 }catch{
  if(current())musicNotice=isFile?'MP3 actif pour cette session. Sauvegarde locale impossible : réimporte après actualisation.':'Sauvegarde impossible ; anciens réglages conservés.';
 }finally{if(current()){musicBusy=false;syncWorship();refreshMusicPanel();musicUI()}}
 return current()&&isFile&&musicMap.get(id)===record;
}
async function importBubbleTrack(n,file,volume){
 if(!n||!file)return;
 if(!file.size||file.size>30*1024*1024||(!String(file.type||'').startsWith('audio/')&&!/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name))){musicNotice='Fichier audio invalide ou trop volumineux (30 Mo maximum).';musicUI();return}
 const scope=workAccount(),epoch=musicEpoch;
 if(musicBusy||musicLoading||musicScope!==scope){musicNotice='Bibliothèque occupée, sélectionne à nouveau le fichier.';musicUI();return}
 musicBusy=true;musicNotice='Lecture du fichier '+file.name+'…';musicUI();
 let blob;
 try{
  const type=file.type&&file.type.startsWith('audio/')?file.type:/\.mp3$/i.test(file.name)?'audio/mpeg':'application/octet-stream';
  const bytes=await file.arrayBuffer();if(bytes.byteLength!==file.size||!bytes.byteLength)throw Error('Fichier incomplet');
  blob=new Blob([bytes],{type});
 }catch{if(epoch===musicEpoch&&scope===workAccount()){musicBusy=false;musicNotice='Lecture du MP3 impossible. Choisis un fichier téléchargé sur ton appareil.';musicUI()}return}
 if(epoch!==musicEpoch||scope!==workAccount()){musicNotice='Compte modifié pendant la lecture. Choisis à nouveau le MP3.';musicUI();return}
 musicBusy=false;
 return changeMusicProfile(n,{mode:'file',blob,name:file.name,volume:Number.isFinite(volume)&&volume>0?volume:.35});
}
function chooseBubbleTrack(n){
 if(!n||musicLoading||musicBusy||musicScope!==workAccount())return;
 const input=page.querySelector('[data-direct-bubble-file]');if(!input)return;
 pendingMusicUpload={id:musicId(n),scope:musicScope,epoch:musicEpoch};
 input.value='';input.click();
}
function openBubbleMusic(n){
 n=n||musicActive()||nodes.get(chosen)||graph.nodes[0];panel.replaceChildren();panel.hidden=false;panel.scrollTop=0;
 missionElement('h3','♫ Changer la musique des bulles',panel);skillButton(panel,'Fermer',()=>{panel.hidden=true;draw()});if(!n){missionElement('p','Charge ou crée une bulle.',panel);return}
 const section=missionElement('section',null,panel);section.className='syn-missions syn-bubble-music';section.dataset.bubbleMusicSettings=musicId(n);
 const select=missionElement('select',null,missionElement('label','Bulle',section));for(const x of graph.nodes){const o=missionElement('option',x.label,select);o.value=musicId(x)}select.value=musicId(n);select.onchange=()=>openBubbleMusic(graph.nodes.find(x=>musicId(x)===select.value));
 const p=musicProfile(n),kind=musicKind(n,p),volume=musicVolume(n,p,kind);missionElement('p',musicDescription(n),section);
 const form=missionElement('div',null,section);form.className='syn-bubble-form';
 const mode=missionField(form,'Ambiance','select');missionSelect(mode,[['auto','Par défaut — instrumentale / piste existante'],['file','Mon fichier audio'],['off','Silence']]);mode.value=p?.mode||'auto';
 const file=missionElement('input',null,missionElement('label','Importer un MP3 (30 Mo max.)',form));file.type='file';file.accept='audio/*,.mp3';
 const v=missionElement('input',null,missionElement('label','Volume de cette bulle',form));v.type='range';v.min='0';v.max='100';v.value=String(Math.round(volume*100));const val=missionElement('span',v.value+' %',form);v.oninput=()=>{val.textContent=v.value+' %'};
 file.onchange=()=>importBubbleTrack(n,file.files?.[0],Number(v.value)/100);
 const pick=skillButton(form,p?.blob?'♫ Remplacer mon fichier audio':'♫ Choisir mon fichier audio',()=>file.click());
 const apply=skillButton(form,'Enregistrer ambiance et volume',()=>{if(mode.value==='file'&&!p?.blob){file.click();return}const vol=Number(v.value)/100;
 if(mode.value==='auto'&&kind==='worship'){worshipVolume=vol;saveWorship();const i=page.querySelector('[data-worship-volume]');if(i)i.value=v.value;if(worshipBus)worshipGain(vol*.55)}
 if(mode.value==='auto'&&kind==='work'){workVolume=vol;saveWorkPrefs();if(workPlayer)workPlayer.volume=vol;const i=page.querySelector('[data-work-audio-volume]');if(i)i.value=v.value}
 changeMusicProfile(n,{...(p||{}),mode:mode.value,volume:vol})});
 skillButton(section,'▶ Activer le son',activateNativeMusic);
 skillButton(section,'Tester la piste de cette bulle',()=>testNativeSound(n));
 const reset=skillButton(section,'Rétablir la musique par défaut',()=>{if(window.confirm('Rétablir la musique par défaut de cette bulle ?'))changeMusicProfile(n,null)});
 [mode,file,v,apply,reset,pick].forEach(el=>el.disabled=musicLoading||musicBusy||musicScope!==workAccount());
 missionElement('p','La musique suit Moi. Les fichiers restent locaux par défaut ; Synapse Cloud permet une copie privée versionnée après activation. La musique Travail privée existante est conservée.',section);missionElement('p','',section).dataset.bubbleMusicStatus='1';musicUI()
}

function syncWorship(){stopWorship();syncWorkAudio();syncWorshipControls()}

function prepareCenterAudio(){
 if(!centerSoundEnabled&&!worshipEnabled&&musicKind(musicActive())!=='original')return;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  if(!centerAudio||centerAudio.state==='closed'){
   centerAudio=new Audio();centerAudio.addEventListener('statechange',syncWorship);
  }
  const ready=()=>{flushCenterClick();syncWorship()};
  if(centerAudio.state!=='running')centerAudio.resume().then(ready).catch(syncWorshipControls);
  else ready();
 }catch{}
}
function updateCenterSound(d){
 if(d>=46){centerInside=false;centerClickPending=false}
 else if(d<=41&&!centerInside){
  centerInside=true;
  if(centerSoundEnabled){centerClickPending=true;flushCenterClick()}
 }
}
function score(){
 const e=edges.get(xp.edge);if(!e)return;const p=pos(e,xp.t),d=Math.hypot(p.x,p.y);
 updateCenterSound(d);
 xp.furthest=Math.max(xp.furthest||0,d);
 if(d>125){xp.away=true;xp.atCenter=false}
 if(d<42&&!xp.atCenter){
  if(xp.away&&xp.furthest>125){xp.returns+=1;msg('Retour à Jéhovah par Jésus-Christ. Prends le temps de choisir ta prochaine intention.')}
  xp.away=false;xp.atCenter=true;xp.furthest=0;
 }
}
function move(p){
 const e=edges.get(xp.edge);if(!e)return;
 const direct=nearest(e,p.x,p.y);
 let best={e,t:direct.t,d:direct.d};
 if(xp.t<.14||xp.t>.86){
  const node=xp.t<.14?e.a:e.b;
  graph.edges.filter(x=>x.a===node||x.b===node).forEach(x=>{
   const c=nearest(x,p.x,p.y);
   if(c.d<best.d*.8 || (x!==e&&c.d<380&&direct.d>740))best={e:x,t:c.t,d:c.d};
  });
 }
 xp.edge=best.e.id;xp.t=best.t<.04?0:best.t>.96?1:best.t;
 score();save();draw();
}
const SYNAPSE_MEANING="Cette carte représente mon cheminement dans la vie.\n\nJe ne veux pas faire de l’argent, des biens matériels, du statut social, de la reconnaissance des hommes ou de mes ambitions personnelles le centre de mon existence.\n\nJe souhaite placer toute ma confiance en Jéhovah à travers Jésus-Christ.\n\nMes études, mon travail, mes projets et mes compétences sont des moyens, et non la finalité de mon existence.\n\nJéhovah n’est pas seulement celui vers qui je reviens : il est aussi celui pour qui j’agis. Lorsque je me consacre à mes études, à mon travail, à mes projets, au développement de mes compétences ou au soin de ma personne, je souhaite le faire pour lui, à travers Jésus-Christ.\n\nColossiens 3:23 — Traduction du monde nouveau\n« Tout ce que vous faites, travaillez-y de toute votre âme, comme pour Jéhovah et non pour les hommes. »\n\nUne seule action à la fois. Plusieurs intentions possibles. Une seule finalité : Jéhovah.\n\nChaque bulle représente une intention temporaire : ce vers quoi je veux diriger mon attention et mon énergie. Je choisis de me consacrer à une seule chose à la fois. Mon attention change de direction, mais Jéhovah reste le centre permanent de mon existence. Quand je termine une activité, je peux revenir vers lui avant de me consacrer à la suivante.\n\nPeu importe où la bille « Moi » se déplace, je veux toujours revenir vers Jéhovah, ma source de paix et de direction.\n\nÉsaïe 26:3.";
function showMeaning(){
 chosen=null;panel.replaceChildren();
 const title=document.createElement('h3');title.textContent='Sens de la carte Synapse';panel.append(title);
 const note=document.createElement('p');note.textContent=SYNAPSE_MEANING;panel.append(note);
 const close=document.createElement('button');close.type='button';close.textContent='Fermer';close.onclick=()=>{panel.hidden=true;$('[data-do="meaning"]',page)?.focus()};panel.append(close);
 panel.hidden=false;close.focus();
}
function editBubble(n,creating=false){
 const parent=n||nodes.get('centre');
 if(!creating&&(!n||n.center||n.sourceId==null))return;
 chosen=parent?.id||null;panel.replaceChildren();
 const heading=document.createElement('h3');heading.textContent=creating?'Créer une bulle':'Modifier la bulle';panel.append(heading);
 const info=document.createElement('p');info.textContent=creating?'Connexion à : '+(parent?.label||'Jéhovah'):'Modifie ton intention temporaire.';panel.append(info);
 const form=document.createElement('form');form.className='syn-bubble-form';
 const titleLabel=document.createElement('label');titleLabel.textContent='Sujet';
 const title=document.createElement('input');title.type='text';title.required=true;title.placeholder='Ex. Études';title.value=creating?'':n.label;titleLabel.append(title);
 const bodyLabel=document.createElement('label');bodyLabel.textContent='Description';
 const body=document.createElement('textarea');body.rows=5;body.placeholder='Que veux-tu accomplir et pourquoi ?';body.value=creating?'':n.body;bodyLabel.append(body);
 const error=document.createElement('p');error.setAttribute('role','alert');
 const submit=document.createElement('button');submit.type='submit';submit.textContent='Enregistrer';
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Annuler';cancel.onclick=()=>parent?inspect(parent):panel.hidden=true;
 form.append(titleLabel,bodyLabel,error,submit,cancel);panel.append(form);panel.hidden=false;
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(typeof editSynapseBubble!=='function'){error.textContent='Éditeur indisponible. Recharge la page.';return}
  if(creating&&parent&&!parent.center&&parent.sourceId==null){error.textContent='La bulle parente est introuvable.';return}
  const result=editSynapseBubble({mode:creating?'create':'edit',id:n?.sourceId,parentId:parent?.center||!parent?null:parent.sourceId,title:title.value,body:body.value});
  if(!result.ok){error.textContent=result.error;return}
  refresh();
  const updated=graph.nodes.find(x=>x.sourceId===result.id);
  if(updated){camera.x=w()/2-updated.x*camera.z;camera.y=h()/2-updated.y*camera.z;inspect(updated)}
  else{panel.hidden=true;draw()}
  msg('Bulle enregistrée dans le Second Cerveau.');
 });
 title.focus();
}
function inspect(n,showMissions=false){
 if(!n)return;
 chosen=n.id;panel.replaceChildren();
 const topClose=missionElement('button','✕ Fermer',panel);topClose.type='button';topClose.className='syn-panel-close';topClose.onclick=()=>{panel.hidden=true;chosen=null;draw()};
 const title=document.createElement('h3');title.textContent=n.label;panel.append(title);
 const note=document.createElement('p');note.textContent=n.body||'Aucune note associée.';panel.append(note);
 skillButton(panel,'♫ Musique de cette bulle',()=>openBubbleMusic(n));
 if(n.link){try{const url=new URL(n.link);if(['http:','https:'].includes(url.protocol)){const a=document.createElement('a');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Ouvrir le lien associé';panel.append(a)}}catch{}}
 if(n.center){const bible=document.createElement('button');bible.type='button';bible.dataset.do='bible-canvas';panel.append(bible)}
 if(!n.center&&n.sourceId!=null){const edit=document.createElement('button');edit.type='button';edit.textContent='Modifier le sujet / description';edit.onclick=()=>editBubble(n);panel.append(edit)}
 if(!n.center){
  const switcher=missionElement('div',null,panel);switcher.className='syn-skill-tabs';
  skillButton(switcher,'🎯 Missions',()=>inspect(n,true));
  skillButton(switcher,'✦ Compétences',()=>inspect(n,'skills'));
  if(showMissions==='skills')renderSkills(n);else renderMissions(n);
 }
 const add=document.createElement('button');add.type='button';add.textContent=n.center?'+ Ajouter une bulle':'+ Ajouter une sous-bulle';add.onclick=()=>editBubble(n,true);panel.append(add);
 const close=document.createElement('button');close.type='button';close.textContent='Fermer';close.onclick=()=>{panel.hidden=true;chosen=null;draw()};panel.append(close);
 panel.hidden=false;draw();panel.scrollTop=0;
 if(showMissions){const section=panel.querySelector(showMissions==='skills'?'[data-skills]':'[data-missions]');if(section){panel.scrollTop=Math.max(0,section.offsetTop-panel.offsetTop-8)}}
}
function exportXp(){
 const b=new Blob([JSON.stringify({version:3,type:'synapse-progression',progress:xp,missions:missionData,skills:skillData,missionXP:missionPoints(),exportedAt:new Date().toISOString()},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download='synapse-progression.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function fullscreenActive(){
 return pseudoFullscreen||document.fullscreenElement===page;
}
function updateFullscreenButton(){
 if(!page)return;
 const button=$('[data-do="fullscreen"]',page);
 if(!button)return;
 const active=fullscreenActive();
 const wasActive=page.classList.contains('syn-full-active');
 page.classList.toggle('syn-full-active',active);
 if(!active){
   page.classList.remove('syn-full-settings-open');
   const settings=$('[data-do="fullscreen-settings"]',page);
   if(settings)settings.setAttribute('aria-expanded','false');
 }
 if(active&&!wasActive)requestAnimationFrame(()=>{if(fullscreenActive()){adjustStage();fit();$('[data-do="fullscreen-exit"]',page)?.focus({preventScroll:true})}});
 if(!active&&wasActive)button.focus({preventScroll:true});
 button.textContent=active?'⤢ Quitter le plein écran':'⛶ Plein écran';
 button.setAttribute('aria-pressed',String(active));
 button.setAttribute('aria-label',active?'Quitter le mode plein écran de Synapse':'Afficher Synapse en plein écran');
 button.title=active?'Revenir à la taille normale (Échap)':'Agrandir la carte Synapse';
}
function toggleFullscreenSettings(){
 if(!fullscreenActive())return;
 const open=page.classList.toggle('syn-full-settings-open');
 const settings=$('[data-do="fullscreen-settings"]',page);
 if(settings)settings.setAttribute('aria-expanded',String(open));
 requestAnimationFrame(adjustStage);
}
function enterOverlayFullscreen(){
 if(pseudoFullscreen)return;
 previousPageOverflow=document.documentElement.style.overflow;
 previousScrollY=window.scrollY;
 pseudoFullscreen=true;
 page.classList.add('syn-full-overlay');
 document.documentElement.style.overflow='hidden';
 updateFullscreenButton();
 requestAnimationFrame(adjustStage);
}
function exitOverlayFullscreen(){
 if(!pseudoFullscreen)return;
 pseudoFullscreen=false;
 page.classList.remove('syn-full-overlay');
 document.documentElement.style.overflow=previousPageOverflow;
 updateFullscreenButton();
 requestAnimationFrame(()=>{
   adjustStage();
   window.scrollTo(0,previousScrollY);
 });
}
async function toggleFullscreen(){
 if(document.fullscreenElement===page){
   try{await document.exitFullscreen()}catch{updateFullscreenButton()}
   return;
 }
 if(pseudoFullscreen){exitOverlayFullscreen();return}
 // The browser API hides system browser chrome where supported (PC/Android).
 // On browsers without it (notably iOS), a fixed viewport overlay is used.
 if(typeof page.requestFullscreen==='function'){
   try{
     await page.requestFullscreen();
     updateFullscreenButton();
     requestAnimationFrame(adjustStage);
     return;
   }catch{}
 }
 enterOverlayFullscreen();
}
function adjustStage(){
 if(!svg||!page?.classList.contains('active'))return;
 const next={w:w(),h:h()};
 if(lastStageSize){
   camera.x+=(next.w-lastStageSize.w)/2;
   camera.y+=(next.h-lastStageSize.h)/2;
 }
 lastStageSize=next;
 draw();
}
function install(){
 const nav=$('nav.tabs'),app=$('.app');if(!nav||!app||$('#page-'+PAGE))return;
 const css=document.createElement('style');css.id='synapse-v5-styles';
 css.textContent=[
 '#page-synapse{min-width:0;padding:10px;background:#0b1223;border:1px solid #293452;border-radius:19px;color:#edf3ff}',
 '#page-synapse .syn-h{display:flex;justify-content:space-between;align-items:center;gap:15px;flex-wrap:wrap;padding:9px 8px 13px}',
 '#page-synapse h2{color:#f4f4ff;margin:0;font-size:clamp(18px,2.3vw,24px)}',
 '#page-synapse p{line-height:1.5}',
 '#page-synapse .syn-h p{color:#aab9d6;margin:4px 0 0;font-size:12px}',
 '#page-synapse .syn-score{background:#182542;padding:11px 15px;border:1px solid #38486b;border-radius:15px;font-weight:800}',
 '#page-synapse .syn-score small{display:block;font-weight:400;color:#b6c5db}',
 '#page-synapse .syn-tools{display:flex;flex-wrap:wrap;gap:7px;padding:0 8px 9px;align-items:center}',
 '#page-synapse button{background:#1a2a48;border:1px solid #425579;border-radius:10px;padding:9px 12px;color:#eef4ff;cursor:pointer;font-weight:650}',
 '#page-synapse button:hover,#page-synapse button:focus-visible{background:#344a70}',
 '#page-synapse [data-do="move-bubbles"][aria-pressed="true"]{background:#345e59;border-color:#80d6c0;color:#fff}',
 '#page-synapse .syn-move-bar{display:flex;flex:0 0 auto;align-items:center;flex-wrap:wrap;gap:8px;margin:0 0 8px;padding:8px;border:1px solid #617ca8;background:#192a48;border-radius:12px;color:#e4edff;font-size:12px}#page-synapse .syn-move-bar button{min-height:44px;background:#334d76;border-color:#92b6ee;font-size:14px}#page-synapse .syn-move-bar button[aria-pressed="true"]{background:#345e59;border-color:#80d6c0}@media(max-width:760px){#page-synapse .syn-move-bar button{width:100%}}',
 '#page-synapse .syn-quick-music{display:flex;flex:1 1 260px;align-items:center;gap:7px;flex-wrap:wrap}#page-synapse .syn-quick-music select{min-width:0;flex:1 1 100px;max-width:100%;min-height:44px;background:#14213a;color:#fff;border:1px solid #92b6ee;border-radius:10px;padding:7px}#page-synapse .syn-quick-music button{background:#493b76;border-color:#c2afff}#page-synapse .syn-quick-music button:disabled{opacity:.55}@media(max-width:760px){#page-synapse .syn-quick-music button{width:auto;flex:1 1 auto}}',
 '#page-synapse .syn-move-bubbles [data-node]{cursor:move!important}#page-synapse .syn-move-bubbles [data-node="0"]{cursor:not-allowed!important}#page-synapse .syn-move-bubbles [data-marble]{pointer-events:none}',
 '#page-synapse button[data-do="bible-canvas"]:not(:disabled){color:#ffdf9e;border-color:#c6a060;background:#3a3027}',
 '#page-synapse button[data-do="bible-canvas"]:disabled{opacity:1;cursor:not-allowed;color:#d4dfef;background:#1c2943;border-color:#50617c}',
 '#page-synapse .syn-bible-access{display:flex;flex:0 0 auto;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:0 0 8px;padding:8px 10px;border:1px solid #53627e;border-radius:12px;background:#15223b;color:#e2e8f5;font-size:12px}',
 '#page-synapse .syn-attention{flex:0 0 auto;display:flex;align-items:baseline;gap:6px 12px;flex-wrap:wrap;padding:6px 10px;margin:0 0 8px;border-radius:10px;border:1px solid #48577b;background:#18223a;font-size:12px;color:#c6d3eb}',
 '#page-synapse .syn-attention strong{color:#fff;overflow-wrap:anywhere}',
 '#page-synapse .syn-h .syn-purpose{color:#ffdc97;font-weight:700}',
 '#page-synapse .syn-h .syn-scripture{color:#f7e3b7;font-style:italic;max-width:720px}',
 '#page-synapse .syn-h .syn-scripture a{color:#ffdc97;text-decoration:underline}',
 '#page-synapse .syn-bible-access.syn-bible-ready{border-color:#d7ae66;background:#332b22;color:#ffe5a5}',
 '#page-synapse .syn-bible-access button{flex:0 0 auto;font-size:13px;min-height:38px}',
 '@media(max-width:760px){#page-synapse .syn-bible-access{padding:6px;gap:4px}#page-synapse .syn-bible-access button{width:100%}}',
 '#page-synapse input{min-width:120px;max-width:270px;flex:1;background:#101b35;color:#fff;padding:10px;border:1px solid #425579;border-radius:10px}',
 '#page-synapse .syn-stage{height:min(70dvh,760px);min-height:455px;border-radius:16px;border:1px solid #253657;position:relative;overflow:hidden;isolation:isolate;background:#091225}',
 '#page-synapse .syn-stage:before{content:"";position:absolute;z-index:0;inset:-24%;pointer-events:none;background:radial-gradient(ellipse at 27% 32%,#354a8366 0%,transparent 48%),radial-gradient(ellipse at 72% 66%,#50377d80 0%,transparent 48%),radial-gradient(ellipse at 52% 45%,#202447 0%,transparent 70%);animation:synNebulaDrift 24s ease-in-out infinite alternate}',
 '#page-synapse .syn-stage:after{content:"";position:absolute;z-index:1;inset:-90px;pointer-events:none;opacity:.42;background-image:radial-gradient(circle,#c4d7ff 1px,transparent 1.8px),radial-gradient(circle,#b79bec 1.4px,transparent 2.2px);background-size:53px 53px,83px 83px;background-position:0 0,22px 36px;animation:synStarsDrift 32s linear infinite}',
 '@keyframes synNebulaDrift{0%{transform:translate3d(-4%,-3%,0) scale(1)}100%{transform:translate3d(5%,4%,0) scale(1.12)}}',
 '@keyframes synStarsDrift{from{background-position:0 0,22px 36px}to{background-position:53px -53px,105px -47px}}',
 '#page-synapse:not(.active) .syn-stage:before,#page-synapse:not(.active) .syn-stage:after,#page-synapse .syn-stage.syn-motion-paused:before,#page-synapse .syn-stage.syn-motion-paused:after{animation-play-state:paused}',
 '#page-synapse svg{width:100%;height:100%;display:block;touch-action:none;position:relative;z-index:2;cursor:grab}',
 '#page-synapse .syn-panel{position:absolute;z-index:3;bottom:12px;right:12px;max-height:58%;overflow:auto;background:#14213af2;border:1px solid #58658e;border-radius:14px;padding:15px;width:min(320px,calc(100% - 24px));box-shadow:0 14px 35px #0008}',
 '#page-synapse .syn-panel[hidden]{display:none}',
 '#page-synapse .syn-return-hint{position:absolute;z-index:3;top:10px;left:50%;transform:translateX(-50%);max-width:calc(100% - 20px);width:max-content;padding:7px 12px;border:1px solid #a78345;border-radius:12px;background:#101a30ed;color:#ffdb92;font-size:12px;text-align:center;pointer-events:none}',
 '#page-synapse .syn-return-hint[hidden]{display:none}',
 '#page-synapse .syn-panel h3{margin:0 0 8px;color:#fff;font-size:16px}',
 '#page-synapse .syn-panel p{margin:0 0 8px;color:#dfe7fa;font-size:12px;white-space:pre-wrap}',
 '#page-synapse .syn-panel a{display:block;color:#bde3ff;overflow-wrap:anywhere;margin:8px 0}',
 '#page-synapse .syn-panel button{margin:7px 6px 0 0}',
 '#page-synapse .syn-bubble-form label{display:block;margin:8px 0;color:#e5e9fa;font-size:13px;font-weight:600}',
 '#page-synapse .syn-bubble-form input,#page-synapse .syn-bubble-form textarea{display:block;box-sizing:border-box;width:100%;max-width:none;min-width:0;margin-top:4px;background:#101b35;color:#fff;border:1px solid #425579;border-radius:8px;padding:9px;font:inherit;font-size:16px}',
 '#page-synapse .syn-bubble-form textarea{resize:vertical;min-height:80px}',
 '#page-synapse .syn-worship{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:6px 10px;margin:0 0 8px;border:1px solid #7b6745;background:#272536;border-radius:12px;font-size:12px;color:#ffe0a4;flex:0 0 auto}',
 '#page-synapse .syn-worship button{font-size:12px;background:#393244;border-color:#9f885b}',
 '#page-synapse .syn-worship label{display:flex;gap:6px;align-items:center}',
 '#page-synapse .syn-worship input[type="range"]{width:86px;min-width:0;max-width:110px;padding:0;accent-color:#ffd48a}',
 '#page-synapse .syn-worship [data-worship-state]{font-size:11px}',
 '#page-synapse .syn-worship .syn-centre-upload{display:flex;flex-direction:column;align-items:flex-start;gap:5px;width:100%;padding:9px;border:1px solid #a98b59;border-radius:9px;box-sizing:border-box}#page-synapse .syn-centre-upload input[type="file"]{display:block;width:100%;max-width:100%;font-size:13px;color:#ffe0a4}#page-synapse [data-centre-bubble-name]{overflow-wrap:anywhere;max-width:100%}#page-synapse [data-direct-music-notice]{font-size:12px;color:#ffe0a4;overflow-wrap:anywhere}',
 '#page-synapse .syn-native-audio-controls{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:5px}#page-synapse .syn-native-audio-controls button{padding:6px 9px;font-size:12px}#page-synapse [data-native-audio-diagnosis]{font-size:11px;color:#d0e7ff;overflow-wrap:anywhere}',
 '#page-synapse .syn-bubble-music-now{padding:8px 10px;margin:0 0 8px;border:1px solid #5a7197;border-radius:10px;background:#17253e;color:#dbe7ff;font-size:12px;overflow-wrap:anywhere}',
 '#page-synapse .syn-bubble-music label{display:block;margin:8px 0;font-size:13px;color:#e5e9fa}',
 '#page-synapse .syn-bubble-music input[type="file"]{max-width:100%;font-size:12px}',
 '#page-synapse .syn-bubble-music input[type="range"]{width:100%;min-width:0;padding:2px;accent-color:#b7a5ff}',
 '#page-synapse .syn-panel:has(.syn-bubble-music){max-height:88%;width:min(430px,calc(100% - 24px));overflow:auto}',
 '#page-synapse .syn-work-audio{background:#202b40;border-color:#526b95;color:#c9dcff}',
 '#page-synapse .syn-work-audio button{background:#253e65;border-color:#6486c0}',
 '#page-synapse .syn-work-audio [data-work-audio-state]{font-size:11px;overflow-wrap:anywhere;max-width:100%}',
 '#page-synapse .syn-work-audio select{max-width:160px;padding:6px;border:1px solid #6486c0;border-radius:8px;background:#16253d;color:#fff}',
 '#page-synapse .syn-work-audio .syn-work-upload{display:block;max-width:100%;padding:5px;border:1px solid #6486c0;border-radius:8px}',
 '#page-synapse .syn-work-audio input[type="file"]{display:block;width:100%;max-width:235px;min-width:0;padding:3px;font-size:12px}',
 '#page-synapse .syn-work-audio button:disabled{opacity:.5;cursor:not-allowed}',
 '#page-synapse .syn-mission-hud{display:flex;flex-wrap:wrap;gap:7px;align-items:center;flex:0 0 auto;padding:8px 10px;margin:0 0 8px;border-radius:12px;border:1px solid #427c70;background:#152c32;color:#d0f6e7;font-size:12px}',
 '#page-synapse .syn-mission-hud button{background:#206452;border-color:#7ee2b8;color:#fff;font-weight:800;white-space:nowrap;min-height:40px}',
 '#page-synapse .syn-mission-hud strong{display:block;color:#b7efda;font-size:12px;margin-bottom:2px}',
 '#page-synapse .syn-panel-close{float:right;margin:0 0 7px 7px!important;font-size:12px}',
 '#page-synapse .syn-mission-chooser{display:grid;gap:5px;clear:both}',
 '#page-synapse .syn-mission-chooser button{text-align:left;margin:0}',
 '#page-synapse .syn-panel:has([data-missions]),#page-synapse .syn-panel:has(.syn-mission-chooser){max-height:85%;width:min(390px,calc(100% - 24px));overscroll-behavior:contain}',
 '#page-synapse .syn-skill-tabs{display:flex;gap:5px;clear:both;margin:6px 0}',
 '#page-synapse .syn-panel:has(.syn-skills){max-height:88%;width:min(430px,calc(100% - 24px));overscroll-behavior:contain}',
 '#page-synapse .syn-skill-path{display:grid;gap:4px;margin:8px 0}',
 '#page-synapse .syn-skill-step{border-left:3px solid #516079;background:#172139;padding:7px 9px;border-radius:4px}',
 '#page-synapse .syn-skill-step[data-state="passed"]{border-color:#7ee2b8;background:#18332f}',
 '#page-synapse .syn-skill-step[data-state="current"]{border-color:#b7a5ff;background:#27233f}',
 '#page-synapse .syn-skill-step strong{color:#eef3ff}',
 '#page-synapse .syn-skill-step p{margin:0}',
 '#page-synapse .syn-skill-metric{display:flex;justify-content:space-between;gap:8px;padding:9px 0;border-bottom:1px solid #43536b;font-size:12px}',
 '#page-synapse .syn-skill-metric strong{color:#b7efda;text-align:right}',
 '#page-synapse .syn-missions{border-top:1px solid #58658e;margin-top:12px;padding-top:10px;overflow-wrap:anywhere}',
 '#page-synapse .syn-missions h4{font-size:14px;margin:0 0 6px;color:#c5f4df}',
 '#page-synapse .syn-missions progress{width:100%;height:9px;accent-color:#7ee2b8;margin:2px 0 8px}',
 '#page-synapse .syn-mission-item{background:#0e192c;border:1px solid #415473;border-radius:10px;padding:10px;margin:8px 0}',
 '#page-synapse .syn-mission-item strong{display:block;font-size:13px;margin-bottom:5px}',
 '#page-synapse .syn-missions summary{cursor:pointer;color:#c5f4df;font-size:13px;padding:6px 0}',
 '#page-synapse .syn-missions select{display:block;width:100%;background:#101b35;color:#fff;border:1px solid #425579;border-radius:8px;padding:8px;margin-top:4px;font-size:16px}',
 '#page-synapse .syn-missions button:disabled{opacity:.45;cursor:not-allowed}',
 '#page-synapse .syn-stage.syn-mission-celebrate{animation:synMissionCelebrate .8s ease-out}',
 '@keyframes synMissionCelebrate{0%{box-shadow:0 0 0 3px #7ee2b8}100%{box-shadow:0 0 0 0 transparent}}',
 '@media(prefers-reduced-motion:reduce){#page-synapse .syn-stage.syn-mission-celebrate{animation:none}}',
 '#page-synapse .syn-foot{color:#b7c9df;font-size:12px;padding:9px 10px}',
 '#page-synapse .syn-status{color:#8fe5bb}',
 '#page-synapse:fullscreen,#page-synapse.syn-full-overlay{position:fixed!important;inset:0!important;z-index:2147483000!important;width:100vw!important;height:100dvh!important;max-width:none!important;margin:0!important;border:0!important;border-radius:0!important;padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left))!important;display:flex!important;flex-direction:column!important;overflow:hidden!important;background:#0b1223!important}',
 '#page-synapse:fullscreen .syn-h,#page-synapse.syn-full-overlay .syn-h{flex:0 0 auto}',
 '#page-synapse:fullscreen .syn-tools,#page-synapse.syn-full-overlay .syn-tools{flex:0 0 auto}',
 '#page-synapse:fullscreen .syn-stage,#page-synapse.syn-full-overlay .syn-stage{flex:1 1 auto!important;width:100%;height:auto!important;min-height:0!important;min-width:0;overflow:hidden}',
 '#page-synapse:fullscreen .syn-foot,#page-synapse.syn-full-overlay .syn-foot{flex:0 0 auto;max-height:65px;overflow:auto;margin:0}',
 '@media(max-width:760px){#page-synapse:fullscreen .syn-h p,#page-synapse.syn-full-overlay .syn-h p{display:none}#page-synapse:fullscreen .syn-foot,#page-synapse.syn-full-overlay .syn-foot{padding:5px;font-size:11px;max-height:50px}#page-synapse:fullscreen .syn-tools,#page-synapse.syn-full-overlay .syn-tools{gap:5px}}',
 '@media(max-width:760px){#page-synapse{padding:5px}#page-synapse .syn-stage{min-height:420px;height:62dvh}#page-synapse button{padding:9px}#page-synapse .syn-tools{gap:5px}#page-synapse input{max-width:none}}'
,
 "#page-synapse .syn-full-toolbar{display:none}",
 "#page-synapse .syn-full-controls{display:contents}",
 "#page-synapse.syn-full-active{box-sizing:border-box!important}",
 "#page-synapse.syn-full-active .syn-full-toolbar{display:flex;flex:0 0 auto;gap:6px;align-items:center;flex-wrap:wrap;padding:0 0 7px}",
 "#page-synapse.syn-full-active .syn-full-toolbar button{font-size:12px;padding:8px;min-height:34px}",
 "#page-synapse.syn-full-active .syn-full-controls{display:none}",
 "#page-synapse.syn-full-active.syn-full-settings-open .syn-full-controls{display:block;flex:0 1 auto;min-height:0;max-height:44%;overflow:auto;overscroll-behavior:contain;margin-bottom:6px}",
 "#page-synapse.syn-full-active .syn-stage{flex:1 1 0!important;min-height:0!important;height:auto!important;width:100%;box-sizing:border-box}",
 "#page-synapse.syn-full-active .syn-foot{display:none}"
 ].join('');document.head.append(css);
 tab=document.createElement('button');tab.type='button';tab.className='tab';tab.dataset.page=PAGE;tab.textContent='🧠 Synapse';
 const anchor=$('.tab[data-page="map"]',nav);anchor?anchor.insertAdjacentElement('afterend',tab):nav.append(tab);
 page=document.createElement('section');page.className='page';page.id='page-'+PAGE;
 page.innerHTML='<div class="syn-full-toolbar"><button type="button" data-do="fullscreen-exit" aria-label="Quitter le plein écran">Quitter</button><button type="button" data-do="fit">Tout voir</button><button type="button" data-do="fullscreen-settings" aria-controls="syn-full-controls" aria-expanded="false">Paramètres</button></div><div class="syn-full-controls" id="syn-full-controls"><div class="syn-h"><div><h2>✦ SYNAPSE — Carte neuronale</h2><p>Jéhovah au centre · les connexions symbolisent Jésus-Christ · Moi voyage sur les liens normaux.</p><p>Ma confiance repose sur Jéhovah, et non sur l’argent, les biens ou la reconnaissance des hommes. — Ésaïe 26:3</p><p class="syn-purpose">Une seule action à la fois. Plusieurs intentions possibles. Une seule finalité : Jéhovah.</p><p class="syn-scripture">« Tout ce que vous faites, travaillez-y de toute votre âme, comme pour Jéhovah et non pour les hommes. » — <a href="https://www.jw.org/fr/la-bible-et-vous/versets-bibliques/colossiens-3-23/" target="_blank" rel="noopener noreferrer">Colossiens 3:23</a> · Traduction du monde nouveau</p></div><div class="syn-score"><span data-xp>0 XP missions</span><small data-level>Niveau 1</small></div></div>'+
 '<div class="syn-tools"><button data-do="home">◎ Centre</button><button type="button" data-do="new-bubble">＋ Nouvelle bulle</button><button type="button" data-do="move-bubbles" aria-pressed="false">↔ Déplacer les bulles</button><button type="button" data-do="meaning">Sens de la carte</button><button data-do="fit">▣ Tout voir</button><button data-do="plus">＋</button><span data-zoom>100 %</span><button data-do="minus">－</button><button data-do="refresh">↻ Actualiser</button><button type="button" data-do="motion" aria-pressed="true">Fond animé : actif</button><button type="button" data-do="center-sound" aria-pressed="true">Son du centre : actif</button><button type="button" data-do="fullscreen" aria-pressed="false" aria-label="Afficher Synapse en plein écran">⛶ Plein écran</button><input data-search type="search" placeholder="Rechercher une idée…" aria-label="Rechercher une idée"><button data-do="export">Exporter XP</button></div>'+
 '<div class="syn-bible-access" data-bible-access><div><strong>Étude biblique · Synapse</strong><div data-bible-state>Ramène la bille Moi dans Jéhovah pour étudier la Bible.</div></div><button type="button" data-do="bible-canvas" aria-disabled="true" disabled>🔒 Bible Canvas verrouillé</button></div>'+
 '<div class="syn-attention"><span>Attention actuelle :</span><strong data-attention-label aria-live="polite">En chemin</strong><span data-attention-detail>Une seule intention à la fois, pour Jéhovah.</span></div>'+
 '<div class="syn-mission-hud"><button type="button" data-do="missions">🎯 Missions</button><button type="button" data-do="skills">✦ Compétences</button><button type="button" data-do="skill-report">▤ Bilan</button><button type="button" data-do="bubble-music">♫ Musiques des bulles</button><div><strong>Mode jeu vidéo · Missions &amp; compétences</strong><div data-mission-hud>Choisis une bulle pour créer tes missions.</div></div></div>'+
 '<div class="syn-worship"><button type="button" data-worship-toggle aria-pressed="true">Musique worship : active</button><label>Volume <input type="range" data-worship-volume min="0" max="100" value="30" aria-label="Volume de la musique worship"></label><label class="syn-centre-upload">♫ Changer le MP3 de Jéhovah <input type="file" data-centre-bubble-file accept="audio/*,.mp3" aria-label="Changer directement le MP3 de Jéhovah"></label><button type="button" data-change-centre-music>Choisir un autre fichier</button><button type="button" data-preview-centre-music>▶ Jouer la musique de Jéhovah en continu</button><strong data-centre-bubble-name aria-live="polite">Jéhovah · chargement</strong><small>Audio v6 · lecture continue, même en arrière-plan selon le navigateur</small><span data-worship-state aria-live="polite">En attente de la bulle Jéhovah</span></div>'+
 '<div class="syn-worship syn-work-audio"><button type="button" data-work-audio-toggle aria-pressed="true">Musique Travail : active</button><label>Volume <input type="range" data-work-audio-volume min="0" max="100" value="35" aria-label="Volume de la musique Travail"></label><label>Bulle <select data-work-audio-target aria-label="Bulle associée à la musique Travail"><option value="">Automatique : Travail</option></select></label><label class="syn-work-upload">Remplacer MP3 Travail (compte / appareil)<input type="file" data-work-audio-file accept="audio/*,.mp3"></label><button type="button" data-work-audio-migrate hidden>Synchroniser le MP3 existant</button><button type="button" data-work-audio-refresh hidden>Actualiser la musique privée</button><button type="button" data-work-audio-play>▶ Activer le son</button><button type="button" data-work-audio-clear>Retirer</button><span data-work-audio-state aria-live="polite">Importe ton MP3 pour activer la musique Travail.</span></div>'+
 '<div class="syn-bubble-music-now"><strong>♫ Ambiance active</strong> <span data-bubble-music-now>En chemin · silence</span><div class="syn-native-audio-controls"><button type="button" data-change-active-music>♫ Changer la musique</button><input type="file" data-direct-bubble-file accept="audio/*,.mp3" hidden aria-label="Choisir un fichier audio pour la bulle"><button type="button" data-native-audio-activate>▶ Activer le son</button><button type="button" data-native-audio-test>Tester le son</button><button type="button" data-native-audio-mute aria-pressed="false">Couper le son</button><button type="button" data-background-audio aria-pressed="true" title="Continuer la piste quand Synapse passe en arrière-plan">♫ Arrière-plan : actif</button><span data-native-audio-diagnosis role="status">Prêt à tester</span></div><div data-direct-music-notice aria-live="polite"></div><small>Pour continuer en arrière-plan, lance la lecture continue ou Active le son, et laisse le navigateur ouvert. Le test est un aperçu temporaire.</small></div>'+
 '<div class="syn-move-bar"><button type="button" data-do="move-bubbles" aria-pressed="false">↔ Déplacer les bulles</button><span data-move-hint aria-live="polite">Active ce mode pour réorganiser les bulles.</span><div class="syn-quick-music"><label for="syn-quick-music-target">♫ Son de la bulle :</label><select id="syn-quick-music-target" data-quick-music-target aria-label="Choisir la bulle dont le son doit changer"></select><button type="button" data-quick-music-change>♫ Changer de son</button><span data-quick-music-current aria-live="polite"></span><span data-quick-music-notice role="status" style="flex-basis:100%;overflow-wrap:anywhere"></span></div></div>'+
 '<div class="syn-worship"><strong>Synapse Cloud · musiques privées</strong><button type="button" data-synapse-cloud-toggle>Activer Synapse Cloud</button><button type="button" data-synapse-cloud-now>Synchroniser maintenant</button><button type="button" data-synapse-cloud-recover>Récupérer les musiques manquantes</button><button type="button" data-synapse-cloud-copy-local>Copier les musiques locales</button><span data-synapse-cloud-status role="status"></span></div>'+
 '</div><div class="syn-stage"><svg role="img" aria-label="Carte neuronale et bille Moi à déplacer"><g class="syn-layer"></g></svg><div class="syn-return-hint" data-return-hint hidden>↶ Reviens vers Jéhovah par Jésus-Christ</div><aside class="syn-panel" hidden></aside></div>'+
 '<p class="syn-foot">Déplace la bille <strong>Moi</strong> le long des liens. Touche une bulle pour préparer ses missions ; valide-les lorsque tu es dedans. Reviens au centre librement, sans score spirituel. <span data-count>0</span> idées · <span data-links>0</span> connexions normales · interconnexions masquées. <span class="syn-status" role="status" aria-live="polite"></span></p>';
 app.append(page);stage=$('.syn-stage',page);svg=$('svg',stage);layer=$('.syn-layer',stage);panel=$('.syn-panel',stage);status=$('.syn-status',page);
 const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
 const motionButton=$('[data-do="motion"]',page);
 const setBackgroundMotion=enabled=>{
  stage.classList.toggle('syn-motion-paused',!enabled);
  motionButton.setAttribute('aria-pressed',String(enabled));
  motionButton.textContent=enabled?'Fond animé : actif':'Fond animé : pause';
 };
 setBackgroundMotion(!motionPreference.matches);
 motionButton.addEventListener('click',()=>setBackgroundMotion(stage.classList.contains('syn-motion-paused')));
 if(motionPreference.addEventListener)motionPreference.addEventListener('change',e=>setBackgroundMotion(!e.matches));
 const soundButton=$('[data-do="center-sound"]',page);
 soundButton.addEventListener('click',()=>{
  centerSoundEnabled=!centerSoundEnabled;centerClickPending=false;
  soundButton.setAttribute('aria-pressed',String(centerSoundEnabled));
  soundButton.textContent=centerSoundEnabled?'Son du centre : actif':'Son du centre : coupé';
  if(centerSoundEnabled)prepareCenterAudio();
 });
 loadXp();loadMissions();loadSkills();loadWorship();loadWorkPrefs();loadBackgroundAudio();loadBubbleMusic();installSynapseCloud();
 page.querySelector('[data-native-audio-activate]').addEventListener('click',activateNativeMusic);
 page.querySelector('[data-native-audio-test]').addEventListener('click',()=>testNativeSound());
 page.querySelector('[data-native-audio-mute]').addEventListener('click',muteNativeMusic);
 page.querySelector('[data-background-audio]').addEventListener('click',toggleBackgroundAudio);
 const musicToggle=page.querySelector('[data-worship-toggle]'),worshipVolumeInput=page.querySelector('[data-worship-volume]');
 worshipVolumeInput.value=String(Math.round(worshipVolume*100));syncWorshipControls();
 musicToggle.addEventListener('click',()=>{worshipEnabled=!worshipEnabled;saveWorship();if(worshipEnabled)prepareCenterAudio();syncWorship()});
 worshipVolumeInput.addEventListener('input',()=>{worshipVolume=Number(worshipVolumeInput.value)/100;saveWorship();if(worshipVolume>0&&worshipEnabled)prepareCenterAudio();syncWorship();if(worshipBus)worshipGain(worshipVolume*.55)});
 const workToggle=page.querySelector('[data-work-audio-toggle]'),workVolumeInput=page.querySelector('[data-work-audio-volume]'),workFile=page.querySelector('[data-work-audio-file]');
 workVolumeInput.value=String(Math.round(workVolume*100));syncWorkControls();loadWorkTrack();
 workToggle.addEventListener('click',()=>{workEnabled=!workEnabled;saveWorkPrefs();syncWorkAudio(true)});
 workVolumeInput.addEventListener('input',()=>{workVolume=Number(workVolumeInput.value)/100;saveWorkPrefs();if(workPlayer)workPlayer.volume=workVolume;syncWorkAudio(true)});
 page.querySelector('[data-work-audio-target]').addEventListener('change',e=>{stopWorkAudio();workTarget=e.target.value||null;saveWorkPrefs();syncWorkAudio(true)});
 page.querySelector('[data-work-audio-play]').addEventListener('click',()=>{workNotice='';syncWorkAudio(true)});
 workFile.addEventListener('change',async()=>{const file=workFile.files?.[0];try{if(file)await importWorkTrack(file)}finally{workFile.value=''}});
 page.querySelector('[data-work-audio-clear]').addEventListener('click',()=>{if(window.confirm(workScope==='local'?'Retirer la musique de cet appareil ?':'Retirer la musique du compte ?'))clearWorkTrack()});
 page.querySelector('[data-work-audio-migrate]').addEventListener('click',migrateWorkTrack);
 page.querySelector('[data-work-audio-refresh]').addEventListener('click',()=>{if(!workLoading)loadWorkTrack()});
 const centreFile=page.querySelector('[data-centre-bubble-file]');
 page.querySelector('[data-change-centre-music]').addEventListener('click',()=>{centreFile.value='';centreFile.click()});
 page.querySelector('[data-preview-centre-music]').addEventListener('click',playCentreMusic);
 centreFile.addEventListener('change',async e=>{
  const input=e.target,file=input.files?.[0],n=graph.nodes.find(x=>x.center);
  if(!file)return;if(!n){musicNotice='Bulle Jéhovah introuvable.';musicUI();return}
  try{await importBubbleTrack(n,file,musicVolume(n,musicProfile(n)))}finally{input.value=''}
 });
 page.querySelector('[data-change-active-music]').addEventListener('click',()=>chooseBubbleTrack(musicActive()));
 const quickMusicTarget=page.querySelector('[data-quick-music-target]');
 quickMusicTarget.addEventListener('change',syncQuickMusicPicker);
 page.querySelector('[data-quick-music-change]').addEventListener('click',()=>{const n=graph.nodes.find(x=>musicId(x)===quickMusicTarget.value);if(n)chooseBubbleTrack(n)});
 page.querySelector('[data-direct-bubble-file]').addEventListener('change',async e=>{
  const input=e.target,target=pendingMusicUpload,file=input.files?.[0];pendingMusicUpload=null;
  if(!target||!file)return;
  if(target.scope!==workAccount()||target.epoch!==musicEpoch||musicBusy||musicLoading){musicNotice='Le compte a changé ou la bibliothèque est occupée. Choisis à nouveau ton fichier.';musicUI();return;}
  const n=graph.nodes.find(x=>musicId(x)===target.id);try{if(n)await importBubbleTrack(n,file,musicVolume(n,musicProfile(n)));else{musicNotice='Bulle introuvable. Sélectionne-la de nouveau.';musicUI()}}finally{input.value=''}
 });
 window.addEventListener('secondbrain:auth-change',workAccountChanged);
 window.addEventListener('secondbrain:auth-change',musicAccountChanged);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&workScope!=='local'&&!workLoading&&!workRecord)loadWorkTrack()});
 page.addEventListener('pointerdown',()=>{prepareCenterAudio();syncWorkAudio(true);syncBubbleMusic(true)},{passive:true});
 page.addEventListener('pointerup',()=>{syncWorkAudio(true);syncBubbleMusic(true)},{passive:true});
 page.addEventListener('keydown',()=>{prepareCenterAudio();syncWorkAudio(true);syncBubbleMusic(true)});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&nativeTesting){nativeTesting=false;clearTimeout(nativeTestTimeout);nativeTestTimeout=null;stopBubbleMusic()}
  // Keep the existing native player and source alive while the browser is backgrounded.
  // A deliberate pause or disabled background preference still wins.
  if(document.hidden&&backgroundAudioEnabled&&musicLive&&!nativeTesting){stopWorship();stopWorkAudio();syncWorshipControls();musicUI();return}
  syncWorship();
 });
 window.addEventListener('pagehide',()=>{stopWorship();stopWorkAudio();if(nativeTesting){nativeTesting=false;clearTimeout(nativeTestTimeout);nativeTestTimeout=null}stopBubbleMusic()});
 window.addEventListener('pageshow',syncWorship);
 new MutationObserver(syncWorship).observe(page,{attributes:true,attributeFilter:['class']});
 document.addEventListener('click',guardBibleCanvasNavigation,true);
 const biblePage=$('#page-bible-canvas');
 if(biblePage)new MutationObserver(()=>{if(biblePage.classList.contains('active')&&!canOpenBibleCanvas())tab.click()}).observe(biblePage,{attributes:true,attributeFilter:['class']});
 page.addEventListener('click',e=>{const b=e.target.closest('button[data-do]');if(!b)return;
  const d=b.dataset.do;if(d==='missions')openMissions();if(d==='skills')openSkills();if(d==='skill-report')openSkillReport();if(d==='bubble-music')openBubbleMusic();if(d==='home')home();if(d==='new-bubble')editBubble(nodes.get('centre'),true);if(d==='move-bubbles')setMoveBubbles(!moveBubbles);if(d==='meaning')showMeaning();if(d==='bible-canvas')openBibleCanvas();if(d==='fit')fit();if(d==='plus')zoom(1.2);if(d==='minus')zoom(1/1.2);if(d==='refresh')refresh();if(d==='fullscreen'||d==='fullscreen-exit')toggleFullscreen();if(d==='fullscreen-settings')toggleFullscreenSettings();if(d==='export')exportXp()});
 $('[data-search]',page).addEventListener('change',e=>{const s=e.target.value.trim().toLocaleLowerCase(),n=graph.nodes.find(x=>x.label.toLocaleLowerCase().includes(s));if(!s)return;if(!n){msg('Aucun résultat');return}
  camera.z=Math.max(camera.z,.83);camera.x=w()/2-n.x*camera.z;camera.y=h()/2-n.y*camera.z;inspect(n)});
 svg.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;
  const ball=e.target.closest('[data-marble]'),nd=e.target.closest('[data-node]');
  if(moveBubbles&&nd){
   const n=graph.nodes[+nd.dataset.node];if(!n||n.center){msg('Jéhovah reste au centre.');return}
   if(n.sourceId==null){msg('Cette bulle ne peut pas être déplacée.');return}
   const p=world(e);drag={kind:'node',id:e.pointerId,nodeId:n.id,ox:n.x,oy:n.y,px:p.x,py:p.y,moved:false};
  }else if(ball&&!moveBubbles){prepareCenterAudio();drag={kind:'ball',id:e.pointerId};}
  else if(nd){inspect(graph.nodes[+nd.dataset.node]);return}
  else drag={kind:'pan',id:e.pointerId,x:e.clientX,y:e.clientY,cx:camera.x,cy:camera.y};
  e.preventDefault();try{svg.setPointerCapture(e.pointerId)}catch{}});
 svg.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;
  if(drag.kind==='pan'){camera.x=drag.cx+e.clientX-drag.x;camera.y=drag.cy+e.clientY-drag.y;draw()}
  else if(drag.kind==='node'){
   const n=nodes.get(drag.nodeId);if(!n)return;
   const p=world(e),dx=p.x-drag.px,dy=p.y-drag.py;
   if(!drag.moved&&Math.hypot(dx,dy)*camera.z<5)return;
   drag.moved=true;n.x=drag.ox+dx;n.y=drag.oy+dy;draw();
  }else move(world(e));});
 const release=e=>{if(drag&&drag.id===e.pointerId){const d=drag;drag=null;if(d.kind==='node'){finishBubbleDrag(d,e.type!=='pointerup');return}if(d.kind==='ball'&&e.type==='pointerup')prepareCenterAudio();save()}};
 svg.addEventListener('pointerup',release);svg.addEventListener('pointercancel',release);svg.addEventListener('lostpointercapture',release);
 svg.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.1:1/1.1)},{passive:false});
 if('ResizeObserver' in window)new ResizeObserver(adjustStage).observe(stage);
 document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement!==page&&pseudoFullscreen)exitOverlayFullscreen();updateFullscreenButton();requestAnimationFrame(adjustStage)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pseudoFullscreen){e.preventDefault();exitOverlayFullscreen()}});
 window.addEventListener('resize',()=>requestAnimationFrame(adjustStage));
 tab.addEventListener('click',()=>{$$('.tab').forEach(x=>x.classList.toggle('active',x===tab));$$('.page').forEach(x=>x.classList.toggle('active',x===page));requestAnimationFrame(()=>{refresh();adjustStage();window.scrollTo(0,0)})});
 const openHash=()=>{if(location.hash==='#synapse')tab.click()};window.addEventListener('hashchange',openHash);openHash();
 window.addEventListener('storage',e=>{if(e.key===SKILL_STORE){loadSkills();if(page.classList.contains('active')){const n=nodes.get(chosen);if(n&&!panel.hidden&&panel.querySelector('[data-skills]'))inspect(n,'skills');else draw()}}if(e.key===MISSION_STORE){loadMissions();if(page.classList.contains('active')){const n=nodes.get(chosen);if(n&&!panel.hidden&&$('[data-missions]',panel))inspect(n);else draw()}}if(e.key===SOURCE&&page.classList.contains('active'))refresh()});
 msg('Ouvre Synapse pour explorer ta carte.');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();