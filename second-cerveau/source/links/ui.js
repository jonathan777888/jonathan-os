// Events contain a category only. No user input, page text, names or project IDs.
const BASE = new URL('.',location.href).pathname;
const PREFIX = 'welson.links.v1:'+BASE+':';
const META='second-brain-sync-meta-v52', AUTH='sb-wuhbalxjpcfemsxdnggp-auth-token';
const storageKey=()=>{
  try{
    if(document.documentElement.hasAttribute('data-syn-lock')||window.synStudyAccess?.ready()===false)return '';
    const c=window.SecondBrainCloudV52;
    if(c?.hasOtherAccountData?.()||c?.isRestorePending?.())return '';
    const owner=JSON.parse(localStorage.getItem(META)||'{}').userId;
    const user=JSON.parse(localStorage.getItem(AUTH)||'null')?.user?.id;
    const account=c?.getAccountId?.()||window.synStudyAccess?.account?.();
    if(!owner&&!user&&!account)return PREFIX+'local';
    if(!user||typeof user!=='string'||(owner&&owner!==user))return '';
    if(c||window.synStudyAccess){
      if(account!==user)return '';
      // Same tab only. An unverified external page may not display a linked history.
      sessionStorage.setItem(PREFIX+'verified',user);
    }
    if(sessionStorage.getItem(PREFIX+'verified')!==user)return '';
    return PREFIX+'user:'+user;
  }catch{return ''}
};
let problem='',activeKey='',latest=empty(),current=null;
const slots=new Set();
function read(){
  activeKey=storageKey();problem='';latest=empty();
  if(!activeKey){problem='Ouvre ton profil dans Second Cerveau pour activer les liens.';return}
  try{latest=decode(localStorage.getItem(activeKey))}
  catch{problem='Historique local illisible ou indisponible. Aucune donnée remplacée.'}
}
function commit(change){
  const previous=activeKey;
  read();
  if(!activeKey||problem||activeKey!==previous){refresh();return false}
  try{
    const next=change(latest);
    if(next===latest)return true;
    if(next===null)localStorage.removeItem(activeKey);
    else localStorage.setItem(activeKey,JSON.stringify(next));
    latest=next||empty();
  }catch{problem='Écriture impossible. Vérifie le stockage local.';paint();return false}
  paint();
  window.dispatchEvent(new Event('welson:change'));
  return true;
}
function signal(area,kind){
  if(!has(scopes,area)||!has(events,kind)||kind==='aim')return false;
  return commit(s=>record(s,area,kind))
}
function advice(area){
  read();return problem?null:suggest(latest,area);
}
function element(root,tag,text,cls){
  const n=document.createElement(tag);
  if(text)n.textContent=text;
  if(cls)n.className=cls;
  root.append(n);return n;
}
function button(root,label,cb,cls){
  const b=element(root,'button',label,cls);b.type='button';b.onclick=cb;return b;
}
const human = evt=>evt.kind==='aim'?'Repère personnel':scopes[evt.from][0];
const ago = evt=>new Date(evt.at).toLocaleDateString('fr-CA',{month:'short',day:'numeric'});
const privateScope=k=>['faith','psychology','reflection','review','personal'].includes(k);
function paint(){
  for(const item of slots){
    if(!item.host.isConnected){slots.delete(item);continue}
    const {host,trigger,caption,text,scope}=item;
    if(item.routine){
      const message=routine(latest),row=item.rows[latest.anchor];
      host.hidden=!activeKey||!message||!row;
      if(host.hidden)continue;
      if(row.nextElementSibling!==host)row.after(host);
      caption.textContent=aims[latest.aim][0]+' · 2 min';
      text.textContent=message;
      const setAt=latest.log.find(e=>e.kind==='aim')?.at||0;
      const done=latest.log.some(e=>e.kind==='habit'&&e.at>=setAt&&day(e.at)===day(Date.now()));
      trigger.textContent=done?'✓ Fait aujourd’hui · Annuler':'Je l’ai fait';
      trigger.setAttribute('aria-pressed',String(done));
      trigger.onclick=()=>commit(s=>{
        if(s.paused||routine(s)!==message)return s;
        return done?{...s,log:s.log.filter(e=>e.kind!=='habit'||day(e.at)!==day(Date.now()))}:record(s,'schedule','habit');
      });
      continue;
    }
    const tip=suggest(latest,scope);
    const locked=!activeKey;
    host.hidden=locked;
    caption.textContent='Welson'+(latest.paused?' · En pause':tip?.aim?' · '+tip.aim:tip?' · '+human(tip.cause||{kind:'aim'})+' → '+scopes[scope][0]:' · Liens entre activités');
    text.textContent=problem|| (latest.paused?'Reprendre les liens':tip?
      (item.brief?'Mon prochain geste':tip.tip):
      item.relation?'Choisir ce que mon bilan changera ailleurs':'Choisir mon prochain petit pas');
    trigger.title=tip?.tip||'Relier mes activités';
  }
  if(current&&(!current.host.isConnected||current.key!==activeKey||!activeKey))closeLinks();
}
function refresh(){
  read();paint();
  if(current)fill(current);
}
function closeLinks(){
  if(!current)return;
  const item=current;
  current=null;item.panel.close();item.panel.remove();
}
function aimPicker(root,item){
  const row=element(root,'div',null,'row');
  for(const [key,[label]] of Object.entries(aims)){
    const selected=latest.aim===key;
    const pick=button(row,label,()=>{
      const ok=commit(s=>choose(s,selected?'':key));
      if(current===item)fill(item,ok?(selected?'Repère retiré.':'Repère appliqué aux autres activités de cette version.'):'');
    });
    pick.setAttribute('aria-pressed',String(selected));pick.dataset.aim=key;
  }
  if(!latest.aim)return;
  const when=element(root,'details');
  element(when,'summary',latest.anchor?'Modifier ma routine':'Associer ce geste à une routine');
  const label=element(when,'label','Dans mon emploi du temps, du lundi au vendredi');
  const menu=element(label,'select');
  menu.setAttribute('aria-label','Moment de ma routine');
  for(const [value,name] of [['','Sans horaire'],...Object.entries(anchors)]){
    const option=element(menu,'option',name);option.value=value;option.selected=latest.anchor===value;
  }
  menu.onchange=()=>{
    const ok=commit(s=>({...s,anchor:menu.value}));
    if(current===item)fill(item,ok?(latest.anchor?'Geste ajouté à ton emploi du temps.':'Geste retiré de ton emploi du temps.'):'');
  };
  if(latest.anchor){
    element(root,'p',routine(latest),'note');
    const link=document.querySelector('button.tab[data-page="schedule"]');
    if(link&&!document.querySelector('dialog[open]')&&!document.fullscreenElement)
      button(root,'Voir ma routine',()=>{
        closeLinks();link.click();
        requestAnimationFrame(()=>document.querySelector('[data-welson-routine]')?.scrollIntoView({block:'center'}));
      });
  }
}
function fill(item,msg=''){
  const {scope,main,panel}=item;
  main.replaceChildren();
  const note=element(main,'div',problem||msg);note.setAttribute('role','status');
  if(!note.textContent)note.hidden=true;
  function respond(message){note.hidden=false;note.textContent=message;note.scrollIntoView({block:'nearest'})}
  if(problem)return;
  const tip=suggest(latest,scope);
  const go=(fn,text)=>{const ok=commit(fn);if(item===current)fill(item,ok?text:'')};
  const mark=(k,text)=>go(s=>record(s,scope,k),text);
  if(latest.paused){
    element(main,'p','Les liens sont suspendus. Aucune nouvelle action ne sera retenue.');
    button(main,'Reprendre les liens',()=>go(s=>({...s,paused:false}),'Liens réactivés.'),'primary');
  }else{
    const pick=()=>{
      const box=element(main,'section');
      element(box,'h3',item.relation?'Ce que je veux appliquer ailleurs':'Mon repère pour toutes les activités');
      element(box,'p','Welson utilise le repère choisi sans lire tes réponses, prières ou notes. Touche de nouveau le repère pour le retirer.','note');
      if(item.relation)element(box,'p','Avec un repère actif, une sauvegarde datée du bilan signale aussi que tu as fait le point.','note');
      aimPicker(box,item);
    };
    if(item.relation||!tip)pick();
    if(tip){
      const card=element(main,'section',null,'intent');
      const done=latest.log.some(e=>e.kind==='acted'&&e.from===(privateScope(scope)?'personal':scope)&&day(e.at)===day(Date.now()));
      element(card,'div',(tip.aim?tip.aim+'  ·  ':'')+(done?'Geste réalisé aujourd’hui':'Essai de '+tip.minutes+' min'),'tag');
      if(tip.conflict)element(card,'div','Une nouvelle tâche et un besoin de ralentir se croisent. Choisis un seul geste avant d’ajouter du travail.','alert');
      element(card,'p',tip.tip,'tip');
      element(card,'p',tip.cause?human(tip.cause)+' · '+ago(tip.cause)+' — '+events[tip.cause.kind]+'.':'Cette proposition vient du repère que tu as choisi.','note');
      const actions=element(card,'div',null,'row');
      if(!done)button(actions,'Je l’ai fait',()=>mark('acted','Geste noté. Quel effet as-tu observé ?'),'primary');
      else button(actions,'Ça m’a aidé',()=>mark('helped','Garde ce geste pour ta prochaine routine.'),'primary');
      button(actions,'Simplifier',()=>mark('smaller','Un geste plus court est proposé pour aujourd’hui.'));
      if(item.prepare)button(card,item.prepare.label,()=>{
        const status=item.prepare.run(tip.action);
        if(status===true)closeLinks();else respond(status||'Champ indisponible.');
      });
      if(document.getElementById('taskTitle')&&!['synapseLiveVR'].includes(window.frameElement?.id)&&
          !document.querySelector('dialog[open]')&&!document.fullscreenElement){
        button(card,'Préparer une tâche',()=>{
          const field=document.getElementById('taskTitle');
          const tab=document.querySelector('button.tab[data-page="tasks"]');
          if(!tab||!field)return respond('Ouvre les tâches depuis Second Cerveau.');
          if(field.value.trim()&&field.value!==tip.action)return respond('Termine ton brouillon dans Tâches avant de préparer un autre geste.');
          if([...document.querySelectorAll('#taskList .taskline:not(.done) strong')].some(n=>n.textContent===tip.action))
            return respond('Ce geste est déjà dans tes tâches ouvertes.');
          closeLinks();tab.click();
          field.value=tip.action;field.focus();field.scrollIntoView({block:'center'});
        });
        element(card,'small','Tu vérifieras le brouillon avant de l’enregistrer.');
        if(!item.relation&&latest.aim)button(card,'Revenir à mon bilan',()=>{
          closeLinks();
          document.querySelector('.tab[data-page="jesus-relation"]')?.click();
          document.querySelector('button[data-rel-sheet="bilan"]')?.click();
          document.querySelector('#page-jesus-relation [data-welson-links]')?.scrollIntoView({block:'center'});
        });
      }
    }
    const capture=element(main,'section');
    element(capture,'h3','Ce qui change pour moi');
    element(capture,'p','Choisis un constat à prendre en compte dans les autres activités.','note');
    const row=element(capture,'div',null,'row');
    for(const [code,label] of [['progress','J’ai avancé'],['load','Peu de temps'],['retry','À reprendre'],['budget','Budget à revoir'],['idea','Une idée']]){
      const b=button(row,label,()=>mark(code,'Constat transmis aux autres activités sur cet appareil.'));
      b.dataset.signal=code;
    }
    if(tip&&!item.relation)pick();
    if(tip){
      const effects=element(main,'details');
      element(effects,'summary','Voir les effets possibles ailleurs');
      const list=element(effects,'ul');
      for(const k of ['tasks','schedule','kaizen','review','synapse','learning','agri','finance','ece','career','psychology','projects','map','memory','faith','farm','evidence','field','reflection','backup']){
        if(k===scope)continue;
        const choice=suggest(latest,k);
        if(!choice)continue;
        const li=element(list,'li'),body=element(li,'div');
        element(body,'b',scopes[k][0]);element(body,'span',choice.tip);
      }
    }
    if(latest.log.length){
      const log=element(main,'details');
      const n=new Set(latest.log.filter(e=>['acted','habit'].includes(e.kind)&&Date.now()-e.at<7*DAY).map(e=>day(e.at))).size;
      element(log,'summary','Historique · '+n+' jour'+(n>1?'s':'')+' de pratique sur 7');
      element(log,'p','Les gestes que tu confirmes sont comptés une fois par jour, sans ajouter de points aux missions.','note');
      const list=element(log,'ul');
      for(const e of latest.log){
        const li=element(list,'li'),v=element(li,'div');
        element(v,'b',human(e)+' · '+ago(e));element(v,'span',events[e.kind]);
        button(li,'Retirer',()=>go(s=>e.kind==='aim'?choose(s,''):{...s,log:s.log.filter(f=>!(f.at===e.at&&f.kind===e.kind&&f.from===e.from))},'Retiré. Les propositions ont été recalculées.'));
      }
    }
  }
  const options=element(main,'details');
  element(options,'summary','Confidentialité et réglages');
  element(options,'p','Seules la catégorie et la date de chaque action sont enregistrées pour ces liens sur ce navigateur. Le calcul est local. Welson dans AgriPilot peut utiliser la suggestion sur l’appareil. Si tu enregistres ensuite un brouillon, les réglages de son application s’appliquent.','note');
  element(options,'p','En mode local, les autres utilisateurs de ce profil peuvent voir ces repères. Les constats orientent les conseils pendant trois jours au maximum. Le repère choisi reste actif jusqu’à son retrait.','note');
  const settings=element(options,'div',null,'row');
  if(!latest.paused)button(settings,'Suspendre',()=>go(s=>({...s,paused:true}),'Liens suspendus.'));
  button(settings,'Effacer les liens',()=>{
    if(confirm('Effacer le repère et l’historique des liens de ce profil ? Tes données d’origine seront conservées.'))
      go(s=>({...empty(),paused:s.paused}),'Historique des liens effacé.');
  },'danger');
  panel.scrollTop=0;
}
function openLinks(item){
  read();if(!activeKey)return;
  closeLinks();
  const panel=element(item.root,'dialog');panel.setAttribute('aria-label','Liens entre activités');
  const header=element(panel,'header'),name=element(header,'div');
  element(name,'small','Welson  /  '+scopes[item.scope][0]);
  element(name,'h2','Mes actions liées');
  button(header,'×',closeLinks,'close').setAttribute('aria-label','Fermer les liens');
  const main=element(panel,'main');
  Object.assign(item,{main,panel,key:activeKey});current=item;
  panel.oncancel=ev=>{ev.preventDefault();closeLinks()};
  panel.addEventListener('keydown',e=>e.stopPropagation());
  panel.addEventListener('click',e=>e.stopPropagation());
  fill(item);
  panel.showModal();
}
function mount(parent,area,options={}){
  if(!parent||parent.querySelector(':scope > [data-welson-links]'))return;
  const scope=scopeOf(area);
  const host=document.createElement('div');host.dataset.welsonLinks=scope;
  for(const k of ['dark','compact','inset'])host.toggleAttribute(k,!!options[k]);
  const root=host.attachShadow({mode:'open'});
  element(root,'style',css);
  const trigger=button(root,'',()=>openLinks(item),'strip');
  trigger.setAttribute('aria-haspopup','dialog');
  const icon=element(trigger,'span',null,'mark');icon.setAttribute('aria-hidden','true');
  icon.innerHTML='<svg viewBox="0 0 28 28" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M7 17 13 8M15 8l6 9M10 19h8"/><circle cx="14" cy="6" r="3"/><circle cx="6" cy="20" r="3"/><circle cx="22" cy="20" r="3"/></svg>';
  const copy=element(trigger,'span',null,'copy'),caption=element(copy,'small'),text=element(copy,'strong');
  element(trigger,'span','›','chevron').setAttribute('aria-hidden','true');
  const item={host,root,scope,trigger,caption,text,...options};
  slots.add(item);
  if(options.before)options.before.before(host);else if(options.after)options.after.after(host);else parent.prepend(host);
  paint();return item;
}
