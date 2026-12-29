'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
function replace(code,old,next){
 const i=code.indexOf(old);
 assert.ok(i>=0&&code.indexOf(old,i+old.length)===-1,'Unexpected workshop build: '+old);
 return code.slice(0,i)+next+code.slice(i+old.length);
}
module.exports=function connect(base){
 const engine=path.join(base,'jehovah-ateliers.js'),page=path.join(base,'jehovah-ateliers.html');
 const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
 const reader=['study-review.js','study-topic.js','study-library.js','synapse-connect.js'].map(read).join('\n');
 const reviewStyle=['study-review.css','study-topic.css','study-library.css'].map(read).join('\n');
 const setup=`
  connectStudies({
    host:hub, topic:document.getElementById('learnTopic'),dialog:d,base:localCollection,defs,
    edit(i,button){open(i,button)},
    activate(key,templates){
      if(d.open||!window.synStudyAccess.ready())return;
      stopClock();active=-1;s=null;session=null;focusBack=null;pointer=null;
      WORK=key;received=templates;filter=0;
      $$('[data-filter]',hub).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter==='0')));
      drawHub();
    },
    exportActive(){window.synapseWorkshopRecovery.download({format:'synapse-biblical-workshops-v1',topic:document.getElementById('learnTopic').value,workshops:read(WORK)},'synapse-etude-privee.json')}
  });
 `;
 let script=fs.readFileSync(engine,'utf8');
 script=replace(script,"  const WORK = 'syn-jehovah-ateliers-v1';",
  "  const localCollection='syn-jehovah-ateliers-v1'; let WORK=localCollection,received={};");
 script=replace(script,'if(k===WORK)return window.synapseWorkshopRecovery.get(WORK);',
  'if(k===WORK)return {...received,...window.synapseWorkshopRecovery.get(WORK)};');
 script=replace(script,'function backup(){','function backup(){if(WORK!==localCollection)return;');
 script=replace(script,'function save(){if(!s)return false;','function save(){if(!s||!window.synStudyAccess.ready())return false;');
 script=replace(script,"w.updatedAt?' · Enregistré':''","w.updatedAt?' · Enregistré':received[i]?' · Reçu':''");
 // Only use subject text as a title. Leave each original record untouched.
 script=replace(script,'id="a44topic" value="${esc(s.topic)}"',
   'id="a44topic" value="${esc(received[active]&&s.topic?studySubject(s.topic,m[0],active).title:s.topic)}"');
 script=replace(script,'<h3>${esc(m[0])}</h3><p>${esc(m[2])}</p>',
   '<h3>${esc(m[0])}</h3><p>${received[i]?esc(studySubject(w.topic,m[0],i).title):esc(m[2])}</p>');
 script=replace(script,'window.synapseWorkshopRecovery.install(WORK);','window.synapseWorkshopRecovery.install(WORK);\n'+reader+'\n'+setup);
 script=replace(script,'Référence saisie par toi','Réponse de référence');
 new vm.Script(script);
 fs.writeFileSync(engine,script);
 const version=require('node:crypto').createHash('sha256').update(script).digest('hex').slice(0,12);
 let html=fs.readFileSync(page,'utf8');
 html=replace(html,'</head>','<style>'+reviewStyle+'</style></head>');
 html=replace(html,'jehovah-ateliers.js?v=2-recovery','jehovah-ateliers.js?v='+version);
 html=replace(html,'Tes réponses sont locales à ce navigateur, séparées des ateliers techniques. Elles ne sont ni chiffrées ni synchronisées : sur un appareil partagé, évite de noter des informations intimes. La vérification biblique est manuelle.',
  'Les études reçues sont liées à ton compte. Tes réponses, dessins et modifications restent dans ce navigateur, sans chiffrement local. Sur un appareil partagé, évite de noter des informations intimes.');
 const endpoint=html.match(/<meta name="jh-auth" content="(https:\/\/[a-z0-9]+\.supabase\.co)">/)?.[1];
 const publishable=html.match(/<meta name="jh-public" content="(sb_publishable_[A-Za-z0-9_-]+)">/)?.[1];
 assert.ok(endpoint&&publishable);
 const consent=fs.readFileSync(path.join(__dirname,'synapse-consent.js'),'utf8');
 new vm.Script(consent);
 const screen=fs.readFileSync(path.join(__dirname,'synapse-connect.html'),'utf8').replaceAll('@@SUPABASE@@',endpoint).replaceAll('@@PUBLIC@@',publishable);
 fs.writeFileSync(path.join(base,'synapse-consent.js'),consent);
 fs.writeFileSync(path.join(base,'synapse-connect.html'),screen);
 html=replace(html,'</main>','<p><a class="back" href="./synapse-connect.html" target="_blank" rel="noopener noreferrer">Gérer Synapse Connect</a></p></main>');
 fs.writeFileSync(page,html);
};
