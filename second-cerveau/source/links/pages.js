const pageScopes={
  'jesus-relation':'faith', 'bible-canvas':'faith',prayer:'faith','agent-ia':'reflection',
  'software-engineering':'projects', 'jehovah-ateliers':'faith', 'mon-chemin':'faith',
  'pro-ece':'ece', 'synapse-engineer-academy':'projects', 'atelier-genie-logiciel':'projects',
  'field-guide':'field','synapse-vr-2d':'synapse','synapse-vr-lab':'projects','mes-projets':'projects',
  'transfer':'backup'
};
const asScope=name=>scopeOf(has(pageScopes,name)?pageScopes[name]:name);
// Match known bubble families in memory only. Unknown labels stay in Synapse.
function bubbleArea(node){
  if(node?.center)return 'faith';
  const name=String(node?.label||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  for(const [area,pattern] of [
    ['faith',/jehovah|jesus|biblique|priere|spirituel|\bfoi\b/],
    ['psychology',/psycholog|emotion|sante mentale/],
    ['finance',/financ|budget|epargne/],
    ['agri',/agr[io]|maraich|ferme/],
    ['ece',/\bece\b|electronique|embarque/],
    ['projects',/logiciel|software|devops|projet/],
    ['career',/emploi|travail|carriere|metier/],
    ['learning',/apprentiss|ecole|cours|etude/]
  ])if(pattern.test(name))return area;
  return 'synapse';
}
function bubble(panel,node){
  const title=panel.querySelector('h3'),area=bubbleArea(node);
  if(title&&area!=='synapse')mount(panel,area,{after:title,compact:true,dark:true});
}
const byId=id=>document.getElementById(id);
// All routes stay within the current build. Only a fixed activity name
// travels in a URL. A new document must check its own profile before opening.
const mainTabs={map:'map',tasks:'tasks',schedule:'schedule',learning:'learning',memory:'memory',
  review:'review',kaizen:'kaizen',synapse:'synapse',reflection:'agent-ia',faith:'jesus-relation',backup:'backup'};
const files={ece:'pro-ece.html#parcours',evidence:'pro-ece.html#experience',career:'pro-ece.html#metiers',
  farm:'pro-ece.html#farm',projects:'mes-projets.html',field:'field-guide.html',
  psychology:'index.html?agripilot=togo'};
const inAgri=k=>k==='agri'||k==='finance';
const canVisit=k=>has(mainTabs,k)||inAgri(k)||has(files,k);
const getTab=k=>has(mainTabs,k)&&document.querySelector('button.tab[data-page="'+mainTabs[k]+'"]');
function visit(k){
  if(!canVisit(k)||!storageKey())return;
  if(has(files,k)){
    location.replace('./'+files[k]);
    return;
  }
  if(inAgri(k)){
    window.WelsonAgri?.open(k);
    return;
  }
  const tab=getTab(k);
  if(!tab)return;
  if(!tab.classList.contains('active'))tab.click();
  if(k==='faith')document.querySelector('button[data-rel-sheet="bilan"]')?.click();
  requestAnimationFrame(()=>{
    const host=byId('page-'+mainTabs[k])?.querySelector('[data-welson-links]');
    host?.scrollIntoView({block:'center'});
    host?.shadowRoot?.querySelector('.strip')?.focus({preventScroll:true});
  });
}
function destination(root,item,k,tip){
  const sameAgri=inAgri(k)&&item.visitAgri;
  // Existing modals, fullscreen and unsaved editors stay open in their own tab.
  const here=sameAgri||(!document.querySelector('dialog[open]')&&!document.fullscreenElement&&
    window===window.top&&!byId('page-'+mainTabs[k])?.hasAttribute('data-link-draft')&&
    (getTab(k)||(inAgri(k)&&window.WelsonAgri)));
  const el=element(root,here?'button':'a',null,'route');
  el.dataset.destination=k;
  const copy=element(el,'span');
  element(copy,'b',scopes[k][0]);
  element(copy,'span',tip);
  element(el,'span',here?'›':'↗','arrow').setAttribute('aria-hidden','true');
  if(here){
    el.type='button';
    el.onclick=()=>{
      if(storageKey()!==item.key)return refresh();
      closeLinks();
      if(sameAgri)item.visitAgri(k);else visit(k);
    };
  }else{
    const direct=has(files,k)&&activeKey===PREFIX+'local';
    el.href=direct?'./'+files[k]:'./index.html#liens-'+k;
    el.target='_blank';el.rel='noopener noreferrer';
    el.setAttribute('aria-label',scopes[k][0]+' · '+tip+' (nouvel onglet)');
  }
}
function followRoute(){
  if(!document.querySelector('.app > #page-map')||window!==window.top)return;
  const hash=location.hash;
  if(hash==='#instant'){instant.open();return}
  if(hash==='#influence'||hash.startsWith('#influence-')){const area=hash.slice(11);influence.open(area);return}
  const k=hash==='#bilan-liens'?'faith':hash==='#liens'?'kaizen':hash.startsWith('#liens-')?hash.slice(7):'';
  if(!canVisit(k)||!activeKey)return;
  if(hash.startsWith('#liens-'))history.replaceState(history.state,'',location.pathname+location.search);
  visit(k);
}
function focusTask(id){
  const target=Array.from(document.querySelectorAll('#taskList [data-donetask]')).find(el=>el.dataset.donetask===id);
  target?.closest('.taskline')?.scrollIntoView({block:'center'});
  target?.focus({preventScroll:true});
}
const prepareField=(field,label)=>({label,run(value){
  if(!field||!field.isConnected)return false;
  if(field.value.trim())return 'Ton brouillon est conservé. Utilise un champ vide pour préparer ce geste.';
  field.value=value;
  field.dispatchEvent(new Event('input',{bubbles:true}));
  requestAnimationFrame(()=>{field.scrollIntoView({block:'center'});field.focus()});
  return true;
}});
function installSection(page){
  if(!page.id.startsWith('page-'))return;
  const name=page.id.slice(5),scope=asScope(name);
  if(name==='kaizen'||name==='review'){
    page.addEventListener('input',e=>{
      if(e.target.matches('textarea'))page.setAttribute('data-link-draft','');
    });
  }
  if(name==='synapse'){
    // Keep the VR interface in its native mirrored toolbar.
    if(page.classList.contains('sv-native'))return;
    const target=page.querySelector('.syn-minimal');
    if(target)mount(target,scope,{compact:true,dark:true,before:target.querySelector('.syn-min-tools')});
    return;
  }
  if(name==='jesus-relation'){
    const form=page.querySelector('.rel-shell');
    mount(form,scope,{relation:true,before:byId('relContent')});
    return;
  }
  if(name==='kaizen'){
    mount(page,scope,{after:page.querySelector('.kz-head'),prepare:prepareField(page.querySelector('.kz-card textarea'),'Préparer mon plan Kaizen')});
    return;
  }
  if(name==='review'){
    mount(page,scope,{compact:true,prepare:prepareField(byId('improve'),'Préparer mon prochain essai')});
    return;
  }
  if(name==='schedule'){
    const first=q=>page.querySelector('.routine-card '+q);
    const rows={morning:first('.time-row'),lunch:first('.rest'),sport:first('.sport'),study:first('.bible')};
    if(rows.morning&&!page.querySelector('[data-welson-routine]')){
      const host=document.createElement('div');host.dataset.welsonRoutine='';host.hidden=true;
      const root=host.attachShadow({mode:'open'});element(root,'style',css);
      const box=element(root,'div',null,'intent habit');
      const caption=element(box,'strong',null,'tag'),text=element(box,'p'),trigger=element(box,'button');
      trigger.type='button';rows.morning.after(host);
      const routineItem={routine:true,host,rows,caption,text,trigger};
      slots.add(routineItem);paint(routineItem);
    }
  }
  if(name==='map'){
    // Reuse the existing strip. Keep the single return control in the private hub intact.
    const item=mount(page,scope,{compact:true});
    if(!item)return;
    const sync=()=>{
      const focused=page.classList.contains('jhIsolated');
      if(focused===item.host.classList.contains('jhFocus'))return;
      item.host.classList.toggle('jhFocus',focused);
      item.scope=focused?'faith':scope;
      item.host.dataset.welsonLinks=item.scope;
      paint(item);
    };
    new MutationObserver(sync).observe(page,{attributes:true,attributeFilter:['class']});
    sync();
    return;
  }
  mount(page,scope,{compact:true});
}
function installMain(app){
  // The map card is installed in a DOMContentLoaded handler of the cloud module.
  if(document.readyState==='complete')practiceView.mount();
  else window.addEventListener('DOMContentLoaded',practiceView.mount,{once:true});
  for(const page of app.querySelectorAll(':scope > .page'))installSection(page);
  // New tabs created by extensions share the same controls, even with an unknown id.
  new MutationObserver(changes=>{
    for(const change of changes)for(const node of change.addedNodes)
      if(node.matches?.('.page[id^=page-]'))installSection(node);
  }).observe(app,{childList:true});
  const handleDialog=node=>{
    if(node.id==='jhCenter'){
      const home=node.querySelector('.jhHome');
      if(home)mount(home,'faith',{before:home.querySelector('.jhGrid'),compact:true});
    }
    if(node.id==='welson-ece-dialog'){
      const frame=node.querySelector('iframe');
      const attach=()=>{
        const answer=frame?.contentDocument?.getElementById('response');
        if(answer&&!answer.dataset.welsonConnected){
          answer.dataset.welsonConnected='1';
          observeWriting(frame.contentDocument,true);
          mount(answer,'ece',{compact:true,dark:true});
        }
      };
      frame?.addEventListener('load',attach);
      attach();
    }
  };
  document.querySelectorAll('dialog').forEach(handleDialog);
  new MutationObserver(changes=>{
    for(const change of changes)for(const node of change.addedNodes)
      if(node.tagName==='DIALOG')handleDialog(node);
  }).observe(document.body,{childList:true});
  window.addEventListener('hashchange',followRoute);
  followRoute();
}
function installPage(){
  const file=location.pathname.split('/').pop().replace(/\.html$/,'');
  const area=asScope(file);
  const one=q=>document.querySelector(q);
  if(file==='pro-ece'){
    const draw=()=>{
      const route=location.hash.slice(1).split('-')[0];
      const scope=({farm:'farm',experience:'evidence',metiers:'career'})[route]||area;
      const previous=one('body > [data-welson-links]');
      if(previous?.dataset.welsonLinks===scope)return;
      previous?.remove();
      mount(document.body,scope,{after:one('body > header'),compact:true,inset:true});
    };
    draw();window.addEventListener('hashchange',draw);return;
  }
  if(file==='field-guide'){
    const dock=one('#visionDialog.eye #dock');
    if(dock){
      const coach=dock.querySelector('.ece-coach');
      mount(dock,area,{compact:true,brief:true,dark:true,after:coach});
    }
    mount(one('main'),area,{compact:true});
    return;
  }
  if(file==='mes-projets'||file==='synapse-vr-lab'){
    mount(byId('home'),area,{after:one('#home header'),compact:true,dark:true});
    mount(one('#missionBody')?.parentElement,area,{before:byId('missionBody'),compact:true,dark:true});
    return;
  }
  if(file==='mon-chemin'){
    const inside=byId('inside');
    mount(inside,area,{after:byId('lock'),compact:true});
    new MutationObserver(()=>{if(inside.hidden)closeLinks()}).observe(inside,{attributes:true,attributeFilter:['hidden']});
    return;
  }
  if(file==='synapse-vr-2d'){mount(one('.toolbar'),area,{compact:true,brief:true,dark:true});return}
  const target=one('main')||document.body;
  mount(target,area,{compact:true,dark:area==='projects',after:target.querySelector('.topbar')});
}
function start(){
  read();
  observeWriting(document);
  // Prevent global keyboard shortcuts in full-screen tools from closing the parent view.
  window.addEventListener('keydown',ev=>{
    if(!current)return;
    ev.stopImmediatePropagation();
    if(ev.key==='Escape'){ev.preventDefault();closeLinks()}
  },true);
  const app=document.querySelector('.app:has(#page-map)');
  instant.start(app);
  influence.start(app);
  if(app)installMain(app);else installPage();
  window.addEventListener('storage',e=>{
    if(!e.key||e.key===AUTH||e.key===META||e.key.startsWith(PREFIX))refresh();
  });
  window.addEventListener('secondbrain:auth-change',()=>{
    refresh();instant.pull();if(location.hash.startsWith('#liens-'))followRoute();
  });
  window.addEventListener('focus',refresh);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('pagehide',()=>{clearTimeout(expires);closeLinks();channel?.close();channel=null;channelKey='';transient=null;revision++});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(expires);else refresh()});
  new MutationObserver(()=>{
    refresh();
    instant.pull();
    if(location.hash.startsWith('#influence')||location.hash==='#instant'||location.hash.startsWith('#liens-')||location.hash==='#liens'||location.hash==='#bilan-liens')followRoute();
  }).observe(document.documentElement,{attributes:true,attributeFilter:['data-syn-lock']});
  nextRefresh();
}
read();
function undoFinish(){
  return commit(s=>{
    if(s.paused)return s;
    const today=day(Date.now());
    const log=s.log.filter(e=>e.from!=='tasks'||e.kind!=='finished'||day(e.at)!==today);
    return log.length===s.log.length?s:{...s,log};
  });
}
window.WelsonLinks=Object.freeze({mount,signal,advice,bubble,bubbleArea,undoFinish,infer});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
