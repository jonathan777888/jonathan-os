// Project names are metadata. Neither the name nor a workshop number is a
// storage key. Equal titles, different accounts and old receipts stay separate.
function studyProjects(access,store,base){
  const owner=access.account();
  const scope=owner||'local';
  const prefix='syn-jh-project-info-v1:'+scope+':';
  const valid=()=>access.ready()&&access.account()===owner;
  const project=(id,title,created)=>({
    id,title,created,user:owner,key:'syn-jh-project-v1:'+scope+':'+id
  });
  function create(value){
    if(!valid())throw Error('Vérifie le compte associé à cet appareil.');
    const title=value.trim();
    if(!title)throw Error('Donne un titre à ton sujet.');
    const id=uid();
    const p=project(id,title,new Date().toISOString());
    if(localStorage.getItem(prefix+id)!==null||localStorage.getItem(p.key)!==null)throw Error('Identifiant déjà utilisé.');
    // Register an empty project before opening the editor. Do not save twenty
    // placeholder records or copy an earlier answer, card, drawing or timer.
    localStorage.setItem(prefix+id,JSON.stringify({title,created:p.created}));
    return p;
  }
  function list(){
    if(!valid())return [];
    const local=[];
    for(let i=0;i<localStorage.length;i++){
      const name=localStorage.key(i);
      if(!name?.startsWith(prefix))continue;
      const id=name.slice(prefix.length);
      if(!/^[\w-]{1,80}$/.test(id))continue;
      try{
        const {title,created}=JSON.parse(localStorage.getItem(name));
        if(typeof title==='string'&&title.trim()&&typeof created==='string')local.push(project(id,title,created));
      }catch{} // One unreadable descriptor must not hide other projects.
    }
    const previous=new Set();
    for(const [n,r] of Object.entries(store.get(base))){
      if(/^(?:[0-9]|1[0-9])$/.test(n)&&typeof r?.topic==='string'&&r.topic.trim())previous.add(r.topic.trim());
    }
    local.sort((a,b)=>b.created.localeCompare(a.created));
    for(const title of previous)local.push({title,user:owner,key:base,legacy:true,id:'base'});
    return local;
  }
  function group(p,defs){
    if(!valid()||p.user!==owner||p.draft)return;
    const entries={};
    for(const [n,r] of Object.entries(store.get(p.key))){
      if(!/^(?:[0-9]|1[0-9])$/.test(n)||!Array.isArray(r?.answers)||r.answers.length!==4||
         !r.answers.every(s=>typeof s==='string')||(p.legacy&&r.topic?.trim()!==p.title))continue;
      const x=r.interactiveV44||{};
      if(!r.answers.some(s=>s.trim())&&!x.cards?.length&&!x.bibleReferences&&!x.nodes?.length&&!x.paths?.length)continue;
      entries[n]={...r,topic:p.title};
    }
    const keys=Object.keys(entries);
    if(!keys.length)return;
    const item={...p,entries,count:keys.length};
    const view=studyGroup(new Map([[p.id,item]]),p.id,+keys[0],defs);
    view.title=p.title;
    return view;
  }
  return {create,list,group,valid};
}

// Index the same subjects as the continuous reader. A linked series only
// appears once even if each method arrived in its own delivery.
function studyTitles(choices,defs){
  const found=[],seen=new Set();
  for(const item of choices.values()){
    for(const n of Object.keys(item.entries)){
      if(seen.has(item.id+'/'+n))continue;
      const group=studyGroup(choices,item.id,+n,defs);
      const members=group.rows.filter(r=>group.selected.has(r.key));
      for(const m of members)seen.add(m.key);
      const anchor=members.find(m=>m.series)||members[0];
      found.push({title:group.title,id:anchor.item.id,index:anchor.index,
        aliases:members.map(m=>m.label),count:members.length,when:item.when});
    }
  }
  return found;
}

