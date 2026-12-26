// Loaded inside the biblical editor only, after its account check.
// An incoming collection is an immutable template. Edits use a separate key.
function connectStudies({host,topic,dialog,base,activate,exportActive}) {
  const access = window.synStudyAccess;
  const store = window.synapseWorkshopRecovery;
  const panel = document.createElement('section');
  panel.id = 'synapseConnect';
  panel.setAttribute('aria-label', 'Études reçues');
  panel.innerHTML = '<label for="scCollection">Étude ouverte</label><div class="scLine"><select id="scCollection"><option value="">Mes réponses sur cet appareil</option></select><button type="button" class="a44-btn" id="scRefresh">Actualiser</button></div><p role="status" aria-live="polite"></p><a href="./index.html#jehovah" hidden>Se connecter dans Synapse</a>';
  const style = document.createElement('style');
  style.textContent = '#synapseConnect{border-left:4px solid #80603c;padding:14px 18px;background:#fffaf3;margin:18px 0;border-radius:0 12px 12px 0;color:#453823}#synapseConnect label{font-weight:650}#synapseConnect .scLine{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}#scCollection{padding:10px;font:inherit;flex:1;min-width:min(100%,230px);width:100%;max-width:100%;color:inherit;border:1px solid #bfad95;border-radius:8px;background:white}#synapseConnect p{font-size:14px;margin:7px 0 0;overflow-wrap:anywhere}#synapseConnect a{color:#614b33;font-weight:600}#scReturn{margin-top:8px}';
  document.head.append(style);
  document.querySelector('.theme').before(panel);
  const select=panel.querySelector('select'), refresh=panel.querySelector('button'), status=panel.querySelector('p');
  const controls=host.lastElementChild;
  const extra = document.createElement('button');
  extra.type='button';extra.id='scExport';extra.className='a44-btn';extra.textContent='Exporter cette étude';extra.hidden=true;
  host.append(extra);
  const back = document.createElement('button');
  back.id='scReturn';back.type='button';back.className='a44-btn';back.hidden=true;back.textContent='Retrouver mes anciennes réponses';
  panel.append(back);
  extra.onclick=()=>{if(access.ready() && selected)exportActive()};
  let choices=new Map(), selected='', switching=false, touched=false, localTopic=topic.value;
  const mark=()=>{touched=true};
  host.addEventListener('click',mark,true);
  topic.addEventListener('input',mark);
  const label = str=>typeof str==='string' ? str.slice(0,12000) : '';
  const validId = v=>typeof v==='string' && /^[a-zA-Z0-9_-]{1,80}$/.test(v);
  function activity(raw,i){
    const x={};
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
    return {id:row.delivery_id,user,key:'syn-jh-connect-v1:'+user+':'+row.delivery_id,title:label(pack.topic),entries,count,when:label(row.created_at).slice(0,10)};
  }
  function report(){
    const current=choices.get(selected);
    status.textContent=current?'Synapse Connect · '+current.count+' atelier(s) reçu(s). Tes modifications restent sur cet appareil.':'Tes réponses d’origine sont conservées sur cet appareil.';
  }
  function busy(value){
    switching=value;select.disabled=refresh.disabled=back.disabled=value;
  }
  async function choose(id,auto=false){
    const item=choices.get(id);
    if((id&&!item)||switching||!access.ready()||dialog.open){select.value=selected;return}
    busy(true);
    try{
      const key=item?.key||base;
      await store.init(key);
      if(dialog.open||!access.ready()||(item&&item.user!==access.account())||(auto&&touched))return;
      if(!selected)localTopic=topic.value;
      activate(key,item?.entries||{});
      topic.value=item?.title||localTopic;
      selected=id;
      controls.hidden=!!id;
      controls.style.display=id?'none':'';
      extra.hidden=back.hidden=!id;
      report();
    }finally{select.value=selected;busy(false)}
  }
  async function receive(auto,quiet=false){
    if(switching||!access.ready())return;
    if(!access.account()){
      status.textContent='Connecte ton compte Synapse pour afficher les études reçues.';
      refresh.hidden=true;panel.querySelector('a').hidden=false;return;
    }
    busy(true);
    if(!quiet)status.textContent='Recherche des études reçues…';
    let first='';
    try {
      const account=access.account();
      const rows=await access.studies();
      if(!access.ready()||account!==access.account()||!Array.isArray(rows))throw Error();
      const next=new Map();
      for(const row of rows){const item=parse(row,account);if(item)next.set(item.id,item)}
      if(selected&&!next.has(selected))throw Error();
      const fresh=quiet&&[...next.keys()].some(k=>!choices.has(k));
      choices=next;
      while(select.options.length>1)select.remove(1);
      for(const item of choices.values()){
        const o=new Option(item.title+' · '+item.when,item.id);select.add(o);
      }
      select.value=selected;
      first=choices.keys().next().value;
      if(fresh)status.textContent='Nouvelle étude reçue. Tu peux la choisir dans la liste sans quitter ton travail.';
      else if(!first)status.textContent='Aucune étude reçue pour ce compte.';
      else if(!selected)status.textContent='Études reçues disponibles dans la liste. Tes réponses locales sont conservées.';
      else report();
    } catch {
      status.textContent='Études distantes indisponibles. Tes réponses restent accessibles. Réessaie avec Actualiser.';
    }finally{busy(false)}
    if(auto&&first&&!touched&&!dialog.open)await choose(first,true);
  }
  select.onchange=()=>{mark();choose(select.value)};
  back.onclick=()=>{mark();choose('')};
  refresh.onclick=()=>receive(false);
  // Refresh the list on return. Never replace an open workshop or a selection.
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&access.account()&&!switching)receive(false,true);
  });
  receive(true);
}
