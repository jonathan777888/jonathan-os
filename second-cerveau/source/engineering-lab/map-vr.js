'use strict';
// The personal map is a first-party read-only view. It is never passed to
// the project code, the HTML preview, a URL or the speech recognizer.
const VRMap=(()=>{
  function mount({make,control,draw,notice}){
    const M=SynapseMapCore,K='second-brain-current',A='second-brain-synapse-archives-v1';
    let graph=null,here=0,mode='all',page=0,movement=null,source='',message='',imported=false;
    const parse=x=>typeof x==='string'?JSON.parse(x):x;
    function clear(){
      drag=null;graph=null;here=0;mode='all';page=0;movement=null;source='';message='';imported=false;
    }
    function apply(data,archive,label){
      const value=M.build(parse(data),parse(archive));
      clear();graph=value;source=label;mode=value.nodes.length>16?'near':'all';
    }
    function read(){
      if(imported)return true;
      try{
        const raw=localStorage.getItem(K);
        if(!raw){clear();message='Ouvre d’abord Synapse dans ce navigateur ou importe ta sauvegarde JSON.';return false}
        apply(raw,localStorage.getItem(A),'Carte locale');
      }catch{clear();message='Carte indisponible. Vérifie ta carte et tes archives dans Synapse.'}
      return !!graph;
    }
    async function loadFile(f){
      if(!f||f.size>15*1024*1024)throw Error('Choisis un fichier JSON de 15 Mo ou moins.');
      let data;
      try{data=JSON.parse(await f.text())}catch{throw Error('Fichier JSON illisible.')}
      return data;
    }
    function importData(data){
      const state=data?.payload??data?.localStorage??data?.data?.localStorage??data;
      const archive=state?.[A]??data?.[A]??data?.archives;
      apply(state?.[K]??state,archive,'Copie importée');imported=true;
    }
    const selected=()=>graph?.nodes[here];
    function title(){
      if(!graph)return 'Synapse VR';
      return mode==='list'?'Mes bulles':selected().label;
    }
    function summary(){
      return graph?source+' · '+(graph.nodes.length-1)+' bulles'+(graph.clipped?' · vue partielle':''):message;
    }
    function change(next){movement=null;mode=next;page=0;draw()}
    function visit(i){
      if(!graph?.nodes[i])return;
      if(i===here){
        if(mode==='list'||mode==='note')change('near');
        else change('note');
        return;
      }
      if(mode==='all'&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
        const path=M.route(graph.nodes,here,i);
        const layout=M.layout(graph.nodes,here,false);
        const coords=new Map(layout.dots.map(pt=>[pt.i,pt]));
        movement={path,coords,start:performance.now(),ms:Math.min(380,1600/(path.length-1))};
      }else movement=null;
      here=i;mode=mode==='all'?'all':'near';page=0;draw();
    }
    function animate(eyes,now){
      if(!movement)return;
      const {path,coords,start,ms}=movement;
      const at=Math.max(0,(now-start)/ms),index=Math.floor(at);
      const end=index>=path.length-1;
      let pos=coords.get(here);
      if(end)movement=null;
      else{
        const u=at-index,t=u*u*(3-2*u),a=coords.get(path[index]),b=coords.get(path[index+1]);
        pos=graph.nodes[b.i].parent===a.i?M.sample(a,b,t):M.sample(b,a,1-t);
      }
      for(const eye of eyes){
        const dot=eye.querySelector('.mMoi');
        if(dot){dot.style.left=pos.x+'%';dot.style.top=pos.y+'%'}
      }
    }
    function notePages(){
      const raw=selected().note.trim()||'Aucune note associée à cette bulle.';
      const pages=[];
      for(let i=0;i<raw.length;){
        const end=Math.min(i+124,raw.length);
        let j=end<raw.length?raw.lastIndexOf(' ',end):end;
        if(j<i+70)j=end;
        // Keep a surrogate pair together across pages.
        if(/[\uD800-\uDBFF]/.test(raw[j-1]))j++;
        pages.push(raw.slice(i,j).trim());i=j;
      }
      return pages;
    }
    function pageCount(){
      if(mode==='list')return Math.ceil(graph.nodes.length/4);
      if(mode==='note')return notePages().length;
      if(mode==='near')return M.layout(graph.nodes,here,true).pages;
      return 1;
    }
    function run(id){
      if(!graph)return;
      if(id.startsWith('mapNode:'))return visit(Number(id.slice(8)));
      if(id==='mapCenter'){if(here===0)change('all');else visit(0);return}
      if(id==='mapParent'){if(here!==0)visit(selected().parent);else notice('Tu es au centre.');return}
      if(id==='mapBack'){
        if(mode==='note'||mode==='list')change('near');
        else if(here!==0)visit(selected().parent);else change('all');
        return;
      }
      if(id==='mapNext'||id==='mapPrev'){
        const pages=pageCount();page=(page+(id==='mapNext'?1:-1)+pages)%pages;draw();return;
      }
      const next={mapList:'list',mapAll:'all',mapNote:'note',mapNear:'near',map:'all'}[id];
      if(next)change(next);
    }
    function hear(raw){
      const {id,label}=M.command(raw);
      if(['center','projects'].includes(id))return id;
      if(!graph)return;
      if(id==='mapName'){
        const i=M.identify(graph.nodes,label);
        if(i===null){notice('Précise la bulle ou vise « Liste ».');return}
        visit(i);return;
      }
      run(id);
    }
    function svg(parent,name,attrs){
      const el=document.createElementNS('http://www.w3.org/2000/svg',name);
      for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
      parent.append(el);return el;
    }
    function plot(parent){
      const near=mode==='near',{nodes}=graph;
      const layout=M.layout(nodes,here,near,page);
      const board=make(parent,'div','mStage'+(near?' mNear':'')+(layout.dots.length>16?' mMany':''));
      const paths=svg(board,'svg',{viewBox:'0 0 100 100',preserveAspectRatio:'none','aria-hidden':'true'});
      const coords=new Map(layout.dots.map(pt=>[pt.i,pt]));
      for(const [start,end] of layout.edges){
        const a=coords.get(start),b=coords.get(end),[c,d]=M.controlPoints(a,b);
        const active=here===start||here===end;
        svg(paths,'path',{d:'M '+a.x+' '+a.y+' C '+c.x+' '+c.y+' '+d.x+' '+d.y+' '+b.x+' '+b.y,
          stroke:nodes[end].color,fill:'none','stroke-width':active?2.3:1.4,opacity:active?.85:.5,
          'vector-effect':'non-scaling-stroke','stroke-linecap':'round'});
      }
      // Render the active bubble last. A dense branch always has a list fallback.
      for(const pt of [...layout.dots.filter(p=>p.i!==here),coords.get(here)]){
        const n=nodes[pt.i];
        const button=control(board,'mapNode:'+n.i,'','mNode'+(n.i===0?' mOrigin':'')+(n.i===here?' mHere':''),n.label);
        button.style.left=pt.x+'%';button.style.top=pt.y+'%';button.style.setProperty('--mc',n.color);
        make(button,'span','mCaption',n.label);
      }
      const moi=make(board,'span','mMoi','Moi'),pt=coords.get(movement?.path[0]??here)||coords.get(here);
      moi.style.left=pt.x+'%';moi.style.top=pt.y+'%';
    }
    function pane(parent){
      if(!graph){
        const box=make(parent,'div','dDialog');
        make(box,'strong','','Ma carte VR');
        make(box,'p','',message||'Ouvre Synapse pour retrouver tes bulles sur cet appareil.');
        control(box,'mapSetup','Préparer ma carte','dMint');return;
      }
      if(mode==='list'){
        const list=make(parent,'div','dEntries');
        for(const n of graph.nodes.slice(page*4,page*4+4)){
          const b=control(list,'mapNode:'+n.i,'','dItem',n.label);
          make(b,'span','mPip').style.background=n.color;
          const info=make(b,'span','dInfo');
          make(info,'b','',n.label);make(info,'small','',n.i===0?'Centre':graph.nodes[n.parent].label);
          make(b,'span','',n.i===here?'Moi':'→');
        }
      }else if(mode==='note'){
        const box=make(parent,'div','mNote');
        make(box,'strong','',selected().label);
        make(box,'p','',notePages()[page]);
      }else plot(parent);
      const controls=make(parent,'div','dRow mToolbar');
      if(mode==='note'||mode==='list')control(controls,'mapNear','Carte');
      else{
        control(controls,'mapCenter','Centre');
        if(here&&pageCount()===1)control(controls,'mapParent','Parent');
        control(controls,mode==='all'?'mapNear':'mapAll',mode==='all'?'Autour de moi':'Tout voir','dWide');
      }
      const pages=pageCount();
      if(pages>1){
        control(controls,'mapPrev','‹','','Page précédente');
        make(controls,'span','mCount',(page+1)+'/'+pages);
        control(controls,'mapNext','›','','Page suivante');
      }
    }
    function bar(parent){
      if(!graph)return;
      control(parent,mode==='list'?'mapAll':'mapList',mode==='list'?'Tout voir':'Liste','dAccent');
      control(parent,mode==='note'?'mapNear':'mapNote',mode==='note'?'Autour de moi':'Note','dMint');
    }
    // JSON and offline copies remain isolated. "Moi" is draggable from
    // either lens, but a drop never writes to the real map or the JSON.
    let drag=null;
    function bind(root,eyes,active,block){
      function clearDrag(){
        drag=null;
        for(const eye of eyes)eye.querySelector('.mMoi')?.classList.remove('isHeld');
      }
      root.addEventListener('pointerdown',e=>{
        if(drag||!active()||!graph||e.button>0)return;
        const dot=e.target.closest('.mMoi');if(!dot)return;
        const r=dot.parentNode.getBoundingClientRect();
        const layout=M.layout(graph.nodes,here,mode==='near',page);
        drag={id:e.pointerId,r,layout,x:e.clientX,y:e.clientY};movement=null;
        for(const eye of eyes)eye.querySelector('.mMoi')?.classList.add('isHeld');
        block();e.preventDefault();
        try{root.setPointerCapture(e.pointerId)}catch{}
      });
      root.addEventListener('pointermove',e=>{
        if(!drag||e.pointerId!==drag.id||!active())return;
        const r=drag.r;
        const x=Math.min(100,Math.max(0,(e.clientX-r.left)/r.width*100));
        const y=Math.min(100,Math.max(0,(e.clientY-r.top)/r.height*100));
        for(const eye of eyes){
          const dot=eye.querySelector('.mMoi');
          if(dot){dot.style.left=x+'%';dot.style.top=y+'%'}
        }
        e.preventDefault();
      });
      function release(e){
        if(!drag||e.pointerId!==drag.id)return;
        const {r,layout,x,y}=drag;clearDrag();
        if(!active()||!graph)return;
        if(e.type==='pointerup'){
          const p=SynapseTravel.nearestNode(layout.dots,e.clientX-r.left,e.clientY-r.top,
            n=>({x:n.x*r.width/100,y:n.y*r.height/100}),Math.max(25,Math.min(r.width,r.height)*.10));
          if(p&&(p.i!==here||Math.hypot(x-e.clientX,y-e.clientY)<4)){
            visit(p.i);movement=null;draw();block();return;
          }
        }
        draw();block();
      }
      for(const name of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(name,release);
    }
    return {bind,get dragging(){return !!drag},read,clear,loadFile,importData,run,hear,pane,bar,animate,title,summary,
      get loaded(){return !!graph},get imported(){return imported},
      get position(){return selected()?.label||''}};
  }
  return {mount};
})();
