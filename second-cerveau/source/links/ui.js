// Events contain a category only. No user input, page text, names or project IDs.
const BASE = new URL('.',location.href).pathname;
const PREFIX = 'welson.links.v1:'+BASE+':';
const META='second-brain-sync-meta-v52';
const projectRef=document.currentScript?.dataset.welsonBuild;
const AUTH=projectRef?'sb-'+projectRef+'-auth-token':null;
const storageKey=()=>{
  try{
    if(!AUTH||document.documentElement.hasAttribute('data-syn-lock')||window.synStudyAccess?.ready()===false)return '';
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
let expires;
function nextRefresh(){
  clearTimeout(expires);
  if(document.hidden||!activeKey||latest.paused||(!latest.log.length&&!latest.hint&&!transient&&!practicing(latest)))return;
  const now=Date.now(),midnight=new Date(now);
  midnight.setHours(24,0,0,0);
  const deadlines=latest.log.map(e=>e.at+3*DAY).filter(t=>t>now);
  expires=setTimeout(refresh,Math.min(+midnight,...deadlines)-now+30);
}
function read(){
  activeKey=storageKey();problem='';latest=empty();
  if(transient?.key!==activeKey)transient=null;
  if(!activeKey){problem='Ouvre ton profil dans Second Cerveau pour activer les liens.';joinSession();return}
  try{latest=decode(localStorage.getItem(activeKey))}
  catch{problem='Historique local illisible ou indisponible. Aucune donnée remplacée.'}
  if(problem||latest.manual||latest.paused||Math.max(latest.hint?.at||0,latest.log[0]?.at||0)>=(transient?.hint.at||0))transient=null;
  joinSession();
}
function viewNow(now){
  return {...context(transient?{...latest,hint:transient.hint}:latest,now),chat:instant.list(now)};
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
    if(!next||latest.manual||latest.paused)transient=null;
    joinSession();
  }catch{problem='Écriture impossible. Vérifie le stockage local.';paint();return false}
  paint();nextRefresh();
  window.dispatchEvent(new Event('welson:change'));
  return true;
}
function signal(area,kind,text){
  if(!has(scopes,area)||!has(events,kind)||kind==='aim')return false;
  if(activeKey!==storageKey())return false;
  return commit(s=>{
    if(s.paused)return s;
    transient=null;
    const now=Date.now(),next=record(s,area,kind,now);
    const intent=!s.manual&&text&&detect(text);
    if(intent&&intent!=='insight')return {...next,hint:{from:sourceCode(area),via:'write',kind:intent,at:now}};
    return next.hint?{...next,hint:undefined}:next;
  });
}
function advice(area){
  read();const now=Date.now();return problem?null:suggest(latest,area,now,viewNow(now));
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
const setText=(el,value)=>{if(el.textContent!==value)el.textContent=value};
function paint(only){
  const now=Date.now(),view=viewNow(now),tips=new Map();
  for(const item of only?[only]:slots){
    if(!item.host.isConnected){slots.delete(item);continue}
    const {host,trigger,caption,text,scope}=item;
    if(item.routine){
      const message=routine(latest),row=item.rows[latest.anchor];
      const hidden=!activeKey||!message||!row;
      if(host.hidden!==hidden)host.hidden=hidden;
      if(host.hidden)continue;
      if(row.nextElementSibling!==host)row.after(host);
      setText(caption,aims[latest.aim][0]+' · 2 min');
      setText(text,message);
      const setAt=latest.log.find(e=>e.kind==='aim')?.at||0;
      const step=practicing(latest);
      const done=step?applied(latest,now):latest.log.some(e=>e.kind==='habit'&&e.at>=setAt&&e.at<=now&&day(e.at)===day(now));
      setText(trigger,done?'✓ Fait aujourd’hui · Annuler':'Je l’ai fait');
      trigger.setAttribute('aria-pressed',String(done));
      const key=activeKey;
      trigger.onclick=()=>key===storageKey()&&commit(s=>{
        if(s.paused||routine(s)!==message)return s;
        if(step)return confirmGesture(s,!done);
        return done?{...s,log:s.log.filter(e=>e.kind!=='habit'||day(e.at)!==day(Date.now()))}:record(s,'schedule','habit');
      });
      continue;
    }
    if(!tips.has(scope))tips.set(scope,suggest(latest,scope,now,view));
    const tip=tips.get(scope);
    const locked=!activeKey;
    if(host.hidden!==locked)host.hidden=locked;
    const origin=tip?.cause&&tip.cause.from!==scope?human(tip.cause)+' → ':'';
    setText(caption,'Welson'+(latest.paused?' · En pause':tip?.hint?(tip.hint.via==='chat'?' · ChatGPT · ':' · ')+tip.label:tip?.aim?' · '+tip.aim:tip?' · '+origin+scopes[scope][0]:' · Liens entre activités'));
    setText(text,problem|| (latest.paused?'Reprendre les liens':tip?
      (item.brief?'Mon prochain geste':tip.tip):
      item.relation?'Choisir ce que mon bilan changera ailleurs':'Choisir mon prochain petit pas'));
    const label=tip?.tip||'Relier mes activités';
    if(trigger.title!==label)trigger.title=label;
  }
  practiceView.render();
  instant.render();
  influence.render();
  if(current&&(!current.host.isConnected||current.key!==activeKey||!activeKey))closeLinks();
}
function refresh(){
  read();paint();nextRefresh();
  if(current&&current.signature!==signature())fill(current);
}
function signature(){
  return JSON.stringify([activeKey,problem,latest,transient?.hint,instant.revision(),day(Date.now()),context(latest).fresh.length]);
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
      transient=null;
      const ok=commit(s=>choose({...s,hint:undefined},selected?'':key));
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
  item.signature=signature();
  main.replaceChildren();
  const note=element(main,'div',problem||msg);note.setAttribute('role','status');
  if(!note.textContent)note.hidden=true;
  function respond(message){note.hidden=false;note.textContent=message;note.scrollIntoView({block:'nearest'})}
  if(problem)return;
  const now=Date.now(),view=viewNow(now),tip=suggest(latest,scope,now,view);
  const go=(fn,text)=>{const ok=commit(fn);if(item===current)fill(item,ok?text:'')};
  const mark=(k,text)=>{transient=null;go(s=>record({...s,hint:undefined},scope,k),text)};
  if(latest.paused){
    element(main,'p','Les liens sont suspendus. Aucune nouvelle action ne sera retenue.');
    button(main,'Reprendre les liens',()=>go(s=>({...s,paused:false}),'Liens réactivés.'),'primary');
  }else{
    const pick=()=>{
      const box=element(main,'section');
      element(box,'h3',item.relation?'Ce que je veux appliquer ailleurs':'Mon repère pour toutes les activités');
      element(box,'p','Ce choix reste actif jusqu’à ce que tu le retires. Touche-le de nouveau pour l’enlever.','note');
      if(item.relation)element(box,'p','Avec un repère actif, une sauvegarde datée du bilan signale aussi que tu as fait le point.','note');
      aimPicker(box,item);
    };
    if(!tip)pick();
    if(tip){
      const card=element(main,'section',null,'intent');
      const plannedAim=latest.aim;
      const linked=practicing(latest)&&!tip.hint&&!view.pressure&&tip.action===gestureTip(latest,scope,now);
      const confirmable=linked&&['tasks','schedule','synapse'].includes(scope);
      const done=linked?(applied(latest,now)?'confirmed':''):tip.hint?'':feedback(latest,scope,now);
      element(card,'div',(tip.aim?tip.aim+'  ·  ':'')+(done==='helped'?'Geste utile':done?'Geste réalisé aujourd’hui':'Essai de '+tip.minutes+' min'),'tag');
      if(tip.conflict)element(card,'div','Une nouvelle tâche et un besoin de ralentir se croisent. Choisis un seul geste avant d’ajouter du travail.','alert');
      element(card,'p',tip.tip,'tip');
      if(tip.hint){
        const h=tip.hint;
        if(h.via==='chat')element(card,'p','ChatGPT · '+tip.label+' · '+ago(h),'note');
        else element(card,'p',channels[h.via]+' · '+human(h)+' · '+new Date(h.at).toLocaleTimeString('fr-CA',{hour:'2-digit',minute:'2-digit'})+' · '+(transient?'Session en cours':'Pour aujourd’hui'),'note');
        const edit=element(card,'details');
        element(edit,'summary','Interprétation · '+tip.label);
        const label=element(edit,'label','Corriger pour toutes les activités');
        const select=element(label,'select');
        for(const [k,[name]] of Object.entries(intents)){
          const option=element(select,'option',name);option.value=k;option.selected=k===h.kind;
        }
        select.onchange=()=>{
          const hint={...h,via:h.via==='chat'?'write':h.via,kind:select.value,at:Date.now()};
          if(transient)shareSession(hint);else go(s=>({...s,hint}),'Propositions mises à jour.');
        };
        button(edit,'Retirer cette interprétation',()=>{
          if(h.via==='chat')go(s=>({...s,chatAfter:Date.now()}),'Thèmes reçus masqués sur cet appareil jusqu’au prochain échange.');
          else if(transient)shareSession(null);else go(s=>({...s,hint:undefined}),'Interprétation retirée.');
        });
      }else element(card,'p',tip.cause?human(tip.cause)+' · '+ago(tip.cause)+' — '+events[tip.cause.kind]+'.':'Cette proposition vient du repère que tu as choisi.','note');
      const actions=element(card,'div',null,'row');
      if(confirmable)button(actions,done?'Annuler ma confirmation':'Je l’ai fait aujourd’hui',()=>{
        if(item.key!==storageKey())return refresh();
        go(s=>s.aim===plannedAim?confirmGesture(s,!done):s,'');
      },'primary');
      else if(linked){
        if(getTab('map'))button(actions,'Revoir mon geste',()=>{closeLinks();location.hash='mise-en-pratique'},'primary');
      }
      else if(!done)button(actions,'Je l’ai fait',()=>mark('acted','Geste noté. Quel effet as-tu observé ?'),'primary');
      else if(done==='acted')button(actions,'Ça m’a aidé',()=>mark('helped','Garde ce geste pour ta prochaine routine.'),'primary');
      button(actions,'Simplifier',()=>mark('smaller','Un geste plus court est proposé pour aujourd’hui.'));
      if(item.prepare)button(card,item.prepare.label,()=>{
        const status=item.prepare.run(tip.action);
        if(status===true)closeLinks();else respond(status||'Champ indisponible.');
      });
      if(document.getElementById('taskTitle')&&!['synapseLiveVR'].includes(window.frameElement?.id)&&
          !document.querySelector('dialog[open]')&&!document.fullscreenElement){
        const canPrepare=!linked||(confirmable&&!done);
        if(canPrepare)button(card,'Préparer une tâche',()=>{
          const field=document.getElementById('taskTitle');
          const tab=document.querySelector('button.tab[data-page="tasks"]');
          if(!tab||!field)return respond('Ouvre les tâches depuis Second Cerveau.');
          const draft=linked?gestures[plannedAim].action:tip.action;
          if(field.value.trim()&&field.value!==draft)return respond('Termine ton brouillon dans Tâches avant de préparer un autre geste.');
          const existing=[...document.querySelectorAll('#taskList .taskline:not(.done) strong')].find(n=>taskKey(n.textContent)===taskKey(draft));
          if(existing){
            respond('Ce geste est déjà dans tes tâches ouvertes.');
            button(note,'Voir la tâche',()=>{
              const id=existing.closest('.taskline').querySelector('[data-donetask]').dataset.donetask;
              closeLinks();tab.click();focusTask(id);
            });
            return;
          }
          closeLinks();tab.click();
          field.value=draft;field.focus();field.scrollIntoView({block:'center'});
        });
        if(canPrepare)element(card,'small','Tu vérifieras le brouillon avant de l’enregistrer.');
        if(!item.relation&&latest.aim)button(card,'Revenir à mon bilan',()=>{
          closeLinks();
          document.querySelector('.tab[data-page="jesus-relation"]')?.click();
          document.querySelector('button[data-rel-sheet="bilan"]')?.click();
          document.querySelector('#page-jesus-relation [data-welson-links]')?.scrollIntoView({block:'center'});
        });
      }
    }
    const featured=new Set();
    if(tip){
      const list=effects(latest,scope,now,view).filter(x=>canVisit(x.key)).slice(0,2);
      if(list.length){
        const links=element(main,'section',null,'routes');
        const cause=view.pressure||view.fresh[0];
        element(links,'h3','Continuer dans une autre activité');
        if(cause&&!tip.hint&&cause!==tip.cause)element(links,'p',events[cause.kind]+'.','note');
        for(const entry of list){
          featured.add(entry.key);
          destination(links,item,entry.key,entry.action);
        }
      }
      if(item.relation)pick();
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
      const more=element(main,'details');
      element(more,'summary','Voir les effets possibles ailleurs');
      more.ontoggle=()=>{
        if(!more.open||more.childElementCount>1)return;
        const list=element(more,'div',null,'routes');
        for(const k of ['tasks','schedule','kaizen','review','synapse','learning','agri','finance','ece','career','psychology','projects','map','memory','faith','farm','evidence','field','reflection','backup']){
          if(k===scope||featured.has(k))continue;
          const choice=suggest(latest,k,now,view);
          if(choice)destination(list,item,k,choice.tip);
        }
      };
    }
    if(latest.log.length){
      const log=element(main,'details');
      const n=practiceDays(latest,now);
      element(log,'summary','Historique · '+n+' jour'+(n>1?'s':'')+' de pratique sur 7');
      element(log,'p','Les gestes que tu confirmes sont comptés une fois par jour, sans ajouter de points aux missions.','note');
      log.ontoggle=()=>{
       if(!log.open||log.querySelector('ul'))return;
       const list=element(log,'ul');
       for(const e of latest.log){
        const li=element(list,'li'),v=element(li,'div');
        element(v,'b',human(e)+' · '+ago(e));element(v,'span',events[e.kind]);
        button(li,'Retirer',()=>go(s=>e.kind==='aim'?choose(s,''):{...s,log:s.log.filter(f=>!(f.at===e.at&&f.kind===e.kind&&f.from===e.from))},'Retiré. Les propositions ont été recalculées.'));
       }
      };
    }
  }
  if(!latest.paused){
    const auto=element(main,'details');
    element(auto,'summary',latest.manual?'Interprétation automatique désactivée':'Interprétation automatique activée');
    element(auto,'p','Sur cet appareil, des règles en français repèrent une intention dans tes textes et transcriptions. Seule la dernière catégorie influence les autres activités de cette version jusqu’à minuit ou au prochain constat. Aucune écoute en arrière-plan.','note');
    element(auto,'p','Les mots de passe, la prière privée et le journal verrouillé sont exclus. Les suggestions ne valident rien à ta place.','note');
    button(auto,latest.manual?'Activer l’interprétation':'Désactiver l’interprétation',()=>{
      transient=null;go(s=>({...s,manual:!s.manual,hint:undefined}),'Réglage mis à jour.');
    });
  }
  if(byId('welson-influence'))button(main,'RPG · Niveaux d’influence',()=>{
    const from=tip?.hint?.via==='chat'?'chat':tip?.cause?.from;
    closeLinks();influence.open(scope,from);
  });
  else {
    const rpgLink=element(main,'a','RPG · Niveaux d’influence','route');
    rpgLink.href='./index.html#influence-'+scope;rpgLink.target='_blank';rpgLink.rel='noopener noreferrer';
  }
  if(byId('welson-instant'))button(main,'ChatGPT · Instant',()=>{closeLinks();instant.open()});
  else {
    const link=element(main,'a','ChatGPT · Instant','route');
    link.href='./index.html#instant';link.target='_blank';link.rel='noopener noreferrer';
  }
  const options=element(main,'details');
  element(options,'summary','Confidentialité et réglages');
  element(options,'p','Les actions sur le site restent locales. Les thèmes ChatGPT et leurs dates peuvent venir de ton compte. Gère-les dans ChatGPT · Instant. Welson dans AgriPilot peut utiliser la suggestion sur l’appareil. Si tu enregistres ensuite un brouillon, les réglages de son application s’appliquent.','note');
  element(options,'p','En mode local, les autres utilisateurs de ce profil peuvent voir ces repères. Les constats orientent les conseils pendant trois jours au maximum. Le repère choisi reste actif jusqu’à son retrait.','note');
  const settings=element(options,'div',null,'row');
  if(!latest.paused)button(settings,'Suspendre',()=>go(s=>({...s,paused:true}),'Liens suspendus.'));
  button(settings,'Effacer les liens',()=>{
    if(confirm('Effacer le repère et l’historique des liens de ce profil ? Tes données d’origine seront conservées.'))
      {transient=null;go(s=>({...empty(),chatAfter:Date.now(),paused:s.paused,manual:!!s.manual}),'Historique des liens effacé.');}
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
  for(const old of slots)if(!old.host.isConnected)slots.delete(old);
  slots.add(item);
  if(options.before)options.before.before(host);else if(options.after)options.after.after(host);else parent.prepend(host);
  paint(item);return item;
}
