// Only semantic codes leave this call. Mic activation and transcription remain
// under each tool's existing permissions. No keyboard or audio interception.
let transient=null;
// Session-only workspaces must not alter the saved history. A temporary
// category can reach matching tabs that are already open, never a server.
let channel=null,channelKey='',revision=0;
function joinSession(){
  const key=!problem&&!latest.manual&&!latest.paused?activeKey:'';
  if(key===channelKey)return;
  channel?.close();channel=null;channelKey=key;revision++;
  if(!key||typeof BroadcastChannel!=='function')return;
  try{
    channel=new BroadcastChannel(key+':session');
    channel.onmessage=({data})=>{
      if(activeKey!==key||storageKey()!==key||channelKey!==key)return;
      if(data===null){transient=null;refresh();return}
      const hint=sanitizeHint(data);
      if(!hint||hint.at>Date.now()+1000||Date.now()-hint.at>60000||hint.at<(transient?.hint.at||0))return;
      transient={key,hint};refresh();
    };
  }catch{channel=null}
}
function shareSession(value){
  transient=value?{key:activeKey,hint:value}:null;
  try{channel?.postMessage(value)}catch{}
  refresh();
}
function infer(area,text,via='write',temporary=false){
  if(!has(scopes,area)||!has(channels,via)||!activeKey||problem||latest.paused||latest.manual||activeKey!==storageKey())return;
  const kind=via==='action'?'adjust':detect(text);
  if(!kind)return;
  const hint={kind,from:sourceCode(area),via,at:Date.now()};
  if(temporary){
    shareSession(hint);return;
  }
  transient=null;
  commit(s=>{
    if(s.manual||s.paused)return s;
    const old=s.hint;
    if(old&&old.kind===kind&&old.from===hint.from&&old.via===via&&hint.at-old.at<1500&&old.at>=(s.log[0]?.at||0))return s;
    return {...s,hint};
  });
}
function areaFor(target){
  const page=target.closest('.page[id^="page-"]');
  if(page)return page.querySelector('[data-welson-links]')?.dataset.welsonLinks||asScope(page.id.slice(5));
  if(target.closest('dialog')?.querySelector('[data-welson-links="psychology"]'))return 'psychology';
  if(target.matches('[data-a],[data-x],[id^="a44"],[data-matrix],[data-pre],[data-test],[data-block]'))
    return window.synStudyAccess?'faith':'learning';
  return document.querySelector('body > [data-welson-links]')?.dataset.welsonLinks||
    asScope(location.pathname.split('/').pop().replace(/\.html$/,''));
}
// Explicit allowlist. Never scrape arbitrary editors, account forms, the
// encrypted journal, private prayers, pasted code, URLs, API keys or files.
const writing=[
  '#nodeTitle','#nodeBody','#nodeTags','#relationLabel','#memoryTitle','#memoryContent','#memoryTags','#memoryDomain',
  '#worked','#notWorked','#improve','#contextQuery','#agentQuestion','#taskTitle','#agentTaskTitle',
  '#page-kaizen .kz-card textarea','#page-learning textarea','#learnTopic','[data-rel-kind]',
  '#bscNotes','#bscTitle','[data-method-answer]','#methodTopicV35','textarea[id^="cornell"]','#cornellTitleV37',
  'textarea[data-a]','textarea[data-x]','textarea[data-pre]','textarea[data-block]','[data-matrix]','[data-test]',
  '#a44topic','#a44q','#a44task','#a44criterion','#a44reason','#a44case','#a44skill','#a44attempt',
  '#a44newnode','#a44block','textarea[data-incident]','textarea[aria-label="Ma solution et mon indicateur"]'
].join(',');
const projectWriting='[data-plan-field],[data-pipeline-field],textarea[data-mission-field]:not([data-mission-field="code"]),#noteTitle,#noteBody,#nodeLabel,[name=description],[name=title],[name=label]';
function observeWriting(doc,embedded=false){
  const waited=new WeakMap();
  const file=location.pathname.split('/').pop();
  const temporary=file==='jehovah-ateliers.html';
  if(!embedded&&['mon-chemin.html','transfer.html','synapse-connect.html'].includes(file))return;
  function capture(e){
    const field=e.target;
    if(!e.isTrusted||e.isComposing||!field.matches?.('input,textarea')||field.disabled||field.readOnly||
      !['text','textarea',''].includes(field.type)||field.closest('[hidden],[inert]'))return;
    if(embedded?!field.matches('#question,#eceChatQuestion'):
       !(field.matches(writing)||(file==='atelier-genie-logiciel.html'&&field.matches(projectWriting))||
         (file==='pro-ece.html'&&field.matches('#note,#limit,textarea[data-key],[data-key=task]'))))return;
    const key=activeKey,version=revision;
    clearTimeout(waited.get(field));
    if(!key||problem||latest.manual||latest.paused)return;
    const apply=()=>{
      if(key!==activeKey||version!==revision||!field.isConnected||field.ownerDocument!==doc||!field.value.trim())return;
      infer(embedded?'ece':areaFor(field),field.value,'write',temporary);
    };
    if(e.type==='change')apply();
    else waited.set(field,setTimeout(apply,1100));
  }
  doc.addEventListener('input',capture,true);
  doc.addEventListener('change',capture,true);
  doc.addEventListener('change',e=>{
    if(!e.isTrusted||!e.target.matches?.('input[id^="learnJ"],[data-tested],[data-move],[data-check-stage],[data-ready-key]'))return;
    infer(areaFor(e.target),'','action',temporary);
  },true);
}
