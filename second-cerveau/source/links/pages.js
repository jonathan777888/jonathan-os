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
const prepareField=(field,label)=>({label,run(value){
  if(!field||!field.isConnected)return false;
  if(field.value.trim())return 'Ton brouillon est conservé. Utilise un champ vide pour préparer ce geste.';
  field.value=value;
  requestAnimationFrame(()=>{field.scrollIntoView({block:'center'});field.focus()});
  return true;
}});
function installSection(page){
  if(!page.id.startsWith('page-'))return;
  const name=page.id.slice(5),scope=asScope(name);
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
      slots.add({routine:true,host,rows,caption,text,trigger});
    }
  }
  if(name==='map'){
    // Reuse the existing strip. Keep the single return control in the private hub intact.
    const item=mount(page,scope,{compact:true});
    if(!item)return;
    const sync=()=>{
      const focused=page.classList.contains('jhIsolated');
      item.host.classList.toggle('jhFocus',focused);
      item.scope=focused?'faith':scope;
      item.host.dataset.welsonLinks=item.scope;
      paint();
    };
    new MutationObserver(sync).observe(page,{attributes:true,attributeFilter:['class']});
    sync();
    return;
  }
  mount(page,scope,{compact:true});
}
function installMain(app){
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
        if(answer)mount(answer,'ece',{compact:true,dark:true});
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
  if(location.hash==='#liens'||location.hash==='#bilan-liens'){
    const link=location.hash==='#bilan-liens';
    const id=link?'jesus-relation':'kaizen';
    document.querySelector('.tab[data-page="'+id+'"]')?.click();
    if(link)document.querySelector('button[data-rel-sheet="bilan"]')?.click();
    const target=document.querySelector('#page-'+id+' [data-welson-links]');
    if(target&&!target.hidden)target.scrollIntoView({block:'center'});
  }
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
  // Prevent global keyboard shortcuts in full-screen tools from closing the parent view.
  window.addEventListener('keydown',ev=>{
    if(!current)return;
    ev.stopImmediatePropagation();
    if(ev.key==='Escape'){ev.preventDefault();closeLinks()}
  },true);
  const app=document.querySelector('.app:has(#page-map)');
  if(app)installMain(app);else installPage();
  window.addEventListener('storage',e=>{
    if(!e.key||e.key===AUTH||e.key===META||e.key.startsWith(PREFIX))refresh();
  });
  window.addEventListener('secondbrain:auth-change',refresh);
  window.addEventListener('focus',refresh);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('pagehide',closeLinks);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-syn-lock']});
}
read();
window.WelsonLinks=Object.freeze({mount,signal,advice,bubble,bubbleArea});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
