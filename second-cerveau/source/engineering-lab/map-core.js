'use strict';
// Read only the part of the Synapse tree used for drawing. No external links,
// account details, tasks, journal or branch archives are passed to the renderer.
const SynapseMapCore=(()=>{
  const colors=['#e38db9','#f1be74','#6bdfc8','#9cb3ff','#bba1ff','#6dcdf5'];
  const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const num=n=>Number.isFinite(n)?Math.max(-1e7,Math.min(1e7,n)):0;
  function build(data,archive){
    const root=data?.tree??data?.state?.tree??data?.data?.tree??data;
    if(!Array.isArray(root?.children))throw Error('Cette sauvegarde ne contient pas de carte Synapse.');
    if(archive!=null&&(archive.version!==1||!Array.isArray(archive.records)||archive.records.some(a=>typeof a?.id!=='string'||a.restoredAt!==null&&typeof a.restoredAt!=='string')))
      throw Error('Vérifie les archives dans Synapse avant d’ouvrir la carte.');
    const hidden=new Set((archive?.records||[]).filter(a=>a.restoredAt===null).map(a=>a.id));
    // Match the fixed centre and palette of the 2D Synapse view.
    const nodes=[{i:0,parent:null,label:'Jéhovah',note:'Jéhovah au centre. Les liens symbolisent Jésus-Christ.',x:0,y:0,color:'#ffd48a',children:[]}];
    let clipped=false;
    function walk(n,parent,color,level){
      if(!n||typeof n!=='object'||(n.id!=null&&hidden.has(String(n.id))))return;
      if(nodes.length>=401||level>45){clipped=true;return}
      const i=nodes.length;
      const item={i,parent,label:String(n.title||n.label||'Idée').trim()||'Idée',note:String(n.body||''),
        x:num(n.x)-num(root.x),y:num(n.y)-num(root.y),color,children:[]};
      nodes[parent].children.push(i);nodes.push(item);
      if(Array.isArray(n.children))for(const child of n.children)walk(child,i,color,level+1);
    }
    root.children.forEach((child,i)=>walk(child,0,colors[i%colors.length],1));
    return {nodes,clipped};
  }
  function route(nodes,a,b){
    const path=i=>{const ids=[];for(;i!=null;i=nodes[i].parent)ids.push(i);return ids};
    const start=path(a),end=path(b),common=start.find(i=>end.includes(i));
    return [...start.slice(0,start.indexOf(common)+1),...end.slice(0,end.indexOf(common)).reverse()];
  }
  function layout(nodes,here,near,page=0){
    const centre=nodes[here],adjacent=[centre.parent,...centre.children].filter(i=>i!=null);
    const pages=Math.max(1,Math.ceil(adjacent.length/6));
    if(near){
      const visible=adjacent.slice(page*6,page*6+6);
      const dots=[{i:here,x:50,y:50}];
      const slots=[[16,22],[50,15],[84,22],[84,76],[50,85],[16,76]];
      visible.forEach((i,j)=>{
        const [x,y]=slots[Math.floor(j*6/visible.length)];dots.push({i,x,y});
      });
      return {dots,edges:visible.map(i=>[here,i]),pages};
    }
    const xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y);
    const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0;
    const dots=nodes.map(n=>{
      if(!w&&!h&&n.i){
        const angle=Math.PI*2*(n.i-1)/(nodes.length-1);
        return {i:n.i,x:50+36*Math.cos(angle),y:50+34*Math.sin(angle)};
      }
      return {i:n.i,x:w?12+76*(n.x-x0)/w:50,y:h?15+69*(n.y-y0)/h:50};
    });
    return {dots,edges:nodes.slice(1).map(n=>[n.parent,n.i]),pages:1};
  }
  function controlPoints(a,b){
    const x=b.x-a.x,y=b.y-a.y;
    return [{x:a.x+x*.36-y*.052,y:a.y+y*.36+x*.052},{x:a.x+x*.64-y*.052,y:a.y+y*.64+x*.052}];
  }
  function sample(a,b,t){
    const [c,d]=controlPoints(a,b),u=1-t;
    const coordinate=k=>u*u*u*a[k]+3*u*u*t*c[k]+3*u*t*t*d[k]+t*t*t*b[k];
    return {x:coordinate('x'),y:coordinate('y')};
  }
  function identify(nodes,s){
    const q=fold(s);
    if(!q)return null;
    let hits=nodes.filter(n=>fold(n.label)===q);
    if(!hits.length)hits=nodes.filter(n=>fold(n.label).includes(q));
    return hits.length===1?hits[0].i:null;
  }
  function command(raw){
    const q=fold(raw),actions={'carte':'map','ma carte':'map','synapse':'map','ma carte vr':'map','ouvre ma carte':'map',
      'centre':'mapCenter','retour au centre':'mapCenter','jehovah':'mapCenter','recentrer':'center',
      'retour':'mapBack','parent':'mapParent','liste':'mapList','bulles':'mapList','mes bulles':'mapList',
      'autour de moi':'mapNear','tout voir':'mapAll','vue d ensemble':'mapAll','carte entiere':'mapAll',
      'note':'mapNote','voir la note':'mapNote','details':'mapNote','suivant':'mapNext','precedent':'mapPrev',
      'suivante':'mapNext','precedente':'mapPrev','projets':'projects','mes projets':'projects','bureau':'projects','bureau vr':'projects'};
    if(Object.hasOwn(actions,q))return {id:actions[q]};
    const hit=q.match(/^(?:va a|va vers|aller a|ouvre|cherche|bulle|rejoins|aller vers) (.+)$/);
    return {id:'mapName',label:hit?hit[1]:q};
  }
  return {build,route,layout,controlPoints,sample,identify,command};
})();
if(typeof module!=='undefined')module.exports=SynapseMapCore;
