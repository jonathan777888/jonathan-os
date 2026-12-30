// This extension runs in the same closure as Synapse, only inside the
// same-origin map viewport. There is one tree, one progress store and one
// instance of the editor, music player, mission logic and account checks.
let synVr=null;
function synVrInstall(){
 if(window===window.parent)return;
 let frame;
 try{frame=window.frameElement}catch{return}
 if(!frame||frame.id!=='synapseLiveVR'||typeof frame.connectMap!=='function')return;
 const guard=()=>{
  const c=window.SecondBrainCloudV52;
  try{
   if(c?.hasOtherAccountData?.())return 'account';
   if(c?.isRestorePending?.())return 'refresh';
   return '';
  }catch{return 'account'}
 };
 const allowed=()=>!guard();
 const host=frame.connectMap;
 if(!allowed()){host(null,guard());return}
 const travel=SynapseTravel;
 synMinimalEl('style',/* NATIVE_STYLE */,document.head);
 const menu=$('.syn-min-menu',page);
 const shortcut=(p,label,fn)=>synMinimalButton(p,label,fn);
 const toolbar=synMinimalEl('div',null,null,'sv-actions');
 const software=()=>graph.nodes.find(n=>!n.center&&/^software\b.*full[ -]?stack/i.test(n.label))||
  graph.nodes.find(n=>!n.center&&/^software(?:\s*&\s*devops engineer)?$/i.test(n.label.trim()))||graph.nodes.find(n=>!n.center&&academyIsEngineering(n.label));
 const awards=shortcut(toolbar,'🏆 Software · Trophées',trophies);awards.className='sv-reward-open';
 shortcut(toolbar,'＋ Bulle',()=>{close();editBubble(nodes.get('centre'),true)});
 shortcut(toolbar,'Déplacer les bulles',()=>{close();setMoveBubbles(true);tell('Glisse une bulle, puis touche Terminer.')});
 shortcut(toolbar,'Historique',()=>{close();window.SynapseArchiveBridge.history()});
 shortcut(toolbar,'Kaizen',()=>outside('kaizen'));
 shortcut(toolbar,'Mon prochain geste',()=>{
  if(!allowed())return;
  const hint=window.WelsonLinks?.advice('synapse');
  tell(hint?.tip||'Choisis un repère dans Kaizen pour adapter tes prochaines missions.');
 });
 menu.prepend(toolbar);
 const opt=$('[data-do="fullscreen"]',menu);if(opt)opt.classList.add('sv-skip');
 document.body.append(page);page.classList.add('sv-native');stage.append(menu);
 // Keep the original stage first in document order. Mirror its SVG through
 // <use> and copy only the visible controls. No second app or account session.
 const other=synMinimalEl('div',null,page,'syn-stage');
 other.setAttribute('aria-hidden','true');
 const ns='http://www.w3.org/2000/svg';
 const copy=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
 layer.id='synVrWorld';use.setAttribute('href','#synVrWorld');copy.append(use);other.append(copy);
 const stages=[stage,other],pellets=stages.map(target=>{
  const b=shortcut(target,'',()=>{});b.className='sv-grip';b.setAttribute('aria-label','Moi');b.title='Glisse Moi le long des liens';
  b.setAttribute('aria-description',b.title);
  synMinimalEl('b','Moi',b);b.tabIndex=-1;return b;
 });
 // Both eyes receive exactly the same fixed, non-interactive reminder.
 const ransomLights=stages.map(s=>{
  const reminder=synMinimalEl('aside',null,s,'sv-ransom');reminder.hidden=true;
  synMinimalEl('strong','Par le sacrifice de Jésus-Christ',reminder);
  synMinimalEl('span','Jean 14:6 · Le chemin vers Jéhovah',reminder);
  return reminder;
 });
 ransomLights[1].setAttribute('aria-hidden','true');
 const mirror=synMinimalEl('aside',null,other,'syn-panel sv-mirror');mirror.hidden=true;
 let voicePending=[],reported='',idle=false,gesture=null,held=null,journey=null,labels=[],buttonMap=new Map(),seq=0;
 let bridge=null,refreshId=0,screenChange=false,field=null,keyboard=null,stale=false;
 let stageSize='',lastMode='',lastPage=null;
 const ids=new WeakMap();
 const point=n=>({x:camera.x+n.x*camera.z,y:camera.y+n.y*camera.z});
 const local=p=>({x:(p.x-camera.x)/camera.z,y:(p.y-camera.y)/camera.z});
 const current=()=>attentionNode(edges.get(xp.edge),xp.t,nodes);
 const bead=()=>{const e=edges.get(xp.edge);return e?point(pos(e,xp.t)):null};
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const toScreen=(e,s)=>{const r=s.getBoundingClientRect();return {x:e.clientX-r.left-s.clientLeft,y:e.clientY-r.top-s.clientTop}};
 const face=()=>keyboard||(!menu.hidden?menu:!panel.hidden?panel:null);
 const theme=()=>face()?'panel':moveBubbles?'arrange':'map';
 const shelf=synVrShelf({panel,mirror,allowed,update:()=>{screenChange=true;update()},account:()=>outside('account')});
 function trophies(){
  if(!allowed()||idle||gesture||keyboard)return;
  if(!software()){tell('Ouvre ta carte avec la bulle Software.');return}
  cancelMotion();close();draw();shelf.open();
 }
 function tell(text){bridge?.notice(text)}
 function outside(target){
  if(target==='bible'&&!canOpenBibleCanvas()){tell('Ramène Moi au centre.');return}
  bridge?.outside(target);
 }
 function update(){
  if(!bridge||idle||refreshId)return;
  refreshId=requestAnimationFrame(()=>{
   refreshId=0;if(idle)return;
   if(!allowed()){bridge.blocked(guard());return}
   const next=theme(),sheet=face(),changed=next!==lastMode||sheet!==lastPage;
   syncRansomLight(current());
   if(lastPage!==sheet){lastPage=sheet;screenChange=true}
   lastMode=next;
   if(sheet)syncSheet(sheet);else mirror.hidden=true;
   bridge.changed(changed,screenChange);screenChange=false;
  });
 }
 // Attention (the actual position of Moi), not a selected bubble, controls the light.
 function syncRansomLight(active){
  const atFather=!!active?.center,hide=!atFather||!!face();
  for(let i=0;i<stages.length;i++){
   stages[i].classList.toggle('sv-ransom-lit',atFather);
   if(ransomLights[i].hidden!==hide)ransomLights[i].hidden=hide;
  }
 }
 function painted(active){
  if(idle)return;
  const r=svg.getAttribute('viewBox');
  if(copy.getAttribute('viewBox')!==r)copy.setAttribute('viewBox',r);
  other.classList.toggle('syn-motion-paused',stage.classList.contains('syn-motion-paused'));
  other.classList.toggle('syn-move-bubbles',moveBubbles);
  // Chrome does not inherit outer CSS selectors into the <use> tree.
  // Apply shared attributes before painting the second lens.
  for(const t of $$('[data-node]>text:not([data-skill-count]):not([data-academy-rank]),[data-marble]',layer))t.setAttribute('display','none');
  for(const line of $$('g > path[stroke-linecap="round"]',layer)){
   line.setAttribute('vector-effect','non-scaling-stroke');
   line.setAttribute('stroke-width','1.45');
   if(line.getAttribute('opacity')==='.3')line.setAttribute('opacity','.68');
  }
  for(const group of $$('[data-node]',layer)){
   const node=graph.nodes[+group.dataset.node];
   if(!node||group.hasAttribute('data-sv-painted'))continue;
   group.setAttribute('data-sv-painted','1');
   group.setAttribute('opacity','1');
   const ring=$('circle[stroke][fill="#111b31"],circle[stroke][fill="#282645"]',group);
   if(ring){
    ring.setAttribute('stroke-width',node.center?'2.6':'1.8');
    ring.setAttribute('vector-effect','non-scaling-stroke');
   }
   const dot=document.createElementNS(ns,'circle');
   dot.setAttribute('cx',node.x);dot.setAttribute('cy',node.y);
   dot.setAttribute('r',node.center?17:11);
   dot.setAttribute('fill',node.color);dot.setAttribute('opacity','.92');group.append(dot);
  }
  const role=software();awards.hidden=!role;
  syncRansomLight(active);
  const p=bead();
  for(const b of pellets){
   b.hidden=!p;b.classList.toggle('sv-held',!!held||gesture?.kind==='marble');
   if(p){b.style.left=p.x+'px';b.style.top=p.y+'px'}
  }
  if(labels.length!==graph.nodes.length||labels.some((pair,i)=>pair.node!==graph.nodes[i])){
   for(const pair of labels)pair.els.forEach(el=>el.remove());
   labels=graph.nodes.map(n=>({node:n,els:stages.map(s=>synMinimalEl('span',n===role?'🏆 '+n.label:n.label,s,'sv-tag'))}));
  }
  const W=svg.clientWidth,H=svg.clientHeight;
  // Lay out a single set of labels, then use it for both eyes. Preserve the
  // active node, the origin and the grip even on a very small phone display.
  const zoomed=camera.z>.8||labels.length<26;
  const sizeKey=W+'-'+innerWidth;
  const pending=[],reserved=[];
  const box=(x,y,r)=>({x:x-r,y:y-r,w:2*r,h:2*r});
  if(p)reserved.push(box(p.x,p.y,pellets[0].offsetWidth*.43));
  if(!ransomLights[0].hidden){
   const light=ransomLights[0];
   reserved.push({x:light.offsetLeft,y:light.offsetTop,w:light.offsetWidth,h:light.offsetHeight});
  }
  for(const item of labels){
   const n=item.node,a=point(n),focus=active===n;
   const visible=a.x>=0&&a.y>=0&&a.x<=W&&a.y<=H;
   if(visible)reserved.push(box(a.x,a.y,Math.min(20,Math.max(4,(n.center?41:26)*camera.z))));
   if(!visible||(!focus&&!n.center&&!zoomed&&n!==role)){
    for(const el of item.els)el.hidden=true;
    continue;
   }
   if(!item.size||item.sizeKey!==sizeKey){
    item.els[0].hidden=false;
    item.sizeKey=sizeKey;item.size=null;
   }
   pending.push({item,a,focus,rank:focus?0:n.center?1:n===role?2:3});
  }
  for(const {item} of pending)if(!item.size){
   const el=item.els[0];
   if(el.offsetWidth)item.size={w:el.offsetWidth,h:el.offsetHeight};
  }
  const taken=[];
  const overlaps=(a,b)=>a.x<b.x+b.w+2&&a.x+a.w+2>b.x&&a.y<b.y+b.h+2&&a.y+a.h+2>b.y;
  for(const {item,a,focus} of pending.sort((a,b)=>a.rank-b.rank)){
   if(!item.size)continue;
   const {w,h}=item.size;
   const gap=Math.min(25,Math.max(8,(item.node.center?41:26)*camera.z+4));
   const dx=gap+w/2,dy=gap+h/2;
   const slots=[[0,dy],[0,-dy],[dx,0],[-dx,0],[w/2,dy],[-w/2,dy],[w/2,-dy],[-w/2,-dy]];
   const candidates=slots.map(([dx,dy])=>({w,h,
     x:Math.round(Math.max(1,Math.min(W-w-1,a.x+dx-w/2))),
     y:Math.round(Math.max(1,Math.min(H-h-1,a.y+dy-h/2)))
   })).filter(r=>!taken.some(other=>overlaps(r,other)));
   const pos=candidates.find(r=>!reserved.some(other=>overlaps(r,other)))||
     (focus||item.node.center?candidates.find(r=>!p||!overlaps(r,reserved[0])):null);
   if(pos)taken.push(pos);
   for(const el of item.els){
    el.hidden=!pos;
    if(!pos){
     // A gaze or controller highlight reveals the name even in a dense cluster.
     el.style.left=Math.round(Math.max(w/2,Math.min(W-w/2,a.x)))+'px';
     el.style.top=Math.round(Math.max(0,Math.min(H-h,a.y>H/2?a.y-gap-h:a.y+gap)))+'px';
     continue;
    }
    el.classList.toggle('sv-here',focus);
    el.style.left=(pos.x+w/2)+'px';el.style.top=pos.y+'px';
   }
  }
  const name=active?.label||'En chemin';
  if(reported!==name){reported=name;if(!shelf.visible)bridge?.label(name)}
  if(!journey&&!gesture&&!held)update();
 }
 function layout(width,reset=false){
  const px=Math.max(50,Math.round(width));
  page.style.setProperty('--lens-width',px+'px');
  const size=svg.clientWidth+'x'+svg.clientHeight;
  if(!svg.clientWidth||!svg.clientHeight)return;
  if(reset||size!==stageSize){
   stageSize=size;lastStageSize={w:w(),h:h()};fit();
  }
  update();
 }
 function close(){
  voicePending=[];shelf.clear();
  stopTyping(false);synMinimalCloseMenu();chosen=null;panel.hidden=true;screenChange=true;update();
 }
 function details(n){
  if(!n){tell('Choisis une bulle ou ouvre Liste.');return}
  close();inspect(n);
  const group=$('details.syn-min-group',panel);
  if(group){
   const note=$('p',group);
   if(note){note.classList.add('sv-body');$('h3',panel)?.after(note)}
   const row=synMinimalEl('div',null,null,'sv-actions');
   const add=$$('button',group).find(b=>b.textContent.startsWith('+ Ajouter'));
   const edit=$$('button',group).find(b=>b.textContent.startsWith('Modifier le sujet'));
   const music=$$('button',group).find(b=>b.textContent.includes('Musique de cette bulle'));
   if(edit){edit.textContent='Modifier';row.append(edit)}
   if(add){add.textContent=n.center?'＋ Bulle':'＋ Sous-bulle';row.append(add)}
   if(music){music.textContent='Musique';row.append(music)}
   group.before(row);
  }
  if(n===software()){
   const actions=synMinimalEl('div',null,null,'sv-actions');
   shortcut(actions,'🏆 Trophées Software',trophies).className='sv-reward-open';
   $('h3',panel).after(actions);
  }
  panel.scrollTop=0;update();
 }
 function catalogue(){
  close();panel.replaceChildren();
  synMinimalEl('h3','Mes bulles',panel);
  const list=synMinimalEl('div',null,panel,'sv-list');
  for(const n of graph.nodes){
   const b=shortcut(list,n===software()?'🏆 '+n.label:n.label,()=>{close();visit(n)});b.style.setProperty('--hue',n.color);
  }
  panel.hidden=false;panel.scrollTop=0;update();
 }
 function commit(){
  score();save();draw();update();
 }
 function cancelMotion(rollback=true){
  if(journey){cancelAnimationFrame(journey.id);journey=null}
  const moving=gesture||held;
  if(moving&&rollback){
   if(moving.kind==='node'){moving.n.x=moving.ox;moving.n.y=moving.oy}
   if(moving.previous)Object.assign(xp,moving.previous);
  }
  gesture=null;held=null;
 }
 function inSight(n){
  const p=point(n);
  return p.x>=12&&p.x<w()-12&&p.y>=12&&p.y<h()-12;
 }
 function visit(n,inspectAgain=true){
  if(!n)return;
  const start=edges.get(xp.edge);
  if(!start)return details(n);
  cancelMotion(false);
  if(!inSight(n))fit();
  const path=travel.route(graph,start,xp.t,n.id);
  if(!path.length){
   commit();if(inspectAgain)details(n);return;
  }
  const speed=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.max(350,Math.min(850,3600/path.length));
  const run=journey={id:0},begin=performance.now();let passed=0;
  function tick(time){
   if(journey!==run||idle)return;
   if(!allowed()){cancelMotion(false);return}
   const at=speed?Math.max(0,(time-begin)/speed):path.length;
   while(passed<Math.min(path.length,Math.floor(at))){
    const step=path[passed++];
    if(edges.get(step.edge.id)!==step.edge){journey=null;draw();return}
    xp.edge=step.edge.id;xp.t=step.end;score();
   }
   if(passed>=path.length){journey=null;save();draw();update();if(inspectAgain&&n===software())details(n);return}
   const s=path[passed],u=at-passed;
   if(edges.get(s.edge.id)!==s.edge){journey=null;draw();return}
   xp.edge=s.edge.id;xp.t=s.begin+(s.end-s.begin)*u*u*(3-2*u);
   draw();run.id=requestAnimationFrame(tick);
  }
  tick(begin);
 }
 function near(p,r=18){return travel.nearestNode(graph.nodes,p.x,p.y,point,r)}
 function follow(g,p){
  const raw=local(p);
  let edge=edges.get(xp.edge);if(!edge)return;
  // Interpolate sparse pointer events, including a quick pass through a fork.
  const tail=g.last||bead()||p,steps=Math.min(32,Math.max(1,Math.ceil(dist(tail,p)/8)));
  for(let i=1;i<=steps;i++){
   const q=steps===i?raw:local({x:tail.x+(p.x-tail.x)*i/steps,y:tail.y+(p.y-tail.y)*i/steps});
   const next=travel.follow(graph,edge,xp.t,e=>nearest(e,q.x,q.y));
   edge=next.edge;xp.edge=edge.id;xp.t=next.t;
  }
  g.last=p;
  const dest=near(p,Math.min(19,Math.max(10,24*camera.z)));
  g.dest=dest;
  if(dest&&edge.a===dest.id)xp.t=0;
  if(dest&&edge.b===dest.id)xp.t=1;
  draw();
 }
 function pick(g,p){
  const target=near(p,19);
  gesture=null;held=null;
  if(target)visit(target,false);else commit();
  prepareCenterAudio();syncBubbleMusic(true);
 }
 function startHand(){
  if(!bead())return;
  if(held){pick(held,held.last||bead());return}
  cancelMotion(false);close();
  held={kind:'marble',previous:{...xp},anchor:null,time:0,didMove:false};
  draw();tell('Vise une bulle et reste immobile pour déposer Moi.');
 }
 function guide(x,y,time,dwell){
  if(!held||idle)return null;
  const r=svg.getBoundingClientRect(),p={x:x-r.left,y:y-r.top};
  if(p.x<0||p.y<0||p.x>r.width||p.y>r.height){held.anchor=null;return null}
  if(!held.anchor||dist(p,held.anchor)>7){
   if(held.anchor)held.didMove=true;
   held.anchor=p;held.time=time;
  }
  if(!held.didMove)return 0;
  if(!held.last||dist(held.last,p)>.9)follow(held,p);
  const t=Math.min(1,(time-held.time)/dwell);
  if(t>=1)pick(held,p);
  return t;
 }
 function down(e){
  if(face())return;
  if(idle||gesture||e.button>0||!allowed()){e.stopImmediatePropagation();return}
  const surface=stages.find(s=>s.contains(e.target));if(!surface)return;
  const p=toScreen(e,surface),b=bead(),n=near(p,Math.min(40,Math.max(17,30*camera.z)));
  const ball=!moveBubbles&&b&&(dist(b,p)<=Math.max(21,pellets[0].offsetWidth/2)||e.target.closest('.sv-grip'));
  cancelMotion(false);
  const g=gesture={id:e.pointerId,surface,p,kind:'pan',cx:camera.x,cy:camera.y,moved:false};
  if(ball){g.kind='marble';g.previous={...xp};prepareCenterAudio()}
  else if(n&&moveBubbles){
   if(n.center||n.sourceId==null){gesture=null;tell('Le centre reste fixe.');e.stopImmediatePropagation();return}
   Object.assign(g,{kind:'node',n,nodeId:n.id,ox:n.x,oy:n.y});
  }else if(n){g.kind='visit';g.n=n}
  e.preventDefault();e.stopImmediatePropagation();try{surface.setPointerCapture(e.pointerId)}catch{}
  bridge?.touch();painted(current());
 }
 function changePointer(e){
  const g=gesture;if(!g||e.pointerId!==g.id)return;
  e.stopImmediatePropagation();e.preventDefault();
  const p=toScreen(e,g.surface);
  if(!g.moved&&dist(g.p,p)<(g.kind==='marble'&&e.pointerType==='touch'?7:3))return;
  g.moved=true;
  if(g.kind==='marble'){follow(g,p);return}
  if(g.kind==='node'){
   g.n.x=g.ox+(p.x-g.p.x)/camera.z;g.n.y=g.oy+(p.y-g.p.y)/camera.z;
  }else{
   camera.x=g.cx+p.x-g.p.x;camera.y=g.cy+p.y-g.p.y;
  }
  draw();
 }
 function up(e){
  const g=gesture;if(!g||g.id!==e.pointerId)return;
  if(e.type==='pointerup')changePointer(e);
  e.stopImmediatePropagation();
  if(e.type!=='pointerup'){cancelMotion();draw();return}
  gesture=null;
  if(g.kind==='marble'){
   if(g.moved)pick(g,toScreen(e,g.surface));
   else{draw();tell('Glisse Moi le long des liens.')}
  }else if(g.kind==='node'){
   if(!canEdit()){finishBubbleDrag(g,true);return}
   finishBubbleDrag(g,false);
  }else if(g.kind==='visit'&&!g.moved)visit(g.n);
  else update();
 }
 for(const surface of stages){
  surface.addEventListener('pointerdown',down,true);
  surface.addEventListener('pointermove',changePointer,true);
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(kind,up,true);
 }
 other.addEventListener('wheel',e=>{if(!face()){e.preventDefault();zoom(e.deltaY<0?1.1:1/1.1)}},{passive:false});
 function canEdit(){
  if(stale||!allowed()){tell('Carte modifiée ailleurs. Rouvre Synapse avant de modifier.');return false}
  return true;
 }
 // A second tab may have replaced the stored tree while an edit was open.
 window.addEventListener('storage',e=>{
  shelf.check();
  if(e.key===SOURCE||e.key===null){
   stale=true;cancelMotion();close();tell('Carte actualisée. Rouvre-la pour modifier.');
  }
 });
 page.addEventListener('submit',e=>{
  if(!canEdit()){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 window.addEventListener('secondbrain:auth-change',()=>{shelf.check();if(!allowed())bridge?.blocked(guard())});
 window.addEventListener('pageshow',shelf.check);
 window.addEventListener('focus',shelf.check);


 // The mirror never owns a form, a file picker or a separate event handler.
 // Route input to the sole live control, keep scroll and field values aligned.
 const selector='button,a[href],summary,input,select,textarea';
 function syncSheet(sheet){
  mirror.hidden=false;mirror.className=sheet.className+' sv-mirror';
  const children=[...sheet.children].map(n=>n.cloneNode(true));
  mirror.replaceChildren(...children);
  for(const el of $$('*',mirror)){
   for(const a of [...el.attributes]){
    if(/^(?:id|for|name|autofocus|form|on\w+|data-.+)$/i.test(a.name))el.removeAttribute(a.name);
   }
   if(el.matches(selector)){el.tabIndex=-1;el.removeAttribute('href')}
  }
  const fields=$$('input,textarea,select',mirror);
  $$('input,textarea,select',sheet).forEach((el,i)=>{
   const dst=fields[i];if(!dst||el.type==='file'||el.type==='password')return;
   dst.value=el.value;dst.checked=el.checked;dst.scrollTop=el.scrollTop;
  });
  mirror.scrollTop=sheet.scrollTop;
 }
 function isText(el){return el?.matches('textarea,input[type="text"],input[type="search"],input:not([type])')}
 function activate(el){
  if(!el||el.disabled)return;
  if(isText(el)){typeOn(el);return}
  if(el.matches('select')){
   if(el.options.length){
    el.selectedIndex=(el.selectedIndex+1)%el.options.length;
    el.dispatchEvent(new Event('change',{bubbles:true}));
   }
   return;
  }
  if(el.type==='range'){
   el.value=String(+el.value>=+el.max?+el.min:Math.min(+el.max,+el.value+10));
   el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));return;
  }
  el.click();
 }
 mirror.addEventListener('click',e=>{
  e.preventDefault();e.stopImmediatePropagation();
  const x=e.clientX-other.getBoundingClientRect().left+stage.getBoundingClientRect().left;
  const el=document.elementFromPoint(x,e.clientY)?.closest(selector);
  if(el&&face()?.contains(el))activate(el);
 },true);
 mirror.addEventListener('scroll',()=>{
  const s=face();if(s&&Math.abs(s.scrollTop-mirror.scrollTop)>1){s.scrollTop=mirror.scrollTop;bridge?.changed(false,false)}
 });
 function watch(el){
  new MutationObserver(()=>{
   if(face()===el||lastPage===el||!face()&&!mirror.hidden)update();
  }).observe(el,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden','disabled','aria-pressed','aria-expanded']});
  el.addEventListener('scroll',()=>{
   if(face()===el){mirror.scrollTop=el.scrollTop;bridge?.changed(false,false)}
  });
  el.addEventListener('input',update);
  el.addEventListener('change',update);
  el.addEventListener('click',e=>{
   const a=e.target.closest('a');
   if(a?.hasAttribute('data-syn-lab')||a?.getAttribute('href')?.startsWith('./mes-projets')){
    e.stopImmediatePropagation();e.preventDefault();synStudioNode=(nodes.get(chosen)||software())?.id||null;bridge.projects();return;
   }
   const b=e.target.closest('button');
   if(b?.textContent.trim()==='Mes projets'){e.stopImmediatePropagation();e.preventDefault();close();bridge.projects();return}
   if(b&&/Kaizen/.test(b.textContent)){e.stopImmediatePropagation();e.preventDefault();outside('kaizen');return}
   if(b?.dataset.jehovahWorkshops==='1'||b?.dataset.faithCenter==='1'){
    const hub=b.dataset.faithCenter==='1';
    e.stopImmediatePropagation();e.preventDefault();
    // Browser confirmation dialogs can close fullscreen even on cancel.
    // Keep the decision on the mirrored panel, including touch and gaze.
    panel.replaceChildren();
    synMinimalEl('h3',hub?'Ouvrir l’espace Jéhovah en quittant la VR ?':'Ouvrir les 20 ateliers en quittant la VR ?',panel);
    const row=synMinimalEl('div',null,panel,'sv-actions');
    shortcut(row,'Rester en VR',()=>details(nodes.get('centre')));
    shortcut(row,'Ouvrir en 2D',()=>{if(allowed()&&!idle){if(hub)outside('jehovah-hub');else outside('jehovah-ateliers')}});
    panel.scrollTop=0;screenChange=true;update();return
   }
   if(b?.dataset.do==='bible-canvas'){e.stopImmediatePropagation();e.preventDefault();outside('bible');return}
   if(b?.dataset.do==='move-bubbles')close();
   if(isText(e.target)){e.preventDefault();typeOn(e.target);return}
   if(b?.dataset.do&&['fit','plus','minus','refresh','home'].includes(b.dataset.do))close();
   if(a){a.target='_blank';a.rel='noopener noreferrer'}
   update();
  },true);
 }
 watch(menu);watch(panel);
 // Editor text is kept in its original input. Only the explicit submit button
 // can commit to the app; voice and dwell never auto-submit the form.
 function stopTyping(accept){
  if(!keyboard)return;
  const el=field,txt=$('.sv-input',keyboard).value;
  keyboard.remove();keyboard=null;field=null;
  if(accept&&el?.isConnected){
   el.value=txt;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
  }
  screenChange=true;update();
 }
 function typeOn(el){
  if(keyboard||!el||el.readOnly)return;
  el.blur();field=el;
  keyboard=synMinimalEl('aside',null,stage,'syn-panel sv-typing');
  const line=synMinimalEl('textarea',null,keyboard,'sv-input');
  line.setAttribute('aria-label',el.placeholder||'Texte');line.value=el.value;
  line.inputMode='none';line.spellcheck=false;
  const rows=synMinimalEl('div',null,keyboard,'sv-rows');
  const toolbar=synMinimalEl('div',null,keyboard,'sv-grid');
  let cap=false,num=false;
  const press=s=>{
   const a=line.selectionStart,b=line.selectionEnd;
   const start=s===null&&a===b?Math.max(0,a-(/[\uDC00-\uDFFF]/.test(line.value[a-1]||'')?2:1)):a;
   line.setRangeText(s??'',start,b,'end');line.scrollTop=line.scrollHeight;update();
  };
  const paint=()=>{
   rows.replaceChildren();
   for(const keys of num?['1234567890','!?-+=#%&()','@/.:_;,€$']:['qwertyuiop','asdfghjkl','zxcvbnm,.','éèàçêôùîâ’']){
    const row=synMinimalEl('div',null,rows,'sv-grid');
    for(const k of cap?keys.toUpperCase():keys)shortcut(row,k,()=>press(k));
   }
   update();
  };
  shortcut(toolbar,'⇧',()=>{cap=!cap;paint()});
  shortcut(toolbar,'123',()=>{num=!num;paint()});
  shortcut(toolbar,'Espace',()=>press(' '));
  shortcut(toolbar,'⌫',()=>press(null));
  shortcut(toolbar,'Annuler',()=>stopTyping(false));shortcut(toolbar,'OK',()=>stopTyping(true));
  paint();line.setSelectionRange(line.value.length,line.value.length);
  line.addEventListener('input',update);
  keyboard.addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault()});
  line.focus({preventScroll:true});update();
 }
 function run(id){
  if(!allowed()){bridge.blocked(guard());return}
  if(gesture)return;
  if(id==='back'){
   if(keyboard)stopTyping(false);
   else if(held){cancelMotion();draw()}
   else if(face())close();
   else if(moveBubbles)setMoveBubbles(false);
   else fit();
   return;
  }
  if(id==='up'||id==='down'){
   const el=face();if(el)el.scrollBy(0,(id==='up'?-1:1)*el.clientHeight*.72);return;
  }
  if(id.startsWith('btn:'))return activate(buttonMap.get(id));
  if(id==='grip')return startHand();
  if(id==='rewards')return trophies();
  if(id.startsWith('node:')){
   const n=graph.nodes[Number(id.slice(5))];if(!n)return;
   if(moveBubbles){tell('Glisse la bulle au doigt pour la placer.');return}
   if(held)pick(held,point(n));else visit(n);return;
  }
  if(held){cancelMotion();draw()}
  if(id==='menu'){close();menu.hidden=false;menu.scrollTop=0;update();return}
  if(id==='done'){setMoveBubbles(false);return}
  if(id==='note')return details(current());
  if(id==='list')return catalogue();
  if(id==='home'){close();visit(nodes.get('centre'),false);return}
  if(id==='fit'){close();fit();return}
  if(id==='near'){
   close();const p=bead();if(!p)return;
   const focus=local(p);camera.z=Math.max(.92,camera.z*1.45);
   camera.z=Math.min(camera.z,2.6);camera.x=w()/2-focus.x*camera.z;camera.y=h()/2-focus.y*camera.z;draw();return;
  }
  if(id==='plus'||id==='minus')zoom(id==='plus'?1.35:1/1.35);
 }
 function targets(){
  const result=[],sheet=face();buttonMap=new Map();
  const add=(id,a,b,r)=>result.push({id:'syn:'+id,pair:[a,b],left:r.left,top:r.top,right:r.right,bottom:r.bottom});
  if(sheet){
   const area=sheet.getBoundingClientRect(),clones=$$('button,summary,input,select,textarea,a',mirror);
   $$('button,summary,input,select,textarea,a',sheet).forEach((el,i)=>{
    if(el.disabled||el.hidden)return;
    const r=el.getBoundingClientRect();
    if(!r.width||r.bottom<=area.top+3||r.top>=area.bottom-3)return;
    if(!ids.has(el))ids.set(el,'btn:'+(++seq));
    const id=ids.get(el);buttonMap.set(id,el);
    add(id,el,clones[i],{left:r.left,top:Math.max(area.top,r.top),right:r.right,bottom:Math.min(area.bottom,r.bottom)});
   });
   return result;
  }
  if(!moveBubbles&&!held&&!pellets[0].hidden)add('grip',...pellets,pellets[0].getBoundingClientRect());
  const bounds=svg.getBoundingClientRect();
  for(const [i,item] of labels.entries()){
   const p=point(item.node),r=Math.min(24,Math.max(13,camera.z*(i?26:40)));
   if(p.x<0||p.y<0||p.x>bounds.width||p.y>bounds.height)continue;
   const x=p.x+bounds.left,y=p.y+bounds.top;
   add('node:'+i,...item.els,{left:x-r,right:x+r,top:y-r,bottom:y+r});
  }
  return result;
 }
 function voiceCommand(raw){
  return synVoiceVR(raw,{allowed:()=>allowed()&&!idle&&!gesture&&!held,editing:()=>!!keyboard,details,visit,current,close,run,trophies,tell,outside,projects:()=>bridge.projects(),update,frame});
 }
 function hear(raw,cmd){
  const q=raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/[.!?]$/,'');
  if(keyboard){
   if(q==='ok'||q==='terminer')return stopTyping(true);
   if(q==='annuler')return stopTyping(false);
   const line=$('.sv-input',keyboard);
   line.setRangeText(raw.replace(/^(?:[ée]cris|dicte)\s+/i,''),line.selectionStart,line.selectionEnd,'end');update();return;
  }
  if(/^(?:(?:ouvre|montre|affiche) )?(?:mes |les )?trophees?(?: software)?$/.test(q))return run('rewards');
  if(shelf.hear(q))return;
  if(voiceCommand(raw))return;
  const extras={'prends moi':'grip','deplace moi':'grip','pose moi':'grip','menu':'menu','zoom avant':'plus','zoom arriere':'minus','agrandir':'plus','reduire':'minus'};
  if(Object.hasOwn(extras,q))return run(extras[q]);
  if(cmd.id==='projects'||cmd.id==='center')return cmd.id;
  if(cmd.id==='mapParent'){
   const parent=parentEdges.get(current()?.id)?.a;
   if(parent){close();visit(nodes.get(parent))}return;
  }
  const action={mapCenter:'home',mapBack:'back',mapAll:'fit',map:'fit',mapNear:'near',mapList:'list',mapNote:'note',mapNext:'down',mapPrev:'up'}[cmd.id];
  if(action)return run(action);
  if(cmd.id==='mapName'){
   const i=bridge.identify(graph.nodes,cmd.label);
   if(i==null){tell('Précise la bulle ou ouvre Liste.');return}
   close();visit(graph.nodes[i]);
  }
 }
 function hearSpeech(hypotheses,command){
  const execute=raw=>{if(voiceCommand(raw))return;return hear(raw,command(raw))};
  const raw=hypotheses[0]?.text||'';
  if(!allowed()||idle||gesture||held){tell('Commande bloquée.');return}
  if(keyboard)return hear(raw,command(raw));
  const pick=SynapseVoiceNavigation.confirmation(raw);
  if(voicePending.length&&pick!==null&&Number(hypotheses[0]?.confidence)>=0.85){
   if(pick===-1){close();tell('Commande annulée.');return}
   const c=pick===0?(voicePending.length===1?voicePending[0]:null):voicePending[pick-1];
   if(c){close();return execute(c.raw)}
  }
  // Preserve explicit headset controls, but never auto-route fuzzy mapName matches.
  const extra=t=>{
   const q=SynapseVoiceNavigation.normalize(t);
   if(/^(?:prends moi|deplace moi|pose moi|menu|agrandir|reduire|trophees software|mes trophees software)$/.test(q)||command(t).id!=='mapName')return 'vr:'+q;
   return null;
  };
  const result=SynapseVoiceNavigation.recognize(hypotheses,graph.nodes,synSoftware(),extra);
  tell('Entendu : '+raw.slice(0,120));
  if(result.auto){if(voicePending.length)close();return execute(result.choices[0].raw)}
  if(!result.choices.length){if(voicePending.length)close();tell('Non reconnu : '+raw.slice(0,100)+' · Réessaie ou utilise la commande écrite.');return}
  cancelMotion(false);close();voicePending=result.choices;panel.replaceChildren();panel.hidden=false;
  synMinimalEl('h3','Confirmer la commande',panel);
  synMinimalEl('p','Entendu : '+result.raw.slice(0,200),panel);
  voicePending.forEach((c,i)=>shortcut(panel,(i+1)+'. '+c.label,()=>{close();const next=execute(c.raw);if(next==='projects')bridge.projects();else if(next==='center')run('home')}));
  shortcut(panel,'Annuler',()=>{close();tell('Commande annulée.')});
  tell('Choisis une commande ou dis « option un ».');update();
 }
 const api={
  run,hear,hearSpeech,targets,guide,layout,
  get title(){return shelf.visible?'Software · Trophées':reported||'Synapse'},
  get mode(){return theme()},
  get holding(){return !!held},
  get dragging(){return !!gesture},
  get visible(){return !idle},
  get editing(){return !!keyboard},
  get rewards(){return shelf.visible},
  pause(){
   if(shelf.visible||voicePending.length)close();
   idle=true;cancelMotion();page.classList.remove('active');
   if(nativeTesting)finishNativeTest();
   if(!synStudioNode)synStudioNode=attentionNode(edges.get(xp.edge),xp.t,nodes)?.id||null;
   frame.chooseAudio?.(synStudioNode);stopWorship();stopWorkAudio();syncBubbleMusic(true);
  },
  resume(){panel?.querySelector('[data-desk-mission]')?.refreshScore?.();
   if(!allowed()){bridge.blocked(guard());return}
   idle=false;synStudioNode=null;page.classList.add('active');draw();update();
  }
 };
 synVr={painted,update,tell,resting:()=>idle,checkRewards:shelf.check};
 window.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select')&&e.key!=='Escape')return;
  if(e.key==='Escape'&&face()){e.preventDefault();run('back');return}
  bridge?.key(e);
 },true);
 for(const type of ['pointerdown','focusin']){
  stage.addEventListener(type,e=>{if(isText(e.target))e.target.inputMode='none'},true);
 }
 bridge=host(api);
 if(!bridge)return;
 const voicePanel=synMinimalEl('div',null,menu,'sv-voice-text');voicePanel.hidden=true;
 shortcut(toolbar,'Commande écrite',()=>{voicePanel.hidden=!voicePanel.hidden;update();if(!voicePanel.hidden)voicePanel.scrollIntoView({block:'nearest'})});
 synMinimalEl('p','Ex. Ouvre Software · Arrête la musique · Montre mes trophées',voicePanel);
 const command=synMinimalEl('input',null,voicePanel);command.type='text';command.maxLength=200;command.placeholder='Commande Synapse';command.setAttribute('aria-label','Commande écrite VR');
 shortcut(voicePanel,'Exécuter la commande',()=>{if(!voiceCommand(command.value))tell('Commande non reconnue. Dis ou écris le nom exact de la bulle.');});

 if(!page.classList.contains('active'))tab.click();
 if(!graph.nodes.length)refresh();
 layout(bridge.width(),true);painted(current());update();
}


