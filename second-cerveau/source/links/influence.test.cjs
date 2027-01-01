const assert=require('node:assert/strict');
const {influenceNames,proofTypes,normalizeProof,decodeInfluence,addInfluence,influenceStats,localDay}=require('./influence-core.js');
const t=new Date(2026,0,2,12).getTime(),d=86400000;
const a={from:'faith',to:'ece',kind:'resultat',note:'Comparer les mesures au résultat attendu.'};
assert.equal(Object.keys(influenceNames).length,19);
assert.equal(influenceStats([],'faith'),null);
assert.throws(()=>addInfluence([],{...a,to:'faith'},t));
assert.throws(()=>addInfluence([],{...a,to:'faith',from:'chat'},t));
assert.throws(()=>addInfluence([],{...a,from:'ece'},t));
assert.throws(()=>addInfluence([],{...a,note:'  '},t));
assert.throws(()=>addInfluence([],{...a,kind:'__proto__'},t));
let rows=[];assert.equal(influenceStats(rows,'ece').rank,1);
for(let i=0;i<10;i++){
 rows=addInfluence(rows,a,t+i*d);
 assert.equal(influenceStats(rows,'ece').xp,(i+1)*25);
 const rank=i>=5?4:i>=2?3:2;
 assert.equal(influenceStats(rows,'ece').rank,rank);
 assert.throws(()=>addInfluence(rows,{...a,from:'chat'},t+i*d+1000));
}
assert.equal(influenceStats(rows,'ece').diversity,true);
rows=addInfluence(rows,{...a,from:'chat'},t+10*d);
assert.equal(influenceStats(rows,'ece').rank,5);
assert.equal(influenceStats(rows,'agri').xp,0);
assert.equal(influenceStats(rows,'ece','faith').xp,250);
assert.equal(influenceStats(rows,'faith'),null);
assert.deepEqual(decodeInfluence(JSON.stringify({version:1,proofs:rows}),t+11*d),rows);
assert.throws(()=>decodeInfluence(JSON.stringify({version:1,proofs:[rows[0],rows[0]]}),t+11*d));
assert.equal(normalizeProof({...rows[0],at:t+999*d},t+11*d),null);
assert.equal(normalizeProof({...rows[0],to:'faith'},t+11*d),null);
assert.equal(localDay(t),rows.at(-1).date);
console.log('PASS RPG: proof validation, 19 practical blocks, spiritual exclusion, all 5 levels, one award/day, replay rejection, diverse sources, safe restore.');

const {effectDirection,potentialEvents,potentialStats,potentialWindow}=require('./influence-core.js');
const now=Date.parse('2026-12-31T12:00:00Z');
const row=(offset,effects)=>({spoken:new Date(now+offset).toISOString(),received:new Date(now).toISOString(),body:'Fiction',effects});
assert.equal(effectDirection('[+] Essai utile').direction,1);
assert.equal(effectDirection('[-] À réexaminer').direction,-1);
assert.equal(effectDirection('[0] Doute').direction,0);
assert.equal(effectDirection('Un effet ancien non classé').direction,0);
assert.equal(effectDirection('[+] ').direction,0);
assert.equal(effectDirection('[+] '+ 'x'.repeat(499)).direction,0);
assert.equal(potentialStats([],'faith',now),null);
assert.equal(potentialStats([],'ece',now).rank,3);
assert.deepEqual(potentialEvents([row(-100,{faith:'[+] Essai',ece:'Texte ancien',agri:'[0] Doute',other:'[-] Fiction'})],now),[]);
assert.deepEqual(potentialEvents([{spoken:null,effects:{ece:'[+] Fiction'}},row(1,{ece:'[+] Futur'}),row(-potentialWindow,{ece:'[+] Ancien'})],now),[]);
const positive=potentialEvents([row(-100,{ece:'[+] Premier'}),row(-200,{ece:'[+] Répétition'}),row(-d,{ece:'[+] Deuxième jour'})],now);
assert.equal(potentialStats(positive,'ece',now).rank,5);
assert.equal(potentialStats(positive,'ece',now).up,2);
assert.equal(potentialStats(positive,'agri',now).rank,3);
assert.ok(positive.every(e=>Object.keys(e).sort().join()==='at,direction,to'));
const negative=potentialEvents([row(-100,{agri:'[-] Décision'}),row(-d,{agri:'[-] Décision'}),row(-2*d,{agri:'[-] Décision'})],now);
assert.equal(potentialStats(negative,'agri',now).rank,1);
assert.equal(potentialStats(negative,'agri',now).down,3);
const changed=potentialEvents([row(-200,{ece:'[+] Projet'}),row(-100,{ece:'[-] Report'}),row(-50,{ece:'[0] Doute'})],now);
assert.equal(potentialStats(changed,'ece',now).rank,2);
assert.equal(potentialStats(changed,'ece',now).down,1);
assert.equal(potentialStats(changed,'ece',now+potentialWindow).rank,3);
assert.equal(potentialStats([{to:'ece',at:now-100,direction:1},{to:'ece',at:now-100,direction:-1}],'ece',now).rank,3);
assert.equal(influenceStats([],'ece').xp,0);
console.log('PASS influence potentielle: niveaux 1–5, sens, expiration, doublons, données anciennes neutres, exclusion spirituelle et XP distincte.');

