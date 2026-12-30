'use strict';
const assert=require('node:assert/strict');
const {scopes,events,aims,decode,empty,record,choose,suggest,day,routine}=require('./core.js');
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
console.log('Welson: routing, privacy, feedback and limits verified.');
