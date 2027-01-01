'use strict';
// Runs last, after the stable source and the pinned pilot have been assembled.
// Only instrument explicit, successful actions. A schema change must fail the build.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const bundle = "(()=>{\n'use strict';\nif(window.WelsonLinks)return;\nconst css="+JSON.stringify(read('style.css'))+";\n"+
  ['core.js','influence-core.js','observe.js','ui.js','practice.js','instant.js','influence.js','pages.js'].map(read).join('\n')+'\n})();';
new vm.Script(bundle,{filename:'welson-links.js'});
assert.doesNotMatch(bundle,/<\/script/i);
const version=code=>crypto.createHash('sha256').update(code).digest('hex').slice(0,12);
function once(code,anchor,replacement){
  assert.equal(code.split(anchor).length,2,'Expected one link anchor: '+anchor);
  return code.replace(anchor,()=>replacement);
}
function main(h){
  h=once(h,"lastQuestion=question;lastSources=retrieve(question);",
    "window.WelsonLinks?.infer('reflection',question);lastQuestion=question;lastSources=retrieve(question);");
  h=once(h,"const rs=search(q);","window.WelsonLinks?.infer('memory',q);const rs=search(q);");
  h=once(h,"nodeAutosaveTimer=null;save();$('mapStatus').textContent='Bloc enregistré.';",
    "nodeAutosaveTimer=null;if(save())window.WelsonLinks?.signal('map','memo',$('nodeTitle').value+' '+$('nodeBody').value);$('mapStatus').textContent='Bloc enregistré.';");
  h=once(h,"writeHistory(h.sort((a,b)=>String(b.state?.date||'').localeCompare(String(a.state?.date||''))));renderHistory();",
    "writeHistory(h.sort((a,b)=>String(b.state?.date||'').localeCompare(String(a.state?.date||''))));renderHistory();if(readHistory().some(e=>e.id===entry.id))window.WelsonLinks?.signal('faith','review');");
  h=once(h,"writeHistory(h);renderHistory();status.textContent='Étude sauvegardée",
    "writeHistory(h);renderHistory();if(readHistory()[0]?.id===h[0].id)window.WelsonLinks?.signal('faith','review',study.notes);status.textContent='Étude sauvegardée");
  // Let the existing authenticated client read only the current account's
  // history. Never embed a duplicate service key or pass a token to Synapse.
  const bridge='window.SecondBrainCloudV52={async verifyStudyAccount(){';
  h=once(h,bridge,`window.SecondBrainCloudV52={async privateReflections(expected,before_time=null){
    const id=user?.id,version=epoch;
    const valid=()=>client&&id&&id===expected&&version===epoch&&user?.id===id&&
      !user.is_anonymous&&!restorePending&&!hasOtherAccountData()&&window.synStudyAccess?.ready()!==false;
    if(!valid())throw Error('Profil indisponible');
    const result=await client.rpc('welson_my_reflections',{before_time});
    if(result.error||!valid())throw Error('Accès indisponible');
    return result.data;
  },watchChat(expected,wake,state){
    // Only a change signal. Never use a payload as a journal entry or a
    // substitute for the checks on the authenticated read below.
    const id=user?.id,version=epoch,c=client;
    let active=true;
    const valid=()=>active&&c&&c===client&&id&&id===expected&&version===epoch&&user?.id===id&&
      !user.is_anonymous&&!restorePending&&!hasOtherAccountData()&&window.synStudyAccess?.ready()!==false;
    if(!valid()||!c.channel||!c.removeChannel)return null;
    const sub=c.channel('welson-chat-'+crypto.randomUUID());
    const stop=()=>{
      active=false;
      try{Promise.resolve(c.removeChannel(sub)).catch(()=>{})}catch{}
    };
    try{
      sub.on('postgres_changes',{event:'UPDATE',schema:'public',table:'welson_chat_feed',filter:'user_id=eq.'+id},
        msg=>{if(valid()&&msg?.new?.user_id===id)wake()})
        .subscribe(value=>{if(valid())state(value)});
      return stop;
    }catch{stop();return null}
  },async chatTopics(expected,request){
    // This feed is separate from the profile backup. Never resolve a save
    // conflict, download the backup or send local content in this operation.
    const id=user?.id,version=epoch;
    const valid=()=>client&&id&&id===expected&&version===epoch&&user?.id===id&&
      !user.is_anonymous&&!restorePending&&!hasOtherAccountData()&&window.synStudyAccess?.ready()!==false;
    if(!valid())throw Error('Profil indisponible');
    const cols='topics,enabled,changed_at,checked_at';
    const source=client.from('welson_chat_feed');
    const call=request===undefined?source.select(cols):source.update({request}).select(cols);
    const result=await call.eq('user_id',id).maybeSingle();
    if(result.error||!valid()||(request!==undefined&&!result.data))throw Error('Lecture indisponible');
    return result.data;
  },async readStudyHistory(){
    const id=user?.id,version=epoch;
    if(!client||!id||user.is_anonymous||restorePending||hasOtherAccountData())return null;
    const result=await client.from(TABLE).select('history:payload->>second-brain-bible-canvas-v18-history').eq('user_id',id).maybeSingle();
    if(result.error||epoch!==version||user?.id!==id||restorePending||hasOtherAccountData())return null;
    return result.data?.history??'[]';
  },async verifyStudyAccount(){`);
  // A second tab must not look like a restore merely because it opened.
  // Leave the ownership and cross-tab write guards in place for real edits.
  const fresh='if(!s)return defaultState();';
  h=once(h,fresh,fresh+"\n  if(s.meta?.appVersion===APP_VERSION&&s.meta?.schemaVersion===SCHEMA_VERSION&&from===APP_VERSION)return normalize(s,false);");
  const write='localStorage.setItem(CORNELL_KEY,JSON.stringify(merged));';
  h=once(h,write,
    "if(!prior.updatedAt||Object.keys(merged).some(k=>k!=='updatedAt'&&merged[k]!==prior[k]))"+write);
  const cornell='if(window.SecondBrainCornellV48?.refresh())return;';
  h=once(h,cornell,cornell+"\n    if(!window.SecondBrainCornellV48&&readJson(CORNELL_KEY,{})?.reviewedByV48)return;");
  // V13 and V22 used separate closures, so the Agent's state, uid and save
  // were undefined. Keep its original startup position and source checkboxes,
  // but let the installer close over the live model (also after an import).
  const agentStart='// V22 — Agent IA local du Second Cerveau';
  const agentEnd='// V23 — Onglet Prière';
  const start=h.indexOf(agentStart),end=h.indexOf(agentEnd,start);
  assert.ok(start>0&&end>start,'Missing Agent IA installation');
  const agent=h.slice(start,end);
  h=once(h,agent,agentStart+'\ninstallLocalAgent();\n\n');
  h=once(h,"(()=>{\nconst APP_VERSION='13.0.0'","const installLocalAgent=(()=>{\nconst APP_VERSION='13.0.0'");
  const boundary='})();\n\n// V14 — Emploi du temps';
  h=once(h,boundary,'return function(){\n'+agent+'};\n'+boundary);
  // A dated save in the Bilan tab is deliberate. Free typing and automatic saves
  // do not publish anything. Only an active choice opts this form in.
  h=once(h,'function writeHistory(h){try{localStorage.setItem(HIST_KEY,JSON.stringify(h.slice(0,60)))}catch(e){}}',
    'function writeHistory(h){try{localStorage.setItem(HIST_KEY,JSON.stringify(h.slice(0,60)));return true}catch{return false}}');
  h=once(h,'writeHistory(h); renderHistory();',
    "if(!writeHistory(h)){document.getElementById('relSaveStatus').textContent='Sauvegarde impossible. Vérifie le stockage.';return}renderHistory();"+
    "if(data.activeSheet==='bilan')window.WelsonLinks?.signal('faith','review',Array.from(document.querySelectorAll('#relContent textarea[data-rel-kind=bilan]'),f=>f.value).join(' '));");
  // Both forms share the same check. Keep the draft on cancellation and
  // roll back a failed write so that retrying cannot create a second task.
  const addTask=`function addLinkedTask(task){
    const key=${require('./core.js').taskKey.toString()};
    const title=key(task.title);
    const match=state.tasks.find(t=>t.status!=='done'&&
      key(t.title)===title&&
      norm(t.domain)===norm(task.domain)&&(t.due||'')===task.due&&(t.nodeId||'')===task.nodeId);
    if(match&&!confirm('Une tâche identique est déjà ouverte pour cette échéance et cette branche. Ajouter un deuxième exemplaire ?'))return false;
    state.tasks.push(task);
    if(!save()){state.tasks.pop();alert('Tâche non enregistrée. Vérifie le stockage de ton appareil.');return false}
    window.WelsonLinks?.signal('tasks','planned',task.title);
    renderTasks();return true;
  }`;
  h=once(h,'function renderTasks(){',addTask+'\nfunction renderTasks(){');
  h=once(h,"if(t)t.status=c.checked?'done':'open';save();renderTasks()",
    "if(t){const previous=t.status;t.status=c.checked?'done':'open';"+
    "if(!save()){t.status=previous;alert('Modification non enregistrée. Vérifie le stockage.')}"+
    "else if(c.checked)window.WelsonLinks?.signal('tasks','finished');"+
    "else if(!state.tasks.some(x=>x.status==='done'))window.WelsonLinks?.undoFinish()}renderTasks()");
  h=once(h,'state.tasks.push({id:uid(),title,domain:', 'if(addLinkedTask({id:uid(),title,domain:');
  h=once(h,"});$('taskTitle').value='';save();renderTasks()", "}))$('taskTitle').value=''");
  h=once(h,"state.tasks.push({id:typeof uid", "if(!addLinkedTask({id:typeof uid");
  h=once(h,"});save();if(typeof renderTasks==='function')renderTasks();t.value='';",
    "})){statusEl.textContent='Brouillon conservé.';return}t.value='';");
  h=once(h,"});save();if(typeof renderMemories==='function')renderMemories();",
    "});if(!save()){state.memories.pop();throw Error('Storage')}window.WelsonLinks?.signal('memory','memo');if(typeof renderMemories==='function')renderMemories();");
  h=once(h,"$('relationLabel').value='';save();renderMap()",
    "$('relationLabel').value='';if(save())window.WelsonLinks?.signal('map','linked');renderMap()");
  h=once(h,"forEach(id=>$(id).value='');save();renderMemories()",
    "forEach(id=>$(id).value='');if(save())window.WelsonLinks?.signal('memory','memo',title+' '+content);renderMemories()");
  h=once(h,"save();$('reviewStatus').textContent='Bilan sauvegardé.';",
    "if(save()){$('page-review').removeAttribute('data-link-draft');if(reviewHasText(state.reviews[$('reviewDate').value]))window.WelsonLinks?.signal('review','review',$('improve').value||$('notWorked').value||$('worked').value);$('reviewStatus').textContent='Bilan sauvegardé.'}else $('reviewStatus').textContent='Enregistrement impossible.';");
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
  const project=get('index.html').match(/const SUPABASE_URL='https:\/\/([a-z0-9]+)\.supabase\.co'/)?.[1];
  assert.ok(project,'Missing project reference for profile isolation');
  const syn='synapse-entry-vr-v11-voice-motion.js';
  let s=get(syn);
  s=once(s,'cancel();execute(input.value)',"cancel();window.WelsonLinks?.infer('synapse',input.value);execute(input.value)");
  s=once(s,'cancel();heard(h)',"cancel();window.WelsonLinks?.infer('synapse',h[0]?.text,'voice');heard(h)");
  const frame=s.match(/fr\.srcdoc=decodeURIComponent\("([^"]+)"\)/)?.[1];
  assert.ok(frame,'Missing ECE dialogue');
  const voice=once(decodeURIComponent(frame),"if(bridge){$('eceChatQuestion').value=",
    "if(window.frameElement?.closest('#welson-ece-dialog'))parent.WelsonLinks?.infer('ece',transcript,'voice');if(bridge){$('eceChatQuestion').value=");
  s=once(s,frame,encodeURIComponent(voice));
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
    if(name==='mes-projets.html'||name==='synapse-vr-lab.html'){
      h=once(h,"if(test)info('Micro prêt.", "if(!test&&active)window.WelsonLinks?.infer('projects',raw,'voice');if(test)info('Micro prêt.");
      h=once(h,'stopMic();hear(raw);',"stopMic();if(e.results[0].isFinal!==false)window.WelsonLinks?.infer('projects',raw,'voice');hear(raw);");
    }
    if(name==='field-guide.html'){
      h=once(h,'if(words)askECE(words);',"if(words&&e.results[e.resultIndex].isFinal!==false)askECE(words,'voice');");
      h=once(h,'async function askECE(q){',"async function askECE(q,channel='write'){");
      h=once(h,'muteEar();waiting=true;const id=++turn;', "window.WelsonLinks?.infer('field',q,channel);muteEar();waiting=true;const id=++turn;");
      h=h.replaceAll('const t=e.results[i][0].transcript.toLowerCase();',
        "if(e.results[i].isFinal===false)continue;const t=e.results[i][0].transcript.toLowerCase();window.WelsonLinks?.infer('field',t,'voice');");
      // Use only input transcripts supplied by an existing live session.
      // Never interpret model output, camera data or the microphone test.
      h=once(h,'if(sc.turnComplete){r.command="";',`if(!r.demo&&typeof sc.inputTranscription?.text==='string'){
        r.userWords=((r.userWords||'')+sc.inputTranscription.text).slice(-500);
      }
      if(sc.turnComplete){if(r.userWords)window.WelsonLinks?.infer('field',r.userWords,'voice');r.userWords='';r.command="";`);
      h=once(h,'JSON.stringify({done:[...done]}))}catch{}',
        "JSON.stringify({done:[...done]}));if(done.has(selected))window.WelsonLinks?.signal('field','practice')}catch{}");
      h=once(h,"localStorage.setItem(memoKey,JSON.stringify(values));input.value='';",
        "localStorage.setItem(memoKey,JSON.stringify(values));window.WelsonLinks?.signal('field','observation',text);input.value='';");
    }
    if(name==='pro-ece.html')h=once(h,'src="./ece-experience.js"','src="./ece-experience.js?v='+version(get('ece-experience.js'))+'"');
    // Preserve the locked-down CSP on the journal and the project editor.
    const marker='<script data-welson-build="'+project+'"';
    const tag=h.includes("script-src 'unsafe-inline'") ? marker+'>'+bundle+'</script>' :
      marker+' src="./'+shared+'?v='+version(bundle)+'" defer></script>';
    const end=h.lastIndexOf('</body>')>=0?h.lastIndexOf('</body>'):h.lastIndexOf('</html>');
    assert.ok(end>0,name);
    h=h.slice(0,end)+tag+h.slice(end);
    write(name,h);
  }
  console.log('Welson links installed:',base,names.length,'pages');
};
