'use strict';
// Head pointing in a phone viewer. Relative bearing avoids a compass or a camera.
const DeskCore=(()=>{
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const rad=Math.PI/180;
  function angles({alpha,beta,gamma}){
    if(![alpha,beta,gamma].every(Number.isFinite))return null;
    const a=alpha*rad,b=beta*rad,g=gamma*rad;
    // W3C intrinsic Z-X-Y rotation, looking along -Z through the back of the phone.
    // The normal is independent of which edge of the phone is uppermost.
    const x=-Math.cos(a)*Math.sin(g)-Math.sin(a)*Math.sin(b)*Math.cos(g);
    const y=-Math.sin(a)*Math.sin(g)+Math.cos(a)*Math.sin(b)*Math.cos(g);
    const z=-Math.cos(b)*Math.cos(g);
    if(Math.hypot(x,y)<.15)return null;
    return {yaw:Math.atan2(x,y)/rad,pitch:Math.asin(clamp(z,-1,1))/rad};
  }
  function point(origin,now){
    const dx=((now.yaw-origin.yaw+540)%360)-180,dy=origin.pitch-now.pitch;
    return {x:clamp(.5+dx/42,.01,.99),y:clamp(.5+dy/36,.01,.99),
      away:Math.abs(dx)>29||Math.abs(dy)>26};
  }
  // A held target fires once. A stationary head can never repeatedly type or
  // activate a different key that has just appeared underneath the pointer.
  function dwell(){
    let key=null,since=0,lock=null,locked=false;
    function block(x,y){lock={x,y};locked=true;key=null}
    function update(id,x,y,time,delay){
      if(locked){
        if(Math.hypot(x-lock.x,y-lock.y)<.043)return {progress:0,fire:false};
        locked=false;
      }
      if(!id||key!==id){key=id;since=time;return {progress:0,fire:false}}
      const progress=clamp((time-since)/delay,0,1);
      if(progress===1){block(x,y);return {progress:1,fire:true}}
      return {progress,fire:false};
    }
    return {update,block,reset(){locked=false;key=null}};
  }
  function move(s,pos,direction){
    const at=clamp(pos,0,s.length);
    const start=at?s.lastIndexOf('\n',at-1)+1:0;
    const finish=s.indexOf('\n',at),end=finish<0?s.length:finish;
    const col=at-start;
    switch(direction){
      case 'line':return [start,end];
      case 'home':return [start,start];
      case 'end':return [end,end];
      case 'up':{
        const prev=start>1?s.lastIndexOf('\n',start-2)+1:0;
        const n=start===0?0:Math.min(start-1,prev+col);return [n,n];
      }
      case 'down':{
        const stop=s.indexOf('\n',end+1);
        const n=Math.min(stop<0?s.length:stop,end+1+col);return [n,n];
      }
      case 'left':{
        const n=Math.max(0,at-(/[\uDC00-\uDFFF]/.test(s[at-1]||'')?2:1));return [n,n];
      }
      case 'right':{
        const n=Math.min(s.length,at+(/[\uD800-\uDBFF]/.test(s[at]||'')?2:1));return [n,n];
      }
      default:return [at,at];
    }
  }
  function excerpt(text,a,b,cols,count){
    const lines=text.split('\n'),before=text.slice(0,a),row=before.split('\n').length-1;
    const col=a-before.lastIndexOf('\n')-1;
    const first=clamp(row-Math.floor((count-1)/2),0,Math.max(0,lines.length-count));
    const left=clamp(col-Math.floor(cols*.36),0,Math.max(0,lines[row].length-cols+1));
    const result=[];
    for(let i=first;i<Math.min(lines.length,first+count);i++){
      const active=i===row,l=active?left:0,v=lines[i].slice(l,l+cols);
      const from=active?col-l:v.length,to=active?Math.min(from+(b-a),v.length):from;
      result.push({number:i+1,active,before:v.slice(0,from),sel:v.slice(from,to),after:v.slice(to),
        clipped:l>0,more:lines[i].length>l+cols});
    }
    return {rows:result,line:row+1,column:col+1};
  }
  function nextTarget(rects,focused,direction){
    if(!rects.length)return null;
    const from=rects.find(b=>b.id===focused);
    if(!from)return rects[0].id;
    const axis=['left','right'].includes(direction)?'x':'y',cross=axis==='x'?'y':'x';
    const sign=['right','down'].includes(direction)?1:-1;
    let best=null,cost=Infinity;
    for(const item of rects){
      const dist=(item[axis]-from[axis])*sign;
      if(dist<3)continue;
      const off=Math.abs(item[cross]-from[cross]);
      const d=dist+off*1.65+(off>dist*2?200:0);
      if(d<cost){cost=d;best=item.id}
    }
    return best||from.id;
  }
  function padInput(pad){
    if(!pad)return null;
    const pressed=i=>pad.buttons?.[i]?.pressed,dx=pad.axes?.[0]||0,dy=pad.axes?.[1]||0;
    if(pressed(0))return 'select';
    if(pressed(1))return 'back';
    if(pressed(2))return 'voice';
    if(pressed(3))return 'center';
    if(pressed(12)||dy<-.55)return 'up';
    if(pressed(13)||dy>.55)return 'down';
    if(pressed(14)||dx<-.55)return 'left';
    if(pressed(15)||dx>.55)return 'right';
    return null;
  }
  function command(s){
    const q=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/[.!?]$/,'');
    const extra={'projets':'projects','mes projets':'projects','fichiers':'files','recentrer':'center',
      'recentre':'center','retour':'back','voir le code':'code','fermer le clavier':'code',
      'ouvrir le clavier':'keyboard','selectionne la ligne':'line','debut de ligne':'home','fin de ligne':'end',
      'gauche':'left','droite':'right','haut':'up','bas':'down','suivant':'pageNext','precedent':'pagePrev'};
    if(Object.hasOwn(extra,q))return {act:extra[q]};
    const m=q.match(/^(?:ouvre|ouvrir|open)\s+(.+)/);
    return m?{act:'open',arg:m[1]}:null;
  }
  return {angles,point,clamp,dwell,move,excerpt,nextTarget,padInput,command};
})();
if(typeof module!=='undefined')module.exports=DeskCore;