const {reflectionEffect,thoughtLevels,impactLabel}=require('./influence-core.js');
const markers={psychology:'[0] [psychologie=2,confiance=5] Essai privé',
  review:'[0] [relations=1] Mise en situation',kaizen:'[0] [discipline=4] Exercice',
  career:'[0] [travail=3] Entretien',faith:'[0] [impact=4] Ignorer'};
const sample=row(-150,markers);
const groups=thoughtLevels([row(-250,{ece:'[+] [impact=4] Test'}),sample],now);
assert.deepEqual(groups.map(g=>g.at),[now-150,now-250]);
assert.deepEqual(groups[0].levels.map(l=>[impactLabel(l),l.rank]),[
  ['Confiance en soi',5],['Discipline personnelle',4],['Vie professionnelle',3],
  ['Psychologie',2],['Relations humaines',1]]);
assert.equal(impactLabel(groups[1].levels[0]),'Formation ECE');
assert.doesNotMatch(JSON.stringify(groups),/privé|Fiction|Ignorer/);
assert.deepEqual(potentialEvents([sample],now),[]);
assert.equal(reflectionEffect('psychology',markers.psychology).text,'Essai privé');
assert.equal(reflectionEffect('ece','[+] [impact=2] Test').direction,1);
for(const [dest,tag] of [['faith','impact=2'],['faith','travail=4'],['psychology','foi=1'],
 ['review','confiance=4'],['kaizen','discipline=1,discipline=4'],['ece','impact=6'],['ece','impact=0'],
 ['ece','impact=3,impact=3'],['__proto__','impact=1'],['map','constructor=1']]){
  assert.deepEqual(reflectionEffect(dest,'[0] ['+tag+'] Essai').levels,[]);
}
for(const value of ['[0] 5/5 possible','[impact=2] Test','[0] [impact=3] ','[0] [impact=2] '+'a'.repeat(500)]){
  assert.deepEqual(reflectionEffect('map',value).levels,[]);
}
assert.deepEqual(thoughtLevels([row(1,markers),row(-potentialWindow,markers),
  {...sample,spoken:null},null,row(-300,{map:'[0] Ancien',review:'[-] Ancien'})],now),[]);
console.log('PASS portée par pensée, correspondances, absence de texte mémorisé, dates, isolation et XP.');
const direct={spoken:null,received:new Date(now-100).toISOString(),body:'Fiction',
  effects:{faith:'[0] [direct] [repere=motive] Repère fictif',review:'[0] [direct] [relations=2] Exemple fictif'}};
assert.deepEqual(thoughtLevels([direct],now),[{at:now-100,receipt:true,principle:'motive',levels:[{key:'relations',to:'review',rank:2}]}]);
assert.deepEqual(potentialEvents([direct],now),[]);
assert.equal(reflectionEffect('faith',direct.effects.faith).text,'Repère fictif');
assert.equal(reflectionEffect('review',direct.effects.review).text,'Exemple fictif');
assert.deepEqual(thoughtLevels([{...direct,effects:{faith:direct.effects.faith}}],now)[0].levels,[]);
assert.equal(thoughtLevels([row(-1,{faith:'[0] Lire le Psaume 90:1.'})],now)[0].principle,'trust');
for(const faith of ['[0] [direct] [repere=constructor] Faux','[0] Psaume 90:11','[0] [direct] [impact=4] Faux']){
  assert.deepEqual(thoughtLevels([{...direct,effects:{faith}},row(-1,{faith})],now),[]);
}
for(const bad of [{received:new Date(now+1).toISOString()},{received:null},{spoken:'invalide'},
  {effects:{...direct.effects,learning:'[+] [direct] Création impossible'}},{effects:{...direct.effects,review:'[0] Ancien'}}]){
  assert.deepEqual(thoughtLevels([{...direct,...bad}],now),[]);
}
console.log('PASS réception et message distincts, repères qualitatifs, aucun XP ni tendance sans date.');
