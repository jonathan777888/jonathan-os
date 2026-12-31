'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(process.argv[2]||'public');
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
const user='local-fixture';
async function run(browser,prefix,width){
 const ctx=await browser.newContext({viewport:{width,height:855},timezoneId:'America/Toronto'});
 const errors=[],external=[];
 ctx.setDefaultTimeout(6500);
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message.slice(0,120))));
 await ctx.route('**/*',route=>{
   const u=new URL(route.request().url()),file=path.resolve(base,'.'+u.pathname);
   if(u.host==='localhost'&&file.startsWith(base+path.sep)&&fs.statSync(file,{throwIfNoEntry:false})?.isFile())return route.fulfill({path:file});
   if(route.request().postData()?.includes('test-proof-826'))external.push('proof content');
   return route.abort();
 });
 const p=await ctx.newPage();
 try{
   await p.goto('http://localhost/'+prefix+'index.html#influence');
   const card=p.locator('#welson-influence');
   const hero=card.locator('.rpgHero');
   await card.getByRole('heading',{name:'RPG · Influence entre les blocs'}).waitFor();
   assert.equal(await card.locator('[data-rpg-block]').count(),19);
   assert.match(await card.locator('.rpgUnscored').innerText(),/aucun niveau ni XP/);
   assert.equal(await card.locator('[data-rpg-block=faith]').count(),0);
   assert.match(await hero.innerText(),/Éveil · 0 XP/);
   const initial=await p.evaluate(()=>JSON.stringify(window.SecondBrainCloudV52?.snapshot?.()||{}));
   await p.evaluate(()=>WelsonLinks.infer('ece','Exercice de Linux','write'));
   assert.match(await hero.innerText(),/Éveil · 0 XP/);
   await card.locator('[data-rpg-block=ece]').click();
   await btn(card,'Documenter une action').click();
   assert.equal(await card.getByLabel('Activité qui a bénéficié du geste').inputValue(),'ece');
   assert.equal(await card.getByLabel('Activité qui a bénéficié du geste').locator('option[value=faith]').count(),0);
   await card.getByLabel('Activité à l’origine').selectOption('faith');
   await card.getByLabel('Type de preuve').selectOption('mesure');
   await card.getByLabel('Résultat concret ou référence de preuve').fill('test-proof-826 : deux mesures ont été comparées.');
   await btn(card,'Enregistrer la preuve').click();
   assert.match(await card.getByRole('status').innerText(),/Confirme/);
   await card.getByRole('checkbox').check();
   await btn(card,'Enregistrer la preuve').click();
   await hero.getByText('Activation · 25 XP',{exact:true}).waitFor();
   assert.equal(await card.locator('.rpgProof').count(),1);
   assert.match(await card.locator('.rpgRoute').innerText(),/Jéhovah.*→.*Formation ECE/s);
   const privateKey=await p.evaluate(()=>Object.keys(localStorage).find(k=>k.startsWith('welson.influence.v1:')));
   assert.equal(privateKey,'welson.influence.v1:local');
   assert.ok(!(await p.evaluate(()=>JSON.stringify(window.SecondBrainCloudV52?.snapshot?.()||{}))).includes('test-proof-826'));
   await card.getByLabel('Origine de l’influence').selectOption('chat');
   assert.equal(await card.locator('.rpgProof').count(),0);
   assert.match(await hero.innerText(),/Activation · 25 XP/);
   await card.getByLabel('Origine de l’influence').selectOption('faith');
   assert.equal(await card.locator('.rpgProof').count(),1);
   await btn(card,'Documenter une action').click();
   await card.getByLabel('Activité à l’origine').selectOption('chat');
   await card.getByLabel('Type de preuve').selectOption('action');
   await card.getByLabel('Résultat concret ou référence de preuve').fill('Autre preuve fictive pour vérifier le doublon.');
   await card.getByRole('checkbox').check();
   await btn(card,'Enregistrer la preuve').click();
   await card.getByRole('status').getByText('Une preuve est déjà comptabilisée',{exact:false}).waitFor();
   await btn(card,'Annuler').click();
   assert.equal(await card.locator('.rpgProof').count(),1);
   const other=await ctx.newPage();
   await other.goto('http://localhost/'+(prefix?'':'synapse-cloud-pilot/')+'index.html#influence-ece');
   const oc=other.locator('#welson-influence');
   await oc.getByText('Activation · 25 XP',{exact:true}).waitFor();
   await oc.locator('[data-rpg-block=ece]').click();
   await oc.getByText('test-proof-826',{exact:false}).waitFor();
   const screen=card.locator('.rpgPanel');
   assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   if(!prefix&&process.env.RPG_SCREENSHOT==='1'){await hero.scrollIntoViewIfNeeded();await p.screenshot({path:'rpg-'+width+'.png'})}
   // The original local record is hidden from an unverified different account.
   await other.evaluate(()=>{
     localStorage.setItem('second-brain-sync-meta-v52',JSON.stringify({userId:'other-user'}));
     window.dispatchEvent(new Event('secondbrain:auth-change'));
   });
   await p.waitForFunction(()=>!document.querySelector('#welson-influence').shadowRoot.querySelector('.rpgLedger').textContent.includes('test-proof-826'));
   assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).proofs.length,privateKey),1);
   await other.close();
   assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
   console.log('PASS',prefix||'stable',width,'proof, faith unscored, duplicates, local-only, isolation, both builds.');
 }catch(e){console.error('browser errors',errors);throw e}
 finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{for(const p of ['','synapse-cloud-pilot/'])for(const width of [390,1280])await run(browser,p,width)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
