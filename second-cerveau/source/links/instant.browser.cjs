'use strict';
// Run after building both targets. All network traffic stays in a test fixture.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const base=path.resolve(process.argv[2]||'public');
const keys=Object.keys(require('./core.js').chatChoices);
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
const run=async(browser,prefix,width)=>{
  const ctx=await browser.newContext({viewport:{width,height:855},timezoneId:'America/Toronto'});
  const problems=[];
  ctx.on('page',p=>p.on('pageerror',e=>problems.push(e.message.slice(0,120))));
  ctx.setDefaultTimeout(6000);
  await ctx.route('**/*',route=>{
    const u=new URL(route.request().url()),file=path.resolve(base,'.'+u.pathname);
    return u.host==='localhost'&&file.startsWith(base+path.sep)&&fs.statSync(file,{throwIfNoEntry:false})?.isFile()
      ?route.fulfill({path:file}):route.abort();
  });
  const home='http://localhost/'+prefix+'index.html#instant';
  const p=await ctx.newPage();
  await p.addInitScript(()=>{
    const user={id:'fixture-owner',email:'fixture@example.com',is_anonymous:false};
    const session={user};
    const now=Math.floor(Date.now()/1000)-60;
    const feed={enabled:true,topics:{work:now,water:now-2,experiment:now-3,other:now,plan:now-864000},
      changed_at:new Date(now*1000).toISOString(),checked_at:new Date().toISOString()};
    window.fixture={writes:[],backupWrite:false,feed,reads:0,fetches:0,channels:[],broadcasts:[],reflections:[
      {received:new Date().toISOString(),spoken:new Date(Date.now()-60000).toISOString(),body:'<em>Fiction privée</em>',effects:{
        learning:'[+] Exercice fictif',agri:'[-] Décision fictive',faith:'[+] [impact=3] Aucun score spirituel',
        psychology:'[0] [psychologie=2,confiance=5] Estimation fictive',career:'[0] [travail=1] Piste de test',
        kaizen:'[0] [discipline=4] Démarche fictive',review:'[0] [relations=3] Observation fictive'}},
      {received:new Date(Date.now()-100000).toISOString(),spoken:new Date(Date.now()-100000).toISOString(),body:'Ancienne fiction privée',effects:{ece:'Hypothèse fictive historique'}}
    ]};
    const send=BroadcastChannel.prototype.postMessage;
    BroadcastChannel.prototype.postMessage=function(packet){
      fixture.broadcasts.push(JSON.stringify(packet));return send.call(this,packet);
    };
    fixture.emit=(id=user.id)=>fixture.channels.at(-1).callback({new:{user_id:id,body:'Untrusted fixture payload'}});
    fixture.bump=()=>{feed.changed_at=new Date().toISOString();fixture.emit();fixture.emit()};
    window.supabase={createClient(url){
      localStorage.setItem('sb-'+new URL(url).hostname.split('.')[0]+'-auth-token',JSON.stringify(session));
      return {
        auth:{onAuthStateChange(cb){window.fixture.auth=cb},async getSession(){return {data:{session}}},async getUser(){return {data:{user}}}},
        channel(name){
          const sub={name,on(type,filter,callback){Object.assign(this,{type,filter,callback});return this},
            subscribe(state){this.state=state;queueMicrotask(()=>state('SUBSCRIBED'));return this}};
          fixture.channels.push(sub);return sub;
        },
        async removeChannel(sub){sub.closed=true;sub.state('CLOSED')},
        async rpc(name,args){
          if(name!=='welson_my_reflections')throw Error('RPC');
          fixture.reads++;
          const rows=fixture.reflections.filter(r=>!args.before_time||r.received<args.before_time).slice(0,10);
          return {data:structuredClone(rows)};
        },
        from(table){
          let mutation,owner;
          return {
            select(){return this},
            eq(k,v){if(k==='user_id')owner=v;return this},
            update(data){if(table!=='welson_chat_feed')window.fixture.backupWrite=true;mutation=data;return this},
            async maybeSingle(){
              if(owner!==user.id)return {error:new Error('account')};
              if(table==='second_brain_sync')return {data:{payload:{},updated_at:new Date().toISOString()}};
              if(table!=='welson_chat_feed')return {data:null};
              fixture.fetches++;
              if(fixture.hold){const data=structuredClone(feed);await fixture.hold;return {data}}
              if(mutation){
                const r=mutation.request;window.fixture.writes.push(r);
                if(Array.isArray(r))for(const k of r)feed.topics[k]=Math.floor(Date.now()/1000);
                else if(r==='clear')feed.topics={};
                else feed.enabled=r==='resume';
                feed.changed_at=new Date().toISOString();
              }
              return {data:structuredClone(feed)};
            }
          };
        }
      };
    }};
  });
  try{
    await p.goto(home);
    const card=p.locator('#welson-instant');
    await card.locator('[data-chat-topic=work]').waitFor();
    assert.equal(await card.locator('[data-chat-topic]').count(),3);
    assert.equal(await p.locator('#cloudConflictV52').isVisible(),true);
    assert.equal(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    const advice=await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,WelsonLinks.advice(k)?.hint])),keys);
    for(const k of keys)assert.equal(advice[k]?.via,'chat',k);
    assert.equal(advice.agri.kind,'water');assert.equal(advice.career.kind,'work');assert.equal(advice.ece.kind,'experiment');
    assert.equal(await p.evaluate(()=>fixture.writes.length),0);
    await card.locator('.chatSync[data-live=true]').waitFor();
    assert.deepEqual(await p.evaluate(()=>fixture.channels.map(c=>[c.type,c.filter])),[
      ['postgres_changes',{event:'UPDATE',schema:'public',table:'welson_chat_feed',filter:'user_id=eq.fixture-owner'}]
    ]);
    assert.equal(await p.evaluate(()=>fixture.reads),0);
    const journal=card.getByText('Mes réflexions privées · effets possibles',{exact:true});
    await journal.click();
    await card.getByText('Exercice fictif').waitFor();
    assert.equal(await card.locator('.impactTags span').count(),5);
    await card.getByText('Confiance en soi · 5/5',{exact:true}).waitFor();
    assert.doesNotMatch(await card.locator('.thought').first().innerText(),/psychologie=|confiance=|impact=/);
    assert.equal(await card.getByText('<em>Fiction privée</em>',{exact:true}).count(),1);
    await p.waitForTimeout(250);
    const count=await p.evaluate(()=>{fixture.emit('other-account');return fixture.fetches});
    await p.waitForTimeout(220);
    assert.equal(await p.evaluate(()=>fixture.fetches),count);
    // An event racing an older read must be replayed, not dropped.
    await p.evaluate(()=>{fixture.hold=new Promise(resolve=>{fixture.release=resolve})});
    await btn(card,'Actualiser').click();
    await p.waitForFunction(n=>fixture.fetches>n,count);
    await p.evaluate(()=>{
      fixture.reflections.unshift({received:new Date().toISOString(),spoken:null,body:'Pensée fictive en direct',
        effects:{learning:'[+] Heure inconnue',faith:'[0] Piste neutre'}});
      fixture.bump();
    });
    await p.waitForTimeout(200);
    await p.evaluate(()=>{fixture.hold=null;fixture.release()});
    await card.getByText('Pensée fictive en direct',{exact:true}).waitFor({timeout:3000});
    assert.equal(await card.locator('.thought').first().getByText('Piste neutre').count(),1);
    assert.doesNotMatch(await card.locator('.thought').first().innerText(),/Orientation favorable|Untrusted fixture payload|\[0\]/);
    assert.equal(await p.evaluate(()=>fixture.reads),2);
    assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await p.evaluate(()=>{fixture.channels.at(-1).state('CHANNEL_ERROR')});
    await card.getByText('Reconnexion en cours',{exact:true}).waitFor();
    await p.evaluate(()=>{fixture.channels.at(-1).state('SUBSCRIBED')});
    await card.locator('.chatSync[data-live=true]').waitFor();
    await journal.click();
    await card.getByText('Exercice fictif').waitFor({state:'detached'});
    assert.ok(!await p.evaluate(()=>JSON.stringify([localStorage,sessionStorage]).includes('Fiction privée')));
    await btn(card,'RPG · Niveaux d’influence').click();
    const rpg=p.locator('#welson-influence');
    await rpg.locator('[data-rpg-block=learning] [data-potential-rank="4"]').waitFor();
    assert.equal(await rpg.locator('[data-rpg-block=agri] [data-potential-rank="2"]').count(),1);
    assert.equal(await rpg.locator('[data-rpg-block=ece] [data-potential-rank="3"]').count(),1);
    assert.equal(await rpg.locator('[data-rpg-block=faith]').count(),0);
    assert.equal(await rpg.locator('[data-rpg-block] [data-potential-rank]').count(),19);
    const reach=rpg.locator('.impactPanel');
    assert.equal(await reach.locator('.impactRow').count(),5);
    await reach.locator('[data-domain=confiance][data-rank="5"]').click();
    assert.match(await rpg.locator('.rpgHero .rpgReach').innerText(),/Confiance en soi 5\/5/);
    assert.match(await rpg.locator('[data-rpg-block=review] .rpgReach').innerText(),/Relations humaines 3\/5/);
    assert.equal(await rpg.locator('[data-rpg-block=psychology] [data-potential-rank="3"]').count(),1);
    assert.ok(await reach.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    assert.equal(await rpg.locator('.practiceLandmark [aria-current=step]').innerText(),'Principe à méditer');
    assert.doesNotMatch(await rpg.locator('.practiceLandmark').innerText(),/\/5|XP/);
    assert.ok(!(await rpg.evaluate(e=>e.shadowRoot.textContent)).includes('Estimation fictive'));
    assert.match(await rpg.locator('.rpgHero').innerText(),/Éveil · 0 XP/);
    assert.ok(!(await rpg.evaluate(e=>e.shadowRoot.textContent)).includes('Fiction privée'));
    await rpg.locator('[data-rpg-block=learning]').click();
    await rpg.locator('.rpgPotential').getByText('Niv. 4 / 5',{exact:true}).waitFor();
    await p.evaluate(()=>{
      fixture.reflections[0].spoken=new Date(Date.now()-2000).toISOString();
      fixture.reflections[0].effects.learning='[-] Réorientation fictive';
      fixture.reflections[0].effects.career='[0] [travail=2] Autre effet fictif';
      fixture.bump();
    });
    await rpg.locator('[data-rpg-block=learning] [data-potential-rank="2"]').waitFor({timeout:3000});
    await reach.locator('[data-domain=travail][data-rank="2"]').waitFor();
    assert.equal(await reach.locator('.impactRow').count(),1);
    await reach.locator('select').selectOption('1');
    assert.equal(await reach.locator('.impactRow').count(),5);
    await reach.locator('select').selectOption('0');
    assert.equal(await reach.locator('.impactRow').count(),1);
    await p.evaluate(()=>{fixture.reflections[0].effects.learning='[+] Décision fictive'});
    await btn(rpg,'Actualiser l’influence').click();
    await rpg.locator('[data-rpg-block=learning] [data-potential-rank="4"]').waitFor();
    assert.match(await rpg.locator('.rpgHero').innerText(),/Éveil · 0 XP/);
    assert.ok(await rpg.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    // A live receipt can update reach and the meditation, never the decision level.
    await p.evaluate(()=>{
      fixture.reflections.unshift({spoken:null,received:new Date(Date.now()-50).toISOString(),body:'Échantillon sans date',
        effects:{faith:'[0] [direct] [repere=motive] Méditation fictive',review:'[0] [direct] [relations=2] Hypothèse fictive'}});
      fixture.bump();
    });
    await reach.locator('[data-domain=relations][data-rank="2"]').waitFor({timeout:3000});
    assert.match(await reach.innerText(),/Heure de réception/);
    assert.match(await rpg.locator('.practiceLandmark').innerText(),/Galates 1:10/);
    assert.doesNotMatch(await rpg.locator('.practiceLandmark').innerText(),/XP|\/5|fictive/);
    assert.equal(await rpg.locator('[data-rpg-block=review] [data-potential-rank="3"]').count(),1);
    assert.equal(await rpg.locator('[data-rpg-block=learning] [data-potential-rank="4"]').count(),1);
    await p.evaluate(()=>{fixture.reflections.shift();fixture.bump()});
    await reach.locator('[data-domain=travail][data-rank="2"]').waitFor();
    await btn(rpg,'Voir mes réflexions privées').click();
    await p.evaluate(()=>{
      for(let i=0;i<9;i++)fixture.reflections.push({received:new Date(Date.now()-200000-i*1000).toISOString(),
        spoken:null,body:'Archive fictive '+i,effects:{learning:'[0] Ancienne hypothèse'}});
    });
    await journal.click();
    await btn(card,'Plus anciennes').click();
    await card.getByText('Archive fictive 8',{exact:true}).waitFor();
    await p.evaluate(()=>fixture.bump());
    await btn(card,'Voir les plus récentes').waitFor({timeout:3000});
    assert.ok(await card.getByText('Archive fictive 8',{exact:true}).isVisible());
    await btn(card,'Voir les plus récentes').click();
    await card.getByText('Pensée fictive en direct',{exact:true}).waitFor();
    await journal.click();
    const show=card.getByText('Voir les suggestions par activité',{exact:true});
    await show.click();
    await card.locator('[data-destination]').nth(19).waitFor({state:'attached'});
    assert.equal(await card.locator('[data-destination]').count(),20);
    await show.click();
    await card.locator('textarea').fill('Puis-je dire non avec bienveillance ?');
    await card.locator('.draftVerse').getByText(/2 Corinthiens 9:7/).waitFor();
    assert.equal(await p.evaluate(()=>fixture.writes.length),0);
    assert.equal(await card.locator('[data-topic=kindness]').count(),1);
    await card.locator('textarea').fill('mot de passe TEST 456');
    assert.equal(await card.locator('[data-topic]').count(),0);
    assert.equal(await card.locator('.draftVerse').innerText(),'');
    await card.locator('textarea').fill('Mon budget est serré. Essai privé 6532.');
    await card.locator('[data-topic=cost]').waitFor();
    assert.match(await card.locator('.topicReach').innerText(),/Portée 4\/5/);
    assert.equal(await p.evaluate(()=>fixture.writes.length),0);
    await btn(card,'Appliquer les thèmes').click();
    await card.locator('[data-chat-topic=cost]').waitFor();
    assert.equal(await card.locator('textarea').inputValue(),'');
    assert.equal(await p.evaluate(()=>WelsonLinks.advice('finance').hint.kind),'cost');
    await btn(card,'RPG · Niveaux d’influence').click();
    await rpg.locator('.topicReach').getByText(/Portée 4\/5/).waitFor();
    assert.equal(await rpg.locator('[data-rpg-block] .topicFlag').count(),4);
    assert.ok(!await p.evaluate(()=>JSON.stringify([localStorage,sessionStorage,fixture.broadcasts]).includes('6532')));
    await btn(rpg,'Voir mes réflexions privées').click();
    const sample=(role,text,parent=null)=>({parent,message:{author:{role},content:{content_type:'text',parts:[text]}}});
    const json=[{current_node:'b',mapping:{a:sample('user','J’ai une ferme.'),b:sample('assistant','Patience','a'),c:sample('user','Je suis bloqué.')}}];
    await card.locator('input[type=file]').setInputFiles({name:'conversations.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(json))});
    await card.locator('[data-topic=crop]').waitFor();
    assert.equal(await card.locator('[data-topic]').count(),1);
    assert.equal(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    await btn(card,'Appliquer les thèmes').click();
    await card.locator('[data-chat-topic=crop]').waitFor();
    assert.deepEqual(await p.evaluate(()=>fixture.writes),[['cost'],['crop']]);
    assert.equal(await p.evaluate(()=>JSON.stringify([localStorage,sessionStorage]).includes('6532')),false);
    await btn(card,'Suspendre les thèmes').click();
    await btn(card,'Reprendre les thèmes').waitFor();
    assert.ok(await p.evaluate(()=>fixture.channels.every(c=>c.closed)));
    assert.equal(await p.evaluate(()=>WelsonLinks.advice('agri')),null);
    await btn(card,'RPG · Niveaux d’influence').click();
    assert.equal(await rpg.locator('[data-potential-rank]').count(),0);
    assert.equal(await rpg.locator('.impactRow,.rpgReach').count(),0);
    await btn(rpg,'Voir mes réflexions privées').click();
    await btn(card,'Reprendre les thèmes').click();
    await card.locator('[data-chat-topic=crop]').waitFor();
    await card.locator('.chatSync[data-live=true]').waitFor();
    p.once('dialog',d=>d.accept());await btn(card,'Effacer les thèmes').click();
    await card.locator('[data-chat-topic=work]').waitFor({state:'detached'});
    assert.equal(await p.evaluate(()=>fixture.backupWrite),false);
    assert.equal(await p.locator('#cloudConflictV52').isVisible(),true);
    await p.evaluate(()=>{fixture.feed.topics={learn:Math.floor(Date.now()/1000)-10}});
    await btn(card,'Actualiser').click();await card.locator('[data-chat-topic=learn]').waitFor();
    await journal.click();await card.getByText('Pensée fictive en direct',{exact:true}).waitFor();
    await p.evaluate(()=>{fixture.auth('SIGNED_OUT',null);fixture.emit()});
    await card.getByText('Pensée fictive en direct',{exact:true}).waitFor({state:'detached'});
    assert.ok(await p.evaluate(()=>fixture.channels.every(c=>c.closed)));
    assert.equal(await card.locator('[data-chat-topic]').count(),0);
    assert.equal(await p.evaluate(()=>WelsonLinks.advice('learning')),null);
    assert.equal(await rpg.locator('[data-potential-rank]').count(),0);
    assert.equal(await rpg.locator('.impactRow,.rpgReach').count(),0);
    assert.ok(!await p.evaluate(()=>/Fiction privée|Pensée fictive en direct|Piste neutre|Untrusted fixture payload|confiance=|Estimation fictive|psychologie=/.test(JSON.stringify([localStorage,sessionStorage,fixture.broadcasts]))));
    assert.deepEqual(problems,[]);
    console.log('PASS',prefix||'stable',width,'20 activities, live journal, pagination, levels, isolation, conflict, pause, import, expiry.');
  }catch(e){
    console.log('Errors',problems,await p.locator('#welson-instant').count(),(await p.locator('#welson-instant').allInnerTexts()).join('').slice(0,350));
    throw e;
  }finally{await ctx.close()}
};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{for(const path of ['','synapse-cloud-pilot/'])for(const w of [390,1280])await run(b,path,w)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
