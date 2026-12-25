'use strict';
const vm=require('node:vm'),assert=require('node:assert/strict');
module.exports=code=>{
 const window={};
 const element=()=>({dataset:{},style:{},children:[],setAttribute(k,v){this[k]=v},append(...nodes){this.children.push(...nodes)}});
 vm.runInNewContext(code,{window,document:{createElement:element}});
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
};
