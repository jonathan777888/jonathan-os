'use strict';
const assert=require('node:assert/strict');
const {scopes,events,aims,decode,empty,record,choose,suggest,day,routine,effects,feedback,practiceDays,taskKey}=require('./core.js');
const t=new Date(2026,0,14,12).getTime();
const start=empty();
assert.equal(suggest(start,'tasks',t),null);
for(const key of Object.keys(aims)){
  const prefs=choose(start,key,t);
  for(const view of Object.keys(scopes)){
    const a=suggest(prefs,view,t);
    assert.ok(a.tip.length>10&&a.aim===aims[key][0]);
  }
  assert.deepEqual(choose(prefs,'',t),start);
}
assert.equal(record(start,'other','free text',t),start);
assert.equal(record(start,'private note','memo',t),start);
assert.equal(choose(start,'__proto__',t),start);
const scheduled={...choose(start,'patience',t),anchor:'lunch'};
assert.match(routine(scheduled),/Après le dîner/);
assert.deepEqual(choose(scheduled,'',t),start);
assert.equal(routine({...scheduled,paused:true}),'');
assert.throws(()=>decode(JSON.stringify({...scheduled,anchor:'unknown'})));
let s=record(choose(start,'patience',t),'ece','skill',t);
assert.match(suggest(s,'agri',t).tip,/mesure agricole/);
assert.match(suggest(s,'agri',t).tip,/deux observations/);
assert.ok(suggest(s,'new module',t).tip);
assert.equal(record(s,'ece','skill',t+10),s);
s=record(s,'farm','limit',t+20);
assert.match(suggest(s,'agri',t+20).tip,/réserve/);
s=record(s,'farm','farm',t+30);
assert.ok(!s.log.some(e=>e.kind==='limit'));
s=record(s,'tasks','planned',t+40);
s=record(s,'psychology','load',t+50);
assert.equal(s.log[0].from,'personal');
assert.equal(suggest(s,'schedule',t+50).conflict,true);
assert.equal(suggest(s,'ece',t+50).minutes,2);
assert.equal(suggest(s,'ece',t+4*86400000).cause,undefined);
const paused={...s,paused:true};
assert.equal(suggest(paused,'agri',t+100),null);
assert.equal(record(paused,'tasks','finished'),paused);
assert.deepEqual(decode(JSON.stringify(s)),s);
assert.throws(()=>decode('not json'));
assert.throws(()=>decode('{"version":1,"log":[]}'));
assert.throws(()=>decode(JSON.stringify({...s,log:[{from:'tasks',kind:'free text',at:1}]})));
for(const key of Object.keys(scopes)){
  for(const k of Object.keys(events)){
    if(k==='aim')continue;
    const next=record(start,key,k,t);
    for(const dest of Object.keys(scopes))assert.ok(suggest(next,dest,t).tip);
    s=record(s,key,k,t+80);
  }
}
assert.equal(s.log.length,60);
assert.ok(s.log.every(e=>day(e.at)===day(t)));
const review=record(scheduled,'faith','review',t+1);
assert.deepEqual(effects(review,'faith',t+2).slice(0,2).map(x=>x.key),['tasks','schedule']);
assert.match(suggest(review,'career',t+1).tip,/horaires/);
const success=record(review,'ece','skill',t+3);
assert.equal(effects(success,'ece',t+4)[0].key,'agri');
for(const signal of Object.keys(events)){
  const current=record(success,'agri',signal,t+4);
  const list=effects(current,'agri',t+5);
  assert.equal(new Set(list.map(x=>x.key)).size,list.length);
  assert.ok(!list.some(x=>x.key==='agri'));
  for(const x of list)assert.equal(x.action,suggest(current,x.key,t+5).action);
}
const pressure=record(success,'tasks','load',t+5);
assert.ok(effects(pressure,'tasks',t+6).every(x=>suggest(pressure,x.key,t+6).minutes===2));
assert.deepEqual(effects({...pressure,paused:true},'tasks',t+6),[]);
const acted=record(pressure,'tasks','acted',t+7);
assert.equal(feedback(acted,'tasks',t+8),'acted');
assert.equal(feedback(record(acted,'tasks','helped',t+9),'tasks',t+10),'helped');
assert.equal(feedback(choose(acted,'honesty',t+11),'tasks',t+12),'');
assert.equal(feedback(record(acted,'ece','skill',t+11),'tasks',t+12),'');
const days=Array.from({length:10},(_,i)=>({from:'tasks',kind:'acted',at:new Date(2026,0,15-i,15).getTime()}));
assert.equal(practiceDays({...start,log:days},new Date(2026,0,14,17).getTime()),7);
assert.equal(taskKey(" L’essai  DE demain. "),taskKey("l'essai de demain"));
assert.notEqual(taskKey('Essai 1'),taskKey('Essai 2'));
assert.equal(suggest(record(start,'tasks','load',t),'ece',new Date(2026,0,15,1).getTime()),null);
console.log('Welson: routing, privacy, feedback and limits verified.');

