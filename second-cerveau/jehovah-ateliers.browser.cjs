'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'public');
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8');fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[],remote=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:'))remote.push(r.url())});
  const url='http://127.0.0.1:'+server.address().port+'/jehovah-ateliers.html';
  for(const prefix of ['', '/synapse-cloud-pilot']){
   const actual=url.replace('/jehovah-ateliers.html',prefix+'/jehovah-ateliers.html');
   if(!fs.existsSync(path.join(root,prefix.slice(1),'jehovah-ateliers.html')))continue;
   await page.goto(actual+'?from=vr');
   await page.locator('#atelierV44').waitFor();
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
    const src=fs.readFileSync(app,'utf8');
    assert.ok(src.includes("biblical.dataset.jehovahWorkshops='1'"));
    assert.ok(src.includes("outside('jehovah-ateliers')"));
   }
   if(fs.existsSync(vr))assert.ok(fs.readFileSync(vr,'utf8').includes('jehovah-ateliers.html?from=vr'));
   console.log('OK : 20 ateliers, persistance, cartes, carte biblique, vérification locale, mobile '+(prefix||'/'));
  }
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
