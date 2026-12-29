// Loaded inside the biblical editor only, after its account check.
// An incoming collection is an immutable template. Edits use a separate key.
function connectStudies({host,topic,dialog,base,activate,exportActive,defs,edit}) {
  const access = window.synStudyAccess;
  const store = window.synapseWorkshopRecovery;
  const panel = document.createElement('section');
  panel.id = 'synapseConnect';
  panel.setAttribute('aria-label', 'Études reçues');
  panel.innerHTML = `
    <div class="scLine scTop" id="scBrowse">
      <label for="scCollection">Mes ateliers reçus</label>
      <span id="scCount"></span>
    </div>
    <div class="scLine">
      <select id="scCollection"><option value="">Mes réponses sur cet appareil</option></select>
      <button type="button" class="a44-btn primary" id="scRead" aria-controls="scTopic" hidden>Lire le sujet complet</button>
      <button type="button" class="a44-btn" id="scRefresh">Actualiser</button>
    </div>
    <p role="status" aria-live="polite"></p>
    <button type="button" class="a44-btn" id="scOlder" hidden>Afficher les études précédentes</button>
    <a href="./index.html#jehovah" hidden>Se connecter dans Synapse</a>
    <article id="scTopic" aria-labelledby="scTopicTitle" hidden></article>
    <article id="scReview" aria-labelledby="scSubject" hidden>
      <select id="scMethod" aria-label="Atelier de cette étude" hidden></select>
      <header>
        <div class="srKicker" id="scNumber"></div>
        <h2 id="scSubject" tabindex="-1"></h2>
      </header>
      <div id="scThread"></div>
      <nav class="scLine" aria-label="Parcourir les ateliers reçus">
        <button type="button" id="scPrevious" class="a44-btn">← Précédent</button>
        <button type="button" id="scNext" class="a44-btn">Suivant →</button>
        <button type="button" id="scEdit" class="a44-btn primary">Ouvrir l’exercice</button>
      </nav>
    </article>`;
  document.querySelector('.theme').before(panel);
  const get=id=>panel.querySelector('#'+id);
  const select=get('scCollection'),refresh=get('scRefresh'),status=panel.querySelector('[role=status]');
  const review=get('scReview'),method=get('scMethod'),previous=get('scPrevious'),nextButton=get('scNext'),exercise=get('scEdit');
  const controls=host.lastElementChild;
  const extra = document.createElement('button');
  extra.type='button';extra.id='scExport';extra.className='a44-btn';extra.textContent='Exporter cette étude';extra.hidden=true;
  host.append(extra);
  const back = document.createElement('button');
  back.id='scReturn';back.type='button';back.className='a44-btn';back.hidden=true;back.textContent='Retrouver mes anciennes réponses';
  panel.append(back);
  const more=document.createElement('button');
  more.type='button';more.className='a44-btn';more.id='scExercises';more.hidden=true;
  more.setAttribute('aria-controls','atelierV44');
  panel.append(more);
  function expand(show){
    host.classList.toggle('scFolded',!show);
    more.setAttribute('aria-expanded',String(show));
    more.textContent=show?'Masquer les autres exercices':'Voir les autres exercices';
  }
  more.onclick=()=>expand(host.classList.contains('scFolded'));
  extra.onclick=()=>{if(access.ready()&&(selected||project&&!project.draft&&!project.legacy))exportActive()};
  let choices=new Map(), selected='', switching=false, touched=false, localTopic=topic.value;
  let pages=[],currentIndex=-1,loadedPages=1;
  const older=get('scOlder');
  const full=get('scTopic'),read=get('scRead');
  const view=new URLSearchParams(location.search).get('vue');
  const direct=view==='sujet';
  let reading=false,picked=null,project=null;
  const mark=()=>{touched=true};
  host.addEventListener('click',mark,true);
  topic.addEventListener('input',mark);
  const label = str=>typeof str==='string' ? str.slice(0,12000) : '';
  const validId = v=>typeof v==='string' && /^[a-zA-Z0-9_-]{1,80}$/.test(v);
  function activity(raw,i){
    const x={};
    if(label(raw?.bibleReferences))x.bibleReferences=label(raw.bibleReferences);
    if([1,2,10,11,19].includes(i) && Array.isArray(raw?.cards)){
      x.cards=raw.cards.slice(0,150).filter(c=>c && label(c.q) && label(c.a)).map((c,j)=>({
        id:'received-'+i+'-'+j,q:label(c.q),a:label(c.a),source:label(c.source),family:label(c.family),
        age:c.age==='old'?'old':'new',due:typeof c.due==='string' && /^\d{4}-\d\d-\d\d$/.test(c.due)?c.due:'',level:-1
      }));
      x.logs=[];
    }
    if(i===5 && Array.isArray(raw?.nodes)){
      const ids = new Set();
      x.nodes=raw.nodes.slice(0,30).filter(n=>n && validId(n.id) && !ids.has(n.id) && ids.add(n.id) && label(n.label) && Number.isFinite(n.x) && Number.isFinite(n.y))
       .map(n=>({id:n.id,label:label(n.label),x:Math.min(89,Math.max(11,n.x)),y:Math.min(90,Math.max(10,n.y))}));
      x.edges=(Array.isArray(raw.edges)?raw.edges:[]).slice(0,200).filter(e=>e && ids.has(e.from) && ids.has(e.to) && label(e.label))
       .map(e=>({from:e.from,to:e.to,label:label(e.label)}));
    }
    return x;
  }
  function parse(row,user){
    if(!row || row.user_id!==user || !/^[a-f0-9-]{36}$/i.test(row.delivery_id))return;
    const pack=row.pack;
    if(pack?.format!=='synapse-biblical-workshops-v1'||!label(pack.topic)||!pack.workshops)return;
    const entries={};
    for(let i=0;i<20;i++){
      const rec=pack.workshops[i];
      if(!rec || !Array.isArray(rec.answers) || rec.answers.length!==4 || !rec.answers.every(a=>typeof a==='string'&&a.length<=12000))continue;
      entries[i]={topic:label(rec.topic)||label(pack.topic),answers:rec.answers.slice(),interactiveV44:activity(rec.interactiveV44,i)};
    }
    const count=Object.keys(entries).length;
    if(!count)return;
    const created=label(row.created_at);
    return {id:row.delivery_id,user,key:'syn-jh-connect-v1:'+user+':'+row.delivery_id,title:label(pack.topic),entries,count,created,when:created.slice(0,10)};
  }
  const canRead=item=>item&&access.ready()&&access.account()===item.user;
  function setReading(value,focus=false){
    const current=choices.get(selected);
    const own=project&&shelf.projects.group(project,defs);
    reading=!!(value&&(own||canRead(current)));
    shelf.show(project,reading,focus);
    get('scBrowse').hidden=select.hidden=reading||!!project;
    full.hidden=!reading;
    host.classList.toggle('scReading',reading);
    read.hidden=project?(!own||project.legacy):!canRead(current);
    read.textContent=reading?(project?'Reprendre mes ateliers':'Voir les ateliers séparément'):'Lire le sujet complet';
    read.setAttribute('aria-expanded',String(reading));
    back.hidden=project?!project.legacy&&reading:!selected||reading;
    more.hidden=reading||current?.count!==1;
    if(reading){
      review.hidden=true;
      get('scThread').replaceChildren();
      get('scSubject').textContent='';
      topic.closest('.theme').hidden=true;
      const group=own||studyGroup(choices,selected,currentIndex,defs);
      if(picked&&group.rows.some(r=>picked.has(r.key)))group.selected=picked;
      showStudyTopic(full,group,defs,keys=>{
        if(!canRead(project||choices.get(selected))||switching)return;
        picked=keys;
        setReading(true,true);
      },get('scCornell')?.classList.contains('stHidden'));
      if(focus){
        get('scTopicTitle').focus({preventScroll:true});
        panel.scrollIntoView({block:'start'});
      }
    }else{
      picked=null;
      full.replaceChildren();
      showReview(focus);
    }
  }
  read.onclick=()=>{
    if(switching||dialog.open||!canRead(project||choices.get(selected)))return;
    mark();
    setReading(!reading,true);
    report();
  };
  function showReview(focus=false){
    const current=choices.get(selected);
    const visible=!!canRead(current);
    review.hidden=!visible;
    topic.closest('.theme').hidden=visible||!!project;
    host.classList.toggle('scReceived',visible);
    if(!visible){get('scThread').replaceChildren();get('scSubject').textContent='';return}
    const i=currentIndex;
    const entry=current.entries[i];
    if(!entry)return;
    method.replaceChildren();
    method.hidden=current.count===1;
    if(!method.hidden)for(const key of Object.keys(current.entries)){
      method.add(new Option('Atelier '+(+key+1)+' · '+defs[key][0],key));
    }
    method.value=String(i);
    const model=studyReview(entry,i,defs[i],current.annotations?.[i]);
    get('scNumber').textContent='Atelier '+(i+1)+' · '+defs[i][0];
    get('scSubject').textContent=model.subject.title;
    showStudyReview(get('scThread'),model);
    const position=pages.findIndex(p=>p.id===selected&&p.index===i);
    previous.disabled=position<=0;
    nextButton.disabled=position<0||position===pages.length-1;
    if(focus){
      get('scSubject').focus({preventScroll:true});
      review.scrollIntoView({block:'start'});
    }
  }
  function report(){
    if(project){
      status.textContent=reading||project.draft?'':'Les réponses de ce sujet sont sauvegardées dans ce navigateur.';
      return;
    }
    status.textContent=reading?'':selected?'Étude reçue. Tes modifications dans l’exercice restent sur cet appareil.':'Tes réponses d’origine sont conservées sur cet appareil.';
  }
  function busy(value){
    shelf.busy(value);
    switching=value;read.disabled=select.disabled=refresh.disabled=back.disabled=method.disabled=exercise.disabled=older.disabled=value;
  }
  async function choose(id,auto=false,index,focus=false,{local=null,complete=false}={}){
    const item=choices.get(id);
    if((id&&!canRead(item))||(local&&!canRead(local))||switching||!access.ready()||dialog.open){select.value=selected;return}
    busy(true);
    try{
      const key=local?.key||item?.key||base;
      const changed=id!==selected||project!==local;
      if(changed&&!local?.draft)await store.init(key);
      if(dialog.open||!shelf.projects.valid()||(auto&&touched))return;
      if(!selected&&!project)localTopic=topic.value;
      if(changed){
        activate(key,item?.entries||{});
        more.hidden=item?.count!==1;
        expand(more.hidden);
        picked=null;
      }
      project=local;
      topic.value=local?.title??item?.title??localTopic;
      selected=id;
      currentIndex=item?(item.entries[index]?index:Number(Object.keys(item.entries)[0])):-1;
      controls.hidden=!!id||!!project;
      controls.style.display=controls.hidden?'none':'';
      extra.hidden=!id&&(!project||project.draft||project.legacy);
      const openTogether=complete||auto&&item&&(direct||studyGroup(choices,selected,currentIndex,defs).grouped);
      setReading(openTogether,focus);
      report();
    }finally{select.value=selected;busy(false)}
  }
  function move(delta){
    if(switching||dialog.open)return;
    const pos=pages.findIndex(p=>p.id===selected&&p.index===currentIndex);
    const to=pages[pos+delta];
    if(pos!==-1&&to){mark();choose(to.id,false,to.index,true)}
  }
  previous.onclick=()=>move(-1);
  nextButton.onclick=()=>move(1);
  method.onchange=()=>{mark();choose(selected,false,Number(method.value))};
  exercise.onclick=()=>{
    if(!switching&&!dialog.open&&canRead(choices.get(selected)))edit(currentIndex,exercise);
  };
  async function receive(auto,quiet=false,loadMore=false){
    if(switching||!access.ready())return;
    if(!access.account()){
      status.textContent='Connecte ton compte Synapse pour afficher les études reçues.';
      refresh.hidden=true;panel.querySelector('a').hidden=false;return;
    }
    busy(true);
    if(!quiet)status.textContent='Recherche des études reçues…';
    let first='',initialIndex;
    try {
      const account=access.account();
      const parsed=[];
      // Retain already loaded pages on refresh and allow older originals to
      // rejoin their question supplement even across the 40-record boundary.
      let lastSize=0;
      const all=loadMore==='all';
      const limit=loadedPages+Number(loadMore===true);
      const seen=new Set();
      let fetched=0;
      for(let page=0;page<limit||all;page++){
        const rows=await access.studies(page*40);
        if(!access.ready()||account!==access.account()||!Array.isArray(rows))throw Error();
        const size=seen.size;
        for(const row of rows)seen.add(row?.delivery_id);
        if(rows.length===40&&size===seen.size)throw Error();
        fetched++;
        parsed.push(...rows.map(row=>parse(row,account)).filter(Boolean));
        lastSize=rows.length;
        if(lastSize<40)break;
      }
      const next=studyInbox(parsed);
      if(selected&&!next.has(selected))throw Error();
      loadedPages=fetched;
      older.hidden=lastSize<40;
      const fresh=quiet&&[...next.keys()].some(k=>!choices.has(k));
      // A shared index is only for navigation. Each delivery retains its own
      // account, editor key, export and original four fields, even on repeats.
      choices=next;
      pages=[];
      while(select.options.length>1)select.remove(1);
      const firstIndex=item=>Number(Object.keys(item.entries)[0]);
      for(const item of [...choices.values()].sort((a,b)=>firstIndex(a)-firstIndex(b))){
        const idx=firstIndex(item);
        const label=studySubject(item.title,item.count===1?defs[idx][0]:'Étude biblique',idx);
        const prefix=item.count===1?'Atelier '+(idx+1)+' · ':'';
        select.add(new Option(prefix+label.title+(item.when?' · '+item.when:''),item.id));
        for(const n of Object.keys(item.entries))pages.push({id:item.id,index:Number(n)});
      }
      const count=new Set(pages.map(p=>p.index)).size;
      get('scCount').textContent=count?count+' / 20 méthodes':'';
      select.value=selected;
      first=choices.keys().next().value;
      // When the latest item is a set of linked prompts, open its actual
      // subject. A direct study link can also reopen the last linked series.
      if(auto&&first){
        const links=new Map();
        for(const p of pages){
          const s=choices.get(p.id).series?.[p.index];
          if(!s)continue;
          if(!links.has(s.id))links.set(s.id,[]);
          links.get(s.id).push(p);
        }
        const latest=(direct?parsed:parsed.slice(0,1)).find(item=>links.get(item.id)?.length>1);
        const linked=links.get(latest?.id)?.[0];
        if(linked){first=linked.id;initialIndex=linked.index}
      }
      if(selected&&!dialog.open&&!(reading&&quiet&&!fresh))setReading(reading);
      if(fresh)status.textContent='Nouvelle étude reçue. Tu peux la choisir dans la liste sans quitter ton travail.';
      else if(project)report();
      else if(!first)status.textContent='Aucune étude reçue pour ce compte.';
      else if(!selected)status.textContent='Études reçues disponibles dans la liste. Tes réponses locales sont conservées.';
      else report();
    } catch {
      status.textContent='Études distantes indisponibles. Tes réponses restent accessibles. Réessaie avec Actualiser.';
    }finally{busy(false)}
    shelf.update(choices,!older.hidden&&loadMore!=='all');
    if(auto&&first&&!touched&&!dialog.open)await choose(first,true,initialIndex);
  }
  select.onchange=()=>{mark();choose(select.value)};
  back.onclick=()=>{mark();choose('',false,undefined,true)};
  refresh.onclick=()=>receive(false);
  older.onclick=()=>receive(false,false,true);
  // Refresh the list on return. Never replace an open workshop or a selection.
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&access.account()&&!switching)receive(false,true);
  });
  const shelf=studyLibrary({
    panel,host,access,store,base,defs,mark,
    selectProject:local=>choose('',false,undefined,true,{local,complete:!!local.legacy}),
    selectStudy:(id,index)=>choose(id,false,index,true,{complete:true}),
    loadOlder:()=>receive(false,false,'all')
  });
  dialog.addEventListener('close',()=>{
    if(project&&canRead(project)&&!reading)setReading(false);
  });
  // The standard entrance starts with the twenty reusable tools. Only an
  // explicit reading link should auto-open a previous authenticated study.
  // Keep the original offline grid and its quota-recovery path accessible.
  if(view==='nouveau'||access.account()&&!direct&&view!=='recus'){
    choose('',false,undefined,false,{local:{draft:true,key:'syn-jh-blank:'+uid(),title:'',user:access.account()}});
    receive(false);
  }else receive(true);
}
