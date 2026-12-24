'use strict';
// Replace the entire legacy questionnaire BEFORE any of the site aliases are published.
// Older builds come from two pinned sources. Never rely on client-side hiding for this.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const template=fs.readFileSync(path.join(__dirname,'source/part-05b.txt'),'utf8')
 .replace("    relState.activeSheet=kind;saveRel('');","    if(relState.activeSheet!==kind){relState.activeSheet=kind;saveRel('')}");
const start='// V15 — Ma relation avec Jésus',end="renderSheet(relState.activeSheet||'nutriments');\n})();";
function verifyBlank(text){
 const i=text.indexOf('  const FEAR_OF_OTHERS_QUESTION='),j=text.indexOf('  const clone=',i);
 assert.ok(i>0&&j>i,'Missing public questionnaire');
 const defaults=vm.runInNewContext(text.slice(i,j)+'\ndefaults',Object.create(null),{timeout:1000});
 for(const name of ['nutriments','bilan','feuil2']){
  const rows=defaults[name].rows;
  assert.ok(rows.length>0&&rows.every(row=>row[0]&&row.length>1&&row.slice(1).every(v=>v==='')),'Pre-filled answers are forbidden');
 }
}
verifyBlank(template);
function read(name){return fs.readFileSync(path.join(__dirname,name),'utf8')}
const css=read('jehovah-hub.css'),app=read('jehovah-hub.js'),gate=read('study-access.js'),gateCSS=read('gate.css');
new vm.Script(app);new vm.Script(gate);
const rev=require('node:crypto').createHash('sha256').update(css+app).digest('hex').slice(0,12);
const startGuard=workshop=>'<style>'+gateCSS+'</style><script'+(workshop?' data-workshop':'')+'>'+gate+'</script>';
const hubAssets='<link rel="stylesheet" href="./jehovah-hub.css?v='+rev+'"><script src="./jehovah-hub.js?v='+rev+'" defer></script>';
const guardAccount=`async verifyStudyAccount(){
    const id=user?.id,version=epoch;
    if(!client||!id||user.is_anonymous||hasOtherAccountData())return null;
    const result=await client.auth.getUser();
    if(result.error||result.data?.user?.id!==id||result.data.user.is_anonymous||epoch!==version||user?.id!==id||hasOtherAccountData())return null;
    return id;
  },`;
module.exports=function protect(base){
 fs.writeFileSync(path.join(base,'jehovah-hub.js'),app);fs.writeFileSync(path.join(base,'jehovah-hub.css'),css);
 const built=fs.readFileSync(path.join(base,'index.html'),'utf8');
 const endpoint=built.match(/const SUPABASE_URL='(https:\/\/[a-z0-9]+\.supabase\.co)'/)?.[1];
 const publishable=built.match(/const SUPABASE_KEY='(sb_publishable_[a-zA-Z0-9_-]+)'/)?.[1];
 assert.ok(endpoint&&publishable);
 const ws=path.join(base,'jehovah-ateliers.html');
 const meta='<meta name="jh-auth" content="'+endpoint+'"><meta name="jh-public" content="'+publishable+'">';
 const loadWorkshop=`<script>
 const originView=new URLSearchParams(location.search).get('from');
 if(originView==='centre'||originView==='centre-vr'){
  const a=document.getElementById('return');a.textContent='← Espace Jéhovah';
  a.href='./index.html#jehovah'+(originView==='centre-vr'?'-vr':'')
 }
 function showStudy(){
  if(!window.synStudyAccess?.ready()||document.getElementById('jhScript'))return;
  const s=document.createElement('script');s.id='jhScript';s.src='./jehovah-ateliers.js?v=1';document.body.append(s)
 }
 window.addEventListener('jh-workshop-ready',showStudy);showStudy();
 </script>`;
 fs.writeFileSync(ws,fs.readFileSync(ws,'utf8').replace('</head>',()=>meta+startGuard(true)+'</head>').replace('<script src="./jehovah-ateliers.js?v=1" defer></script>',()=>loadWorkshop));

 for(const name of fs.readdirSync(base).filter(n=>n.endsWith('.html'))){
  const file=path.join(base,name);let html=fs.readFileSync(file,'utf8');
  const a=html.indexOf(start),b=html.indexOf(end,a);
  if(a<0){
   assert.ok(!html.includes("activeSheet:'nutriments'"),'Unexpected questionnaire in '+name);
   continue;
  }
  assert.ok(b>a&&html.indexOf(start,a+1)===-1,'Ambiguous study template in '+name);
  html=html.slice(0,a)+template.slice(template.indexOf(start)).trimEnd()+html.slice(b+end.length);
  for(const id of ['relation','reviews','bible'])html=html.replace('data-agent-source="'+id+'" checked','data-agent-source="'+id+'"');
  verifyBlank(html.slice(a));
  const anchor='window.SecondBrainCloudV52={';
  assert.ok(html.includes(anchor));
  html=html.replace(anchor,()=>anchor+guardAccount)
   .replace('</head>',()=>startGuard(false)+hubAssets+'</head>');
  assert.equal(html.split("activeSheet:'nutriments'").length,2);
  fs.writeFileSync(file,html);
 }
};
