/* Runs after the existing Academy integration on both published versions. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=path.join(__dirname,'kaizen-dashboard.js');
const code=fs.readFileSync(src,'utf8');new vm.Script(code);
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
const bridge="window.SynapseKaizenAcademy={progress:academyReadProgress,rewards:section=>{academyRenderRewards(section);academyRefreshRewards(section)},leaveFullscreen:()=>{if(pseudoFullscreen||document.fullscreenElement===page)toggleFullscreen()}};\n";
for(const base of ['public','public/synapse-cloud-pilot']){
 fs.copyFileSync(src,path.join(base,'kaizen-dashboard.js'));
 const syn=path.join(base,'synapse-entry.js');let s=fs.readFileSync(syn,'utf8');
 s=once(s,'function draw(){',bridge+'function draw(){');
 s=once(s,'academyRenderScore(n,note);','academyRenderScore(n,note);if(!n.center)window.SynapseKaizen?.bubble(panel,n);');
 new vm.Script(s);fs.writeFileSync(syn,s);
 for(const name of ['index.html','app.html','local.html']){
  const p=path.join(base,name);let h=fs.readFileSync(p,'utf8');
  // The app contains HTML snippets inside JavaScript strings; use the actual final body tag.
  const body=h.lastIndexOf('</body>');
  assert.ok(body>=0&&/^<\/body>\s*<\/html>\s*$/i.test(h.slice(body)),'Final document body not found: '+p);
  h=h.slice(0,body)+'<script src="./kaizen-dashboard.js?v=1" defer></script>'+h.slice(body);
  h=h.replace(/(synapse-entry\.js\?v=[^"]+academy-private-rewards-v5)"/g,'$1-kaizen-v1"');
  assert.ok(h.includes('kaizen-dashboard.js?v=1'));fs.writeFileSync(p,h);
 }
 const academy=path.join(base,'synapse-engineer-academy.html');let h=fs.readFileSync(academy,'utf8');
 h=once(h,'<div class="head-actions">','<div class="head-actions"><a href="./index.html#kaizen" style="color:#9ceacb;padding:10px 12px;font-weight:700">↗ Kaizen dashboard</a>');
 fs.writeFileSync(academy,h);
 console.log('Kaizen dashboard and bubble connections checked: '+base);
}