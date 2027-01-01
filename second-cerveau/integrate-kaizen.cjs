/* Runs after the existing Academy integration on both published versions. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const relationLevel=require('./relation-level.cjs');
const labDir=path.join(__dirname,'source','engineering-lab');
const labSource=name=>fs.readFileSync(path.join(labDir,name),'utf8');
require(path.join(labDir,'checks.cjs'));
let labPage=labSource('index.html');
for(const [slot,file] of Object.entries({STYLE:'lab.css',DESK_STYLE:'desk.css',ENGINE:'engine.js',VOICE:'voice.js',DESK_CORE:'desk-core.js',TRAVEL:'travel.js',LIVE:'live-bridge.js',MAP_CORE:'map-core.js',MAP_UI:'map-vr.js',MAP_STYLE:'map.css',MISSION_CORE:'mission-core.js',MISSION_STYLE:'mission.css',MISSION_TESTS:'mission-tests.js',MISSIONS:'missions.js',DESK:'desk.js',UI:'lab.js'})){
 const body=labSource(file);
 if(file.endsWith('.js'))new vm.Script(body,{filename:file});
 assert.ok(!/<\/(script|style)/i.test(body),'Unexpected closing tag in '+file);
 labPage=once(labPage,'/* LAB_'+slot+' */',body);
}
// Keep the exact reviewed file for offline use. It must remain data inside the script.
const vrSource=labSource('synapse-vr-2d.html');
labPage=once(labPage,'/* LAB_PROJECT */',JSON.stringify(vrSource).replace(/</g,'\\u003c'));
for(const [,body] of labPage.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(body);
const src=path.join(__dirname,'kaizen-dashboard.js');
const code=fs.readFileSync(src,'utf8');new vm.Script(code);
const archiveSrc=path.join(__dirname,'synapse-archives.js');
new vm.Script(fs.readFileSync(archiveSrc,'utf8'));
const ar=require(archiveSrc);
const minimalSrc=path.join(__dirname,'synapse-minimal.js');
const liveMap=labSource('voice-navigation.js')+'\n'+labSource('mission-core.js')+'\n'+labSource('travel.js')+'\n'+labSource('vr-rewards.js')+'\n'+once(labSource('native-map.js'),'/* NATIVE_STYLE */',JSON.stringify(labSource('native-map.css')));
new vm.Script(liveMap);
const minimal=fs.readFileSync(minimalSrc,'utf8');new vm.Script(minimal);
require('node:child_process').execFileSync(process.execPath,[path.join(labDir,'windows-vr.test.cjs'),minimalSrc],{stdio:'inherit'});
const programPath=path.join(__dirname,'source','ece-program.js');
const courses={};vm.runInNewContext(fs.readFileSync(programPath,'utf8'),courses);
assert.equal(courses.SynapseECE.domains.length,17);
assert.equal(courses.SynapseECE.steps.length,7);
for(const lesson of courses.SynapseECE.domains){
 const [a,b]=lesson.controls.map(row=>row.slice(1));
 const runs=a.flatMap(x=>b.map(y=>lesson.run(x,y)));
 assert.ok(runs.every(items=>items.every(item=>Number.isFinite(item[1]))),lesson.name);
 assert.ok(runs.some(items=>items.every(item=>item[2]!==false)),lesson.name);
 assert.ok(runs.some(items=>items.some(item=>item[2]===false)),lesson.name);
}
const academySource=fs.readFileSync(path.join(__dirname,'source','pro-ece.html'),'utf8');
for(const [,body] of academySource.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(body);
const experiencePath=path.join(__dirname,'source','ece-experience.js');
new vm.Script(fs.readFileSync(experiencePath,'utf8'));
const fieldBridge=labSource('field-guide-bridge.js');new vm.Script(fieldBridge);
const fieldHTML=labSource('field-guide.html');for(const [,body] of fieldHTML.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(body);
assert.ok(minimal.includes('group.append(element)')&&minimal.includes('menu.hidden=true'));
const graph={nodes:[{id:'centre',center:true},{id:'a',sourceId:'a'},{id:'b',sourceId:'b'},{id:'c',sourceId:'c'}],edges:[{id:'ca',a:'centre',b:'a'},{id:'ab',a:'a',b:'b'},{id:'cc',a:'centre',b:'c'}]};
assert.deepEqual(ar.filterGraph(graph,new Set(['a'])).nodes.map(n=>n.id),['centre','c']);
assert.equal(ar.filterGraph(graph,new Set(['a'])).edges.length,1);
assert.equal(ar.filterGraph(graph,new Set(['b'])).nodes.length,3);
assert.equal(graph.nodes.length,4);
assert.equal(ar.filterGraph(graph,new Set(['centre'])).nodes.length,4);
const tree={id:'root',children:[{id:'a',title:'A',children:[{id:'b',title:'B'}]},{id:'c',title:'C'}]};
assert.deepEqual([...ar.hiddenTreeIds(tree,new Set(['a']))],['a','b']);
assert.deepEqual(ar.branchOf(tree,'a').map(n=>n.id),['a','b']);
assert.equal(ar.branchOf(tree,'root').length,0);
const record={id:'a',title:'A',archivedAt:'2026-12-16T12:00:00Z',restoredAt:null,branch:ar.branchOf(tree,'a')};
const restored=ar.restore([record],'a','2026-12-16T13:00:00Z');
assert.equal(ar.activeIds(restored).size,0);
assert.equal(ar.activeIds([record]).size,1);
assert.deepEqual(ar.parse(JSON.stringify({version:1,records:restored})),restored);
assert.throws(()=>ar.parse('{"version":1,"records":[{}]}'));
const kz=require(src);
assert.equal(kz.stageOf({attempts:[{level:0,result:'passed',score:90}]}),1);
assert.equal(kz.stageOf({attempts:[{level:1,result:'passed',score:90}]}),0);
assert.equal(kz.stageOf({attempts:[{level:0,result:'passed',score:90,review:true}]}),0);
const sample=kz.collect({children:[{id:'test',title:'Test'}]},{'b:test':[{id:'m',done:true}]},{'b:test':[{id:'k',attempts:[]}]});
assert.equal(sample[0].done,1);assert.equal(sample[0].mastered,0);assert.equal(sample[0].level,'Découverte');
const e={id:'test',bubble:'general',date:'2026-12-16',plan:'a',action:'b',result:'c',next:'d'};
assert.equal(kz.journal({version:1,entries:[e]}).length,1);
assert.equal(kz.achievements([e,e,e])[1].earned,false);
assert.equal(kz.achievements([e,{...e,date:'2026-12-17'},{...e,date:'2026-12-18'}])[1].earned,true);
assert.equal(kz.completed({...e,result:''}),false);
assert.throws(()=>kz.journal(undefined));
function once(s,a,b){assert.equal(s.split(a).length,2,'Unique Kaizen anchor: '+a);return s.replace(a,()=>b)}
// The pinned sites and Academy include an older trophy counter. Count only
// technical work, keeping all personal artwork and descriptions available.
function technicalTrophies(s){
 const old='xp[trophyCategory(reward)]+=100;xp.total+=100;';
 if(s.includes(old)){
  s=once(s,old,"if(trophyCategory(reward)!=='technical')continue;xp.technical+=100;xp.total+=100;");
  s=once(s,"+' technical-learning XP · '+xp.personal+' personal XP'","+' technical-learning XP'");
  s=once(s,"return '+100 XP · '+(trophyCategory(reward)==='technical'?'Technical learning':'Personal growth');",
    "return trophyCategory(reward)==='technical'?'+100 XP · Technical learning':'Personal growth · no XP';");
 }
 const helpers=s.match(/function trophyCategory\(reward\)[\s\S]*?function trophyLabel\(reward\)[\s\S]*?\n}/g);
 assert.equal(helpers?.length,1,'Expected one Academy trophy module');
 const ctx={};vm.runInNewContext(helpers[0],ctx,{timeout:1000});
 const technical={reward_key:'technical-test'},personal={reward_key:'personal-test'};
 const totals=ctx.trophyXP([technical,personal,technical]);
 assert.equal(totals.total,100);assert.equal(totals.personal,0);
 assert.doesNotMatch(ctx.trophyLabel(personal),/\+?\d+ XP/);
 return s;
}
const privateArtworkRuntime="function academyRenderPrivateArtwork(item,reward){\n const art=reward?.artwork_base64;\n // Only a bounded WebP data URI returned from the authenticated rewards endpoint.\n if(typeof art!=='string'||art.length<20||art.length>600000||!art.startsWith('UklGR')||!/^[A-Za-z0-9+/]+={0,2}$/.test(art))return false;\n const image=document.createElement('img');\n image.alt=reward.title||'Trophée privé';image.src='data:image/webp;base64,'+art;\n image.loading='lazy';image.decoding='async';\n image.style.cssText='display:block;width:100%;max-width:340px;height:auto;margin:12px auto;border-radius:12px;object-fit:contain';\n item.append(image);item.dataset.artwork='private';return true;\n}";
function addPrivateArtwork(s){
 s=once(s,'async function academyReadPrivateRewards(raw,current,signal){','async function academyReadPrivateRewards(raw,current,signal,withArtwork=false){');
 s=once(s,"select:'reward_key,title,detail,verse,quality,earned_on'","select:'reward_key,title,detail,verse,quality,earned_on'+(withArtwork?',artwork_base64':'')");
 s=once(s,'  const rows=await academyReadPrivateRewards(raw,current);','  const rows=await academyReadPrivateRewards(raw,current,undefined,true);');
 s=once(s,'async function academyRefreshRewards(section){',privateArtworkRuntime+'\nasync function academyRefreshRewards(section){');
 s=once(s,"item.append(title);\n   const add=","item.append(title);\n   academyRenderPrivateArtwork(item,reward);\n   const add=");
 s=once(s,"if(!raw){status.textContent='Sign in to Synapse Cloud to view your private rewards.'","if(!raw||!current()){status.textContent='Sign in to Synapse Cloud to view your private rewards.'");
 s=once(s,'academyRewardSession()===raw;','academyRewardSession()===raw&&!window.SecondBrainCloudV52?.hasOtherAccountData?.()&&!window.SecondBrainCloudV52?.isRestorePending?.();');
 return s;
}
{
 const document={createElement:tag=>({tag,style:{}})},ctx={document};
 vm.createContext(ctx);vm.runInContext(privateArtworkRuntime,ctx);
 const card=()=>({dataset:{},children:[],append(node){this.children.push(node)}});
 const image='UklGRgAAAAAAV0VCUA=='; // synthetic fixture, never a user's image
 const good=card();assert.equal(ctx.academyRenderPrivateArtwork(good,{title:'Fixture',artwork_base64:image}),true);
 assert.equal(good.children[0].src,'data:image/webp;base64,'+image);
 assert.equal(good.dataset.artwork,'private');
 for(const value of [undefined,null,'https://example.invalid/image','javascript:alert(1)','UklGR+<svg>','UklGR'+'A'.repeat(600000)]){
  const empty=card();assert.equal(ctx.academyRenderPrivateArtwork(empty,{artwork_base64:value}),false);assert.equal(empty.children.length,0);
 }
}
const bridge="window.SynapseKaizenAcademy={desk:()=>{const d=ProjectCore.summary();return {...d,...analystReward(d)}},progress:academyReadProgress,rewards:section=>{academyRenderRewards(section);academyRefreshRewards(section)},leaveFullscreen:()=>{if(pseudoFullscreen||document.fullscreenElement===page)toggleFullscreen()}};\n";
for(const base of ['public','public/synapse-cloud-pilot']){
 fs.copyFileSync(experiencePath,path.join(base,'ece-experience.js'));
 fs.copyFileSync(programPath,path.join(base,'ece-program.js'));
 fs.writeFileSync(path.join(base,'field-guide.html'),fieldHTML);
 fs.writeFileSync(path.join(base,'mes-projets.html'),labPage);
 // The distributed map links back to the workspace. The editable project stays byte-for-byte original.
 const map=once(vrSource,'<div class="toolbar">','<div class="toolbar"><a class="file" style="text-decoration:none;color:#77efce" href="./mes-projets.html?v=28#carte">Ma carte VR</a><a class="file" style="text-decoration:none;color:#77efce" href="./mes-projets.html#casque">Bureau VR</a>');
 fs.writeFileSync(path.join(base,'synapse-vr-2d.html'),map);
 // Preserve old bookmarks.
 fs.writeFileSync(path.join(base,'synapse-vr-lab.html'),labPage);
 fs.copyFileSync(path.join(__dirname,'source','pro-ece.html'),path.join(base,'pro-ece.html'));
 fs.copyFileSync(src,path.join(base,'kaizen-dashboard.js'));
 fs.copyFileSync(archiveSrc,path.join(base,'synapse-archives.js'));
 const syn=path.join(base,'synapse-entry.js');let s=technicalTrophies(fs.readFileSync(syn,'utf8'));
 // IndexedDB returns new Blob objects on every cloud refresh. Reuse a
 // profile only when its account, track and persisted revision still match.
 if(base==='public/synapse-cloud-pilot'){
  s=once(s,'async function musicRead(scope){',`const synAudioRevisions=new WeakMap();
function synReadTrack(tx,map,scope,id,record){
 map.set(id,record);
 const req=tx.objectStore('tracks').get('synapse-sync-stamp-v1:'+JSON.stringify([scope,id]));
 req.onsuccess=()=>{
  if(!req.result)return;
  const old=scope===musicScope&&musicMap.get(id);
  if(old&&synAudioRevisions.get(old)===req.result)map.set(id,old);
  else synAudioRevisions.set(record,req.result);
 };
}
async function musicRead(scope){`);
  s=once(s,'map.set(id,c.value)','synReadTrack(tx,map,scope,id,c.value)');
  s=once(s,"store.put(crypto.randomUUID(),'synapse-sync-stamp-v1:'","const stamp=crypto.randomUUID();if(value)synAudioRevisions.set(value,stamp);store.put(stamp,'synapse-sync-stamp-v1:'");
 }
 // Share the exact authenticated Academy request across Kaizen and both lenses.
 const readStart=s.indexOf('  const token=JSON.parse(raw)?.access_token;',s.indexOf('async function academyRefreshRewards('));
 const readEnd=s.indexOf('  if(!current())return;\n  for(const reward of rows)',readStart);
 assert.ok(readStart>0&&readEnd>readStart,'Academy reader changed');
 const read=s.slice(readStart,readEnd);
 assert.ok(read.includes('user_id:\'eq.\'+user.id')&&read.includes('academyRewardRows(await response.json())'));
 s=once(s,read,'  const rows=await academyReadPrivateRewards(raw,current);\n');
 const fn='async function academyRefreshRewards(section){';
 s=once(s,fn,'async function academyReadPrivateRewards(raw,current,signal){\n'+
  read.replaceAll("{headers,cache:'no-store'","{headers,signal,cache:'no-store'")+'  return rows;\n}\n'+fn);
 s=addPrivateArtwork(s);
 s=once(s,'function academyCheckRewardSession(){','function academyCheckRewardSession(){\n synVr?.checkRewards();');
 s=once(s,' academyRenderRewards(section);',' if(!synVr)academyRenderRewards(section);');
 s=once(s,'function draw(){',bridge+'function draw(){');
 s=once(s,'academyRenderScore(n,note);','academyRenderScore(n,note);if(!n.center)window.SynapseKaizen?.bubble(panel,n);');
 s=once(s,"  skillButton(switcher,'✦ Compétences',()=>inspect(n,'skills'));","  skillButton(switcher,'✦ Compétences',()=>inspect(n,'skills'));window.SynapseArchive.button(switcher,n);");
 s=once(s,'function install(){',liveMap+'\n'+minimal+'\n'+fieldBridge+'\nfunction install(){');
 // Let the existing player follow the bubble into its internal tools.
 const playback=fs.readFileSync(path.join(__dirname,'source/synapse-block-audio.js'),'utf8');
 new vm.Script(playback);
 s=once(s,"function musicActive(){return page?.classList.contains('active')&&(!document.hidden||backgroundAudioEnabled)?attentionNode(edges.get(xp.edge),xp.t,nodes):null}",playback+'\nfunction musicActive(){return synBlockSource()}');
 s=once(s,'function musicUI(){','function musicUI(){\n synBlockPlayback();synStudioPlayback();');
 s=once(s,"()=>location.assign('./jehovah-ateliers.html')","()=>{if(!synAudioBlock('workshops'))location.assign('./jehovah-ateliers.html')}");
 s=once(s,'vr, canvasReady:canOpenBibleCanvas,','vr, workshops:from=>synAudioBlock("workshops",from), canvasReady:canOpenBibleCanvas,');
 s=once(s,'frame.returnToMap=back;','frame.returnToMap=back;synConnectBlockAudio(frame,box,scope);');
 // Retain native positions, editing, audio and progress in both eye views.
 s=once(s,'function w(){return Math.max(220,','function w(){return Math.max(synVr?1:220,');
 s=once(s,'function h(){return Math.max(270,','function h(){return Math.max(synVr?1:270,');
 s=once(s,'Math.min(1.15,Math.max(.13,','Math.min(synVr?2:1.15,Math.max(synVr ? .00001 : .13,');
 s=once(s,'camera.z=Math.max(.17,','camera.z=Math.max(synVr ? .00001 : .17,');
 s=once(s," title.focus();\n}\nfunction inspect("," if(!synVr)title.focus();else title.inputMode='none';\n}\nfunction inspect(");
 s=once(s,'function msg(s){if(status)status.textContent=s}',"function msg(s){if(status)status.textContent=s;if(synVr&&s&&!s.startsWith('Vue synchronisée'))synVr.tell(s)}");
 s=once(s,"for(const button of $('[data-do=\"move-bubbles\"]',page))","for(const button of $$('[data-do=\"move-bubbles\"]',page))");
 s=once(s,"layer.innerHTML=html+'</g>';","layer.innerHTML=html+'</g>';synVr?.painted(active);");
 s=once(s," msg('Ouvre Synapse pour explorer ta carte.');"," synMinimalInstall();synInstallBlockAudio();synVrInstall();if(!synVr)msg('Ouvre Synapse pour explorer ta carte.');");
 s=once(s," $('[data-zoom]',page).textContent=Math.round(camera.z*100)+' %';"," $('[data-zoom]',page).textContent=Math.round(camera.z*100)+' %';synMinimalUpdate(active,points);");
 s=once(s,"if(showMissions==='skills')renderSkills(n);else renderMissions(n);","if(showMissions==='skills')renderSkills(n);else if(showMissions)renderMissions(n);");
 s=once(s,'function synMinimalBubble(n,mode){',"function analystReward(collection){\n const card={name:'Architecte de la coopération entrepreneuriale',xp:500,title:'Software Engineer · Business Analyst',date:'21/12/2026',ref:'Ecclésiaste 4:9',quote:'Deux valent mieux qu’un, parce qu’ils ont une bonne récompense pour leur dur travail.'};\n const cloud=window.SecondBrainCloudV52;\n if(cloud?.hasOtherAccountData?.()||cloud?.isRestorePending?.())return collection;\n const labels=(graph?.nodes||[]).filter(n=>!n.center).map(n=>String(n.label||n.title||'').toLowerCase().replace(/[^a-z]/g,''));\n if(!labels.some(x=>/^software/.test(x))||!labels.some(x=>/bus(?:i)?nessanalyst|busnesanalyst|analystedaffaires/.test(x)))return collection;\n if(collection.cards.some(c=>c.name===card.name))return collection;\n return {cards:[card,...collection.cards],total:collection.total+card.xp};\n}\nfunction showAnalystReward(n,mode){\n if(mode||n.center||!/^software|bus(?:i)?nessanalyst|busnesanalyst|analystedaffaires/.test(String(n.label||n.title||'').toLowerCase().replace(/[^a-z]/g,'')))return;\n const c=analystReward({cards:[],total:0}).cards[0];\n if(!c||panel.querySelector('[data-ba-award]'))return;\n const box=document.createElement('section');\n box.dataset.baAward='cooperation-20261221';\n box.style.cssText='background:#143732;color:#fff;padding:14px;border-radius:14px;margin:10px 0;overflow-wrap:anywhere;text-align:left';\n for(const [tag,text] of [['strong','Business Analyst · +'+c.xp+' XP'],['p','🏆 '+c.name],['small',c.ref+' · '+c.date],['p','« '+c.quote+' »']]){\n const child=document.createElement(tag);child.textContent=text;box.append(child);\n }\n panel.querySelector('h3')?.after(box);\n}\nfunction synMinimalBubble(n,mode){");
 s=once(s,'return {cards:[...local.cards,...cloud.cards],total:local.total+cloud.total};','return analystReward({cards:[...local.cards,...cloud.cards],total:local.total+cloud.total});');
 s=once(s,' panel.hidden=false;draw();panel.scrollTop=0;',' synMinimalBubble(n,showMissions);showAnalystReward(n,showMissions);panel.hidden=false;draw();panel.scrollTop=0;');
 s=once(s,'function inspect(n,showMissions=false){','function inspect(n,showMissions=false){\n if(n?.id===fieldGuideId){fieldGuideInspect(n);return;}');
 s=once(s,'synMinimalBubble(n,showMissions);showAnalystReward(n,showMissions);','synMinimalBubble(n,showMissions);if(!showMissions&&fieldGuideParent(n))panel.querySelector(\'h3\')?.after(fieldGuideLink(panel));showAnalystReward(n,showMissions);');
 s=once(s,'function finishBubbleDrag(d,cancelled){','function finishBubbleDrag(d,cancelled){\n if(d.nodeId===fieldGuideId){const n=nodes.get(d.nodeId);if(n){n.x=d.ox;n.y=d.oy;draw()}return;}');
 const archiveBridge="window.SynapseArchiveBridge={refresh:()=>{if(!page?.classList.contains('active'))return;chosen=null;panel.hidden=true;refresh()},history:()=>{if(!panel)return;chosen=null;panel.replaceChildren();window.SynapseArchive.history(panel,()=>{panel.hidden=true;draw()});panel.hidden=false;panel.scrollTop=0;draw()},choose:()=>{if(!panel)return;chosen=null;panel.replaceChildren();window.SynapseArchive.choose(panel,graph.nodes,()=>{panel.hidden=true;draw()});panel.hidden=false;panel.scrollTop=0;draw()}};\n";
 s=once(s,'function draw(){',archiveBridge+'function draw(){');
 s=once(s,' graph=convert(r);nodes=new Map',' const fullGraph=convert(r);graph=fieldGuideGraph(window.SynapseArchive?.filter(fullGraph)||fullGraph);nodes=new Map');
 s=once(s,"if(!edges.has(xp.edge)){xp.edge=graph.edges[0]?.id||null;xp.t=.7;xp.atCenter=false;xp.away=true;xp.furthest=0}","if(!edges.has(xp.edge)){const wasArchived=fullGraph.edges.some(e=>e.id===xp.edge);xp.edge=graph.edges[0]?.id||null;xp.t=wasArchived?0:.7;xp.atCenter=wasArchived;xp.away=!wasArchived;xp.furthest=0}");
 s=once(s,'<button data-do="home">◎ Centre</button>','<button data-do="home">◎ Centre</button><button type="button" data-do="archive-choose">📦 Archiver une bulle</button><button type="button" data-do="archive-history">Historique</button>');
 s=once(s,"if(d==='missions')openMissions();","if(d==='archive-choose')window.SynapseArchiveBridge.choose();if(d==='archive-history')window.SynapseArchiveBridge.history();if(d==='missions')openMissions();");

 // Bundle archive module before Synapse, removing the dependency on a second script loading.
 const bundled=fs.readFileSync(archiveSrc,'utf8')+'\n;\n'+s;
 new vm.Script(bundled);
 fs.writeFileSync(path.join(base,'synapse-entry-projects-v1.js'),bundled);
 fs.writeFileSync(path.join(base,'synapse-entry-vr-v2.js'),bundled);
 fs.writeFileSync(path.join(base,'synapse-entry-vr-v3.js'),bundled);
 fs.writeFileSync(path.join(base,'synapse-entry-vr-v4.js'),bundled);
 fs.writeFileSync(path.join(base,'synapse-entry-vr-v5.js'),bundled);
 fs.writeFileSync(path.join(base,'synapse-entry-vr-v6.js'),bundled);
 fs.writeFileSync(path.join(base,'synapse-entry-vr-v7.js'),bundled);
 fs.writeFileSync(path.join(base,'synapse-entry-vr-v8.js'),bundled);
 fs.writeFileSync(path.join(base,'synapse-entry-vr-v9a.js'),bundled);
 fs.writeFileSync(path.join(base,'synapse-entry-vr-v10-voice.js'),bundled);
 fs.writeFileSync(path.join(base,'synapse-entry-vr-v11-voice-motion.js'),bundled);
 fs.writeFileSync(path.join(base,'synapse-entry-lab-v1.js'),bundled);
 fs.writeFileSync(syn,bundled);fs.writeFileSync(path.join(base,'synapse-entry-archives-v2.js'),bundled);fs.writeFileSync(path.join(base,'synapse-entry-minimal-v1.js'),bundled);
 assert.ok(bundled.includes('window.SynapseArchive.button(switcher,n)')&&bundled.includes('data-do="archive-choose"'));
 for(const name of ['index.html','app.html','local.html']){
  const p=path.join(base,name);let h=relationLevel.integrate(fs.readFileSync(p,'utf8'));
  // Also install the header visibility rule in HTML, independently of a cached Synapse bundle.
  assert.ok(h.includes('</head>'),'HTML head missing');
  h=h.replace('</head>','<style id="synapse-hide-mission-level">#page-synapse [data-min-level]{display:none!important}</style></head>');
  // The app contains HTML snippets inside JavaScript strings; use the actual final body tag.
  const body=h.lastIndexOf('</body>');
  assert.ok(body>=0&&/^<\/body>\s*<\/html>\s*$/i.test(h.slice(body)),'Final document body not found: '+p);
  h=h.slice(0,body)+'<script src="./kaizen-dashboard.js?v=6" defer></script>'+h.slice(body);
  h=h.replace(/synapse-entry\.js\?v=[^"]+academy-private-rewards-v5"/g,'synapse-entry-vr-v11-voice-motion.js"');
  assert.ok(h.includes('kaizen-dashboard.js?v=6')&&h.includes('synapse-entry-vr-v11-voice-motion.js"'));
  fs.writeFileSync(p,h);
  assert.ok(h.includes('spiritualLadderCard') && !h.includes('ladder-estimate') && !h.includes('Mon niveau estimé</h3>') && !h.includes('ladderFinish') && !h.includes('ladderCriteria'));
  if(name==='index.html'){
   for(const alias of ['echelle.html','mon-niveau.html','synapse-archives-v2.html','synapse-minimal.html']){
    fs.writeFileSync(path.join(base,alias),h);
   }
  }
 }
 const academy=path.join(base,'synapse-engineer-academy.html');let h=technicalTrophies(fs.readFileSync(academy,'utf8'));
 h=once(h,'<div class="head-actions">','<div class="head-actions"><a href="./index.html#kaizen" style="color:#9ceacb;padding:10px 12px;font-weight:700">↗ Kaizen dashboard</a>');
 h=once(h,'<div class="head-actions">','<div class="head-actions"><a href="./mes-projets.html" style="padding:10px 13px;border:1px solid #407d74;border-radius:10px;color:#9ceacb;font-weight:700">Mes projets</a>');
 h=once(h,'<div class="head-actions">','<div class="head-actions"><a href="./field-guide.html" style="padding:10px 13px;color:#9ceacb;font-weight:700">Lab ECE · Guide terrain</a>');
 h=once(h,'<div class="head-actions">','<div class="head-actions"><a href="./pro-ece.html" style="color:#9ceacb;padding:10px">Professional Academy · Smart Farm</a>');
 fs.writeFileSync(academy,h);
 require('./source/welson-agri/integrate.cjs')(base);
 require('./source/trophies/install.cjs')(base);
 console.log('Kaizen dashboard and bubble connections checked: '+base);
}
// This test uses a disposable local origin and is never published with the app.
require(path.join(labDir,'mission-smoke.cjs'))(labPage,fs.readFileSync(path.join('public','synapse-cloud-pilot','synapse-entry-vr-v9a.js')));
