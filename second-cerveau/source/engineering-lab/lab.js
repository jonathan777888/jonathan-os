'use strict';
(() => {
const $=id=>document.getElementById(id);
const icons={
 back:'M20 12H4m7-7-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',down:'m5 8 7 7 7-7',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3',
 vr:'M6 5h12q3 0 3.5 4l.5 7q0 3-3 3h-2q-2 0-3-2l-1-1q-1-1-2 0l-1 1q-1 2-3 2H5q-3 0-3-3l.5-7Q3 5 6 5z M7 11h1m8 0h1',
 book:'M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',orbit:'M9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0 M3 3c5-5 23 13 18 18S-2 8 3 3 M21 3C16-2-2 16 3 21S26 8 21 3',
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 keys:'M2 5h20v14H2z M5 9h.3M9 9h.3M13 9h.3M17 9h.3M5 12h.3M9 12h.3M13 12h.3M17 12h.3M8 15h8',
 erase:'M2 12l6-8h14v16H8z M11 9l6 6m0-6-6 6',undo:'M3 5v6h6 M3 11a9 9 0 1 1 2 8',
 pen:'M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1z M14 6l4 4',
 lamp:'M9 18h6M10 21h4 M9 15c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7z',
 code:'m7 6-6 6 6 6m10-12 6 6-6 6M14 4l-4 16',x:'M5 5l14 14M5 19 19 5',
 play:'M6 4v16l13-8Z',out:'M5 19 19 5M7 5h12v12',check:'m4 12 5 5L20 6'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
function el(tag,text,parent,cls){
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  parent?.append(n);return n;
}
function button(to,name,act,arg,cls){
  const n=el('button',name,to,cls);n.type='button';n.dataset.act=act;
  if(arg!=null)n.dataset.arg=arg;
  return n;
}
function label(btn,txt,k){
  btn.textContent=txt;
  if(k)el('i',null,btn).innerHTML=icon(k);
}
const {missions,points,stages}=Lab, pad=n=>String(n).padStart(2,'0');
let state,stored=null,canSave=true;
try {
  stored=localStorage.getItem(Lab.key);
  const data=stored===null?null:JSON.parse(stored);
  if(stored!==null&&(data?.version!==1||!data.records))throw Error();
  state=Lab.load(data);
}catch{state=Lab.load();canSave=false}
function storageLabel(){
  $('storageAlert').hidden=canSave;
  $('storageAlert').textContent=canSave?'':'Sauvegarde suspendue. Exporte le carnet depuis le menu ⋯.';
  $('saved').textContent=canSave?'Progression sur ce navigateur · XP du labo uniquement':'Sauvegarde suspendue. Exporte ton carnet avant de recharger.';
}
function save(){
  if(!canSave)return;
  try{
    if(localStorage.getItem(Lab.key)!==stored)throw Error();
    const raw=JSON.stringify(state);
    localStorage.setItem(Lab.key,raw);stored=raw;
  }catch{canSave=false;storageLabel()}
}
window.addEventListener('storage',e=>{if(e.key===Lab.key||e.key===null){canSave=false;storageLabel()}});
let m,r,t,step,answer,run,testIndex=0,keyboard=0,pos=0,until=0,feedback='',head=false;
const rec=item=>state.records[item.id];
const total=()=>missions.filter(item=>rec(item).earned).length;
const unlocked=()=>r.proof[0]?2:r.choice>=0?1:0;
const passed=()=>!step?r.choice>=0:!!run?.pass;
const draft=()=>step?r.draft[step-1]:m.start;
const params=(task,args)=>task.vars.map((v,i)=>v+' = '+args[i]).join('  ·  ');
function sides(){
  $('count').textContent=total()+' / '+missions.length+' missions';
  $('xp').textContent=total()*points+' XP';
  $('progress').replaceChildren();
  $('missions').replaceChildren();
  missions.forEach((item,i)=>{
    const complete=!!rec(item).earned;
    el('span',null,$('progress'),complete?'filled':'');
    const b=button($('missions'),null,'mission',i,complete?'completed':'');
    b.setAttribute('aria-current',String(m===item));
    el('span',complete?'✓':pad(i+1),b);
    const txt=el('b',item.name,b);
    el('small',complete?'Validée · '+points+' XP':item.skill,txt);
  });
}
function openMission(item,next){
  stopMic();
  m=item;state.current=m.id;r=rec(m);step=next??unlocked();
  t=step===2?m.solo:m.fix;
  answer=r.choice;
  run=step&&r.proof[step-1]===draft()?Lab.check(t,draft()):null;
  keyboard=0;testIndex=0;pos=draft().length;
  $('notes').value=r.note;
  $('title').textContent=m.name;
  $('english').textContent=m.en;
  $('meta').textContent='Étape '+(step+1)+' sur '+stages.length+' · '+stages[step];
  $('goal').textContent=step?t.goal:m.ask;
  $('args').textContent=!step?params(t,t.cases[m.sample]):step===2?'Nouveau cas · Sans indice':'';
  $('args').hidden=!$('args').textContent;
  $('fn').textContent=t.fn;$('vars').textContent=t.vars.join(', ');
  $('old').textContent=m.start;$('old').hidden=!!step;
  $('expr').value=draft();$('expr').hidden=!step;
  if(step){
    // First keystroke replaces the initial expression. Tapping the line positions the cursor.
    $('expr').setSelectionRange(step===1&&draft()===m.start?0:pos,pos);
    fitExpression();
  }
  if(step)renderKeyboard();
  update();storageLabel();
}
function fitExpression(){
  $('expr').style.width=(draft()?Math.max(5,Math.min(28,draft().length+1.5)):14)+'ch';
}
function renderKeyboard(){
  const keys=$('keypad');keys.replaceChildren();
  keys.classList.toggle('alpha',keyboard!==0);
  const list=keyboard===0?SpeechLab.quickKeys(t):keyboard===1?[...'qwertyuiopasdfghjklzxcvbnm','⇧','␣','123','{}']:keyboard===2?[...'QWERTYUIOPASDFGHJKLZXCVBNM','⇩','␣','123','{}']:[...'1234567890!?:()+-*/%<>=&|.','␣','abc','!==','==='];
  for(const k of list){
    const mode={'⇧':2,'⇩':1,'123':3,'abc':1,'{}':0}[k];
    const b=button(keys,k,mode==null?'insert':'kbd',mode??(k==='␣'?' ':k),t.vars.includes(k)?'variable':'');
    b.setAttribute('aria-label',k==='␣'?'Espace':k);
  }
  if(!keyboard){
    const back=button(keys,null,'del');
    el('i',null,back).innerHTML=icon('erase');
    back.setAttribute('aria-label','Retour arrière');
  }
  $('editing').hidden=!keyboard;
  $('kbdToggle').textContent=keyboard?'Clavier réduit':'Clavier complet';
}
function update(){
  sides();languageLabel();
  $('steps').replaceChildren();
  stages.forEach((title,i)=>{
    const done=i===0?r.choice>=0:!!r.proof[i-1];
    const b=button($('steps'),null,'step',i,done?'passed':'');
    b.disabled=i>unlocked();b.setAttribute('aria-current',step===i?'step':'false');
    el('span',done?'✓':i+1,b);b.append(title);
  });
  $('choices').replaceChildren();
  if(!step)m.options.forEach((v,i)=>{
    const b=button($('choices'),String(v),'choice',i);
    b.setAttribute('aria-pressed',String(answer===i));
    b.disabled=r.choice>=0;
    if(answer===i&&!passed())b.className='wrong';
  });
  const box=$('feedback');box.replaceChildren();box.className='';box.hidden=true;
  feedback='';
  const say=(title,detail,bad=false)=>{
    box.hidden=false;box.classList.toggle('warn',bad);
    el('b',title,box);if(detail)el('span',detail,box);
    feedback=title+(detail?' '+detail:'');
  };
  if(!step&&answer>=0){
    if(passed())say('Bonne prédiction.',m.why);
    else say('Essaie encore.','Suis la valeur de chaque variable dans la ligne 2.',true);
  }
  if(run){
    const score=run.rows.filter(a=>a.pass).length;
    if(run.error)say('Expression à vérifier',run.error,true);
    else if(!run.pass){
      const fail=run.rows.find(a=>!a.pass);
      say(score+' / '+run.rows.length+' tests réussis',params(t,fail.args)+' → reçu '+fail.got+', attendu '+fail.want+'.',true);
    }else if(step===1)say('Les '+score+' tests passent.','Ta correction fonctionne sur ces cas. Essaie une variante sans indice.');
    else {
      say('Mission validée · '+points+' XP labo',score+' tests réussis sur le nouveau cas. Ta fonction est disponible dans « Tester mon projet ».');
      el('b',m.reward[0]+' · '+m.reward[1],box,'reward');el('span',m.reward[2],box);
    }
  }
  const go=$('go');go.hidden=!step&&!passed();
  label(go,passed()?(step===0?'Passer à Agir':step===1?'Défi sans indice':total()===missions.length?'Voir mon bilan':'Mission suivante'):'Tester',passed()?'next':'play');
  $('talk').hidden=passed();
  $('voiceLabel').textContent=Recognition?(step?'Dicter le code':'Répondre à voix haute'):'Saisir une commande';
  $('showTests').hidden=!run?.rows.length;
  $('keys').hidden=!step||passed();
  $('editMenu').hidden=!step||passed();
  $('choices').hidden=!!step||passed();
  $('hintBtn').hidden=step!==1||passed()||r.attempts[0]===0;
  $('hint').hidden=$('hintBtn').hidden||!r.hint;$('hint').textContent=$('hint').hidden?'':m.hint;
  drawTest();if(head)drawVisor();
}
function choose(i){
  if(step||r.choice>=0||!Number.isInteger(i)||i<0||i>=m.options.length)return;
  answer=i;
  if(m.options[i]===Lab.predict(m)){r.choice=i;save()}
  update();
}
function edit(act,value){
  if(!step)return;
  const input=$('expr'),s=input.value;
  let a=input.selectionStart??pos,b=input.selectionEnd??a,v='';
  if(act==='left'||act==='right'){
    pos=act==='left'?Math.max(0,a-1):Math.min(s.length,b+1);
    input.setSelectionRange(pos,pos);
    if(!head)input.focus({preventScroll:true});
    if(head)drawVisor();
    return;
  }
  if(act==='insert'||act==='replace')v=String(value);
  if(act==='clear'||act==='reset'||act==='replace'){
    a=0;b=s.length;if(act==='reset'&&step===1)v=m.start;
  }
  if(act==='del'&&a===b)a=Math.max(0,a-1);
  const next=s.slice(0,a)+v+s.slice(b);
  if(next.length>120)return toast('Limite de 120 caractères.');
  input.value=next;
  pos=a+v.length;
  input.setSelectionRange(pos,pos);
  if(!head)input.focus({preventScroll:true});
  onInput();
}
function onInput(){
  if(!step)return;
  pos=$('expr').selectionStart;r.draft[step-1]=$('expr').value;
  run=null;fitExpression();save();update();
}
$('expr').addEventListener('input',onInput);
$('expr').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go()}});
$('notes').addEventListener('input',()=>{r.note=$('notes').value;save()});
function go(){
  if(!passed()){
    if(!step)return toast('Choisis une réponse.');
    run=Lab.report(m,r,step,draft());testIndex=Math.max(0,run.rows.findIndex(a=>!a.pass));
    save();update();
    if(!head)$('go').scrollIntoView({block:'nearest'});
    return;
  }
  if(step<2)openMission(m,step+1);
  else{
    if(total()===missions.length){
      if(head)exitVisor();
      return book();
    }
    const k=missions.indexOf(m);
    openMission([...missions.slice(k+1),...missions.slice(0,k+1)].find(v=>!rec(v).earned));
  }
  save();if(!head)window.scrollTo(0,0);
}

