'use strict';
const DeskMissions=(()=>{
  const tasks={
    toggle:{
      goal:'Traduire le bouton VR à l’ouverture, à l’entrée et à la sortie du casque.',
      need:['Que doit proposer le bouton quand les deux vues sont visibles ?',['Activer la VR','Quitter la VR','Recentrer la carte'],1,'Le bouton annonce la prochaine action.'],
      design:['Quelle partie met le texte à jour après chaque clic ?',['La feuille CSS','Le titre de la page','La fonction setStereo'],2,'Le HTML décrit le premier affichage. JavaScript gère les changements.'],
      code:'Remplace les deux « Enter VR » par « Activer la VR » et « Exit VR » par « Quitter la VR ». Garde les guillemets.',
      targets:['Enter VR','Exit VR'],
      review:['Quel attribut doit passer à true en mode VR ?',['aria-pressed du bouton','aria-hidden de la vue droite','disabled du bouton'],0,'Un bouton à bascule expose son état avec aria-pressed.'],
      docs:['Choisis la note de version exacte.',['Nouveau moteur 3D','Le bouton VR indique en français comment entrer et sortir.','Zoom automatique'],1,'Décris uniquement le changement testé.'],
      tests:'Charge la démo et vérifie la vue simple, les deux vues et le retour au départ.',
      hint:'Deux textes sont dans setStereo. Le troisième est dans le HTML initial.'
    },
    zoom:{
      goal:'Limiter le zoom entre ×0,75 et ×3 tout en gardant le bouton VR en français.',
      need:['Après 15 clics sur +, quelle limite faut-il respecter ?',['×3','×5','×15'],0,'La borne maximale reste la même à chaque clic.'],
      design:['Quelle expression empêche une valeur x de dépasser 3 ?',['Math.max(3,x)','Math.min(3,x)','Math.round(x)'],1,'La plus petite des deux valeurs ne dépasse jamais 3.'],
      code:'Dans les gestionnaires + et −, borne le zoom entre 0.75 et 3. Garde le pas ×1,25 et le retour à ×1.',
      targets:['Math.min(5','Math.max(.5'],
      review:['Pourquoi tester plusieurs clics sur + et − ?',['Accélérer le rendu','Mesurer la connexion','Atteindre les deux limites'],2,'Un seul clic laisse le zoom entre les bornes.'],
      docs:['Quelle note correspond à ta version ?',['Zoom limité de ×0,75 à ×3 avec remise à ×1.','Zoom sans limite','Nouveau casque compatible'],0,'Précise les deux bornes et la remise à zéro.'],
      tests:'Teste les deux limites, le pas de zoom, la remise à zéro et le bouton VR.',
      hint:'Cherche les lignes plus et minus. Change seulement les valeurs des bornes.'
    },
    access:{
      goal:'Ajouter un lien d’évitement vers le contenu principal de ce fichier HTML autonome.',
      need:['Quel problème ce lien résout-il ?',['La lenteur du réseau','Le défilement de la souris','La traversée du menu au clavier'],2,'Un raccourci au début de la page permet de sauter le menu.'],
      design:['Quelle cible correspond au lien href="#contenu" ?',['id="contenu"','class="contenu"','name="menu"'],0,'Une ancre pointe vers un identifiant unique.'],
      code:'Crée un premier lien « Aller au contenu » vers l’id de <main>. Donne à <main> un tabindex de −1.',
      targets:['<body','<main'],
      review:['Que doit recevoir le focus après activation ?',['La barre de recherche','Le contenu principal','Le premier lien'],1,'Le prochain déplacement au clavier doit partir du contenu.'],
      docs:['Quelle note décrit la version ?',['Page traduite','Menu supprimé','Un lien permet de passer au contenu principal au clavier.'],2,'Décris le changement du point de vue du lecteur.'],
      tests:'La page isolée doit déplacer le focus du premier lien vers la balise main.',
      hint:'Ajoute un lien après la balise body. Exemple de cible <main id="contenu" tabindex="-1">.'
    }
  };
  function mount(host){
    const C=MissionCore,T=MissionTests,P=Projects,$=id=>document.getElementById(id);
    const panel=$('missionPanel'),editor=host.editor;
    let book,raw,key,project,run,vr=false,screen='step',feedback='',busy=false,failed=false;
    let active=false,rerender=()=>{},lastTick='',serial=0,stale=false;
    const isVR=()=>host.isVR(host.state()?.p||{});
    const available=()=>!host.state()||!!(host.state().p.repo&&P.html(host.state().p.path));
    const currentKey=()=>P.key(host.state()?.p||P.vr);
    const index=()=>run.log.length;
    const complete=()=>index()===C.steps.length;
    const task=()=>tasks[run.id];
    const title=()=>C.medals[run.id][2];
    const clock=()=>C.clock(C.remaining(run,Date.now()));
    const timeLabel=()=>complete()?'Terminé':!run.clock?'Prêt':!C.remaining(run,Date.now())?'Temps écoulé':run.clock.end===null?'Pause':'En cours';
    const stored=hash=>key+':html:'+hash;
    function load(){
      if(!available()){active=false;return}
      project=currentKey();
      try{
        key=C.scope();raw=localStorage.getItem(key);
        book=raw===null?{awards:{},files:{}}:JSON.parse(raw);
        run=book.files[project]||C.fresh(isVR()||!host.state()?'toggle':'access');
        if(!Object.hasOwn(tasks,run.id)||!Array.isArray(run.log)||index()>C.steps.length||!book.awards)throw Error();
        book.files[project]=run;
        active=true;stale=false;
      }catch{active=false;stale=true}
    }
    function ensure(){
      if(stale||C.scope()!==key||localStorage.getItem(key)!==raw){
        stale=true;
        throw Error('Progression modifiée ailleurs. Rouvre la mission avant de continuer.');
      }
    }
    function save(){
      ensure();
      const next=JSON.stringify(book);
      localStorage.setItem(key,next);raw=next;
    }
    function message(s,error=false){feedback=s;failed=error}
    function refresh(){
      lastTick='';
      if(panel.open){
        const body=$('missionBody');body.replaceChildren();render(body,false);
        panel.scrollTop=0;
      }
      if(vr)rerender();
      tick();
    }
    function tick(){
      const ready=available();
      $('missionBar').hidden=!ready;
      if(ready&&currentKey()!==project&&!busy)load();
      const now=Date.now(),caption=!active?'Missions':complete()?'Bilan':run.clock?clock():'Mission';
      const stamp=caption+':'+(active?timeLabel()+index()+run.id:'')+':'+ready;
      if(stamp===lastTick)return;
      lastTick=stamp;
      $('missionBar').textContent=caption;
      $('missionBar').classList.toggle('expired',caption==='00:00');
      $('missionHomeStatus').textContent=!active?'Ouvrir le parcours':complete()?'Voir le bilan':
        'Étape '+(index()+1)+' / 11 · '+C.steps[index()][0]+(run.clock?' · '+caption:'');
      document.querySelectorAll('[data-job-clock]').forEach(e=>{
        if(active&&!complete())e.textContent=clock();
      });
      document.querySelectorAll('#desk [data-action="missionTimer"]').forEach(e=>{e.textContent=caption});
      if(active&&run.clock&&C.remaining(run,now)===0&&!busy){
        message('Temps écoulé. Ton travail est conservé. Ajoute 5 min pour continuer.',true);
        if(panel.open||vr){
          if(panel.open){$('missionBody').replaceChildren();render($('missionBody'),false)}
          if(vr)rerender();
        }
      }
    }
    function show(inDesk=false,draw=()=>{}){
      if(!host.state())host.openDefault();
      if(!available())return;
      vr=inDesk;rerender=draw;screen='step';
      if(!busy){load();message('')}
      if(!inDesk&&!panel.open)panel.showModal();
      refresh();
    }
    function close(){
      screen='step';vr=false;rerender=()=>{};
      if(panel.open)panel.close();
    }
    function jump(term){
      const offset=term?P.find(editor.value,term,editor.selectionEnd):null;
      if(term&&!offset){message('Ce texte est introuvable. Vérifie le fichier ou ouvre le code.',true);return refresh()}
      const mode=vr;
      close();host.code(offset,mode);
    }
    const questions={0:'need',1:'design',4:'review',5:'docs'};
    const prompts={
      6:'Fige la version testée. Son empreinte SHA-256 identifie exactement le contenu du fichier.',
      7:'Construis un fichier HTML autonome à partir de la version figée. Vérifie son intégrité.',
      8:'Relance automatiquement les tests aux largeurs de 360 et 1 024 pixels sur le fichier construit.',
      9:'Installe la version validée dans l’espace de test de ce navigateur. Aucun envoi sur GitHub.',
      10:'Relis la version installée, compare son empreinte et teste-la comme sur un téléphone.'
    };
    const commands={2:'Vérifier le code',3:'Lancer les tests',6:'Créer la version',7:'Construire le fichier',8:'Lancer la CI locale',9:'Déployer en local',10:'Contrôler la version'};
    function note(){
      const q=task().docs;
      return q[1][q[2]];
    }
    function report(){
      return [title(),host.state().p.path,note(),'SHA-256 '+run.version,'Déploiement local',
        ...run.log.map((entry,i)=>[C.steps[i][0],C.clock(entry.used),entry.evidence].join(' · ')),
        'Kaizen — '+advice()].join('\n');
    }
    function advice(){
      const focus=C.adapt(run);
      return focus.length?'À retravailler en priorité · '+C.steps[focus[0]][0]+'. Prévois 5 min de plus.':
        'Prochain défi · refais les tests sans aide.';
    }
    function download(name,value){
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([value],{type:'application/octet-stream'}));
      a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }
    async function version(hash){
      const src=localStorage.getItem(stored(hash));
      if(!hash||!src||await T.hash(src)!==hash)throw Error('Version locale manquante ou altérée. Repars des tests.');
      return src;
    }
    function checks(src){
      if(!src.trim()||src===host.state().base)throw Error('Modifie le fichier avant de le valider.');
      P.checkText(src);
      if(run.id==='toggle'&&(!src.includes('Activer la VR')||!src.includes('Quitter la VR')))
        throw Error('Il manque au moins un des deux libellés français.');
      if(run.id==='zoom'&&(!src.includes('0.75')&&!src.includes('.75')||!src.includes('3')))
        throw Error('Vérifie les deux valeurs limites dans le code.');
      if(run.id==='access'&&(!/<main\b/i.test(src)||!/<a\b/i.test(src)))
        throw Error('Le fichier doit contenir une balise main et un lien.');
    }
    async function evaluate(action,i,src){
      const q=task()[questions[i]];
      if(q){
        if(action!=='answer'+q[2])throw Error(q[3]+' Réessaie.');
        return q[1][q[2]];
      }
      if(action!=='check')throw Error('Sélectionne la commande de cette étape.');
      if(i===2){checks(src);return 'Modification détectée'}
      if(i===3){
        checks(src);await T.run(src,run.id,390);
        run.tested=await T.hash(src);return 'Comportement validé à 390 px';
      }
      if(i===6){
        const hash=await T.hash(src);
        if(hash!==run.tested)throw Error('Le code a changé. Reprends les tests pour valider cette version.');
        ensure();
        if(localStorage.getItem(stored(hash))!==src)localStorage.setItem(stored(hash),src);
        run.version=hash;return 'SHA-256 · '+hash.slice(0,10);
      }
      const html=await version(i===10?run.live:run.version);
      if(i===7){
        const blob=new Blob([html],{type:'text/html;charset=utf-8'});
        if(await T.hash(await blob.text())!==run.version)throw Error('Le fichier construit diffère de la version testée.');
        run.bundle=run.version;return blob.size+' octets · UTF-8';
      }
      if(run.bundle!==run.version)throw Error('Reprends les tests pour reconstruire cette version.');
      if(i===8){
        for(const width of [360,1024])await T.run(html,run.id,width);
        run.ci=run.bundle;return 'Tests réussis · 360 et 1 024 px';
      }
      if(run.ci!==run.bundle)throw Error('La CI doit valider le fichier.');
      if(i===9){run.live=run.bundle;return 'Version installée en local'}
      if(run.live!==run.ci)throw Error('La version installée a changé.');
      await T.run(html,run.id,375);
      return 'Empreinte vérifiée et test réussi à 375 px';
    }
    async function act(id){
      if(busy||!active)return;
      const now=Date.now(),i=index(),token=serial,wasVR=vr;
      const snap=JSON.stringify(book);
      message('');
      try{
        ensure();
        if(id==='plan'||id==='step'||id==='help'||id==='plan2'){screen=id;return refresh()}
        if(id==='code')return jump();
        if(id.startsWith('seek'))return jump(task().targets[Number(id.slice(4))]);
        if(id==='timer'&&!complete()){
          C.toggle(run,now);save();screen='step';return refresh();
        }
        if(id==='again'){screen='confirm';return refresh()}
        if(id==='repeat'&&i>=4&&!complete()){
          run.log.length=3;run.errors=0;run.clock=null;
          run.version=run.bundle=run.live=run.ci=run.tested='';
          save();screen='step';return refresh();
        }
        if(id==='next'&&complete()&&run.id==='toggle'){
          book.levelOne={hash:run.live,report:report()};
          run=book.files[project]=C.fresh('zoom',C.adapt(run));save();screen='step';return refresh();
        }
        if(id==='oldReport'&&book.levelOne)return download('bilan-toggle.txt',book.levelOne.report);
        if(id==='report'&&complete())return download('bilan-'+run.id+'.txt',report());
        busy=true;refresh();
        if(id==='file'||id==='stage'||id==='oldFile'){
          const html=await version(id==='oldFile'?book.levelOne.hash:id==='stage'?run.live:run.bundle);
          ensure();
          if(token!==serial)return;
          if(id==='oldFile')download('version-toggle.html',html);
          else if(id==='file')download('version-'+run.id+'.html',html);
          else{close();host.stage(html,wasVR)}
          return;
        }
        if(!C.running(run,now))return;
        host.persist();
        const src=editor.value;
        let proof;
        try{proof=await evaluate(id,i,src)}
        catch(e){
          if(token!==serial)return;
          book=JSON.parse(snap);run=book.files[project];
          run.errors++;save();message(e.message,true);return;
        }
        if(token!==serial)return;
        if(project!==currentKey()||src!==editor.value)throw Error('Le fichier a changé. Relance la vérification.');
        if(!C.finish(run,Date.now(),proof))throw Error('Temps écoulé. Ajoute 5 minutes et réessaie.');
        if(complete()&&!book.awards[run.id])book.awards[run.id]=new Date().toISOString().slice(0,10);
        save();screen='step';
        if(!complete())message('✓ '+C.steps[i][0]+' · '+proof);
      }catch(e){
        if(token===serial){
          book=JSON.parse(snap);run=book.files[project];
          message(e.name==='QuotaExceededError'?'Stockage plein. Télécharge ton code avant de quitter.':e.message,true);
        }
      }finally{
        if(token===serial){busy=false;refresh()}
      }
    }
    function render(parent,lens){
      function el(p,tag,cls,txt=''){
        const node=document.createElement(tag);node.className=cls;node.textContent=txt;p.append(node);return node;
      }
      const root=el(parent,'section','job'+(lens?' jobVR':''));
      function btn(p,id,label,cls=''){
        const b=el(p,'button',cls,label);b.type='button';
        if(lens){b.dataset.action='job:'+id;b.tabIndex=-1}
        else b.onclick=()=>act(id);
        return b;
      }
      const row=()=>el(root,'div','jobRow');
      const say=(s,cls='jobText')=>el(root,'p',cls,s);
      const main=lens?'dMint':'primary';
      if(!active||stale){
        say(feedback||'Le stockage local est indisponible. Vérifie les réglages du navigateur puis rouvre la mission.','jobError');return;
      }
      const i=index(),now=Date.now(),end=complete(),running=C.running(run,now);
      const header=row();
      el(header,'strong','jobRole',end?'Bilan Kaizen':C.role(i));
      if(!end){
        const time=el(header,'b','jobTime',clock());time.dataset.jobClock='';
        time.setAttribute('role','timer');
      }else el(header,'strong','jobTime',C.collection(book).total+' XP');
      const rail=el(root,'div','jobRail');
      C.steps.forEach(([name],n)=>{el(rail,'span',n<i?'done':n===i?'current':'').title=name});
      if(busy){say('Vérification en cours…');return}
      if(screen.startsWith('plan')){
        const part=screen==='plan'?0:6;
        if(!lens||!part)say(title()+' · '+host.state().p.name,'jobTitle');
        for(const [n,[name,min]] of C.steps.entries()){
          if(lens&&(n<part||n>=part+6))continue;
          const line=row();line.classList.add('jobPlan');
          el(line,'span',n===i?'jobRole':'',(n<i?'✓ ':n+1+'. ')+name);
          el(line,'span','',n<i?C.clock(run.log[n].used):(min+(run.extra.includes(n)?5:0))+' min');
        }
        if(!lens&&run.id==='zoom'&&book.levelOne){
          const old=row();btn(old,'oldFile','HTML du niveau 1');btn(old,'oldReport','Bilan du niveau 1');
        }
        const nav=row();btn(nav,'step','Retour',main);
        if(lens)btn(nav,part?'plan':'plan2',part?'‹ Software':'DevOps ›');
        return;
      }
      if(screen==='confirm'){
        say('Revenir à l’étape 4 ?','jobTitle');
        say('Le code est conservé. Tu devras valider à nouveau les étapes à partir des tests.');
        const nav=row();btn(nav,'step','Annuler');btn(nav,'repeat','Revenir aux tests',main);return;
      }
      if(screen==='help'&&!end){
        say('Conseil · '+C.steps[i][0],'jobTitle');
        say(task()[questions[i]]?.[3]||(i<6?task().hint:'Dès la création de la version, les vérifications portent sur la copie figée. Pour changer son contenu, reprends les tests.'));
        const nav=row();btn(nav,'step','Retour',main);
        if(i>=4)btn(nav,'again','Repartir des tests');
        return;
      }
      if(end){
        const [name,ref]=C.medals[run.id];
        say('🏆 '+name+' · '+ref,'jobTitle');
        say(title()+' · 11/11 · '+C.clock(run.log.reduce((sum,x)=>sum+x.used,0))+' · 100 XP locaux par défi unique.');
        say(advice(),'jobSuccess');
        if(failed)say(feedback,'jobError');
        const tools=row();btn(tools,'stage','Aperçu local');btn(tools,'plan','Parcours');
        if(!lens){btn(tools,'file','Fichier HTML');btn(tools,'report','Bilan .txt')}
        if(run.id==='toggle')btn(root,'next','Niveau 2 · Limiter le zoom →',main);
        return;
      }
      const q=task()[questions[i]];
      say((i+1)+'/11 · '+C.steps[i][0],'jobTitle');
      if(!lens||!run.clock&&i===0)say((run.id==='zoom'?'Niv. 2 · ':'')+task().goal,'jobGoal');
      if(!lens&&i===0&&!run.clock){
        say('6 étapes Software · 1 h 30 + 5 étapes DevOps · 1 h. Chaque chrono démarre à ta demande.','jobSub');
      }
      if(feedback&&(!lens||failed||!run.clock))say(feedback,failed?'jobError':'jobSuccess');
      if(running){
        if(q){
          say(q[0]);
          const choices=el(root,'div','jobChoices');
          q[1].forEach((label,k)=>btn(choices,'answer'+k,label));
        }else{
          say(i===2?task().code:i===3?task().tests:prompts[i]);
          if(i===2){
            const tools=row();task().targets.forEach((t,k)=>btn(tools,'seek'+k,'⌕ '+t));
          }
          if(run.version&&i>=7)say('SHA-256 · '+run.version.slice(0,12),'jobSub');
          btn(root,'check',commands[i],main);
        }
      }else{
        if(i>0)say(q?.[0]||(i===2?task().code:i===3?task().tests:prompts[i]));
        if(!run.clock&&run.extra.includes(i))say('Kaizen · 5 min ajoutées après le premier niveau.','jobSub');
        const label=!run.clock?'Démarrer · '+C.budget(run)/60000+' min':C.remaining(run,now)?'Reprendre':'+ 5 min';
        btn(root,'timer',label,main);
      }
      const tools=row();
      if(running)btn(tools,'timer','Pause');
      btn(tools,'plan','Parcours');
      if(run.clock||i>=4)btn(tools,'help','Aide');
      if(i<=6)btn(tools,'code','Code');
      if(i===10)btn(tools,'stage','Aperçu local');
      if(!lens&&i>=8)btn(tools,'file','Fichier HTML');
      if(!lens&&i===0&&!run.clock)say('Progression sur cet appareil · 100 XP Software par défi validé. Aucun envoi automatique.','jobSub');
    }
    function changed(){
      serial++;busy=false;screen='step';message('');close();load();lastTick='';tick();
    }
    window.addEventListener('storage',e=>{
      if(!e.key||e.key===key||e.key==='sb-wuhbalxjpcfemsxdnggp-auth-token'){
        if(!busy){load();message('Progression actualisée.');screen='step';refresh()}
      }
    });
    $('missionHome').onclick=$('missionBar').onclick=()=>show();
    $('missionClose').onclick=close;
    $('missionVR').onclick=()=>{close();host.headset()};
    setInterval(tick,500);changed();
    return {show,close,changed,render,act,available,tick,
      label:()=>!active||!run.clock?'Mission':clock(),
      status:()=>active?(complete()?'Bilan · Software':timeLabel()+' · '+title()):'Missions'};
  }
  return {mount};
})();
