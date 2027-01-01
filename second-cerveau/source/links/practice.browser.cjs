'use strict';
// Synthetic local profiles. Serve the actual compiled pages without external network.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const site=path.resolve(process.argv[2]||'public');
const marker='private-draft-fixture-77';
async function run(browser,prefix,width){
 const ctx=await browser.newContext({viewport:{width,height:850},timezoneId:'America/Toronto',isMobile:width<600});
 const problems=[];
 ctx.setDefaultTimeout(8500);
 await ctx.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url()),file=path.resolve(site,'.'+url.pathname);
   if((req.url()+(req.postData()||'')).includes(marker))problems.push('draft transmitted');
   if(url.host==='localhost'&&file.startsWith(site+path.sep)&&fs.statSync(file,{throwIfNoEntry:false})?.isFile())return route.fulfill({path:file});
   return route.abort();
 });
 const p=await ctx.newPage();
 p.on('pageerror',e=>problems.push(e.message.slice(0,120)));
 const home='http://localhost/'+prefix+'index.html';
 const key='welson.links.v1:/'+prefix+':local';
 const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const practice=p.locator('#page-map.active.jhIsolated .practice');
 const primary=practice.locator('[data-primary]');
 const checkPrivate=async()=>{
   assert.equal(await p.evaluate(m=>JSON.stringify([localStorage,sessionStorage,location.href,window.SecondBrainCloudV52?.snapshot?.()]).includes(m),marker),false);
   assert.equal(await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('welson.influence.')||k.startsWith('welson.journal.'))),false);
   assert.deepEqual(problems,[]);
 };
 try{
   await p.goto(home+'#jehovah');
   await p.locator('#jhCenter[open] [data-jh=level]').click();
   await primary.waitFor();
   const step=practice.locator('.practiceLandmark [aria-current=step]');
   assert.equal(await step.innerText(),'Principe à méditer');
   assert.match(await practice.locator('.practiceLandmark').innerText(),/Hébreux 13:16/);
   for(const [key,verse] of [['motive','Galates 1:10'],['trust','Psaume 90:1'],['responsibility','Galates 6:5']]){
     await practice.locator('[data-lesson]').selectOption(key);
     const markerText=await practice.locator('.practiceLandmark').innerText();
     assert.ok(markerText.includes(verse));
     assert.doesNotMatch(markerText,/\/5|XP|%/);
     assert.equal(await step.innerText(),'Principe à méditer');
     assert.equal(await saved(),null);
   }
   await practice.locator('[data-lesson]').selectOption('kindness');
   assert.equal(await p.locator('#ladder-estimate,#relation-estimate,#ladderFinish,[data-rpg-block=faith]').count(),0);
   assert.match(await practice.innerText(),/Romains 12:17-21/);
   assert.ok(await practice.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await practice.locator('summary').click();
   const field=practice.locator('textarea');
   await field.fill(marker+' budget');
   await field.blur();
   await p.waitForTimeout(1200);
   assert.equal(await saved(),null);
   await checkPrivate();
   await practice.locator('[data-lesson]').selectOption('honesty');
   assert.equal(await field.inputValue(),'');
   await practice.locator('[data-lesson]').selectOption('kindness');
   await practice.locator('.practicePlan select').selectOption('study');
   await primary.click();
   const pending=await saved();
   assert.equal(await step.innerText(),'Geste choisi');
   assert.equal(pending.appliedAt,0);
   assert.equal(pending.aim,'kindness');
   assert.equal(pending.anchor,'study');
   assert.deepEqual(pending.log.map(x=>x.kind),['aim']);
   assert.match(await p.evaluate(()=>WelsonLinks.advice('agri').tip),/critique de client/);
   assert.match(await p.evaluate(()=>WelsonLinks.advice('ece').tip),/défaut observé/);
   await p.reload();
   await primary.waitFor();
   assert.match(await primary.innerText(),/fait aujourd/);
   await practice.getByText('Emploi du temps →',{exact:true}).click();
   const routine=p.locator('#page-schedule.active [data-welson-routine]');
   assert.match(await routine.locator('p').innerText(),/réponse respectueuse/);
   await routine.locator('button').click();
   assert.ok((await saved()).appliedAt>0);
   assert.match(await p.evaluate(()=>WelsonLinks.advice('review').tip),/mots calmes/);
   assert.match(await p.evaluate(()=>WelsonLinks.advice('kaizen').tip),/accusation/);
   await p.goto(home+'#mise-en-pratique');
   await primary.waitFor();
   assert.match(await primary.innerText(),/Annuler/);
   assert.equal(await step.innerText(),'Geste confirmé aujourd’hui');
   await p.goto(home+'#influence');
   const panel=p.locator('#welson-influence');
   await panel.locator('.practiceLink').waitFor();
   assert.equal(await panel.locator('.practiceLandmark [aria-current=step]').innerText(),'Geste confirmé aujourd’hui');
   assert.match(await panel.locator('.rpgUnscored').innerText(),/Geste confirmé aujourd’hui/);
   assert.equal(await panel.locator('[data-domain]').count(),0);
   await panel.locator('.practiceLink').click();
   await primary.waitFor();
   await primary.click();
   assert.equal(await step.innerText(),'Geste choisi');
   assert.deepEqual(await saved(),pending);
   await practice.getByText('Tâches →',{exact:true}).click();
   await p.locator('#page-tasks.active [data-welson-links] .strip').click();
   const dialog=p.locator('#page-tasks dialog[open]');
   await dialog.getByText('Je l’ai fait aujourd’hui',{exact:true}).click();
   assert.ok((await saved()).appliedAt>0);
   await dialog.getByText('Annuler ma confirmation',{exact:true}).click();
   assert.deepEqual(await saved(),pending);
   await dialog.getByText('Préparer une tâche',{exact:true}).click();
   assert.match(await p.inputValue('#taskTitle'),/réponse respectueuse/);
   assert.deepEqual(await saved(),pending);
   await p.goto(home+'#mise-en-pratique');
   await primary.click();
   assert.ok((await saved()).appliedAt>0);
   await checkPrivate();
   await practice.getByText('Retirer le geste',{exact:true}).click();
   assert.equal(await step.innerText(),'Principe à méditer');
   assert.equal((await saved()).aim,'');
   assert.equal((await saved()).appliedAt,undefined);
   await practice.locator('summary').click();await field.fill(marker);
   await p.locator('.jhReturn button').click();
   await p.locator('#jhCenter[open] [data-jh=level]').click();
   assert.equal(await field.inputValue(),'');
   await p.evaluate(k=>{
      localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)),paused:true}));
      window.dispatchEvent(new Event('focus'));
   },key);
   assert.equal(await primary.count(),0);
   await practice.getByText('Reprendre les liens',{exact:true}).click();
   await primary.waitFor();
   await p.evaluate(()=>{
     localStorage.setItem('second-brain-sync-meta-v52',JSON.stringify({userId:'different-account'}));
     window.dispatchEvent(new Event('secondbrain:auth-change'));
   });
   assert.equal(await primary.count(),0);
   await checkPrivate();
   console.log('PASS',prefix||'stable',width,'draft, isolation, planning, routine, review, task, confirmation, undo, pause.');
 }finally{await ctx.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{for(const prefix of ['','synapse-cloud-pilot/'])for(const width of [390,1280])await run(b,prefix,width)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