// A small preview driven by test outputs and by the learner's saved functions.
let serial=0;
function universe(container,views=1,x=4,y=4,on=true){
  const id='map'+(++serial),cx=70+Math.max(0,Math.min(8,x))*21,cy=53+Math.max(0,Math.min(8,y))*11;
  const stars=Array.from({length:78},(_,i)=>'<circle cx="'+(i*37.63%310)+'" cy="'+(i*i*1.37%185)+'" r="'+(.35+i%4*.18)+'" fill="#d6eaff" opacity="'+(.14+(i%6)*.09)+'"/>').join('');
  const motif='<ellipse cx="154" cy="98" rx="130" ry="46" transform="rotate(-18 154 98)" stroke="#809cf6" stroke-opacity=".41" fill="none"/>'+
    '<ellipse cx="154" cy="98" rx="110" ry="67" transform="rotate(20 154 98)" stroke="#76cdda" stroke-dasharray="2 6" stroke-opacity=".5" fill="none"/>'+
    [[50,63,13],[76,154,9],[221,58,10],[262,108,15],[148,28,6],[208,166,7]].map(([a,b,z],i)=>
      '<path d="M'+a+' '+b+'L'+cx+' '+cy+'" stroke="#89baf8" stroke-opacity=".48"/><circle cx="'+a+'" cy="'+b+'" r="'+z+'" fill="url(#'+id+'planet)" stroke="'+(i%2?'#98e6f5':'#c4acff')+'" stroke-opacity=".7"/>').join('')+
    '<g transform="translate('+cx+' '+cy+')"><circle r="55" fill="url(#'+id+'halo)"/><circle r="35" fill="none" stroke="#73fde7" stroke-opacity=".45"/><circle r="28" fill="url(#'+id+'me)" stroke="#c5fff5"/><text y="5" text-anchor="middle" font-size="15" font-weight="700" fill="#e4fffb">Moi</text></g>';
  const width=308/views,scale=views===1?1:1/views;
  container.innerHTML='<svg role="img" aria-label="Carte de démonstration, '+views+' vue(s)" viewBox="0 0 308 194"><defs>'+
    '<radialGradient id="'+id+'sky" cx="40%" cy="90%" r="100%"><stop stop-color="#334675"/><stop offset=".52" stop-color="#1a2552"/><stop offset="1" stop-color="#0a1028"/></radialGradient>'+
    '<radialGradient id="'+id+'halo"><stop stop-color="#3bffdb" stop-opacity=".9"/><stop offset="1" stop-color="#3bffdb" stop-opacity="0"/></radialGradient>'+
    '<radialGradient id="'+id+'me" cx="35%" cy="17%" r="87%"><stop stop-color="#9bffec"/><stop offset=".48" stop-color="#1f998c"/><stop offset=".9" stop-color="#0e545f"/><stop offset="1" stop-color="#22baa8"/></radialGradient>'+
    '<radialGradient id="'+id+'planet" cx="33%" cy="22%" r="78%"><stop stop-color="#c5daff"/><stop offset=".4" stop-color="#707cde"/><stop offset=".86" stop-color="#253d78"/><stop offset="1" stop-color="#6964c6"/></radialGradient>'+
    '</defs><rect width="308" height="194" fill="url(#'+id+'sky)"/>'+stars+
    Array.from({length:views},(_,i)=>(i?'<path stroke="#6079a6" d="M'+i*width+' 10v174"/>':'')+'<g opacity="'+(on?1:.48)+'" transform="translate('+i*width+' '+(97*(1-scale))+') scale('+scale+')">'+motif+'</g>').join('')+'</svg>';
}
function drawTest(){
  const box=$('results');box.replaceChildren();
  const row=run?.rows[testIndex];
  let views=1,x=4,y=4,on=true;
  $('previewTitle').textContent=row?'Sortie de ton code':'Aperçu du projet';
  if(row){
    if(m.id==='switch'&&step===1)views=row.got?2:1;
    else if(m.id==='views'&&[1,2,3].includes(row.got))views=row.got;
    else if(m.id==='motion'&&Number.isFinite(row.got)){if(step===1)x=row.got;else y=row.got}
    else on=!!row.got;
    el('b',t.fn+'('+row.args.join(', ')+') → '+row.got,box);
    run.rows.forEach((test,i)=>{
      const b=button(box,(test.pass?'✓ ':'× ')+test.args.join(', ')+' → '+test.got+(test.pass?'':' · attendu '+test.want),'case',i,test.pass?'good':'bad');
      b.setAttribute('aria-pressed',String(i===testIndex));
    });
  }else{
    el('b',step?'Tests à exécuter · '+t.cases.length:'Carte de démonstration',box);
    box.append(step?'Teste ta fonction, puis touche un résultat pour l’observer.':'Lis le code avant de choisir. Tu pourras ensuite le modifier.');
  }
  universe($('scene'),views,x,y,on);
}
function openMenu(section){
  if(!$('options').open)$('options').showModal();
  if(section){
    $(section).open=true;
    $(section).scrollIntoView({block:'center'});
  }else $('options').scrollTop=0;
}
function closeMenu(){
  if($('options').open)$('options').close();
}
function modal(title){
  closeMenu();
  stopMic();
  $('modalHead').textContent=title;
  const body=$('body');body.replaceChildren();
  if(!$('modal').open)$('modal').showModal();
  $('modal').scrollTop=0;
  return body;
}
function download(name,src,type){
  const url=URL.createObjectURL(new Blob([src],{type:type+';charset=utf-8'}));
  const a=el('a',null,document.body);a.href=url;a.download=name;a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
}
function book(){
  const body=modal('Mon carnet de stage');
  el('p',total()+' / '+missions.length+' missions validées · '+total()*points+' XP labo. Ces résultats concernent les exercices du simulateur.',body);
  for(const item of missions){
    const entry=rec(item),card=el('article',null,body);
    el('b',item.name+' · '+(entry.earned?'Validée':entry.proof[0]?'Correction réussie':entry.choice>=0?'Prédiction réussie':'À explorer'),card);
    if(entry.earned){
      el('span',item.reward[0]+' · '+item.reward[1],card);
      el('p',new Date(entry.earned).toLocaleDateString('fr-CA')+' · '+entry.attempts.join(' + ')+' essais · '+(entry.hint?'Indice consulté':'Sans indice du labo'),card);
      el('code',item.fix.fn+'('+item.fix.vars.join(', ')+') → '+entry.proof[0],card);
    }
    if(entry.note)el('p',entry.note,card);
  }
  el('p','Le bilan inclut tes notes. Le fichier JavaScript inclut uniquement les fonctions validées et leurs tests.',body,'muted');
  const row=el('div',null,body,'row');
  button(row,'Exporter le bilan','export');
  button(row,'Exporter le code JS','code').disabled=!total();
}
function exportReport(){
  let text='SYNAPSE VR • CARNET DE STAGE SIMULÉ\n'+total()+' / '+missions.length+' missions validées · '+points*total()+' XP labo\n';
  missions.forEach(item=>{
    const entry=rec(item);
    text+='\n'+item.name+' — '+item.skill+'\n'+item.fix.goal+'\n';
    text+='Prédiction correcte : '+(entry.choice>=0?'oui':'en attente')+'\n';
    for(const [i,task] of [item.fix,item.solo].entries()){
      const accepted=entry.proof[i];
      text+=stages[i+1]+' · '+entry.attempts[i]+' essais · '+(accepted?task.fn+'('+task.vars.join(', ')+') → '+accepted+' · '+task.cases.length+' tests réussis':'en cours')+'\n';
    }
    if(entry.earned)text+=entry.earned+' · '+item.reward.slice(0,2).join(' · ')+'\n';
    if(entry.hint)text+='Indice consulté pendant la correction.\n';
    if(entry.note)text+='Note personnelle : '+entry.note+'\n';
  });
  download('synapse-vr-bilan.txt',text,'text/plain');
}
function project(){
  const body=modal('Mon projet Synapse VR');
  el('p','Les boutons utilisent tes fonctions validées. Chaque mission terminée active une commande dans cette carte de démonstration.',body);
  const scene=el('div',null,body);scene.id='projectScene';
  const info=el('p',null,body),list=el('div',null,body,'row');
  let vr=false,x=4,active=false,muted=true,notice='',audio=null;
  const fns=missions.map(item=>rec(item).earned?Lab.compile(rec(item).proof[0],item.fix.vars).run:null);
  function paint(){
    const n=fns[1]?fns[1]([vr]):1;
    universe(scene,n,x,4,!fns[3]||active);
    info.textContent=(vr?'VR':'2D')+' · '+n+(n===1?' vue':' vues')+' · x = '+x+(notice?' · '+notice:'');
  }
  function control(index,title,fn){
    const b=button(list,title,'demo');
    b.disabled=!fns[index];
    b.onclick=()=>{notice='';fn(b);paint()};
  }
  control(0,'Basculer en VR',b=>{vr=fns[0]([vr]);b.textContent=vr?'Revenir en 2D':'Basculer en VR';
    if(!fns[1])notice='La mission 02 active la double vue.'});
  control(1,'Nombre de vues',()=>{notice='viewCount('+vr+') = '+fns[1]([vr])});
  for(const dx of [-1,1])control(2,dx<0?'← Gauche':'Droite →',()=>{x=Math.max(0,Math.min(8,fns[2]([x,dx])))});
  control(3,'Sélectionner « Moi »',()=>{active=fns[3]([Math.abs(x-4),2]);notice=active?'Bulle active':'Approche-toi du centre.'});
  control(4,'Réactiver le son',b=>{
    muted=!muted;b.textContent=muted?'Réactiver le son':'Couper le son';
    if(!fns[4]([active,muted])){notice=muted?'Son coupé':'Active la bulle et réessaie.';return}
    try{
      audio??=new AudioContext();const gain=audio.createGain();gain.connect(audio.destination);gain.gain.value=.06;
      [392,494,587].forEach((v,i)=>{const note=audio.createOscillator();note.frequency.value=v;note.connect(gain);
        note.start(audio.currentTime+i*.15);note.stop(audio.currentTime+i*.15+.14)});
    }catch{notice='Audio indisponible.'}
  });
  control(5,'Simuler la publication',()=>{notice=fns[5]([total()===missions.length,true])?'Simulation réussie':'Termine les missions restantes.'});
  $('modal').addEventListener('close',()=>audio?.close(),{once:true});
  el('p','La simulation ne modifie ni ta vraie carte ni ton site.',body,'muted');paint();
}