function studyLibrary({panel,host,access,store,base,defs,mark,selectProject,selectStudy,loadOlder}){
  const projects=studyProjects(access,store,base);
  const shelf=document.createElement('section');
  shelf.id='scShelf';
  shelf.setAttribute('aria-label','Mes sujets');
  shelf.innerHTML=
    '<div class="scLine slHead"><label for="scSearch">Mes sujets</label>'+
    '<button type="button" class="a44-btn primary" id="scNew">+ Nouveau sujet</button></div>'+
    '<div class="scLine"><input id="scSearch" type="search" autocomplete="off" placeholder="Rechercher un sujet" aria-controls="scMatches">'+
    '<button type="button" class="a44-btn" id="scShowAll" aria-controls="scMatches">Voir tout</button></div>'+
    '<div id="scMatches" hidden><p id="scFound" aria-live="polite"></p><ul id="scResults"></ul></div>'+
    '<form id="scCreate" hidden><label for="scName">Titre du nouveau sujet</label>'+
    '<p>Tu commences avec 20 ateliers vierges. Tes réponses seront sauvegardées séparément dans ce navigateur.</p>'+
    '<div class="scLine"><input id="scName" required maxlength="180" autocomplete="off" placeholder="Donne un titre à ton sujet">'+
    '<button class="a44-btn primary" type="submit">Créer le sujet</button></div>'+
    '<p id="scCreateError" role="alert" hidden></p></form>'+
    '<h2 id="scActiveTitle" tabindex="-1" hidden></h2>';
  panel.prepend(shelf);
  const get=id=>shelf.querySelector('#'+id);
  const query=get('scSearch'),all=get('scShowAll'),results=get('scResults'),matches=get('scMatches');
  const form=get('scCreate'),name=get('scName'),add=get('scNew'),error=get('scCreateError');
  const title=get('scActiveTitle');
  let remote=[],timer,more=false,draft=false,waiting=null,busy=false;
  const key=value=>value.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('fr')
    .replace(/[^\p{L}\d]+/gu,' ').trim();
  function hide(){
    clearTimeout(timer);
    matches.hidden=true;
    results.replaceChildren();
    all.textContent='Voir tout';
    all.setAttribute('aria-expanded','false');
  }
  function search(){
    if(!projects.valid())return;
    clearTimeout(timer);
    const words=key(query.value).split(' ').filter(Boolean);
    const rows=[];
    let unavailable=false;
    try{
      const local=projects.list(),counts=new Map();
      for(const p of local)if(!p.legacy)counts.set(p.title,(counts.get(p.title)||0)+1);
      const repeated=new Set([...counts].filter(([,count])=>count>1).map(([title])=>title));
      for(const p of local){
        let detail=p.legacy?'Anciennes réponses sur cet appareil':
          'Sur cet appareil · '+new Date(p.created).toLocaleString('fr-CA',{dateStyle:'medium',timeStyle:'short'});
        if(!p.legacy&&repeated.has(p.title)){
          detail='Projet '+counts.get(p.title)+' · '+detail;
          counts.set(p.title,counts.get(p.title)-1);
        }
        rows.push({title:p.title,detail,open:()=>selectProject(p)});
      }
    }catch{unavailable=true}
    for(const r of remote){
      const detail='Reçu · '+r.count+' atelier'+(r.count>1?'s':'')+(r.when?' · '+r.when:'');
      rows.push({...r,detail,open:()=>selectStudy(r.id,r.index)});
    }
    matches.hidden=false;
    all.setAttribute('aria-expanded','true');
    all.textContent='Fermer';
    results.replaceChildren();
    for(const r of rows){
      const match=[r.title,...r.aliases||[]].some(v=>{
        const text=key(v);
        return words.every(w=>text.includes(w));
      });
      if(!match)continue;
      const li=document.createElement('li');
      const button=document.createElement('button');
      button.type='button';
      button.disabled=busy;
      const small=document.createElement('small');
      small.textContent=r.detail;
      button.textContent=r.title;
      button.append(small);
      button.onclick=()=>{if(!busy&&projects.valid()){mark();r.open()}};
      li.append(button);
      results.append(li);
    }
    const n=results.childElementCount;
    get('scFound').textContent=(n?n+' sujet'+(n>1?'s':''):'Aucun sujet trouvé')+(more?' · D’autres études sont disponibles.':'')+
      (unavailable?' · Lecture des sujets locaux indisponible.':'');
    // An empty query is the explicit “Voir tout” action. It needs to reach
    // the same older subjects as a typed search, including split series.
    if(more&&!busy)timer=setTimeout(loadOlder,words.length?250:0);
  }
  query.oninput=()=>{mark();search()};
  query.onkeydown=e=>{
    if(e.key==='Escape'){hide();return}
    if(e.key==='Enter'){
      e.preventDefault();
      if(matches.hidden)search();
      else if(!more&&results.childElementCount===1)results.querySelector('button').click();
    }
  };
  all.onclick=()=>{mark();if(matches.hidden){query.value='';search()}else hide()};
  function promptForName(){
    mark();
    hide();
    error.hidden=true;
    name.focus();
    form.scrollIntoView({block:'nearest'});
  }
  add.onclick=()=>{
    if(busy)return;
    mark();
    if(draft){waiting=null;promptForName()}
    else selectProject({draft:true,key:'syn-jh-blank:'+uid(),title:'',user:access.account()});
  };
  host.addEventListener('click',e=>{
    const button=e.target.closest('[data-open]');
    if(!draft||!button)return;
    e.preventDefault();
    e.stopImmediatePropagation();
    waiting=button.dataset.open;
    promptForName();
  },true);
  form.onsubmit=async e=>{
    e.preventDefault();
    if(busy||!draft||!projects.valid())return;
    if(!name.value.trim()){
      error.textContent='Donne un titre à ton sujet.';
      error.hidden=false;
      name.focus();
      return;
    }
    const next=waiting;
    let p;
    try{p=projects.create(name.value)}
    catch{
      error.textContent='Impossible d’enregistrer le sujet sur cet appareil. Vérifie l’espace disponible.';
      error.hidden=false;
      return;
    }
    await selectProject(p);
    if(next!==null&&!draft&&projects.valid())host.querySelector('[data-open="'+next+'"]')?.click();
  };
  return {
    projects,
    show(p,reading,focus){
      draft=!!p?.draft;
      title.hidden=!p||draft||reading;
      title.textContent=title.hidden?'':p.title;
      form.hidden=!draft;
      if(!draft){waiting=null;name.value='';error.hidden=true}
      if(focus){
        query.value='';
        hide();
        if(draft)promptForName();
        else if(!title.hidden){title.focus({preventScroll:true});panel.scrollIntoView({block:'start'})}
      }
    },
    update(choices,hasMore){
      more=hasMore;
      remote=studyTitles(choices,defs);
      if(!matches.hidden)search();
    },
    busy(value){
      busy=value;
      add.disabled=form.querySelector('button').disabled=value;
      for(const b of results.querySelectorAll('button'))b.disabled=value;
    }
  };
}
