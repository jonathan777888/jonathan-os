'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const lab=require('./engine.js');
const speech=require('./voice.js');
const examples=[
  ['!vrMode','!inHeadset'],
  ['vrMode ? 2 : 1','compact ? 1 : 3'],
  ['x + dx','y + 2*dy'],
  ['distance <= radius','held >= delay'],
  ['active && !muted','muted || !ready'],
  ['testsOK && buildOK','failed && tries < 3']
];
const s=lab.load();
lab.missions.forEach((m,i)=>{
  const entry=s.records[m.id];
  assert.ok(m.options.includes(lab.predict(m)));
  assert.ok(!lab.check(m.fix,m.start).pass);
  assert.throws(()=>lab.report(m,entry,1,examples[i][0]));
  entry.choice=m.options.indexOf(lab.predict(m));
  assert.throws(()=>lab.report(m,entry,2,examples[i][1]));
  assert.equal(lab.report(m,entry,1,'').pass,false);
  assert.ok(lab.report(m,entry,1,examples[i][0]).pass);
  assert.ok(!entry.earned);
  assert.ok(!lab.report(m,entry,2,'false').pass);
  assert.ok(!entry.earned);
  assert.ok(lab.report(m,entry,2,examples[i][1]).pass);
  const when=entry.earned;assert.ok(when);
  lab.report(m,entry,2,examples[i][1]);assert.equal(entry.earned,when);
  assert.equal(speech.parse('Choix un',m.fix,m.options).arg,0);
  assert.equal(speech.parse('Touche un',m.fix,[]).arg,m.fix.vars[0]);
  for(const [j,task] of [m.fix,m.solo].entries()){
    const keys=speech.quickKeys(task);
    const tokens=examples[i][j].match(/[a-zA-Z]+|<=|>=|&&|\|\||[^\s]/g);
    for(const token of tokens)assert.ok(keys.includes(token),task.fn+' keyboard missing '+token);
    keys.forEach((k,n)=>assert.equal(speech.parse('Touche '+(n+1),task,[]).arg,k));
    assert.equal(speech.parse('Touche '+(keys.length+1),task,[]).act,'del');
  }
});
assert.equal(lab.load(s).records.release.earned,s.records.release.earned);
const exp=lab.sourceCode(lab.load(s));
vm.runInNewContext(exp,{console:{assert:ok=>assert.ok(ok)}},{timeout:1000});
assert.equal((exp.match(/function /g)||[]).length,examples.length*2);
assert.ok(!lab.load({records:{switch:{choice:1,proof:['true','true'],earned:'2026-01-01'}}}).records.switch.earned);
const first=lab.missions[0].fix;
assert.deepEqual(speech.quickKeys(first),['vrMode','true','false','!']);
for(const bad of ['window','vrMode;','this.foo','!!','vrmode','vrMode()','true false','(true','!'.repeat(140),'0?1:alert()','vrMode = true']){
  assert.ok(lab.check(first,bad).error,bad);
}
assert.ok(lab.check(first,'vrMode === false').pass);
assert.equal(speech.parse('Écris non variable.',first,[]).arg,'! vrMode');
assert.equal(speech.parse('write not VR mode',first,[]).arg,'! vrMode');
assert.equal(speech.parse('tester',first,[]).act,'go');
assert.equal(speech.parse('je ne veux pas tester',first,[]),null);
assert.equal(speech.parse('écris variable et non variable deux',lab.missions[4].fix,[]).arg,'active && ! muted');
assert.equal(speech.parse('rien',first,[]),null);
console.log('VR lab: validated all missions, two-stage scoring, storage, exports and commands.');
