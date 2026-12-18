'use strict';
// Shared by the editor, headset and Software bubble. Never write Academy
// scores, cloud credentials, travel points or personal map nodes.
const MissionCore=(()=>{
  const steps=[
    ['Besoins',10],['Architecture',15],['Développement',30],
    ['Tests et débogage',20],['Revue de code',10],['Documentation',5],
    ['Gestion de versions',10],['Build',10],['Intégration continue',15],
    ['Déploiement local',15],['Surveillance',10]
  ];
  const medals={
    toggle:['Souci du détail','Luc 16:10','Traduire le bouton VR'],
    zoom:['Discernement','Proverbes 14:15','Limiter le zoom'],
    access:['Prévenance','Philippiens 2:4','Faciliter la navigation']
  };
  const role=i=>i<6?'Software Engineering':'DevOps Engineering';
  function scope(){
    const auth=JSON.parse(localStorage.getItem('sb-wuhbalxjpcfemsxdnggp-auth-token'));
    const id=auth?.user?.id;
    return 'synapse-software-desk-v1:'+(typeof id==='string'&&id&&!auth.user.is_anonymous?id:'local');
  }
  function collection(book){
    const cards=[];
    for(const [id,[name,ref,title]] of Object.entries(medals)){
      const date=book?.awards?.[id];
      if(typeof date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(date))continue;
      cards.push({name,title:title+' · Bureau local',ref,date:date.split('-').reverse().join('/'),xp:100});
    }
    return {cards,total:cards.length*100};
  }
  function summary(){
    try{return collection(JSON.parse(localStorage.getItem(scope())))}
    catch{return collection(null)}
  }
  function fresh(id,extra=[]){
    return {id,log:[],extra,clock:null,errors:0,version:'',bundle:'',live:''};
  }
  const budget=r=>(steps[r.log.length][1]+(r.extra.includes(r.log.length)?5:0))*60000;
  function remaining(r,now){
    if(r.log.length===steps.length)return 0;
    const c=r.clock;
    if(!c)return budget(r);
    return Math.max(0,c.end===null?c.left:c.end-now);
  }
  function toggle(r,now){
    const left=remaining(r,now);
    if(!r.clock)r.clock={end:now+left,limit:left};
    else if(!left){
      r.clock.limit+=300000;
      r.clock.end=now+300000;
    }else if(r.clock.end===null)r.clock.end=now+left;
    else Object.assign(r.clock,{end:null,left});
  }
  const running=(r,now)=>!!r.clock&&r.clock.end!==null&&remaining(r,now)>0;
  function finish(r,now,evidence){
    if(!running(r,now))return false;
    const used=r.clock.limit-remaining(r,now);
    r.log.push({used:Math.max(0,used),errors:r.errors,evidence});
    r.clock=null;r.errors=0;
    return true;
  }
  function adapt(r){
    // Give another five minutes on the next, harder cycle where needed.
    return r.log.flatMap(({used,errors},i)=>errors>0||used>=steps[i][1]*54000?[i]:[]);
  }
  function clock(ms){
    const sec=Math.max(0,Math.ceil(ms/1000));
    return [Math.floor(sec/60),sec%60].map(v=>String(v).padStart(2,'0')).join(':');
  }
  return {steps,role,medals,scope,collection,summary,fresh,budget,remaining,toggle,running,finish,adapt,clock};
})();
if(typeof module!=='undefined')module.exports=MissionCore;
