'use strict';
// The private collection is projected from Academy records, never from the
// travel score or the list of locked milestones. No records in the bundle.
function synRewardCollection(rows,score){
 const names=new Map([['Self-control','Maîtrise de soi'],['Determination','Détermination'],['Courage','Courage d’agir']]);
 const unique=new Map();
 for(const r of rows){
  if(!r.reward_key.trim()||unique.has(r.reward_key))continue;
  const line=r.verse.trim();
  const parts=/^(.+?\d+:\d+(?:[–-]\d+)?)\s*(?:\(([^)]+)\))?\s*:?\s*[«“"]?\s*(.*?)\s*[»”"]?$/u.exec(line);
  const date=/^([0-9]{4})-(\d\d)-(\d\d)$/.exec(r.earned_on);
  unique.set(r.reward_key,{
   name:names.get(r.quality)||r.quality||r.title,
   title:r.title,date:date?date[3]+'/'+date[2]+'/'+date[1]:r.earned_on,
   xp:score([r]).total,ref:parts?.[1]||line||'Verset à compléter',
   edition:parts?.[2]||'',quote:parts?.[3]||''
  });
 }
 const cards=[...unique.values()];
 return {cards,total:cards.reduce((sum,c)=>sum+c.xp,0)};
}

function synVrShelf({panel,mirror,account,allowed,update}){
 let session=null,active=null,request=null,collection=null,index=-1;
 const el=synMinimalEl;
 const button=(p,label,fn,cls)=>{
  const b=synMinimalButton(p,label,fn);b.className=cls;return b;
 };
 function clear(){
  if(!active)return;
  request?.abort();request=null;
  if(panel.contains(active)){panel.replaceChildren();panel.hidden=true}
  mirror.replaceChildren();mirror.hidden=true;
  active=session=collection=null;index=-1;
 }
 function valid(){
  return !!active&&!panel.hidden&&panel.contains(active)&&allowed()&&session===academyRewardSession();
 }
 function check(){
  if(!active||valid())return;
  clear();update();
 }
 function paint(){
  panel.scrollTop=0;update();
 }
 function heading(label,value){
  active.replaceChildren();
  const row=el('div',null,active,'sv-award-head');
  el('strong',label,row);
  if(value)el('b',value,row,'sv-award-xp');
 }
 function info(text,login){
  heading('🏆 Trophées Software');
  el('div',text,active,'sv-award-info').setAttribute('role','status');
  const nav=el('div',null,active,'sv-award-nav');
  if(login)button(nav,'Se connecter',account,'sv-reward-main');
  button(nav,'Actualiser',open,'sv-reward-link');paint();
 }
 function list(){
  if(!valid()||!collection)return check();
  index=-1;
  const {cards,total}=collection;
  heading('🏆 '+cards.length+' trophée'+(cards.length===1?'':'s'),total?total+' XP techniques':'');
  const rows=el('div',null,active,'sv-award-list');
  cards.forEach((c,i)=>{
   const b=button(rows,'',()=>show(i),'sv-award-row');
   el('strong',c.name,b);
   el('span',c.ref,b);
   if(c.xp)el('b','+'+c.xp+' XP',b);
  });
  const footer=el('div',null,active,'sv-award-foot');
  if(!session)button(footer,'Connexion Cloud',account,'sv-reward-link');
  else el('span','Ma collection',footer);
  button(footer,'Actualiser',open,'sv-reward-link');paint();
 }
 function show(i){
  if(!valid()||!collection)return check();
  const cards=collection.cards;
  index=(i+cards.length)%cards.length;
  const card=cards[index];
  heading(card.name,card.xp?'+'+card.xp+' XP':'');
  const nav=el('div',null,active,'sv-award-nav');
  button(nav,'‹',()=>show(index-1),'sv-reward-link').setAttribute('aria-label','Trophée précédent');
  button(nav,'Tous · '+(index+1)+' / '+cards.length,list,'sv-reward-main');
  button(nav,'›',()=>show(index+1),'sv-reward-link').setAttribute('aria-label','Trophée suivant');
  const note=el('div',null,active,'sv-award-verse');
  el('strong',card.ref,note);
  if(card.edition)el('small',card.edition,note);
  if(card.quote)el('div','« '+card.quote+' »',note);
  el('div',card.title+' · '+card.date,active,'sv-award-caption');paint();
 }
 function withLocal(cloud){
  const local=ProjectCore.summary();
  return {cards:[...local.cards,...cloud.cards],total:local.total+cloud.total};
 }
 async function open(){
  clear();
  if(!allowed())return;
  active=el('section',null,null,'sv-awards');
  active.setAttribute('aria-label','Trophées Software');
  panel.replaceChildren(active);panel.hidden=false;
  session=academyRewardSession();
  collection=ProjectCore.summary();
  if(!session&&collection.cards.length)return list();
  if(!session)return info('Connecte-toi à Synapse Cloud pour voir tes trophées, tes versets et tes XP.',true);
  heading('🏆 Trophées Software');
  el('div','Chargement des trophées…',active,'sv-award-info');paint();
  const req=request=new AbortController();
  const current=()=>request===req&&valid();
  const timer=setTimeout(()=>req.abort(),14000);
  try{
   const rows=await academyReadPrivateRewards(session,current,req.signal);
   if(!current())return check();
   collection=withLocal(synRewardCollection(rows,trophyXP));
   if(!collection.cards.length)return info('Aucun trophée enregistré sur ce compte.',false);
   list();
  }catch{
   if(current()&&collection?.cards.length){list();el('div','Trophées cloud indisponibles.',active);paint()}
   else if(current())info('Impossible de charger tes trophées. Vérifie ta connexion à Synapse Cloud.',true);
   else check();
  }finally{clearTimeout(timer)}
 }
 function hear(q){
  if(!valid()||!collection?.cards.length)return false;
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’'-]/g,' ');
  const name=normalize(q.replace(/^(?:ouvre |lis )(?:le trophee )?/,''));
  const match=collection.cards.findIndex(c=>normalize(c.name)===name);
  if(match>=0)show(match);
  else if(/^(?:trophee |verset )?suivant$/.test(q))show(index+1);
  else if(/^(?:trophee |verset )?precedent$/.test(q))show(index<0?-1:index-1);
  else if(q==='tous'||q==='liste des trophees')list();
  else return false;
  return true;
 }
 return {open,clear,check,hear,get visible(){return !!active}};
}
if(typeof module!=='undefined'&&module.exports)module.exports={synRewardCollection};
