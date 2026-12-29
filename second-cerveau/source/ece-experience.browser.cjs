// Run with Playwright after building both versions: node second-cerveau/source/ece-experience.browser.cjs public
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const root=path.resolve(process.argv[2]||'public'),errors=[];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const context=await browser.newContext();
  await context.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.host!=='localhost'||!/^\/(synapse-cloud-pilot\/)?(pro-ece\.html|ece-(program|experience)\.js)$/.test(url.pathname))return route.abort();
   return route.fulfill({path:path.join(root,url.pathname)});
  });
  const page=await context.newPage();
  page.setDefaultTimeout(4000);context.on('weberror',e=>errors.push(e.error().message));
  const click=s=>page.click(s),fill=(s,v)=>page.fill('#xp-'+s,v);
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow at '+page.url());
  let backup;
  for(const base of ['','/synapse-cloud-pilot']){
   const url='http://localhost'+base+'/pro-ece.html';
   await page.setViewportSize({width:base?360:1280,height:820});
   await page.goto(url);await click('nav [href="#experience"]');
   await page.waitForSelector('[href="#experience-new"]');await fits();
   assert.equal(await page.locator('#xp-list article').count(),0);
   if(process.env.CAPTURE)await page.screenshot({path:base?'mobile.png':'home.png'});
   await click('[href="#experience-new"]');
   await fill('title','Capteur <img src=x>');await fill('author','Test local');await fill('problem','Mesure instable');
   await fits();await click('#xp-next');await fill('work','Diagnostic personnel');await fill('ai','Relecture');
   await click('#xp-add');await page.fill('[data-key=minutes]','90');await click('#xp-preview');
   assert.match(await page.innerText('#xp-save'),/séances/);
   await page.fill('[data-key=task]','Étalonnage');assert.equal(await page.innerText('#xp-hours'),'1 h 30');await fits();
   await click('#xp-next');await fill('proof','https://example.org/test\njavascript:alert(1)');await fill('result','12 mesures');
   await click('#xp-next');await fill('reviewer','Test');await fill('feedback','Mesures examinées');
   assert.match(await page.innerText('#xp-validation'),/incomplet/);
   await fill('reference','TEST-01');await fill('reviewed','2025-01-20');
   assert.match(await page.innerText('#xp-validation'),/déclaration/);
   await page.reload();assert.equal(await page.inputValue('#xp-title'),'Capteur <img src=x>');
   await click('#xp-preview');await fits();
   assert.equal(await page.locator('.xp-paper img').count(),0);assert.equal(await page.locator('.xp-paper a').count(),1);
   for(const s of ['1 h 30','12 mesures','TEST-01','Diagnostic personnel','Relecture','Projet personnel'])assert.ok((await page.textContent('.xp-paper')).includes(s),s);
   await page.emulateMedia({media:'print'});assert.ok(!await page.isVisible('header'));assert.ok(!await page.isVisible('#xp-print'));
   const pdf=await page.pdf({format:'A4'});assert.ok(pdf.length>5000);
   if(process.env.CAPTURE)fs.writeFileSync(base?'pilot.pdf':'stable.pdf',pdf);
   await page.emulateMedia({media:'screen'});await click('#xp-back');
   if(!base){
    const [file]=await Promise.all([page.waitForEvent('download'),click('#xp-json')]);
    backup=fs.readFileSync(await file.path());assert.equal(JSON.parse(backup).project.result,'12 mesures');
   }
   await click('nav [href="#experience"]');await fill('filter','capteur');assert.equal(await page.locator('#xp-list article').count(),1);
   if(base){
    await page.setInputFiles('#xp-file',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
    await page.waitForFunction(()=>document.querySelector('#xp-info').textContent.includes('invalide'));
    page.once('dialog',d=>d.accept());
    await page.setInputFiles('#xp-file',{name:'Test.json',mimeType:'application/json',buffer:backup});
    await page.waitForSelector('#xp-title');
    assert.equal(await page.inputValue('#xp-result'),'12 mesures');
    await click('nav [href="#experience"]');
    // A same-page hash navigation dispatches hashchange after the click resolves.
    await page.waitForSelector('#xp-list article');
    assert.equal(await page.locator('#xp-list article').count(),2);
    await click('#xp-list article a');page.once('dialog',d=>d.accept());await click('#xp-delete');await page.waitForSelector('#xp-list article');
    assert.equal(await page.locator('#xp-list article').count(),1);
   }
   await click('nav [href="#farm"]');await click('[href="#experience-farm"]');
   assert.equal(await page.inputValue('#xp-type'),'Simulation pédagogique');assert.match(await page.inputValue('#xp-result'),/4500 L/);
   await click('nav [href="#metiers"]');await click('#list summary');await click('[href="#experience-metier-0"]');
   assert.equal(await page.inputValue('#xp-job'),'Electrical Software Support Specialist');
   await page.goto(url+'#experience');await click('#xp-list article a');
   await page.waitForSelector('#xp-title');const second=await context.newPage();await second.goto(page.url());
   await fill('title','Modifié');await second.fill('#xp-title','Conflit');
   assert.match(await second.innerText('#xp-save'),/autre onglet/);await second.close();
   await page.reload();assert.equal(await page.inputValue('#xp-title'),'Modifié');
   console.log(base||'stable','OK: session, report, PDF, storage isolation, Smart Farm, role and conflict protection');
   if(base)console.log('JSON transfer, malformed file and deletion OK');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
