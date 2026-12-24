'use strict';
// Same stage order and field identifiers as the AgriPilot strategic JSON export.
const stages=[
 ['Bilan & projet','Quelle décision attends-tu de ce projet, pour quelle production et à quelle échéance ?','project horizon parcours passions bienetre competences priorites objectifperso'],
 ['Mission, vision et valeurs','À qui veux-tu rendre service et quel engagement souhaites-tu tenir ?','vision mission valeurs culture impact'],
 ['Modèle responsable · MMAR','Qui achète, pour quelle raison et à travers quel canal ? Quels coûts en dépendent ?','proposition segments beneficiaires relations canaux parties activites ressources gouvernance couts revenus positifs negatifs'],
 ['Analyse interne','Quelle ressource limite le projet en ce moment ? Sur quelle mesure te fondes-tu ?','fina physique rh intangibles activites2 distinction','skills'],
 ['PESTEL & Porter','Quel facteur externe ou quel acteur change ton pouvoir de négociation ? Note une source datée.','pol eco soc tech env legal rival entrant substit client fourn sources'],
 ['FFOM croisée','Quelle force peux-tu mobiliser face à une menace précise ?','forces faiblesses opportunites menaces fo fm wo wm'],
 ['Enjeux et orientations','Quel enjeu a le plus grand impact, et quel effort demande-t-il ?','', 'issues'],
 ['Objectifs SMART','Quelle mesure de départ, quelle cible et quelle date permettront de juger le résultat ?','','goals'],
 ['Développement sur cinq ans','Quels moyens humains et matériels prévoir chaque année ? Quel budget faudrait-il valider ?','','years personalbudget'],
 ['Plan d’action','Quelle tâche concrète faut-il confier à qui, pour quelle date et avec quels moyens ?','','actions'],
 ['Indicateurs et PDCA','Quel écart entre la cible et le résultat justifie une correction au prochain cycle ?','accompli change appris ajuster','kpis'],
 ['Réseau et validation','Qui doit confirmer tes hypothèses ? Quelle objection pourrait changer la décision ?','changeplan validation feedback','contacts risks']
];
const labels={
 project:'Projet',horizon:'Horizon',parcours:'Parcours',passions:'Intérêts',bienetre:'Bien-être',competences:'Compétences',priorites:'Priorités',objectifperso:'Objectif',vision:'Vision',mission:'Mission',valeurs:'Valeurs',culture:'Culture',impact:'Impact',
 proposition:'Offre',segments:'Segments',beneficiaires:'Bénéficiaires',relations:'Relations',canaux:'Canaux',parties:'Parties prenantes',activites:'Activités',ressources:'Ressources',gouvernance:'Gouvernance',couts:'Coûts',revenus:'Revenus',positifs:'Impacts positifs',negatifs:'Impacts négatifs',
 fina:'Finances',physique:'Infrastructures',rh:'Équipe',intangibles:'Actifs intangibles',activites2:'Activités',distinction:'Différenciation',pol:'Politique',eco:'Économie',soc:'Société',tech:'Technologie',env:'Environnement',legal:'Droit',rival:'Rivalité',entrant:'Nouveaux entrants',substit:'Substituts',client:'Clients',fourn:'Fournisseurs',sources:'Sources',
 forces:'Forces',faiblesses:'Faiblesses',opportunites:'Opportunités',menaces:'Menaces',fo:'Forces et opportunités',fm:'Forces et menaces',wo:'Faiblesses et opportunités',wm:'Faiblesses et menaces',accompli:'Acquis',change:'Changements',appris:'Leçons',ajuster:'Ajustements',changeplan:'Conduite du changement',validation:'Validation',feedback:'Retour',
 skill:'Compétence',now:'Actuel',need:'Besoin',gap:'Écart',act:'Action',issue:'Enjeu',evidence:'Preuve',direction:'Orientation',effort:'Effort',priority:'Priorité',axis:'Axe',objective:'Objectif',base:'Départ',target:'Cible',date:'Date',criteria:'Critère',year:'Année',goal:'Objectif',human:'Équipe',physical:'Matériel',budget:'Budget',risks:'Risques',income:'Revenu',fixed:'Fixes',variable:'Variables',savings:'Épargne',balance:'Solde',deliver:'Livrable',owner:'Responsable',partners:'Partenaires',start:'Début',end:'Fin',kpi:'Indicateur',status:'État',metric:'Mesure',current:'Actuel',yellow:'Vigilance',red:'Alerte',frequency:'Fréquence',source:'Source',signal:'Signal',name:'Nom',role:'Rôle',relationship:'Lien',last:'Dernier échange',next:'Prochaine action',risk:'Risque',prob:'Probabilité',imp:'Impact',prevent:'Prévention',plan:'Plan de secours'
};
const tools=[
 ['priority1 priority2 priority3','Priorité 1|Priorité 2|Priorité 3'],null,['market','Marché'],['resources team','Ressources|Équipe'],
 ['pestelP pestelE pestelS pestelT pestelEnv pestelL porterR porterN porterS porterC porterF','Politique|Économie|Société|Technologie|Environnement|Droit|Rivalité|Entrants|Substituts|Clients|Fournisseurs'],
 ['swotF swotW swotO swotT','Forces|Faiblesses|Opportunités|Menaces'],['issue orientation','Enjeu|Orientation'],null,null,
 ['action owner partners actionBudget actionStart actionEnd actionKpi actionTarget','Action|Responsable|Partenaires|Budget|Début|Fin|Indicateur|Cible'],
 ['kpiName green yellow red freq dataSource','Indicateur|Vert|Jaune|Rouge|Fréquence|Source'],['riskName prevention planB','Risque|Prévention|Plan B']
];
const groups=[
 ['Production par cycle',[['plants','Plants','unités'],['yield','Rendement','kg / plant'],['loss','Pertes','%'],['price','Prix de vente','/ kg']]],
 ['Budget du cycle',[['variable','Charges variables'],['fixed','Charges fixes'],['dep','Amortissement']]],
 ['Remboursement annuel',[['gross','Marge brute annuelle (AgriPilot)'],['imlt','Intérêts à moyen et long terme'],['withdraw','Prélèvements'],['principal','Capital remboursé']]]
];
const keys=groups.flatMap(g=>g[1].map(f=>f[0]));
const metrics={kg:'Production vendable',sales:'Ventes estimées',margin:'Marge sur charges variables',result:'Résultat du cycle',floor:'Prix d’équilibre par kg',cdr:'Capacité de remboursement',debt:'Annuités',residual:'Solde résiduel annuel'};
function numeric(k,val){
 if(val==null||String(val).trim()==='')return null;
 const s=String(val).trim().replace(',','.');
 if(!/^-?(?:\d+\.?\d*|\.\d+)$/.test(s))return NaN;
 const v=Number(s);
 return !Number.isFinite(v)||Math.abs(v)>1e12||(v<0&&k!=='gross')||(k==='loss'&&v>100)||(k==='plants'&&!Number.isSafeInteger(v))?NaN:v;
}
function calculate(raw){
 const v=Object.fromEntries(keys.map(k=>[k,numeric(k,raw[k])]));
 const errors=keys.filter(k=>Number.isNaN(v[k]));
 function op(args,fn){
  if(!args.every(Number.isFinite))return null;
  const r=fn(...args);if(!Number.isFinite(r)||Math.abs(r)>Number.MAX_SAFE_INTEGER){if(!errors.includes('range'))errors.push('range');return null}
  return r;
 }
 const kg=op([v.plants,v.yield,v.loss],(n,y,l)=>n*y*(100-l)/100);
 const sales=op([kg,v.price],(kg,p)=>kg*p);
 const margin=op([sales,v.variable],(a,b)=>a-b);
 const cost=op([v.variable,v.fixed,v.dep],(a,b,c)=>a+b+c);
 const result=op([sales,cost],(a,b)=>a-b);
 const floor=kg>0?op([cost,kg],(a,b)=>a/b):null;
 const cdr=op([v.gross,v.imlt,v.withdraw],(a,b,c)=>a+b-c);
 const debt=op([v.principal,v.imlt],(a,b)=>a+b);
 const residual=op([cdr,debt],(a,b)=>a-b);
 return {errors,values:{kg,sales,margin,result,floor,cdr,debt,residual}};
}
const fmt=(k,v,c)=>v==null?'—':v.toLocaleString('fr-CA',{maximumFractionDigits:k==='floor'?4:2})+' '+(k==='kg'?'kg':c);
const str=v=>typeof v==='string'||typeof v==='number'?String(v).trim():'';
const object=x=>typeof x==='object'&&x!==null&&!Array.isArray(x);
const blank=(name='Mon projet')=>({name,brief:'',currency:'CAD',numbers:{},notes:stages.map(()=>''),done:stages.map(()=>false),stage:0,chat:[],next:'',due:'',decision:'',source:''});
function parseImport(o){
 if(!object(o))throw Error('Format JSON non reconnu.');
 const strategy=o.v===1&&object(o.fields)&&object(o.tables)&&object(o.done);
 if(!strategy&&!object(o.saved))throw Error('Utilise un export JSON du plan stratégique ou des outils AgriPilot.');
 const p=blank((strategy?str(o.fields.project):'').slice(0,78)||'Import AgriPilot');
 p.source=strategy?'Plan stratégique':'Outils de gestion';
 if(strategy&&Number.isInteger(o.step)&&o.step>=0&&o.step<12)p.stage=o.step;
 p.notes=stages.map((s,i)=>{
  const lines=[];
  const line=(k,v)=>str(v)&&lines.push(k+' — '+str(v));
  if(strategy){
   for(const k of s[2].split(' ').filter(Boolean))line(labels[k]||k,o.fields[k]);
   for(const k of (s[3]||'').split(' ').filter(Boolean)){
    if(!Array.isArray(o.tables[k]))continue;
    for(const r of o.tables[k]){
     if(!object(r))continue;
     const row=Object.keys(r).filter(t=>Object.hasOwn(labels,t)&&str(r[t])).map(t=>labels[t]+' : '+str(r[t]));
     if(row.length)lines.push(row.join(' · '));
    }
   }
   p.done[i]=o.done[i]===true;
  }else if(tools[i]){
   const names=tools[i][1].split('|');tools[i][0].split(' ').forEach((k,j)=>line(names[j],o.saved[k]));
  }
  return lines.join('\n');
 });
 if(!p.notes.some(Boolean)&&!p.done.some(Boolean))throw Error('Aucune donnée stratégique à importer dans ce fichier.');
 if(p.notes.some(v=>v.length>24000)||p.notes.join('').length>160000)throw Error('Plan trop long. Importe un dossier plus court.');
 return p;
}
function contextFor(p){
 const c=calculate(p.numbers);
 return [p.brief.slice(0,370),'Étape : '+stages[p.stage][0],p.notes[p.stage].slice(0,520),...Object.entries(c.values).filter(([,v])=>v!==null).map(([k,v])=>metrics[k]+' : '+fmt(k,v,p.currency)),p.decision.slice(0,200),p.next.slice(0,150)].filter(Boolean).join('\n')
}
if(typeof module!=='undefined'&&module.exports)module.exports={calculate,blank,parseImport,contextFor,stages};
