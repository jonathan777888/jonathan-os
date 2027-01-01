const influence=(()=>{
  // Share only on the same origin/browser/profile, independent of full-site sync.
  const keyPrefix='welson.influence.v1:';
  let card,owner='',lastRaw,proofs=[],fault='',filter='',selected='kaizen',notice='',version=0;
  const key=()=>{const k=storageKey();return k&&!problem?keyPrefix+k.slice(PREFIX.length):''};
  function readProofs(){
    const current=key();
    if(current!==owner){
      owner=current;lastRaw=undefined;proofs=[];fault='';notice='';filter='';selected='kaizen';version++;
      if(card){card.note.value='';card.confirm.checked=false;card.source.value='';card.target.value='kaizen';card.filter.value='';card.kind.value='';card.form.hidden=true}
    }
    if(!owner)return;
    try{
      const raw=localStorage.getItem(owner);
      if(raw===lastRaw)return;
      lastRaw=raw;proofs=decodeInfluence(raw);fault='';version++;
    }catch{fault='Registre local indisponible ou illisible. Aucune donnée écrasée.';proofs=[];version++}
  }
  function valid(current){return !!current&&current===owner&&current===key()}
  async function change(current,modify,message){
    if(!valid(current)||fault)return false;
    const apply=()=>{
      if(!valid(current))return false;
      const existing=decodeInfluence(localStorage.getItem(current));
      const next=modify(existing);
      localStorage.setItem(current,JSON.stringify({version:1,proofs:next}));
      readProofs();notice=message;render();return true;
    };
    try{
      return navigator.locks?.request?await navigator.locks.request(current,apply):apply();
    }catch(e){if(valid(current)){notice=e.message||'Écriture indisponible.';render()}return false}
  }
  // Only direction, reach, date and practical block remain in memory. Reflection
  // text is never copied into the XP registry, backups or browser storage.
  let potentialOwner='',potentialStamp='',potentialPhase='pending',potentialData=[],potentialRev=0,
      potentialTicket=0,potentialAt=0,potentialBusy=false,potentialPartial=false;
  let estimates=[],chosenAt=null;
  function resetPotential(next,key=''){
    if(potentialOwner===key&&potentialPhase===next&&!potentialBusy&&!potentialData.length&&!estimates.length)return;
    potentialOwner=key;potentialPhase=next;potentialData=[];potentialPartial=false;
    estimates=[];chosenAt=null;
    potentialBusy=false;potentialAt=0;potentialTicket++;potentialRev++;
  }
  function syncPotential(force=false){
    if(!card)return;
    const profile=storageKey(),cloud=window.SecondBrainCloudV52;
    const access=instant.reflectionAccess();
    if(!owner||fault||!profile||access!=='ready'||!cloud?.privateReflections){
      resetPotential(access==='ready'?'locked':access,profile);return;
    }
    if(document.hidden||!card.host.getClientRects().length){
      resetPotential('pending',profile);return;
    }
    if(potentialOwner!==profile||potentialStamp!==instant.stamp()){
      resetPotential('pending',profile);potentialStamp=instant.stamp();
    }
    if(potentialBusy||(!force&&Date.now()-potentialAt<60000))return;
    const id=cloud.getAccountId();
    if(!id||profile!==PREFIX+'user:'+id)return resetPotential('locked',profile);
    const ticket=++potentialTicket,now=Date.now();
    potentialAt=now;potentialBusy=true;potentialPhase='loading';potentialRev++;
    const current=()=>ticket===potentialTicket&&potentialOwner===profile&&
      storageKey()===profile&&instant.reflectionAccess()==='ready'&&cloud.getAccountId()===id&&
      !document.hidden&&card.host.getClientRects().length>0;
    void (async()=>{
      let before=null,events=[],groups=[],partial=false;
      try{
        for(let page=0;page<10;page++){
          const rows=await cloud.privateReflections(id,before);
          if(!current())return;
          if(!Array.isArray(rows)||rows.length>10)throw Error('Format');
          events.push(...potentialEvents(rows,now));
          groups.push(...thoughtLevels(rows,now));
          if(rows.length<10)break;
          const cursor=rows.at(-1)?.received,at=Date.parse(cursor);
          if(typeof cursor!=='string'||!Number.isFinite(at)||cursor===before)throw Error('Pagination');
          if(at<=now-potentialWindow)break;
          before=cursor;
          if(page===9)partial=true;
        }
        if(!current())return;
        estimates=groups.sort((a,b)=>b.at-a.at);
        potentialData=events;potentialPartial=partial;potentialPhase='ready';
      }catch{
        if(!current())return;
        estimates=[];chosenAt=null;potentialData=[];potentialPartial=false;potentialPhase='error';
      }finally{
        if(ticket===potentialTicket){potentialBusy=false;potentialRev++;render()}
      }
    })();
  }
  function reachView(parent,now){
    parent.replaceChildren();
    element(parent,'h3','Portée possible de mes pensées');
    if(potentialPhase!=='ready'){
      const state={local:'Connecte-toi pour voir tes estimations privées.',paused:'Réception en pause.',
        locked:'Profil indisponible.',error:'Lecture indisponible. Essaie Actualiser.',loading:'Lecture en cours…',pending:'En attente de ton journal privé.'};
      element(parent,'small',state[potentialPhase]||'Indisponible');
      return {levels:[]};
    }
    const recent=estimates.filter(group=>group.at<=now&&group.at>now-potentialWindow);
    if(potentialPartial)element(parent,'small','Aperçu limité aux 100 dernières réflexions reçues.');
    if(!recent.length){
      element(parent,'p','Aucune pensée avec estimation ou repère ces sept derniers jours.','note');
      return {levels:[]};
    }
    const index=Math.max(0,recent.findIndex(g=>g.at===chosenAt));
    const {at,levels,receipt}=recent[index];
    const date=t=>new Date(t).toLocaleString('fr-CA',{dateStyle:'medium',timeStyle:'medium'});
    if(recent.length>1){
      const pick=element(parent,'select');
      pick.setAttribute('aria-label','Pensée à afficher sur sept jours');
      recent.forEach((g,i)=>{
        const option=element(pick,'option',(i===0?'Dernière · ':'')+(g.receipt?'Reçue le ':'')+date(g.at));option.value=String(i);
      });
      pick.value=String(index);
      pick.onchange=()=>{
        chosenAt=pick.value==='0'?null:recent[Number(pick.value)]?.at;
        lastRender='';render();parent.querySelector('select')?.focus({preventScroll:true});
      };
    }else element(parent,'small',(receipt?'Reçue le ':'Pensée du ')+date(at));
    if(receipt)element(parent,'small','Heure de réception utilisée. La tendance des décisions reste inchangée.');
    const list=element(parent,'div',null,'impactList');
    for(const level of levels){
      const {to,key,rank}=level,label=impactLabel(level);
      const row=button(list,'',()=>{
        setSelected(to);
        card.hero.scrollIntoView({block:'nearest'});card.hero.focus({preventScroll:true});
      },'impactRow');
      row.dataset.domain=key==='impact'?to:key;
      row.dataset.rank=String(rank);
      row.setAttribute('aria-label',label+' · '+rank+' sur 5 · Voir '+influenceNames[to]);
      element(row,'span',label);
      const bar=element(row,'span',null,'impactBar');bar.setAttribute('aria-hidden','true');
      for(let i=1;i<=5;i++)element(bar,'span',null,i<=rank?'lit':'');
      element(row,'b',rank+'/5');
    }
    element(parent,'small',levels.length?'De 1 (faible) à 5 (forte). Ces estimations concernent une seule pensée. Elles ne donnent aucun XP.':'Cette pensée contient un repère biblique sans estimation chiffrée.');
    return recent[index];
  }
  function landmarkView(parent,now,principle){
    parent.replaceChildren();
    if(latest.paused){element(parent,'small','Mise en pratique en pause.');return}
    const key=principle||(practicing(latest)?latest.aim:'');
    const chosen=practicing(latest)&&latest.aim===key,profile=storageKey();
    const mark=practiceLandmark(parent,key,chosen,chosen&&applied(latest,now));
    if(principle&&!chosen&&practicing(latest))element(mark,'small','Ton autre geste reste actif tant que tu ne le remplaces pas.');
    button(mark,chosen?'Revoir mon geste':principle?'Voir le geste proposé':'Choisir un geste',()=>{
      if(!profile||profile!==storageKey())return;
      if(location.hash==='#mise-en-pratique')window.dispatchEvent(new Event('hashchange'));
      else location.hash='mise-en-pratique';
      if(principle)requestAnimationFrame(()=>practiceView.previewKey(principle,profile));
    },'practiceLink');
  }
  function potentialView(parent,to,now){
    const p=element(parent,'div',null,'rpgPotential');
    const head=element(p,'div',null,'rpgTileRow');
    element(head,'strong','Tendance des décisions · 7 jours');
    if(potentialPhase!=='ready'){
      element(p,'small',({local:'Connecte-toi pour lire les décisions privées.',paused:'Réception ou interprétation en pause.',locked:'Profil privé indisponible.',error:'Lecture indisponible. Essaie Actualiser.',loading:'Lecture en cours…',pending:'En attente du flux privé.'})[potentialPhase]||'Indisponible');
      return;
    }
    const st=potentialStats(potentialData,to,now);
    if(!st.last){
      element(p,'small','Aucune décision orientée sur cette période. Une pensée seule laisse la tendance neutre.');
      if(potentialPartial)element(p,'small','Aperçu limité aux 100 dernières réflexions reçues.');
      return;
    }
    element(head,'strong','Niv. '+st.rank+' / 5','potentialRank');
    const track=element(p,'div',null,'potentialTrack');track.setAttribute('role','meter');
    track.setAttribute('aria-label','Influence potentielle de '+influenceNames[to]);track.setAttribute('aria-valuemin','1');
    track.setAttribute('aria-valuemax','5');track.setAttribute('aria-valuenow',String(st.rank));
    for(let i=1;i<=5;i++){const cell=element(track,'span');if(i===st.rank)cell.dataset.active='true'}
    element(p,'strong',st.label);
    element(p,'small',st.up+' jour'+(st.up===1?'':'s')+' favorable'+(st.up===1?'':'s')+' · '+st.down+' à réorienter');
    element(p,'small',(st.last.direction>0?'↑ Dernière décision favorable':'↓ Dernière décision à réorienter')+' · '+new Date(st.last.at).toLocaleDateString('fr-CA'));
    if(potentialPartial)element(p,'small','Aperçu limité aux 100 dernières réflexions reçues.');
  }
  function selectField(parent,label,items,placeholder){
    const wrap=element(parent,'label');element(wrap,'span',label);
    const input=element(wrap,'select');input.setAttribute('aria-label',label);
    if(placeholder){const o=element(input,'option',placeholder);o.value=''}
    for(const [k,v] of Object.entries(items)){const o=element(input,'option',v);o.value=k}
    return input;
  }
  function setSelected(to){if(own(influenceNames,to)){selected=to;lastRender='';render()}}
  let lastRender='';
  function render(){
    readProofs();if(!card)return;
    syncPotential();
    const {host,dashboard,unavailable,hero,grid,ledger,links,counts,status,filter:filterInput,form,reach,landmark,topicsBox}=card;
    dashboard.hidden=!owner||!!fault;unavailable.hidden=!!owner&&!fault;
    setText(unavailable,fault||'Ouvre ton profil dans Second Cerveau pour accéder à ta progression.');
    if(!owner||fault){reach.replaceChildren();landmark.replaceChildren();topicsBox.replaceChildren();hero.replaceChildren();grid.replaceChildren();ledger.replaceChildren();links.replaceChildren();form.hidden=true;return}
    const now=Date.now();const suggestion=suggest(latest,selected,now,viewNow(now));
    const feed=!document.hidden&&host.getClientRects().length?instant.list(now):[];
    const keys=feed.filter(t=>t.at===feed[0]?.at&&t.at>(latest.chatAfter||0)).map(t=>t.kind).sort();
    const signature=JSON.stringify([owner,version,filter,selected,notice,suggestion?.tip,potentialRev,keys,latest.paused,latest.aim,latest.appliedAt,applied(latest,now)]);
    if(lastRender===signature)return;lastRender=signature;
    const {levels,principle}=reachView(reach,now);
    landmarkView(landmark,now,principle);
    const targets=showTopicReach(topicsBox,keys);
    setText(status,notice);status.hidden=!notice;
    const stats=influenceStats(proofs,selected);
    const filtered=influenceStats(proofs,selected,filter);
    const total=proofs.filter(p=>!filter||p.from===filter).length;
    const affected=new Set(proofs.filter(p=>!filter||p.from===filter).map(p=>p.to)).size;
    setText(counts,total+' preuve'+(total===1?'':'s')+' · '+affected+' activité'+(affected===1?' concernée':'s concernées'));
    hero.replaceChildren();
    const head=element(hero,'div',null,'rpgHeroHead');
    const title=element(head,'div');element(title,'small','Expérience réelle · action documentée');element(title,'h3',influenceNames[selected]);
    element(head,'div','Niv. '+stats.rank+' / 5','rpgRank');
    const meter=element(hero,'div',null,'rpgMeter');
    meter.setAttribute('role','progressbar');meter.setAttribute('aria-label','XP de '+influenceNames[selected]);meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax',String(stats.next||250));meter.setAttribute('aria-valuenow',String(Math.min(stats.xp,stats.next||250)));
    const bar=element(meter,'span');bar.style.width=Math.min(100,stats.xp/(stats.next||250)*100)+'%';
    element(hero,'strong',stats.label+' · '+stats.xp+' XP');
    element(hero,'small',stats.rank===5?'Niveau maximal de pratique documentée.':stats.diversity?'Applique une influence issue d’une deuxième activité pour atteindre le niveau 5.':(stats.next-stats.xp)+' XP avant le niveau suivant.');
    element(hero,'small',stats.days+' jour'+(stats.days===1?'':'s')+' avec preuve · '+stats.sources+' origine'+(stats.sources===1?' différente':'s différentes'));
    const related=levels.filter(l=>l.to===selected);
    if(related.length){
      const label=related.map(l=>impactLabel(l)+' '+l.rank+'/5').join(' · ');
      element(hero,'strong','Portée possible · '+label,'rpgReach');
    }
    potentialView(hero,selected,now);
    if(suggestion){
      const lead=element(hero,'div',null,'rpgSuggestion');
      element(lead,'small','Suggestion de Welson · à essayer');
      element(lead,'p',suggestion.tip);
      element(lead,'small','L’XP sera accordée après l’enregistrement d’une preuve.');
    }
    grid.replaceChildren();
    for(const [to,name] of Object.entries(influenceNames)){
      const st=influenceStats(proofs,to);
      const matching=influenceStats(proofs,to,filter).days;
      const tile=button(grid,'',()=>setSelected(to),'rpgTile');tile.dataset.rpgBlock=to;
      tile.setAttribute('aria-pressed',String(to===selected));
      const row=element(tile,'span',null,'rpgTileRow');
      element(row,'b',name);element(row,'small','Exp. '+st.rank+'/5');
      const track=element(tile,'span',null,'rpgMeter');
      const b=element(track,'span');b.style.width=Math.min(100,st.xp/250*100)+'%';
      element(tile,'span',st.xp+' XP · '+matching+' preuve'+(matching===1?'':'s')+(filter?' (filtre)':''),'rpgTileMeta');
      const potential=potentialPhase==='ready'?potentialStats(potentialData,to,now):null;
      const line=element(tile,'span',potential?.last?'Décisions '+potential.rank+'/5 · '+(potential.up-potential.down>0?'↑':potential.up-potential.down<0?'↓':'↔'):potential?'Décisions · neutre':'Décisions —','rpgPotentialMeta');
      if(potential){line.dataset.potentialRank=String(potential.rank);line.dataset.direction=String(Math.sign(potential.up-potential.down))}
      if(targets.includes(to))element(tile,'span','Lié aux derniers thèmes','topicFlag');
      for(const level of levels.filter(l=>l.to===to)){
        element(tile,'span','Potentiel · '+impactLabel(level)+' '+level.rank+'/5','rpgReach');
      }
    }
    const spiritual=element(grid,'div',null,'rpgUnscored');
    element(spiritual,'b','Ce qui plaît à Jéhovah');
    if(!latest.paused)element(spiritual,'span',gestureSteps[gestureStage(practicing(latest),applied(latest,now))]);
    element(spiritual,'small','Mise en pratique · aucun niveau ni XP pour la foi.');
    links.replaceChildren();
    const routes=new Map();
    for(const p of proofs.filter(p=>filter?p.from===filter:p.to===selected)){
      const route=p.from+'|'+p.to;
      let r=routes.get(route)||{count:0,from:p.from,to:p.to};r.count++;routes.set(route,r);
    }
    if(!routes.size)element(links,'p','Aucune répercussion confirmée pour cette sélection.','note');
    for(const r of routes.values()){
      const item=element(links,'div',null,'rpgRoute');
      element(item,'span',influenceSources[r.from]);element(item,'span','→','rpgArrow');element(item,'span',influenceNames[r.to]);
      element(item,'small',r.count+' application'+(r.count===1?'':'s')+' documentée'+(r.count===1?'':'s'));
    }
    ledger.replaceChildren();
    if(!filtered.proofs.length)element(ledger,'p','Aucune preuve pour ce filtre.','note');
    for(const p of filtered.proofs.slice(0,100)){
      const entry=element(ledger,'article',null,'rpgProof');
      const top=element(entry,'div',null,'rpgTileRow');element(top,'strong',proofTypes[p.kind]);element(top,'small','+25 XP');
      element(entry,'small',p.date+' · '+influenceSources[p.from]+' → '+influenceNames[p.to]);
      element(entry,'p',p.note);element(entry,'small','Preuve déclarée par toi');
      const savedOwner=owner;
      button(entry,'Retirer la preuve',()=>{if(valid(savedOwner)&&confirm('Retirer cette preuve et recalculer la progression ?'))change(savedOwner,list=>list.filter(x=>proofKey(x)!==proofKey(p)),'Preuve retirée. XP recalculée.')},'danger');
    }
    if(filtered.proofs.length>100)element(ledger,'small','100 preuves les plus récentes affichées. Les autres restent comptabilisées.');
  }
  function open(to,from){
    if(!card)return;
    const tab=getTab('kaizen');if(!tab)return;
    if(!tab.classList.contains('active'))tab.click();
    readProofs();
    if(owner&&!fault&&own(influenceNames,to)){selected=to;card.target.value=to;card.form.hidden=false;
      if(own(influenceSources,from)&&from!==to)card.source.value=from;
      lastRender='';render()}
    requestAnimationFrame(()=>{card.host.scrollIntoView({block:'start'});card.title.focus({preventScroll:true})});
  }
  function start(app){
    const page=app&&byId('page-kaizen');if(!page)return;
    const host=document.createElement('div');host.id='welson-influence';page.prepend(host);
    const root=host.attachShadow({mode:'open'});element(root,'style',css);
    const panel=element(root,'section',null,'rpgPanel');
    const title=element(panel,'h2','RPG · Influence entre les blocs');title.tabIndex=-1;
    element(panel,'p','Chaque pensée reçue peut éclairer une décision. Choisis un domaine pour suivre tes actions.','note');
    const unavailable=element(panel,'p');const dashboard=element(panel,'section');
    const overview=element(dashboard,'div',null,'impactOverview');
    const reach=element(overview,'section',null,'impactPanel');
    const landmark=element(overview,'div',null,'practiceOverview');
    const topicsBox=element(dashboard,'div',null,'topicReach');topicsBox.hidden=true;
    const controls=element(dashboard,'div',null,'rpgControls');
    const filterInput=selectField(controls,'Origine de l’influence',influenceSources,'Toutes les origines');
    filterInput.onchange=()=>{filter=filterInput.value;notice='';render()};
    const counts=element(controls,'p',null,'rpgCount');
    element(dashboard,'small','Le filtre affiche les preuves liées à une origine. Les niveaux restent calculés sur toutes les preuves de chaque activité.');
    const hero=element(dashboard,'section',null,'rpgHero');hero.tabIndex=-1;
    const actions=element(dashboard,'div',null,'row');
    button(actions,'Actualiser l’influence',()=>{syncPotential(true);render()});
    button(actions,'Voir mes réflexions privées',()=>instant.open());
    button(actions,'Documenter une action',()=>{readProofs();if(!owner||fault)return;card.target.value=selected;if(filter&&filter!==selected)card.source.value=filter;form.hidden=false;card.note.focus()},'primary');
    const rulesBox=element(dashboard,'details');element(rulesBox,'summary','Comment lire mes niveaux ?');
    element(rulesBox,'p','La portée des thèmes compte les activités pratiques qui ont un lien direct avec les derniers thèmes reçus ensemble. Une activité compte une fois, jusqu’au niveau 5. Cette portée décrit les liens proposés, sans modifier tes preuves ni ton expérience.','note');
    element(rulesBox,'p','La portée possible est une estimation par pensée datée. La plus récente apparaît en premier. Choisis une autre date dans la liste pour revoir ses niveaux sur sept jours. Le journal conserve les détails. Les pensées ne s’additionnent pas.','note');
    element(rulesBox,'p','25 XP par activité destinataire et par jour avec une preuve concrète. Niv. 1 à 0 XP, niv. 2 à 25, niv. 3 à 75, niv. 4 à 150, niv. 5 à 250 avec au moins deux origines différentes. Une conversation ou une suggestion ne rapporte aucun XP. Les niveaux ne mesurent pas une compétence certifiée.','note');
    element(rulesBox,'p','Influence potentielle : niveau de départ 3 (neutre), +1 ou −1 par jour UTC selon la dernière décision explicitement orientée pour chaque bloc, sur les sept derniers jours, avec limite de 1 à 5. Les décisions favorables ou à réorienter concernent uniquement tes objectifs pratiques. Une difficulté, un doute ou une pensée passagère reste neutre. Les anciens textes sans indication restent neutres. Cet indicateur ne mesure ni ta valeur ni ton état psychologique.','note');
    const form=element(dashboard,'section',null,'rpgForm');form.hidden=true;
    element(form,'h3','Nouvelle preuve d’application');
    const source=selectField(form,'Activité à l’origine',influenceSources,'Choisir une origine');
    const target=selectField(form,'Activité qui a bénéficié du geste',influenceNames);target.value='kaizen';
    const kind=selectField(form,'Type de preuve',proofTypes,'Choisir un type');
    const wrap=element(form,'label');element(wrap,'span','Résultat concret ou référence de preuve');
    const note=element(wrap,'textarea');note.rows=3;note.maxLength=180;note.autocomplete='off';note.placeholder='Ex. Comparé deux mesures de débit et corrigé le temps d’irrigation.';note.setAttribute('aria-label','Résultat concret ou référence de preuve');
    element(form,'small','12 à 180 caractères. Évite les données intimes, les noms et les secrets. Aucun texte n’est envoyé au serveur.');
    const attest=element(form,'label',null,'rpgCheck');const confirmInput=element(attest,'input');confirmInput.type='checkbox';element(attest,'span','J’ai réalisé cette action et je peux expliquer son résultat.');
    const status=element(dashboard,'p');status.setAttribute('role','status');
    const formActions=element(form,'div',null,'row');
    const clearForm=()=>{note.value='';confirmInput.checked=false;source.value='';kind.value='';form.hidden=true};
    button(formActions,'Enregistrer la preuve',async()=>{
      readProofs();const current=owner;
      if(!valid(current))return;
      if(!confirmInput.checked){notice='Confirme que l’action a été réalisée.';render();return}
      const draft={from:source.value,to:target.value,kind:kind.value,note:note.value};
      const saved=await change(current,list=>addInfluence(list,draft),'Preuve enregistrée sur cet appareil · +25 XP.');
      if(saved&&valid(current)){selected=draft.to;filter='';filterInput.value='';clearForm();render()}
    },'primary');
    button(formActions,'Annuler',clearForm);
    element(dashboard,'h3','Répercussions confirmées');
    const links=element(dashboard,'div',null,'rpgRoutes');
    const levels=element(dashboard,'details');element(levels,'summary','Niveaux par activité');levels.open=true;
    const grid=element(levels,'div',null,'rpgGrid');
    element(dashboard,'h3','Journal des preuves');
    const ledger=element(dashboard,'div',null,'rpgLedger');
    element(panel,'small','Les XP restent dans ce navigateur et ce profil, sans chiffrement ni synchronisation. Les deux versions actualisent les estimations à réception. Aucun envoi de preuves ni score pour la foi, les prières ou la valeur spirituelle.');
    card={host,title,dashboard,unavailable,hero,grid,ledger,links,counts,status,filter:filterInput,form,note,confirm:confirmInput,source,target,kind,reach,landmark,topicsBox};
    render();
    window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(keyPrefix)){readProofs();render()}});
    new MutationObserver(render).observe(page,{attributes:true,attributeFilter:['class','hidden']});
    window.addEventListener('pagehide',()=>{resetPotential('pending');note.value='';confirmInput.checked=false;form.hidden=true});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)resetPotential('pending');render()});
    window.addEventListener('pageshow',render);
  }
  return {start,render,open};
})();
