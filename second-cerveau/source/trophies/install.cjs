'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
function once(s,anchor,value){
 assert.equal(s.split(anchor).length,2,'Trophy view changed: '+anchor);
 return s.replace(anchor,()=>value);
}
module.exports=function install(base){
 const read=name=>fs.readFileSync(path.join(base,name),'utf8');
 const write=(name,s)=>fs.writeFileSync(path.join(base,name),s);
 for(const file of ['gallery.css','gallery.js','awards.webp','ultimate.webp'])fs.copyFileSync(path.join(__dirname,file),path.join(base,file));
 require('./test.cjs')(read('gallery.js'));
 const style='<link rel="stylesheet" href="./gallery.css?v=2"><script src="./gallery.js?v=2"></script>';
 const head=html=>html.replace('</head>',()=>style+'</head>');
 for(const name of ['index.html','app.html','local.html','echelle.html','mon-niveau.html','synapse-archives-v2.html','synapse-minimal.html']){
  const html=read(name);assert.ok(html.includes('</head>'));
  write(name,once(head(html),'kaizen-dashboard.js?v=6"','kaizen-dashboard.js?v=12"'));
 }
 const academy='synapse-engineer-academy.html';
 // The Academy permits only inline code and data images. Preserve its CSP
 // instead of requesting styles and scripts the browser will reject.
 let a=read(academy);
 a=once(a,'card.append(title,desc,ref,note);','card.append(title,desc,ref,note);if(trophy.unlocked)window.SynapseArt?.decorate(card,trophy,ref);');
 a=once(a,'item.append(title,verse,detail,note);','item.append(title,verse,detail,note);window.SynapseArt?.decorate(item,r,verse);');
 a=once(a,"const track=$('academyVRTrack');track.replaceChildren();","window.SynapseArt?.ultimate(list);const track=$('academyVRTrack');track.replaceChildren();");
 new vm.Script(a.slice(a.indexOf('<script>')+8,a.lastIndexOf('</script>')));
 const picture=name=>'data:image/webp;base64,'+fs.readFileSync(path.join(base,name)).toString('base64');
 const cssInline=once(read('gallery.css'),'./awards.webp',picture('awards.webp'));
 const jsInline=once(read('gallery.js'),'./ultimate.webp',picture('ultimate.webp'));
 assert.doesNotMatch(cssInline,/<\/style/i);
 assert.doesNotMatch(jsInline,/<\/script/i);
 new vm.Script(jsInline);
 a=once(a,'</head>','<style>'+cssInline+'</style><script>'+jsInline+'</script></head>');
 write(academy,a);
 const dashboard='kaizen-dashboard.js';
 let k=read(dashboard);
 k=once(k,'for(const t of achievements(entries))card(trophyBox,','for(const t of achievements(entries)){const item=card(trophyBox,');
 k=once(k,'t.name,t.description);','t.name,t.description);if(t.earned)window.SynapseArt?.decorate(item,t)}');
 k=once(k,']])card(trophyBox,a.passed>=required?',']]){const item=card(trophyBox,a.passed>=required?');
 k=once(k,"+' missions validées');",`+' missions validées');if(a.passed>=required)window.SynapseArt?.decorate(item,{required})}
 for(const c of desk?.cards||[]){
  const item=card(trophyBox,'🏆 Bureau · +'+c.xp+' XP',c.name,c.title+' · '+c.date);
  window.SynapseArt?.decorate(item,c);
 }`);
 k=once(k,' renderPrivate(force);',' window.SynapseArt?.ultimate(trophyBox,{validate:true}); renderPrivate(force);');
 const story=fs.readFileSync(path.join(__dirname,'story.js'),'utf8');
 const css=fs.readFileSync(path.join(__dirname,'story.css'),'utf8');
 k=once(k,'function cinemaKey(){',"el('style',"+JSON.stringify(css)+",document.head);\n"+story+"\nfunction cinemaKey(){");
 k=once(k,"el('h2','SYNAPSE · KAIZEN',head);","el('h2','SYNAPSE · KAIZEN',head);button(head,'♛ L’Ascension',launchAscension);");
 new vm.Script(k);write(dashboard,k);
 const bundle='synapse-entry-vr-v11-voice-motion.js';
 let s=read(bundle);
 s=once(s,"if(reward.verse)add('💎 '+reward.verse);","if(reward.verse)add('💎 '+reward.verse);window.SynapseArt?.decorate(item,reward,reward.verse?item.lastElementChild:null);");
 s=once(s,"panel.querySelector('h3')?.after(box);","window.SynapseArt?.decorate(box,c,box.lastElementChild);panel.querySelector('h3')?.after(box);");
 s=once(s,"el('strong',c.name,b);","const title=el('strong',c.name,b),photo=window.SynapseArt?.photo(c);if(photo)title.prepend(photo);");
 s=once(s,"el('strong',card.ref,note);","if(window.SynapseArt?.match(card)){window.SynapseArt.decorate(note,card,null,true)}else{el('strong',card.ref,note);");
 s=once(s,"if(card.quote)el('div','« '+card.quote+' »',note);","if(card.quote)el('div','« '+card.quote+' »',note);}");
 s=once(s,'root.append(button);section.append(root);','root.append(button);window.SynapseArt?.ultimate(root);section.append(root);');
 s=once(s,"button(nav,'Actualiser',open,'sv-reward-link');paint();","button(nav,'Actualiser',open,'sv-reward-link');window.SynapseArt?.ultimate(active,{vr:true});paint();");
 s=once(s,"button(footer,'Actualiser',open,'sv-reward-link');paint();","button(footer,'Actualiser',open,'sv-reward-link');window.SynapseArt?.ultimate(active,{vr:true});paint();");
 const kaizen="shortcut(toolbar,'Kaizen',()=>outside('kaizen'));";
 s=once(s,kaizen,kaizen+`
 shortcut(toolbar,'♛ L’Ascension',()=>{
  if(!allowed()||!window.SynapseAscension){tell('Ouvre Kaizen pour retrouver ton récit.');return}
  close();panel.replaceChildren();panel.hidden=false;
  window.SynapseAscension(panel,close,()=>{screenChange=true;update()});
 });`);
 new vm.Script(s);write(bundle,s);
 console.log('Trophy artwork and verse views checked',base);
};


