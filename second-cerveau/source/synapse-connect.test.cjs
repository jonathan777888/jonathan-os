'use strict';
const assert=require('node:assert/strict');
module.exports=async function verify(browser,url){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(8500);
  const errors=[],reads=[];
  let feed;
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
      const offset=Number(u.searchParams.get('offset')||0);
      return route.fulfill({headers,json:feed?.slice(offset,offset+40)||[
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
    // The explicit received-workshop route keeps the original editor flow.
    await page.goto(url+'?vue=recus');
    await page.locator('#scReturn:visible').waitFor();
    assert.equal(await page.locator('#scCollection option').count(),2);
    assert.equal(await page.locator('#scMethod option').count(),20);
    assert.equal(await page.locator('#scCount').innerText(),'20 / 20 méthodes');
    await page.locator('#scMethod').selectOption('18');
    assert.match(await page.locator('#scThread').innerText(),/reçu 18/);
    await page.locator('#scNext').click();
    assert.equal(await page.locator('#scMethod').inputValue(),'19');
    assert.equal(await page.locator('#scNext').isDisabled(),true);
    await page.locator('#scMethod').selectOption('0');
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
    await close();
    await reviewTests();
    assert.deepEqual(errors,[]);
    console.log('Synapse Connect OK: 20 authenticated workshops, scoped edits, reload, cards, map, original answers and drawings retained.');
  }finally{await page.close()}

  async function reviewTests(){
    const id=n=>'00000000-0111-4000-8000-'+String(n).padStart(12,'0');
    const row=(n,i,topic,answers)=>({delivery_id:id(n),user_id:uid,created_at:'2026-01-02',
      pack:{format:pack.format,topic,workshops:{[i]:{topic,answers}}}});
    const questions='Questions d’origine · Lecture de test';
    const note=row(30,17,questions,[
      'Envoi lié '+id(18),'Question 1\nQue lis-tu ?',
      'Question 2\nQuelle idée ?\nQuestion 3 (phrase 2)\nEt ensuite ?\nQuestion 3 (relance)\nUn exemple ?',''
    ]);
    const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
    const source=row(18,17,'Atelier 18 — Un seul thème',[
      'Texte. Luc 1:1.','Mon observation','Idée A. Idée B.','Une note <img src=x>']);
    const wrongAccount={...row(31,17,questions,['Envoi lié '+id(18)+'\nQuestion 1\nIntrus ?','','','']),user_id:'other'};
    const standalone=row(19,18,'Atelier 19 — La lecture',['Que lire ?','Une page','Après lecture','Vérifier le contexte']);
    const tagged=row(20,19,'Atelier 20 — Synthèse',[
      'Question 1\nComment ?\nRéponse 1\nAvec soin.\n\nQuestion 2\nPourquoi ?\nRéponse 2\nPour apprendre.',
      'Références bibliques\nLuc 1:1','Précision\nNote distincte','Conclusion proposée\nRelire demain.'
    ]);
    const old=row(25,17,'Autre étude',['Autre série','','','']);
    feed=[wrongAccount,note,note,tagged,standalone,source,source,old];
    await page.reload();
    await page.locator('#scReview:visible').waitFor();
    const thread=page.locator('#scThread');
    const select=page.locator('#scCollection');
    assert.equal(await select.inputValue(),id(20));
    assert.equal(await select.locator('option').count(),5);
    assert.equal(await page.locator('#scCount').innerText(),'3 / 20 méthodes');
    assert.equal(await page.locator('#scSubject').innerText(),'Synthèse');
    assert.deepEqual(await thread.locator('.srQuestion h4').allTextContents(),['Comment ?','Pourquoi ?']);
    assert.deepEqual(await thread.locator('.srQuestion p').allTextContents(),['Avec soin.','Pour apprendre.']);
    assert.equal(await thread.locator('.srReferences p').textContent(),'Luc 1:1');
    assert.equal(await thread.locator('.srEnd p').textContent(),'Relire demain.');
    await page.locator('#scPrevious').click();
    await thread.getByText('Une page',{exact:true}).waitFor();
    assert.equal(await thread.locator('.srQuestion h4').textContent(),'Que lire ?');
    assert.equal(await thread.locator('.srQuestion p').textContent(),'Une page');
    await select.selectOption(id(18));
    await thread.getByText('Que lis-tu ?',{exact:true}).waitFor();
    assert.equal(await page.locator('#scSubject').innerText(),'Un seul thème');
    assert.equal(await thread.locator('.srQuestion').count(),3);
    assert.deepEqual(await thread.locator('.srQuestion p').allTextContents(),['Mon observation','Idée A.','Idée B.']);
    assert.equal(await thread.locator('img').count(),0);
    assert.match(await thread.innerText(),/Une note <img src=x>/);
    assert.doesNotMatch(await thread.innerText(),/Intrus/);
    await page.setViewportSize({width:320,height:720});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator('#scRefresh').click();
    await page.locator('#scRefresh:enabled').waitFor();
    assert.equal(await select.inputValue(),id(18));
    assert.equal(await thread.locator('.srQuestion').count(),3);
    await page.locator('#scNext').click();
    await thread.getByText('Autre série',{exact:true}).waitFor();
    assert.equal(await thread.locator('.srQuestion').count(),0);
    assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),before);
    await page.setViewportSize({width:1280,height:800});
    await page.locator('#scPrevious').click();
    await thread.getByText('Que lis-tu ?',{exact:true}).waitFor();
    await page.locator('#scEdit').click();
    const studio=page.locator('#methodStudioV44');
    await studio.locator('[data-tab="reponses"]').click();
    assert.equal(await studio.locator('[data-a="2"]').inputValue(),'Idée A. Idée B.');
    await studio.locator('[data-action=close]').click();
    await page.locator('#scReturn').click();
    await page.locator('#scReview').waitFor({state:'hidden'});
    assert.equal(await thread.textContent(),'');
    // An older delivery must still be reachable and match its own question set.
    const separate=row(86,1,'Mémoire',['Q2 : Quand ?\nQ1 : Où ?','R1 : Ici\nR2 : Hier','','']);
    feed=[note,separate,...Array.from({length:38},(_,k)=>row(100+k,k%16,'Exemple '+k,['Note','','',''])),source];
    await page.reload();
    await page.locator('#scReview:visible').waitFor();
    assert.deepEqual(await thread.locator('.srQuestion h4').allTextContents(),['Où ?','Quand ?']);
    assert.deepEqual(await thread.locator('.srQuestion p').allTextContents(),['Ici','Hier']);
    await page.locator('#scOlder').click();
    await page.locator('#scOlder').waitFor({state:'hidden'});
    assert.equal(await select.inputValue(),id(86));
    await select.selectOption(id(18));
    await thread.getByText('Que lis-tu ?',{exact:true}).waitFor();
    assert.equal(await thread.locator('.srQuestion').count(),3);
    assert.equal(await page.locator('#scExercises').getAttribute('aria-expanded'),'false');
    await page.locator('#scExercises').click();
    assert.equal(await page.locator('#a44cards').isVisible(),true);
    console.log('Study review OK: linked questions, notes, order, multiple studies, isolated edits, safe text and read-only navigation.');

    // Twenty distinct, synthetic receipts. Some have structured questions,
    // others just notes, and the last group has one prompt-only supplement.
    // Closing the editor above saved its own scoped copy. It must survive
    // opening, filtering, refreshing and leaving the combined reader.
    const beforeTopic=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
    assert.ok(beforeTopic.includes('syn-jh-connect-v1:'+uid+':'+id(18)));
    const title='Le jardin de démonstration';
    const originals=Array.from({length:20},(_,i)=>{
      const fields=['Question 1\nExemple '+(i+1)+' ?\nRéponse 1\nChoix '+(i+1),'','',''];
      if(i===0)fields[1]=title;
      if(i===5)fields.splice(0,4,'La terre','Deux exemples','Même sol','Un sol vivant.');
      if(i===12)fields.splice(0,4,'Observer','Croissance','Synthèse du jardin.','Retenir');
      if(i>=14)fields.splice(0,4,'Choix '+(i+1),'','Note '+(i+1),'');
      const record=row(300+i,i,'Atelier '+(i+1)+' — Exemple de terrain '+(i+1),fields);
      record.created_at=new Date(Date.UTC(2026,0,3,1,5*i)).toISOString();
      return record;
    });
    const prompts=row(340,14,'Questions d’origine · '+title+' · Ateliers 15 à 20',[]);
    for(let i=14;i<20;i++)prompts.pack.workshops[i]={
      answers:['Envoi lié '+id(300+i)+'\nQuestion 1\nExemple '+(i+1)+' ?','','','']
    };
    const card=originals[1].pack.workshops[1];
    card.interactiveV44={cards:[{q:'Exemple 2 ?',a:'Choix 2'},{q:'Rappel ?',a:'Une fleur'}],bibleReferences:'Luc 1:1'};
    originals[7].pack.workshops[7].answers[1]='<img src=x>'+('x'.repeat(500));
    feed=[wrongAccount,prompts,...originals.slice().reverse(),old];
    await page.setViewportSize({width:320,height:740});
    await page.reload();
    const topic=page.locator('#scTopic');
    await topic.waitFor({state:'visible'});
    assert.equal(await topic.locator('h2').textContent(),title);
    assert.equal(await select.isVisible(),false);
    assert.equal(await page.locator('#atelierV44').isVisible(),false);
    assert.deepEqual(await topic.locator(':scope > section').evaluateAll(nodes=>nodes.map(n=>n.id)),['scQuestions','scCornell','scMindMap']);
    const threadAll=topic.locator('#scQuestions');
    assert.equal(await threadAll.locator('.stUnit').count(),20);
    assert.equal(await threadAll.locator('details').count(),2);
    assert.equal(await threadAll.locator('.srQuestion').count(),19);
    assert.deepEqual(await threadAll.locator('.srQuestion .srKicker:first-child').allTextContents(),Array.from({length:19},(_,i)=>'Question '+(i+1)));
    assert.equal(await threadAll.locator('.srQuestion p').last().textContent(),'Choix 20');
    assert.equal(await threadAll.locator('.srQuestion p').first().textContent(),'Choix 1');
    assert.match(await threadAll.textContent(),/Réponse de référence/);
    assert.doesNotMatch(await threadAll.textContent(),/Autre série|Intrus/);
    assert.equal(await topic.locator('img').count(),0);
    assert.equal(await topic.locator('#scCornell tbody tr').count(),20);
    assert.match(await topic.locator('.stSummary').textContent(),/Synthèse du jardin/);
    assert.match(await topic.locator('#scCornell tbody').textContent(),/Luc 1:1/);
    await topic.locator('#scRecall').click();
    assert.equal(await topic.locator('#scCornell tbody td').first().isVisible(),false);
    assert.equal(await topic.locator('#scCornell tbody th').first().isVisible(),true);
    assert.equal(await topic.locator('.stSummary').isVisible(),false);
    await topic.locator('#scRecall').click();
    assert.equal(await topic.locator('#scCornell tbody td').first().isVisible(),true);
    assert.equal(await topic.locator('#scMindMap .stRoot').textContent(),title);
    assert.equal(await topic.locator('#scMindMap li').count(),20);
    await topic.locator('#scMindMap button').filter({hasText:'Atelier 6'}).click();
    assert.equal(await threadAll.locator('details').first().evaluate(el=>el.open),true);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.setViewportSize({width:1280,height:800});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await topic.locator('.stPicker summary').click();
    await topic.locator('.stPicker input').first().uncheck();
    await topic.locator('.stPicker button').click();
    assert.equal(await threadAll.locator('.stUnit').count(),19);
    await page.locator('#scRefresh').click();
    await page.locator('#scRefresh:enabled').waitFor();
    assert.equal(await threadAll.locator('.stUnit').count(),19);
    await page.locator('#scRead').click();
    assert.equal(await topic.textContent(),'');
    assert.equal(await select.inputValue(),id(314));
    assert.equal(await thread.locator('.srQuestion p').textContent(),'Choix 15');
    await select.selectOption(id(300));
    await thread.getByText('Choix 1',{exact:true}).waitFor();
    await page.locator('#scRead').click();
    assert.equal(await threadAll.locator('.stUnit').count(),20);
    assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),beforeTopic);
    // Do not infer a missing workshop from a different subject or prior run.
    feed=feed.filter(r=>r.delivery_id!==id(307));
    await page.goto(url+'?vue=sujet');
    await topic.waitFor({state:'visible'});
    assert.equal(await threadAll.locator('.stUnit').count(),6);
    assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),beforeTopic);
    assert.doesNotMatch(await threadAll.textContent(),/Choix 1\b/);
    console.log('Unified subject OK: ordered thread, Cornell recall, final map, safe text, grouping, navigation, mobile and desktop.');

    feed=[wrongAccount,prompts,...originals.slice().reverse(),old];
    await require('./study-library.test.cjs')({
      page,url,uid,title,saved,dialog:studio,
      withArchive(){
        feed=[...Array.from({length:40},(_,k)=>row(600+k,k%20,'Archives '+k,['Note','','',''])),...feed];
      }
    });
  }
};
