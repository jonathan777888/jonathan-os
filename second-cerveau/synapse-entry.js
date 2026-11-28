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
 for(const button of $('[data-mission-validate]',section))button.disabled=!enabled||!missionStorageOK;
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
 if(!r){graph={nodes:[],edges:[]};nodes=new Map();edges=new Map();parentEdges=new Map();draw();msg('Carte introuvable. Charge tes données dans l’onglet Carte.');return}
 graph=convert(r);nodes=new Map(graph.nodes.map(n=>[n.id,n]));edges=new Map(graph.edges.map(e=>[e.id,e]));parentEdges=new Map(graph.edges.map(e=>[e.b,e]));
 if(!edges.has(xp.edge)){xp.edge=graph.edges[0]?.id||null;xp.t=.7;xp.atCenter=false;xp.away=true;xp.furthest=0}
 const currentEdge=edges.get(xp.edge);if(currentEdge){const p=pos(currentEdge,xp.t);centerInside=Math.hypot(p.x,p.y)<=41;}
 $('[data-count]',page).textContent=graph.nodes.length-1;$('[data-links]',page).textContent=graph.edges.length;
 if(!ready){home();ready=true}
 draw();save();msg('Vue synchronisée : connexions normales seulement.');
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
 if(!svg)return;const active=attentionNode(edges.get(xp.edge),xp.t,nodes);syncAttentionDisplay(active);syncBibleCanvasAccess();syncMissionPanel(active);syncMissionHud(active);svg.setAttribute('viewBox','0 0 '+w()+' '+h());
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
function world(e){const r=svg.getBoundingClientRect();return{x:(e.clientX-r.left-camera.x)/camera.z,y:(e.clientY-r.top-camera.y)/camera.z}}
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
function prepareCenterAudio(){
 if(!centerSoundEnabled)return;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  if(!centerAudio||centerAudio.state==='closed')centerAudio=new Audio();
  if(centerAudio.state!=='running')centerAudio.resume().then(flushCenterClick).catch(()=>{});
  else flushCenterClick();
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
 if(n.link){try{const url=new URL(n.link);if(['http:','https:'].includes(url.protocol)){const a=document.createElement('a');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Ouvrir le lien associé';panel.append(a)}}catch{}}
 if(n.center){const bible=document.createElement('button');bible.type='button';bible.dataset.do='bible-canvas';panel.append(bible)}
 if(!n.center&&n.sourceId!=null){const edit=document.createElement('button');edit.type='button';edit.textContent='Modifier le sujet / description';edit.onclick=()=>editBubble(n);panel.append(edit)}
 if(!n.center)renderMissions(n);
 const add=document.createElement('button');add.type='button';add.textContent=n.center?'+ Ajouter une bulle':'+ Ajouter une sous-bulle';add.onclick=()=>editBubble(n,true);panel.append(add);
 const close=document.createElement('button');close.type='button';close.textContent='Fermer';close.onclick=()=>{panel.hidden=true;chosen=null;draw()};panel.append(close);
 panel.hidden=false;draw();panel.scrollTop=0;
 if(showMissions){const missions=$('[data-missions]',panel);if(missions){missions.scrollIntoView({block:'nearest'});const details=$('details:last-of-type',missions);if(details&&!$('.syn-mission-item',missions).length)details.open=true;}}
}
function exportXp(){
 const b=new Blob([JSON.stringify({version:2,type:'synapse-progression',progress:xp,missions:missionData,missionXP:missionPoints(),exportedAt:new Date().toISOString()},null,2)],{type:'application/json'});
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
 button.textContent=active?'⤢ Quitter le plein écran':'⛶ Plein écran';
 button.setAttribute('aria-pressed',String(active));
 button.setAttribute('aria-label',active?'Quitter le mode plein écran de Synapse':'Afficher Synapse en plein écran');
 button.title=active?'Revenir à la taille normale (Échap)':'Agrandir la carte Synapse';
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
 '#page-synapse .syn-mission-hud{display:flex;gap:9px;align-items:center;flex:0 0 auto;padding:8px 10px;margin:0 0 8px;border-radius:12px;border:1px solid #427c70;background:#152c32;color:#d0f6e7;font-size:12px}',
 '#page-synapse .syn-mission-hud button{background:#206452;border-color:#7ee2b8;color:#fff;font-weight:800;white-space:nowrap;min-height:40px}',
 '#page-synapse .syn-mission-hud strong{display:block;color:#b7efda;font-size:12px;margin-bottom:2px}',
 '#page-synapse .syn-panel-close{float:right;margin:0 0 7px 7px!important;font-size:12px}',
 '#page-synapse .syn-mission-chooser{display:grid;gap:5px;clear:both}',
 '#page-synapse .syn-mission-chooser button{text-align:left;margin:0}',
 '#page-synapse .syn-panel:has([data-missions]),#page-synapse .syn-panel:has(.syn-mission-chooser){max-height:85%;width:min(390px,calc(100% - 24px));overscroll-behavior:contain}',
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
 ].join('');document.head.append(css);
 tab=document.createElement('button');tab.type='button';tab.className='tab';tab.dataset.page=PAGE;tab.textContent='🧠 Synapse';
 const anchor=$('.tab[data-page="map"]',nav);anchor?anchor.insertAdjacentElement('afterend',tab):nav.append(tab);
 page=document.createElement('section');page.className='page';page.id='page-'+PAGE;
 page.innerHTML='<div class="syn-h"><div><h2>✦ SYNAPSE — Carte neuronale</h2><p>Jéhovah au centre · les connexions symbolisent Jésus-Christ · Moi voyage sur les liens normaux.</p><p>Ma confiance repose sur Jéhovah, et non sur l’argent, les biens ou la reconnaissance des hommes. — Ésaïe 26:3</p><p class="syn-purpose">Une seule action à la fois. Plusieurs intentions possibles. Une seule finalité : Jéhovah.</p><p class="syn-scripture">« Tout ce que vous faites, travaillez-y de toute votre âme, comme pour Jéhovah et non pour les hommes. » — <a href="https://www.jw.org/fr/la-bible-et-vous/versets-bibliques/colossiens-3-23/" target="_blank" rel="noopener noreferrer">Colossiens 3:23</a> · Traduction du monde nouveau</p></div><div class="syn-score"><span data-xp>0 XP missions</span><small data-level>Niveau 1</small></div></div>'+
 '<div class="syn-tools"><button data-do="home">◎ Centre</button><button type="button" data-do="new-bubble">＋ Nouvelle bulle</button><button type="button" data-do="meaning">Sens de la carte</button><button data-do="fit">▣ Tout voir</button><button data-do="plus">＋</button><span data-zoom>100 %</span><button data-do="minus">－</button><button data-do="refresh">↻ Actualiser</button><button type="button" data-do="motion" aria-pressed="true">Fond animé : actif</button><button type="button" data-do="center-sound" aria-pressed="true">Son du centre : actif</button><button type="button" data-do="fullscreen" aria-pressed="false" aria-label="Afficher Synapse en plein écran">⛶ Plein écran</button><input data-search type="search" placeholder="Rechercher une idée…" aria-label="Rechercher une idée"><button data-do="export">Exporter XP</button></div>'+
 '<div class="syn-bible-access" data-bible-access><div><strong>Étude biblique · Synapse</strong><div data-bible-state>Ramène la bille Moi dans Jéhovah pour étudier la Bible.</div></div><button type="button" data-do="bible-canvas" aria-disabled="true" disabled>🔒 Bible Canvas verrouillé</button></div>'+
 '<div class="syn-attention"><span>Attention actuelle :</span><strong data-attention-label aria-live="polite">En chemin</strong><span data-attention-detail>Une seule intention à la fois, pour Jéhovah.</span></div>'+
 '<div class="syn-mission-hud"><button type="button" data-do="missions">🎯 Missions</button><div><strong>Mode jeu vidéo · Missions &amp; progression</strong><div data-mission-hud>Choisis une bulle pour créer tes missions.</div></div></div>'+
 '<div class="syn-stage"><svg role="img" aria-label="Carte neuronale et bille Moi à déplacer"><g class="syn-layer"></g></svg><div class="syn-return-hint" data-return-hint hidden>↶ Reviens vers Jéhovah par Jésus-Christ</div><aside class="syn-panel" hidden></aside></div>'+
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
 loadXp();loadMissions();
 document.addEventListener('click',guardBibleCanvasNavigation,true);
 const biblePage=$('#page-bible-canvas');
 if(biblePage)new MutationObserver(()=>{if(biblePage.classList.contains('active')&&!canOpenBibleCanvas())tab.click()}).observe(biblePage,{attributes:true,attributeFilter:['class']});
 page.addEventListener('click',e=>{const b=e.target.closest('button[data-do]');if(!b)return;
  const d=b.dataset.do;if(d==='missions')openMissions();if(d==='home')home();if(d==='new-bubble')editBubble(nodes.get('centre'),true);if(d==='meaning')showMeaning();if(d==='bible-canvas')openBibleCanvas();if(d==='fit')fit();if(d==='plus')zoom(1.2);if(d==='minus')zoom(1/1.2);if(d==='refresh')refresh();if(d==='fullscreen')toggleFullscreen();if(d==='export')exportXp()});
 $('[data-search]',page).addEventListener('change',e=>{const s=e.target.value.trim().toLocaleLowerCase(),n=graph.nodes.find(x=>x.label.toLocaleLowerCase().includes(s));if(!s)return;if(!n){msg('Aucun résultat');return}
  camera.z=Math.max(camera.z,.83);camera.x=w()/2-n.x*camera.z;camera.y=h()/2-n.y*camera.z;inspect(n)});
 svg.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;
  const ball=e.target.closest('[data-marble]'),nd=e.target.closest('[data-node]');
  if(ball){prepareCenterAudio();drag={kind:'ball',id:e.pointerId};}
  else if(nd){inspect(graph.nodes[+nd.dataset.node]);return}
  else drag={kind:'pan',id:e.pointerId,x:e.clientX,y:e.clientY,cx:camera.x,cy:camera.y};
  e.preventDefault();try{svg.setPointerCapture(e.pointerId)}catch{}});
 svg.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;
  if(drag.kind==='pan'){camera.x=drag.cx+e.clientX-drag.x;camera.y=drag.cy+e.clientY-drag.y;draw()}
  else move(world(e));});
 const release=e=>{if(drag&&drag.id===e.pointerId){if(drag.kind==='ball'&&e.type==='pointerup')prepareCenterAudio();drag=null;save()}};
 svg.addEventListener('pointerup',release);svg.addEventListener('pointercancel',release);
 svg.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.1:1/1.1)},{passive:false});
 if('ResizeObserver' in window)new ResizeObserver(adjustStage).observe(stage);
 document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement!==page&&pseudoFullscreen)exitOverlayFullscreen();updateFullscreenButton();requestAnimationFrame(adjustStage)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pseudoFullscreen){e.preventDefault();exitOverlayFullscreen()}});
 window.addEventListener('resize',()=>requestAnimationFrame(adjustStage));
 tab.addEventListener('click',()=>{$$('.tab').forEach(x=>x.classList.toggle('active',x===tab));$$('.page').forEach(x=>x.classList.toggle('active',x===page));requestAnimationFrame(()=>{refresh();adjustStage();window.scrollTo(0,0)})});
 const openHash=()=>{if(location.hash==='#synapse')tab.click()};window.addEventListener('hashchange',openHash);openHash();
 window.addEventListener('storage',e=>{if(e.key===MISSION_STORE){loadMissions();if(page.classList.contains('active')){const n=nodes.get(chosen);if(n&&!panel.hidden&&$('[data-missions]',panel))inspect(n);else draw()}}if(e.key===SOURCE&&page.classList.contains('active'))refresh()});
 msg('Ouvre Synapse pour explorer ta carte.');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();