const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
let mic=null,consent=false,voiceNotice='';
function toast(msg,delay=4000){
  clearTimeout(until);voiceNotice=msg;
  $('status').hidden=head;$('status').textContent=msg;
  if(head)drawVisor();
  until=setTimeout(()=>{voiceNotice='';$('status').hidden=true;if(head)drawVisor()},delay);
}
function languageLabel(){
  $('locale').textContent=state.language==='fr-CA'?'Micro · Français':'Micro · English';
  $('locale').title='Changer la langue du micro';
}
function language(){
  stopMic();state.language=state.language==='fr-CA'?'en-CA':'fr-CA';
  save();languageLabel();
}
function stopMic(){
  if(!mic)return;
  const old=mic;mic=null;
  $('voiceLabel').textContent=step?'Dicter le code':'Répondre à voix haute';
  try{old.abort()}catch{}
  $('talk').classList.remove('active');$('dictate').classList.remove('active');
  $('status').hidden=true;voiceNotice='';clearTimeout(until);
  if(head)drawVisor();
}
function read(){
  if(!window.speechSynthesis)return toast('Lecture audio indisponible sur ce navigateur.');
  stopMic();speechSynthesis.cancel();
  const say=(s,lang)=>{const u=new SpeechSynthesisUtterance(s);u.lang=lang;u.rate=.91;speechSynthesis.speak(u)};
  say(m.en,'en-CA');
  say($('goal').textContent+' '+$('args').textContent+' '+(feedback||''),'fr-CA');
}
function command(text){
  const hit=SpeechLab.parse(text,t,step?[]:m.options);
  if(!hit)return false;
  if(!step&&['insert','replace','del','clear','reset','left','right'].includes(hit.act))return false;
  action(hit.act,hit.arg);return true;
}
function commands(mode='voice'){
  if(head)exitVisor();
  const body=modal(mode==='dictate'?'Dicter mon raisonnement':'Commandes vocales');
  el('p',Recognition?'Le micro écoute une phrase à la fois. Le navigateur peut transmettre le son à son service de reconnaissance. Le labo ne conserve aucun enregistrement audio.':'La reconnaissance vocale est indisponible ici. Utilise le clavier virtuel, la commande écrite ou la dictée de ton téléphone.',body);
  if(mode==='dictate')el('p','La dictée ajoute tes paroles à ta note personnelle sur ce navigateur. Elle ne modifie pas le code.',body);
  if(Recognition)button(body,mode==='dictate'?'Démarrer la dictée':'Activer le micro','allow',mode,'primary');
  const locale=button(body,$('locale').textContent,'language',null,'link');
  locale.onclick=()=>setTimeout(()=>{locale.textContent=$('locale').textContent},0);
  if(mode==='dictate')return;
  const ul=el('ul',null,body);
  for(const line of [
    '« Choix un » ou « option two » pour répondre.',
    '« Touche trois » insère la 3ᵉ touche du clavier de symboles. « Effacer » vide la ligne.',
    '« Écris variable » remplace la ligne. « Ajoute plus deux » ajoute des symboles. « Variable deux » désigne le 2ᵉ paramètre.',
    'Pour la logique, dis « non », « et », « ou », « vrai » ou « faux ». En anglais, essaie « write », « not », « and » ou « true ».',
    '« Tester », « indice », « continuer », « lire » ou « dicter ». En anglais, « test », « hint », « next », « read » ou « dictate ».'
  ])el('li',line,ul);
  const line=el('div',null,body,'row');
  const input=el('input',null,line);input.id='command';input.placeholder='Essayer une commande';input.maxLength=140;input.setAttribute('aria-label','Commande écrite');
  button(line,'Appliquer','typed');
  input.onkeydown=e=>{if(e.key==='Enter')action('typed')};
  el('p','',body,'muted').id='cmdError';
}
function startVoice(mode){
  if(mic){stopMic();return}
  if(!Recognition||!consent)return commands(mode);
  window.speechSynthesis?.cancel();
  const dictating=mode==='dictate';
  try{
    const engine=new Recognition();mic=engine;engine.lang=state.language;engine.continuous=false;
    engine.interimResults=false;engine.maxAlternatives=1;
    const fail=msg=>{if(mic===engine){stopMic();toast(msg)}};
    engine.onresult=e=>{
      if(mic!==engine)return;
      const phrase=e.results?.[0]?.[0]?.transcript?.trim()||'';
      stopMic();
      if(!phrase)return toast('Aucune parole reconnue.');
      if(dictating){
        r.note=[r.note,phrase].filter(Boolean).join(' ').slice(0,1500);
        $('notes').value=r.note;save();toast('Dictée ajoutée au carnet.');
      }else if(!command(phrase))toast('Commande inconnue. Essaie « lire » ou « tester ».');
      else if(!mic&&!voiceNotice)toast('Commande · '+phrase,1700);
    };
    engine.onerror=e=>fail(({'not-allowed':'Accès au micro refusé.',network:'Reconnaissance vocale hors ligne.','no-speech':'Aucune parole détectée.','audio-capture':'Micro indisponible.'}[e.error]||'Reconnaissance indisponible.')+' Le clavier reste actif.');
    engine.onend=()=>fail('Écoute terminée.');
    engine.start();$(dictating?'dictate':'talk').classList.add('active');
    if(!dictating)$('voiceLabel').textContent='Arrêter le micro';
    toast((dictating?'Dictée':'Commande')+' · '+state.language+' · Je t’écoute…',15000);
    setTimeout(()=>fail('Écoute terminée.'),15000);
  }catch{stopMic();toast('Micro indisponible. Essaie le clavier virtuel.')}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMic();window.speechSynthesis?.cancel()}});
