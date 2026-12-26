/* Synapse Kaizen — dashboard over existing progress; no changes to source records. */
(() => {
'use strict';
const KEY='second-brain-kaizen-v1', SOURCE='second-brain-current', MISSION='second-brain-synapse-missions-v1', SKILL='second-brain-synapse-skills-v1', XP='second-brain-synapse-v5-progress', LADDER='spiritual-ladder-local-v1', AUTH='sb-wuhbalxjpcfemsxdnggp-auth-token';
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const nonneg=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function stageOf(k){
 let n=0;
 const attempts=Array.isArray(k?.attempts)?k.attempts:[];
 while(n<4&&attempts.some(a=>a&&a.review!==true&&a.level===n&&a.result==='passed'&&Number.isFinite(a.score)&&a.score>=80&&(n!==3||a.autonomy==='alone')))n++;
 return n;
}
const LEVELS=['Découverte','Compréhension','Application','Maîtrise','Maîtrise validée'];
function collect(tree,missions,skills){
 const items=[],seen=new Set();
 function visit(node,depth){
  if(!object(node)||depth>45||items.length>=400)return;
  const id=String(node.id??'');
  if(id&&!seen.has(id)){
   seen.add(id);
   const m=Array.isArray(missions?.['b:'+id])?missions['b:'+id].filter(x=>x&&typeof x.id==='string'):[];
   const s=Array.isArray(skills?.['b:'+id])?skills['b:'+id].filter(x=>x&&typeof x.id==='string'&&Array.isArray(x.attempts)):[];
   const stages=s.map(stageOf),done=m.filter(x=>x.done===true).length;
   items.push({id,title:String(node.title||'Idée'),done,total:m.length,skills:s.length,mastered:stages.filter(x=>x===4).length,level:stages.length?LEVELS[Math.min(...stages)]:'Non évalué',next:m.find(x=>x.done!==true)?.title||'',skillNext:s.find(x=>stageOf(x)<4)?.title||''});
  }
  if(Array.isArray(node.children))for(const child of node.children)visit(child,depth+1);
 }
 if(Array.isArray(tree?.children))for(const node of tree.children)visit(node,0);
 return items;
}
function journal(raw){
 if(raw===null)return [];
 if(!object(raw)||raw.version!==1||!Array.isArray(raw.entries))throw Error('Journal illisible');
 return raw.entries.filter(e=>object(e)&&typeof e.id==='string'&&typeof e.bubble==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&['plan','action','result','next'].every(k=>typeof e[k]==='string'));
}
const completed=e=>['plan','action','result','next'].every(k=>e[k].trim().length>0);
function achievements(entries){
 const done=entries.filter(completed),days=new Set(done.map(e=>e.date)).size;
 return [{name:'Premier petit pas',earned:done.length>=1,description:'1 cycle Kaizen documenté'},{name:'Régularité',earned:days>=3,description:'3 jours distincts avec un cycle documenté'},{name:'Amélioration continue',earned:days>=7,description:'7 jours distincts avec un cycle documenté'}];
}
if(typeof module==='object'&&module.exports){module.exports={stageOf,collect,journal,completed,achievements,day};return}
const $=(q,r=document)=>r.querySelector(q);
let tab,page,select,fields,editor,status,metrics,rows,history,trophyBox,privateBox,privateSession,privateUpdated=0,editing='',lastData='';
function read(k){try{const raw=localStorage.getItem(k);return raw===null?null:JSON.parse(raw)}catch{return undefined}}
function blocked(){try{return Boolean(window.SecondBrainCloudV52?.hasOtherAccountData?.()||window.SecondBrainCloudV52?.isRestorePending?.())}catch{return true}}
function session(){try{return localStorage.getItem(AUTH)}catch{return null}}
function data(){
 const source=read(SOURCE),m=read(MISSION),s=read(SKILL),xp=read(XP),ladder=read(LADDER);
 let entries=null;try{entries=journal(read(KEY))}catch{}
 const hidden=window.SynapseArchive?.hiddenTree(source?.tree)||new Set();
 return {items:collect(source?.tree,m,s).map(x=>({...x,archived:hidden.has(x.id)})),entries,missing:!source?.tree||m===undefined||s===undefined,xp:object(xp)?xp:null,ladder:object(ladder)?ladder:null,academy:window.SynapseKaizenAcademy?.progress?.()||null};
}
function el(tag,text,parent,cls){const x=document.createElement(tag);if(text!==null&&text!==undefined)x.textContent=text;if(cls)x.className=cls;if(parent)parent.append(x);return x}
function button(parent,label,cb){const b=el('button',label,parent);b.type='button';b.addEventListener('click',cb);return b}
function card(parent,label,value,detail){const c=el('article',null,parent,'kz-card');el('small',label,c);el('strong',value,c);if(detail)el('p',detail,c);return c}
function bar(parent,done,total){if(!total)return;const p=el('progress',null,parent);p.max=total;p.value=done;p.setAttribute('aria-label',done+' sur '+total)}
function link(parent,label,url){const a=el('a',label,parent,'kz-link');a.href=url;return a}
function renderPrivate(force=false){
 if(!privateBox)return;
 const raw=session();
 if(blocked()){privateBox.replaceChildren();privateSession=undefined;privateUpdated=0;el('p','Restaure les données de ton compte avant de consulter les trophées.',privateBox);return}
 if(!force&&privateSession===raw&&Date.now()-privateUpdated<30000)return;
 privateSession=raw;privateUpdated=Date.now();
 privateBox.replaceChildren();
 const bridge=window.SynapseKaizenAcademy;
 if(bridge?.rewards)bridge.rewards(privateBox);else el('p','Trophées privés : ouvre Engineer Academy pour consulter les récompenses.',privateBox);
}
function cinemaKey(){
 try{
  if(blocked())return null;
  const raw=localStorage.getItem(AUTH),id=raw===null?'local':JSON.parse(raw)?.user?.id;
  return id?'kaizen-cinema-v1:'+id:null;
 }catch{return null}
}
function cinemaXP(key){
 try{return key&&localStorage.getItem(key)==='earned'?5000:0}catch{return 0}
}
function cinemaAward(key,xp){
 const box=card(trophyBox,xp?'🏆 Légendaire · +5 000 XP':'Légendaire · 5 000 XP à recevoir','Architecte de l’immersion','Utiliser Synapse VR comme cinéma personnel en position allongée.');
 const stage=el('div',null,box);
 stage.setAttribute('aria-hidden','true');
 stage.style.cssText='height:148px;display:grid;place-items:center;perspective:460px;background:radial-gradient(ellipse,#354271,#090d20);border-radius:16px;overflow:hidden';
 const model=el('div',null,stage);
 model.style.cssText='position:relative;width:124px;height:132px;transform-style:preserve-3d;transform:rotateX(-9deg) rotateY(-22deg)';
 for(let z=-10;z<=10;z+=2){
  const part=css=>{const p=el('div',null,model);p.style.cssText='position:absolute;transform:translateZ('+z+'px);background:linear-gradient(115deg,#97531a,#fff4b2 34%,#daa03a 60%,#844414);'+css;return p};
  part('left:51px;top:74px;width:22px;height:42px');
  part('left:14px;top:108px;width:96px;height:17px;border-radius:5px');
  const visor=part('top:14px;width:124px;height:74px;border-radius:24px 24px 32px 32px');
  if(z===10)el('div','◉ ▶ ◉',visor).style.cssText='margin:5px;border-radius:20px 20px 28px 28px;background:linear-gradient(145deg,#456b9a,#11152a 60%,#553483);color:#ffe28a;text-align:center;font:32px/64px sans-serif';
 }
 if(model.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  model.animate(['-22','26','-22'].map(y=>({transform:'rotateX(-9deg) rotateY('+y+'deg)'})),{duration:4200,easing:'ease-in-out'});
 el('p','Proverbes 22:29 · L’habileté dans le travail',box);
 if(!xp)button(box,'Recevoir mon trophée',()=>{
  if(!key){status.textContent='Stockage indisponible.';return}
  if(key!==cinemaKey()){render(true);return}
  try{localStorage.setItem(key,'earned')}catch{}
  if(cinemaXP(key))render(true);
  else status.textContent='Impossible de sauvegarder le trophée sur cet appareil.';
 });
}
function render(force=false){
 if(!page||!page.classList.contains('active'))return;
 if(blocked()){metrics.replaceChildren();rows.replaceChildren();history.replaceChildren();trophyBox.replaceChildren();privateBox.replaceChildren();select.replaceChildren();editor.hidden=true;lastData='';status.textContent='Données en attente de restauration ou appartenant à un autre compte. Aucun changement possible.';return}
 editor.hidden=false;
 const d=data(),ck=cinemaKey(),bonus=cinemaXP(ck),stamp=JSON.stringify([d,ck,bonus]);
 if(!force&&lastData===stamp){renderPrivate();return}lastData=stamp;
 const active=select.value||'general',items=d.items,entries=d.entries||[],total=items.reduce((n,x)=>n+x.total,0),done=items.reduce((n,x)=>n+x.done,0),skillTotal=items.reduce((n,x)=>n+x.skills,0),mastered=items.reduce((n,x)=>n+x.mastered,0);
 status.textContent=d.missing?'Certaines données de progression sont indisponibles sur cet appareil.':d.entries===null?'Le journal ne peut pas être lu ; aucune écriture ne sera effectuée.':'Progression lue dans les données de cet appareil. Les trophées privés proviennent du compte connecté.';
 metrics.replaceChildren();
 const a=d.academy;
 const archiveCard=card(metrics,'Objectifs archivés',String(items.filter(x=>x.archived).length),'Conservés dans ton historique, hors des objectifs actifs.');button(archiveCard,'Consulter les archives',()=>window.SynapseArchive?.open());
 const ac=card(metrics,'Engineer Academy',a?a.rank:'Non évalué',a?a.passed+'/30 missions · '+a.independent+' indépendantes · '+a.labs+'/'+a.labTotal+' travaux pratiques':'Ouvre l’académie pour retrouver tes acquis.');
 if(a){bar(ac,a.passed,30);el('p',a.guided+' étapes guidées · '+a.guided*10+' XP guidés (distincts des missions)',ac)}
 link(ac,'Ouvrir Engineer Academy','./synapse-engineer-academy.html');
 link(ac,'Mes projets','./mes-projets.html');
 if(bonus)card(metrics,'Cinéma VR','5 000 XP','Trophée légendaire · enregistré sur cet appareil');
 const desk=window.SynapseKaizenAcademy?.desk?.();
 if(desk){
  const work=card(metrics,'Software & DevOps · Bureau VR',desk.projects+' projet(s)',desk.versions+' version(s) · '+desk.verified+' améliorations vérifiées · '+desk.total+' XP locaux');
  link(work,'Ouvrir mes projets','./mes-projets.html?v=28');
 }
 const mc=card(metrics,'Missions Synapse',done+' / '+total,'Missions enregistrées, archives comprises');bar(mc,done,total);
 const sc=card(metrics,'Compétences',mastered+' / '+skillTotal,'Compétences maîtrisées, archives comprises');bar(sc,mastered,skillTotal);
 const lc=card(metrics,'Parcours personnel',d.ladder?(d.ladder.finished?'25':String(Math.min(24,nonneg(d.ladder.current))))+' / 25':'Non chargé','Marches de ton parcours existant · stockage de cet appareil');if(d.ladder)bar(lc,d.ladder.finished?25:Math.min(24,nonneg(d.ladder.current)),25);
 card(metrics,'Retours au centre',d.xp?String(nonneg(d.xp.returns)):'Non chargé','Historique de Synapse, pas une mesure de ta valeur spirituelle.');
 const cycles=entries.filter(completed),today=day();
 card(metrics,'Kaizen',cycles.length+' cycles',cycles.filter(e=>e.date===today).length+' aujourd’hui · '+new Set(cycles.map(e=>e.date)).size+' jours documentés');
 select.replaceChildren();const op=el('option','Amélioration générale',select);op.value='general';
 for(const item of items.filter(x=>!x.archived)){const o=el('option',item.title,select);o.value='b:'+item.id}
 if([...select.options].some(o=>o.value===active))select.value=active;
 rows.replaceChildren();
 if(!items.some(x=>!x.archived))el('p','Aucune bulle active. Tu peux réactiver un objectif dans les archives ou créer une nouvelle bulle.',rows);
 for(const item of items.filter(x=>!x.archived)){
  const c=el('article',null,rows,'kz-card');el('strong',item.title,c);el('p','Niveau à travailler : '+item.level,c);
  el('p','Missions : '+item.done+'/'+item.total+' · Compétences maîtrisées : '+item.mastered+'/'+item.skills,c);bar(c,item.done,item.total);
  el('p',item.next?'Prochaine mission : '+item.next:item.skillNext?'Compétence à travailler : '+item.skillNext:'Choisis un petit progrès concret.',c);
  button(c,'Préparer un petit pas',()=>{select.value='b:'+item.id;startEditor();editor.scrollIntoView({block:'start',behavior:'smooth'})});
 }
 history.replaceChildren();
 const week=el('div',null,history,'kz-week');
 for(let i=6;i>=0;i--){const date=new Date();date.setDate(date.getDate()-i);const k=day(date),count=cycles.filter(e=>e.date===k).length;const cell=el('div',null,week,'kz-day'+(count?' kz-done':''));el('small',date.toLocaleDateString('fr-CA',{weekday:'short'}),cell);el('strong',String(count),cell);el('small',k.slice(5),cell)}
 const recent=entries.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12);
 for(const e of recent){const c=el('article',null,history,'kz-card');el('strong',(completed(e)?'✓ ':'En cours · ')+e.date+' · '+(items.find(x=>'b:'+x.id===e.bubble)?.title||'Amélioration générale'),c);el('p',e.plan||'Objectif à préciser',c);if(e.next)el('p','Prochain ajustement : '+e.next,c);button(c,'Revoir ce cycle',()=>{if([...select.options].some(o=>o.value===e.bubble))select.value=e.bubble;loadEditor(e);editor.scrollIntoView({block:'start',behavior:'smooth'})})}
 trophyBox.replaceChildren();
 cinemaAward(ck,bonus);
 for(const t of achievements(entries))card(trophyBox,t.earned?'🏆 Gagné · Kaizen (autodéclaré)':'🔒 À gagner',t.name,t.description);
 if(a)for(const [n,verse,required] of [['Maîtrise de soi','Galates 5:22-23',1],['Persévérance','Jacques 1:4',5],['Sagesse','Proverbes 2:6',10],['Humilité','Proverbes 22:4',20],['Diligence','Proverbes 21:5',30]])card(trophyBox,a.passed>=required?'🏆 Gagné · missions Academy':'🔒 Academy',n,verse+' · '+a.passed+'/'+required+' missions validées');
 renderPrivate(force);
}
function loadEditor(e){
 editing=e?.id||'';for(const k of Object.keys(fields))fields[k].value=e?.[k]||'';
 editor.dataset.date=e?.date||day();$('.kz-editor-date',editor).textContent='Cycle du '+editor.dataset.date;
}
function startEditor(){const d=data();const found=d.entries?.find(e=>e.date===day()&&e.bubble===select.value);loadEditor(found)}
function saveCycle(){
 if(blocked()){status.textContent='Écriture bloquée : vérifie le compte et la restauration.';return}
 let entries;
 try{entries=journal(read(KEY))}catch{status.textContent='Journal illisible : aucune écriture effectuée.';return}
 const prior=entries.find(e=>e.id===editing);
 const e={id:prior?.id||'kz-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),date:prior?.date||day(),bubble:prior?.bubble||select.value||'general'};
 for(const k of Object.keys(fields))e[k]=fields[k].value.trim().slice(0,1000);
 if(!e.plan){status.textContent='Écris d’abord une petite amélioration concrète.';fields.plan.focus();return}
 const next=entries.filter(x=>x.id!==e.id).concat(e);
 try{localStorage.setItem(KEY,JSON.stringify({version:1,entries:next}));editing=e.id;render(true);status.textContent=completed(e)?'Cycle documenté. Les récompenses Kaizen ont été recalculées.':'Cycle sauvegardé en cours. Reviens le compléter après ton action.'}catch{status.textContent='Sauvegarde impossible : vérifie le stockage ou le compte.'}
}
function open(id){
 if(!page)install();if(!page)return;
 window.SynapseKaizenAcademy?.leaveFullscreen?.();
 for(const t of document.querySelectorAll('.tab'))t.classList.toggle('active',t===tab);
 for(const p of document.querySelectorAll('.page'))p.classList.toggle('active',p===page);
 lastData='';render(true);if(id&&[...select.options].some(o=>o.value==='b:'+id))select.value='b:'+id;startEditor();window.scrollTo(0,0);
}
function psychology(box,key,owner,account){
 const cases=[
 ['Le prix au kiosque','Une étudiante compare deux barquettes et repart sans acheter.','Les étudiants veulent toujours le prix le plus bas.','Vous cherchez le moins cher, comme les autres étudiants ?','Qu’est-ce qui a compté dans votre choix aujourd’hui ?','Je vis seule. Je ne finirais pas ce grand format avant que les tomates se gâtent.','Le stéréotype attribue une préférence à tout un groupe. Ici, la quantité utile compte. Le budget reste à vérifier.','Jacques 1:19','Écouter avant de répondre.','Proposer un petit format avec le prix au kilo visible. Comparer les achats et les invendus sur deux journées semblables.'],
 ['Le carnet du producteur','Un producteur de 64 ans saisit ses récoltes sur papier après une démonstration d’AgriPilot.','À son âge, il résiste à la technologie.','Pouvez-vous me montrer comment vous notez une récolte dans le tunnel ?','Est-ce que l’application est trop compliquée à votre âge ?','Je travaille avec des gants et le réseau coupe. Le soir je recopie tout sur mon ordinateur.','L’âge ne révèle pas la cause. Observe le lieu, les outils et la double saisie avant de recommander une formation.','Proverbes 18:13','Prendre le temps d’entendre les faits avant de conclure.','Tester une saisie hors ligne avec de grands boutons. Mesurer le temps et les erreurs sur dix récoltes, puis demander son avis.'],
 ['Le tunnel reporté','Une maraîchère reporte pour la troisième fois sa décision d’ajouter un tunnel.','Elle manque de motivation.','Pourquoi avez-vous si peur de grandir ?','Qu’est-ce qui devrait être clarifié pour que vous puissiez décider ?','Les ventes sont bonnes en août, mais je dois payer le tunnel au printemps.','Attribuer le retard à son caractère masque une contrainte possible de trésorerie. Un projet rentable peut manquer de liquidités.','Luc 14:28','Par analogie, calculer la dépense avant de s’engager.','Comparer avec elle les soldes mensuels avec et sans tunnel. Repérer le mois le plus serré et convenir du seuil qui justifierait un report.'],
 ['Le décideur invisible','Un couple visite le kiosque. Une seule personne pose des questions sur les paniers.','La personne qui parle prend forcément la décision.','Comment choisissez-vous votre panier à la maison ?','Vous décidez donc seul de l’abonnement ?','Je compare les prix. Ma conjointe vérifie les horaires, car elle récupère les paniers.','Le porte-parole, le payeur et la personne qui utilise le service peuvent être différents. Vérifie les rôles sans les attribuer selon le genre.','Proverbes 20:5','Aider la personne à exprimer ce qui guide son choix.','Fournir une fiche partageable avec tarifs et horaires. Demander aux deux personnes si elles peuvent identifier une option qui leur convient.'],
 ['Le silence après l’achat','Trois clients ne renouvellent pas leur abonnement. Aucun ne dépose de plainte.','Mon collègue pense que le produit est excellent. Je ne questionne que les abonnés fidèles.','Qu’aimez-vous le plus dans nos paniers ?','Comment s’est passée votre dernière saison et qu’est-ce qui a influencé votre décision ?','Nous aimions les produits. Le point de retrait a changé et le trajet est devenu trop long.','Le biais de confirmation favorise les témoignages qui confortent une conviction. Une réponse ne représente pas les trois clients.','Proverbes 18:17','Examiner aussi un autre point de vue.','Avec leur accord, interroger anciens et nouveaux abonnés de la même façon. Si le trajet revient souvent, tester un autre lieu et compter les retraits.'],
["« Rien ne changera »","À Kpalimé, une coopérative refuse un nouveau registre. Une membre dit « On a déjà essayé deux fois. Rien ne changera. »","Le groupe a renoncé à progresser.","Que s’est-il passé après les deux premiers essais ?","Pourquoi refusez-vous tout progrès ?","On notait les pertes, puis personne ne revenait nous dire ce qui avait été décidé.","Le découragement peut venir de décisions sans suivi. Vérifie qui recevait les relevés et ce qui en était fait.","Ecclésiaste 11:6","Essayer une action malgré l’incertitude et en examiner les fruits.","Pendant deux semaines, choisir ensemble une perte à suivre. Chaque vendredi, communiquer une décision, son responsable et le résultat obtenu."],
["Courir sans gagner","À Lomé, une vendeuse passe de 10 à 15 livraisons par jour. Elle travaille deux heures de plus et garde moins d’argent.","Plus de commandes garantit un meilleur revenu.","Il suffit de livrer encore plus, non ?","Que rapporte une tournée après les dépenses et combien de temps prend-elle ?","Avant, il me restait 6 000 F CFA pour 6 heures. Maintenant, c’est 5 600 pour 8 heures, après les mêmes catégories de dépenses.","Le montant restant par heure passe de 1 000 à 700 F CFA. Vérifie les coûts oubliés et les kilomètres à vide avant de conclure.","1 Corinthiens 9:26","Donner une direction précise à ses efforts.","Regrouper les livraisons par quartier pendant une semaine. Comparer le montant par heure, le total quotidien et les retards avec la semaine précédente."],
["Qui fait quoi ?","À Tsévié, deux employés préparent la même commande de tomates. Une autre commande reste au dépôt.","L’équipe manque de sérieux.","Pouvez-vous retracer la commande depuis l’appel jusqu’au départ ?","Qui est encore responsable de ce désordre ?","L’un reçoit les appels et l’autre les messages. Chacun tient son propre cahier.","Deux sources de commandes peuvent produire des doublons même avec une équipe attentive.","1 Corinthiens 14:40","Organiser le travail avec ordre.","Tester un registre partagé avec numéro, responsable et statut. Sur 30 commandes, compter les doublons et les oublis."],
["Planifier la saison","À Atakpamé, une ferme a vendu sa récolte mais reporte l’achat des semences.","La famille ne sait pas gérer son argent.","Vous avez dépensé la recette trop vite ?","Quand les paiements arrivent-ils et à quelles dates devez-vous payer vos fournisseurs ?","L’acheteur paie dans trente jours. Les semences sont à payer cette semaine.","Une vente enregistrée ne signifie pas que l’argent est disponible. Vérifie le calendrier des flux.","Luc 14:28","Évaluer les ressources avant de commencer.","Tracer les entrées et sorties sur huit semaines. Chiffrer le manque puis comparer un acompte client et un délai fournisseur, avec leur accord."],
["Oser un premier essai","À Kara, un groupement reporte le lancement de paniers sur commande.","Personne ne veut prendre d’initiative.","Quelle perte pourriez-vous supporter si le premier essai échouait ?","Qui aura enfin le courage de se lancer ?","Le transporteur exige un véhicule complet. Nous avons seulement six commandes fermes.","Une hésitation peut traduire une limite de risque raisonnable. Vérifie le coût minimum du trajet.","Ecclésiaste 11:4","Éviter d’attendre que toutes les conditions soient parfaites.","Demander un devis de transport partagé et calculer le nombre minimal de paniers. Tester sur précommande si le groupe accepte le risque."],
["Changer de méthode","À Aného, les vendeuses reprennent leur ancien système de tri après une formation.","Elles sont fermées au changement.","Pourquoi restez-vous attachées aux vieilles habitudes ?","Montrez-moi ce qui se passe au moment du tri quand le camion arrive.","Le nouveau tri demande trois caisses par lot. Nous en avons deux et le camion attend.","Le matériel disponible peut rendre la méthode impraticable. Observer une tournée permet de le vérifier.","Proverbes 18:13","Écouter les raisons avant de répondre.","Emprunter une troisième caisse avec accord. Sur deux lots comparables, mesurer le temps de tri et les fruits abîmés."],
["Vendre maintenant ou attendre","À Sokodé, un producteur accepte un prix inférieur pour un paiement immédiat.","Il ne pense jamais au lendemain.","Quelles conséquences aurait un paiement dans deux semaines ?","Pourquoi sacrifiez-vous toujours votre avenir ?","Les ouvriers doivent être payés vendredi. L’autre acheteur a déjà payé en retard.","Comparer le prix, le délai, la fiabilité et les obligations. Une offre plus élevée peut créer un déficit immédiat.","Proverbes 21:5","Examiner soigneusement les options avant de décider.","Comparer les deux offres après frais et dates de paiement. Étudier une vente fractionnée si elle couvre les salaires à temps."],
["Quand une personne manque","À Dapaong, les expéditions s’arrêtent dès que la coordinatrice est absente.","Ses collègues manquent d’autonomie.","Pourquoi attendez-vous toujours qu’on vous aide ?","Que faut-il pour valider un départ en son absence ?","Elle seule connaît le tarif convenu et possède l’autorisation de valider le bon.","La dépendance peut venir de la répartition des droits et des connaissances. Vérifier les responsabilités officielles.","Galates 6:5","Réfléchir à la responsabilité que chacun peut assumer.","Faire approuver une délégation limitée, former un remplaçant et simuler un départ. Vérifier le délai et la conformité du bon."]
 ];
 const root=el('details',null,box);root.open=true;
 root.style.cssText='margin:12px 0;padding:12px;background:#f4f6ed;color:#153c34;border-radius:12px;line-height:1.5';
 const head=el('summary','Togo · 8 études de cas en psychologie humaine',root);
 head.style.cssText='cursor:pointer;font-weight:bold;color:#153c34';
 el('p','Un stéréotype généralise une idée à un groupe. Un biais peut orienter les indices que tu retiens. Cherche un fait qui pourrait changer ton avis.',root);
 const score=el('strong','',root);
 const pick=el('select',null,root);pick.setAttribute('aria-label','Situation à analyser');
 pick.style.cssText='width:100%;margin:10px 0;padding:9px;background:white;color:#153c34';
 const clients=el('optgroup',null,pick),togo=el('optgroup',null,pick);
 clients.label='Comprendre la clientèle';togo.label='Togo · Organisation et rentabilité';
 cases.forEach((r,i)=>el('option',(i<5?i+1:i-4)+' · '+r[0],i<5?clients:togo));
 const context=el('p','',root);
 const area=el('div',null,root);
 const storeKey=key+'-psychologie-v1';
 const load=()=>{if(blocked()||owner()!==account)throw Error();const v=JSON.parse(localStorage.getItem(storeKey)||'{}');if(!object(v))throw Error();return v};
 function update(){try{const s=load();score.textContent='Togo · '+cases.slice(5).filter((_,i)=>s[i+5]===true).length+'/8 · Total '+cases.filter((_,i)=>s[i]===true).length+' / '+cases.length+' analyses terminées'}catch{score.textContent='Suivi indisponible'} }
 function show(){
   area.replaceChildren();update();
   context.textContent=pick.selectedIndex>=5?'Togo · Cas fictif. Ce jugement est une hypothèse à examiner. Il ne décrit ni une population ni une culture.':'Parcours clientèle · Cas fictif';
   const i=pick.selectedIndex,[,fact,belief,a,b,reply,why,verse,principle,test]=cases[i];
   const line=(title,body)=>{el('strong',title,area);const p=el('p',body,area);p.style.cssText='font-size:14px;color:#153c34;margin:4px 0 12px'};
   line('Observation',fact);line('Jugement à vérifier',belief);
   line('Quelle question poserais-tu ?','Choisis celle qui laisse la personne expliquer son point de vue.');
   const choices=el('div',null,area),feedback=el('p','',area);feedback.setAttribute('role','status');
   [a,b].forEach((q,j)=>{
     button(choices,q,()=>{
       if(j!==[1,0,1,0,1,0,1,0,1,0,1,0,1][i]){feedback.textContent='Cette formulation suggère déjà une réponse. Essaie une question qui laisse place à une surprise.';return}
       choices.remove();feedback.remove();
       line('Réponse simulée','« '+reply+' »');
       line('À toi de proposer un test','Que changerais-tu et comment vérifierais-tu si cela aide ? Évite les noms et les données personnelles.');
       const draft=el('textarea',null,area);draft.rows=4;draft.setAttribute('aria-label','Ma solution et mon indicateur');
       draft.style.cssText='width:100%;box-sizing:border-box;background:white;color:#153c34;padding:8px';
       el('small','Brouillon temporaire effacé en changeant de cas ou en quittant la bulle.',area);
       const compare=el('div',null,area),hint=el('p','',area);
       button(compare,'Comparer mon analyse',()=>{
         if(!draft.value.trim()){hint.textContent='Écris d’abord une idée, même courte.';draft.focus();return}
         compare.remove();hint.remove();line('Ce que tu peux vérifier',why);line(verse+' · Application biblique',principle);line('Une solution à tester',test);
         line('Retour sur ton idée','Quelle observation te ferait abandonner ou modifier ta solution ?');
         const end=el('div',null,area);
         button(end,'Terminer cette analyse',()=>{
           try{const s=load();s[i]=true;localStorage.setItem(storeKey,JSON.stringify(s));update();end.textContent='Analyse terminée. Choisis un autre cas dans la liste.'}
           catch{end.textContent='Progression non enregistrée. Vérifie ton compte et le stockage.'}
         });
       });
     });
     choices.lastChild.style.cssText='display:block;width:100%;white-space:normal;background:#155447;color:white;padding:10px;margin:6px 0;border-radius:8px;text-align:left';
   });
 }
 pick.selectedIndex=5;
 try{const saved=load();const next=cases.findIndex((_,i)=>i>=5&&!saved[i]);if(next>=5)pick.selectedIndex=next}catch{}
 pick.onchange=show;show();
 el('small','Cas fictifs. Repères marketing tirés de P. Filiatrault et F. Rodier, Comment faire un plan de marketing stratégique (2021), sections sur les motivations et le comportement d’achat. Les applications bibliques sont proposées pour ta réflexion personnelle.',root);
}
function agriPilot(panel,id){
 const phases=[
 ['Besoin du maraîcher','Décrire la décision à prendre avant d’ajouter un tunnel de tomates.','Rédiger une question à poser au producteur et un critère de réussite.'],
 ['Données','Lister les plants, le rendement par plant, les pertes et le prix par kg pour chaque variété.','Créer un formulaire avec unités et refuser les pertes hors de 0 à 100 %.'],
 ['Rentabilité','Calculer les kilos vendables et le chiffre d’affaires par variété.','Séparer charges fixes et variables puis calculer le résultat annuel.'],
 ['Aide à la décision','Comparer un et cinq tunnels en faisant varier le prix et les pertes.','Présenter une recommandation avec ses hypothèses et ses limites.'],
 ['Passage à l’action','Demander au producteur ce qui bloque sa décision sans présumer de la cause.','Proposer une petite action au choix et prévoir une date de suivi.'],
 ['Validation','Vérifier que 300 plants à 4 kg avec 15 % de pertes donnent 1 020 kg vendables.','Tester avec un producteur, recueillir son avis et documenter une amélioration.']
 ];
 const tasks=phases.flatMap(([phase,...lines],i)=>lines.map((line,j)=>({phase,line,key:i+'-'+j})));
 const box=el('section',null,null,'kz-bubble');
 // The compact view groups secondary controls after the bubble hook returns.
 const title=panel.querySelector('h3');
 panel.append(box);
 queueMicrotask(()=>{
   if(!panel.contains(box)||!title||title.parentNode!==panel)return;
   if(panel.querySelector('[data-missions],[data-skills]'))return;
   panel.querySelector('.syn-min-next')?.remove();
   title.after(box);
 });
 box.style.cssText='background:#123c34;color:#effff6;padding:14px;border-radius:14px;overflow-wrap:anywhere;text-align:left';
 el('small','BUSINESS ANALYST  /  PROJET',box);
 el('h3','AgriPilot · Tomates sous tunnel',box);
 const owner=()=>{try{return JSON.parse(session()||'null')?.user?.id||'local'}catch{return 'local'}};
 const account=owner(),key=(account==='local'?'':'second-brain-')+'agripilot:v1:'+JSON.stringify([account,id]);
 const read=()=>{
   const value=JSON.parse(localStorage.getItem(key)??'{}');
   if(!object(value))throw Error();
   return value;
 };
 psychology(box,key,owner,account);
 const progress=el('strong','',box);
 const meter=el('progress',null,box);meter.max=tasks.length;
 meter.style.cssText='display:block;width:100%;accent-color:#72e4b8;margin:8px 0';
 const focus=el('p','',box);
 const list=el('details',null,box);
 el('summary','Voir les étapes et les tâches',list);
 const checks=[];
 for(const t of tasks){
   if(t.key.endsWith('-0'))el('h4',t.phase,list);
   const label=el('label',null,list);
   label.style.cssText='display:flex;align-items:start;gap:8px;padding:8px 0;color:inherit';
   const c=el('input',null,label);c.type='checkbox';c.style.cssText='width:20px;height:20px;flex:none';
   el('span',t.line,label);checks.push(c);
   c.onchange=()=>{
     try{
       if(blocked()||account!==owner())throw Error();
       const state=read();state[t.key]=c.checked;
       localStorage.setItem(key,JSON.stringify(state));refresh(state);
     }catch{c.checked=!c.checked;status.textContent='Modification non enregistrée. Rouvre la bulle et vérifie le stockage.'}
   };
 }
 const obstacle=el('select',null,box);
 obstacle.setAttribute('aria-label','Besoin du moment');
 obstacle.style.cssText='width:100%;margin:10px 0;color:#123c34;background:white;padding:8px';
 for(const choice of ['Je veux avancer','Je manque de temps','Je ne comprends pas cette étape','Je crains de me tromper'])el('option',choice,obstacle);
 const prompt=el('textarea',null,box);prompt.readOnly=true;prompt.rows=5;
 prompt.setAttribute('aria-label','Question pour ChatGPT');
 prompt.style.cssText='width:100%;box-sizing:border-box;background:#f2fff8;color:#123c34;padding:8px';
 button(box,'Copier pour ChatGPT',async()=>{
   try{await navigator.clipboard.writeText(prompt.value);status.textContent='Question copiée.'}
   catch{prompt.focus();prompt.select();status.textContent='Texte sélectionné. Utilise la commande Copier.'}
 });
 const status=el('p','',box);status.setAttribute('role','status');
 el('small',account==='local'?'Progression locale sur cet appareil.':'Sauvegarde locale · synchronisation selon l’état de Synapse Cloud.',box);
 function refresh(state){
   tasks.forEach((t,i)=>checks[i].checked=state[t.key]===true);
   const count=checks.filter(c=>c.checked).length;
   meter.value=count;progress.textContent=count+' / '+tasks.length+' · '+Math.round(count/tasks.length*100)+' %';
   const task=tasks.find((t,i)=>!checks[i].checked);
   focus.textContent=task?task.phase+' — '+task.line:'Projet terminé ! Prépare ta démonstration.';
   function question(){
     status.textContent='';
     prompt.value='Je développe AgriPilot pour analyser la rentabilité de tunnels de tomates. '+focus.textContent+' '+obstacle.value+'. Peux-tu me poser une seule question pour avancer en 10 minutes, attendre mon essai et ensuite m’aider à le vérifier ?';
   }
   obstacle.onchange=question;question();
 }
 try{refresh(read())}catch{status.textContent='Lecture impossible. Vérifie le stockage du navigateur.'}
}
function bubble(panel,node){
 if(!panel||!node||node.center||blocked())return;
 const id=String(node.sourceId??node.id),item=data().items.find(x=>x.id===id);
 const title=String(node.label||node.title||item?.title||'').toLowerCase().replace(/[^a-z]/g,'');
 if(/agr[oi]pil[oô]t/.test(title)){
   const heading=panel.querySelector('h3');
   const link=el('a','Ouvrir AgriPilot AI · Psychologie humaine',panel);
   link.href='https://agripilot-ai-rho.vercel.app/psychologie.html';
   link.target='_blank';link.rel='noopener noreferrer';
   link.style.cssText='display:block;background:#a9f3cf;color:#103932;padding:14px;border-radius:12px;margin:10px 0;font-weight:700;text-align:center';
   queueMicrotask(()=>{
     if(!panel.contains(link))return;
     // Synapse adds the stored shortcut after this hook, inside the details section.
     for(const old of panel.querySelectorAll('a[href]')){
       if(old!==link&&old.textContent.trim()==='Ouvrir le lien associé')old.remove();
     }
     if(heading?.parentNode===panel)heading.after(link);
   });
   return;
 }
 const box=el('section',null,null,'kz-bubble');el('strong','Kaizen · '+(item?.level||'Non évalué'),box);
 el('p',item?item.done+'/'+item.total+' missions · '+item.mastered+'/'+item.skills+' compétences maîtrisées':'Définis un petit progrès dans cette bulle.',box);
 button(box,'Mon prochain petit pas',()=>open(id));panel.append(box);
}
function install(){
 if(page)return;
 const nav=$('nav.tabs'),app=$('.app');if(!nav||!app)return;
 const style=el('style',null,document.head);style.textContent=
 '#page-kaizen{color:var(--ink,#172c28);padding:clamp(10px,2vw,22px)}#page-kaizen .kz-head{background:#153b36;color:#e8fff3;border-radius:18px;padding:22px;margin-bottom:14px}#page-kaizen .kz-head h2{color:#fff;font-size:clamp(22px,4vw,32px);margin:0 0 6px}#page-kaizen .kz-head p{margin:6px 0;color:#d6ebe3}#page-kaizen .kz-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:10px;margin:12px 0}#page-kaizen .kz-card{border:1px solid var(--line,#cbd8d0);background:var(--soft,#f5faf7);border-radius:14px;padding:13px;min-width:0;overflow-wrap:anywhere}#page-kaizen .kz-card strong{display:block;font-size:17px;margin:4px 0}#page-kaizen .kz-card small,#page-kaizen .kz-card p{font-size:12px;line-height:1.5;margin:5px 0}#page-kaizen h3{margin:23px 0 8px}#page-kaizen progress{width:100%;accent-color:#26846b;height:9px}#page-kaizen button,#page-kaizen .kz-link{display:inline-block;padding:10px 12px;min-height:42px;border:1px solid #5c8979;border-radius:10px;background:#e7f3eb;color:#163f34;font:inherit;font-size:13px;font-weight:700;cursor:pointer;text-decoration:none;margin-top:7px}#page-kaizen label{display:block;font-weight:700;font-size:13px;margin:10px 0}#page-kaizen textarea,#page-kaizen select{display:block;width:100%;box-sizing:border-box;background:var(--card,#fff);color:var(--ink,#172c28);border:1px solid #9db2a6;border-radius:9px;padding:10px;font:inherit;margin-top:5px}#page-kaizen textarea{min-height:65px;resize:vertical}#page-kaizen .kz-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin:12px 0}#page-kaizen .kz-day{border:1px solid #b0c4ba;border-radius:8px;text-align:center;padding:7px 2px;font-size:12px;overflow:hidden}#page-kaizen .kz-day strong{display:block;font-size:19px}#page-kaizen .kz-day small{display:block;font-size:10px}#page-kaizen .kz-done{background:#d5f0de;color:#184936}.kz-bubble{border:1px solid #64b29a;border-radius:10px;padding:10px;margin:8px 0;background:#153a35;color:#d8fff0}.kz-bubble p{font-size:12px;margin:5px 0}#page-kaizen [hidden]{display:none!important}';
 tab=el('button','↗ Kaizen',nav,'tab');tab.type='button';tab.dataset.page='kaizen';tab.addEventListener('click',()=>open());
 page=el('section',null,app,'page');page.id='page-kaizen';
 const head=el('div',null,page,'kz-head');el('h2','SYNAPSE · KAIZEN',head);el('p','Un petit progrès à la fois. Observer, agir, vérifier, ajuster.',head);el('p','Une seule intention à la fois ; Jéhovah reste le centre de ta carte.',head);
 const actions=el('div',null,head);button(actions,'Actualiser mon bilan',()=>render(true));button(actions,'Retour à Synapse',()=>$('.tab[data-page="synapse"]')?.click());
 status=el('p','',page);status.setAttribute('role','status');
 el('h3','Mon tableau de bord',page);metrics=el('div',null,page,'kz-grid');
 el('h3','Mon prochain petit pas · cycle PDCA',page);
 editor=el('div',null,page,'kz-card');el('p','',editor,'kz-editor-date');
 const label=el('label','Bulle concernée',editor);select=el('select',null,label);select.addEventListener('change',startEditor);
 fields={};for(const [k,title,hint] of [['plan','1. Planifier','Quel petit changement veux-tu faire ?'],['action','2. Agir','Qu’as-tu réellement fait ?'],['result','3. Vérifier','Quel résultat as-tu constaté ?'],['next','4. Ajuster','Que feras-tu ensuite ?']]){const l=el('label',title,editor);const field=el('textarea',null,l);field.placeholder=hint;field.maxLength=1000;fields[k]=field}
 button(editor,'Enregistrer le cycle',saveCycle);button(editor,'Nouveau cycle',()=>loadEditor(null));el('p','Un cycle est terminé lorsque les quatre étapes sont renseignées. Les cycles sont autodéclarés ; ils ne remplacent pas les tests de compétence.',editor);
 el('h3','Progression des bulles actives',page);el('p','Le niveau affiché est le prochain niveau à travailler parmi les compétences enregistrées, pas une note sur ta personne.',page);rows=el('div',null,page,'kz-grid');
 el('h3','Mes trophées privés déjà gagnés',page);privateBox=el('div',null,page);
 el('h3','Mes défis et trophées de progression',page);trophyBox=el('div',null,page,'kz-grid');
 el('h3','Mes sept derniers jours et mon journal',page);history=el('div',null,page);
 el('p','Le journal utilise le stockage Second Cerveau existant. La synchronisation dépend de ton compte et de l’état de ton cloud. Aucune donnée personnelle n’est ajoutée au dépôt public.',page);
 const tools=$('#page-synapse .syn-tools');if(tools)button(tools,'↗ Tableau de bord Kaizen',()=>open());
 window.addEventListener('storage',()=>{if(page.classList.contains('active'))render(true);else if(privateSession!==session()){privateBox.replaceChildren();privateSession=undefined;privateUpdated=0}});
 window.addEventListener('focus',()=>{if(page.classList.contains('active'))render(true)});
 window.addEventListener('hashchange',()=>{if(location.hash==='#kaizen')open()});
 setInterval(()=>{if(privateSession!==undefined&&privateSession!==session()){privateBox.replaceChildren();privateSession=undefined;privateUpdated=0}if(page.classList.contains('active'))render()},2500);
 if(location.hash==='#kaizen')open();
}
window.SynapseKaizen={open,bubble};
function directTogo(){
 if(new URLSearchParams(location.search).get('agripilot')!=='togo')return;
 const modal=el('dialog',null,document.body);
 modal.style.cssText='box-sizing:border-box;width:min(96vw,630px);max-height:90dvh;padding:14px;border:0;border-radius:18px;background:#123c34;color:white;overflow:auto';
 const back=el('button','Retour à Synapse',modal);
 back.style.cssText='color:white;background:#245e50;padding:10px;border:1px solid #9acbbb;border-radius:10px';
 back.onclick=()=>modal.close();
 modal.onclose=()=>{modal.remove();const u=new URL(location.href);u.searchParams.delete('agripilot');history.replaceState(null,'',u)};
 modal.showModal();
 const container=el('div',null,modal);
 function display(){
   container.replaceChildren();
   if(blocked()){
     el('p','Termine la restauration de ton compte dans Synapse avant de reprendre.',container);
     button(container,'Réessayer',display);return;
   }
   const match=collect(read(SOURCE)?.tree,{},{}).find(n=>/bus(?:i)?nessanalyst|busnesanalyst|analystedaffaires/.test(n.title.toLowerCase().replace(/[^a-z]/g,'')));
   if(!match)el('p','Bulle introuvable sur cet appareil. La progression de cet accès direct est séparée.',container);
   const owner=()=>read(AUTH)?.user?.id||'local',account=owner();
   const key=(account==='local'?'':'second-brain-')+'agripilot:v1:'+JSON.stringify([account,match?.id||'direct-togo']);
   psychology(container,key,owner,account);
 }
 display();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',directTogo,{once:true});else directTogo();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
