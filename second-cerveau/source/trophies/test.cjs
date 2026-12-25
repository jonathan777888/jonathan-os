'use strict';
const vm=require('node:vm'),assert=require('node:assert/strict');
module.exports=code=>{
 const window={},store=new Map(),localStorage={getItem(k){return store.get(k)??null},setItem(k,v){store.set(k,v)}};
 const element=()=>({dataset:{},style:{},children:[],setAttribute(k,v){this[k]=v},append(...nodes){this.children.push(...nodes)}});
 vm.runInNewContext(code,{window,localStorage,document:{createElement:element}});
 const {match,decorate,photo}=window.SynapseArt;
 const fixtures=['Proverbes 21:5','Galates 5:22–23','Philippiens 3:14','Ecclésiaste 11:6','Proverbes 14:23','Ecclésiaste 4:9'].map(ref=>({verse:ref+' (édition)'}));
 fixtures.push(...['Premier petit pas','Régularité','Amélioration continue'].map(name=>({name})),...[1,5,10,20,30].map(required=>({required})));
 const positions=new Set();
 for(const [i,row] of fixtures.entries()){
  assert.equal(match(row)[0],i);
  const c=element();decorate(c,row);decorate(c,row);
  assert.equal(c.children.length,1);
  const [picture,text]=c.children[0].children;
  positions.add(picture.style.backgroundPosition);
  assert.ok(picture['aria-label']);assert.match(text.children[0].href,/^https:\/\/www\.jw\.org\//);
  assert.ok(text.children[1].textContent.length>15);
  if(row.verse)assert.equal(photo({ref:row.verse.split(' (')[0]}).style.backgroundPosition,picture.style.backgroundPosition);
 }
 assert.equal(positions.size,14);assert.equal(match({verse:'unknown'}),null);
 const {ultimateEarned,ultimateConfirm}=window.SynapseArt;
 assert.equal(ultimateEarned(),false);
 for(const bad of [[],[true,true],[true,false,true],[true,true,true,true],['true',true,true],null])assert.equal(ultimateConfirm(bad),false);
 assert.equal(store.size,0);
 const auth='sb-wuhbalxjpcfemsxdnggp-auth-token';
 localStorage.setItem(auth,JSON.stringify({user:{id:'account-a'}}));
 assert.equal(ultimateConfirm([true,true,true]),true);
 assert.equal(ultimateEarned(),true);
 localStorage.setItem(auth,JSON.stringify({user:{id:'account-b'}}));
 assert.equal(ultimateEarned(),false);
 window.SecondBrainCloudV52={isRestorePending:()=>true};
 assert.equal(ultimateConfirm([true,true,true]),false);
 assert.equal(store.has('synapse-ultimate-v1:account-b'),false);
 window.SecondBrainCloudV52={};
 store.delete(auth);assert.equal(ultimateEarned(),false);
 assert.equal(ultimateConfirm([true,true,true]),true);
 assert.equal(ultimateEarned(),true);
 assert.equal(store.size,2); // only symbolic account-local state, no XP or reward writes
};
