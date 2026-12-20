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
   const page=await context.newPage();
   await page.goto(origin+base+'/index.html#synapse',{waitUntil:'domcontentloaded'});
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
   // Use the existing headset voice control; fake speech supplies the final transcript.
   await workspace.locator('button[data-action="voice"]').first().evaluate(b=>b.click());
   await emit(workspace,'Ouvre Jéhovah');
   await vr.locator('#page-synapse .syn-panel h3').filter({hasText:'Jéhovah'}).first().waitFor({timeout:15000});
   assert.equal(await vr.locator('[data-syn-voice]').count(),0,'VR child must not open a second recognizer');
   await workspace.locator('button[data-action="voice"]').first().evaluate(b=>b.click());
   await emit(workspace,'Arrête la musique');
   console.log('PASS: 2D written/recognized commands and VR parent microphone routing '+(base||'root'));
   await context.close();
  }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