const {detect,intents,sanitizeHint}=require('./core.js');
for(const [raw,code] of [
  ['Je n’ai que cinq minutes','ease'],['Je suis fatigué','ease'],
  ['Je suis bloqué sur un exercice','block'],['Je ne suis plus fatigué','insight'],
  ['je veux être patient','patience'],['Le coût de ce projet augmente','cost'],
  ['Je veux vendre mes récoltes','crop'],['Je commence les circuits embarqués','experiment'],
  ['Je dois postuler à un emploi','work'],['J’ai réussi','improve'],['Je n’ai pas encore réussi','block'],
  ['Je vérifie le débit','water'],['Il faut organiser demain','plan'],['Mon mot de passe est exemple','']
])assert.equal(detect(raw),code,raw);
for(const kind of Object.keys(intents)){
  const hint=sanitizeHint({kind,via:'voice',at:t,from:'faith',raw:'private-fixture'});
  assert.equal(hint.from,'personal');
  assert.ok(!JSON.stringify(hint).includes('private-fixture'));
  const x=decode(JSON.stringify({...empty(),hint}));
  assert.equal(suggest(x,'tasks',t+13*60*60*1000),null);
  assert.equal(suggest({...x,paused:true},'agri',t),null);
  for(const scope of Object.keys(scopes)){
    const tip=suggest(x,scope,t);
    assert.equal(tip.hint.kind,kind);
    assert.ok(tip.action.length>8);
    assert.notEqual(tip.tip,scopes[scope][1]);
    assert.equal(tip.minutes,['ease','block'].includes(kind)?2:5);
  }
}
assert.equal(sanitizeHint({kind:'__proto__',via:'voice',from:'tasks',at:t}),null);
assert.equal(sanitizeHint({kind:'cost',via:'secret',from:'tasks',at:t}),null);
console.log('Automatic links:',Object.keys(intents).length,'intentions verified in',Object.keys(scopes).length,'contexts.');

const {chatChoices,context}=require('./core.js');
assert.equal(Object.keys(chatChoices).length,20);
for(const kind of Object.keys(intents)){
  const v={...context(start,t),chat:[{kind,at:t}]};
  for(const target of Object.keys(chatChoices)){
    const action=suggest(start,target,t,v);
    assert.equal(action.hint.kind,kind);
    assert.equal(action.hint.via,'chat');
    assert.ok(action.tip.length>8);
    assert.equal(suggest({...start,manual:true},target,t,v),null);
    assert.equal(suggest({...start,paused:true},target,t,v),null);
    assert.equal(suggest({...start,chatAfter:t},target,t,v),null);
    assert.equal(suggest(start,target,t+7*86400000,v),null);
  }
}
const feed={...context(start,t),chat:[{kind:'crop',at:t},{kind:'work',at:t-1000},{kind:'experiment',at:t-2000}]};
assert.equal(suggest(start,'career',t,feed).hint.kind,'work');
assert.equal(suggest(start,'agri',t,feed).hint.kind,'crop');
assert.equal(suggest(start,'ece',t,feed).hint.kind,'experiment');
assert.equal(suggest(start,'learning',t,{...feed,hint:{kind:'ease',at:t,from:'review',via:'write'}}).hint.kind,'ease');
const loadNow=record(start,'tasks','load',t);
assert.equal(suggest(loadNow,'career',t,{...context(loadNow,t),chat:feed.chat}).minutes,2);
console.log('ChatGPT: 20 topics × 20 activities, expiry, pause and local priority verified.');

require('./influence.test.cjs');

const {gestures,planGesture,confirmGesture,practicing,applied}=require('./core.js');
assert.equal(detect('Vaincre le mal par le bien'),'kindness');
assert.equal(detect('répondre avec douceur'),'restraint');
assert.equal(practicing(decode(JSON.stringify(scheduled))),false);
for(const [aim,g] of Object.entries(gestures)){
  const next=new Date(2026,0,15,0,1).getTime();
  const choice=planGesture(start,aim,'study',t);
  assert.equal(choice.aim,aim);
  assert.ok(!applied(choice,t));
  assert.ok(routine(choice).includes(g.action));
  assert.equal(suggest(choice,'tasks',t).action,g.action);
  assert.equal(suggest(choice,'faith',t).action,g.question);
  assert.equal(practiceDays(choice,t),0);
  const completed=confirmGesture(choice,true,t+1);
  assert.equal(confirmGesture(completed,true,t+2),completed);
  assert.equal(applied(completed,t+1),true);
  assert.equal(applied(completed,next),false);
  assert.equal(suggest(completed,'review',t+2).action,g.result);
  assert.equal(suggest(completed,'kaizen',t+2).action,g.kaizen);
  assert.equal(suggest(completed,'tasks',next).action,g.action);
  assert.equal(practiceDays(completed,t+2),0);
  assert.deepEqual(decode(JSON.stringify(completed)),completed);
  assert.deepEqual(confirmGesture(completed,false,t+3),choice);
  assert.equal(practicing(choose(completed,'',t+3)),false);
  assert.equal(planGesture(completed,aim,'lunch',t+2).appliedAt,t+1);
  const stopped={...completed,paused:true};
  assert.equal(confirmGesture(stopped,false,t+2),stopped);
  assert.equal(suggest(stopped,'review',t+2),null);
}
assert.throws(()=>decode(JSON.stringify({...scheduled,appliedAt:'no'})));
assert.equal(planGesture(start,'__proto__','study'),start);
assert.equal(planGesture(start,'kindness','invalid'),start);
console.log('Gestes vérifiés · choix, action déclarée, annulation, pause et changement de jour.');
const {topicReach,draftPrinciple}=require('./core.js');
assert.equal(Object.keys(gestures).length,9);
for(const g of Object.values(gestures))assert.ok(g.why.length>35&&g.verse);
for(const k of Object.keys(intents)){
  const routes=topicReach([k]);
  assert.ok(routes.length&&routes.every(to=>to!=='faith'&&scopes[to]),k);
  assert.deepEqual(topicReach([k,k,'constructor']),routes);
}
assert.deepEqual(topicReach(['motive','trust','responsibility','fake']),[]);
assert.equal(draftPrinciple('Dire non avec bienveillance',['kindness']),'motive');
assert.equal(draftPrinciple('Dire non avec bienveillance',[]),'');
assert.equal(draftPrinciple('Placer ma confiance en Dieu',['focus']),'trust');
assert.equal(draftPrinciple('Je veux assumer ma part.',['insight']),'responsibility');
