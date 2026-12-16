/* Synapse archives: a reversible view filter. Never delete or rewrite the source tree, missions, skills or trophies. */
(()=>{
'use strict';
const KEY='second-brain-synapse-archives-v1',SOURCE='second-brain-current',MISSIONS='second-brain-synapse-missions-v1',SKILLS='second-brain-synapse-skills-v1';
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
function parse(raw){
 if(raw===null)return [];
 const p=JSON.parse(raw);
 if(!obj(p)||p.version!==1||!Array.isArray(p.records)||!p.records.every(r=>obj(r)&&typeof r.id==='string'&&r.id.length>0&&typeof r.title==='string'&&typeof r.archivedAt==='string'&&Number.isFinite(Date.parse(r.archivedAt))&&(r.restoredAt===null||typeof r.restoredAt==='string')&&Array.isArray(r.branch)&&r.branch.every(n=>obj(n)&&typeof n.id==='string'&&typeof n.title==='string'&&typeof n.body==='string')))throw Error('Historique illisible');
 return p.records;
}
const activeIds=records=>new Set(records.filter(r=>r.restoredAt===null).map(r=>r.id));
function filterGraph(graph,ids){
 const hidden=new Set(graph.nodes.filter(n=>!n.center&&n.sourceId!=null&&ids.has(String(n.sourceId))).map(n=>n.id));
 let changed=true;
 while(changed){changed=false;for(const e of graph.edges)if(hidden.has(e.a)&&!hidden.has(e.b)){hidden.add(e.b);changed=true}}
 return {...graph,nodes:graph.nodes.filter(n=>!hidden.has(n.id)),edges:graph.edges.filter(e=>!hidden.has(e.a)&&!hidden.has(e.b))};
}
function hiddenTreeIds(tree,ids){
 const hidden=new Set();
 function visit(n,inherited,depth){
  if(!obj(n)||depth>45)return;
  const id=n.id==null?'':String(n.id),hide=inherited||ids.has(id);
  if(hide&&id)hidden.add(id);
  if(Array.isArray(n.children))for(const child of n.children)visit(child,hide,depth+1);
 }
 for(const child of Array.isArray(tree?.children)?tree.children:[])visit(child,false,0);
 return hidden;
}
function branchOf(tree,id){
 let found=null;
 function visit(n,depth){
  if(found||!obj(n)||depth>45)return;
  if(n.id!=null&&String(n.id)===id){found=n;return}
  for(const c of Array.isArray(n.children)?n.children:[])visit(c,depth+1);
 }
 for(const c of Array.isArray(tree?.children)?tree.children:[])visit(c,0);
 const branch=[];
 function snapshot(n,depth){
  if(!obj(n)||depth>45||branch.length>=400)return;
  if(n.id!=null)branch.push({id:String(n.id),title:String(n.title||'Idée'),body:String(n.body||'')});
  for(const c of Array.isArray(n.children)?n.children:[])snapshot(c,depth+1);
 }
 if(found)snapshot(found,0);
 return branch;
}
function restore(records,id,now){return records.map(r=>r.id===id&&r.restoredAt===null?{...r,restoredAt:now}:r)}
if(typeof module==='object'&&module.exports){module.exports={parse,activeIds,filterGraph,hiddenTreeIds,branchOf,restore};return}
function get(){try{return parse(localStorage.getItem(KEY))}catch{return null}}
function read(key){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}
function blocked(){try{return Boolean(window.SecondBrainCloudV52?.hasOtherAccountData?.()||window.SecondBrainCloudV52?.isRestorePending?.())}catch{return true}}
function save(records){if(blocked())throw Error('Vérifie le compte et la restauration avant de modifier les archives.');localStorage.setItem(KEY,JSON.stringify({version:1,records}))}
function el(tag,text,parent){const n=document.createElement(tag);if(text!==null)n.textContent=text;if(parent)parent.append(n);return n}
function btn(parent,label,fn){const b=el('button',label,parent);b.type='button';b.onclick=fn;return b}
function date(value){const d=new Date(value);return Number.isFinite(d.getTime())?d.toLocaleString('fr-CA'):'Date inconnue'}
function notice(message){window.alert(message)}
function archive(n){
 if(!n||n.center)return;
 if(n.sourceId==null){notice('Cette bulle ne possède pas d’identifiant sauvegardé. Rien n’a été modifié.');return}
 const id=String(n.sourceId),records=get(),tree=read(SOURCE)?.tree;
 if(blocked()||records===null){notice('Archives indisponibles : vérifie tes données et ton compte.');return}
 if(activeIds(records).has(id))return;
 const branch=branchOf(tree,id);
 if(!branch.length){notice('Cette bulle ne figure pas dans la carte sauvegardée. Rien n’a été modifié.');return}
 const extra=branch.length-1;
 if(!window.confirm('Archiver « '+n.label+' »'+(extra?' et ses '+extra+' sous-bulle(s)':'')+' ? La branche sera masquée uniquement dans Synapse. Les données, missions, notes et trophées seront conservés. Tu pourras la réactiver.'))return;
 try{
  save(records.concat({id,title:String(n.label),archivedAt:new Date().toISOString(),restoredAt:null,branch}));
  window.SynapseArchiveBridge?.refresh();
  window.SynapseArchiveBridge?.history();
 }catch(e){notice(e.message||'Archivage impossible. Aucune suppression effectuée.')}
}
function renderButton(panel,n){
 if(!n||n.center)return;
 const b=btn(panel,'📦 Archiver',()=>archive(n));
 b.title='Objectif atteint : masquer cette bulle sans supprimer ses données';
 b.style.cssText='border-color:#d5b16f;background:#3b3426;color:#ffe5b1;font-weight:800';
}
function choose(panel,nodes,close){
 const top=btn(panel,'✕ Fermer',close);top.className='syn-panel-close';
 el('h3','Archiver un objectif atteint',panel);
 el('p','Choisis la bulle à masquer. Aucune donnée ne sera supprimée.',panel);
 if(blocked()){el('p','Vérifie ton compte ou la restauration avant de modifier tes archives.',panel);return}
 const active=nodes.filter(n=>!n.center&&n.sourceId!=null);
 if(!active.length){el('p','Aucune bulle active à archiver.',panel);return}
 const search=el('input',null,panel);search.type='search';search.placeholder='Rechercher une bulle';search.setAttribute('aria-label','Rechercher une bulle');
 const list=el('div',null,panel);
 function drawList(){list.replaceChildren();const term=search.value.trim().toLocaleLowerCase();for(const n of active.filter(n=>String(n.label).toLocaleLowerCase().includes(term))){const b=btn(list,'📦 '+n.label,()=>archive(n));b.style.cssText='display:block;text-align:left;width:100%;margin:5px 0;white-space:normal'}}
 search.addEventListener('input',drawList);drawList();
}
function history(panel,close){
 panel.dataset.synArchiveHistory='1';
 const top=btn(panel,'✕ Fermer',close);top.className='syn-panel-close';
 el('h3','Historique des objectifs',panel);
 el('p','Les branches archivées sont masquées dans Synapse, sans supprimer la carte ni les acquis. Les objectifs atteints sont déclarés par toi.',panel);
 if(blocked()){el('p','Restaure tes données ou reconnecte le compte propriétaire pour voir cet historique.',panel);return}
 const records=get();
 if(records===null){el('p','Historique illisible. Aucun changement ne sera effectué.',panel);return}
 const active=activeIds(records),m=read(MISSIONS),s=read(SKILLS);
 el('p',active.size+' branche(s) archivée(s) · '+records.length+' archivage(s) dans l’historique',panel);
 if(!records.length){el('p','Aucune archive. Ouvre une bulle et choisis « Objectif atteint · Archiver ».',panel);return}
 const entries=records.slice().reverse();
 for(const record of entries){
  const box=el('details',null,panel);box.style.cssText='border:1px solid #6a806f;padding:9px;border-radius:10px;margin:9px 0;overflow-wrap:anywhere';
  box.open=record.restoredAt===null;
  el('summary',(record.restoredAt===null?'📦 Archivé · ':'↩ Réactivé · ')+record.title,box);
  el('p','Archivé le '+date(record.archivedAt)+(record.restoredAt?' · Réactivé le '+date(record.restoredAt):''),box);
  el('p',record.branch.length+' bulle(s) conservée(s). Les notes ci-dessous correspondent à l’archivage ; la progression est lue dans les données actuelles.',box);
  for(const n of record.branch){
   const item=el('details',null,box);item.style.cssText='border-top:1px solid #46566d;padding:7px 0';
   const ml=Array.isArray(m?.['b:'+n.id])?m['b:'+n.id].filter(obj):[],sl=Array.isArray(s?.['b:'+n.id])?s['b:'+n.id].filter(obj):[];
   el('summary',n.title+' · '+ml.filter(x=>x.done===true).length+'/'+ml.length+' missions',item);
   if(n.body)el('p',n.body,item);
   for(const mission of ml){el('p',(mission.done===true?'✓ ':'○ ')+String(mission.title||'Mission')+(mission.evidence?' — '+String(mission.evidence):''),item)}
   for(const skill of sl){const attempts=Array.isArray(skill.attempts)?skill.attempts:[];el('p','Compétence : '+String(skill.title||'')+' · '+attempts.filter(a=>a?.result==='passed'&&!a.review).length+' validation(s)',item)}
  }
  if(record.restoredAt===null)btn(box,'↩ Réactiver cette branche',()=>{
   const latest=get();if(latest===null||blocked()){notice('Historique indisponible. Rien n’a été modifié.');return}
   if(!activeIds(latest).has(record.id))return;
   if(!window.confirm('Réactiver « '+record.title+' » dans Synapse ? Les sous-bulles archivées séparément le resteront.'))return;
   try{save(restore(latest,record.id,new Date().toISOString()));window.SynapseArchiveBridge?.refresh();window.SynapseArchiveBridge?.history()}catch(e){notice(e.message||'Réactivation impossible.')}
  });
 }
}
function open(){
 const tab=document.querySelector('.tab[data-page="synapse"]');
 if(tab&&!tab.classList.contains('active')){tab.click();requestAnimationFrame(()=>window.SynapseArchiveBridge?.history())}
 else window.SynapseArchiveBridge?.history();
}
window.SynapseArchive={
 filter:g=>filterGraph(g,activeIds(get()||[])),
 hiddenTree:tree=>hiddenTreeIds(tree,activeIds(get()||[])),
 button:renderButton,choose,history,open
};
window.addEventListener('storage',e=>{if((e.key===KEY||e.key===null)&&!blocked()&&document.querySelector('#page-synapse.active'))window.SynapseArchiveBridge?.refresh()});
})();