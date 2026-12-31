// Only a closed set of topics and dates may enter the advice engine.
// Messages are read locally on explicit paste/import. Never read the clipboard.
const instant=(()=>{
  const local=PREFIX+'local',week=7*DAY;
  let owner='',data=null,card=null,version=0,busy=false,channel=null,serial=0,notice='',poll;
  const valid=key=>key&&key===activeKey&&storageKey()===key&&!problem;
  const cacheName=key=>key+':chat.v1';
  const storeFor=key=>key===local?localStorage:sessionStorage;
  function clean(raw){
    if(!raw||typeof raw.enabled!=='boolean'||!raw.topics||typeof raw.topics!=='object'||Array.isArray(raw.topics))return null;
    const topics={},now=Date.now();
    for(const [kind,stamp] of Object.entries(raw.topics)){
      if(has(intents,kind)&&Number.isSafeInteger(stamp)&&stamp*1000>now-week&&stamp*1000<=now+60000)topics[kind]=stamp;
    }
    const date=v=>Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
    return {enabled:raw.enabled,topics,changed_at:date(raw.changed_at),checked_at:date(raw.checked_at)};
  }
  function load(key){
    try{return clean(JSON.parse(storeFor(key).getItem(cacheName(key))))}catch{return null}
  }
  function accept(raw,broadcast=false){
    const next=clean(raw);
    if(data&&next&&Date.parse(next.changed_at)<Date.parse(data.changed_at))return;
    if(JSON.stringify(next)===JSON.stringify(data))return;
    data=next;version++;
    try{
      const key=cacheName(owner),store=storeFor(owner);
      if(data)store.setItem(key,JSON.stringify(data));else store.removeItem(key);
    }catch{}
    if(broadcast)try{channel?.postMessage({type:'topics',data})}catch{}
  }
  function identify(){
    const key=problem?'':activeKey;
    if(key===owner)return;
    if(owner&&owner!==local)try{sessionStorage.removeItem(cacheName(owner))}catch{}
    card?.forget();channel?.close();channel=null;serial++;version++;owner=key;busy=false;notice='';
    data=owner?load(owner):null;
    if(card){card.input.value='';card.file.value='';card.preview.replaceChildren();card.apply.hidden=true}
    if(owner&&owner!==local&&typeof BroadcastChannel==='function'){
      try{
        // Only sanitized codes and dates cross between matching, verified tabs.
        channel=new BroadcastChannel('welson.chat.v1:'+key.slice(PREFIX.length));
        channel.onmessage=({data:packet})=>{
          if(!valid(key)||owner!==key||packet?.type!=='topics'||busy||!clean(packet.data))return;
          accept(packet.data);refresh();window.dispatchEvent(new Event('welson:change'));
        };
      }catch{}
    }
  }
  function list(now){
    identify();
    if(!owner||!data?.enabled||latest.paused||latest.manual)return [];
    return Object.entries(data.topics).map(([kind,t])=>({kind,at:t*1000}))
      .filter(t=>now-t.at<week).sort((a,b)=>b.at-a.at);
  }
  async function transfer(request){
    const key=owner,cloud=window.SecondBrainCloudV52;
    if(!valid(key)||busy)return;
    const writing=request!==undefined;
    if(key===local&&!writing)return;
    if(key!==local&&!cloud?.chatTopics)return;
    const job=++serial;
    busy=true;render();
    try{
      let next;
      if(key===local){
        const topics=request==='clear'?{}:{...data?.topics};
        if(Array.isArray(request))for(const k of request)topics[k]=Math.floor(Date.now()/1000);
        next={enabled:request!=='pause',topics,changed_at:new Date().toISOString()};
      }else{
        const id=cloud.getAccountId();
        if(!id||key!==PREFIX+'user:'+id)return;
        next=await cloud.chatTopics(id,request);
      }
      if(job!==serial||!valid(key))return;
      if(next&&!clean(next))throw Error('Format');
      accept(next,true);
      if(writing){
        notice=request==='clear'?'Thèmes effacés.':request==='pause'?'Réception suspendue.':
          request==='resume'?'Réception réactivée.':key===local?'Thèmes appliqués sur cet appareil.':'Thèmes appliqués aux deux versions de ton compte.';
        if(card){card.preview.replaceChildren();card.apply.hidden=true;card.message.scrollIntoView({block:'nearest'})}
      }else if(!next)notice='Aucun flux de thèmes associé à ce compte.';
      else if(card?.error)notice='';
      if(card)card.error=false;
    }catch{
      if(job!==serial||!valid(key))return;
      notice=writing?'Envoi non confirmé. Vérifie ta connexion puis réessaie.':'Actualisation impossible. Les derniers thèmes disponibles restent utilisables.';
      if(card)card.error=true;
    }finally{
      if(job===serial){
        busy=false;refresh();window.dispatchEvent(new Event('welson:change'));
      }
    }
  }
  function reflectionAccess(){
    identify();
    if(!owner||!valid(owner))return 'locked';
    if(owner===local)return 'local';
    if(latest.paused||latest.manual||data?.enabled===false)return 'paused';
    return data?.enabled===true?'ready':'pending';
  }
  function pull(){
    if(document.hidden)return;
    read();identify();
    if(owner&&owner!==local&&!latest.paused&&!latest.manual)transfer();
    else render();
  }
  function previewEffects(){
    const {destinations,routeList}=card;
    routeList.replaceChildren();
    if(!destinations.open)return;
    const now=Date.now(),view=viewNow(now);
    if(!view.chat.length)return;
    let total=0;
    for(const k of Object.keys(chatChoices)){
      const choice=suggest(latest,k,now,view);
      if(choice?.hint?.via!=='chat')continue;
      total++;
      destination(routeList,{},k,choice.tip);
    }
    if(!total)element(routeList,'p','Ton dernier choix dans Welson ou une action récente a la priorité sur les thèmes reçus.','note');
  }
  function render(){
    identify();if(!card)return;
    const {host,status,stamp,summary,tags,toggle,clear,message,apply,tools,fetch,form}=card;
    const connected=owner&&owner!==local,disabled=latest.manual||latest.paused;
    const active=data?.enabled!==false,ok=!!owner&&!disabled;
    card.journal.hidden=!connected||disabled||!active; if(card.journal.hidden)card.forget();
    const entries=list(Date.now()),checked=data?.checked_at;
    const sig=JSON.stringify([version,owner,disabled,busy,notice,latest,transient?.hint,entries.map(t=>t.kind)]);
    if(sig===card.sig)return;
    card.sig=sig;
    const stale=checked&&Date.now()-Date.parse(checked)>3*3600000;
    setText(status,!owner?'En attente':disabled||!active?'En pause':!connected?'Mode local':!data?'Flux indisponible':stale?'À vérifier':checked?'Compte relié':'Compte connecté');
    setText(stamp,checked?'Dernière vérification le '+new Date(checked).toLocaleString('fr-CA',{dateStyle:'short',timeStyle:'short'}):
      connected?'La date de vérification apparaîtra ici.':'Mode local sur ce navigateur');
    setText(summary,!owner?'Ouvre le bon profil pour accéder aux thèmes.':disabled?'Réactive les liens et l’interprétation dans Welson.':
      !active?'Les thèmes sont en pause. Reprends la réception pour les utiliser.':
      connected?'Welson vérifie environ chaque heure les échanges ChatGPT accessibles, y compris Instant. Certains échanges peuvent manquer.':
      'Connecte-toi à Second Cerveau pour recevoir les thèmes sur tes appareils. Tu peux déjà essayer un message ici.');
    tags.replaceChildren();
    for(const t of entries){
      const chip=element(tags,'span',intents[t.kind][0]);
      chip.title=ago(t);chip.dataset.chatTopic=t.kind;
    }
    tags.hidden=!entries.length;card.destinations.hidden=!entries.length;previewEffects();message.hidden=!notice;setText(message,notice);
    tools.hidden=!owner;form.hidden=!ok||!active||!!(connected&&!data);
    toggle.hidden=!data;setText(toggle,active?'Suspendre les thèmes':'Reprendre les thèmes');
    clear.hidden=!data||!Object.keys(data.topics).length;
    fetch.hidden=!connected||disabled;
    for(const b of [toggle,clear,fetch,apply])b.disabled=busy;
    host.hidden=false;
  }
  // Ignore assistant completions, system messages, tools, attachments,
  // archived branches when an active branch is present, and credential-like text.
  function analyze(text,isFile=false){
    const found=new Map();
    function inspect(s){
      if(typeof s!=='string'||s.length>32000||/https?:\/\/|[\w.+-]+@\S+|\b(sk-|otp\b|secret\b|bearer\b|token\b|password\b|mot de passe|cl[ée] api|code de v[ée]rification)|\d{7,}/i.test(s))return;
      const key=detect(s);if(key)found.set(key,1+(found.get(key)||0));
    }
    if(!isFile)text.split(/\n+/).forEach(inspect);
    else{
      const parsed=JSON.parse(text);
      const chats=Array.isArray(parsed)?parsed:parsed?.conversations;
      if(!Array.isArray(chats))throw Error('Archive');
      for(const chat of chats){
        const nodes=chat?.mapping;
        if(!nodes||typeof nodes!=='object'||chat.is_temporary||chat.is_temporary_chat)continue;
        const readNode=n=>{
          const m=n?.message;
          if(m?.author?.role!=='user'||m.metadata?.is_visually_hidden_from_conversation||
            !['text','multimodal_text'].includes(m.content?.content_type)||!Array.isArray(m.content.parts))return;
          m.content.parts.forEach(inspect);
        };
        if(!chat.current_node)Object.values(nodes).forEach(readNode);
        else{
          let id=chat.current_node;const seen=new Set();
          while(typeof id==='string'&&Object.hasOwn(nodes,id)&&!seen.has(id)){
            seen.add(id);readNode(nodes[id]);id=nodes[id]?.parent;
          }
        }
      }
    }
    return [...found].sort((a,b)=>b[1]-a[1]).map(e=>e[0]);
  }
  function open(){
    if(!card)return;
    const tab=getTab('backup');
    if(!tab)return;
    if(!tab.classList.contains('active'))tab.click();
    requestAnimationFrame(()=>{card.host.scrollIntoView({block:'start'});card.title.focus({preventScroll:true})});
  }
  function start(app){
    identify();
    window.addEventListener('storage',e=>{
      if(!e.key||e.key===AUTH||e.key===META){read();identify();pull();return}
      if(owner===local&&e.key===cacheName(owner)){data=load(owner);version++;refresh()}
    });
    window.addEventListener('pagehide',()=>{
      clearInterval(poll);serial++;busy=false;
      if(card){card.input.value='';card.file.value='';card.preview.replaceChildren();card.apply.hidden=true}
    });
    if(!app||!byId('page-backup'))return;
    const host=document.createElement('div');host.id='welson-instant';
    byId('page-backup').prepend(host);
    const root=host.attachShadow({mode:'open'});element(root,'style',css);
    const panel=element(root,'section',null,'chat');
    const head=element(panel,'div',null,'chatHead');
    const title=element(head,'h2','ChatGPT · Instant');title.tabIndex=-1;
    const status=element(head,'span',null,'badge');
    const summary=element(panel,'p');
    const stamp=element(panel,'small');
    const tags=element(panel,'div',null,'topics');
    const journal=element(panel,'details');
    element(journal,'summary','Mes réflexions privées · effets possibles');
    const view=element(journal,'div');
    view.style.overflowWrap='anywhere';
    let ticket=0;
    function forget(){ticket++;journal.open=false;view.replaceChildren()}
    async function readPage(before=null){
      const key=owner,job=++ticket,cloud=window.SecondBrainCloudV52;
      const current=()=>job===ticket&&valid(key)&&journal.open&&!journal.hidden&&owner===key&&
        key===PREFIX+'user:'+cloud?.getAccountId()&&!latest.manual&&!latest.paused&&data?.enabled!==false;
      if(!current())return forget();
      view.textContent='Lecture en cours…';
      try{
        const rows=await cloud.privateReflections(cloud.getAccountId(),before);
        if(!current()){if(job===ticket)forget();return}
        view.replaceChildren();
        element(view,'small','Pistes à examiner · aucun XP automatique. Ferme ce volet pour masquer tes textes.');
        if(!rows.length)element(view,'p','Aucune autre réflexion disponible.');
        for(const row of rows){
          const block=element(view,'article');
          element(block,'h3',(row.spoken?'Message du ':'Reçu le ')+new Date(row.spoken||row.received).toLocaleString('fr-CA'));
          element(block,'p',row.body).style.whiteSpace='pre-wrap';
          for(const [scope,effect] of Object.entries(row.effects)){
            if(!has(scopes,scope))continue;
            const tagged=effectDirection(effect);
            element(block,'strong',scopes[scope][0]);
            if(own(influenceNames,scope)&&tagged.direction)element(block,'small',tagged.direction>0?'↑ Orientation favorable':'↓ À réorienter');
            element(block,'p',tagged.text);
          }
        }
        if(before)button(view,'Plus récentes',()=>readPage());
        if(rows.length===10)button(view,'Plus anciennes',()=>readPage(rows.at(-1).received));
      }catch{if(job===ticket)view.textContent='Lecture indisponible. Ferme puis rouvre ce volet.'}
    }
    journal.ontoggle=()=>journal.open?readPage():forget();
    window.addEventListener('pagehide',forget);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)forget()});
    const destinations=element(panel,'details');
    element(destinations,'summary','Voir les suggestions par activité');
    const routeList=element(destinations,'div',null,'routes');
    destinations.ontoggle=previewEffects;
    const message=element(panel,'div');message.setAttribute('role','status');
    const tools=element(panel,'div',null,'row');
    const fetch=button(tools,'Actualiser',()=>{notice='';pull()});
    button(tools,'RPG · Niveaux d’influence',()=>influence.open());
    const toggle=button(tools,'Suspendre les thèmes',()=>transfer(data?.enabled?'pause':'resume'));
    const clear=button(tools,'Effacer les thèmes',()=>{
      if(confirm(owner===local?'Effacer les thèmes locaux ?':'Effacer les thèmes ChatGPT des deux versions de ton compte ? Tes sauvegardes resteront intactes.'))transfer('clear');
    },'danger');
    const form=element(panel,'details');
    element(form,'summary','Appliquer un échange maintenant');
    element(form,'p','Colle tes propres messages depuis Instant ou choisis un fichier conversations.json. Le texte reste sur cet appareil. Vérifie les thèmes avant de les utiliser.','note');
    const input=element(form,'textarea');input.rows=3;input.autocomplete='off';input.spellcheck=false;
    input.placeholder='Ex. Je prépare une candidature.';input.setAttribute('aria-label','Mon message ChatGPT');
    const pick=element(form,'div',null,'row');
    const file=element(form,'input');file.type='file';file.accept='.json,application/json';file.hidden=true;
    const preview=element(form,'div',null,'topics');
    const apply=button(form,'Appliquer les thèmes',()=>{
      const keys=Array.from(preview.querySelectorAll('button[aria-pressed=true]'),b=>b.dataset.topic).filter(k=>has(intents,k));
      if(keys.length&&valid(owner)&&!latest.manual&&!latest.paused)transfer(keys);
    },'primary');apply.hidden=true;
    function display(keys){
      preview.replaceChildren();apply.hidden=!keys.length;
      notice=keys.length?'Désélectionne les thèmes que tu veux ignorer.':'Aucun thème reconnu. Essaie une phrase simple sans coordonnées ni identifiants.';
      for(const k of keys){
        const b=button(preview,intents[k][0],()=>{
          b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));
          apply.hidden=!preview.querySelector('[aria-pressed=true]');
        });
        b.dataset.topic=k;b.setAttribute('aria-pressed','true');
      }
      render();
    }
    button(pick,'Repérer les thèmes',()=>{const t=input.value;input.value='';display(analyze(t))},'primary');
    button(pick,'Choisir un fichier JSON',()=>file.click());
    file.onchange=async()=>{
      const f=file.files[0],key=owner;if(!f)return;file.value='';input.value='';preview.replaceChildren();apply.hidden=true;
      try{
        if(f.size>48*1024*1024)throw Error('Size');
        const text=await f.text();
        if(!valid(key)||key!==owner)return;
        display(analyze(text,true));
      }catch{
        if(valid(key)&&key===owner){notice='Fichier illisible ou trop volumineux. Utilise conversations.json de 48 Mo maximum.';render()}
      }
    };
    form.ontoggle=()=>{if(!form.open){input.value='';file.value='';preview.replaceChildren();apply.hidden=true}};
    element(panel,'small','Les thèmes alimentent les suggestions pendant sept jours. Les décisions explicitement orientées peuvent changer l’influence potentielle dans Kaizen. Les XP de pratique, tâches et réponses restent inchangés.');
    card={journal,forget,host,title,status,summary,stamp,tags,destinations,routeList,tools,toggle,fetch,clear,form,input,file,preview,apply,message};
    render();
    function wake(){
      clearInterval(poll);poll=setInterval(pull,60000);pull();
    }
    window.addEventListener('pageshow',wake);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)pull()});
    if(document.readyState==='complete')wake();
  }
  return {list,start,pull,open,render,reflectionAccess,revision:()=>version};
})();
