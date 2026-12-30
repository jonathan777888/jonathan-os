'use strict';
// Each workspace owns its file, current iteration and immutable version history.
// The two lenses use this same controller, including text input and timers.
const ProjectDesk=(()=>{
  const C=ProjectCore,P=Projects,T=ProjectTests;
  const $=id=>document.getElementById(id);
  const element=(parent,tag,value='',cls='')=>{
    const e=document.createElement(tag);e.className=cls;e.textContent=value;parent.append(e);return e;
  };
  function starter(name){
    const safe=name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    return ['<!doctype html>','<html lang="fr">','<head>','  <meta charset="utf-8">',
      '  <meta name="viewport" content="width=device-width,initial-scale=1">',
      '  <title>'+safe+'</title>','  <style>',
      '    body { max-width: 720px; margin: 10vh auto; padding: 24px; font-family: system-ui; }',
      '  <'+'/style>','</head>','<body>','  <main>','    <h1>'+safe+'</h1>','  </main>',
      '  <script>','','  <'+'/script>','</body>','</html>'].join('\n');
  }
  function mount(host){
    const panel=$('missionPanel'),body=$('missionBody');
    let project=null,key='',screen='work',form={},lens=false,redraw=()=>{},error='',info='',busy=false;
    let page=0,request=0,checked=null,expired=false,editing=null;
    const step=()=>project.plan[project.index];
    const daily=(p,date)=>p.practice?.find(x=>x.day===date&&x.step===p.index&&x.version===p.versions.length+1);
    function study(){
      safe();
      if(window.frameElement?.studyProject){
        if(!window.frameElement.studyProject(project.id))throw Error('Bloc Apprentissage indisponible.');
      }else if(location.protocol!=='file:'){
        const url=new URL('./index.html?v=29#apprentissage-projet',location.href);
        url.searchParams.set('projet',project.id);
        window.open(url,'_blank','noopener,noreferrer');
      }else throw Error('Ouvre le Bureau dans Synapse pour accéder au bloc Apprentissage.');
    }
    const asFile=p=>({workspace:p.id,name:p.name,path:p.path});
    const list=()=>{try{return C.records()}catch{return []}};
    const projects=()=>list().map(asFile);
    function home(){
      const box=$('workspaces');box.replaceChildren();
      const files=list();
      $('workspaceSummary').textContent=files.length?files.length+' projet'+(files.length>1?'s':'')+' · '+files.reduce((a,p)=>a+p.versions.length,0)+' version(s) enregistrée(s)':'Crée ton premier projet ou pars d’un fichier existant.';
      for(const p of files){
        const b=element(box,'button','','wsCard');b.type='button';
        const head=element(b,'span','','wsHead');
        element(head,'strong',p.name);element(head,'span','v'+(p.versions.length+1)+'  →');
        element(b,'span',p.focus||p.goal,'wsGoal');
        const n=p.plan.filter(s=>s.done).length;
        element(b,'small',C.steps[p.index][0]+' · '+n+' / '+C.steps.length+' étapes · '+C.date(p.updated));
        const meter=element(b,'span','','wsMeter');element(meter,'span').style.width=(100*n/C.steps.length)+'%';
        b.onclick=()=>{try{openExisting(p.id,false)}catch(e){$('notice').textContent=e.message}};
      }
    }
    function store(p,isNew=false){
      const address=C.scope()+p.id;
      if(!isNew&&address!==key)throw Error('Compte modifié. Télécharge ton code avant de rouvrir le projet.');
      const old=JSON.parse(localStorage.getItem(address));
      if(isNew?old!==null:old?.revision!==p.revision)throw Error('Projet modifié dans un autre onglet. Télécharge ton fichier puis rouvre le projet.');
      const value={...p,revision:p.revision+1,updated:Date.now()};
      try{localStorage.setItem(address,JSON.stringify(value))}
      catch{throw Error('Stockage indisponible ou plein. Télécharge une copie de ton travail.')}
      Object.assign(p,value);
    }
    function modify(fn){
      const copy=JSON.parse(JSON.stringify(project));fn(copy);
      store(copy);project=copy;
    }
    function saveCode(src){
      if(!project||project.id!==host.state()?.p.workspace)throw Error('Rouvre ton projet avant de modifier ce fichier.');
      if(project.code===src)return;
      P.checkText(src);
      modify(p=>{p.code=src;p.modified=true});checked=null;
    }
    function changed(){
      request++;busy=false;checked=null;project=null;key='';error=info='';editing=null;
      const id=host.state()?.p.workspace;
      if(id){
        key=C.scope()+id;project=JSON.parse(localStorage.getItem(key));
      }
      if(!host.state()){close();home()}
      tick();
    }
    function safe(){
      host.persist();
      if(!host.safe())throw Error('Enregistre ou télécharge ton fichier avant de changer de projet.');
    }
    function openExisting(id,inDesk){
      safe();
      const p=list().find(q=>q.id===id);
      if(!p)throw Error('Projet indisponible dans ce navigateur.');
      if(host.state()?.p.workspace!==id)host.edit(asFile(p),p.code,'Projet local');
      if(inDesk)host.openDesk();else show();
    }
    function create(){
      const name=form.name.trim(),goal=form.goal.trim(),path=form.path.trim();
      if(!name||!goal)throw Error('Donne un nom et un objectif à ton projet.');
      if(!path||/[\\/\x00-\x1f]/.test(path)||/^\.+$/.test(path))throw Error('Choisis un nom de fichier sans dossier.');
      if(!form.copy)safe();
      const code=form.copy?host.editor.value:P.html(path)?starter(name):'';
      P.checkText(code);
      const id=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16)).join('-');
      const source=form.copy&&host.state().p.repo?P.site(host.state().p):'';
      const p=C.create({id,name,goal,path,code,source});p.initial=code;
      store(p,true);
      if(form.copy)host.persist();
      host.edit(asFile(p),code,'Projet local');
      screen='work';info='Projet créé sur cet appareil.';page=0;
    }
    function show(inDesk=false,draw=()=>{},fresh=false){
      lens=inDesk;redraw=draw;error=info='';editing=null;
      const file=host.state()?.p,copy=!!file&&!fresh&&!project;
      screen=fresh||!project?'new':'work';page=0;
      if(screen==='new')form={name:copy?file.name:'',goal:'',path:copy?P.base(file.path):'index.html',copy};
      if(!lens&&!panel.open)panel.showModal();
      refresh();
    }
    function close(){
      lens=false;redraw=()=>{};editing=null;
      if(panel.open)panel.close();
    }
    function caption(){
      if(!project)return 'Suivi';
      const s=step();
      return s.since===null?'Suivi':C.clock(C.left(s,Date.now()));
    }
    function tick(){
      const label=caption();
      for(const b of [$('missionBar'),...document.querySelectorAll('#desk [data-action="missionTimer"]')]){
        const t=b.id!=='missionBar'&&b.getAttribute('aria-label')==='Nouveau projet'?'Nouveau projet':label;
        if(b.textContent!==t)b.textContent=t;
      }
      if(!project)return;
      const s=step(),now=Date.now(),left=C.left(s,now);
      for(const node of document.querySelectorAll('[data-job-clock]')){
        const t=C.clock(left);if(node.textContent!==t)node.textContent=t;
      }
      if(!left&&!expired){
        expired=true;
        document.querySelectorAll('[data-plan-timer]').forEach(n=>n.textContent='+ 5 min');
      }
      if(left)expired=false;
    }
    function refresh(){
      if(lens)redraw();
      else if(panel.open){
        $('missionHeading').textContent=screen==='new'?'Nouveau projet':project?.name||'Mes projets';
        $('missionVR').hidden=screen==='new';
        body.replaceChildren();render(body,false);panel.scrollTop=0;
      }
      tick();
    }
    function update(field,value){
      if(screen==='new'){form[field]=value;return}
      if(['name','goal'].includes(field)&&!value.trim())throw Error('Garde un nom et un objectif pour ton projet.');
      modify(p=>{
        const s=p.plan[p.index];
        if(field==='minutes'){
          const n=Number(value);
          if(!Number.isInteger(n)||n<1||n>720)throw Error('Choisis entre 1 et 720 minutes.');
          C.pause(s,Date.now());s.minutes=n;
        }else if(field==='practice'){
          const day=C.day();
          p.practice??=[];
          const old=daily(p,day);
          if(old)p.practice.splice(p.practice.indexOf(old),1);
          if(value.trim())p.practice.push({day,step:p.index,version:p.versions.length+1,text:value});
        }else if(field==='note')s.note=value;
        else p[field]=value;
      });
      if(field==='expected')checked=null;
      if(field==='name'){
        host.state().p.name=value;
        $('name').textContent=value;$('missionHeading').textContent=value;
      }
    }
    function input(field,value){
      try{update(field,value);error=''}
      catch(e){error=e.message}
      const notice=$('planNotice');
      if(notice){notice.textContent=error;notice.hidden=!error}
    }
    function editKey(value,del){
      if(!editing)return;
      editing.value=del?Array.from(editing.value).slice(0,-1).join(''):(editing.value+value).slice(0,editing.max);
      redraw();
    }
    function download(file,content){
      const a=document.createElement('a');a.download=file;
      a.href=URL.createObjectURL(new Blob([content],{type:'application/octet-stream'}));
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }
    function report(){
      const p=project;
      const rows=(items)=>items.flatMap((s,i)=>[C.steps[i][0]+' · '+(s.done?'terminé':'ouvert')+' · '+C.clock(C.elapsed(s,Date.now())),s.note]);
      return [p.name,p.goal,p.source,'',...p.versions.flatMap((v,i)=>['v'+(i+1)+' · '+C.date(v.when),v.focus,v.outcome,
        v.tested?'Rendu contrôlé à 360 et 1 024 px · '+v.expected:'Sans contrôle automatique',...rows(v.steps),
        'Apprentissage',v.learned,'Suite',v.next,'']),'Travail en cours',p.focus,...rows(p.plan),p.outcome,p.learned,p.next,'Apprentissage quotidien',...(p.practice||[]).map(x=>x.day+' · v'+x.version+' · '+C.steps[x.step][0]+' · '+x.text)].join('\n');
    }
    const validTest=()=>checked&&checked.code===host.editor.value&&checked.expected===project.expected;
    async function test(token){
      const src=host.editor.value,expected=project.expected.trim();
      checked=null;busy=true;refresh();
      try{
        for(const w of [360,1024]){
          try{await T.run(src,expected,w)}
          catch(e){throw Error(w+' px · '+e.message)}
          if(token!==request)return;
        }
        if(src!==host.editor.value||expected!==project.expected.trim())throw Error('Le fichier a changé. Relance le test.');
        checked={code:src,expected:project.expected};info='Rendu vérifié à 360 et 1 024 px.';
      }finally{if(token===request)busy=false}
    }
    async function act(id){
      if(busy)return;
      const token=request,now=Date.now();
      error=info='';
      try{
        if(id==='cancelEdit'){editing=null;return refresh()}
        if(id==='acceptEdit'){
          if(editing){update(editing.field,editing.value);editing=null}
          return refresh();
        }
        if(id==='create'){create();return refresh()}
        if(!project)return;
        if(id==='code'||id==='preview'){
          const inDesk=lens;close();host.tool(id,inDesk);return;
        }
        if(id==='study'){study();return}
        if(id==='practice'){screen='practice';return refresh()}
        if(id==='copyPrompt'){
          const prompt=C.question(project);
          try{await navigator.clipboard.writeText(prompt);info='Question copiée. Colle-la dans ChatGPT.'}
          catch{
            const field=$('chatDraft');
            if(field){field.focus();field.select();const n=$('planNotice');n.hidden=false;n.textContent='Sélection prête. Utilise Copier sur ton appareil.';return}
            throw Error('Copie manuelle disponible hors du casque.');
          }
          if(token!==request)return;
          return refresh();
        }
        if(id==='timer')modify(p=>C.toggle(p.plan[p.index],now));
        else if(id==='done'){
          let done;modify(p=>{done=C.advance(p,now)});
          window.WelsonLinks?.signal('projects','mission');
          screen=done?'release':'work';info=done?'Étapes terminées. Garde une trace de ton travail.':'Étape enregistrée.';
        }else if(id==='reopen')modify(p=>{p.plan[p.index].done=false});
        else if(id.startsWith('step:')){
          modify(p=>C.select(p,Number(id.slice(5)),now));screen='work';
        }else if(id==='plan'||id==='devops'){screen='plan';page=id==='devops'?6:0}
        else if(id==='history'){screen=id;page=project.versions.length-1}
        else if(id==='older'||id==='newer')page+=id==='older'?-1:1;
        else if(id==='test'){host.persist();await test(token)}
        else if(id==='snapshot'){
          safe();
          if(project.expected.trim()&&P.html(project.path)&&!validTest())await test(token);
          if(token!==request)return;
          safe();
          const tested=!!validTest();
          if(project.expected.trim()&&P.html(project.path)&&!tested)throw Error('Relance le test avant de créer cette version.');
          modify(p=>C.release(p,Date.now(),tested));
          checked=null;screen='work';
          info='Version '+project.versions.length+' enregistrée.'+(project.versions.at(-1).verified?' +25 XP Software':'');
        }else if(id==='versionFile')download('v'+(page+1)+'-'+project.path,project.versions[page].code);
        else if(id==='versionPreview'){const inDesk=lens,code=project.versions[page].code;close();host.stage(code,inDesk);return}
        else if(id==='journal')download('progression.txt',report());
        else if(['work','release','tests','settings','notes'].includes(id))screen=id;
      }catch(e){if(token===request)error=e.message}
      if(token===request)refresh();
    }
    const fields=new Map();
    function render(parent,vr){
      const root=element(parent,'section','','job'+(vr?' jobVR':''));
      const say=(s,c='jobText')=>element(root,'p',s,c);
      const row=()=>element(root,'div','','jobRow');
      const main=vr?'dMint':'primary';
      function btn(parent,id,label,cls=''){
        const b=element(parent,'button',label,cls);b.type='button';
        if(vr){b.dataset.action='job:'+id;b.tabIndex=-1}
        else b.onclick=()=>act(id);
        return b;
      }
      function field(label,k,value,hint='',max=900,area=false){
        if(vr){
          fields.set(k,{field:k,value:String(value),max,label});
          btn(root,'field:'+k,label+' · '+(String(value).trim()||'Écrire'),'jobField');
          return;
        }
        const wrap=element(root,'label',label,'jobLabel');
        const el=element(wrap,area?'textarea':'input');
        el.value=value;el.placeholder=hint;el.maxLength=max;el.name=k;
        if(k==='minutes'){el.type='number';el.min='1';el.max='720';el.onchange=()=>{input(k,el.value);tick()}}
        else el.oninput=()=>input(k,el.value);
        if(area)el.rows=3;
      }
      if(busy){say('Test du rendu sur téléphone et ordinateur…');return}
      if(!vr){
        const n=say(error,'jobError');n.id='planNotice';n.hidden=!error;
      }else if(error)say(error,'jobError');
      if(info)say(info,'jobSuccess');
      if(screen==='new'){
        say(form.copy?'Créer un projet à partir de ce fichier':'Que veux-tu construire ?','jobTitle');
        field('Nom du projet','name',form.name,'Ex. Mon carnet de culture',64);
        field('Objectif','goal',form.goal,'Ce que je veux pouvoir faire avec mon application',350,true);
        field('Fichier de départ','path',form.path,'index.html',100);
        if(!vr)say(form.copy?'Une copie locale du code sera créée. Le fichier d’origine reste intact.':'Un fichier HTML inclut une structure de départ et un aperçu. Tout autre fichier commence vide.','jobSub');
        btn(root,'create','Créer mon projet →',main);
        return;
      }
      const p=project;if(!p)return;
      const s=step(),i=p.index,n=p.plan.filter(x=>x.done).length,html=P.html(p.path);
      if(screen==='practice'){
        const head=row();element(head,'strong',C.steps[i][0]+' · '+C.day(),'jobRole');btn(head,'work','Retour');
        say(C.steps[i][2],'jobTitle');
        field('Ce que je retiens aujourd’hui','practice',daily(p,C.day())?.text||'','Explique ta décision ou ton test avec tes mots.',900,true);
        if(vr){
          btn(root,'copyPrompt','Copier pour ChatGPT',main);
          btn(root,'study','Apprentissage · quitter la VR');
        }else{
          const prev=(p.practice||[]).filter(x=>x!==daily(p,C.day())).slice(-3).reverse();
          if(prev.length){
            const d=element(root,'details');element(d,'summary','Mes dernières notes');
            for(const x of prev)element(d,'p',x.day+' · '+C.steps[x.step][0]+' — '+x.text,'jobGoal');
          }
          btn(root,'study','Ouvrir le bloc Apprentissage →','dAccent');
          const label=element(root,'label','Question pour ChatGPT','jobLabel');
          const draft=element(label,'textarea');draft.readOnly=true;draft.rows=5;draft.id='chatDraft';draft.value=C.question(p);
          say('Vérifie le texte avant de le partager. Le code et les notes restent ici.','jobSub');
          const r=row();btn(r,'copyPrompt','Copier la question',main);
          const a=element(r,'a','Ouvrir ChatGPT ↗');a.href='https://chatgpt.com/';a.target='_blank';a.rel='noopener noreferrer';
          a.style.cssText='color:#9cf0df;padding:10px;font-size:14px';
        }
        return;
      }
      if(screen==='plan'){
        const r=row();element(r,'strong','Plan de la version '+(p.versions.length+1),'jobRole');btn(r,'work','Retour');
        C.steps.forEach(([title],j)=>{
          if(vr&&(j<page||j>=page+6))return;
          if(!vr&&(j===0||j===6))say(C.role(j),'jobSub');
          const b=btn(root,'step:'+j,(p.plan[j].done?'✓ ':j+1+'. ')+title,'wsStep'+(i===j?' dAccent':''));
          element(b,'span',p.plan[j].minutes+' min');
        });
        if(vr)btn(root,page?'plan':'devops',page?'‹ Software':'DevOps ›',main);
        return;
      }
      if(screen==='settings'){
        say('Réglages du projet','jobTitle');
        field('Nom','name',p.name,'Nom',64);field('Objectif général','goal',p.goal,'But du projet',350,true);
        field('Priorité de cette version','focus',p.focus,'Première amélioration',350,true);
        if(!vr&&p.source){
          const a=element(root,'a','Source GitHub ↗');
          if(/^https:\/\/github\.com\//.test(p.source)){a.href=p.source;a.target='_blank';a.rel='noopener noreferrer'}
        }
        btn(root,'work','Retour au projet',main);return;
      }
      if(screen==='notes'){
        say(C.steps[i][0],'jobTitle');say(C.steps[i][2]);
        field('Notes','note',s.note,'',1600,true);field('Minutes','minutes',s.minutes,'',3);
        const r=row();btn(r,'settings','Objectif');btn(r,'work','Retour',main);return;
      }
      if(screen==='tests'){
        say('Contrôle du rendu','jobTitle');
        say('Vérifie le chargement à 360 et 1 024 px et les erreurs JavaScript au démarrage.');
        field('Texte attendu à l’écran','expected',p.expected,'Facultatif · un texte visible au chargement',150);
        if(!vr)say('Le test porte sur le fichier HTML autonome. Pour gagner 25 XP Software, enregistre une version modifiée et inédite qui affiche le texte demandé.','jobSub');
        const r=row();btn(r,'work','Retour');btn(r,'preview','Aperçu');btn(r,'test','Tester',main);return;
      }
      if(screen==='release'){
        say('Enregistrer la version '+(p.versions.length+1),'jobTitle');
        if(!vr)say('Une copie du fichier et tes notes resteront dans cet historique local. Aucun envoi sur GitHub.','jobSub');
        field('Ce que j’ai réalisé','outcome',p.outcome,'Fonctionnalité ou correction apportée',600,true);
        field('Ce que j’ai appris','learned',p.learned,'Une technique à réutiliser',600);
        field('Prochaine amélioration','next',p.next,'Priorité de la version suivante',350);
        if(html&&!vr)say(p.expected.trim()?'Texte à vérifier avant enregistrement · '+p.expected:'Tu peux ajouter un contrôle dans Tests.','jobSub');
        const r=row();btn(r,'work','Retour');if(html)btn(r,'tests','Tests');btn(r,'snapshot','Enregistrer',main);
        return;
      }
      if(screen==='history'){
        const v=p.versions[page],r=row();
        element(r,'strong',v?'Version '+(page+1)+' / '+p.versions.length:'Historique','jobRole');
        btn(r,'work','Retour');
        if(!v)say('Enregistre une version pour conserver ton fichier, tes notes et ce que tu as appris.');
        else{
          say(C.date(v.when)+' · '+C.clock(v.spent)+(v.verified?' · +25 XP':'')+(v.tested?' · Rendu vérifié':''),'jobSub');
          say(v.outcome,'jobGoal');if(v.learned)say('Acquis · '+v.learned);
          if(v.next)say('Suite · '+v.next);
          const nav=row();if(page>0)btn(nav,'older','‹ Précédente');
          if(html)btn(nav,'versionPreview','Aperçu');
          if(!vr)btn(nav,'versionFile','Télécharger');
          if(page<p.versions.length-1)btn(nav,'newer','Suivante ›');
        }
        if(!vr)btn(root,'journal','Exporter mon journal de progression');return;
      }
      const head=row();
      element(head,'strong','v'+(p.versions.length+1)+' · '+C.role(i),'jobRole');
      btn(head,'plan','Plan · '+n+'/'+C.steps.length);
      const rail=element(root,'div','','jobRail');
      p.plan.forEach((x,j)=>element(rail,'span','',x.done?'done':i===j?'current':''));
      say(p.focus||p.goal,'jobGoal');
      const line=row();element(line,'strong',C.steps[i][0],'jobTitle');
      const time=element(line,'b',C.clock(C.left(s,Date.now())),'jobTime');time.dataset.jobClock='';time.setAttribute('role','timer');
      if(!vr){
        say(C.steps[i][2],'jobSub');
        field('Notes de cette étape','note',s.note,'Décisions, tâches et prochaine action…',1600,true);
      }
      const actions=row();
      if(!vr){
        const label=element(actions,'label','Durée (min)','wsMinutes'),mins=element(label,'input');
        mins.type='number';mins.min='1';mins.max='720';mins.value=s.minutes;mins.name='minutes';
        mins.onchange=()=>{
          input('minutes',mins.value);
          if(!error){
            const t=body.querySelector('[data-plan-timer]');
            if(t)t.textContent=!C.left(step(),Date.now())?'+ 5 min':step().spent?'Reprendre':'Démarrer';
            tick();
          }
        };
      }else btn(actions,'notes','Notes · durée');
      btn(actions,'timer',!C.left(s,Date.now())?'+ 5 min':s.since!==null?'Pause':s.spent?'Reprendre':'Démarrer','dAccent').dataset.planTimer='';
      btn(actions,s.done?'reopen':'done',s.done?'Rouvrir':'Étape finie',main);
      const tools=row();btn(tools,'code','Code');
      if(html){btn(tools,'preview','Aperçu');btn(tools,'tests','Tests')}
      if(!vr)btn(root,'practice','Apprentissage · ChatGPT','dAccent');
      else btn(tools,'practice','Étude');
      const nav=row();if(!vr)btn(nav,'settings','Objectif');
      btn(nav,'history','Historique');btn(nav,'release','Nouvelle version','wsRelease');
      if(!vr)say('Sauvegarde locale · choisis librement une étape dans Plan.','jobSub');
    }
    function dispatch(id){
      if(id.startsWith('field:')){
        editing={...fields.get(id.slice(6))};error='';redraw();return;
      }
      return act(id);
    }
    $('missionHome').onclick=()=>show(false,()=>{},true);
    $('missionBar').onclick=()=>show();
    $('missionClose').onclick=close;
    $('missionVR').onclick=()=>{close();host.headset()};
    window.addEventListener('storage',()=>{if(!host.state())home()});
    setInterval(tick,500);home();
    return {show,close,changed,render,act:dispatch,projects,openExisting,saveCode,editKey,
      get editing(){return editing},label:caption,
      status:()=>error||editing?.label||(screen==='new'?'Nouveau projet':project?.name||'Mes projets')};
  }
  return {mount};
})();
