'use strict';
// Runs last, after the stable source and the pinned pilot have been assembled.
// Only instrument explicit, successful actions. A schema change must fail the build.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const bundle = "(()=>{\n'use strict';\nif(window.WelsonLinks)return;\nconst css="+JSON.stringify(read('style.css'))+";\n"+
  ['core.js','ui.js','pages.js'].map(read).join('\n')+'\n})();';
new vm.Script(bundle,{filename:'welson-links.js'});
assert.doesNotMatch(bundle,/<\/script/i);
const version=code=>crypto.createHash('sha256').update(code).digest('hex').slice(0,12);
function once(code,anchor,replacement){
  assert.equal(code.split(anchor).length,2,'Expected one link anchor: '+anchor);
  return code.replace(anchor,()=>replacement);
}
function main(h){
  // A dated save in the Bilan tab is deliberate. Free typing and automatic saves
  // do not publish anything. Only an active choice opts this form in.
  h=once(h,'function writeHistory(h){try{localStorage.setItem(HIST_KEY,JSON.stringify(h.slice(0,60)))}catch(e){}}',
    'function writeHistory(h){try{localStorage.setItem(HIST_KEY,JSON.stringify(h.slice(0,60)));return true}catch{return false}}');
  h=once(h,'writeHistory(h); renderHistory();',
    "if(!writeHistory(h)){document.getElementById('relSaveStatus').textContent='Sauvegarde impossible. Vérifie le stockage.';return}renderHistory();"+
    "if(data.activeSheet==='bilan'&&window.WelsonLinks?.advice('faith')?.aim)window.WelsonLinks.signal('faith','review');");
  h=once(h,"if(t)t.status=c.checked?'done':'open';save();renderTasks()",
    "if(t)t.status=c.checked?'done':'open';if(save()&&t&&c.checked)window.WelsonLinks?.signal('tasks','finished');renderTasks()");
  h=once(h,"$('taskTitle').value='';save();renderTasks()",
    "$('taskTitle').value='';if(save())window.WelsonLinks?.signal('tasks','planned');renderTasks()");
  h=once(h,"$('relationLabel').value='';save();renderMap()",
    "$('relationLabel').value='';if(save())window.WelsonLinks?.signal('map','linked');renderMap()");
  h=once(h,"forEach(id=>$(id).value='');save();renderMemories()",
    "forEach(id=>$(id).value='');if(save())window.WelsonLinks?.signal('memory','memo');renderMemories()");
  h=once(h,"save();$('reviewStatus').textContent='Bilan sauvegardé.';",
    "if(save()){window.WelsonLinks?.signal('review','review');$('reviewStatus').textContent='Bilan sauvegardé.'}else $('reviewStatus').textContent='Enregistrement impossible.';");
  h=once(h,'if(session.pos>=session.deck.length)session.complete=true;save();render();',
    "if(session.pos>=session.deck.length)session.complete=true;if(save()&&session.complete)window.WelsonLinks?.signal('learning','practice');render();");
  h=once(h,"    save();render();\n  }catch(err){console.error('V44 action failed'",
    "    if(save()&&act==='snapshot')window.WelsonLinks?.signal('learning','practice');render();\n  }catch(err){console.error('V44 action failed'");
  h=once(h,'state.remaining=secondsFor(state.mode);\n    save();\n    if(state.autoStartNext)',
    "state.remaining=secondsFor(state.mode);\n    save();\n    if(finishedMode==='focus')window.WelsonLinks?.signal('learning','focus');\n    if(state.autoStartNext)");
  return h;
}
module.exports=function install(base){
  const file=name=>path.join(base,name);
  const get=name=>fs.readFileSync(file(name),'utf8');
  const write=(name,s)=>fs.writeFileSync(file(name),s);
  const syn='synapse-entry-vr-v11-voice-motion.js';
  let s=get(syn);
  s=once(s,'synMinimalBubble(n,showMissions);',
    'synMinimalBubble(n,showMissions);if(!synVr)window.WelsonLinks?.bubble(panel,n);');
  s=once(s,'inspect(nodes.get(n.id)||n);pulseMission();',
    "window.WelsonLinks?.signal(window.WelsonLinks.bubbleArea(n),m.assessment==='hard'?'challenge':'mission');inspect(nodes.get(n.id)||n);pulseMission();");
  s=once(s,"inspect(nodes.get(n.id)||n,'skills');\n  if(passed)pulseMission();",
    "window.WelsonLinks?.signal(window.WelsonLinks.bubbleArea(n),passed?'skill':'retry');inspect(nodes.get(n.id)||n,'skills');\n  if(passed)pulseMission();");
  new vm.Script(s);write(syn,s);
  const shared='welson-links.js';
  write(shared,bundle);
  const names=fs.readdirSync(base).filter(n=>n.endsWith('.html')&&n!=='synapse-connect.html');
  // The OAuth consent screen is intentionally not an activity surface.
  for(const name of names){
    let h=get(name);
    assert.ok(!h.includes('data-welson-build'),name+' already linked');
    if(h.includes('kaizen-dashboard.js?v=')){
      h=main(h);
      for(const path of [syn,'kaizen-dashboard.js']){
        const src=h.match(new RegExp(path.replaceAll('.','\\.')+'\\?v=[a-zA-Z0-9-]+'))?.[0];
        assert.ok(src);
        h=once(h,src,path+'?v='+version(get(path)));
      }
    }
    if(name==='synapse-engineer-academy.html'){
      h=once(h,"save();updateStats();renderRoad();$('hintBtn').disabled=true",
        "save();if(!prev&&storageOK)window.WelsonLinks?.signal('projects','mission');updateStats();renderRoad();$('hintBtn').disabled=true");
    }
    if(name==='atelier-genie-logiciel.html'){
      h=once(h,"st.done=true;st.updated=shortDate();save();render();notify('Mission documentée",
        "st.done=true;st.updated=shortDate();if(save())window.WelsonLinks?.signal('projects','mission');render();notify('Mission documentée");
    }
    if(name==='field-guide.html'){
      h=once(h,'JSON.stringify({done:[...done]}))}catch{}',
        "JSON.stringify({done:[...done]}));if(done.has(selected))window.WelsonLinks?.signal('field','practice')}catch{}");
      h=once(h,"localStorage.setItem(memoKey,JSON.stringify(values));input.value='';",
        "localStorage.setItem(memoKey,JSON.stringify(values));window.WelsonLinks?.signal('field','observation');input.value='';");
    }
    if(name==='pro-ece.html')h=once(h,'src="./ece-experience.js"','src="./ece-experience.js?v='+version(get('ece-experience.js'))+'"');
    // Preserve the locked-down CSP on the journal and the project editor.
    const tag=h.includes("script-src 'unsafe-inline'") ? '<script data-welson-build>'+bundle+'</script>' :
      '<script data-welson-build src="./'+shared+'?v='+version(bundle)+'" defer></script>';
    const end=h.lastIndexOf('</body>')>=0?h.lastIndexOf('</body>'):h.lastIndexOf('</html>');
    assert.ok(end>0,name);
    h=h.slice(0,end)+tag+h.slice(end);
    write(name,h);
  }
  console.log('Welson links installed:',base,names.length,'pages');
};
