/* The editor accepts a small expression language with JavaScript semantics.
   Never evaluate input in the host page, which shares Synapse's origin. */
'use strict';
const Lab = (() => {
  const key = 'synapse-vr-lab-v1';
  const points = 25;
  const stages = ['Comprendre','Agir','Maîtriser'];
  const bool = [[false],[true]];
  const pairs = [[false,false],[false,true],[true,false],[true,true]];
  const task = (fn,params,goal,keys,cases,run) => ({fn,vars:params.split(' '),goal,keys:keys.split(' '),cases,run});
  const missions = [
    {
      id:'switch', name:'Le bouton VR', file:'controller.js', skill:'Booléens',
      en:'One tap should switch the display mode.', start:'vrMode',
      ask:'Le mode VR est désactivé. Que renvoie le code actuel après un appui ?', sample:0, options:[true,false],
      why:'La fonction renvoie la valeur reçue. Le bouton laisse donc le mode inchangé.',
      hint:'L’opérateur ! inverse une valeur booléenne. Par exemple, !true vaut false.',
      fix:task('toggleVR','vrMode','Inverse le mode à chaque appui, dans les deux sens. Remplace la valeur après return.', 'true false ! ( )',bool,mode=>!mode),
      solo:task('showMap','inHeadset','Affiche la carte classique uniquement quand le casque est retiré. Renvoie un booléen.', 'true false ! ( )',bool,worn=>!worn),
      reward:['Discernement','Proverbes 14:15','Réfléchis à ce que fait le code avant de le modifier.']
    },
    {
      id:'views', name:'Une ou deux vues', file:'display.js', skill:'Conditions',
      en:'Render one view on a phone and two in a headset.', start:'vrMode ? 1 : 2',
      ask:'Le casque est actif. Combien de vues ce code prépare-t-il ?', sample:1, options:[0,1,2],
      why:'Quand la condition est vraie, JavaScript choisit la valeur située juste après le point d’interrogation.',
      hint:'La forme condition ? A : B choisit A si la condition est vraie et B sinon.',
      fix:task('viewCount','vrMode','Prépare deux vues si le mode VR est actif et une seule sinon.','? : 0 1 2 ( )',bool,on=>on?2:1),
      solo:task('panelCount','compact','Sur le petit écran, affiche un panneau en mode compact et trois dans les autres cas.','? : 1 2 3 ( )',bool,on=>on?1:3),
      reward:['Clarté','1 Corinthiens 14:8','Rends chaque choix compréhensible pour celui qui l’utilise.']
    },
    {
      id:'motion', name:'Déplacer « Moi »', file:'motion.js', skill:'Coordonnées',
      en:'Move the bubble along the horizontal axis.', start:'x - dx',
      ask:'La bulle part de 4 et le mouvement vaut +2. Où ce code la place-t-il ?', sample:0, options:[4,6,2],
      why:'Le code soustrait le mouvement à la position initiale. Un déplacement positif fait donc reculer la bulle.',
      hint:'Un déplacement peut déjà être négatif. Combine-le avec la position de départ en gardant son signe.',
      fix:task('moveX','x dx','Ajoute le déplacement dx à la position x. Vérifie aussi les déplacements vers la gauche.','+ - * 0 1 2 ( )',[[4,2],[5,-3],[3,0],[0,1],[1,7]],(x,d)=>x+d),
      solo:task('moveY','y dy','La manette est deux fois plus sensible. Ajoute à y le double du déplacement vertical dy.','+ - * 0 1 2 ( )',[[1,2],[6,-2],[3,0],[0,4]],(y,d)=>y+2*d),
      reward:['Application','Colossiens 3:23','Apporte le même soin aux petits déplacements qu’aux grands.']
    },
    {
      id:'hit', name:'Sélectionner une bulle', file:'focus.js', skill:'Limites',
      en:'Select a bubble, including its outer edge.', start:'distance < radius',
      ask:'Le pointeur est juste sur le bord, à cinq unités du centre. La sélection réussit-elle ?', sample:0, options:[true,false],
      why:'Le signe < exclut le cas où les deux nombres sont égaux. Le bord reste donc hors de la sélection.',
      hint:'Compare les résultats pour une distance juste inférieure, égale et juste supérieure au rayon.',
      fix:task('canSelect','distance radius','Renvoie true quand le pointeur est dans la bulle ou sur son bord.','< <= > >= === ( )',[[5,5],[2,5],[6,5],[0,0],[9,4]],(d,r)=>d<=r),
      solo:task('canOpen','held delay','Une bulle s’ouvre dès que le temps d’appui held atteint ou dépasse le délai delay.','< <= > >= === ( )',[[2,1],[1,1],[1,2],[0,0]],(h,d)=>h>=d),
      reward:['Précision','Luc 16:10','Teste aussi les cas qui semblent insignifiants.']
    },
    {
      id:'audio', name:'La musique', file:'sound.js', skill:'Logique',
      en:'Respect the mute setting when a bubble is active.', start:'active || muted',
      ask:'La bulle est active et le son est coupé. Quelle valeur le code renvoie-t-il ?', sample:3, options:[false,true],
      why:'Avec ||, une seule valeur vraie suffit. Le bouton muet ne protège donc pas du son.',
      hint:'Avec &&, les deux conditions doivent être vraies. Pense au sens de muted.',
      fix:task('canPlay','active muted','Autorise la musique seulement si la bulle est active et le mode muet désactivé.','&& || ! ( ) true false',pairs,(a,m)=>a&&!m),
      solo:task('showWarning','muted ready','Signale un problème si le son est coupé ou si le morceau n’est pas prêt.','&& || ! ( ) true false',pairs,(m,r)=>m||!r),
      reward:['Écoute','Jacques 1:19','Écoute la demande de la personne qui utilisera ta solution.']
    },
    {
      id:'release', name:'Feu vert pour publier', file:'release.js', skill:'DevOps',
      en:'Only allow a release after all checks pass.', start:'testsOK || buildOK',
      ask:'Les tests ont échoué mais la compilation a réussi. Ce code autorise-t-il la publication ?', sample:1, options:[true,false],
      why:'Le ou logique valide le passage dès qu’un seul contrôle est au vert.',
      hint:'Imagine deux contrôles obligatoires. Vérifie chaque combinaison de réussites et d’échecs.',
      fix:task('canShip','testsOK buildOK','Autorise cette publication simulée seulement si les tests et la compilation ont réussi.','&& || ! ( ) true false',pairs,(a,b)=>a&&b),
      solo:task('canRetry','failed tries','Relance le traitement uniquement après un échec et tant que le nombre d’essais est inférieur à 3.','&& || ! < <= > >= 2 3 ( )',[[true,0],[false,0],[true,2],[true,3],[true,4],[false,2]],(f,n)=>f&&n<3),
      reward:['Vérification','1 Thessaloniciens 5:21','Examine les résultats avant de prendre ta décision.']
    }
  ];

  // The parser also produces a canonical, safe expression for the JS export.
  const levels = [['||'],['&&'],['===','!=='],['<','>','<=','>='],['+','-'],['*','/','%']];
  function compile(source,vars) {
    if(typeof source!=='string'||!source.trim())throw Error('Complète la ligne après return.');
    if(source.length>120)throw Error('Utilise une expression de 120 caractères au maximum.');
    const tokens=source.match(/[a-zA-Z_][a-zA-Z_0-9]*|[0-9]+(?:\.[0-9]+)?|===|!==|&&|\|\||>=|<=|\S/g)||[];
    let at=0;
    const take=s=>tokens[at]===s&&(++at>0);
    const need=s=>{if(!take(s))throw Error('Il manque « '+s+' » dans ton expression.')};
    function primary(){
      if(take('(')){const child=expr();need(')');return child}
      if(take('!')||take('-')){
        const op=tokens[at-1], child=primary();
        return {js:'('+op+' '+child.js+')',run:a=>op==='!'?!child.run(a):-child.run(a)};
      }
      const t=tokens[at++];
      if(!t)throw Error('Il manque une valeur à la fin.');
      const n=vars.indexOf(t);
      if(n>=0)return {js:t,run:a=>a[n]};
      if(t==='true'||t==='false')return {js:t,run:()=>t==='true'};
      if(/^(0|[1-9][0-9]*)(?:\.[0-9]+)?$/.test(t))return {js:t,run:()=>Number(t)};
      throw Error('« '+t+' » est inconnu ici. Vérifie le clavier et les majuscules.');
    }
    function binary(level){
      if(level===levels.length)return primary();
      let left=binary(level+1);
      while(levels[level].includes(tokens[at])){
        const op=tokens[at++],l=left,r=binary(level+1);
        left={js:'('+l.js+' '+op+' '+r.js+')',run:a=>{
          const x=l.run(a);
          if(op==='||')return x||r.run(a);
          if(op==='&&')return x&&r.run(a);
          const y=r.run(a);
          switch(op){
            case '+':return x+y; case '-':return x-y; case '*':return x*y;
            case '/':return x/y; case '%':return x%y;
            case '===':return x===y; case '!==':return x!==y;
            case '<':return x<y; case '>':return x>y;
            case '<=':return x<=y; case '>=':return x>=y;
          }
        }};
      }
      return left;
    }
    function expr(){
      const cond=binary(0);
      if(!take('?'))return cond;
      const yes=expr();need(':');const no=expr();
      return {js:'('+cond.js+' ? '+yes.js+' : '+no.js+')',run:a=>cond.run(a)?yes.run(a):no.run(a)};
    }
    const tree=expr();
    if(at!==tokens.length)throw Error('Vérifie ce qui précède « '+tokens[at]+' ».');
    return tree;
  }
  function check(task,source){
    try {
      const tree=compile(source,task.vars);
      const rows=task.cases.map(args=>{
        const got=tree.run(args),want=task.run(...args);
        return {args,got,want,pass:want===got};
      });
      return {pass:rows.every(row=>row.pass),rows,tree};
    } catch(e){return {pass:false,rows:[],error:e.message}}
  }
  function predict(m){
    return compile(m.start,m.fix.vars).run(m.fix.cases[m.sample]);
  }
  const blank=m=>({choice:-1,draft:[m.start,''],attempts:[0,0],proof:[],note:'',hint:false,earned:''});
  const text=(x,n)=>typeof x==='string'?x.slice(0,n):'';
  function load(data) {
    const records=missions.map(m=>{
      const v=data?.records?.[m.id],r=blank(m);
      if(v){
        r.choice=Number.isInteger(v.choice)&&m.options[v.choice]===predict(m)?v.choice:-1;
        r.note=text(v.note,1500);
        r.hint=!!v.hint;
        for(const [i,t] of [m.fix,m.solo].entries()){
          if(typeof v.draft?.[i]==='string')r.draft[i]=text(v.draft[i],120);
          const n=v.attempts?.[i];
          if(Number.isSafeInteger(n)&&n>0)r.attempts[i]=n;
          const code=text(v.proof?.[i],120);
          if(r.choice>=0&&(!i||r.proof[0])&&check(t,code).pass) r.proof[i]=code;
        }
        if(r.proof[1]&&typeof v.earned==='string'&&Number.isFinite(Date.parse(v.earned)))r.earned=v.earned;
      }
      return [m.id,r];
    });
    const current=missions.some(m=>m.id===data?.current)?data.current:missions[0].id;
    return {version:1,current,records:Object.fromEntries(records),language:data?.language==='en-CA'?'en-CA':'fr-CA'};
  }
  function report(m,r,step,code){
    if(r.choice<0||![1,2].includes(step)||(step===2&&!r.proof[0]))throw Error('Étape verrouillée');
    const test=check(step===1?m.fix:m.solo,code);
    r.attempts[step-1]++;
    if(test.pass){
      r.proof[step-1]=code;
      if(step===2&&!r.earned)r.earned=new Date().toISOString();
    }
    return test;
  }
  function sourceCode(s){
    const blocks=['// Synapse VR · Fonctions validées en laboratoire et tests reproductibles.','"use strict";'];
    for(const m of missions){
      const r=s.records[m.id];
      if(!r.earned)continue;
      for(const [i,t] of [m.fix,m.solo].entries()){
        const test=check(t,r.proof[i]);
        if(!test.pass)continue;
        blocks.push('\nfunction '+t.fn+'('+t.vars.join(', ')+') {\n  return '+test.tree.js+';\n}');
        for(const row of test.rows){
          const call=t.fn+'('+row.args.join(', ')+')';
          blocks.push('console.assert('+call+' === '+row.want+', "'+call+'");');
        }
      }
    }
    return blocks.join('\n')+'\n';
  }
  return {key,points,missions,stages,compile,check,predict,load,report,sourceCode};
})();
if(typeof module!=='undefined')module.exports=Lab;
