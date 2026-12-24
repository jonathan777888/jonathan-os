'use strict';
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const styles=read('style.css'),worker=read('worker.js'),app=read('app.js'),core=read('core.js');
const rev=require('node:crypto').createHash('sha256').update(styles+worker+app+core).digest('hex').slice(0,12);
const url='welson-agri-model.'+rev+'.js';
const script="(()=>{\n'use strict';\nconst css="+JSON.stringify(styles)+", workerFile="+JSON.stringify(url)+";\n"+core+'\n'+app+'\n})();';
new vm.Script(script);new vm.Script(worker);
require('./tests.cjs');
module.exports=function integrate(base){
 fs.writeFileSync(path.join(base,'welson-agri.js'),script);
 fs.writeFileSync(path.join(base,url),worker);
 for(const name of fs.readdirSync(base).filter(x=>x.endsWith('.html'))){
  const file=path.join(base,name),html=fs.readFileSync(file,'utf8');
  if(!html.includes('./kaizen-dashboard.js?v='))continue;
  const index=html.lastIndexOf('</body>');
  assert.ok(index>0&&!html.includes('./welson-agri.js?'));
  fs.writeFileSync(file,html.slice(0,index)+'<script defer src="./welson-agri.js?v='+rev+'"></script>'+html.slice(index));
 }
 assert.ok(fs.readFileSync(path.join(base,'index.html'),'utf8').includes('welson-agri.js?v='+rev))
};
