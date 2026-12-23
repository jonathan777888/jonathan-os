'use strict';
(()=>{
  const P=Projects,$=id=>document.getElementById(id),text=$('text'),panel=$('panel'),body=$('body');
  const paths={
    timer:'M9 2h6m-3 0v3m6 2 2-2M12 13l3-3M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
    headset:'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4l-3-4h-2l-3 4H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM9 11a2 2 0 1 1-4 0 2 2 0 1 1 4 0m10 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',down:'m6 9 6 6 6-6',
    orbit:'M5 7a9 9 0 0 0 12 12M19 17A9 9 0 0 0 7 5M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0m14 14a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    out:'M7 17 19 5M8 5h11v11',file:'M6 2h8l5 5v15H5V2h1m8 0v6h5M9 13h6m-6 4h4',
    plus:'M5 12h14M12 5v14',more:'M5 12h.1m6.9 0h.1m6.9 0h.1',
    folder:'M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zm0 4h20',
    code:'m7 6-5 6 5 6m10-12 5 6-5 6M14 4l-4 16',play:'M6 4v16l14-8z',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',x:'M6 6l12 12M18 6 6 18',
    undo:'M9 5 3 11l6 6m-6-6h11q7 0 7 8',redo:'m15 5 6 6-6 6m6-6H10q-7 0-7 8',
    mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 10v2a7 7 0 0 0 14 0v-2M12 19v3',
    keys:'M2 5h20v14H2zM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8',
    save:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'
  };
  for(const i of document.querySelectorAll('[data-icon]')){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    if(i.dataset.icon==='more')path.setAttribute('stroke-width','4');
    path.setAttribute('d',paths[i.dataset.icon]);svg.append(path);i.append(svg);
  }
  function el(tag,label,parent=body,cls=''){
    const e=document.createElement(tag);e.textContent=label;e.className=cls;parent.append(e);return e;
  }
  function button(label,fn,parent=body,cls=''){
    const b=el('button',label,parent,cls);b.type='button';b.onclick=fn;return b;
  }
  function link(label,url){
    const a=el('a',label,body,'button');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function show(id,message=''){$(id).textContent=message;$(id).hidden=!message}
  let desk,jobs;
  const msg=s=>{show('msg',s);if(desk?.active)desk.notice(s)},note=s=>show('note',s);
  let request=null;
  function cancelRequest(){if(request){clearTimeout(request.timer);request.abort();request=null}}
  function dialog(title){
    cancelRequest();stopMic();$('heading').textContent=title;body.replaceChildren();note('');
    if(!panel.open)panel.showModal();
  }
  function close(){cancelRequest();if(panel.open)panel.close()}
  $('close').onclick=close;panel.oncancel=cancelRequest;
  const linkKey='synapse-project-links-v1';
  const draftKey=p=>'synapse-project-draft-v1:'+P.key(p);
  function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
  let projects=[];
  try{projects=(read(linkKey)||[]).map(P.checked)}catch{}
  const isVR=p=>P.key(p)===P.key(P.vr);
  function list(){
    const wrap=$('projects');wrap.replaceChildren();
    for(const p of projects){
      const row=el('div','',wrap,'row');
      button(p.name+(p.path?' · '+P.base(p.path):''),()=>open(p),row,'bare grow');
      const remove=button('×',()=>{
        if(!confirm('Délier ce projet de cet appareil ? Les fichiers sur GitHub restent intacts.'))return;
        projects=projects.filter(x=>P.key(x)!==P.key(p));storeProjects();
      },row,'bare');remove.setAttribute('aria-label','Délier '+p.name);
    }
  }
  function storeProjects(){
    try{localStorage.setItem(linkKey,JSON.stringify(projects))}
    catch{show('notice','Stockage indisponible. Les liens restent dans cet onglet.')}
    list();
  }
  function pin(p){
    if(isVR(p)||projects.some(x=>P.key(x)===P.key(p)))return;
    projects.unshift(p);storeProjects();
  }
  $('origin').href=P.site(P.vr);
  $('openVR').onclick=()=>open(P.vr);
  $('add').onclick=()=>{
    dialog('Lier un projet');
    const input=el('input','',el('label','Dépôt ou fichier GitHub public'));
    input.type='url';input.placeholder='https://github.com/nom/projet';input.autocapitalize='off';input.spellcheck=false;
    const ref=el('input','',el('label','Branche (facultatif)'));
    ref.placeholder='Branche par défaut';ref.autocapitalize='off';ref.spellcheck=false;
    function submit(){
      try{open(P.parse(input.value,ref.value),true)}catch(e){note(e.message)}
    }
    button('Lier et ouvrir',submit,body,'primary');
    input.onkeydown=ref.onkeydown=e=>{if(e.key==='Enter')submit()};
    button('Ouvrir un fichier de cet appareil',pickLocal);
    el('p','Fichiers texte UTF-8 jusqu’à 1 Mo. Les liens et les brouillons GitHub restent dans ce navigateur.');
  };
  async function pickLocal(){
    if(!window.showOpenFilePicker){$('local').click();return}
    try{
      const [handle]=await window.showOpenFilePicker({multiple:false});
      if(handle)await localFile(await handle.getFile(),handle);
    }catch(e){if(e.name!=='AbortError')$('local').click()}
  }
  $('local').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(file)await localFile(file,null);
  };
  async function localFile(file,handle){
    try{
      const src=await P.readBytes(file);
      if(panel.open)edit({name:file.name,path:file.name},src,'Fichier local',handle);
    }catch(e){note(e.message)}
  }
  async function load(p,folder,alsoPin=false){
    const dir=folder!==null;
    dialog(dir?'Fichiers du projet':'Ouverture du fichier');
    el('p',p.repo+' / '+(dir?folder:p.path));note('Connexion à GitHub…');
    const controller=new AbortController();request=controller;
    controller.timer=setTimeout(()=>controller.abort(),8500);
    try{
      const value=dir?await P.directory(p,folder,controller.signal):await P.source(p,controller.signal);
      if(request!==controller)return;
      if(alsoPin)pin(p);
      if(dir)directory(p,folder,value);
      else edit(p,value,'GitHub');
    }catch(e){
      if(request!==controller)return;
      if(!dir&&isVR(p)){
        edit(p,offlineSource,'Copie intégrée · fd258b7');
        msg('GitHub est inaccessible. Tu travailles sur la copie intégrée du projet.');
        return;
      }
      note(e.name==='AbortError'||e instanceof TypeError?'GitHub est indisponible. Vérifie ta connexion.':e.message);
      button('Réessayer',()=>load(p,folder,alsoPin));
      link('Voir sur GitHub ↗',P.site(p));
      if(!dir&&read(draftKey(p)))button('Reprendre mon brouillon hors ligne',()=>edit(p,read(draftKey(p)).base,'Hors ligne'));
      if(!current)button('Autre projet',()=>$('add').click());
    }finally{if(request===controller)cancelRequest()}
  }
  function open(p,alsoPin=false){return load(p,p.path?null:'',alsoPin)}
  function directory(p,path,entries){
    dialog('Fichiers du projet');
    el('p',p.repo+(path?' / '+path:''));
    if(path)button('↑  Dossier parent',()=>load(p,P.parent(path)));
    const filter=el('input','');filter.type='search';filter.placeholder='Filtrer les fichiers';filter.setAttribute('aria-label',filter.placeholder);
    const items=el('div','',body,'list');
    function draw(){
      items.replaceChildren();
      for(const e of entries){
        if(!e.name.toLowerCase().includes(filter.value.toLowerCase()))continue;
        const dir=e.type==='dir';
        const btn=button((dir?'▸  ':'')+e.name,()=>{
          if(dir)return load(p,e.path);
          if(current&&current.p.repo&&P.key(current.p)===P.key({...p,path:e.path})){close();return}
          if(canLeave())return open({...p,path:e.path});
        },items);
        if(!dir&&e.size>P.LIMIT){btn.disabled=true;btn.textContent+=' · plus de 1 Mo'}
      }
      if(!items.children.length)el('p','Aucun fichier ici.',items);
    }
    filter.oninput=draw;draw();
  }
  let current=null,undo=[],redo=[],last=null,unsaved=false,draftTimer;
  function snapshot(){return {s:text.value,a:text.selectionStart,b:text.selectionEnd}}
  function edit(p,raw,from,handle=null){
    close();stopMic();clearTimeout(draftTimer);
    const draft=p.repo&&read(draftKey(p));
    const base=P.normal(raw);
    current={p,raw,from,handle,base,exported:base,stamp:draft?.stamp};
    $('home').hidden=true;$('work').hidden=false;
    $('name').textContent=p.name;$('source').textContent=from+(p.repo?' · '+(p.branch||p.repo):'');
    $('filename').textContent=P.base(p.path);$('file').title=p.path;
    $('file').setAttribute('aria-label',p.repo?'Fichiers du projet · '+p.path:'Options du fichier · '+p.path);
    $('saveLabel').textContent=handle?'Enregistrer':'Télécharger';
    $('tabs').hidden=!P.html(p.path);$('searchRow').hidden=true;$('term').value='';msg('');
    view(false);keyboard(false);
    text.value=base;text.setSelectionRange(0,0);
    undo=[];redo=[];unsaved=false;
    if(typeof draft?.text==='string'&&draft.text!==base){
      if(draft.base===base||(!desk?.active&&confirm('La source a changé depuis ton dernier brouillon. Reprendre ton brouillon ? Annuler ouvre la version source.'))){
        text.value=draft.text;text.setSelectionRange(draft.a||0,draft.b||0);
        msg(draft.base===base?'Brouillon repris sur cet appareil.':'Ton brouillon diffère de la source actuelle. Vérifie les changements avant de l’utiliser.');
      }else{
        current.protect=true;
        msg('Source ouverte. Ton ancien brouillon reste disponible dans les options.');
      }
    }
    last=snapshot();refresh();scrollToCursor();jobs?.changed();
    if(!p.workspace&&!draft)msg('Ouvre Suivi pour démarrer ton propre projet à partir de ce fichier.');
    if(location.protocol!=='file:'){
      if(location.hash!=='#vr'&&location.hash!=='#fichier')history.pushState({},'',isVR(p)?'#vr':'#fichier');
      else history.replaceState({},'',isVR(p)?'#vr':'#fichier');
    }
    window.scrollTo(0,0);
  }
  function persist(){
    clearTimeout(draftTimer);
    if(!current||current.protect||!unsaved)return;
    if(current.p.workspace){
      try{jobs.saveCode(text.value);unsaved=false;refresh()}
      catch(e){msg(e.message)}
      return;
    }
    if(!current.p.repo)return;
    const k=draftKey(current.p);
    try{
      const existing=read(k);
      if(existing?.stamp!==current.stamp){
        current.protect=true;msg('Brouillon modifié ailleurs. Télécharge ta version pour la conserver.');refresh();return;
      }
      if(text.value===current.base){localStorage.removeItem(k);current.stamp=undefined}
      else{
        const stamp=Date.now()+'-'+Math.random();
        localStorage.setItem(k,JSON.stringify({base:current.base,text:text.value,stamp,a:text.selectionStart,b:text.selectionEnd}));
        current.stamp=stamp;
      }
      unsaved=false;refresh();
    }catch{msg('Stockage local indisponible. Télécharge ton fichier avant de quitter.')}
  }
  function canLeave(){
    if(!current)return true;
    persist();
    return !unsaved||text.value===current.exported||confirm('Quitter sans enregistrer tes changements ?');
  }
  function home(){
    close();stopMic();clearTimeout(draftTimer);view(false);keyboard(false);
    current=null;undo=[];redo=[];last=null;text.value='';
    $('home').hidden=false;$('work').hidden=true;jobs.changed();
    if(location.protocol!=='file:')history.replaceState({},'',location.pathname+location.search);
    window.scrollTo(0,0);
  }
  $('back').onclick=()=>{if(canLeave())home()};
  window.addEventListener('popstate',()=>{
    if(desk?.active){desk.exit();return}
    if(current){if(canLeave())home();else history.pushState({},'','#fichier')}
    else if(location.hash==='#vr')open(P.vr);
  });
  window.addEventListener('pagehide',()=>{persist();stopMic()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){persist();stopMic()}});
  window.addEventListener('beforeunload',e=>{
    persist();if(current&&unsaved&&text.value!==current.exported){e.preventDefault();e.returnValue=''}
  });
  $('file').onclick=()=>current.p.repo?load(current.p,P.parent(current.p.path)):options();
  function position(){
    const before=text.value.slice(0,text.selectionStart);
    const line=before.split('\n').length,col=before.length-before.lastIndexOf('\n');
    $('cursor').textContent='Lig. '+line+' · Col. '+col;return {line,col};
  }
  function scrollToCursor(){
    const {line,col}=position();
    text.scrollTop=Math.max(0,(line-1)*24-text.clientHeight/3);
    const size=parseFloat(getComputedStyle(text).fontSize)||15;
    text.scrollLeft=Math.max(0,(col-1)*size*.602-text.clientWidth/3);
    $('numbers').scrollTop=text.scrollTop;
  }
  function refresh(){
    $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
    const n=text.value.split('\n').length;
    if(Number($('numbers').dataset.count)!==n){
      $('numbers').textContent=Array.from({length:Math.min(20000,n)},(_,i)=>i+1).join('\n')+'\n';
      $('numbers').dataset.count=n;
    }
    $('saved').textContent=current.p.workspace?(unsaved?'Non enregistré':'Projet local enregistré'):current.p.repo?(unsaved?'Non enregistré':text.value===current.base?'Source':'Brouillon local'):
      text.value===current.exported?(current.exported===current.base?'Fichier local':'Copie téléchargée'):'Modifié';
    position();$('numbers').scrollTop=text.scrollTop;
  }
  text.onscroll=()=>{$('numbers').scrollTop=text.scrollTop};
  text.onselect=text.onkeyup=text.onclick=()=>{if(current){position();last=snapshot()}};
  text.onbeforeinput=()=>{last=snapshot()};
  function changed(){
    last=snapshot();unsaved=true;refresh();clearTimeout(draftTimer);
    if((current.p.repo||current.p.workspace)&&!current.protect)draftTimer=setTimeout(persist,300);
  }
  function remember(item){
    if(!item)return;
    undo.push(item);if(undo.length>Math.min(80,Math.max(4,Math.floor(4000000/item.s.length))))undo.shift();
    redo=[];
  }
  text.oninput=()=>{if(last?.s!==text.value)remember(last);changed()};
  function step(from,to){
    if(!from.length)return;
    to.push(snapshot());const v=from.pop();
    text.value=v.s;text.setSelectionRange(v.a,v.b);changed();scrollToCursor();
  }
  function insert(s,del=false){
    const was=snapshot();
    let a=was.a;
    if(del&&a===was.b&&a>0){
      a--;if(a>0&&/[\uDC00-\uDFFF]/.test(was.s[a])&&/[\uD800-\uDBFF]/.test(was.s[a-1]))a--;
    }
    if(!s&&a===was.b)return;
    remember(was);text.setRangeText(s,a,was.b,'end');changed();scrollToCursor();
  }
  function jump(pos){
    if(!pos){msg('Introuvable dans ce fichier.');return}
    if(!$('viewer').hidden)view(false);
    if(!desk?.active)text.focus({preventScroll:true});text.setSelectionRange(...pos);last=snapshot();scrollToCursor();msg('');
  }
  function search(s){
    if(!s)return;
    const pos=/^#\d+$/.test(s)?P.line(text.value,Number(s.slice(1))):P.find(text.value,s,text.selectionEnd);
    if(pos){$('searchRow').hidden=true;$('term').value=s}
    jump(pos);
  }
  function find(){
    $('searchRow').hidden=false;$('term').focus();$('term').select();
  }
  $('find').onclick=find;$('next').onclick=()=>search($('term').value);
  $('term').onkeydown=e=>{if(e.key==='Enter')search($('term').value);if(e.key==='Escape')$('searchRow').hidden=true};
  $('closeSearch').onclick=()=>{$('searchRow').hidden=true};
  $('undo').onclick=()=>step(undo,redo);$('redo').onclick=()=>step(redo,undo);
  text.onkeydown=e=>{
    if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();insert('  ');return}
    if(!e.ctrlKey&&!e.metaKey)return;
    const key=e.key.toLowerCase();
    if(!['z','y','s','f'].includes(key))return;e.preventDefault();
    if(key==='f')find();
    else if(key==='s')save();
    else if(key==='z'&&!e.shiftKey)step(undo,redo);
    else step(redo,undo);
  };
  function view(preview){
    $('previewInfo').textContent='Aperçu isolé · Fichier HTML seul, sans ressources externes.';
    if(preview&&!P.html(current.p.path)){msg('L’aperçu est disponible pour les fichiers HTML autonomes.');return}
    $('editor').hidden=preview;$('viewer').hidden=!preview;
    $('code').setAttribute('aria-pressed',String(!preview));$('preview').setAttribute('aria-pressed',String(preview));
    $('keys').disabled=preview;
    if(preview){
      keyboard(false);persist();
      $('frame').srcdoc=P.preview(text.value);
    }else $('frame').removeAttribute('srcdoc');
  }
  $('preview').onclick=()=>view(true);$('code').onclick=()=>view(false);

  function download(){
    const raw=P.encodeEdited(current.raw,text.value);
    const url=URL.createObjectURL(new Blob([raw],{type:'application/octet-stream'}));
    const a=el('a','',document.body);a.download=P.base(current.p.path);a.href=url;
    a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    current.exported=text.value;refresh();
    msg(current.p.repo?'Téléchargement lancé. La version sur GitHub reste intacte.':'Téléchargement lancé. Vérifie le fichier dans tes téléchargements.');
  }
  async function save(){
    const item=current;
    if($('save').disabled)return;
    if(!item.handle){download();return}
    if(!confirm('Enregistrer les changements dans « '+P.base(item.p.path)+' » sur cet appareil ?'))return;
    const edit=text.value;
    try{
      $('save').disabled=true;
      if(await P.readBytes(await item.handle.getFile())!==item.raw)throw Error('Le fichier a changé sur ton appareil.');
      if(current!==item)return;
      const raw=P.encodeEdited(item.raw,edit);
      const writer=await item.handle.createWritable();
      try{await writer.write(raw);await writer.close()}catch(e){try{await writer.abort()}catch{}throw e}
      item.raw=raw;item.base=edit;item.exported=edit;
      if(current===item){unsaved=edit!==text.value;refresh();msg('Fichier enregistré sur cet appareil.')}
    }catch(e){
      if(current!==item)return;
      dialog('Garder tes modifications');
      el('p',e.message+' Tu peux télécharger une copie.');
      button('Télécharger',()=>{close();download()},body,'primary');
    }finally{$('save').disabled=false}
  }
  $('save').onclick=save;
  function options(){
    const p=current.p;
    dialog('Options du fichier');el('p',p.path);
    button(p.workspace?'Suivi du projet':'Créer un projet avec ce fichier',()=>{close();jobs.show()});
    if(p.repo){
      el('p',current.from+' · '+p.repo+' · '+(p.branch||'branche par défaut'));
      link('Voir sur GitHub ↗',P.site(p));
      if(isVR(p))link('Ouvrir la version intégrée avec ma carte ↗','./synapse-vr-2d.html');
      button('Parcourir les fichiers du dépôt',()=>load(p,P.parent(p.path)));
      button('Actualiser depuis GitHub',()=>{if(canLeave())open(p)});
      el('p','Le brouillon est local. Pour modifier le dépôt, copie le code puis ouvre GitHub pour vérifier et valider tes changements.');
      if(current.protect)button('Reprendre le brouillon précédent',()=>{
        const d=read(draftKey(p));if(!d)return note('Aucun brouillon.');
        if(unsaved&&!confirm('Remplacer ce texte par ton brouillon ?'))return;
        current.protect=false;current.stamp=d.stamp;close();view(false);
        text.setSelectionRange(0,text.value.length);insert(d.text);
      });
    }
    button('Copier le code',async()=>{
      try{await navigator.clipboard.writeText(text.value);note('Code copié.')}
      catch{close();view(false);text.focus();text.select();msg('Code sélectionné. Utilise la commande Copier de ton appareil.')}
    });
    button('Télécharger une copie',()=>{close();download()});
    button('Commandes vocales',voiceHelp);
    if(current.p.repo&&text.value!==current.base&&!current.protect){
      button('Revenir à la source ouverte',()=>{
        if(!confirm('Remplacer ton brouillon par la source ouverte ?'))return;
        close();view(false);text.setSelectionRange(0,text.value.length);insert(current.base);persist();
      },body,'warn');
    }
  }
  $('more').onclick=options;

  let layer='lower';
  function keyboard(on){
    const k=$('keyboard');k.hidden=!on;$('keys').setAttribute('aria-pressed',String(on));
    text.inputMode=on?'none':'text';
    if(!on)return;
    text.focus({preventScroll:true});drawKeys();scrollToCursor();
  }
  function drawKeys(){
    const k=$('keyboard');k.replaceChildren();
    const symbols=layer==='symbols';
    const rows=symbols?['1234567890','{}[]()<>/\\',"+-=!?:;_.,",'@#%&|$^~*'+String.fromCharCode(96)]:
      ['(){}[]<>;=','qwertyuiop','asdfghjkl','zxcvbnm,.'];
    for(const row of rows){
      const r=el('div','',k);
      for(const s of layer==='upper'?row.toUpperCase():row)button(s,()=>insert(s),r);
    }
    const line=el('div','',k);
    function key(label,fn,cls=''){button(label,fn,line,cls)}
    key(symbols?'ABC':'123',()=>{layer=symbols?'lower':'symbols';drawKeys()},'long');
    if(!symbols)key('⇧',()=>{layer=layer==='lower'?'upper':'lower';drawKeys()});
    key("'",()=>insert("'"));key('"',()=>insert('"'));
    key('Espace',()=>insert(' '),'long');
    key('←',()=>jump([Math.max(0,text.selectionStart-1),Math.max(0,text.selectionStart-1)]));
    key('→',()=>jump([text.selectionEnd+1,text.selectionEnd+1]));
    key('⌫',()=>insert('',true),'long');key('↵',()=>insert('\n'),'long');
  }
  $('keyboard').onpointerdown=e=>{if(e.target.closest('button'))e.preventDefault()};
  $('keys').onclick=()=>keyboard($('keyboard').hidden);
  let mic=null,consent=false,lang='fr-CA';
  function stopMic(){
    const prev=mic;mic=null;
    if(prev)try{prev.abort()}catch{}
    $('voiceLabel').textContent='Voix';$('speak').classList.remove('on');
  }
  function hear(raw){
    const {act,arg}=ProjectVoice.parse(raw);
    if(act==='unknown'){msg('Commande non reconnue. Dis « cherche » ou « écris » suivi du texte.');return}
    msg('« '+raw+' »');
    if(act==='preview'){view(true);return}
    if(!$('viewer').hidden)view(false);
    switch(act){
      case 'code':break;
      case 'find':search(P.find(text.value,arg,0)?arg:arg.replace(/[.!?]$/,''));break;
      case 'line':jump(P.line(text.value,arg));break;
      case 'next':case 'previous':jump(P.line(text.value,position().line+(act==='next'?1:-1)));break;
      case 'keyboard':keyboard(true);break;
      case 'insert':insert(arg);break;
      case 'replace':case 'erase':
        if(text.selectionStart===text.selectionEnd){msg('Sélectionne le texte à remplacer ou à effacer.');return}
        insert(arg||'');break;
      case 'backspace':insert('',true);break;
      case 'undo':step(undo,redo);break;
      case 'redo':step(redo,undo);break;
    }
  }
  function voiceHelp(){
    dialog('Voix');
    el('p','Dis « cherche » suivi d’un mot du fichier, puis « remplace par » suivi du nouveau texte.');
    el('p','Tu peux aussi dire « ligne 42 », « écris », « nouvelle ligne », « annule », « aperçu » ou « code ».');
    el('p','Le navigateur peut envoyer ta voix à son service de reconnaissance vocale. Évite de dicter des secrets.');
    const select=el('select','');select.setAttribute('aria-label','Langue de dictée');
    for(const [code,label] of [['fr-CA','Français (Canada)'],['fr-FR','Français (France)'],['en-US','English']])el('option',label,select).value=code;
    select.value=lang;
    if(window.SpeechRecognition||window.webkitSpeechRecognition){
      button('Activer le micro',()=>{lang=select.value;consent=true;close();listen()},body,'primary');
    }else el('p','Le micro est indisponible ici. Essaie la dictée du clavier de ton téléphone.');
    const cmd=el('input','');cmd.placeholder='Ou écris une commande';cmd.setAttribute('aria-label',cmd.placeholder);
    const run=()=>{close();hear(cmd.value)};
    button('Appliquer la commande écrite',run);
    cmd.onkeydown=e=>{if(e.key==='Enter')run()};
  }
  function listen(){
    if(mic){stopMic();msg('');return}
    if(!consent)return voiceHelp();
    try{
      const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
      const rec=mic=new Speech();rec.lang=lang;rec.interimResults=false;rec.continuous=false;
      $('speak').classList.add('on');$('voiceLabel').textContent='Arrêter';
      msg('Je t’écoute…');
      rec.onresult=e=>{
        if(rec!==mic)return;
        const raw=e.results[0][0].transcript;stopMic();hear(raw);
      };
      rec.onerror=e=>{
        if(rec!==mic)return;stopMic();
        msg(e.error==='not-allowed'?'Micro bloqué. Autorise le micro dans ton navigateur ou utilise le clavier.':'Aucune commande reçue. Réessaie ou utilise le clavier.');
      };
      rec.onend=()=>{if(rec===mic){stopMic();msg('')}};
      rec.start();
    }catch{stopMic();msg('Micro indisponible. Utilise le clavier ou la dictée de ton appareil.')}
  }
  $('speak').onclick=listen;
  // The split view owns only presentation and input. All edits share this
  // editor, history and per-file draft. It cannot publish or write to disk.
  jobs=ProjectDesk.mount({
    editor:text,state:()=>current,isVR,persist,
    edit,safe:()=>!current||!unsaved||text.value===current.exported,
    openDesk:()=>desk.openProject(),
    tool(id,inDesk){
      if(inDesk)return desk.tool(id);
      view(id==='preview');
      if(id==='code')text.focus({preventScroll:true});
    },
    stage(src,inDesk){
      if(inDesk)return desk.stage(src);
      keyboard(false);persist();$('editor').hidden=true;$('viewer').hidden=false;
      $('code').setAttribute('aria-pressed','false');$('preview').setAttribute('aria-pressed','true');
      $('keys').disabled=true;
      $('previewInfo').textContent='Version enregistrée · Code pour revenir au fichier en cours.';
      $('frame').srcdoc=P.preview(src);
    },
    headset:()=>desk.setup(false,true)
  });
  // Per-device optical preference only, never synced with the project.
  const lensKey='synapse.vr.lensRatio.v1';
  desk=VRDesk.mount({
    lensRatio:()=>read(lensKey),
    saveLensRatio(value){
      if(!Number.isFinite(value)||Math.abs(value)>.07)return false;
      try{localStorage.setItem(lensKey,JSON.stringify(value));return true}
      catch{return false}
    },
    jobs,
    state:()=>current,projects:()=>[...jobs.projects(),P.vr,...projects],editor:text,meta:()=>$('saved').textContent,
    prepare(){stopMic();close();if(current){view(false);keyboard(false);persist()}},
    safeSwitch(){
      persist();
      return !current||!unsaved||text.value===current.exported;
    },
    dirty:()=>unsaved,
    restore(){if(current){persist();refresh();scrollToCursor()}},
    fetch:async(p,signal)=>{
      try{return {src:await P.source(p,signal),from:'GitHub'}}
      catch(error){
        if(signal.aborted)throw error;
        const saved=read(draftKey(p));
        if(saved&&typeof saved.base==='string')return {src:saved.base,from:'Hors ligne'};
        if(isVR(p))return {src:offlineSource,from:'Copie intégrée · fd258b7'};
        throw error;
      }
    },
    isVR,edit,insert,jump,search,undo:()=>step(undo,redo),redo:()=>step(redo,undo),
    persist,language:()=>lang
  });
  list();
  const studio=window.frameElement;
  if(studio?.id==='synSoftwareWorkspace'){
    studio.suspend=()=>{if(desk.active)desk.exit();stopMic();persist()};
    studio.resumeProject=()=>{
      if(studio.pendingMap){
        studio.pendingMap=false;jobs.close();desk.setup(true);return;
      }
      const id=studio.pendingProject;studio.pendingProject=null;
      if(!id)return;
      try{jobs.openExisting(id,false)}catch(e){$('notice').textContent=e.message}
    };
    for(const a of document.querySelectorAll('a.return,#mapReturn')){
      a.href='#';a.onclick=e=>{e.preventDefault();studio.returnToMap()};
    }
    studio.resumeProject();
  }
  if(location.hash==='#reprendre'){
    const id=new URLSearchParams(location.search).get('projet');
    if(id)try{jobs.openExisting(id,false)}catch(e){$('notice').textContent=e.message}
  }
  // Old bookmarks now lead to the user's projects.
  switch(location.hash){
    case '#nouveau':jobs.show(false,()=>{},true);break;
    case '#vr':open(P.vr);break;
    case '#casque':desk.setup();break;
    case '#carte':desk.setup(true);break;
  }
})();
