/* Add the self-contained read-only FFT enhancement after the Kaizen build. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=path.join(__dirname,'audio-engine.js');
new vm.Script(fs.readFileSync(source,'utf8'),{filename:source});
for(const base of ['public','public/synapse-cloud-pilot']){
 fs.copyFileSync(source,path.join(base,'audio-engine.js'));
 for(const name of ['index.html','app.html','local.html','echelle.html','mon-niveau.html','synapse-archives-v2.html','synapse-minimal.html']){
  const file=path.join(base,name);let html=fs.readFileSync(file,'utf8');
  assert.ok(html.includes('synapse-entry-vr-v11-voice-motion.js"'),'Expected Synapse build: '+file);
  assert.ok(!html.includes('audio-engine.js?v=1'),'Duplicate FFT module: '+file);
  const body=html.lastIndexOf('</body>');assert.ok(body>0&&/^<\/body>\s*<\/html>\s*$/i.test(html.slice(body)),file);
  html=html.slice(0,body)+'<script src="./audio-engine.js?v=1" defer></script>'+html.slice(body);
  const bundle='synapse-entry-vr-v11-voice-motion.js';
  const version=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(base,bundle))).digest('hex').slice(0,12);
  html=html.replace(bundle+'"',bundle+'?v='+version+'"');
  fs.writeFileSync(file,html)
 }
 console.log('Audio FFT integrated: '+base)
}

// Last step of the Pages build, after all the activity pages exist.
const installLinks=require('./source/links/install.cjs');
require('./source/links/test.cjs');
for(const base of ['public','public/synapse-cloud-pilot'])installLinks(base);
