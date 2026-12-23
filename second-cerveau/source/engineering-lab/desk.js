'use strict';
const VRDesk=(()=>{
  function mount(host){
    const P=Projects,C=DeskCore,$=id=>document.getElementById(id),root=$('desk'),setupPanel=$('deskSetup');
    const eyes=[$('eyeL'),$('eyeR')],text=host.editor;
    // Keep one relative separation for both the desktop and the live map.
    // A value of -24 moves each center 24 CSS pixels toward the seam.
    let savedRatio=null,draftRatio=null,returnMode='projects',pendingJob=false;
    function readLens(){
      const value=host.lensRatio();
      if(Number.isFinite(value)&&Math.abs(value)<=.07)savedRatio=value;
      draftRatio=savedRatio;
    }
    function setLens(step=0){
      const w=root.clientWidth;
      if(!w||w<=root.clientHeight)return;
      const limit=Math.floor(w*.07);
      const baseline=draftRatio===null?-24:Math.round(w*draftRatio);
      const shift=C.clamp(baseline+step,-limit,limit);
      if(step)draftRatio=shift/w;
      root.style.setProperty('--offset',shift+'px');
      for(const eye of eyes){
        const out=eye.querySelector('.dOffset');
        if(!out)continue;
        out.textContent=(shift>0?'+':'')+shift+' px par œil';
        eye.querySelector('[data-action="lensNear"]').disabled=shift<=-limit;
        eye.querySelector('[data-action="lensFar"]').disabled=shift>=limit;
      }
      return shift;
    }
    function optics(eye){
      const shell=make(eye,'div','dShell dOptics');
      make(shell,'strong','dOptTitle','Une seule croix');
      make(shell,'span','dOffset');
      make(shell,'div','dCross');
      const row=make(shell,'div','dOptRow');
      control(row,'lensNear','Rapprocher','dAccent');
      control(row,'lensFar','Éloigner','dAccent');
      const end=make(shell,'div','dOptRow');
      control(end,'lensCancel','Annuler');
      control(end,'lensSave','Valider','dMint');
      make(shell,'div','dStatus');
      make(eye,'div','dReticle').hidden=true;
    }
    function adjust(id){
      if(id==='lensNear'||id==='lensFar'){
        setLens(id==='lensNear'?-2:2);measure();return;
      }
      if(id!=='lensSave'&&id!=='lensCancel')return;
      if(id==='lensSave'){
        const shift=setLens();if(shift===undefined)return;
        savedRatio=shift/root.clientWidth;
        if(!host.saveLensRatio(savedRatio))notice('Réglage actif pour cette session')
      }
      draftRatio=savedRatio;
      mode=returnMode;focus='';
      if(pendingJob){pendingJob=false;openJob()}else draw();
    }
    const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
    const aims=C.dwell();
    let active=false,mode='projects',layer='abc',filter='',folder='',list=[],project=null,page=0;
    let tracking=true,usingHead=false,origin=null,latest=null,calibrateAt=0,until=0,focus='',driver='touch';
    let x=.5,y=.5,rects=[],screen=null,lastPad='',padAt=0,hasPad=false,raf=0;
    let opening=null,rec=null,voiceAllowed=false,full=false,feedback='',feedbackUntil=0,lastStatus='',needsCenter=false;
    let canAim=false,attempt=0,awaySince=0,stillSince=0;
    const make=(parent,tag,css='',value='')=>{
      const n=document.createElement(tag);n.className=css;n.textContent=value;parent.append(n);return n;
    };
    function control(row,id,label,cls='',aria=''){
      const n=make(row,'button',cls,label);n.type='button';n.dataset.action=id;n.tabIndex=-1;
      if(aria){n.setAttribute('aria-label',aria);n.title=aria}
      return n;
    }
    function info(s=''){
      $('setupStatus').textContent=s;$('setupStatus').hidden=!s;
    }
    function notice(s=''){
      feedback=s||'';feedbackUntil=performance.now()+3200;
    }
    function choose(head){
      tracking=head;
      $('aimMode').setAttribute('aria-pressed',String(head));
      $('padMode').setAttribute('aria-pressed',String(!head));
      $('modeHelp').textContent=head?'Garde le viseur sur une touche pendant 1,2 seconde. Déplace-le pour valider à nouveau.':
        'Utilise les flèches et Entrée, touche une commande ou utilise la croix de la manette et le bouton A.';
    }
    const map=VRMap.mount({make,control,draw,notice});
    const live=connectSynapse({root,eyes,make,control,notice,action,draw,measure,key:keyDown,
      block:()=>{aims.block(x,y);highlight('')},persist:host.persist,isMap:()=>active&&mode==='map'});
    const interactive=()=>live.online&&!map.imported;
    map.bind(root,eyes,()=>active&&mode==='map'&&!interactive(),()=>aims.block(x,y));
    let startJob=false,staged=null;
    let startMap=false,resume='projects',generation=0;
    function setupMapInfo(){
      $('mapImport').hidden=!startMap;
      $('alignDesk').disabled=$('enterDesk').disabled=startMap&&!map.loaded&&!interactive();
      $('deskIntro').textContent=startMap?'Tourne le téléphone à l’horizontale. '+(interactive()?'Glisse « Moi » sur un lien. Tes trophées sont dans Software. ':'Glisse « Moi » sur un lien. ')+'Dans le casque, vise « Moi » puis la destination.':'Tourne le téléphone à l’horizontale. Entre dans le bureau, puis mets le casque et regarde droit devant toi.';
      $('deskTitle').textContent=startMap?'Synapse en VR':'Bureau VR';
      $('enterTitle').textContent=startMap?'Entrer dans ma carte':'Entrer dans le bureau';
      if(startMap){
        $('deskTarget').textContent=interactive()?(map.loaded?map.summary()+' · Interactive':'Synapse · Carte interactive'):map.summary();
        $('pickMap').textContent=map.imported?'Changer de JSON':'Importer un JSON';
        $('mapReturn').hidden=map.loaded||!!host.state();
      }
    }
    function setup(personal=false,mission=false){
      if(active||setupPanel.open)return;
      startJob=mission;host.prepare();info('');
      const item=host.state();
      $('deskTarget').textContent=item?item.p.name+' · '+P.base(item.p.path):'Mes projets · Software et DevOps';
      generation++;startMap=personal===true;
      if(startMap)map.read();
      setupMapInfo();
      $('prepareVoice').disabled=!Speech;
      $('testVoiceLabel').textContent=Speech?(voiceAllowed?'Retester le micro':'Tester le micro'):'Voix indisponible';
      if(!Speech)$('voiceHelp').textContent='Le clavier virtuel reste disponible.';
      choose(tracking);
      setupPanel.showModal();
    }
    $('deskHome').onclick=$('deskFile').onclick=()=>setup(false);
    $('openMap').onclick=()=>setup(true);
    $('pickMap').onclick=()=>$('mapFile').click();
    $('mapFile').onchange=async e=>{
      const f=e.target.files?.[0],version=generation;e.target.value='';
      if(!f)return;
      try{
        const snapshot=await map.loadFile(f);
        if(version!==generation||!setupPanel.open||!startMap)return;
        map.importData(snapshot);setupMapInfo();info('Copie ouverte en lecture seule pour cette session.');
      }catch(err){if(version===generation)info(err.message||'Fichier illisible.')}
    };
    $('deskCancel').onclick=()=>{stopVoice();setupPanel.close()};
    setupPanel.oncancel=()=>{stopVoice();attempt++};
    $('aimMode').onclick=()=>choose(true);$('padMode').onclick=()=>choose(false);
    $('prepareVoice').onclick=()=>speak(true);
    $('alignDesk').onclick=()=>enter(true);
    $('enterDesk').onclick=()=>enter(false);$('portraitExit').onclick=exit;
    function enter(align=false){
      if(active||(startMap&&!map.loaded&&!interactive()))return;
      stopVoice();
      const D=window.DeviceOrientationEvent;
      const token=++attempt;
      let motion;
      if(tracking&&D&&typeof D.requestPermission==='function'){
        try{motion=Promise.resolve(D.requestPermission()).catch(()=>'denied')}catch{motion=Promise.resolve('denied')}
      }
      setupPanel.close();host.prepare();active=true;
      root.hidden=false;document.body.classList.add('inDesk');
      $('home').inert=$('work').inert=true;
      document.activeElement?.blur?.();
      if(!document.fullscreenElement&&document.documentElement.requestFullscreen){
        try{Promise.resolve(document.documentElement.requestFullscreen({navigationUI:'hide'})).then(()=>{
          if(!active||token!==attempt)return;
          full=true;resize();
        }).catch(()=>{})}catch{}
      }
      x=y=.5;origin=latest=null;driver='touch';layer='abc';filter='';focus='';mode=startMap?'map':host.state()?'code':'projects';resume=mode;
      feedback='';lastPad='';page=0;calibrateAt=0;stillSince=0;awaySince=0;hasPad=false;canAim=false;usingHead=false;needsCenter=false;
      function enable(granted){
        if(!active||token!==attempt)return;
        if(!granted){notice('Visée indisponible · manette ou toucher');return}
        canAim=true;until=performance.now()+6500;calibrateAt=0;
        window.addEventListener('deviceorientation',sensor);
      }
      if(motion)motion.then(v=>enable(v==='granted'));
      else if(tracking)enable(!!D||'ondeviceorientation' in window);
      window.addEventListener('keydown',keyDown,true);
      window.addEventListener('resize',resize);
      window.addEventListener('pagehide',exit);
      document.addEventListener('visibilitychange',visibility);
      document.addEventListener('fullscreenchange',fullscreenChanged);
      readLens();pendingJob=align&&startJob;
      if(align){returnMode=mode;mode='optics';draw()}
      else if(startJob)openJob();else draw();
      raf=requestAnimationFrame(frame);
    }
    function fullscreenChanged(){if(active&&full&&!document.fullscreenElement)exit()}
    function visibility(){
      if(document.hidden){host.persist();stopVoice();cancelOpening();if(mode==='wait'){mode='projects';page=0;draw()}}
      else if(active&&canAim){latest=null;recenter(1800)}
    }
    function exit(){
      if(!active)return;
      active=false;host.jobs.close();staged=null;attempt++;cancelAnimationFrame(raf);stopVoice();cancelOpening();
      window.removeEventListener('deviceorientation',sensor);
      window.removeEventListener('keydown',keyDown,true);
      window.removeEventListener('resize',resize);
      window.removeEventListener('pagehide',exit);
      document.removeEventListener('visibilitychange',visibility);
      document.removeEventListener('fullscreenchange',fullscreenChanged);
      if(full&&document.fullscreenElement){try{document.exitFullscreen().catch(()=>{})}catch{}}
      full=false;usingHead=canAim=false;origin=latest=null;
      for(const eye of eyes)eye.replaceChildren();
      root.hidden=true;document.body.classList.remove('inDesk');
      $('home').inert=$('work').inert=false;
      rects=[];list=[];project=null;live.destroy();map.clear();host.restore();
    }
    function recenter(delay=2200){
      origin=null;x=y=.5;focus='';aims.reset();usingHead=false;driver='touch';
      awaySince=0;
      for(const eye of eyes){const dot=eye.querySelector('.dReticle');if(dot)dot.hidden=true}
      if(canAim){calibrateAt=performance.now()+delay;until=calibrateAt+2200;needsCenter=false}
      else notice('Manette, clavier ou toucher');
    }
    function resize(){
      if(!active)return;
      if(canAim){const delay=origin?2200:4800;latest=null;recenter(delay)}
      if(mode==='preview'){setLens();measure()}else draw();
    }
    function sensor(ev){
      const data=C.angles(ev);
      if(!active||!data||document.hidden)return;
      const now=performance.now();
      if(!latest||Math.abs(data.pitch-latest.pitch)>.5||Math.abs(data.yaw-latest.yaw)>.5)stillSince=now;
      latest=data;
      if(!origin&&!calibrateAt)calibrateAt=now+4800;
    }
    function stopVoice(){
      const old=rec;rec=null;
      if(old){try{old.abort()}catch{}}
      $('testVoiceLabel').textContent=voiceAllowed?'Retester le micro':'Tester le micro';
    }
    function speak(test=false){
      const tell=test?info:notice;
      if(rec){stopVoice();tell('Écoute arrêtée.');return}
      if(!Speech){tell('Micro indisponible · utilise le clavier.');return}
      if(!test&&!voiceAllowed){resume=mode;mode='consent';draw();return}
      if(test)voiceAllowed=true;
      try{
        const mic=rec=new Speech();mic.lang=host.language();mic.interimResults=false;mic.continuous=false;mic.maxAlternatives=5;
        if(test)$('testVoiceLabel').textContent='Arrêter le test';
        tell(test?'Dis un mot pour tester le micro. Aucun fichier ne sera modifié.':'Je t’écoute…');
        mic.onresult=e=>{
          if(mic!==rec)return;
          const result=e.results[e.resultIndex||0];if(!result||result.isFinal===false)return;
          const hypotheses=Array.from(result,h=>({text:h.transcript,confidence:h.confidence}));const raw=String(hypotheses[0]?.text||'').trim();stopVoice();
          if(test)info('Micro prêt. Dans le casque, vise « Voix » avant chaque commande.');
          else if(active&&mode==='map'&&interactive()){const next=live.hearSpeech(hypotheses);if(next)action(next)}
          else if(active)voice(raw);
        };
        mic.onerror=e=>{
          if(rec!==mic)return;
          if(['not-allowed','service-not-allowed'].includes(e.error))voiceAllowed=false;
          stopVoice();tell(voiceAllowed?'Aucune parole reconnue. Réessaie.':'Micro bloqué · utilise le clavier.');
        };
        mic.onend=()=>{if(rec===mic){stopVoice();tell('Écoute terminée.')}};
        mic.start();
      }catch{stopVoice();tell('Micro indisponible. Utilise le clavier.')}
    }
    function cancelOpening(){
      if(!opening)return;
      clearTimeout(opening.timer);opening.abort();opening=null;
    }
    function openJob(fresh=false){
      go('mission',true);
      host.jobs.show(true,()=>{if(active&&mode==='mission')draw()},fresh);
    }
    function go(next,defer=false){
      if(mode==='mission'&&next!=='mission')host.jobs.close();
      if(next!=='preview')staged=null;
      stopVoice();cancelOpening();
      if(mode==='preview'&&next!=='preview')host.persist();
      mode=next;page=0;filter='';feedback='';if(!defer)draw();
    }
    function back(){
      if(mode==='mission'&&host.jobs.editing)return host.jobs.act('cancelEdit');
      switch(mode){
        case 'exit':case 'consent':if(resume==='mission')openJob();else go(resume);break;
        case 'map':if(interactive())live.run('syn:back');else map.run('mapBack');break;
        case 'wait':case 'files':case 'projects':go(host.state()?'code':'projects');break;
        case 'mission':go(host.state()?'code':'projects');break;
        case 'code':go('projects');break;
        case 'find':go('keys');break;
        default:go('code');
      }
    }
    function entries(){
      if(mode==='projects')return host.projects().map(p=>({label:p.name,sub:p.path?P.base(p.path):p.repo,p}));
      return list.map(e=>({label:e.name,dir:e.type==='dir',path:e.path,large:e.size>P.LIMIT}));
    }
    async function load(p,path=null){
      const dir=path!==null;
      if(!dir&&host.state()?.p.repo&&P.key(host.state().p)===P.key(p)){go('code');return}
      if(!dir&&!host.safeSwitch()){notice('Garde ce fichier. Enregistre-le hors du casque.');return}
      go('wait');
      const task=opening=new AbortController();task.timer=setTimeout(()=>task.abort(),9000);
      try{
        const value=dir?await P.directory(p,path,task.signal):await host.fetch(p,task.signal);
        if(!active||opening!==task)return;
        if(dir){project=p;folder=path;list=value;go('files')}
        else{
          host.edit(p,value.src,value.from);
          go('code');
          if(host.state().protect)notice('Source modifiée · ancien brouillon protégé');
          else notice(value.from+' · '+P.base(p.path));
        }
      }catch(e){
        if(opening!==task||!active)return;
        go('projects');
        notice(e.name==='AbortError'?'Connexion trop lente. Réessaie.':e.message||'Fichier indisponible.');
      }finally{if(opening===task)cancelOpening()}
    }
    function selectEntry(item){
      if(!item)return;
      if(item.p?.workspace){
        try{host.jobs.openExisting(item.p.workspace,true)}catch(e){notice(e.message)}
        return;
      }
      if(item.p)return load(item.p,item.p.path?null:'');
      if(item.large)return notice('Fichier de plus de 1 Mo.');
      if(item.dir)return load(project,item.path);
      return load({...project,path:item.path});
    }
    function preview(){
      if(!host.state()||!P.html(host.state().p.path)){notice('Aperçu réservé aux fichiers HTML autonomes.');return}
      host.persist();go('preview');
    }
    // Both sandboxed renders receive the same abstract control. They never
    // receive credentials, drafts of other files, or the private Synapse map.
    function previewSource(){
      const demo=host.isVR(host.state().p);
      function controls(auto){
        const visible=()=>Array.from(document.querySelectorAll('button,input[type=button],summary,[role=button]'))
          .filter(b=>b.getClientRects().length&&!b.disabled&&b.id!=='fullscreen'&&b.id!=='local');
        let selected=-1;
        if(auto)window.addEventListener('load',()=>document.getElementById('demo')?.click(),{once:true});
        window.addEventListener('message',e=>{
          if(e.source!==parent||e.data?.desk!=='preview')return;
          const op=e.data.op;
          if(op==='up'||op==='down'){window.scrollBy(0,innerHeight*.65*(op==='up'?-1:1));return}
          const nodes=visible();
          if(!nodes.length)return;
          if(op==='run'){if(nodes[selected])nodes[selected].click();return}
          if(op!=='next'&&op!=='prev')return;
          if(nodes[selected])nodes[selected].style.outline='';
          selected=selected<0?(op==='next'?0:nodes.length-1):(selected+nodes.length+(op==='next'?1:-1))%nodes.length;
          const el=nodes[selected];el.style.outline='3px solid #39e7bf';
          el.scrollIntoView({block:'nearest',inline:'nearest'});
        });
      }
      const shim='<script>('+controls.toString()+')('+String(demo)+')<'+'/script>';
      return P.preview(staged??text.value).replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,m=>m+shim);
    }
    function remote(op){
      for(const e of eyes)e.querySelector('iframe')?.contentWindow?.postMessage({desk:'preview',op},'*');
    }
    function change(s,del=false){
      if(mode==='mission'&&host.jobs.editing)return host.jobs.editKey(s,del);
      if(mode==='find'){filter=del?Array.from(filter).slice(0,-1).join(''):(filter+s).slice(0,180);draw();return}
      if(!['code','keys'].includes(mode))return;
      host.insert(s,del);draw();
    }
    function select(pos){
      if(!pos){notice('Introuvable.');return}
      host.jump(pos);draw();
    }
    function search(term){
      if(!term){notice('Écris un mot ou # suivi de la ligne.');return}
      const where=/^#\d+$/.test(term)?P.line(text.value,Number(term.slice(1))):P.find(text.value,term,text.selectionEnd);
      if(!where){notice('Introuvable.');return}
      mode='keys';filter='';select(where);
    }
    function voice(raw){
      feedback='';
      if(mode==='mission'&&host.jobs.editing)return change(raw);
      if(/^nouveau projet[.!?]?$/i.test(raw))return openJob(true);
      if(/^suivi[.!?]?$/i.test(raw))return openJob();
      if(mode==='map'){
        const next=interactive()?live.hear(raw):map.hear(raw);
        if(next)action(next);
        return;
      }
      if(SynapseMapCore.command(raw).id==='map')return action('map');
      const {act,arg}=C.command(raw)||ProjectVoice.parse(raw);
      if(act==='unknown'){notice('Essaie « cherche », « écris » ou « aperçu ».');return}
      if(act==='open'){
        const candidates=(mode==='files'?entries():host.projects().map(p=>({label:p.name,p})));
        const match=candidates.filter(e=>e.label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(arg));
        if(match.length===1)return selectEntry(match[0]);notice('Vise le nom du projet ou du fichier.');return;
      }
      if(['projects','files','center','back','pageNext','pagePrev'].includes(act))return action(act);
      if(!host.state()){notice('Ouvre d’abord ton projet.');return}
      if(act==='preview')return preview();
      if(act==='keyboard')return go('keys');
      if(!['code','keys','find'].includes(mode))go('code');
      if(act==='find')return search(P.find(text.value,arg,0)?arg:arg.replace(/[.!?]$/,''));
      if(act==='line'&&arg!==undefined){mode='code';return select(P.line(text.value,arg))}
      if(act==='next'||act==='previous')return action(act==='next'?'down':'up');
      if(act==='replace'||act==='erase'){
        if(text.selectionStart===text.selectionEnd){notice('Sélectionne du texte avec « cherche ».');return}
        mode='keys';return change(arg||'');
      }
      if(act==='insert')return change(arg);
      action(act);
    }
    function action(id){
      if(!active||!id)return;
      if(mode==='map'&&!interactive()&&map.dragging)return;
      aims.block(x,y);feedback='';
      if(id!=='voice'&&rec)stopVoice();
      if(mode==='optics')return adjust(id);
      if(id==='align'&&mode==='projects'){
        returnMode=mode;mode='optics';focus='';draw();return;
      }
      if(id==='quit'){
        if(mode!=='exit'&&mode!=='consent')resume=mode==='wait'?'projects':mode;
        return go('exit');
      }
      if(id==='missionTimer')return openJob(mode==='projects');
      if(mode==='mission'&&id.startsWith('job:'))return host.jobs.act(id.slice(4));
      if(id==='mapSetup'){exit();setup(true);return}
      if(id==='map'){
        host.persist();if(!map.loaded)map.read();return go('map');
      }
      if(mode==='map'&&id.startsWith('syn:'))return live.run(id);
      if(mode==='map'&&id.startsWith('map'))return map.run(id);
      if(id==='leave')return exit();
      if(id==='center')return recenter();
      if(id==='back')return back();
      if(id==='voice')return speak();
      if(id==='allow'){voiceAllowed=true;back();speak();return}
      if(id==='projects')return go('projects');
      if(id==='files'){
        const p=host.state()?.p;
        if(p?.repo)return load(p,P.parent(p.path));
        return notice('Fichier local · choisis un dépôt dans Projets.');
      }
      if(id==='pageNext'||id==='pagePrev'){
        if(mode==='preview')return remote(id==='pageNext'?'next':'prev');
        if(!['projects','files'].includes(mode))return;
        page=C.clamp(page+(id==='pageNext'?1:-1),0,Math.max(0,Math.ceil(entries().length/4)-1));draw();return;
      }
      if(id==='parent')return load(project,P.parent(folder));
      if(id.startsWith('pick:'))return selectEntry(entries()[Number(id.slice(5))]);
      if(!host.state()&&!(mode==='mission'&&host.jobs.editing))return;
      if(id==='preview')return preview();
      if(id==='code'||id==='keys'||id==='find')return go(id);
      if(id.startsWith('demo:'))return remote(id.slice(5));
      if(id==='undo'||id==='redo'){host[id]();draw();return}
      if(id==='shift'||id==='symbols'){
        layer=id==='shift'?(layer==='ABC'?'abc':'ABC'):(layer==='123'?'abc':'123');draw();return;
      }
      if(id==='backspace')return change('',true);
      if(id==='space')return change(' ');
      if(id==='enter'&&mode==='mission')return host.jobs.act('acceptEdit');
      if(id==='enter')return mode==='find'?search(filter):change('\n');
      if(id.startsWith('key:'))return change(id.slice(4));
      if(['line','home','end','up','down','left','right'].includes(id)){
        const a=text.selectionStart,b=text.selectionEnd;
        if(id==='left'&&b>a)return select([a,a]);
        if(id==='right'&&b>a)return select([b,b]);
        select(C.move(text.value,a,id));
      }
    }
    function drawCode(parent){
      const field=mode==='mission'&&host.jobs.editing;
      const typing=mode!=='code',finding=mode==='find'||field;
      if(finding)make(parent,'div','dSearch',field?(field.value.slice(-30)||field.label)+'▏':'⌕ '+(filter||'Texte ou #ligne')+'▏');
      else{
        const lines=make(parent,'div','dCode');
        // Measure after the keyboard and both toolbars have taken their space.
        const sample=make(lines,'div','dLine');
        make(sample,'span','dNum','1');
        make(sample,'code','','0000000000');
      }
      const actions=make(parent,'div','dRow dTools');
      if(field){control(actions,'job:cancelEdit','Annuler');control(actions,'job:acceptEdit','Valider','dMint')}
      else if(finding){
        control(actions,'keys','Retour');control(actions,'enter','Chercher','dMint');
      }else{
        for(const [id,label,aria] of [['up','↑','Ligne précédente'],['down','↓','Ligne suivante'],['left','←','À gauche'],['right','→','À droite'],['line','Ligne','Sélectionner la ligne'],['undo','↶','Annuler'],['redo','↷','Rétablir']])control(actions,id,label,'',aria);
      }
      if(typing){
        const kb=make(parent,'div','dKeys');
        const keys=layer==='123'?['1234567890','{}[]()<>/\\','+-=!?:;_.,','@#%&|$^~*'+String.fromCharCode(96)]:['(){}[]<>;=','qwertyuiop','asdfghjkl','zxcvbnm,.'];
        for(const row of keys){
          const r=make(kb,'div','dRow');
          for(const value of layer==='ABC'?row.toUpperCase():row)control(r,'key:'+value,value);
        }
        const r=make(kb,'div','dRow');
        control(r,'symbols',layer==='123'?'ABC':'123','dAccent');
        if(layer!=='123')control(r,'shift','⇧',layer==='ABC'?'dAccent':'','Majuscules');
        control(r,"key:'","'");control(r,'key:"','"');
        control(r,'space','Espace','dWide');control(r,'backspace','⌫','dAccent','Retour arrière');
        control(r,'enter',finding?'OK':'↵','dAccent','Entrée');
      }else{
        const tools=make(parent,'div','dRow');
        control(tools,'home','Début');control(tools,'end','Fin');
        control(tools,'find','Chercher','dWide');
        if(host.state().p.repo)control(tools,'files','Fichiers','dWide');
      }
    }
    function fillCode(){
      const panes=eyes.map(eye=>eye.querySelector('.dCode'));
      const lines=panes[0];if(!lines)return;
      const sample=lines.firstElementChild,code=sample.querySelector('code');
      const lineHeight=sample.getBoundingClientRect().height;
      const pitch=code.getBoundingClientRect().width/10;
      if(!pitch||!lineHeight)return;
      const gutter=code.getBoundingClientRect().left-lines.getBoundingClientRect().left;
      const count=C.clamp(Math.floor(lines.clientHeight/lineHeight),1,16);
      const cols=C.clamp(Math.floor((lines.clientWidth-gutter-5)/pitch)-1,6,100);
      const part=C.excerpt(text.value,text.selectionStart,text.selectionEnd,cols,count);
      for(const pane of panes){
        pane.replaceChildren();
        for(const row of part.rows){
          const line=make(pane,'div','dLine'+(row.active?' dActive':''));
          make(line,'span','dNum',(row.clipped?'‹':'')+row.number);
          const code=make(line,'code','',row.before);
          if(row.sel)make(code,'mark','',row.sel);
          else if(row.active)make(code,'b','dCaret');
          make(code,'span','',row.after+(row.more?'…':''));
        }
      }
    }
    function drawList(parent){
      const data=entries(),files=mode==='files';
      const section=make(parent,'div','dList');
      const title=make(section,'div','dListTop');
      make(title,'strong','',files?(folder||project.repo):'Mes projets');
      if(files&&folder)control(title,'parent','↑ Parent');
      if(host.state())control(title,'code','Reprendre','dAccent');
      const items=make(section,'div','dEntries');
      data.slice(page*4,page*4+4).forEach((item,i)=>{
        const b=control(items,'pick:'+(page*4+i),'','dItem');
        make(b,'span','dGlyph',item.dir?'▸':item.p?'◈':'‹›');
        const title=make(b,'span','dInfo');
        make(title,'b','',item.label);
        if(item.sub)make(title,'small','',item.sub);
        make(b,'span','',item.large?'> 1 Mo':'→');
      });
      if(!data.length)make(items,'p','','Dossier vide');
      if(data.length>4){
        const pager=make(section,'div','dRow');
        control(pager,'pagePrev','←');make(pager,'span','',(page+1)+' / '+Math.ceil(data.length/4));control(pager,'pageNext','→');
      }
    }
    function pane(eye,i){
      eye.replaceChildren();
      eye.scrollTop=eye.scrollLeft=0;
      if(mode==='optics')return optics(eye);
      const shell=make(eye,'div','dShell');
      shell.dataset.view=mode;
      const top=make(shell,'div','dTop');
      if(mode!=='projects')control(top,'projects','Projets','dAccent');
      if(!['map','exit','consent','wait'].includes(mode))control(top,'map','Ma carte','dAccent');
      const name=host.state()?.p;
      if(mode==='projects')control(top,'align','Aligner','dAlign','Aligner les deux vues');
      else make(top,'span','dName',mode==='map'?(interactive()?live.title:map.title()):name&&mode!=='projects'?P.base(name.path):'Bureau VR');
      control(top,'center','◎','dCenter','Recentrer la visée');
      control(top,'quit','×','dClose',mode==='map'?'Quitter la VR':'Quitter le bureau');
      const content=make(shell,'div','dContent');
      if(mode==='mission'&&host.jobs.editing)drawCode(content);
      else if(mode==='mission')host.jobs.render(content,true);
      else if(mode==='map'){if(interactive())live.pane(content);else map.pane(content)}
      else if(mode==='projects'||mode==='files')drawList(content);
      else if(['keys','code','find'].includes(mode))drawCode(content);
      else if(mode==='preview'){
        const stage=make(content,'div','dPreview');
        const preview=make(stage,'iframe');
        preview.title='Aperçu HTML '+(i?'droit':'gauche');
        preview.setAttribute('sandbox','allow-scripts');
        preview.setAttribute('allow',"microphone 'none'; camera 'none'; geolocation 'none'");
        preview.referrerPolicy='no-referrer';preview.tabIndex=-1;preview.srcdoc=previewSource();
        const keys=make(content,'div','dRow');
        for(const [op,label] of [['up','↑'],['down','↓'],['prev','‹'],['next','›'],['run','Activer']])control(keys,'demo:'+op,label,op==='run'?'dWide dMint':'');
      }else{
        const box=make(content,'div','dDialog');
        if(mode==='consent'){
          make(box,'strong','','Commande vocale');
          make(box,'p','','Ton navigateur peut transmettre ta voix à son service vocal. Évite de dicter des secrets.');
          if(resume==='map')make(box,'p','','Dis « Ouvre Software », « Ramène-moi au centre », « Montre mes trophées » ou « Arrête la musique ». Sans micro, utilise Menu puis Commande écrite.');
          control(box,'allow','Utiliser le micro','dMint');
        }else if(mode==='wait')make(box,'strong','','Ouverture depuis GitHub…');
        else{
          make(box,'strong','',resume==='map'?'Quitter la carte VR ?':'Quitter le bureau VR ?');
          make(box,'p','',host.state()?'Ton fichier restera ouvert dans l’éditeur.':'Retour à tes projets.');
          control(box,'leave',resume==='map'?'Quitter la VR':'Quitter le bureau','dMint');
        }
        control(box,'back','Retour');
      }
      if(!['wait','consent','exit'].includes(mode)){
        const bar=make(shell,'div','dRow dBar');
        if(mode==='mission'&&!host.jobs.editing)control(bar,host.state()?'code':'projects',host.state()?'Retour au code':'Mes projets','dAccent');
        else control(bar,'voice',rec?'Arrêter':'Voix','dVoice');
        if(['projects','code','keys','preview'].includes(mode)){
          control(bar,'missionTimer',mode==='projects'?'Nouveau projet':host.jobs.label(),'dAccent',mode==='projects'?'Nouveau projet':'Suivi du projet');
        }
        if(['code','keys','find','preview'].includes(mode)){
          control(bar,mode==='code'?'keys':'code',mode==='code'?'Clavier':'Code','dAccent');
          if(mode==='preview')control(bar,'preview','Relancer');
          else if(P.html(name.path))control(bar,'preview','Aperçu','dMint');
          else control(bar,'find','Chercher','dMint');
        }else if(mode==='map'){if(interactive())live.bar(bar);else map.bar(bar)}
        else if(mode==='files')control(bar,'back','Retour');
      }
      make(shell,'div','dStatus');
      make(eye,'div','dReticle').hidden=true;
    }
    function draw(){
      if(!active)return;
      eyes.forEach(pane);setLens();if(mode==='code'||mode==='keys')fillCode();lastStatus='';
      live.show(mode==='map'&&interactive());
      aims.block(x,y);measure();status(performance.now());
    }
    function status(now){
      const user=host.state();
      let s='';
      if(mode==='optics')s=hasPad?'← / → régler · A valider':'← / → pour affiner';
      else if(rec)s='● Je t’écoute…';
      else if(calibrateAt>now&&canAim)s='Regarde droit devant toi · '+Math.ceil((calibrateAt-now)/1000);
      else if(feedback&&now<feedbackUntil)s=feedback;
      else if(needsCenter)s='Reste immobile pour recentrer';
      else if(canAim&&!origin&&now<until)s='Préparation de la visée…';
      else if(mode==='map')s=interactive()?live.status():map.loaded?'Moi · '+map.position:'Carte locale indisponible';
      else if(mode==='mission')s=host.jobs.status();
      else if(mode==='preview'&&staged!==null)s='Version enregistrée';
      else if(mode==='preview')s='‹ › choisir · Activer · Aperçu isolé';
      else if(mode==='keys'||mode==='code')s=(user?.p.repo?host.meta():'Fichier local')+' · '+(driver==='head'?'Visée active':hasPad?'Manette':'Toucher ou manette');
      else s=driver==='head'?'Vise une touche pendant 1,2 s':hasPad?'Croix + A · B retour · Y recentrer':(tracking?'Visée indisponible · ':'')+'Manette ou toucher';
      if(lastStatus!==s){
        lastStatus=s;
        for(const eye of eyes){
          const label=eye.querySelector('.dStatus');
          label.textContent=s;
          const voice=eye.querySelector('.dVoice');
          if(voice){voice.textContent=rec?'Arrêter':'Voix';voice.classList.toggle('listening',!!rec)}
        }
      }
    }
    function measure(){
      if(!active)return;
      screen=eyes[0].getBoundingClientRect();
      const buttons=eyes.map(eye=>Array.from(eye.querySelectorAll('button[data-action]')));
      rects=buttons[0].map((button,i)=>{
        const r=button.getBoundingClientRect(),left=r.left-screen.left,top=r.top-screen.top;
        return {id:button.dataset.action,x:left+r.width/2,y:top+r.height/2,
          left,top,right:left+r.width,bottom:top+r.height,pair:[button,buttons[1][i]]};
      });
      if(mode==='map'&&live.active)rects.push(...live.targets());
      if(!rects.some(r=>r.id===focus))focus='';
      highlight(focus);
    }
    function highlight(id){
      focus=id;
      for(const r of rects)for(const el of r.pair)el?.classList.toggle('dFocus',r.id===id);
    }
    function aim(now){
      if(!latest||!canAim||!screen?.width||window.innerWidth<=window.innerHeight)return;
      if(mode==='map'&&(live.dragging||map.dragging)){aims.block(x,y);return}
      if(!origin){
        if(now<calibrateAt||now-stillSince<360)return;
        origin=latest;calibrateAt=0;x=y=.5;
        if(driver!=='pad'){driver='head';usingHead=true}
        aims.block(.5,.5);
        notice('Visée prête · bouge doucement la tête');
      }
      if(driver!=='head'||!usingHead)return;
      const q=C.point(origin,latest);needsCenter=q.away;
      if(q.away){
        if(!awaySince)awaySince=now;
        if(now-awaySince>2500&&now-stillSince>600){recenter(800);return}
      }else awaySince=0;
      x+=.22*(q.x-x);y+=.22*(q.y-y);
      const px=x*screen.width,py=y*screen.height;
      const hit=(!q.away&&!rec)?rects.find(r=>px>=r.left-1&&px<=r.right+1&&py>=r.top-1&&py<=r.bottom+1):null;
      const id=hit?.id||'';
      if(id!==focus)highlight(id);
      const moving=mode==='map'&&live.active&&!q.away&&!rec?live.guide(px,py,now):null;
      if(moving!==null)aims.block(x,y);
      const {progress,fire}=moving===null?aims.update(id,x,y,now,1200):{progress:moving,fire:false};
      for(const eye of eyes){
        const point=eye.querySelector('.dReticle');point.hidden=false;
        point.style.left=(x*100)+'%';point.style.top=(y*100)+'%';point.style.setProperty('--progress',(360*progress)+'deg');
      }
      if(fire)action(id);
    }
    function manual(){
      driver='pad';usingHead=false;needsCenter=false;
      for(const eye of eyes)eye.querySelector('.dReticle').hidden=true;
    }
    function navigate(dir){
      manual();
      if(mode==='optics'){
        if(dir==='left'||dir==='right'){
          aims.block(x,y);setLens(dir==='left'?-1:1);measure();
        }else if(dir==='select'||dir==='back')action(dir==='select'?'lensSave':'lensCancel');
        else if(dir==='center')recenter();
        return;
      }
      if(dir==='select'){if(focus)action(focus);else highlight(C.nextTarget(rects,'','down'));return}
      if(dir==='back'){if(mode==='projects'&&!host.state())action('quit');else back();return}
      if(dir==='center'||dir==='voice'){action(dir);return}
      highlight(C.nextTarget(rects,focus,dir));
    }
    function pads(now){
      let gamepad;
      try{gamepad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)}catch{return}
      hasPad=!!gamepad;
      const dir=C.padInput(gamepad);
      if(dir&&(dir!==lastPad||(['left','right','up','down'].includes(dir)&&now-padAt>310))){
        padAt=now;navigate(dir);
      }
      lastPad=dir||'';
    }
    function frame(now){
      if(!active)return;
      if(!document.hidden){
        pads(now);if(!active)return;
        aim(now);if(!active)return;
        if(mode==='map'&&!interactive())map.animate(eyes,now);
        status(now);
      }
      raf=requestAnimationFrame(frame);
    }
    function keyDown(e){
      if(!active||e.isComposing||e.altKey)return;
      const k=e.key;
      if(k==='Escape'){e.preventDefault();exit();return}
      if(mode==='optics'){
        if(['ArrowLeft','ArrowRight','Enter',' '].includes(k)){
          e.preventDefault();
          if(k.startsWith('Arrow'))navigate(k==='ArrowLeft'?'left':'right');
          else if(!e.repeat)navigate('select');
        }
        return;
      }
      if(e.ctrlKey||e.metaKey){
        const edit=['code','keys','find'].includes(mode);
        if(!edit)return;
        const cmd={z:e.shiftKey?'redo':'undo',y:'redo',f:'find'}[k.toLowerCase()];
        if(cmd){e.preventDefault();action(cmd)}
        return;
      }
      if(k.startsWith('Arrow')){
        e.preventDefault();const dir=k.slice(5).toLowerCase();
        if(e.shiftKey&&['code','keys'].includes(mode))action(dir);else navigate(dir);
        return;
      }
      if(k==='Enter'&&focus&&driver==='pad'){e.preventDefault();if(!e.repeat)navigate('select');return}
      if(k==='Tab'){
        e.preventDefault();manual();
        if(rects.length){
          const idx=rects.findIndex(r=>r.id===focus);
          highlight(rects[(idx+(e.shiftKey?-1:1)+rects.length)%rects.length].id);
        }
        return;
      }
      if(k==='F2'){e.preventDefault();action('center');return}
      if(k==='F4'){e.preventDefault();action('voice');return}
      if(!['keys','code','find'].includes(mode)&&!(mode==='mission'&&host.jobs.editing)){
        if(k==='Enter'){e.preventDefault();navigate('select')}
        return;
      }
      if(k==='Backspace'||k==='Enter'||k.length===1){
        e.preventDefault();highlight('');
        if(k==='Backspace')action('backspace');
        else if(k==='Enter')action('enter');
        else change(k);
      }
    }
    // Legacy phone browsers can scroll a hidden overflow area when a button
    // receives focus. The reticle coordinates assume the top-left origin.
    for(const eye of eyes)eye.onscroll=()=>{
      if(active&&(eye.scrollTop||eye.scrollLeft)){eye.scrollTop=eye.scrollLeft=0}
    };
    root.onclick=e=>{
      if(!active)return;
      const b=e.target.closest('button[data-action]');
      if(!b)return;
      if(driver!=='head')highlight(b.dataset.action);
      action(b.dataset.action);
    };
    window.addEventListener('storage',e=>{
      if((active&&live.online)||!map.loaded||map.imported||e.key&&!['second-brain-current','second-brain-synapse-archives-v1'].includes(e.key))return;
      map.clear();
      if(startMap&&setupPanel.open){map.read();setupMapInfo()}
      if(active&&mode==='map'){map.read();draw();notice('Carte actualisée')}
    });
    return {get active(){return active},setup,exit,notice,
      openProject:()=>openJob(),tool:go,
      stage(src){staged=src;go('preview')}
    };
  }
  return {mount};
})();
