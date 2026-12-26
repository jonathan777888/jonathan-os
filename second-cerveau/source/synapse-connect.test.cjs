'use strict';
const assert=require('node:assert/strict');
module.exports=async function verify(browser,url){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(8500);
  const errors=[],reads=[];
  page.on('pageerror',e=>errors.push(e.message));
  const uid='00000000-0000-4000-8000-000000000003';
  const delivery='00000000-0000-4000-8000-000000000004';
  const saved=JSON.stringify({0:{topic:'Original',answers:['ancienne réponse','b','c','d'],interactiveV44:{assistantDraft:{topic:'ancien corrigé',answers:['test']}}},6:{topic:'Image',answers:['a','b','c','d'],interactiveV44:{paths:[[[1,2],[3,4]]]}}});
  const pack={format:'synapse-biblical-workshops-v1',topic:'Étude de test',workshops:{}};
  for(let i=0;i<20;i++)pack.workshops[i]={topic:pack.topic,answers:['reçu '+i,'détail','référence','exemple'],interactiveV44:{}};
  pack.workshops[5].interactiveV44={nodes:[{id:'n0',x:50,y:55,label:'Centre'},{id:'n1',x:18,y:20,label:'Exemple'}],edges:[{from:'n0',to:'n1',label:'lien'}]};
  pack.workshops[1].interactiveV44={cards:[{id:'sample',q:'Question',a:'Modèle',source:'Test',family:'Étude',age:'new'}]};
  await page.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.hostname==='127.0.0.1')return route.continue();
    const headers={'access-control-allow-origin':new URL(url).origin,'access-control-allow-methods':'GET, OPTIONS','access-control-allow-headers':'authorization, apikey'};
    if(req.method()==='OPTIONS')return route.fulfill({headers,status:204});
    if(req.method()!=='GET'||req.headers().authorization!=='Bearer TESTONLY'||req.postData())return route.abort();
    if(u.pathname==='/auth/v1/user')return route.fulfill({json:{id:uid,is_anonymous:false},headers});
    if(u.pathname==='/rest/v1/synapse_connect_studies'){
      reads.push(u.searchParams.get('user_id'));
      return route.fulfill({headers,json:[
        {delivery_id:delivery,created_at:'2026-01-01',user_id:uid,pack},
        {delivery_id:'00000000-0000-4000-8000-000000000005',user_id:'other',pack}
      ]});
    }
    return route.abort();
  });
  try{
    await page.goto(url);
    await page.locator('#atelierV44').waitFor();
    await page.evaluate(({uid,saved})=>{
      const ref=new URL(document.querySelector('meta[name=jh-auth]').content).hostname.split('.')[0];
      localStorage.setItem('syn-jehovah-ateliers-v1',saved);
      localStorage.setItem('second-brain-method-workspaces-v35','{"tech":"private"}');
      localStorage.setItem('sb-'+ref+'-auth-token',JSON.stringify({access_token:'TESTONLY',user:{id:uid}}));
    },{uid,saved});
    await page.reload();
    await page.locator('#scReturn:visible').waitFor();
    assert.equal(await page.locator('#scCollection option').count(),2);
    assert.equal(await page.locator('#a44cards article small').filter({hasText:'Reçu'}).count(),20);
    assert.equal(await page.locator('#scCollection').inputValue(),delivery);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const dialog=page.locator('#methodStudioV44');
    const open=async i=>page.locator('[data-open="'+i+'"]').click();
    const close=async()=>dialog.locator('[data-action=close]').click();
    await open(0);
    const input=dialog.locator('textarea[data-a="0"]');
    assert.equal(await input.inputValue(),'reçu 0');
    await input.fill('ma modification');
    await close();
    await open(5);assert.equal(await dialog.locator('[data-node]').count(),2);await close();
    await open(1);await dialog.locator('[data-action=start]').click();
    assert.equal(await dialog.locator('.a44-flash h3').textContent(),'Question');await close();
    assert.equal(await page.evaluate(()=>localStorage.getItem('second-brain-sync-meta-v52')),null);
    await page.evaluate(uid=>localStorage.setItem('second-brain-sync-meta-v52',JSON.stringify({userId:uid})),uid);
    await page.reload();await page.locator('#scReturn:visible').waitFor();
    await open(0);assert.equal(await input.inputValue(),'ma modification');await close();
    assert.equal(await page.evaluate(()=>localStorage.getItem('syn-jehovah-ateliers-v1')),saved);
    assert.equal(await page.evaluate(()=>localStorage.getItem('second-brain-method-workspaces-v35')),'{"tech":"private"}');
    assert.deepEqual(reads,['eq.'+uid,'eq.'+uid]);
    await page.locator('#scReturn').click();
    await page.locator('#scReturn').waitFor({state:'hidden'});
    await open(0);assert.equal(await input.inputValue(),'ancienne réponse');
    assert.deepEqual(errors,[]);
    console.log('Synapse Connect OK: 20 authenticated workshops, scoped edits, reload, cards, map, original answers and drawings retained.');
  }finally{await page.close()}
};