window.addEventListener('pagehide',()=>{stopMic();window.speechSynthesis?.cancel()});

// Twin flat views for passive phone headsets. Both eyes dispatch the same actions.
let focusIndex=0,frame=0,previous=[];
function headset(){
  const body=modal('Mode casque · double vue');
  el('p','Tourne ton téléphone à l’horizontale. Le labo affiche deux vues 2D identiques. Tu peux toucher les commandes de chaque côté.',body);
  el('p','Avec une télécommande, utilise les flèches et Entrée. Avec une manette standard, utilise la croix directionnelle, A pour valider et B pour sortir.',body);
  el('p','Si tu veux parler dans le casque, essaie le micro avant de mettre ton téléphone en place. Chaque écoute démarre avec le bouton Voix.',body);
  if(Recognition&&!consent)button(body,'Essayer le micro','voice',null,'link');
  button(body,'Ouvrir la double vue','enter',null,'primary');
}
function enterVisor(){
  $('modal').close();stopMic();head=true;focusIndex=0;
  document.body.classList.add('inVR');$('visor').hidden=false;
  $('status').hidden=true;voiceNotice='';
  drawVisor();
  try{$('visor').requestFullscreen?.().then(()=>{if(head)screen.orientation?.lock?.('landscape')?.catch(()=>{})}).catch(()=>{})}catch{}
  previous=[];frame=requestAnimationFrame(pollPad);
}
function exitVisor(){
  if(!head)return;
  head=false;cancelAnimationFrame(frame);stopMic();$('visor').hidden=true;$('visor').replaceChildren();
  document.body.classList.remove('inVR');
  if(document.fullscreenElement===$('visor'))document.exitFullscreen?.().catch(()=>{});
  try{screen.orientation?.unlock?.()}catch{}
  update();
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&head)exitVisor()});
function drawVisor(){
  const visor=$('visor');
  const sy=visor.firstChild?.scrollTop||0;visor.replaceChildren();
  for(let i=0;i<2;i++){
    const eye=el('div',null,visor,'eye');
    if(i)eye.setAttribute('aria-hidden','true');
    const bar=el('div',null,eye,'vbar');
    el('b',pad(missions.indexOf(m)+1)+' · '+stages[step],bar);
    if(Recognition)button(bar,mic?'Stop':'Voix','voice');
    button(bar,'Lire','read');button(bar,'Quitter','exit');
    el('p',step?t.goal:m.ask+' '+params(t,t.cases[m.sample]),eye);
    const code=el('code',null,eye);
    code.textContent=t.fn+'('+t.vars.join(', ')+') → '+(step?draft().slice(0,pos)+'│'+draft().slice(pos):draft());
    const keys=el('div',null,eye,'vrkeys');
    if(!step&&!passed())m.options.forEach((op,j)=>button(keys,String(op),'choice',j));
    if(step&&!passed()){
      SpeechLab.quickKeys(t).forEach(k=>button(keys,k,'insert',k));
      button(keys,'⌫','del');button(keys,'Effacer','clear');
    }
    if(voiceNotice||feedback)el('div',voiceNotice||feedback,eye,'vmessage');
    const row=el('div',null,eye,'vactions');
    if(step||passed())button(row,passed()?'Continuer':'Tester','go',null,'primary');
    if(Recognition)button(row,'Dicter','dictate');
    if(!$('hintBtn').hidden)button(row,'Indice','hint');
    if(!$('hint').hidden)el('p',m.hint,eye);
    for(const b of eye.querySelectorAll('button'))b.tabIndex=-1;
    eye.scrollTop=sy;
  }
  const [left,right]=visor.children;
  for(const [a,b] of [[left,right],[right,left]])a.onscroll=()=>{if(b.scrollTop!==a.scrollTop)b.scrollTop=a.scrollTop};
  highlight(false);
}
function highlight(reveal){
  for(const eye of $('visor').children){
    const all=eye.querySelectorAll('button');
    focusIndex=(focusIndex+all.length)%all.length;
    all.forEach((b,i)=>b.classList.toggle('pointed',i===focusIndex));
    if(reveal)all[focusIndex].scrollIntoView({block:'nearest',inline:'nearest'});
  }
}
function move(key){
  if(key==='Escape')return exitVisor();
  const all=Array.from($('visor').firstChild.querySelectorAll('button'));
  if(key==='Enter'||key===' ')return all[focusIndex]?.click();
  if(key==='ArrowUp'||key==='ArrowDown'){
    const dir=key==='ArrowUp'?-1:1;
    const here=all[focusIndex].getBoundingClientRect();
    let best=Infinity,target=-1;
    all.forEach((b,i)=>{
      const r=b.getBoundingClientRect(),dy=dir*(r.y-here.y);
      const score=dy*20+Math.abs((r.x+r.width/2)-(here.x+here.width/2));
      if(dy>8&&score<best){best=score;target=i}
    });
    focusIndex=target===-1?focusIndex+dir:target;
  }else focusIndex+=key==='ArrowLeft'?-1:1;
  highlight(true);
}
document.addEventListener('keydown',e=>{
  if(head&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape','Enter',' ','Tab'].includes(e.key)){
    e.preventDefault();if(!e.repeat)move(e.key);
  }
});
function pollPad(){
  if(!head)return;
  try{
    const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected);
    if(pad){
      for(const [i,key] of [[0,'Enter'],[1,'Escape'],[12,'ArrowUp'],[13,'ArrowDown'],[14,'ArrowLeft'],[15,'ArrowRight']]){
        const pressed=!!pad.buttons[i]?.pressed;
        if(pressed&&!previous[i]&&head)move(key);
        previous[i]=pressed;
      }
    }
  }catch{}
  if(head)frame=requestAnimationFrame(pollPad);
}
function action(act,arg){
  if(mic&&act!=='voice'&&act!=='dictate')stopMic();
  if(!['menu','case','language'].includes(act))closeMenu();
  switch(act){
    case 'menu':openMenu();break;
    case 'dismiss':break;
    case 'results':openMenu('monitor');break;
    case 'mission':openMission(missions[+arg]);save();window.scrollTo(0,0);break;
    case 'step':if(+arg<=unlocked())openMission(m,+arg);break;
    case 'choice':choose(+arg);break;
    case 'case':testIndex=+arg;drawTest();break;
    case 'alphabet':keyboard=keyboard?0:1;renderKeyboard();break;
    case 'kbd':keyboard=+arg;renderKeyboard();break;
    case 'insert':case 'clear':case 'replace':case 'del':case 'left':case 'right':case 'reset':edit(act,arg);break;
    case 'go':go();break;
    case 'hint':
      if($('hintBtn').hidden)return toast(step===1?'Fais d’abord un essai.':'Pas d’indice à cette étape.');
      r.hint=true;save();update();break;
    case 'voice':case 'dictate':startVoice(act);break;
    case 'language':language();break;
    case 'commands':commands();break;
    case 'allow':consent=true;$('modal').close();startVoice(arg);break;
    case 'typed':{
      const text=$('command').value;
      if(!SpeechLab.parse(text,t,step?[]:m.options)){
        $('cmdError').textContent='Commande non reconnue. Essaie un exemple ci-dessus.';break;
      }
      $('modal').close();if(!command(text))toast('Commande indisponible à cette étape.');break;
    }
    case 'read':read();break;
    case 'project':project();break;
    case 'book':book();break;
    case 'export':exportReport();break;
    case 'code':if(total())download('synapse-vr.js',Lab.sourceCode(state),'text/javascript');break;
    case 'headset':headset();break;
    case 'enter':enterVisor();break;
    case 'exit':exitVisor();break;
    case 'close':$('modal').close();break;
  }
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-act]');
  if(btn&&!btn.disabled)action(btn.dataset.act,btn.dataset.arg);
});
if(!window.speechSynthesis)$('listen').hidden=true;
if(!Recognition){$('voiceIcon').innerHTML=icon('keys');$('dictate').hidden=true}
openMission(missions.find(item=>item.id===state.current));
})();
