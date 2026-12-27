'use strict';
// Build an isolated biblical edition of the existing V44 interactive workshop engine.
// The original learning source and data are never modified or read by this edition.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = __dirname;
const source = fs.readFileSync(path.join(root, 'source/part-05ze.txt'), 'utf8');
const defs = [
 ['Feynman','Comprendre','Expliquer un principe biblique sans répéter mécaniquement le texte.','Parcours en 4 étapes','Explique le principe avec tes mots|Quels versets ou mots te semblent difficiles ?|Reformule après avoir relu les textes|Quelle question vérifie la compréhension ?'],
 ['Rappel actif','Mémoriser','Retrouver de mémoire un passage, son contexte et son enseignement.','Cartes de rappel','Questions bibliques|Réponses de mémoire|Vérification dans la Bible|Points à revoir'],
 ['Répétition espacée','Mémoriser','Revoir progressivement les enseignements et les références bibliques.','Calendrier de révision','Rappel sans aide|Oublis|Principe à approfondir|Prochaine révision'],
 ['Exercices pratiques','Pratiquer','Préparer une réponse concrète à une situation puis réfléchir aux résultats.','Situations de la vie','Situation choisie|Principe biblique et action envisagée|Observation réelle ou simulée (à préciser)|Ajustement bienveillant'],
 ['Pourquoi / Comment','Comprendre','Examiner les raisons, le contexte et les conséquences d’un enseignement.','Prédiction puis observation','Principe biblique|Pourquoi est-il donné ?|Comment le mettre en pratique ?|Que pourrais-tu observer en l’appliquant ?'],
 ['Carte mentale / conceptuelle','Organiser','Relier des passages des 66 livres et nommer leurs liens.','Carte biblique manipulable','Thème biblique|Passages associés|Liens entre les passages|Synthèse du thème'],
 ['Double codage','Comprendre','Associer un récit ou un principe biblique à un schéma que tu dessines.','Mots + tableau de dessin','Explication du passage|Description de mon schéma|Correspondances entre texte et dessin|Ce que le schéma clarifie'],
 ['Exemples concrets','Comprendre','Distinguer un principe, son application possible et un contre-exemple.','Laboratoire de situations','Principe à étudier|Situation biblique ou quotidienne|Autre application possible|Pourquoi cet exemple correspond-il au texte ?'],
 ['Comparaison','Comprendre','Comparer deux récits, décisions ou passages en respectant leur contexte.','Matrice comparative','Passage ou situation A|Passage ou situation B|Ressemblances et différences|Enseignement commun et limites'],
 ['Apprentissage par projet','Pratiquer','Préparer de petits gestes volontaires pour appliquer ce que tu apprends.','Tableau d’actions','Objectif personnel d’apprentissage|Actions concrètes|Qualités à travailler|Prochaine petite étape'],
 ['Entrelacement','Pratiquer','Alterner plusieurs thèmes bibliques pour reconnaître le principe pertinent.','Série mélangée','Thèmes mélangés|Premier cas|Deuxième cas|Autres cas et passages'],
 ['Auto-évaluation','S’évaluer','Vérifier uniquement tes connaissances bibliques, jamais ta valeur spirituelle.','Questions de compréhension','Questions bibliques|Réponses sans notes|Compréhension des passages|Notions à approfondir'],
 ['Cornell','Organiser','Structurer les notes d’étude, les questions et une synthèse personnelle.','Fiche avec mode rappel','Notes et références bibliques|Questions / mots-clés|Synthèse personnelle|Réponses sans regarder les notes'],
 ['SQ3R','Organiser','Survoler, questionner, lire, réciter et revoir un chapitre biblique.','Lecture en 5 étapes','Titres et contexte|Questions avant lecture|Récitation avec mes mots|Points à revoir'],
 ['Enseigner à quelqu’un','Comprendre','Préparer une explication biblique simple et la répéter en respectant son auditeur.','Mode présentation','Mini-leçon biblique|Exemple concret|Confusion fréquente à clarifier|Question finale et réponse'],
 ['Méthode des erreurs','Pratiquer','Comprendre une difficulté de lecture ou une habitude et préparer un nouvel essai, sans culpabilisation.','Retour d’expérience','Difficulté observée|Facteurs ou contexte|Principe biblique et ajustement possible|Petit geste à essayer'],
 ['Analogies','Comprendre','Comprendre une image biblique sans lui attribuer un sens que le texte ne donne pas.','Table de correspondances','Enseignement|Image ou comparaison|Correspondances|Limites de l’analogie'],
 ['Chunking','Organiser','Découper un récit ou un raisonnement biblique en unités de sens.','Blocs à réordonner','Passage à étudier|Premier bloc|Blocs suivants|Enchaînement et sens général'],
 ['Pré-test','S’évaluer','Comparer ce que tu pensais avant la lecture avec ce que tu comprends ensuite.','Avant / après','Questions avant étude|Compréhension initiale|Compréhension après lecture|Ce qui a changé'],
 ['Révision cumulative','Mémoriser','Relier de nouveaux passages aux connaissances bibliques déjà étudiées.','Ancien + nouveau','Nouveau passage|Passages déjà étudiés|Liens et réponses|Points à approfondir']
];
const examples = [
 ['Romains 12:2 ; Éphésiens 4:22-24','Explique le renouvellement de la pensée en distinguant ce que dit le texte et ton application.'],
 ['Galates 5:22-23','Quelles qualités Paul décrit-il ? Ajoute une carte et note la référence biblique.'],
 ['Psaume 119:11 ; Deutéronome 6:6-7','Crée une carte sur une idée à retenir. Vérifie-la dans son contexte avant de la réviser.'],
 ['Jacques 1:19 ; Proverbes 15:1','Imagine une conversation difficile. Prépare une réponse calme, puis distingue simulation et expérience réelle.'],
 ['Jean 14:15 ; 1 Jean 5:3','Pourquoi Jésus relie-t-il amour et obéissance ? Comment cela peut-il influencer une décision ?'],
 ['Genèse 3:22-24 ; Isaïe 25:8 ; Révélation 21:3-4','Crée des nœuds avec les références. Nomme précisément chaque lien et vérifie le contexte.'],
 ['Matthieu 7:24-27','Dessine les deux maisons de la comparaison et explique ce que le récit enseigne.'],
 ['Luc 10:25-37','Distingue le récit du Samaritain, une application quotidienne et un contre-exemple.'],
 ['Genèse 39:7-12 ; Matthieu 4:1-11','Compare les réactions de Joseph et de Jésus face à la tentation, sans effacer leurs contextes.'],
 ['Colossiens 3:12-14','Choisis une petite action concrète liée à la patience, à la bonté ou au pardon. Le suivi porte sur l’action, pas sur la foi.'],
 ['Galates 5:22-23 ; Matthieu 18:21-35 ; Jacques 1:19','Mélange des situations de maîtrise de soi, de pardon et de patience ; explique le principe approprié.'],
 ['Luc 4:43 ; Matthieu 6:10 ; Daniel 2:44','Prépare quelques questions sur le Royaume de Dieu et compare tes réponses au texte.'],
 ['Romains 5:10-11','Note le contexte, les mots-clés, les questions et la synthèse du passage.'],
 ['Genèse 3','Survole le chapitre, pose tes questions, lis, récite sans notes et revois les passages qui demandent une précision.'],
 ['1 Pierre 2:21','Prépare une explication de trois minutes sur l’exemple de Jésus, avec un passage et une question.'],
 ['Proverbes 24:16 ; Jacques 1:19-20','Choisis une difficulté que tu veux comprendre et un nouvel essai réaliste. Ne note pas de détails intimes si tu partages ton appareil.'],
 ['Matthieu 13:3-9, 18-23','Compare l’image du semeur à l’explication que Jésus en donne et précise les limites de la comparaison.'],
 ['Matthieu 4:1-11','Découpe le récit en blocs de sens, puis reconstruis la logique du passage.'],
 ['Jérémie 31:33 ; Romains 12:2','Avant la lecture, explique ce que signifie une loi écrite dans le cœur ; révise ensuite ta réponse selon les textes.'],
 ['Genèse 3:22-24 ; Révélation 22:1-5 ; Romains 5:10-11','Reprends une ancienne carte et ajoute une nouvelle question établissant un lien avec la réconciliation.']
];
function once(text, from, to) {
 const i = text.indexOf(from);
 assert.ok(i !== -1 && text.indexOf(from, i + from.length) === -1, 'Ancre V44 introuvable ou ambiguë : '+from.slice(0,100));
 return text.slice(0,i)+to+text.slice(i+from.length);
}
function edition(){
 let js=source;
 const a=js.indexOf('  const defs = [');const b=js.indexOf('  const categories = ',a);
 assert.ok(a>=0&&b>a);
 js=js.slice(0,a)+'  const defs = '+JSON.stringify(defs)+';\n  const examplesBibliques = '+JSON.stringify(examples)+';\n'+js.slice(b);
 // Separate names from any keys used by the original technical study or cloud backup.
 js=once(js,"  const WORK = 'second-brain-method-workspaces-v35';", "  const WORK = 'syn-jehovah-ateliers-v1';");
 js=once(js,"  const VERIFY = 'second-brain-verify-v43';", "  const VERIFY = 'syn-jehovah-verification-inactive-v1';");
 js=once(js,"const key='second-brain-before-interactive-v44'", "const key='syn-jehovah-ateliers-backup-v1'");
 js=once(js,"cornell:read('second-brain-cornell-v37'),verification:read(VERIFY)","edition:'biblique-local'");
 for(const [from,to] of [
 ['V44 / ateliers d’apprentissage','Étude biblique'],['Apprendre en faisant.','Comprendre et appliquer.'],
 ['Choisis ton objectif. Chaque méthode ouvre un outil différent, pas le même formulaire.','Choisis une méthode pour étudier un passage et réfléchir à son application.'],
 ['Sauvegarde locale automatique. Tes anciennes réponses restent disponibles dans chaque atelier. Les auto-évaluations ne sont pas une correction IA.','Sauvegarde dans ce navigateur uniquement. Les exercices évaluent la compréhension, jamais ta relation avec Jéhovah.'],
 ['Un sujet de ton cours, de ton travail ou de ta lecture','Un thème biblique ou une référence'],
 ['Mes réponses / Word','Mes réponses'],['Vérifier avec mes sources','Vérifier avec la Bible'],
 ['Ces quatre réponses sont compatibles avec la vérification existante et l’export Word.','Tes quatre réponses et tes activités restent dans cet atelier.'],
 ['Réponse de référence (à vérifier dans ton cours)','Réponse de référence (à vérifier dans la Bible)'],
 ['Ex. fractions, pourcentages...','Ex. foi, Royaume, pardon...'],
 ['Saisis tes observations réelles. Le site n’exécute pas le code et ne simule pas un test réussi.','Note ce que tu as réellement observé ou indique si c’est une simulation. Le bilan concerne ton exercice, pas ta valeur spirituelle.'],
 ["field(2,'Mécanisme')","field(2,'Application concrète du principe')"],
 ['Prédis ce qui se passera si tu modifies un élément','Qu’observerais-tu si tu appliquais ce principe ?'],
 ['Relation (ex. produit, nécessite)','Lien (ex. annonce, éclaire, contraste avec)'],
 ['Le dessin est conservé dans ce navigateur. Le Word et la vérification reprennent ta description textuelle ci-dessous, pas l’image.','Le dessin est conservé dans ce navigateur. Indique les références et explique le sens du schéma.'],
 ['Transfère-la dans un autre contexte ou un petit programme','Propose une autre application concrète'],
 ['Dans quelle situation choisir A ? Et B ?','Quel enseignement relie A et B ? Quelles sont les limites de la comparaison ?'],
 ['Compétence travaillée','Qualité ou principe travaillé'],
 ['Comment sauras-tu qu’elle fonctionne ?','Quel geste concret et réaliste veux-tu accomplir ?'],
 ['Ai-je évité cette erreur ?','Que m’apprend ce nouvel essai ?'],
 ['Conserver cette erreur et préparer le nouveau test','Conserver ce retour d’expérience'],
 ['Mon nouvel essai','Mon nouvel essai ou ma prochaine action'],
 ['La tentative avant le cours est verrouillée.','Ta réponse avant la lecture est conservée.'],
 ['Avant le cours','Avant la lecture'],['Après le cours','Après la lecture'],['Conserver ma tentative avant le cours','Conserver ma tentative avant la lecture'],
 ['Décris l’erreur, sa cause et sa correction.','Décris la difficulté, son contexte et l’ajustement que tu envisages.']
 ])js=once(js,from,to);
 // Show a tailored example/reference in each workspace, while allowing the user to choose their topic.
 js=once(js,'</div></footer>`;if(tab', '</div></footer>`;if(tab'); // check the original footer anchor remains intact
 js=once(js,'</label><nav class="a44-row" aria-label="Vues de l’atelier">','</label><details class="a44-details biblical-example"><summary>Proposition d’étude</summary><div><strong>${esc(examplesBibliques[active][0])}</strong><p>${esc(examplesBibliques[active][1])}</p><a href="https://www.jw.org/fr/biblioth%C3%A8que/bible/bible-etude/livres/" target="_blank" rel="noopener noreferrer">Ouvrir la Traduction du monde nouveau</a></div></details><nav class="a44-row" aria-label="Vues de l’atelier">');
 // Source verification is manual and local in this edition. No intimate notes are uploaded to the learning correction API.
 const g=js.indexOf('  function guideText(){');const e=js.indexOf('  function steps(',g);assert.ok(g>=0&&e>g);
 js=js.slice(0,g)+`  function guideText(){return \`<div class="a44-pane"><h3>Vérifier dans la Bible</h3><p>Lis le passage dans son contexte. Distingue le texte biblique, ton interprétation et ton application possible. Une auto-évaluation n’est pas un verdict sur ta foi.</p><p><a href="https://www.jw.org/fr/biblioth%C3%A8que/bible/bible-etude/livres/" target="_blank" rel="noopener noreferrer">Ouvrir la Traduction du monde nouveau</a></p>\${extra('bibleReferences','Références et contexte consultés')}\${extra('bibleText','Ce que le texte dit réellement')}\${extra('bibleInterpretation','Mon interprétation et les nuances à vérifier')}\${extra('bibleApplication','Application personnelle possible')}<p class="a44-help">Ces notes sont sauvegardées sur cet appareil. Aucune réponse n’est envoyée à un service IA. Les révisions J+1, J+3, J+7, J+14 et J+30 portent uniquement sur les connaissances.</p></div>\`;}
`+js.slice(e);
 const oldAction="if(act==='verify'){if(!save())return;stopClock();d.close();drawHub();$('#learningVerifyV43')?.scrollIntoView({behavior:'smooth',block:'start'});$('#verifyStatusV43').textContent='Tes réponses sont enregistrées. Clique sur Vérifier mon travail pour les contrôler.';return;}";
 js=once(js,oldAction,"if(act==='verify'){if(!save())return;stopClock();tab='reperes';render();note('Réponses enregistrées. Vérifie le texte, son contexte et ton interprétation.');return;}");
 // Use sample theme if the common optional theme field is blank. Retain existing responses.
 js=once(js,"topic:w.topic||$('#learnTopic')?.value||''", "topic:w.topic||$('#learnTopic')?.value||examplesBibliques[i][0]");
 // Drop legacy technical verification/export hooks entirely; do not attach to their elements or read their keys.
 const cut=js.indexOf('  // Do not allow a previously verified Word');assert.ok(cut>0);
 js=js.slice(0,cut)+"  document.title='Synapse · Jéhovah · 20 ateliers bibliques';drawHub();\n})();\n";
 js=once(js,"  const VERIFY = 'syn-jehovah-verification-inactive-v1';\n",'');
 // Warm beige palette, while preserving original accessible layout and interactions.
 const colors={'#193a34':'#443a2a','#54655e':'#685d4e','#d7e1db':'#d8cbb7','#246f5b':'#705638','#f2f6ef':'#f2eadd','#f7f8f2':'#f5eee2','#dbe3d6':'#ddd1bf','#edf3e7':'#efe3cf','#fbfcf8':'#fffaf2','#eef4e8':'#f4e9d8','#23483c':'#5a4733','#3d594d':'#68503a','#223e34':'#443a2a','#ecf2e2':'#efe4d2','#3b634a':'#705638','#537160':'#816b52','#edf4e8':'#f3e7d1','#54816b':'#a68b62','#f0f5e8':'#f3ead9','#7b9657':'#af9063','#f6f8f0':'#f9f2e7','#e9f0e3':'#eee3d0','#edf2e8':'#f0e5d3','#e8efe0':'#f3e8d4'};
 for(const [from,to] of Object.entries(colors))js=js.replaceAll(from,to);
 new vm.Script(js,{filename:'jehovah-ateliers.js'});
 assert.ok(!js.includes('second-brain-')&&!js.includes('fetch('),'L’édition biblique ne doit ni lire les clés techniques ni transmettre les réponses.');
 return js;
}
const html=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>Synapse · Jéhovah · 20 ateliers bibliques</title><style>
*{box-sizing:border-box}body{margin:0;background:#eae1d2;color:#443a2a;font:16px/1.55 system-ui,sans-serif}main{max-width:1140px;margin:0 auto;padding:clamp(16px,4vw,44px)}.top{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center}.back{color:#614b33;text-decoration:none;border:1px solid #cbbba1;border-radius:10px;padding:9px 14px;min-height:44px;display:inline-flex;align-items:center}h1{font-size:clamp(29px,5vw,46px);line-height:1.18;letter-spacing:-.035em;margin:24px 0 8px}.intro{max-width:680px;color:#695c48;margin:0 0 18px}.theme{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin:18px 0}.theme label{font-weight:650}.theme input{flex:1;min-width:180px;border:1px solid #cbbba1;background:#fffaf3;color:#443a2a;padding:12px;border-radius:10px;font:inherit}.privacy{font-size:12px;color:#695c48;max-width:860px}.biblical-example{margin:12px 0!important;background:#f4ebdc;padding:12px;border-radius:9px}.biblical-example a,.a44-dialog a{color:#705638;text-decoration:underline}.a44-dialog .a44-btn{min-height:44px}.a44-dialog .a44-body{min-height:280px}.a44-dialog .a44-dialog:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #aa855b;outline-offset:3px}@media(max-width:640px){.theme input{width:100%}}
</style></head><body><main id="page-learning"><div class="top"><a class="back" id="return" href="./index.html#synapse">← Retour à Synapse</a><a class="back" href="https://www.jw.org/fr/biblioth%C3%A8que/bible/bible-etude/livres/" target="_blank" rel="noopener noreferrer">Lire la Bible</a></div><h1>Jéhovah · Apprentissage biblique</h1><p class="intro">Étudie les Écritures, comprends leur contexte et choisis une application personnelle. La relation avec Jéhovah ne se mesure pas en points ni en jours.</p><div class="theme"><label for="learnTopic">Sujet de la séance</label><input id="learnTopic" placeholder="Ex. renouveler sa manière de penser"></div><p class="privacy">Tes réponses sont locales à ce navigateur, séparées des ateliers techniques. Elles ne sont ni chiffrées ni synchronisées : sur un appareil partagé, évite de noter des informations intimes. La vérification biblique est manuelle.</p></main><script src="./jehovah-ateliers.js?v=1" defer></script><script>if(new URLSearchParams(location.search).get('from')==='vr'){const a=document.getElementById('return');a.href='./index.html#synapse-vr';a.textContent='← Retour à la carte VR';}</script></body></html>`;
const code=edition();
assert.equal(defs.length,20);assert.equal(examples.length,20);
for(const base of process.argv.slice(2).length?process.argv.slice(2):['public','public/synapse-cloud-pilot']){
 fs.mkdirSync(base,{recursive:true});fs.writeFileSync(path.join(base,'jehovah-ateliers.html'),html);fs.writeFileSync(path.join(base,'jehovah-ateliers.js'),code);
 require('./private-study.cjs')(base);
 console.log('20 ateliers bibliques V44 générés : '+base);
}

// Include the journal in the same publication as the spiritual workshops.
for(const base of process.argv.slice(2).length?process.argv.slice(2):['public','public/synapse-cloud-pilot']){
 const dest=path.join(base,'mon-chemin.html');
 fs.copyFileSync(path.join(root,'mon-chemin.html'),dest);
 assert.ok(fs.readFileSync(dest,'utf8').includes('synapse.chemin.v1'));
 const file=path.join(base,'jehovah-hub.js');
 const sourceHub=fs.readFileSync(file,'utf8');
 const updated=sourceHub.replace("['level','plant'", "['chemin','pen','Mon chemin','Journal personnel · Mes forces et mes habitudes'],\n ['level','plant'")
 .replace("if(id==='workshops')", "if(id==='chemin'){location.assign('./mon-chemin.html');return}\n if(id==='workshops')");
 assert.ok(updated.includes("id==='chemin'")&&updated.includes("['chemin','pen'"));
 // Render private account trophies in the faith hub without embedding personal records.
 const withTrophies=updated
  .replace("['level','plant'", "['private-trophies','flag','Mes trophées privés','Collection liée à ton compte Synapse'],\n ['level','plant'")
  .replace("function launch(id){", "async function openPrivateTrophies(){\n const area=dialog.querySelector('.jhInside');\n const token=++request;\n dialog.querySelector('.jhHome').hidden=true;area.hidden=false;area.replaceChildren();\n const add=(tag,text,parent=area)=>{const el=document.createElement(tag);if(text)el.textContent=text;parent.append(el);return el};\n const back=add('button','← Espace Jéhovah');back.type='button';back.className='jhBack';back.onclick=()=>{++request;show()};\n add('h2','Mes trophées privés');\n const status=add('p','Chargement…');status.setAttribute('role','status');\n const list=add('div');\n const authKey='sb-wuhbalxjpcfemsxdnggp-auth-token';\n const read=()=>{try{return localStorage.getItem(authKey)}catch{return null}};\n const raw=read();\n const cloud=window.SecondBrainCloudV52;\n const current=()=>token===request&&dialog.open&&!area.hidden&&read()===raw&&!cloud?.hasOtherAccountData?.()&&!cloud?.isRestorePending?.();\n const clear=()=>{++request;area.replaceChildren();show()};\n const guard=()=>{if(token===request&&!area.hidden&&!current())clear()};\n const timer=setInterval(()=>{if(token!==request||!dialog.open||area.hidden){clearInterval(timer);return}guard()},500);\n try{\n  if(!current()||!raw)throw Error('Connecte-toi à ton compte Synapse pour voir tes trophées.');\n  const session=JSON.parse(raw),access=session?.access_token;\n  if(typeof access!=='string'||!access)throw Error('Connecte-toi à ton compte Synapse.');\n  const api='https://wuhbalxjpcfemsxdnggp.supabase.co';\n  const headers={apikey:'sb_publishable_mPFAK_h6L8JjUQRuVx5RVg_odLPQNRn',Authorization:'Bearer '+access};\n  const options={headers,cache:'no-store',credentials:'omit'};\n  const auth=await fetch(api+'/auth/v1/user',options);\n  if(!auth.ok)throw Error('Session expirée. Reconnecte-toi.');\n  const user=await auth.json();\n  if(!current())return;\n  if(!user.id||user.is_anonymous||user.id!==session?.user?.id)throw Error('Compte non vérifié.');\n  const q=new URLSearchParams({select:'reward_key,title,detail,verse,quality,earned_on,artwork_base64',user_id:'eq.'+user.id,order:'earned_on.desc,reward_key.asc'});\n  const response=await fetch(api+'/rest/v1/synapse_academy_rewards?'+q,options);\n  if(!response.ok)throw Error('Trophées indisponibles. Réessaie.');\n  const rows=await response.json();\n  if(!current())return;\n  if(!Array.isArray(rows))throw Error('Réponse invalide.');\n  const valid=rows.filter(r=>r&&['reward_key','title','detail','verse','quality','earned_on'].every(k=>typeof r[k]==='string'));\n  for(const r of valid){\n   const item=add('article',null,list);item.style.cssText='border:1px solid #d8cbb7;border-radius:12px;padding:14px;margin:12px 0;overflow-wrap:anywhere';\n   add('h3',r.title,item);\n   if(typeof r.artwork_base64==='string'&&r.artwork_base64.startsWith('UklGR')&&r.artwork_base64.length<=600000&&/^[A-Za-z0-9+/]+={0,2}$/.test(r.artwork_base64)){\n    const img=add('img',null,item);img.alt=r.title;img.src='data:image/webp;base64,'+r.artwork_base64;img.style.cssText='display:block;width:100%;max-width:360px;height:auto;margin:10px auto;border-radius:12px';img.loading='lazy';\n   }\n   add('p',r.quality+' · '+r.earned_on,item);add('strong',r.verse,item);add('p',r.detail,item);\n  }\n  status.textContent=valid.length?valid.length+' trophée(s) privé(s) · compte connecté.':'Aucun trophée enregistré.';\n }catch(e){if(token===request&&!area.hidden&&read()===raw)status.textContent=e.message||'Trophées indisponibles.'}\n dialog.scrollTop=0;\n}\nfunction launch(id){")
  .replace("if(id==='library'){", "if(id==='private-trophies'){openPrivateTrophies();return}\n if(id==='library'){");
 assert.ok(withTrophies.includes("id==='private-trophies'")&&withTrophies.includes("['private-trophies','flag'"));
 new vm.Script(withTrophies);
 fs.writeFileSync(file,withTrophies);
 console.log('Collection privée intégrée et vérifiée dans '+base);
}
