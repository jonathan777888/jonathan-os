// XP measures documented applications between practical activities only.
// A source (including personal convictions) is never scored.
const influenceNames={map:'Carte',review:'Bilan du jour',memory:'Mémoire',tasks:'Tâches',schedule:'Emploi du temps',
  learning:'Apprentissage',kaizen:'Kaizen',synapse:'Synapse',reflection:'Agent IA',projects:'Mes projets',
  ece:'Formation ECE',field:'Open World',farm:'Smart Farm',career:'Carrière',evidence:'Expérience',
  agri:'AgriPilot',finance:'Finances',psychology:'Psychologie',backup:'Sauvegardes'};
const influenceSources={personal:'Décision personnelle',faith:'Jéhovah · conviction personnelle',chat:'Échange ChatGPT',...influenceNames};
const proofTypes={resultat:'Résultat observé',mesure:'Mesure / contrôle',exercice:'Exercice réalisé',livrable:'Livrable terminé',action:'Action réalisée et vérifiée'};
const ranks=['Éveil','Activation','Progression','Maîtrise','Légendaire'];
const xpThresholds=[0,25,75,150,250];
const own=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
function localDay(at){const d=new Date(at);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function normalizeProof(raw,now=Date.now()){
  if(!raw||typeof raw!=='object'||!own(influenceNames,raw.to)||!own(influenceSources,raw.from)||raw.from===raw.to||
    !own(proofTypes,raw.kind)||!Number.isSafeInteger(raw.at)||raw.at<1||raw.at>now||
    typeof raw.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(raw.date)||
    typeof raw.note!=='string')return null;
  const note=raw.note.trim();
  if(note.length<12||note.length>180||!/[\p{L}\p{N}]/u.test(note))return null;
  // The persisted calendar date is fixed at entry time so travel does not change XP.
  const delta=Math.abs(Date.parse(raw.date+'T00:00:00Z')-raw.at);
  if(!Number.isFinite(delta)||delta>40*3600000)return null;
  return {from:raw.from,to:raw.to,kind:raw.kind,at:raw.at,date:raw.date,note};
}
function proofKey(p){return p.to+'|'+p.date}
function decodeInfluence(raw,now=Date.now()){
  if(raw===null)return [];
  const parsed=JSON.parse(raw);
  if(parsed?.version!==1||!Array.isArray(parsed.proofs)||parsed.proofs.length>10000)throw Error('Format');
  const seen=new Set();
  return parsed.proofs.map(p=>{
    const v=normalizeProof(p,now);
    if(!v||seen.has(proofKey(v)))throw Error('Preuve invalide ou doublon');
    seen.add(proofKey(v));return v;
  }).sort((a,b)=>b.at-a.at);
}
function addInfluence(proofs,draft,now=Date.now()){
  const proof=normalizeProof({...draft,at:now,date:localDay(now)},now);
  if(!proof)throw Error('Décris un résultat concret en 12 à 180 caractères et choisis deux activités distinctes.');
  if(proofs.some(p=>proofKey(p)===proofKey(proof)))throw Error('Une preuve est déjà comptabilisée pour cette activité aujourd’hui.');
  if(proofs.length>=10000)throw Error('Limite du registre atteinte.');
  return [proof,...proofs];
}
function influenceStats(proofs,to,from=''){
  if(!own(influenceNames,to))return null;
  const valid=proofs.filter(p=>p.to===to&&(!from||p.from===from));
  const days=new Set(valid.map(p=>p.date)).size;
  const sources=new Set(valid.map(p=>p.from)).size;
  const xp=days*25;
  let rank=xp>=150?4:xp>=75?3:xp>=25?2:1;
  // Legendary marks application sustained across multiple distinct activities.
  if(xp>=250&&sources>=2)rank=5;
  return {xp,days,sources,rank,label:ranks[rank-1],next:rank===5?null:xpThresholds[rank],diversity:rank===4&&xp>=250,proofs:valid};
}
// A separate estimate of practical decisions. Untagged historical hypotheses
// and neutral observations cannot change the level or XP.
const potentialLabels=['À réorienter','À clarifier','Équilibre','Favorable','Élan confirmé'];
const potentialWindow=7*86400000;
function effectDirection(value){
  if(typeof value!=='string'||value.length>500)return {direction:0,text:''};
  const m=/^\[([+0-])\] (\S[\s\S]*)$/.exec(value);
  return m?{direction:m[1]==='+'?1:m[1]==='-'?-1:0,text:m[2]}:{direction:0,text:value};
}
// A possible reach is independent from the direction of a decision, from
// earned XP and from spiritual practice. Never infer a number from prose.
const impactDomains={
  psychologie:['psychology','Psychologie'],confiance:['psychology','Confiance en soi'],
  relations:['review','Relations humaines'],discipline:['kaizen','Discipline personnelle'],
  travail:['career','Vie professionnelle']
};
const impactLabel=({key,to})=>key==='impact'?influenceNames[to]:impactDomains[key][1];
function reflectionEffect(to,value){
  const parsed=effectDirection(value),plain={...parsed,levels:[]};
  if(!own(influenceNames,to)||!parsed.text||parsed.text===value)return plain;
  const match=/^\[([a-z]+=[1-5](?:,[a-z]+=[1-5])?)\] (\S[\s\S]*)$/.exec(parsed.text);
  if(!match)return plain;
  const levels=[];
  for(const pair of match[1].split(',')){
    const [key,n]=pair.split('=');
    if(key==='impact'){
      if(Object.values(impactDomains).some(([block])=>block===to))return plain;
    }else if(!own(impactDomains,key)||impactDomains[key][0]!==to)return plain;
    if(levels.some(item=>item.key===key))return plain;
    levels.push({key,to,rank:Number(n)});
  }
  return {direction:parsed.direction,text:match[2],levels};
}
function thoughtLevels(rows,now=Date.now()){
  const groups=[];
  for(const row of rows){
    const at=typeof row?.spoken==='string'?Date.parse(row.spoken):NaN;
    if(!Number.isFinite(at)||at>now||at<=now-potentialWindow||!row.effects||
      typeof row.effects!=='object'||Array.isArray(row.effects))continue;
    const levels=Object.entries(row.effects).flatMap(([to,effect])=>reflectionEffect(to,effect).levels);
    if(!levels.length)continue;
    levels.sort((a,b)=>b.rank-a.rank||impactLabel(a).localeCompare(impactLabel(b),'fr'));
    groups.push({at,levels});
  }
  return groups.sort((a,b)=>b.at-a.at);
}
function potentialEvents(rows,now=Date.now()){
  const events=[];
  for(const row of rows){
    const at=Date.parse(row?.spoken);
    if(!Number.isFinite(at)||at>now||at<=now-potentialWindow||!row.effects||
      typeof row.effects!=='object'||Array.isArray(row.effects))continue;
    for(const [to,effect] of Object.entries(row.effects)){
      if(!own(influenceNames,to))continue;
      const {direction}=effectDirection(effect);
      if(direction)events.push({to,at,direction});
    }
  }
  return events;
}
function potentialStats(events,to,now=Date.now()){
  if(!own(influenceNames,to))return null;
  const days=new Map();
  for(const e of events){
    if(e.to!==to||!Number.isFinite(e.at)||e.at>now||e.at<=now-potentialWindow||
      (e.direction!==1&&e.direction!==-1))continue;
    const day=new Date(e.at).toISOString().slice(0,10);
    const prior=days.get(day);
    if(!prior||e.at>prior.at)days.set(day,e);
    else if(e.at===prior.at&&e.direction!==prior.direction)days.set(day,{at:e.at,direction:0});
  }
  const list=[...days.values()].filter(e=>e.direction);
  const up=list.filter(e=>e.direction===1).length,down=list.length-up;
  const rank=Math.max(1,Math.min(5,3+up-down));
  const last=list.sort((a,b)=>b.at-a.at)[0]||null;
  return {rank,label:potentialLabels[rank-1],up,down,last};
}
if(typeof module==='object'&&module.exports)module.exports={influenceNames,influenceSources,proofTypes,ranks,xpThresholds,localDay,proofKey,normalizeProof,decodeInfluence,addInfluence,influenceStats,effectDirection,potentialEvents,potentialStats,potentialWindow,impactLabel,reflectionEffect,thoughtLevels};
