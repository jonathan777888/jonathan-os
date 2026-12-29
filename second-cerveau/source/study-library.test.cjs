'use strict';
const assert=require('node:assert/strict');

module.exports=async function verifyLibrary({page,url,uid,title,saved,dialog,withArchive}){
  const search=page.locator('#scSearch'),results=page.locator('#scResults button');
  const current=page.locator('#scActiveTitle'),name=page.locator('#scName');
  const cards=page.locator('#a44cards .a44-card:visible');
  const ready=()=>page.locator('#scNew:enabled').waitFor();
  const open=async i=>{
    await page.locator('[data-open="'+i+'"]').click();
    await dialog.waitFor({state:'visible'});
    await dialog.locator('[data-tab="reponses"]').click();
  };
  const close=async()=>{
    await dialog.locator('[data-action="close"]').click();
    await dialog.waitFor({state:'hidden'});
  };
  const fields=()=>dialog.locator('textarea[data-a]').evaluateAll(nodes=>nodes.map(n=>n.value));
  const submit=async text=>{
    await name.fill(text);
    await page.locator('#scCreate button').click();
    await current.waitFor({state:'visible'});
    assert.equal(await current.textContent(),text);
    assert.equal(await cards.count(),20);
    assert.equal(await cards.locator('small').filter({hasText:/Reçu|Enregistré/}).count(),0);
  };
  const baseSnapshot=()=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage)
    .filter(([k])=>!k.startsWith('syn-jh-project-')).sort()));
  const initial=await baseSnapshot();
  // The previous editor test opened and saved the original record on close.
  // Validate its original content, then preserve even that exact save time.
  const beforeLegacy=await page.evaluate(()=>localStorage.getItem('syn-jehovah-ateliers-v1'));
  const old=JSON.parse(beforeLegacy);
  assert.ok(old[0].updatedAt);
  delete old[0].updatedAt;
  assert.deepEqual(old,JSON.parse(saved));
  await page.setViewportSize({width:320,height:740});
  await page.goto(url+'?from=centre');
  await ready();
  assert.equal(await cards.count(),20);
  assert.equal(await name.isVisible(),true);
  assert.equal(await page.locator('#scTopic').isVisible(),false);
  assert.equal(await page.locator('#scReview').isVisible(),false);
  assert.equal(await page.locator('#scExport').isVisible(),false);
  assert.equal(await page.locator('#a44cards').getByText(/Reçu|Enregistré/).count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await search.fill('DEMONSTRATION jardin');
  assert.equal(await results.count(),1);
  await results.click();
  await page.locator('#scTopicTitle').waitFor();
  assert.equal(await page.locator('#scTopicTitle').textContent(),title);
  assert.equal(await page.locator('#scQuestions .stUnit').count(),20);
  await page.locator('#scNew').click();
  await name.waitFor();
  assert.equal(await cards.count(),20);
  assert.equal(await page.locator('#scTopic').textContent(),'');
  // Clicking a method cannot write to a temporary or previous project.
  await page.locator('[data-open="0"]').click();
  assert.equal(await dialog.isVisible(),false);
  assert.ok(await name.evaluate(e=>e===document.activeElement));
  await name.fill('   ');
  await page.locator('#scCreate button').click();
  await page.locator('#scCreateError').waitFor();
  assert.equal(await baseSnapshot(),initial);
  await page.locator('#scNew').click();
  const first='Projet étang',second='Projet verger';
  await submit(first);
  await open(0);
  assert.deepEqual(await fields(),['','','','']);
  assert.equal(await dialog.locator('#a44topic').inputValue(),first);
  await dialog.locator('textarea[data-a="0"]').fill('Question 1\nQuel lieu ?\nRéponse 1\nÉtang A');
  await close();
  await page.locator('#scRead').click();
  assert.equal(await page.locator('#scQuestions .srQuestion p').textContent(),'Étang A');
  assert.equal(await page.locator('#scCornell').isVisible(),true);
  assert.equal(await page.locator('#scMindMap').isVisible(),true);
  await page.locator('#scNew').click();
  await submit(second);
  // The same twenty tools are fresh, including the recall and drawing tools.
  await page.setViewportSize({width:1280,height:800});
  for(let i=0;i<20;i++){
    await open(i);
    assert.deepEqual(await fields(),['','','',''],'empty method '+(i+1));
    assert.equal(await dialog.locator('#a44topic').inputValue(),second);
    if(!i)await dialog.locator('textarea[data-a="0"]').fill('Verger B');
    await close();
  }
  assert.equal(await baseSnapshot(),initial);
  withArchive();
  await page.reload();
  await ready();
  assert.equal(await cards.count(),20);
  await search.fill('jardin de demonstration');
  await results.waitFor({state:'visible'});
  assert.equal(await results.count(),1);
  await results.click();
  await page.locator('#scTopicTitle').waitFor();
  assert.equal(await page.locator('#scTopicTitle').textContent(),title);
  assert.doesNotMatch(await page.locator('#scQuestions').textContent(),/Étang A|Verger B/);
  // Local search is accent insensitive and the active editor must also change.
  for(const [word,t,value] of [['etang',first,'Étang A'],['verger',second,'Verger B']]){
    await search.fill(word);
    assert.equal(await results.count(),1);
    await results.click();
    await page.getByRole('heading',{name:t,exact:true}).waitFor();
    await open(0);
    assert.ok((await fields())[0].includes(value));
    await close();
  }
  await page.locator('#scNew').click();
  await submit(first);
  await open(0);
  assert.deepEqual(await fields(),['','','','']);
  await close();
  await search.fill('etang');
  assert.equal(await results.count(),2);
  assert.match(await results.first().textContent(),/Projet 2/);
  assert.match(await results.last().textContent(),/Projet 1/);
  await search.fill('Original');
  await results.click();
  await page.locator('#scTopicTitle').waitFor();
  assert.equal(await page.locator('#scTopicTitle').textContent(),'Original');
  assert.match(await page.locator('#scQuestions').textContent(),/ancienne réponse/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('syn-jehovah-ateliers-v1')),beforeLegacy);
  assert.equal(await baseSnapshot(),initial);
  await page.evaluate(uid=>{
    const other=uid.slice(0,-1)+'9';
    localStorage.setItem('syn-jh-project-info-v1:'+other+':other',JSON.stringify({title:'Invisible',created:new Date().toISOString()}));
  },uid);
  await search.fill('invisible');
  assert.equal(await results.count(),0);
  // Opening the index without typing must also join a series older than
  // the first forty deliveries. It must not create another project.
  await page.reload();
  await ready();
  await page.locator('#scShowAll').click();
  const archive=results.filter({hasText:title});
  await archive.waitFor({state:'visible'});
  assert.equal(await archive.count(),1);
  assert.equal(await results.filter({hasText:first}).count(),2);
  assert.equal(await results.filter({hasText:'Invisible'}).count(),0);
  assert.equal(await cards.count(),20);
  await page.locator('#scShowAll').click();
  assert.equal(await results.count(),0);
  console.log('Project library OK: search beyond 40 deliveries, one topic, all 20 blank methods, independent namesakes, reload, Cornell, map, legacy and account isolation.');
};
