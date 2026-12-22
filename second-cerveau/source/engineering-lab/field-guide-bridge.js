// A linked, read-only learning module. Never writes to the user's tree.
const fieldGuideId='synapse-field-guide-module-v1';
function fieldGuideParent(n){
 return !n.center&&/^sof(?:t)?ware\b/i.test(String(n.label||'').trim());
}
function fieldGuideGraph(g){
 const parent=g.nodes.find(fieldGuideParent);
 if(!parent||g.nodes.some(n=>n.id===fieldGuideId))return g;
 let best=null;
 for(let a=0;a<Math.PI*2;a+=Math.PI/8){
  const x=parent.x+145*Math.cos(a),y=parent.y+145*Math.sin(a);
  const dist=Math.min(...g.nodes.map(n=>Math.hypot(n.x-x,n.y-y)));
  if(!best||dist>best.dist)best={x,y,dist};
 }
 return {...g,nodes:[...g.nodes,{id:fieldGuideId,sourceId:null,label:'Lab ECE',x:best.x,y:best.y,color:'#71e8c1',center:false,body:'Instrumentation, capteurs, moteurs et automatisation. Guide de préparation professionnelle.'}],edges:[...g.edges,{id:parent.id+'-'+fieldGuideId,a:parent.id,b:fieldGuideId,color:'#71e8c1'}]};
}
function fieldGuideLink(target){
 const a=document.createElement('a');
 a.href='./field-guide.html';a.target='_top';a.textContent='Ouvrir le guide ECE →';
 a.style.cssText='display:block;margin:12px 0;border:1px solid #387b76;background:#133637;color:#88f2d3;border-radius:12px;padding:12px;text-decoration:none;font-weight:700';
 target.append(a);
 return a;
}
function fieldGuideInspect(n){
 chosen=n.id;panel.replaceChildren();
 const close=document.createElement('button');close.type='button';close.textContent='✕ Fermer';close.className='syn-panel-close';close.onclick=()=>{panel.hidden=true;chosen=null;draw()};panel.append(close);
 const h=document.createElement('h3');h.textContent='Lab ECE · Guide terrain';panel.append(h);
 const p=document.createElement('p');p.textContent=n.body+' Fiches, étapes de raisonnement, rappel actif et mode casque.';panel.append(p);
 fieldGuideLink(panel);
 panel.hidden=false;draw();panel.scrollTop=0;
}
