// Companion to pro-ece.html. Never write course progress or send portfolio data to a server.
function showExperience(parts) {
 'use strict';
 const [route,arg]=parts;
 const storageKey = 'syn.experience.v1:' + new URL('.', location.href).pathname;
 const types = ['Projet personnel','Simulation pédagogique','Projet scolaire','Bénévolat','Stage','Mandat indépendant','Emploi salarié'];
 const fields = {
  title:'Titre du projet', type:'Cadre de l’expérience', author:'Nom à afficher', role:'Mon rôle', org:'Organisation ou bénéficiaire',
  domain:'Domaine ECE', job:'Métier visé', problem:'Problème à résoudre', specs:'Cahier des charges et critères de réussite',
  skills:'Compétences et outils utilisés', work:'Ma contribution personnelle', ai:'Aide de l’IA et vérifications effectuées',
  proof:'Preuves techniques', method:'Comment reproduire ou vérifier le test', result:'Résultats mesurés et limites',
  reviewer:'Nom et fonction du tiers', reviewed:'Date de l’avis', feedback:'Ce que le tiers a observé', reference:'Référence de l’attestation ou lien'
 };
 const hints = {
  title:'Ex. Surveillance de l’humidité dans une serre', role:'Ex. Développeur du prototype',
  problem:'Qui a rencontré quelle difficulté ?', specs:'Quel résultat fallait-il atteindre et sous quelles contraintes ?',
  skills:'Ex. ESP32, MQTT, diagnostic réseau', work:'Décris tes décisions, ce que tu as construit et ce que tu as testé.',
  ai:'Indique les suggestions utilisées, tes corrections ou l’absence d’aide.',
  proof:'Une référence par ligne. Par exemple un lien vers un commit précis, un schéma, une vidéo ou un rapport de test.',
  method:'Matériel, version, protocole et valeur attendue', result:'Compare le résultat observé à la cible, avec les unités. Signale les échecs.',
  feedback:'Indique la partie relue et les réserves éventuelles.'
 };
 const empty = () => ({...Object.fromEntries(Object.keys(fields).map(k=>[k,''])),type:types[0],sessions:[]});
 const today = () => {const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
 const validDate = s => /^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 const validSession = s => validDate(s.day)&&s.day<=today()&&/^\d{1,4}$/.test(s.minutes)&&+s.minutes>0&&+s.minutes<=1440&&s.task.trim();
 const minutes = p => p.sessions.filter(validSession).reduce((n,s)=>n+Number(s.minutes),0);
 const duration = n => Math.floor(n/60)+' h '+String(n%60).padStart(2,'0');
 const external = p => validDate(p.reviewed)&&p.reviewed<=today()&&[p.reviewer,p.feedback,p.reference].every(s=>s.trim());
 const status = p => external(p)?'Avis externe documenté · déclaré':p.proof.trim()?'Preuves renseignées':'Brouillon';
 const name = p => p.title.trim()||'Projet sans titre';
 const valid = p => object(p)&&Object.keys(fields).every(k=>typeof p[k]==='string')&&types.includes(p.type)&&
  Array.isArray(p.sessions)&&p.sessions.every(s=>object(s)&&['day','minutes','task'].every(k=>typeof s[k]==='string'));
 const newId = () => Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(16).padStart(8,'0')).join('');
 let snapshot, projects;
 try {
  snapshot=localStorage.getItem(storageKey);
  projects=snapshot===null?[]:JSON.parse(snapshot);
  if(!Array.isArray(projects)||projects.some(p=>!valid(p)||!/^[a-f0-9]{32}$/.test(p.id))||new Set(projects.map(p=>p.id)).size!==projects.length) throw Error();
 } catch {
  main.innerHTML='<h1>Expérience</h1><p role="alert">Stockage bloqué ou dossiers illisibles. Aucune donnée remplacée. Vérifie le stockage de ce navigateur avant de réessayer.</p>';
  return;
 }
 function commit(next) {
  try {
   if(localStorage.getItem(storageKey)!==snapshot)return 'Modification dans un autre onglet. Exporte ta fiche avant de recharger.';
   const json=JSON.stringify(next);
   localStorage.setItem(storageKey,json);snapshot=json;projects=next;return '';
  } catch {return 'Enregistrement impossible. Exporte ta fiche avant de quitter.'}
 }
 function download(p){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'synapse-experience-1',project:p},null,2)],{type:'application/json'}));
  a.download='experience-'+p.id.slice(0,8)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 function home(){
  main.innerHTML=`<section class="hero"><div class="stack"><span class="kicker">Synapse VR ECE · Mon dossier</span>
   <h1>Expérience professionnelle et preuves de compétences</h1>
   <p>Décris ta contribution, consigne tes séances et rassemble les preuves qu’un recruteur peut consulter.</p>
   <div class="row"><a href="#experience-new" class="btn go">+ Nouveau projet</a><button id="xp-import">Importer une fiche</button>
   <input type="file" id="xp-file" accept=".json,application/json" hidden></div></div>
   <div class="meter"><strong>${projects.length} projet${projects.length===1?'':'s'}</strong>
   <span>${duration(projects.reduce((sum,p)=>sum+minutes(p),0))} consignées · tous cadres confondus</span>
   <small>${projects.filter(external).length} avec avis externe documenté</small></div></section>
   <p id="xp-info" role="status">Fiches locales, propres à cette version et à ce navigateur. Exporte tes fiches pour les transférer ou les sauvegarder.</p>
   ${projects.length?'<div class="split"><h2>Mes projets</h2><div class="filter"><input id="xp-filter" aria-label="Rechercher un projet" type="search" placeholder="Projet, compétence, métier…"></div></div>':
   '<article class="stack"><h2>Par quoi commencer ?</h2><p>Choisis une tâche que tu as réalisée. Ajoute un test, une mesure et une référence consultable. Une simulation reste une expérience pédagogique.</p><div class="row"><a href="#farm">Ouvrir Smart Farm →</a><a href="#metiers">Choisir un métier →</a></div></article>'}
   <div id="xp-list" class="grid"></div>`;
  function list(){
   const q=normalize(el('xp-filter')?.value||'');
   el('xp-list').innerHTML=projects.filter(p=>normalize([p.title,p.type,p.domain,p.job,p.skills,p.org,p.role].join(' ')).includes(q)).map(p=>
    `<article class="course"><span class="kicker">${esc(p.type)}</span><h3>${esc(name(p))}</h3>
    <p>${esc([p.domain,p.job].filter(Boolean).join(' · '))}</p><small>${duration(minutes(p))} · ${status(p)}</small>
    <a href="#experience-${p.id}">Ouvrir le dossier →</a></article>`).join('')||(q?'<p>Aucun projet trouvé.</p>':'');
  }
  list();if(el('xp-filter'))el('xp-filter').oninput=list;
  el('xp-import').onclick=()=>el('xp-file').click();
  el('xp-file').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   const msg=el('xp-info');e.target.value='';
   try{
    if(f.size>10*1024*1024)throw Error();
    const data=JSON.parse(await f.text()),src=data.project;
    if(data.format!=='synapse-experience-1'||!valid(src)||!msg.isConnected)throw Error();
    const copy=empty();for(const k in fields)copy[k]=src[k];
    copy.sessions=src.sessions.map(({day,minutes,task})=>({day,minutes,task}));copy.id=newId();
    if(!confirm('Importer « '+name(copy)+' » comme nouvelle fiche sans écraser les autres ?'))return;
    const error=commit([copy,...projects]);if(error)msg.textContent=error;else location.hash='experience-'+copy.id;
   }catch{msg.textContent='Fichier invalide ou trop volumineux. Choisis une fiche JSON exportée depuis Expérience.'}
  };
 }
 if(!route){home();return}
 const existing=projects.find(p=>p.id===route);
 let p=existing||{...empty(),id:newId()};
 const index=/^\d+$/.test(arg)?Number(arg):-1;
 if(route==='cours'&&domains[index]&&complete(index)){
  const r=record(index);
  Object.assign(p,{type:types[1],title:lessons[index][1],domain:domains[index].name,specs:domains[index].target,
   proof:String(r.ref||''),result:[r.note,r.limit].filter(Boolean).join('\n'),method:receipt(index)});
 }else if(route==='metier'&&roles[index]){
  p.job=roles[index].name;p.domain=domains[roles[index].d[0]].name;
 }else if(route==='farm'){
  Object.assign(p,{type:types[1],title:'Smart Farm · Irrigation de la serre',domain:domains[9].name,
   specs:'Irriguer 1 500 plants en 6 h maximum sans dépasser la réserve disponible.'});
  if(Array.isArray(state.p)&&state.p.length===3&&state.p.every(Number.isFinite)&&state.p[0]>0){
   const [f,l,b]=state.p;
   p.method='Simulation Smart Farm · '+f+' L/min, '+l+' L/plant, réserve de '+b+' L.';
   p.result='Simulation · '+1500*l+' L en '+Math.ceil(1500*l/f)+' min.';
  }
 }else if(!existing&&route!=='new'){home();return}
 let dirty=false;
 function persist(){
  const error=commit([p,...projects.filter(x=>x.id!==p.id)]);
  dirty=!!error;
  if(!error)el('xp-delete').hidden=false;
  if(!error&&location.hash!=='#experience-'+p.id)history.replaceState(history.state,'','#experience-'+p.id);
  el('xp-save').textContent=error||'Enregistré sur cet appareil';
  el('xp-save').classList.toggle('xp-bad',dirty);
 }
 function section(k,wide=false){
  const multi=['problem','specs','skills','work','ai','proof','method','result','feedback','reference'].includes(k);
  const attrs=' data-field="'+k+'" id="xp-'+k+'" placeholder="'+esc(hints[k]||'')+'"';
  const opts=k==='type'?types:k==='domain'?['',...domains.map(d=>d.name)]:null;
  const control=opts?'<select'+attrs+'>'+opts.map(s=>'<option value="'+esc(s)+'">'+esc(s||'Transversal ou autre')+'</option>').join('')+'</select>':
   multi?'<textarea'+attrs+' maxlength="16000"></textarea>':'<input'+attrs+(k==='reviewed'?' type="date" max="'+today()+'"':k==='job'?' list="xp-jobs"':'')+' maxlength="250">';
  return '<label class="'+(wide?'xp-wide':'')+'">'+fields[k]+control+'</label>';
 }
 function editor(tab=0){
  main.innerHTML=`<div class="split"><a href="#experience">‹ Mes expériences</a><span role="status" id="xp-save"></span></div>
   <div class="split"><h1 id="xp-name"></h1><div class="row"><button id="xp-json">Exporter la fiche JSON</button><button class="go" id="xp-preview">Aperçu et PDF</button></div></div>
   <div class="xp-tabs">${['1 · Projet','2 · Travail et heures','3 · Preuves','4 · Avis externe'].map((s,i)=>'<button data-step="'+i+'">'+s+'</button>').join('')}</div>
   <form class="stack" id="xp-form" autocomplete="off">
   <section class="stack"><h2>Mission et contexte</h2><div class="xp-pair">${['title','type','author','role','org','domain'].map(k=>section(k)).join('')}${section('job',true)}
   <datalist id="xp-jobs">${roles.map(r=>'<option value="'+esc(r.name)+'"></option>').join('')}</datalist>
   ${section('problem',true)+section('specs',true)}</div></section>
   <section class="stack"><h2>Travail réalisé</h2>${section('skills')+section('work')+section('ai')}
   <div class="split"><h3>Journal des séances</h3><strong id="xp-hours"></strong></div>
   <small>Seules les séances datées, décrites et de 1 à 1 440 minutes comptent dans le total.</small>
   <div class="stack" id="xp-log"></div><button type="button" id="xp-add">+ Ajouter une séance</button></section>
   <section class="stack"><h2>Rendre mon travail vérifiable</h2>${section('proof')+section('method')+section('result')}
   <small>Vérifie les droits d’accès et retire les liens privés ou temporaires avant de partager le rapport.</small></section>
   <section class="stack"><h2>Avis d’un tiers</h2><p>Recopie uniquement un avis reçu. Demande l’accord du tiers avant de partager son nom. Synapse ne vérifie ni l’identité ni l’attestation.</p>
   <div class="xp-pair">${section('reviewer')+section('reviewed')+section('feedback',true)+section('reference',true)}</div><strong id="xp-validation"></strong></section>
   </form><div class="split"><button id="xp-delete" class="xp-bad">Supprimer la fiche</button><button class="go" id="xp-next"></button></div>`;
  el('xp-save').textContent=dirty?'Échec de sauvegarde. Exporte ta fiche avant de quitter.':projects.includes(p)?'Enregistré sur cet appareil':'Brouillon local · modification enregistrée automatiquement';
  const form=el('xp-form');form.onsubmit=e=>e.preventDefault();
  for(const input of form.querySelectorAll('[data-field]')) input.value=p[input.dataset.field];
  function refresh(){
   el('xp-name').textContent=p.title.trim()||'Nouvelle expérience';
   el('xp-hours').textContent=duration(minutes(p));
   el('xp-validation').textContent=external(p)?'Avis documenté sur déclaration':'Avis non documenté ou incomplet';
  }
  function log(){
   el('xp-log').innerHTML=p.sessions.map((s,i)=>`<div class="xp-session" data-row="${i}">
    <label>Date<input type="date" data-key="day" value="${esc(s.day)}" max="${today()}"></label>
    <label>Minutes<input type="number" min="1" max="1440" data-key="minutes" value="${esc(s.minutes)}"></label>
    <label>Tâche réalisée<input data-key="task" maxlength="1000" value="${esc(s.task)}"></label>
    <button type="button" aria-label="Retirer la séance ${i+1}">Retirer</button></div>`).join('');
   el('xp-log').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
    if(!confirm('Retirer cette séance ?'))return;
    p.sessions.splice(i,1);log();refresh();persist();
   });
  }
  el('xp-add').onclick=()=>{
   p.sessions.push({day:today(),minutes:'',task:''});log();persist();
   el('xp-log').lastElementChild.querySelector('[data-key="minutes"]').focus();
  };
  form.oninput=e=>{
   const t=e.target;
   if(t.dataset.field)p[t.dataset.field]=t.value;
   else if(t.dataset.key)p.sessions[t.closest('[data-row]').dataset.row][t.dataset.key]=t.value;
   else return;
   refresh();persist();
  };
  function step(i){
   tab=i;
   main.querySelectorAll('[data-step]').forEach((b,j)=>{b.setAttribute('aria-pressed',i===j);b.onclick=()=>step(j)});
   [...form.children].forEach((s,j)=>s.hidden=i!==j);
   el('xp-next').textContent=i===3?'Voir le rapport':'Continuer →';
  }
  function preview(){
   if(!p.title.trim()){step(0);el('xp-title').focus();el('xp-save').textContent='Donne un titre au projet.';return}
   if(p.sessions.some(s=>!validSession(s))){
    step(1);el('xp-save').textContent='Complète ou retire les séances incomplètes ou futures.';
    el('xp-log').children[p.sessions.findIndex(s=>!validSession(s))].querySelector('input').focus();return;
   }
   if(p.reviewed&&(!validDate(p.reviewed)||p.reviewed>today())){step(3);el('xp-reviewed').focus();el('xp-save').textContent='Vérifie la date de l’avis.';return}
   if(!projects.includes(p))persist();
   if(!dirty){window.WelsonLinks?.signal('evidence','evidence');report(tab)}else el('xp-save').scrollIntoView();
  }
  el('xp-next').onclick=()=>{if(tab===3)preview();else{step(tab+1);scrollTo(0,0)}};
  el('xp-preview').onclick=preview;
  el('xp-json').onclick=()=>download(p);
  el('xp-delete').hidden=!projects.includes(p);
  el('xp-delete').onclick=()=>{
   if(!confirm('Supprimer définitivement la fiche « '+name(p)+' » de cette version ?'))return;
   const error=commit(projects.filter(x=>x.id!==p.id));if(error)el('xp-save').textContent=error;else location.hash='experience';
  };
  log();refresh();step(tab);scrollTo(0,0);
 }
 function report(tab){
  const lines=s=>s.split('\n').map(line=>{
   const u=line.trim();
   if(/^https:\/\/\S+$/i.test(u)){
    try{const url=new URL(u);if(!url.username&&!url.password)return '<a target="_blank" rel="noopener noreferrer" href="'+esc(url.href)+'">'+esc(u)+'</a>'}catch{}
   }
   return esc(line);
  }).join('\n');
  const rows=ks=>ks.filter(k=>p[k].trim()).map(k=>'<div><h3>'+fields[k]+'</h3><p>'+(['proof','reference'].includes(k)?lines(p[k]):esc(p[k]))+'</p></div>').join('');
  const sessions=p.sessions.slice().sort((a,b)=>a.day.localeCompare(b.day));
  main.innerHTML=`<div class="split"><button id="xp-back">‹ Modifier</button><button id="xp-print" class="go">Imprimer / Enregistrer en PDF</button></div>
   <p>Relis les informations personnelles et les liens. Dans la boîte d’impression, choisis « Enregistrer au format PDF ».</p>
   <article class="stack xp-paper"><span class="kicker">Synapse VR ECE · ${esc(p.type)}</span><h1>${esc(name(p))}</h1>
   <p>${esc([p.author,p.role,p.org].filter(Boolean).join(' · '))}</p>
   ${sessions.length?'<strong>'+sessions[0].day+' → '+sessions.at(-1).day+' · '+duration(minutes(p))+' consignées</strong>':''}
   ${rows(['domain','job','problem','specs'])}
   <h2>Travail réalisé</h2>${rows(['skills','work','ai'])||'<p>À préciser</p>'}
   ${sessions.map(s=>'<div><h3>'+esc(s.day)+' · '+duration(+s.minutes)+'</h3><p>'+esc(s.task)+'</p></div>').join('')}
   <h2>Preuves et résultats</h2>${rows(['proof','method','result'])||'<p>À documenter</p>'}
   <h2>Avis externe</h2><p>${external(p)?'Avis documenté sur déclaration':'Avis non documenté ou incomplet'}</p>
   ${rows(['reviewer','reviewed','feedback','reference'])}
   <small>Fiche déclarative du ${today()}. Les heures, les contributions et les avis sont renseignés par l’auteur. Ce rapport ne certifie pas un emploi.</small></article>`;
  el('xp-back').onclick=()=>editor(tab);el('xp-print').onclick=()=>window.print();scrollTo(0,0);
 }
 editor();
}
