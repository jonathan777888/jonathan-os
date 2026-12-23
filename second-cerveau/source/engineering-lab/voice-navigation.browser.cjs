/* Browser UI and actual 2D/VR integration checks; simulated recognition, no real microphone. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'public');
function serve(req,res){
 const url=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/ '?'/index.html':url.pathname));
 if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return}
 let file=p;try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');const data=fs.readFileSync(file);res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':'text/html; charset=utf-8');res.end(data)}catch{res.writeHead(404);res.end()}
}
async function emit(frame,text,confidence=.97){
 await frame.locator('body').evaluate((_,h)=>{const rec=window.__recognition;if(!rec)throw Error('No active recognizer');rec.onresult?.({resultIndex:0,results:[Object.assign(h,{isFinal:true})]})},Array.isArray(text)?text:[{transcript:text,confidence}]);
}
(async()=>{
 const server=http.createServer(serve);await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  const origin='http://127.0.0.1:'+server.address().port;
  for(const base of ['','/synapse-cloud-pilot']){
   const context=await browser.newContext({viewport:{width:1280,height:800}});
   await context.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
   await context.addInitScript(()=>{
    class FakeSpeech{start(){window.__recognition=this}abort(){if(window.__recognition===this)window.__recognition=null}}
    window.SpeechRecognition=window.webkitSpeechRecognition=FakeSpeech;
   });
   const page=await context.newPage();page.on('pageerror',e=>console.error('PAGE ERROR',e.message));
   await page.goto(origin+base+'/index.html#synapse',{waitUntil:'domcontentloaded'});
   // Use a real node from the fresh public map, not a private Software bubble.
   let candidate=page.locator('#page-synapse [data-node="1"]');
   await page.locator('#page-synapse [data-node="0"]').waitFor();
   if(!await candidate.count()){
    await page.evaluate(()=>{const old=JSON.parse(localStorage.getItem('second-brain-current')||'{}');const root=old.tree||{id:'root',title:'Moi',x:0,y:0};root.children=[{id:'voice-fixture',title:'Atelier vocal',x:(root.x||0)+300,y:root.y||0,children:[]}];localStorage.setItem('second-brain-current',JSON.stringify({...old,tree:root}))});
    await page.reload({waitUntil:'domcontentloaded'});
   }
   await candidate.waitFor();const destination=(await candidate.getAttribute('aria-label')).replace(/ — attention actuelle$/,'');
   console.log('Test destination:',destination);
   const trigger=page.locator('.syn-min-tools [data-syn-voice-open]');await trigger.waitFor({timeout:30000});
   await trigger.click();
   const section=page.locator('[data-syn-voice]');
   await section.getByLabel('Commande écrite Synapse').fill('Ouvre Jéhovah');
   await section.getByRole('button',{name:'Exécuter',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('#page-synapse .syn-panel h3')?.textContent==='Jéhovah');
   await trigger.click();
   await section.getByRole('button',{name:'Écouter'}).click();
   await emit(page,'Ramène-moi au centre');
   await page.waitForFunction(()=>document.querySelector('[data-syn-voice-status]')?.textContent==='Retour au centre.');
   await page.waitForFunction(()=>document.querySelector('#page-synapse .syn-panel:not([hidden]) h3')?.textContent==='Jéhovah');
   await trigger.click();
   await section.getByRole('button',{name:'Écouter'}).click();
   await emit(page,'Va vers '+destination,.30);
   console.log('Low confidence 2D:',await section.innerText());
   await section.getByRole('button',{name:'1. Aller vers '+destination,exact:true}).waitFor({timeout:8000});
   assert.match(await section.locator('[data-syn-voice-status]').textContent(),/Confirme/);
   await section.getByRole('button',{name:'Annuler',exact:true}).click();
   await section.getByRole('button',{name:'Écouter'}).click();
   await emit(page,[{transcript:'Va vers '+destination,confidence:.96},{transcript:'Va vers Jéhovah',confidence:.75}]);
   await section.getByRole('button',{name:'2. Aller vers Jéhovah'}).waitFor();
   await page.evaluate(()=>{window.__marbleFrames=new Set();window.__marbleTimer=setInterval(()=>{const m=document.querySelector('#page-synapse [data-marble]');if(m)window.__marbleFrames.add(m.outerHTML)},25)});
   await section.getByRole('button',{name:'1. Aller vers '+destination,exact:true}).click();
   await page.waitForFunction(name=>document.querySelector('#page-synapse .syn-panel:not([hidden]) h3')?.textContent===name,destination);
   assert.ok(await page.evaluate(()=>{clearInterval(window.__marbleTimer);return window.__marbleFrames.size>=3}),'Moi should pass through multiple intermediate positions');
   // Unknown command is inert, and the written fallback stays usable.
   await trigger.click();
   await section.getByLabel('Commande écrite Synapse').fill('Supprime toutes les bulles');
   const count=await page.locator('#page-synapse [data-node]').count();
   await section.getByRole('button',{name:'Exécuter',exact:true}).click();
   assert.equal(await page.locator('#page-synapse [data-node]').count(),count);
   assert.match(await section.locator('[data-syn-voice-status]').textContent(),/non reconnue/);
   await section.getByRole('button',{name:'Fermer',exact:true}).click();
   await page.getByRole('button',{name:'Ma carte VR',exact:true}).click();
   const workspace=page.frameLocator('#synSoftwareWorkspace');
   await workspace.locator('#enterDesk').waitFor({timeout:30000});
   await workspace.locator('#padMode').click();
   await workspace.locator('#prepareVoice').click();
   await emit(workspace,'bonjour');
   await workspace.locator('#enterDesk').click();
   const vr=workspace.frameLocator('#synapseLiveVR');
   await vr.locator('#page-synapse.sv-native').waitFor({timeout:30000});
   await workspace.locator('#synapseLiveVR').waitFor({state:'visible'});
   await workspace.locator('.dStatus').first().waitFor({state:'visible'});
   await vr.locator('#page-synapse.sv-native').evaluate(el=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   // A full-width live map used to undo the desk's inter-eye calibration.
   const centers=locator=>locator.evaluateAll(els=>els.map(el=>{
    const rect=el.getBoundingClientRect();return rect.left+rect.width/2;
   }));
   const docks=await centers(workspace.locator('.mDock'));
   const stages=await centers(vr.locator('.sv-native > .syn-stage'));
   const frameLeft=await workspace.locator('#synapseLiveVR').evaluate(el=>el.getBoundingClientRect().left);
   assert.equal(docks.length,2);assert.equal(stages.length,2);
   for(const i of [0,1])assert.ok(Math.abs(frameLeft+stages[i]-docks[i])<1,'VR map must follow the lens centers');
   // Use the existing headset voice control; fake speech supplies the final transcript.
   await workspace.locator('button[data-action="voice"]').first().evaluate(b=>b.click());
   await emit(workspace,'Ouvre Jéhovah');
   await new Promise(r=>setTimeout(r,300));console.log('VR command status',await workspace.locator('.dStatus').allTextContents(),await vr.locator('#page-synapse .syn-panel h3').allTextContents());
   try{await vr.locator('#page-synapse .syn-panel h3').filter({hasText:'Jéhovah'}).first().waitFor({timeout:15000});}catch(e){console.error('VR status',await workspace.locator('.dStatus').allTextContents(),'panel',await vr.locator('#page-synapse .syn-panel').allTextContents());throw e}
   assert.equal(await vr.locator('[data-syn-voice]').count(),0,'VR child must not open a second recognizer');
   await workspace.locator('button[data-action="voice"]').first().evaluate(b=>b.click());
   await emit(workspace,'Va sur Jéhovah',.25);
   await vr.locator('#page-synapse .syn-panel h3').filter({hasText:'Confirmer la commande'}).first().waitFor({timeout:15000});
   await vr.getByRole('button',{name:'Annuler',exact:true}).first().evaluate(b=>b.click());
   // The child closes its confirmation panel and the bridge redraws the parent
   // controls on animation frames. Do not click a detached pre-redraw button.
   await vr.locator('#page-synapse .syn-panel h3').filter({hasText:'Confirmer la commande'}).first().waitFor({state:'hidden',timeout:15000});
   await vr.locator('body').evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await workspace.locator('body').evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await workspace.locator('body').evaluate(()=>{
    const b=document.querySelector('button[data-action="voice"]');
    if(!b||b.disabled||b.textContent.trim()!=='Voix'||window.__recognition)throw Error('Voice control not ready after cancellation');
    b.click();
    if(!window.__recognition)throw Error('Voice control did not start recognition after cancellation');
   });
   await emit(workspace,'Arrête la musique');
   console.log('PASS: 2D written/recognized commands and VR parent microphone routing '+(base||'root'));
   await context.close();
  }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
