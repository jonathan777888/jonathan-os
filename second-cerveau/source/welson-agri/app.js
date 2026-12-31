const asset=new URL(workerFile,document.currentScript.src);
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const glyph={
 leaf:'M12 21v-9M12 16C4 16 3 9 3 6c6 0 9 3 9 10Zm0-4C12 5 16 3 21 3c0 6-3 9-9 9Z',
 star:'M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10C8 12 12 8 12 2Z',
 list:'M9 6h12M9 12h12M9 18h12M3 5l1 1 2-2M3 11l1 1 2-2M3 17l1 1 2-2',
 chart:'M4 20h17M6 16v-4m6 4V5m6 11V9',
 doc:'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',
 folder:'M3 6a2 2 0 0 1 2-2h5l2 3h8a1 1 0 0 1 1 1v11H3ZM4 10h16',
 mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10a7 7 0 1 0 14 0M12 17v4M9 21h6',
 camera:'M3 8h4l2-3h6l2 3h4v12H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
 arrow:'M5 12h14m-6-6 6 6-6 6',close:'M6 6l12 12M6 18 18 6',plus:'M12 5v14M5 12h14',
 send:'M12 20V4M5 11l7-7 7 7',save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 gear:'M3 7h11m4 0h3M3 17h3m4 0h11M18 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM10 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z'
};
const icon=k=>'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyph[k]+'"/></svg>';
const landscape='<svg class="hills" aria-hidden="true" viewBox="0 0 360 183" fill="none"><circle cx="244" cy="75" r="44" fill="#f5c46e"/><path d="M24 139Q106 50 184 90T360 44V183H0" fill="#568573"/><path d="M89 161Q218 67 365 97V183H0" fill="#95b390"/><path d="M0 176Q100 48 360 183H0" fill="#326857"/><path d="M80 183Q195 109 360 120V183" fill="#d6c081"/><g stroke="#34624f" stroke-width="4">'+Array.from({length:9},(_,i)=>'<path d="M'+(116+i*32)+' 188 Q'+(180+i*24)+' 144 '+(293+i*10)+' '+(121+i*2)+'"/>').join('')+'</g><g fill="#153e35"><path d="M166 113q-7-34 1-47 10 21 2 47ZM179 113q-6-24 1-34 7 15 2 34ZM314 116q-8-46 0-61 9 20 3 61Z"/><path d="M0 181Q56 121 170 183Z"/></g><path d="M137 41q5-5 12 0 4-6 11-5m-44 21q4-4 9-1 3-5 8-4" stroke="#c6dccc" stroke-width="2"/></svg>';
const tabs=[['star','Welson'],['list','Diagnostic'],['chart','Chiffres'],['doc','Rapport'],['folder','Dossiers']];
const external=[['','Outils de gestion'],['strategie.html','Plan stratégique'],['psychologie.html','Psychologie humaine'],['fiabilite.html','Centre de fiabilité'],['mapaq.html','Plan d’affaires MAPAQ'],['marketing-strategique.html','Marketing stratégique']];
function identity(){
 const c=window.SecondBrainCloudV52;
 if(window.synStudyAccess?.ready()===false||c?.hasOtherAccountData?.()||c?.isRestorePending?.())return null;
 return c?.getAccountId?.()||'local'
}
const valid=p=>object(p)&&['name','brief','decision','due','next','source'].every(k=>typeof p[k]==='string')&&['CAD','XOF','EUR','USD'].includes(p.currency)&&object(p.numbers)&&keys.every(k=>p.numbers[k]==null||typeof p.numbers[k]==='string')&&Number.isInteger(p.stage)&&!!stages[p.stage]&&Array.isArray(p.notes)&&p.notes.length===12&&p.notes.every(x=>typeof x==='string')&&Array.isArray(p.done)&&p.done.length===12&&p.done.every(x=>typeof x==='boolean')&&Array.isArray(p.chat)&&p.chat.every(x=>object(x)&&typeof x.q==='string'&&typeof x.a==='string');
let current;
function open(area){
 const account=identity();
 if(account===null||window!==window.top||current)return;
 const key='syn-welson-agri-v1:'+account;
 let data={projects:[blank()],selected:0},persist=false,last=null,storageOK=true,issue='',mode=0,draft='',feedback='',busy=false,pending='',job=0,timer,ai,rec,stream,sample=null,cameraId=0,opened=true;
 const linkedMode=k=>k==='finance'?2:k==='agri'?1:0;
 mode=linkedMode(area);
 try{
  last=localStorage.getItem(key);
  if(last!==null){
   const obj=JSON.parse(last);
   if(!object(obj)||!Array.isArray(obj.projects)||!obj.projects.length||!obj.projects.every(valid)||!Number.isInteger(obj.selected)||!obj.projects[obj.selected])throw Error();
   data=obj;persist=true;
  }
 }catch{storageOK=false;issue='Sauvegarde inaccessible. Elle ne sera pas remplacée. Tu peux travailler pour cette session et exporter ton rapport.'}
 const project=()=>data.projects[data.selected];
 const host=document.createElement('dialog');current=host;host.id='welson-agri';host.setAttribute('aria-label','Welson pour AgriPilot');
 host.style.cssText='padding:0;border:0;border-radius:20px;background:#f6f6ee;color:#193b32;width:min(1120px,98vw);height:min(900px,96dvh);max-width:100vw;max-height:100dvh;overflow:hidden;margin:auto;box-sizing:border-box';
 const mount=document.createElement('div'),sheet=document.createElement('style');
 sheet.textContent='#welson-agri::backdrop{background:#071f21b8;backdrop-filter:blur(6px)}@media(max-width:620px){#welson-agri{height:100dvh!important;width:100vw!important;border-radius:0!important}}';
 host.append(sheet,mount);
 const dom=mount.attachShadow({mode:'open'}),$=s=>dom.querySelector(s);
 const skin=document.createElement('style');skin.textContent=css;dom.append(skin);
 const root=document.createElement('div');root.className='shell';dom.append(root);
 const btn=(cmd,label,kind='',title='')=>'<button type="button" class="'+kind+'" data-cmd="'+cmd+'"'+(title?' aria-label="'+esc(title)+'" title="'+esc(title)+'"':'')+'>'+label+'</button>';
 const group=(caption,body,klass='')=>'<section class="card '+klass+'"><h2>'+caption+'</h2>'+body+'</section>';
 const page=i=>btn('nav'+i,icon(tabs[i][0])+tabs[i][1],mode===i?'active':'');
 const setRoute=hash=>history.replaceState(history.state,'',location.pathname+location.search+hash);
 function ok(){return opened&&current===host&&account===identity()}
 function status(t,err=false){
  const r=$('#message');if(r){r.textContent=t;r.hidden=!t;r.classList.toggle('error',err)}
 }
 function save(){
  if(!ok()){if(opened)host.close();return}
  if(!persist||!storageOK)return;
  try{
   if(localStorage.getItem(key)!==last){storageOK=false;throw Error()}
   const next=JSON.stringify(data);
   localStorage.setItem(key,next);last=next;issue='';
  }catch{issue='Écriture interrompue. Vérifie l’espace disponible et les autres onglets. Exporte ton rapport avant de quitter.'}
  const e=$('#issue');if(e){e.hidden=!issue;e.textContent=issue}
 }
 function field(k,label,ph='',rows=2){
  const p=project(),v=esc(k==='notes'?p.notes[p.stage]:p[k]);
  return '<label>'+esc(label)+(rows?'<textarea rows="'+rows+'" maxlength="'+(k==='notes'?24000:2400)+'" data-field="'+k+'" placeholder="'+esc(ph)+'">'+v+'</textarea>':'<input type="'+(k==='due'?'date':'text')+'" maxlength="80" data-field="'+k+'" placeholder="'+esc(ph)+'" value="'+v+'">')+'</label>'
 }
 function toolsLinks(){return '<div class="links">'+external.map(([path,t])=>'<a target="_blank" rel="noopener noreferrer" href="https://agripilot-ai-rho.vercel.app/'+path+'">'+t+' ↗</a>').join('')+'</div>'}
 function results(brief=false,report=false){
  const p=project(),{values,errors}=calculate(p.numbers);
  const entries=Object.entries(values).filter(([k,v])=>report?v!==null:!brief||['sales','result','residual'].includes(k));
  const any=keys.some(k=>p.numbers[k]?.trim());
  if(brief&&!any)return '<p>Estime les ventes de ta récolte et vérifie les charges à couvrir.</p>';
  const info=errors.length?'<p class="error">Vérifie les valeurs en rouge, les unités et les montants.</p>':'';
  const rows=entries.map(([k,v])=>'<div><span>'+metrics[k]+'</span><strong data-metric="'+k+'" class="'+(v<0?'neg':'')+'">'+esc(fmt(k,v,p.currency))+'</strong></div>').join('');
  const extra=!brief&&values.kg===0?'<p>Aucun kilo vendable. Le prix d’équilibre ne peut pas être calculé.</p>':'';
  const signals=[];
  if(!errors.length&&values.result!==null&&values.result<0)signals.push('Les ventes estimées ne couvrent pas toutes les charges du cycle. Il manque '+fmt('result',-values.result,p.currency)+'.');
  if(!errors.length&&values.residual!==null&&values.residual<0)signals.push('La capacité de remboursement est inférieure aux annuités de '+fmt('residual',-values.residual,p.currency)+'.');
  return info+'<div class="metrics">'+rows+'</div>'+extra+signals.map(t=>'<p class="error">'+esc(t)+'</p>').join('')
 }
 function guide(){
  const p=project(),count=p.done.filter(Boolean).length;
  return '<div class="eyebrow">Parcours stratégique</div><div class="split"><strong>'+count+' / 12 étapes validées</strong><span>'+Math.round(count*100/12)+' %</span></div><progress max="12" value="'+count+'"></progress><h3>'+esc(stages[p.stage][0])+'</h3><p>'+esc(stages[p.stage][1])+'</p>'+btn('nav1','Ouvrir le diagnostic '+icon('arrow'),'link')
 }
 function assistant(){
  const p=project(),historyItems=feedback?p.chat.slice(0,-1):p.chat;
  return '<div class="layout"><div class="flow"><div class="hero">'+landscape+'<div class="eyebrow">Welson · Conseil agricole</div><h1>Quelle décision<br>veux-tu préparer ?</h1></div>'+
  '<section class="card composer"><div class="split"><h2>Parler à Welson</h2><small>IA sur cet appareil</small></div>'+
  '<p class="topic">'+esc(stages[p.stage][0])+' · '+esc(p.name||'Projet sans nom')+'</p>'+
  '<div class="actions prompts">'+['Analyser mon projet','Préparer un entretien','Vérifier ma marge'].map((s,i)=>btn('ask'+i,s,'chip')).join('')+'</div>'+
  '<div class="media" hidden><video muted autoplay playsinline hidden></video><canvas hidden></canvas><div class="actions">'+btn('capture','Prendre la photo','primary')+btn('remove','Retirer / fermer')+'</div></div>'+
  '<textarea id="question" aria-label="Ta question" rows="3" maxlength="850" placeholder="Ex. Mes ventes baissent alors que ma récolte augmente. Par où commencer ?">'+esc(draft)+'</textarea>'+
  '<div class="actions controls">'+btn('camera',icon('camera')+'Caméra','subtle')+btn('photo','Photo','subtle')+btn('mic',icon('mic')+'Dicter','subtle')+btn('send','Envoyer '+icon('send'),'primary')+'</div>'+
  '<div id="answer" aria-live="polite"></div><small>Premier envoi ≈ 490 Mo en Wi-Fi. L’analyse peut prendre plusieurs minutes. La photo reste en mémoire temporaire.</small>'+
  '<details><summary>Contexte et commandes vocales</summary><p>Welson utilise ici ton résumé, l’étape choisie, les résultats calculés, ta décision et le dernier échange de ce dossier. Vérifie ses suggestions. La dictée peut utiliser le service vocal de ton navigateur. Dis « Ouvre le diagnostic », « Ouvre les chiffres » ou « Ouvre le rapport », ou dicte ta question, puis valide l’envoi.</p></details></section>'+
  (p.chat.length?'<section class="card"><div class="split"><h2>Échanges · '+p.chat.length+'</h2>'+btn('clear','Effacer','link')+'</div>'+historyItems.slice().reverse().map(x=>'<article><b>'+esc(x.q)+'</b><p class="keep">'+esc(x.a)+'</p></article>').join('')+'</section>':'')+
  '</div><aside class="flow"><section class="card focus">'+guide()+'</section>'+group('Repères financiers',results(true)+btn('nav2','Ouvrir les chiffres '+icon('arrow'),'link'))+group('AgriPilot',toolsLinks())+'</aside></div>'
 }
 function diagnostic(){
  const p=project(),i=p.stage;
  return '<div class="layout reverse">'+group('Les 12 étapes','<div class="steps">'+stages.map(([name],k)=>btn('step'+k,'<i>'+(p.done[k]?'✓':String(k+1).padStart(2,'0'))+'</i>'+esc(name),i===k?'selected':'')).join('')+'</div>','rail')+
  '<div class="flow"><section class="card"><div class="eyebrow">Étape '+(i+1)+' sur 12</div><h1>'+esc(stages[i][0])+'</h1><p class="hint">'+esc(stages[i][1])+'</p>'+field('notes','Mes observations et mes sources','Note les faits, les mesures et ce qui reste à confirmer.',7)+
  '<label class="check"><input type="checkbox" id="validate" '+(p.done[i]?'checked':'')+'>J’ai vérifié cette étape</label><div class="actions">'+btn('review',icon('star')+'Demander à Welson','primary')+(i<11?btn('step'+(i+1),'Suivante '+icon('arrow')):'')+'</div></section>'+
  group('Décision et suivi',field('decision','Décision envisagée')+field('next','Prochaine action','Qui fera quoi ?')+field('due','Date du suivi','',0))+'</div></div>'
 }
 function finance(){
  const p=project();
  return '<div class="layout"><div class="flow">'+group('Hypothèses du projet','<label>Devise des montants<select id="currency">'+['CAD','XOF','EUR','USD'].map(c=>'<option '+(p.currency===c?'selected':'')+'>'+c+'</option>').join('')+'</select></label><p>La devise indique l’unité des montants. Aucun taux de change n’est appliqué. Laisse une case vide si l’information manque.</p>')+
  groups.map(([name,list],i)=>group(name,'<div class="pair">'+list.map(([k,label,u])=>'<label>'+esc(label)+' <small>'+(k==='price'?p.currency+' ':u?'':p.currency)+esc(u||'')+'</small><input inputmode="'+(k==='plants'?'numeric':'decimal')+'" data-num="'+k+'" maxlength="19" value="'+esc(p.numbers[k])+'" placeholder="—"></label>').join('')+'</div>'+(i===0?'<p>La production vendable suppose que toute la quantité après pertes est vendue au prix indiqué.</p>':i===2?'<p>Reprends les montants annuels de la rubrique CDR d’AgriPilot. Ne mélange pas les chiffres de ton cycle et ceux de l’exploitation entière.</p>':''))).join('')+'</div><aside class="flow sticky">'+group('Résultats estimés','<div id="results" aria-live="polite">'+results()+'</div><small>Les tirets indiquent des données manquantes ou un calcul impossible.</small><details><summary>Voir les calculs</summary><p>Ventes = plants × kg par plant × (1 − pertes / 100) × prix. Résultat = ventes − charges variables − charges fixes − amortissement.</p><p>Formule AgriPilot annuelle. Capacité = marge brute + intérêts MLT − prélèvements. Annuités = capital remboursé + intérêts MLT. Solde = capacité − annuités.</p></details>'+btn('ask2',icon('star')+'Examiner avec Welson','primary'))+'</aside></div>'
 }
 function report(){
  const p=project(),part=(name,v)=>v.trim()?'<h3>'+esc(name)+'</h3><p class="keep">'+esc(v)+'</p>':'';
  const rows=groups.flatMap(g=>g[1]).filter(([k])=>Number.isFinite(numeric(k,p.numbers[k])));
  const written=p.notes.map((v,i)=>part((i+1)+'. '+stages[i][0]+(p.done[i]?' · vérifié':''),v)).join('');
  return '<div class="eyebrow">AgriPilot · '+new Date().toLocaleDateString('fr-CA')+'</div><h1>'+esc(p.name||'Projet sans nom')+'</h1><p>Note de décision agricole · '+p.done.filter(Boolean).length+' étapes vérifiées sur 12</p>'+
   part('Contexte',p.brief)+part('Décision envisagée',p.decision)+part('Prochaine action',p.next)+part('Suivi prévu',p.due)+
   (rows.length?'<h2>Hypothèses · '+p.currency+'</h2><div class="metrics">'+rows.map(([k,label,u])=>'<div><span>'+esc(label)+'</span><b>'+esc(p.numbers[k])+' '+esc(k==='price'?p.currency+'/kg':u||p.currency)+'</b></div>').join('')+'</div><h2>Estimations</h2>'+results(false,true)+'<p>Ventes estimées si tout le volume vendable est écoulé. Le solde résiduel annuel correspond à la capacité de remboursement moins les annuités.</p>':'')+
   (written?'<h2>Diagnostic</h2>'+written:'')+
   ((!rows.length&&!written&&!p.brief&&!p.decision&&!p.next)?'<p>Complète ton dossier, ton diagnostic ou tes chiffres pour préparer cette note.</p>':'')
 }
 function projects(){
  const p=project();
  return '<div class="layout"><div class="flow">'+group('Mon dossier',field('name','Nom du projet','Culture ou exploitation',0)+field('brief','Situation et objectif','Quelle production ? Quelle décision dois-tu préparer ? Quelles contraintes connais-tu ?',5)+
  (p.source?'<p>Importé depuis AgriPilot · '+esc(p.source)+'</p>':'')+
  '<div class="actions">'+btn('nav0','Consulter Welson','primary')+btn('add',icon('plus')+'Nouveau dossier')+'</div>')+
  group('Importer depuis AgriPilot','<p>Exporte le plan stratégique ou les données des outils de gestion au format JSON. L’import ajoute un nouveau dossier. Les montants absents de l’export sont à renseigner dans Chiffres.</p>'+btn('import','Importer un fichier JSON')+'<p>Les changements restent indépendants de l’application AgriPilot.</p>')+'</div><aside class="flow">'+
  group('Confidentialité','<label class="check"><input type="checkbox" id="remember" '+(persist?'checked ':'')+(storageOK?'':'disabled')+'>Mémoriser mes dossiers sur ce navigateur</label><p>Les notes, chiffres et 20 derniers échanges par projet restent '+(account==='local'?'visibles dans ce profil de navigateur':'sur cet appareil, associés au compte Synapse actif')+'. Les copies du navigateur sont non chiffrées. Les photos sont exclues de la sauvegarde.</p><p>Sans mémorisation, les dossiers disparaissent à la fermeture de Welson.</p>'+btn('delete','Supprimer ce dossier','danger'))+group('Outils AgriPilot',toolsLinks())+'</aside></div>'
 }
 function frame(){
  if(!ok())return;
  const p=project();
  root.innerHTML='<header><div class="brand"><b>'+icon('leaf')+'</b><strong>AgriPilot</strong><small>Synapse</small></div><div class="actions top"><select aria-label="Dossier actif" id="project">'+data.projects.map((v,i)=>'<option value="'+i+'" '+(data.selected===i?'selected':'')+'>'+esc(v.name||'Projet '+(i+1))+'</option>').join('')+'</select>'+btn('add',icon('plus'),'square','Nouveau dossier')+btn('exit',icon('close'),'square','Retour à Synapse')+'</div></header>'+
  '<nav aria-label="AgriPilot">'+tabs.map((_,i)=>page(i)).join('')+'</nav><main><div id="issue" class="error" '+(issue?'':'hidden')+'>'+esc(issue)+'</div><div role="status" id="message" hidden></div>'+
   [assistant,diagnostic,finance,()=>'<div class="layout"><section class="card paper" id="report">'+report()+'</section><aside>'+group('Partager ma note','<p>Le rapport contient tes observations, tes chiffres et tes décisions. Les échanges IA et les photos restent exclus.</p>'+btn('pdf',icon('doc')+'Imprimer ou créer un PDF','primary')+btn('download',icon('save')+'Télécharger en HTML')+'<p>Le fichier contient des informations du projet. Conserve-le dans un espace privé.</p>')+'</aside></div>',projects][mode]()+
  '</main><footer>'+btn('nav4',icon('gear')+(persist&&storageOK?'Mémoire sur cet appareil':'Session seule · gérer la mémoire'),'link')+btn('exit','Retour à Synapse','link')+'</footer><input type="file" id="image" accept="image/jpeg,image/png,image/webp" hidden><input type="file" id="json" accept=".json,application/json" hidden>';
  const area=mode===2?'finance':'agri';
  const prepare=mode===1?{label:'Préparer ma prochaine action',run(value){
    const field=$('[data-field=next]');
    if(!ok()||!field)return false;
    if(field.value.trim())return 'Une action est déjà prévue. Ton texte est conservé.';
    field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));return true;
  }}:undefined;
  window.WelsonLinks?.mount($('main'),area,{compact:true,prepare,visitAgri:k=>nav(linkedMode(k))});
  if(mode===0){mediaUI();activity()}
  if(mode===2)refreshNumbers();
  if(mode===1){const row=$('.steps'),selected=$('.steps .selected');if(row&&selected)row.scrollLeft=selected.offsetLeft-row.offsetLeft-10}
  if(mode===4)$('#remember').checked=persist;
  $('nav .active')?.setAttribute('aria-current','page')
 }
 function refreshNumbers(){
  const {errors}=calculate(project().numbers);
  dom.querySelectorAll('[data-num]').forEach(x=>x.setAttribute('aria-invalid',String(errors.includes(x.dataset.num))));
  $('#results').innerHTML=results();
 }
 function stopCam(){
  ++cameraId;
  stream?.getTracks().forEach(t=>t.stop());stream=null;
  const v=$('video');if(v)v.srcObject=null
 }
 function stopMic(){
  const r=rec;rec=null;try{r?.abort()}catch{}
  if($('[data-cmd=mic]'))$('[data-cmd=mic]').innerHTML=icon('mic')+'Dicter'
 }
 function mediaUI(){
  if(!$('.media'))return;
  $('.media').hidden=!sample&&!stream;$('video').hidden=!stream;$('canvas').hidden=!sample;
  $('[data-cmd=capture]').hidden=!stream;
  if(sample){const c=$('canvas');c.width=sample.width;c.height=sample.height;c.getContext('2d').putImageData(sample,0,0)}
 }
 function capture(src,w,h){
  if(!w||!h){status('Attends que l’image soit nette.',true);return}
  const f=Math.min(1,384/Math.max(w,h)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(w*f));c.height=Math.max(1,Math.round(h*f));
  const ctx=c.getContext('2d');ctx.drawImage(src,0,0,c.width,c.height);
  sample=ctx.getImageData(0,0,c.width,c.height);stopCam();mediaUI();
  status('Photo prête. Envoie ta question pour demander une observation visuelle.');
 }
 async function camera(){
  if(busy)return;stopCam();stopMic();
  const n=cameraId;
  try{
   const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280}}});
   if(!ok()||busy||mode!==0||n!==cameraId||document.hidden){s.getTracks().forEach(t=>t.stop());return}
   stream=s;sample=null;$('video').srcObject=s;mediaUI();await $('video').play();status('Cadre un détail de la culture ou de l’installation.');
  }catch{if(n===cameraId&&ok()){stopCam();mediaUI();status('Caméra indisponible. Tu peux joindre une photo.',true)}}
 }
 function dictate(){
  if(rec){stopMic();return}
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){status('Dictée indisponible. Utilise le micro de ton clavier.',true);$('#question').focus();return}
  if(!speechAllowed&&!confirm('La dictée peut transmettre ta voix au service de reconnaissance du navigateur. Activer le micro pour cette session ?'))return;
  try{
   const r=rec=new SR();r.lang='fr-CA';r.continuous=false;r.interimResults=false;
   r.onstart=()=>{if(rec===r){speechAllowed=true;$('[data-cmd=mic]').textContent='Arrêter';status('Je t’écoute…')}};
   r.onresult=e=>{
    if(rec!==r||!ok())return;
    if(e.results[0].isFinal===false)return;
    window.WelsonLinks?.infer?.('agri',e.results[0][0].transcript,'voice',!persist||!storageOK||!!issue);
    const text=e.results[0][0].transcript.trim(),s=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.!?]/g,'').trim();
    const m=s.match(/^(?:welson[, ]+)?ouvre (?:le |les |mes )?(diagnostic|chiffres|rapport|dossiers)$/);
    if(m){nav({diagnostic:1,chiffres:2,rapport:3,dossiers:4}[m[1]]);return}
    draft=(draft+' '+text).trim().slice(0,850);$('#question').value=draft;status('Vérifie ta question avant de l’envoyer.')
   };
   r.onerror=()=>{if(rec===r)status('Dictée interrompue. Réessaie ou écris ta question.',true)};
   r.onend=()=>{if(rec===r){rec=null;$('[data-cmd=mic]').innerHTML=icon('mic')+'Dicter'}};
   r.start()
  }catch{stopMic();status('Le navigateur ne peut pas lancer la dictée.',true)}
 }
 let speechAllowed=false;
 function terminate(){
  ++job;clearTimeout(timer);ai?.terminate();ai=null;busy=false;pending=''
 }
 function activity(){
  if(!$('#answer'))return;
  for(const x of dom.querySelectorAll('.controls button,.prompts button,#question,.media button,[data-cmd=clear]'))x.disabled=busy;
  $('#answer').innerHTML=busy?'<div class="progress"><span>'+esc(pending)+'</span>'+btn('cancel','Annuler')+'</div>':feedback?'<article class="reply"><p><b>'+esc(project().chat.at(-1)?.q)+'</b></p><div class="eyebrow">Welson · Piste à vérifier</div><p class="keep">'+esc(feedback)+'</p><small>Vérifie les observations sur le terrain. Aucun diagnostic phytosanitaire.</small></article>':'';
 }
 function fail(reason){
  terminate();feedback='';activity();status(reason,true);$('main').scrollTop=0
 }
 function send(){
  if(!ok()||busy||mode!==0)return;
  if(stream){status('Prends une photo ou ferme la caméra avant l’envoi.',true);return}
  if(!draft.trim()&&!sample){status('Écris ta question ou ajoute une photo.',true);$('#question').focus();return}
  stopMic();status('');
  const p=project(),photo=sample,question=draft.trim()||'Que vois-tu sur cette photo de terrain ?';
  const prev=p.chat.at(-1);
  const hadFeedback=!!feedback;
  if(draft.trim())window.WelsonLinks?.infer?.('agri',draft,'write',!persist||!storageOK||!!issue);
  // Only the existing on-device worker gets a generic next step, never the source.
  const suggestion=window.WelsonLinks?.advice('agri')?.tip;
  const context=(suggestion&&!photo?'Petit geste proposé : '+suggestion+'\n':'')+contextFor(p)+(prev?'\nÉchange précédent : '+prev.q.slice(0,132)+' / '+prev.a.slice(0,230):'');
  const token=++job;
  busy=true;pending='Préparation du modèle local…';feedback='';if(hadFeedback)frame();else activity();
  $('#answer').scrollIntoView({block:'nearest'});
  function arm(){clearTimeout(timer);timer=setTimeout(()=>{if(token===job&&ok())fail('Délai dépassé. Ton brouillon est conservé. Réessaie en Wi-Fi sur un appareil plus puissant.')},210000)}
  function problem(){if(ok()&&job===token)fail('Analyse locale indisponible. Vérifie le Wi-Fi et la mémoire libre, puis réessaie. Les calculs restent disponibles.')}
  try{
   if(!ai)ai=new Worker(asset,{type:'module'});
   arm();ai.onerror=problem;
   ai.onmessage=({data:m})=>{
    if(token!==job||!ok()||!busy||p!==project())return;
    arm();
    if(m.error){problem();return}
    if(typeof m.answer==='string'){
     const a=m.answer.replace(/<think>[\s\S]*?<\/think>/gi,'').trim();
     if(!a||/<think|<\||(.{12,})\1\1|https?:\/\//i.test(a)||/(?:[0-9]+\s*(?:mg|ml|g\/|l\/)|pesticide|fongicide|herbicide|insecticide|pulvéris|dosage)/i.test(a)){
      fail('Je ne peux pas confirmer cette réponse. Précise la décision ou montre un détail plus net.');return
     }
     clearTimeout(timer);++job;busy=false;
     const shown=(photo?'Photo · ':'')+question;
     p.chat.push({q:shown,a});p.chat=p.chat.slice(-20);save();
     sample=null;draft='';feedback=a;
     frame();$('#answer').scrollIntoView({block:'nearest'});return
    }
    if(m.active)pending='Analyse locale en cours…';
    if(m.tokens)pending='Rédaction en cours'+'.'.repeat((m.tokens/6)%3+1);
    if(m.mb!=null)pending='Chargement de l’IA · '+m.mb+' Mo reçus';
    activity()
   };
   ai.postMessage({question,context:photo?context.slice(0,280):context,photo})
  }catch{problem()}
 }
 function nav(i){
  if(busy&&i!==0&&!confirm('Interrompre l’analyse en cours ?'))return;
  if(busy&&i===0)return;
  if(busy)terminate();
  stopMic();stopCam();if(i!==0)sample=null;
  mode=i;frame()
 }
 function resetTools(){terminate();stopMic();stopCam();sample=null;draft='';feedback=''}
 function switchTo(i){
  resetTools();data.selected=i;save();mode=0;frame()
 }
 function add(p){
  if(data.projects.length>=50){status('La limite de 50 dossiers est atteinte.');return}
  data.projects.push(p);switchTo(data.projects.length-1);nav(4);
  const x=$('[data-field=name]');x.focus();x.select()
 }
 function download(){
  const doc='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(project().name)+'</title><style>body{max-width:760px;margin:auto;padding:28px;color:#193d32;font:16px/1.55 system-ui;overflow-wrap:anywhere}.keep{white-space:pre-wrap}.metrics div{display:flex;justify-content:space-between;gap:16px;border-bottom:1px solid #ddd;padding:7px 0}h1,h2,h3{break-after:avoid}h1{font:38px Georgia}h2{margin-top:30px}.eyebrow{color:#5a705f} .neg{color:#a42c20}</style><body>'+report()+'</body></html>';
  const url=URL.createObjectURL(new Blob([doc],{type:'text/html;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='AgriPilot-'+(project().name.replace(/[^a-zA-Z0-9À-ÿ-]+/g,'-').slice(0,50)||'Note')+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 function printNote(){
  const w=window.open('','_blank');
  if(!w){status('Autorise la fenêtre d’impression ou télécharge le rapport HTML.',true);return}
  const d=w.document;w.opener=null;
  d.title='AgriPilot · Rapport';
  d.body.innerHTML='<style>body{font:15px/1.5 system-ui;color:#173d32;max-width:800px;margin:32px auto;overflow-wrap:anywhere}.keep{white-space:pre-wrap}.metrics div{display:flex;justify-content:space-between;border-bottom:1px solid #ccc;padding:6px 0}h2,h3{break-after:avoid}h1{font:36px Georgia}</style>'+report();
  w.focus();w.print()
 }
 function edits(e){
  if(!ok())return;
  const x=e.target,k=x.dataset.field,n=x.dataset.num,p=project();
  if(x.id==='question'){draft=x.value;return}
  if(k){
   if(k==='notes')p.notes[p.stage]=x.value;else p[k]=x.value;
   if(k==='name')$('#project').options[data.selected].textContent=x.value||'Sans nom';
   save()
  }else if(n){p.numbers[n]=x.value;refreshNumbers();save()}
 }
 async function changed(e){
  if(!ok())return;
  const x=e.target,p=project();
  if(e.isTrusted&&(x.id==='question'||x.dataset.field&&x.dataset.field!=='name'&&x.type!=='date'))
    window.WelsonLinks?.infer?.('agri',x.value,'write',!persist||!storageOK||!!issue);
  if(x.id==='project'){
   if(busy&&!confirm('Arrêter l’analyse et changer de dossier ?')){x.value=data.selected;return}
   switchTo(+x.value)
  }
  if(x.id==='validate'){
   p.done[p.stage]=x.checked;save();
   // Respect session-only dossiers. Explicit sharing remains available in both modes.
   if(x.checked&&persist&&storageOK&&!issue)window.WelsonLinks?.signal('agri','agri');
   frame()
  }
  if(x.dataset.num&&persist&&storageOK&&!issue){
   const {values,errors}=calculate(p.numbers);
   const ready=[values.result,values.residual].filter(Number.isFinite);
   if(!errors.length&&ready.length)window.WelsonLinks?.signal('finance',ready.some(n=>n<0)?'budget':'margin');
  }
  if(x.id==='currency'){
   if(keys.some(k=>p.numbers[k])&&!confirm('Conserver les nombres tels quels et changer uniquement la devise ?')){x.value=p.currency;return}
   p.currency=x.value;save();frame()
  }
  if(x.id==='remember'){
   if(x.checked){persist=true;save();frame()}
   else{
    if(!confirm('Effacer sur cet appareil la copie enregistrée des dossiers Welson AgriPilot de ce profil ? Les dossiers resteront ouverts jusqu’à la fermeture de Welson.')){x.checked=true;return}
    try{if(localStorage.getItem(key)!==last)throw Error();localStorage.removeItem(key);last=null;persist=false;frame()}
    catch{x.checked=true;status('Suppression impossible. Vérifie le navigateur et les autres onglets.',true)}
   }
  }
  if(x.id!=='image'&&x.id!=='json')return;
  const f=x.files[0];x.value='';if(!f)return;
  try{
   if(x.id==='json'){
    if(f.size>2000000)throw Error('Ce fichier dépasse 2 Mo.');
    const imported=parseImport(JSON.parse(await f.text()));
    if(!ok()||!x.isConnected||p!==project())return;
    const count=imported.notes.filter(Boolean).length;
    if(confirm('Importer '+count+' étapes renseignées dans un nouveau dossier ? Les dossiers existants seront conservés.')){
     add(imported);status('Import terminé. '+count+' étapes renseignées. Vérifie les informations avant leur utilisation.')
    }
   }else{
    if(f.size>16000000||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('Choisis une photo JPG, PNG ou WebP de 16 Mo maximum.');
    const image=await createImageBitmap(f);
    try{if(ok()&&!busy&&x.isConnected&&p===project())capture(image,image.width,image.height)}finally{image.close()}
   }
  }catch(err){if(ok())status(err.name==='Error'?err.message:'Fichier illisible. Vérifie son format.',true)}
 }
 function unsaved(){return (!persist||issue)&&data.projects.some(p=>p.source||p.brief||p.next||p.decision||p.notes.some(Boolean)||p.done.some(Boolean)||p.chat.length||keys.some(k=>p.numbers[k]))}
 function exit(){
  if((busy||unsaved())&&!confirm(busy?'Fermer Welson et arrêter l’analyse ?':'La mémoire locale est désactivée ou indisponible. Les données non enregistrées seront perdues. Fermer quand même ?'))return;
  host.close()
 }
 function command(e){
  if(!ok())return;
  const cmd=e.target.closest('[data-cmd]')?.dataset.cmd;if(!cmd)return;
  const p=project();status('');
  if(cmd.startsWith('nav')){if(mode===+cmd.slice(3))return;return nav(+cmd.slice(3))}
  if(cmd.startsWith('step')){p.stage=+cmd.slice(4);save();frame();if(innerWidth<760)$('[data-field=notes]')?.closest('section').scrollIntoView({block:'start'});return}
  if(cmd.startsWith('ask')||cmd==='review'){
   if(busy)return;
   const prompts=['Quelle est la première hypothèse à vérifier pour décider ? Propose une action concrète.','Quelle question ouverte poser au producteur pour comprendre ce qui freine son projet ?','Quelle information dois-je vérifier avant de conclure sur ma marge ?'];
   draft=cmd==='review'?'À l’étape « '+stages[p.stage][0]+' », quel point dois-je encore vérifier ?':prompts[+cmd.slice(3)];
   feedback='';stopCam();nav(0);$('#question').focus();return
  }
  switch(cmd){
   case 'exit':exit();break;
   case 'add':if(!busy||confirm('Arrêter l’analyse et créer un dossier ?'))add(blank('Projet '+(data.projects.length+1)));break;
   case 'delete':
    if(confirm('Supprimer ce dossier Welson et ses échanges ? Cette suppression est définitive.')){
     data.projects.splice(data.selected,1);if(!data.projects.length)data.projects.push(blank());switchTo(0)
    }break;
   case 'clear':if(confirm('Effacer les échanges Welson de ce dossier ?')){p.chat=[];feedback='';save();frame()}break;
   case 'import':$('#json').click();break;
   case 'download':download();break;
   case 'pdf':printNote();break;
   case 'mic':dictate();break;
   case 'camera':if(stream){stopCam();mediaUI()}else camera();break;
   case 'capture':{const v=$('video');capture(v,v.videoWidth,v.videoHeight);break}
   case 'photo':stopCam();mediaUI();$('#image').click();break;
   case 'remove':stopCam();sample=null;mediaUI();break;
   case 'send':send();break;
   case 'cancel':terminate();activity();status('Analyse annulée.');break
  }
 }
 const listeners=new AbortController(),opts={signal:listeners.signal};
 const closeIfChanged=()=>{if(!ok()&&host.open)host.close()};
 function dispose(){
  if(!opened)return;opened=false;resetTools();listeners.abort();host.remove();current=null;
  if(['#welson-agri','#agripilot'].includes(location.hash))setRoute('#synapse')
 }
 root.addEventListener('click',command);
 root.addEventListener('input',edits);
 root.addEventListener('change',changed);
 root.addEventListener('keydown',e=>{e.stopPropagation();if(e.target.id==='question'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey))send()});
 host.addEventListener('cancel',e=>{e.preventDefault();exit()});
 host.addEventListener('close',dispose,{once:true});
 window.addEventListener('secondbrain:auth-change',closeIfChanged,opts);
 window.addEventListener('storage',e=>{if(e.key===null||e.key===key){if(persist)host.close()}else closeIfChanged()},opts);
 window.addEventListener('beforeunload',e=>{if(unsaved()&&ok()){e.preventDefault();e.returnValue=true}},opts);
 window.addEventListener('pagehide',dispose,opts);
 window.addEventListener('hashchange',()=>{if(!['#agripilot','#welson-agri'].includes(location.hash))host.close()},opts);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMic();stopCam();mediaUI()}else closeIfChanged()},opts);
 document.body.append(host);frame();host.showModal();setRoute('#welson-agri')
}
window.WelsonAgri=Object.freeze({open});

