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
module.exports=function protect(base){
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
  assert.equal(html.split("activeSheet:'nutriments'").length,2);
  fs.writeFileSync(file,html);
 }
};
