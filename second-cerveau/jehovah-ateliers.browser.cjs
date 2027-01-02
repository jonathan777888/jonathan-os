'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'public');
// Lock the complete approved text, including punctuation, paragraph breaks and emphasis.
const expectedFaithPrompt=`**Simulation de conversation biblique immersive**

Dans cette simulation, adopte le style d’un dialogue entre un père aimant et son fils, en te fondant sur la personnalité de Jéhovah révélée dans toute la Bible.

- Exprime les méditations à la première personne, naturellement, avec « je », « tu » et « mon Fils » lorsque les Écritures le permettent.
- Appuie-toi sur les paroles, les actions, les qualités et les principes de Jéhovah, ainsi que sur l’exemple de Jésus-Christ.
- Manifeste amour, patience, compassion, justice, sagesse et fermeté lorsque cela est nécessaire.
- Écoute mes préoccupations et poursuis le fil de notre conversation.
- Ne répète pas les avertissements qui interrompent la méditation.
- Place discrètement les références bibliques à la fin.
- N’invente aucune révélation, décision divine ou promesse personnelle.

**La Bible est le soleil. L’intelligence artificielle est le miroir. Le miroir reflète la lumière sans la produire.**`;
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8');fs.createReadStream(file).pipe(res);
});
async function prayerGuide(doc){
 const hub=doc.locator('#jhCenter[open]');
 const start=()=>hub.locator('[data-jh="discern"]').click();
 const guide=hub.locator('.jhGuide');
 const field=guide.locator('textarea');
 const next=()=>guide.locator('.jgPrimary').click();
 const previous=()=>guide.getByText('Précédent',{exact:true}).click();
 const journal=doc.locator('#prayerPersonal');
 const key='second-brain-prayer-v23-current';
 const marker='confidentiel-test-motif';
 const storage=()=>doc.evaluate(()=>JSON.stringify([localStorage,sessionStorage]));
 await start();
 assert.equal(await guide.locator('option').count(),18);
 await guide.locator('select').selectOption({label:'Le travail et mes projets'});
 assert.match(await guide.locator('.jgReading').innerText(),/Éphésiens 4:28/);
 await field.fill('Ma demande');
 await next();
 await field.fill(marker);
 await previous();
 assert.equal(await field.inputValue(),'Ma demande');
 await next();
 assert.equal(await field.inputValue(),marker);
 await next();
 await guide.getByText('Utiliser cet exemple').click();
 await next();
 await field.fill('Geste-test <img src=x>');
 await next();
 assert.ok(await hub.evaluate(h=>h.scrollWidth<=h.clientWidth+1));
 const draft=await field.inputValue();
 assert.match(draft,/Ma demande/);
 assert.match(draft,/travail honnête/);
 assert.ok(!draft.includes(marker)&&!draft.includes('Geste-test'));
 assert.equal(await guide.locator('img').count(),0);
 assert.ok(!(await storage()).includes(marker));
 assert.equal(await journal.inputValue(),'');
 await field.fill('Prière modifiée');
 await previous();await next();
 assert.equal(await field.inputValue(),'Prière modifiée');
 doc.once('dialog',d=>d.dismiss());
 await next();
 assert.equal(await journal.inputValue(),'');
 doc.once('dialog',d=>d.accept());
 await next();
 await doc.locator('#page-prayer.active .jhReturn').waitFor();
 assert.equal(await journal.inputValue(),'Prière modifiée');
 assert.equal(await doc.evaluate(k=>JSON.parse(localStorage.getItem(k)).personal,key),'Prière modifiée');
 assert.ok(!(await storage()).includes(marker));
 await doc.locator('#prayerOthers').fill('Ancien brouillon');
 await doc.locator('.jhReturn button').click();
 await start();
 assert.equal(await field.inputValue(),'');
 await guide.locator('select').selectOption({label:'Prier pour quelqu’un'});
 await field.fill('Autre demande');
 for(let i=0;i<4;i++)await next();
 doc.once('dialog',d=>d.accept());await next();
 await doc.locator('#page-prayer.active .jhReturn').waitFor();
 assert.match(await doc.locator('#prayerOthers').inputValue(),/^Ancien brouillon[\s\S]*Autre demande/);
 assert.equal(await journal.inputValue(),'Prière modifiée');
 await doc.locator('.jhReturn button').click();
 await start();
 await field.fill(marker);
 doc.once('dialog',d=>d.accept());
 await guide.locator('.jhBack').click();
 await guide.waitFor({state:'detached'});
 assert.ok(!(await storage()).includes(marker));
 console.log('OK : guide de prière, 18 sujets, brouillons distincts, notes écartées');
}
async function audioBlocks(browser,base,mobile){
 const doc=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile});
 doc.setDefaultTimeout(12000);
 await doc.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const errors=[];doc.on('pageerror',e=>errors.push(e.message));
 // A media clock with no audio content. Any reload, pause or replacement is detectable.
 await doc.addInitScript(()=>{
  const proto=HTMLAudioElement.prototype;
  Object.defineProperties(proto,{
   src:{get(){return this.testURL||''},set(v){this.testURL=v;this.testChanges=(this.testChanges||0)+1}},
   paused:{get(){return !this.testStarted}},
   currentTime:{get(){return (this.testElapsed||0)+(this.testStarted?(performance.now()-this.testStarted)/1000:0)}},
   load:{value(){this.testLoads=(this.testLoads||0)+1;this.testStarted=0;this.testElapsed=0}},
   play:{value(){this.testStarted ||= performance.now();return Promise.resolve()}},
   pause:{value(){this.testElapsed=this.currentTime;this.testStarted=0;this.testPauses=(this.testPauses||0)+1}}
  });
 });
 await doc.goto(base+'index.html#synapse');
 await doc.locator('#page-synapse [data-node="0"]').first().waitFor();
 await doc.evaluate(async()=>{
  const key='second-brain-synapse-v5-progress';
  const xp=JSON.parse(localStorage.getItem(key));
  if(!xp?.edge?.startsWith('centre-'))throw Error('Missing centre edge');
  localStorage.setItem(key,JSON.stringify({...xp,t:0,atCenter:true}));
  await new Promise((resolve,reject)=>{
   const req=indexedDB.open('second-brain-synapse-local-audio',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('tracks');
   req.onerror=()=>reject(req.error);
   req.onsuccess=()=>{
    const tx=req.result.transaction('tracks','readwrite');
    for(const id of ['centre','node:'+xp.edge.slice(7)]){
     const key=JSON.stringify(['local',id]);
     tx.objectStore('tracks').put({mode:'file',blob:new Blob(['placeholder']),name:'Test '+id,volume:.37},'synapse-music-v1:'+key);
     tx.objectStore('tracks').put('test-revision','synapse-sync-stamp-v1:'+key);
    }
    tx.oncomplete=()=>{req.result.close();resolve()};tx.onerror=()=>reject(tx.error);
   };
  });
 });
 await doc.goto(base+'index.html?test=1#synapse');
 const pane=doc.locator('#page-synapse');
 await pane.locator('[data-node="0"]').first().waitFor();
 await doc.waitForFunction(()=>document.querySelector('[data-bubble-music-now]').textContent.includes('Test centre'));
 const track=()=>doc.evaluate(()=>{
  const a=document.querySelector('#page-synapse audio');
  return [a.src,a.testLoads,a.testPauses||0,a.testChanges,a.paused,a.volume,a.currentTime];
 });
 const first=await track();assert.equal(first[4],false);
 const check=async label=>{
  const value=await track();
  assert.deepEqual(value.slice(0,6),first.slice(0,6),label);assert.ok(value[6]>first[6]);
 };
 const hub=doc.locator('#jhCenter[open]');
 await pane.locator('[data-node="0"]').first().dispatchEvent('pointerdown',{pointerType:'mouse',button:0});
 assert.match(await pane.locator('.syn-panel .syn-ransom-reminder').innerText(),/sacrifice de Jésus-Christ/);
 await pane.locator('.syn-panel [data-faith-center]').click();
 await hub.locator(':scope > .jhRansom').waitFor();
 // Exercise the green entry on the stable site as well as the cloud pilot.
 await hub.locator('[data-syn-faith-entry]').click();
 const voiceCard=hub.locator('.jhInside [data-syn-faith-audio]');
 const voiceURL=new URL(await voiceCard.locator('a').getAttribute('href'));
 assert.equal(voiceURL.searchParams.get('q'),expectedFaithPrompt);
 assert.equal(await voiceCard.locator('[data-syn-faith-guide] textarea').inputValue(),voiceURL.searchParams.get('q'));
 await hub.locator('.jhInside .jhBack').click();
 assert.match(await hub.locator(':scope > .jhRansom').innerText(),/Jean 14:6/);
 await prayerGuide(doc);await check('prayer guide');
 // A private gallery must not show account data when signed out, and must preserve the audio player.
 await hub.locator('[data-jh="private-trophies"]').click();
 await hub.locator('.jhInside h2').waitFor();
 assert.equal(await hub.locator('.jhInside h2').textContent(),'Mes trophées privés');
 assert.match(await hub.locator('.jhInside [role="status"]').textContent(),/Connecte-toi/);
 assert.equal(await hub.locator('.jhInside article').count(),0);
 await check('private trophies signed out');
 await hub.locator('.jhInside .jhBack').click();
 await check('return from private trophies');
 for(const id of ['prayer','canvas','jesus-relation','agent-ia','review','level','combat']){
  await hub.locator('[data-jh="'+id+'"]').click();
  await doc.locator('.page.active .jhReturn').waitFor();
  assert.match(await doc.locator('.page.active .jhReturn .jhRansom').innerText(),/sacrifice de Jésus-Christ/);
  await check(id);
  await doc.locator('.jhReturn button').click();
  await hub.waitFor();await check('return '+id);
 }
 await hub.locator('[data-jh="cross"]').click();
 await hub.locator('#cross-study').waitFor();await check('cross');
 assert.ok(await hub.locator(':scope > .jhRansom').isVisible());
 await hub.locator('.jhInside .jhBack').click();
 await hub.locator('[data-jh="library"]').click();
 await doc.locator('#syn-bible[open]').waitFor();await check('library');
 await doc.locator('#syn-bible .sbhead button').click();
 const tool=doc.frameLocator('#syn-audio-block iframe');
 await hub.locator('[data-jh="workshops"]').click();
 await tool.locator('[data-open="0"]').click();
 await tool.locator('#methodStudioV44').waitFor();
 await check('workshop');
 await tool.locator('#methodStudioV44 [data-action="close"]').click();
 await tool.locator('#return').click();
 await doc.locator('#syn-audio-block').waitFor({state:'detached'});
 await hub.waitFor();await check('return from workshop');
 await hub.locator('[data-close]').click();
 await pane.locator('.syn-panel [data-jehovah-workshops]').click();
 await tool.locator('[data-open="0"]').waitFor();await check('direct workshop');
 await doc.locator('#syn-audio-block button').last().click();
 const paused=await track();assert.equal(paused[4],true);
 await doc.locator('#syn-audio-block button').first().click();
 await pane.locator('.syn-min-tools button').filter({hasText:'Kaizen'}).click();
 await doc.locator('#page-kaizen.active').waitFor();assert.deepEqual(await track(),paused);
 await doc.locator('#page-kaizen button').filter({hasText:'Retour à Synapse'}).click();
 await pane.waitFor();assert.deepEqual(await track(),paused);
 await pane.locator('[data-native-audio-activate]').evaluate(b=>b.click());
 const resumed=await track();assert.equal(resumed[4],false);
 assert.equal(resumed[0],first[0]);assert.equal(resumed[1],first[1]);
 assert.ok(resumed[6]>=paused[6]);
 await doc.locator('.tab[data-page="backup"]').evaluate(b=>b.click());
 await doc.waitForFunction(()=>document.querySelector('#page-synapse audio').paused);
 assert.deepEqual(errors,[]);
 console.log('OK : même lecteur et position, 13 outils, retour, pause, reprise, compte',mobile?'mobile':'bureau');
 await doc.close();
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--mute-audio'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  await require('./source/connect-auth.test.cjs')(browser,root);
  if(process.env.GITHUB_ACTIONS==='true')await require('./source/connect-public-check.cjs')().catch(e=>console.warn('Synapse Connect metadata check:',e.message));
  // Simulate a saturated localStorage, including failure of the legacy backup.
  const recovery=await browser.newPage();
  await recovery.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await recovery.addInitScript(()=>{
   const original=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(k==='syn-jehovah-ateliers-v1'||k==='syn-jehovah-ateliers-backup-v1')throw new DOMException('Test quota','QuotaExceededError');
    return original.call(this,k,v);
   };
  });
  const recoveryUrl='http://127.0.0.1:'+server.address().port+'/jehovah-ateliers.html';
  await recovery.goto(recoveryUrl);
  await recovery.locator('[data-open="0"]').click();
  await recovery.locator('#a44topic').fill('Test quota');
  await recovery.locator('[data-a="0"]').fill('Réponse à conserver');
  await recovery.waitForFunction(()=>document.querySelector('#a44save')?.textContent.includes('Enregistré dans la sauvegarde locale de secours'));
  await recovery.reload();
  await recovery.locator('[data-open="0"]').click();
  assert.equal(await recovery.locator('[data-a="0"]').inputValue(),'Réponse à conserver');
  await recovery.close();
  console.log('OK : récupération IndexedDB sous quota saturé et après rechargement');
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[],remote=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:'))remote.push(r.url())});
  const url='http://127.0.0.1:'+server.address().port+'/jehovah-ateliers.html';
  for(const prefix of ['', '/synapse-cloud-pilot']){
   const actual=url.replace('/jehovah-ateliers.html',prefix+'/jehovah-ateliers.html');
   if(!fs.existsSync(path.join(root,prefix.slice(1),'jehovah-ateliers.html')))continue;
   await require('./source/synapse-connect.test.cjs')(browser,actual);
   await page.goto(actual+'?from=vr');
   await page.locator('#atelierV44').waitFor();
   // In both editions a local session starts on the exercise grid. Merely
   // visiting it must neither show the private reader nor load a cloud study.
   await page.locator('#scCollection').waitFor();
   assert.equal(await page.locator('#scCollection option').count(),1);
   assert.equal(await page.locator('#scReview').isVisible(),false);
   assert.equal(await page.locator('#scThread').textContent(),'');
   assert.equal(await page.locator('#scRead').isVisible(),false);
   assert.equal(await page.locator('#scTopic').textContent(),'');
   assert.equal(await page.locator('#scSearch').isVisible(),true);
   assert.equal(await page.locator('#scNew').isVisible(),true);
   assert.equal(await page.locator('#scResults li').count(),0);
   assert.equal(await page.locator('#scOlder').isVisible(),false);
   assert.equal(await page.locator('#learnTopic').isVisible(),true);
   assert.equal(await page.locator('.a44-card').count(),20);
   assert.equal(await page.locator('#return').getAttribute('href'),'./index.html#synapse-vr');
   await page.evaluate(()=>{localStorage.setItem('second-brain-method-workspaces-v35','{"technical":"must-stay"}');localStorage.removeItem('syn-jehovah-ateliers-v1');});
   await page.reload();
   const d=page.locator('#methodStudioV44');
   for(let i=0;i<20;i++){
    await page.locator('[data-open="'+i+'"]').click();
    await d.waitFor({state:'visible'});
    assert.ok((await d.locator('.biblical-example strong').textContent()).length>3);
    assert.ok((await d.locator('#a44title').textContent()).length>0);
    assert.equal(await d.locator('#a44content').locator('input, textarea, canvas, button, select').count()>0,true);
    await d.locator('[data-action="close"]').click();
    await d.waitFor({state:'hidden'});
   }
   // Actual interaction and persistence: Feynman and manual source notes.
   await page.locator('[data-open="0"]').click();
   await d.locator('textarea[data-a="0"]').fill('Comprendre le texte avec mes mots.');
   await d.locator('[data-action=verify]').click();
   await d.locator('textarea[data-x="bibleReferences"]').fill('Romains 12:2');
   await d.locator('[data-action=close]').click();
   // Active recall: create a card, retrieve, reveal, grade.
   await page.locator('[data-open="1"]').click();
   await d.locator('#a44q').fill('Quel est le thème ?');
   await d.locator('#a44ref').fill('Le renouvellement de la pensée.');
   await d.locator('#a44source').fill('Romains 12:2');
   await d.locator('[data-action=addcard]').click();
   await d.locator('[data-action=start]').click();
   await d.locator('#a44attempt').fill('Renouvellement de la pensée');
   await d.locator('[data-action=reveal]').click();
   await d.locator('[data-rating="Rappel réussi"]').click();
   await d.locator('[data-action=close]').click();
   // Cross-references use the real editable concept map.
   await page.locator('[data-open="5"]').click();
   for(const n of ['Genèse 3','Révélation 22']){
    await d.locator('#a44newnode').fill(n);await d.locator('[data-action=addnode]').click();
   }
   await d.locator('#a44from').selectOption({label:'Genèse 3'});
   await d.locator('#a44to').selectOption({label:'Révélation 22'});
   await d.locator('#a44link').fill('thème de la vie');
   await d.locator('[data-action=addedge]').click();
   assert.equal(await d.locator('[data-node]').count(),2);
   await d.locator('[data-action=close]').click();
   await page.reload();
   await page.locator('[data-open="0"]').click();
   assert.equal(await d.locator('textarea[data-a="0"]').inputValue(),'Comprendre le texte avec mes mots.');
   await d.locator('[data-action=verify]').click();
   assert.equal(await d.locator('textarea[data-x="bibleReferences"]').inputValue(),'Romains 12:2');
   await d.locator('[data-action=close]').click();
   const stored=await page.evaluate(()=>({technical:localStorage.getItem('second-brain-method-workspaces-v35'),newData:JSON.parse(localStorage.getItem('syn-jehovah-ateliers-v1'))}));
   assert.equal(stored.technical,'{"technical":"must-stay"}');
   assert.equal(stored.newData[1].interactiveV44.logs.length,1);
   assert.equal(stored.newData[5].interactiveV44.edges.length,1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   const base=path.join(root,prefix.slice(1));
   const app=path.join(base,'synapse-entry-vr-v11-voice-motion.js'), vr=path.join(base,'mes-projets.html');
   if(fs.existsSync(app)){
    await audioBlocks(browser,actual.slice(0,actual.lastIndexOf('/')+1),!!prefix);
    const src=fs.readFileSync(app,'utf8');
    assert.ok(src.includes("biblical.dataset.jehovahWorkshops='1'"));
    assert.ok(src.includes("outside('jehovah-ateliers')"));
   }
   if(fs.existsSync(vr))assert.ok(fs.readFileSync(vr,'utf8').includes('jehovah-ateliers.html?from=vr'));
   console.log('OK : 20 ateliers, persistance, cartes, carte biblique, vérification locale, mobile '+(prefix||'/'));
  }
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  // Exercise both entry paths. Refuse external requests, and use disposable local storage.
  const pilot=path.join(root,'synapse-cloud-pilot');
  if(fs.existsSync(path.join(pilot,'index.html')) && fs.existsSync(path.join(pilot,'mes-projets.html'))){
   const map=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
   map.setDefaultTimeout(12000);
   await map.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   const dialogs=[];
   map.on('dialog',d=>{dialogs.push(d.message());return d.dismiss()});
   const base='http://127.0.0.1:'+server.address().port+'/synapse-cloud-pilot/';
   await map.goto(base+'index.html#synapse');
   const pane=map.locator('#page-synapse');
   await pane.locator('[data-node="0"]').first().waitFor();
   const titles=await map.locator('#a44cards article h3').allTextContents();
   assert.equal(titles.length,20);
   const button='[data-jehovah-workshops]';
   const node=pane.locator('[data-node="0"]').first();
   const rect=await node.boundingBox();
   await node.click({position:{x:rect.width*.67,y:rect.height*.38}});
   await pane.locator(button).click();
   await map.waitForURL(base+'jehovah-ateliers.html');
   assert.deepEqual(await map.locator('#a44cards article h3').allTextContents(),titles);
   await map.locator('#return').click();
   await map.waitForURL(base+'index.html#synapse');
   const desk=map.frameLocator('#synSoftwareWorkspace');
   const live=desk.frameLocator('#synapseLiveVR');
   await pane.locator('.syn-min-vr').click();
   await desk.locator('#padMode').click();
   await desk.locator('#enterDesk').click();
   await live.locator('.syn-stage').first().waitFor();
   await desk.locator('[data-action="syn:home"]').first().click();
   await desk.locator('.dName').filter({hasText:'Jéhovah'}).first().waitFor();
   await live.locator('.sv-ransom:not([hidden])').first().waitFor();
   assert.equal(await live.locator('.sv-ransom:not([hidden])').count(),2);
   const reminders=await live.locator('.sv-ransom').allTextContents();
   assert.equal(reminders[0],reminders[1]);assert.match(reminders[0],/Jean 14:6/);
   await desk.locator('[data-action="syn:note"]').first().click();
   const panel=live.locator('.syn-panel:not(.sv-mirror)');
   assert.match(await panel.locator('.syn-ransom-reminder').innerText(),/sacrifice de Jésus-Christ/);
   const vrAudio=panel.locator('[data-syn-faith-audio]');
   const vrPrompt=new URL(await vrAudio.locator('a').getAttribute('href')).searchParams.get('q');
   assert.equal(vrPrompt,expectedFaithPrompt);
   const fullscreen=()=>desk.locator('body').evaluate(()=>!!document.fullscreenElement);
   const prior=await fullscreen();
   await panel.locator(button).click();
   await panel.getByRole('button',{name:'Rester en VR'}).click();
   await panel.locator(button).waitFor();
   assert.equal(await fullscreen(),prior);
   assert.ok(await desk.locator('#desk').isVisible());
   await panel.locator(button).click();
   await panel.getByRole('button',{name:'Ouvrir en 2D'}).click();
   await map.waitForURL(base+'jehovah-ateliers.html?from=vr');
   assert.deepEqual(dialogs,[]);
   assert.deepEqual(await map.locator('#a44cards article h3').allTextContents(),titles);
   await map.locator('#return').click();
   await desk.locator('#deskSetup').waitFor();
   assert.equal(await desk.locator('#deskTitle').textContent(),'Synapse en VR');
   await map.close();
   const study=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   await study.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   const hub=study.locator('#jhCenter[open]');
   await study.goto(base+'index.html#jehovah');
   await hub.waitFor();
   assert.equal(await hub.locator('[data-jh]').count(),13);
   assert.equal(await hub.locator('[data-jh="private-trophies"]').count(),1);
   // Audio must open inside the hub, without navigating or leaking a draft.
   const audioEntry=hub.locator('[data-syn-faith-entry]');
   await audioEntry.waitFor();assert.equal(await audioEntry.count(),1);
   const audioURL=study.url();
   await audioEntry.click();
   const audioPanel=hub.locator('.jhInside [data-syn-faith-audio]');
   await audioPanel.waitFor();
   assert.equal(await hub.locator('.jhHome').isVisible(),false);
   const reader=audioPanel.locator('[data-syn-faith-reader]');
   const guide=audioPanel.locator('[data-syn-faith-guide]');
   assert.equal(await reader.evaluate(e=>e.open),true);
   assert.equal(await guide.evaluate(e=>e.open),false);
   const sample=await reader.locator('textarea').inputValue();
   assert.match(sample,/^Reviens vers moi de tout ton cœur\./);
   const mirrorText='La Bible est le soleil. L’intelligence artificielle est le miroir. Le miroir reflète la lumière sans la produire.';
   assert.ok((await audioPanel.innerText()).includes(mirrorText));
   assert.match(sample,/Méditation d’après Joël 2:12-13, Psaume 103:8-14 et Isaïe 41:10\.$/);
   // Exercise the speech path without requiring installed voices or external services.
   await study.evaluate(()=>{
    window.testReadings=[];
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
     getVoices:()=>[{lang:'fr-CA',localService:true,name:'Paul'}],
     speak:u=>window.testReadings.push(u.text),cancel:()=>{}
    }});
    Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class {constructor(text){this.text=text}}});
   });
   const listen=audioPanel.getByRole('button',{name:/Écouter/});
   await listen.click();
   assert.equal(await study.evaluate(()=>window.testReadings[0]),sample.split('\n')[0]+' Méditation d’après Joël, chapitre 2, versets 12 et 13. Psaume 103, versets 8 à 14. Et Isaïe, chapitre 41, verset 10.');
   const initialLink=await audioPanel.getByRole('link').getAttribute('href');
   await reader.locator('textarea').fill('SYNTHETIC_AUDIO_PRIVATE');
   await listen.click();
   assert.equal(await study.evaluate(()=>window.testReadings[1]),'SYNTHETIC_AUDIO_PRIVATE');
   await audioPanel.getByRole('button',{name:/Arrêter/}).click();
   await study.evaluate(()=>{delete window.speechSynthesis;delete window.SpeechSynthesisUtterance;delete window.testReadings});
   const chatURL=new URL(await audioPanel.getByRole('link').getAttribute('href'));
   assert.equal(chatURL.origin,'https://chatgpt.com');
   const studyPrompt=chatURL.searchParams.get('q');
   assert.equal(studyPrompt,vrPrompt);
   assert.equal(studyPrompt,expectedFaithPrompt);
   assert.deepEqual([...chatURL.searchParams.keys()],['q']);
   assert.equal(chatURL.href,initialLink);
   assert.equal(studyPrompt.includes(sample),false);
   assert.ok(studyPrompt.includes(mirrorText));
   assert.equal(chatURL.href.includes('SYNTHETIC_AUDIO_PRIVATE'),false);
   assert.match(await audioEntry.textContent(),/Simulation de conversation biblique immersive/);
   // Both clipboard paths must use exactly the link prompt, never the editable reading.
   await guide.locator('summary').click();
   const preview=guide.locator('textarea[readonly]');
   assert.equal(await preview.inputValue(),studyPrompt);
   const copy=guide.getByRole('button',{name:'Copier la consigne',exact:true});
   await study.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
     writeText:async value=>{window.testPrompt=value}
    }});
   });
   await copy.click();
   assert.equal(await study.evaluate(()=>window.testPrompt),studyPrompt);
   assert.match(await guide.locator('[aria-live]').textContent(),/Consigne copiée/);
   await study.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw new Error('denied')}});
   await copy.click();
   assert.equal(await preview.evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd)),studyPrompt);
   assert.match(await guide.locator('[aria-live]').textContent(),/texte sélectionné/);
   assert.equal(await reader.locator('textarea').inputValue(),'SYNTHETIC_AUDIO_PRIVATE');
   await study.evaluate(()=>{delete navigator.clipboard;delete window.testPrompt});
   await guide.locator('summary').click();
   assert.equal(study.url(),audioURL);
   await hub.locator('.jhInside .jhBack').click();
   await audioEntry.waitFor();assert.equal(await audioPanel.count(),0);
   assert.equal(await audioEntry.count(),1);
   console.log('OK : panneau audio dans la bulle Jéhovah, retour sans navigation et aucune note transmise');
   const journalProbe=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   await journalProbe.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   await journalProbe.goto(base+'index.html#jehovah');
   await journalProbe.locator('#jhCenter[open] [data-jh="chemin"]').click({timeout:8000});
   await journalProbe.waitForURL('**/mon-chemin.html',{timeout:8000});
   await journalProbe.locator('#gate #pw').waitFor({timeout:8000});
   assert.equal(await journalProbe.locator('h1').innerText(),'Mon chemin');
   const trial=require('node:crypto').randomUUID();
   await journalProbe.fill('#pw',trial);
   await journalProbe.fill('#again',trial);
   await journalProbe.click('#enter');
   await journalProbe.click('#importBox summary',{timeout:8000});
   await journalProbe.fill('#draft','Essai privé mobile');
   await journalProbe.click('#addReport');
   await journalProbe.waitForSelector('#reports summary',{timeout:8000});
   assert.equal(await journalProbe.evaluate(()=>localStorage.getItem('synapse.chemin.v1').includes('Essai privé mobile')),false);
   await journalProbe.click('#lock');
   assert.equal(await journalProbe.locator('#reports summary').count(),0);
   await journalProbe.fill('#pw',trial);
   await journalProbe.click('#enter');
   await journalProbe.click('#reports summary',{timeout:8000});
   assert.equal(await journalProbe.locator('#reports article').innerText(),'Essai privé mobile');
   console.log('OK : import et réouverture du bilan local');
   await journalProbe.close();
   console.log('OK : Mon chemin depuis la bulle Jéhovah sur mobile');
   assert.equal(await hub.locator('.jhGrid section').count(),3);
   await hub.locator('[data-jh="jesus-relation"]').click();
   const fields=study.locator('#relContent .rel-answer');
   await fields.first().waitFor();
   assert.ok(await fields.evaluateAll(els=>els.every(el=>!el.value)));
   await fields.first().fill('SYNTHETIC_TEST');
   await study.locator('.jhReturn button').click();
   await hub.locator('[data-jh="agent-ia"]').click();
   assert.equal(await study.locator('[data-agent-source="relation"]:checked,[data-agent-source="reviews"]:checked,[data-agent-source="bible"]:checked').count(),0);
   await study.locator('.jhReturn button').click();
   await hub.locator('[data-jh="workshops"]').click();
   await study.waitForURL(base+'jehovah-ateliers.html?from=centre');
   await study.locator('#return').click();
   await hub.waitFor();
   assert.equal(await fields.first().inputValue(),'SYNTHETIC_TEST');
   // The test origin has no authenticated session. A linked profile must lock.
   await study.evaluate(()=>localStorage.setItem('second-brain-sync-meta-v52',JSON.stringify({userId:'test-profile'})));
   await study.reload();
   await study.locator('#jhWait #cloudLoginEmailV53').waitFor();
   assert.equal(await fields.first().isVisible(),false);
   assert.equal(await hub.isVisible(),false);
   await study.goto(base+'jehovah-ateliers.html');
   await study.locator('#jhWait a').waitFor();
   assert.equal(await study.locator('#jhScript').count(),0);
   assert.equal(await study.locator('#scThread').count(),0);
   assert.equal(await study.locator('#scShelf').count(),0);
   await study.close();
   console.log('OK : 13 outils, sources privées sur consentement, verrouillage du profil lié et des ateliers');
   console.log('OK : bulle Jéhovah, 20 méthodes identiques, annulation en VR, ouverture en 2D et retour en VR');
  }
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});

