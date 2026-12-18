'use strict';
// Standalone project records are independent of map coordinates and Academy grades.
const ProjectCore=(()=>{
  const steps=[
    ['Besoins',10,'Qui va utiliser ton projet et quel problème veux-tu résoudre ?'],
    ['Architecture',15,'Quels composants et quelles données te faut-il ?'],
    ['Développement',30,'Quelle petite fonctionnalité peux-tu rendre utilisable maintenant ?'],
    ['Tests et débogage',20,'Quel résultat attends-tu ? Note aussi les cas où ça ne marche pas.'],
    ['Revue de code',10,'Quelle partie du code peux-tu simplifier ou sécuriser ?'],
    ['Documentation',5,'Comment lancer, utiliser et modifier cette version ?'],
    ['Gestion de versions',10,'Note les changements et la référence du commit, si tu en as un.'],
    ['Build',10,'Quel fichier ou paquet as-tu construit ? Note la commande utilisée.'],
    ['Intégration continue',15,'Quels contrôles automatiser à chaque changement ?'],
    ['Déploiement',15,'Où as-tu installé cette version ? Note son adresse et le plan de retour.'],
    ['Surveillance',10,'Quel retour utilisateur ou quelle erreur guidera ta prochaine amélioration ?']
  ];
  const day=(now=new Date())=>[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  function question(p){
    const i=p.index;
    return ['Je travaille sur mon projet « '+p.name+' ».','Mon objectif est de réaliser ceci — '+p.goal,
      p.focus&&p.focus!==p.goal?'Ma priorité est de réaliser ceci — '+p.focus:'',
      'Étape '+role(i)+' · '+steps[i][0]+' · '+p.plan[i].minutes+' min.',
      'Aide-moi à répondre à cette question pour mon projet. '+steps[i][2],
      'Guide-moi en anglais simple. Pose une seule question à la fois et attends mon essai avant de me corriger. Aide-moi ensuite à vérifier mon résultat.'].filter(Boolean).join('\n');
  }
  const role=i=>i<6?'Software Engineering':'DevOps Engineering';
  function account(){
    const auth=JSON.parse(localStorage.getItem('sb-wuhbalxjpcfemsxdnggp-auth-token'));
    const id=auth?.user?.id;
    return typeof id==='string'&&id&&!auth.user.is_anonymous?id:'local';
  }
  const scope=()=>'synapse-workspaces-v1:'+encodeURIComponent(account())+':';
  function records(){
    const prefix=scope(),items=[];
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if(!k?.startsWith(prefix))continue;
      try{
        const p=JSON.parse(localStorage.getItem(k));
        if(k===prefix+p.id&&typeof p.name==='string'&&typeof p.code==='string'&&
          Array.isArray(p.versions)&&p.plan?.length===steps.length&&steps[p.index])items.push(p);
      }catch{/* Leave an unreadable record untouched. */}
    }
    return items.sort((a,b)=>b.updated-a.updated);
  }
  const clock=ms=>{
    const sec=Math.max(0,Math.ceil(ms/1000));
    return [Math.floor(sec/60),sec%60].map(v=>String(v).padStart(2,'0')).join(':');
  };
  const plan=old=>steps.map(([,min],i)=>({minutes:old?.[i].minutes||min,done:false,note:'',spent:0,since:null}));
  function create({id,name,goal,path,code,source=''}){
    return {id,name:name.trim(),goal:goal.trim(),path,code,source,focus:goal.trim(),plan:plan(),index:0,
      outcome:'',learned:'',next:'',expected:'',versions:[],updated:Date.now(),revision:0};
  }
  const elapsed=(s,now)=>s.spent+(s.since===null?0:Math.max(0,Math.min(s.minutes*60000-s.spent,now-s.since)));
  const left=(s,now)=>Math.max(0,s.minutes*60000-elapsed(s,now));
  function pause(s,now){s.spent=elapsed(s,now);s.since=null}
  function toggle(s,now){
    if(!left(s,now)){pause(s,now);s.minutes+=5}
    if(s.since!==null)pause(s,now);else s.since=now;
  }
  function select(p,i,now){
    if(!Number.isInteger(i)||!steps[i])throw Error('Étape inconnue.');
    pause(p.plan[p.index],now);p.index=i;
  }
  function advance(p,now){
    const i=p.index;
    p.plan[i].done=true;
    const next=p.plan.findIndex((s,j)=>j>i&&!s.done);
    const remaining=next<0?p.plan.findIndex(s=>!s.done):next;
    select(p,remaining<0?i:remaining,now);
    return remaining<0;
  }
  function release(p,now,tested){
    if(!p.outcome.trim())throw Error('Décris ce que tu as réalisé pour garder une trace de cette version.');
    if(!p.code.trim())throw Error('Ajoute du contenu au fichier avant de créer une version.');
    pause(p.plan[p.index],now);
    const {code,outcome,learned,next,focus,expected}=p;
    const verified=!!(tested&&expected.trim()&&code!==p.initial&&
      !p.versions.some(v=>v.code===code)&&p.modified);
    p.versions.push({code,outcome,learned,next,focus,expected,verified,tested,when:now,
      steps:p.plan,spent:p.plan.reduce((n,s)=>n+s.spent,0)});
    p.focus=next.trim();p.index=0;p.plan=plan(p.plan);
    p.outcome=p.learned=p.next=p.expected='';p.modified=false;
  }
  const date=ms=>new Date(ms).toLocaleDateString('fr-FR');
  function summarize(items,legacy){
    const cards=[];
    const old={toggle:['Souci du détail','Luc 16:10'],zoom:['Discernement','Proverbes 14:15'],access:['Prévenance','Philippiens 2:4']};
    for(const [key,[name,ref]] of Object.entries(old)){
      const d=legacy?.awards?.[key];
      if(typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d))cards.push({name,ref,title:'Historique du Bureau',date:d.split('-').reverse().join('/'),xp:100});
    }
    let versions=0,verified=0;
    for(const p of items){
      versions+=p.versions.length;
      for(const [i,v] of p.versions.entries()){
        if(!v.verified)continue;
        verified++;
        cards.push({name:'Amélioration vérifiée',ref:'Proverbes 21:5',title:p.name+' · v'+(i+1),date:date(v.when),xp:25});
      }
    }
    return {projects:items.length,versions,verified,cards,total:cards.reduce((a,c)=>a+c.xp,0)};
  }
  function summary(){
    try{return summarize(records(),JSON.parse(localStorage.getItem('synapse-software-desk-v1:'+account())))}
    catch{return summarize([],null)}
  }
  return {day,question,steps,role,scope,records,clock,create,elapsed,left,pause,toggle,select,advance,release,date,summarize,summary};
})();
if(typeof module!=='undefined')module.exports=ProjectCore;
