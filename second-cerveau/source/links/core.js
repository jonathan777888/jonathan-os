/* Local recommendation rules. Only enum values and timestamps cross a view boundary. */
'use strict';
const scopes = {
  map: ['Carte', 'Relie une idée à la branche où tu pourras la tester.'],
  review: ['Bilan du jour', 'Note une chose qui a changé et ce que tu veux essayer demain.'],
  memory: ['Mémoire', 'Note un fait et la décision qu’il peut éclairer.'],
  tasks: ['Tâches', 'Choisis une action réalisable en deux minutes.'],
  schedule: ['Emploi du temps', 'Réserve un créneau après une activité que tu fais déjà.'],
  learning: ['Apprentissage', 'Reformule une notion de mémoire avant de relire le cours.'],
  kaizen: ['Kaizen', 'Choisis un essai et un seul indice pour vérifier son effet.'],
  synapse: ['Synapse', 'Choisis une seule bulle et définis le premier geste de ta mission.'],
  faith: ['Réflexion', 'Choisis une qualité que tu veux mettre en pratique aujourd’hui.'],
  reflection: ['Agent IA', 'Demande un exemple concret, puis vérifie la réponse.'],
  projects: ['Mes projets', 'Teste une petite modification et garde le résultat.'],
  ece: ['Formation ECE', 'Prédis le résultat d’un essai avant de lancer la simulation.'],
  field: ['Open World', 'Note une observation que tu pourras reproduire au laboratoire.'],
  farm: ['Smart Farm', 'Change un seul paramètre et compare le volume et la durée.'],
  career: ['Carrière', 'Relie une compétence à une exigence d’une offre.'],
  evidence: ['Expérience', 'Conserve une preuve datée et précise ta contribution.'],
  agri: ['AgriPilot', 'Vérifie une hypothèse de production avec une mesure de terrain.'],
  finance: ['Finances', 'Vérifie un montant et son unité avant de décider.'],
  psychology: ['Psychologie', 'Repère ce qui a précédé une action utile.'],
  backup: ['Sauvegardes', 'Vérifie la date de ta dernière sauvegarde avant de continuer.'],
  other: ['Activité', 'Commence par un geste de deux minutes, puis observe son effet.'],
  personal: ['Choix personnel', 'Choisis une petite action cohérente avec tes priorités.']
};
const aims = {
  priority: ['Mes priorités', 'Garde du temps pour ce qui compte le plus.'],
  patience: ['Patience', 'Avant de continuer, prends le temps de vérifier une étape.'],
  honesty: ['Intégrité', 'Sépare ce que tu sais de ce que tu dois encore vérifier.'],
  kindness: ['Bienveillance', 'Après un écart, reprends par un petit geste sans te juger.'],
  consistency: ['Constance', 'Après une routine existante, répète un geste simple.'],
  restraint: ['Maîtrise de soi', 'Fais une pause avant de passer à une nouvelle activité.']
};
const events = {
  planned: 'Une tâche a été créée', finished: 'Une tâche a été cochée',
  linked: 'Un lien a été créé sur la carte', memo: 'Une note a été ajoutée',
  review: 'Un bilan a été enregistré', focus: 'Une séance de concentration est terminée',
  mission: 'Une mission a été validée', skill: 'Une étape de compétence a été validée',
  challenge:'Une mission difficile a été réussie', margin:'Le dernier calcul donne un solde positif ou nul',
  cycle: 'Un cycle Kaizen a été renseigné', practice: 'Un exercice a été terminé',
  agri: 'Une étape agricole a été vérifiée', evidence: 'Une fiche a été préparée',
  career: 'Un critère professionnel a été coché', observation: 'Une observation a été notée',
  farm: 'La simulation respecte les deux contraintes', limit: 'Une contrainte simulée est dépassée',
  budget: 'Le budget est à vérifier', retry: 'Une étape est à reprendre',
  load: 'Tu as signalé un manque de temps', progress: 'Tu as signalé un progrès',
  idea: 'Tu as une idée à essayer', smaller: 'Tu as demandé un geste plus simple',
  acted: 'Tu as réalisé le geste proposé', helped: 'Tu as trouvé ce geste utile',
  aim: 'Tu as choisi un repère', habit:'Tu as réalisé le geste lié à ta routine'
};
const group = {
  planned:'plan', linked:'plan', memo:'plan', idea:'plan', observation:'plan',
  limit:'water', farm:'water', budget:'cost', retry:'ease', load:'ease', smaller:'ease', challenge:'ease',
  acted:'check', habit:'check', helped:'repeat', cycle:'repeat', review:'reflect', focus:'break'
};
const rules = {
  reflect:{
    tasks:'Choisis une décision de ton bilan que tu peux appliquer en deux minutes.',
    schedule:'Associe une décision de ton bilan à un moment précis de ta routine.',
    kaizen:'Choisis un changement à essayer et un signe concret qui te dira s’il t’aide.',
    synapse:'Choisis une mission où mettre en pratique la décision prise pendant ton bilan.',
    learning:'Choisis une notion à revoir en priorité pour respecter ton engagement.',
    agri:'Avant la prochaine étape, vérifie qu’elle respecte la priorité que tu as choisie.',
    finance:'Avant une dépense, vérifie sa place dans les priorités de ton bilan.',
    ece:'Applique ta décision à un essai concret et note le résultat.',
    projects:'Choisis une étape de ton projet en accord avec ta décision.',
    memory:'Note le résultat que tu voudrais observer après cette décision.',
    map:'Relie ta priorité du jour à une branche où tu peux la mettre en pratique.',
    career:'Vérifie si les horaires du poste te laissent du temps pour ta priorité.',
    evidence:'Décris un fait qui montre comment tu as appliqué ta décision.',
    field:'Choisis une observation qui te permettra de vérifier ton choix.',
    farm:'Choisis la contrainte à vérifier en premier dans la simulation.',
    reflection:'Demande un exemple concret pour appliquer ta décision, sans recopier ton bilan.',
    psychology:'Repère une situation dans laquelle ta décision pourrait être difficile à tenir.'
  },
  plan: {
    tasks:'Transforme cette piste en une tâche qui commence par un verbe.',
    schedule:'Repère un créneau libre avant d’ajouter cette action à ta journée.',
    map:'Relie cette piste à un objectif déjà présent sur la carte.',
    synapse:'Ouvre la bulle concernée et définis un critère de réussite observable.',
    kaizen:'Choisis le résultat que tu veux comparer avant et après ton essai.',
    agri:'Choisis l’hypothèse à vérifier avant de modifier ton plan de production.',
    finance:'Estime le coût de cet essai avant d’engager une dépense.',
    ece:'Transforme cette idée en une mesure que tu peux reproduire.'
  },
  ease: {
    tasks:'Garde une seule tâche pour maintenant et réduis son premier geste à deux minutes.',
    schedule:'Prévois une pause et choisis le seul engagement à maintenir ensuite.',
    review:'Quel obstacle as-tu rencontré et que pourrais-tu simplifier demain ?',
    faith:'Quelle petite action reste à ta portée aujourd’hui, sans pression ?',
    synapse:'Reprends une mission déjà commencée au lieu d’en ouvrir une autre.',
    learning:'Reprends une question et reformule-la en une phrase.',
    ece:'Refais un seul essai guidé et change une variable à la fois.',
    agri:'Choisis la seule donnée manquante qui bloque ta prochaine décision.',
    projects:'Réduis le test à une seule hypothèse et vérifie-la.',
    kaizen:'Réduis la prochaine action à deux minutes. Note ensuite si elle était plus facile.',
    psychology:'Repère un obstacle que tu peux enlever de ton environnement.'
  },
  gain: {
    faith:'Dans cette situation, quelle qualité as-tu pu mettre en pratique ?',
    kaizen:'Écris ce qui a facilité cette étape et le prochain geste à répéter.',
    review:'Qu’est-ce qui a rendu cette étape possible et où pourrais-tu réutiliser cette méthode ?',
    schedule:'Choisis quand refaire le même geste sans augmenter la charge.',
    tasks:'Choisis la prochaine étape et donne-lui un critère de réussite.',
    synapse:'Dans une autre bulle, cherche une situation où appliquer la méthode qui a fonctionné.',
    memory:'Garde une trace du résultat et d’une limite de ton essai.',
    learning:'Explique comment tu as obtenu ce résultat, sans consulter tes notes.'
  },
  water: {
    agri:'Compare la réserve et le débit simulés aux mesures réelles du terrain avant toute décision.',
    finance:'Chiffre séparément le coût de l’eau et celui du pompage pour ce scénario.',
    ece:'Teste le calcul de durée avec deux débits et garde la même quantité d’eau.',
    tasks:'Vérifier le débit disponible et la réserve avec des données du terrain.',
    kaizen:'Compare deux essais en gardant le même nombre de plants.',
    schedule:'Vérifie si le temps d’irrigation estimé tient dans le créneau prévu.',
    evidence:'Consigne le débit, le volume et la durée en précisant qu’il s’agit d’une simulation.'
  },
  cost: {
    tasks:'Vérifier le coût le plus incertain avant toute dépense.',
    projects:'Identifie une étape du prototype que tu peux tester avec le matériel disponible.',
    ece:'Teste d’abord le montage en simulation et liste le matériel déjà disponible.',
    agri:'Vérifie une charge et recalcule la marge du cycle avant de retenir ce scénario.',
    farm:'Compare deux réglages sans achat supplémentaire.',
    schedule:'Place une vérification du budget avant l’étape qui engage des frais.',
    kaizen:'Compare un coût prévu et un coût observé. Explique la différence.'
  },
  check: {
    faith:'Ce geste correspond-il à la qualité que tu voulais pratiquer ? Note un exemple dans ton bilan.',
    kaizen:'Quel effet as-tu observé après ce geste ? Note-le avant d’ajuster ton prochain essai.',
    review:'Ce geste a-t-il eu l’effet attendu ? Note un fait précis.',
    memory:'Conserve le résultat observé pour pouvoir le comparer demain.'
  },
  repeat: {
    faith:'À quel moment de demain voudrais-tu pratiquer cette qualité une nouvelle fois ?',
    kaizen:'Garde le geste qui a fonctionné et choisis un repère pour le répéter demain.',
    schedule:'Associe le geste utile à une routine de demain.',
    tasks:'Choisis une action courte à répéter demain dans les mêmes conditions.',
    psychology:'Repère le signal qui t’a aidé à commencer et rends-le plus visible.',
    synapse:'Dans ta prochaine mission, reprends le geste qui t’a aidé.'
  },
  break: {tasks:'Après la pause, reprends une seule tâche.',schedule:'Préserve la pause avant la prochaine séance.'}
};
const transfer = {
  ece:{agri:'Identifie une mesure agricole où tester cette compétence, par exemple le débit de l’irrigation.',
    career:'Compare cette compétence à un critère d’une offre et note ce qui reste à démontrer.',
    evidence:'Garde le protocole, le résultat et la limite de cet essai dans ta fiche.',
    finance:'Estime le coût du matériel nécessaire avant de passer au prototype.',
    farm:'Réutilise ton raisonnement pour vérifier une durée ou un volume simulé.'},
  agri:{ece:'Choisis une variable du projet à mesurer et définis un essai de capteur.',
    finance:'Évalue l’effet de cette étape sur les charges et la marge du cycle.',
    career:'Note la décision préparée et la compétence agricole mobilisée.',
    tasks:'Planifier une vérification de terrain avec une date et un responsable.'},
  projects:{evidence:'Ajoute un résultat reproductible et la référence de ta version à ta fiche.',
    career:'Relie ce test à une compétence demandée dans une offre.'},
  evidence:{career:'Compare ta preuve à une exigence du poste sans surestimer ton expérience.'},
  career:{ece:'Choisis une compétence encore à démontrer et ouvre un exercice adapté.'},
  tasks:{kaizen:'Note ce qui a permis de terminer la tâche et choisis un geste à répéter.'},
  learning:{ece:'Teste de mémoire une notion du cours avec un exemple chiffré.',
    projects:'Ajoute un essai qui montre comment tu appliques la notion apprise.'},
  field:{ece:'Reproduis une observation du terrain avec un essai contrôlé.',
    agri:'Vérifie si le résultat du terrain change une hypothèse de production.'},
  finance:{agri:'Vérifie quelle hypothèse a amélioré le solde avant de modifier ton plan.',
    farm:'Compare le scénario retenu à un réglage qui consomme moins d’eau.'}
};
const guided = {
  priority:{tasks:'Choisis d’abord la tâche qui respecte ta priorité du jour.',schedule:'Réserve ton premier créneau à ta priorité avant de remplir le reste.',
    synapse:'Commence par la bulle qui correspond à ta priorité du jour.',agri:'Vérifie que la prochaine étape respecte le temps réservé à tes priorités.'},
  patience:{ece:'Refais une mesure avant de passer à l’étape suivante.',agri:'Compare deux observations avant de changer le plan de production.',
    tasks:'Termine la première étape sans ajouter de nouvelle tâche.',finance:'Relis les montants et les unités avant de confirmer ton choix.',
    synapse:'Achève un seul essai dans la bulle actuelle avant de changer de sujet.'},
  honesty:{agri:'Marque une hypothèse commerciale à vérifier et cherche une source.',
    evidence:'Distingue ta contribution personnelle de l’aide reçue.',
    career:'Associe chaque compétence annoncée à une preuve vérifiable.',ece:'Note aussi la mesure qui contredit ta prévision.'},
  kindness:{review:'Qu’as-tu appris de ton essai, même si le résultat te déçoit ?',psychology:'Décris un fait sans jugement sur toi ou sur les autres.'},
  consistency:{tasks:'Place une tâche de deux minutes juste après une routine existante.',schedule:'Réserve le même petit créneau demain.',ece:'Après ton cours, refais un calcul de mémoire.'},
  restraint:{finance:'Avant un achat, compare son coût au budget disponible.',synapse:'Ferme une mission avant d’en commencer une autre.',agri:'Teste une seule modification avant d’engager des frais.'}
};
const reflection = {
  priority:'Après ton bilan, réserve un moment pour ta priorité du jour.',
  patience:'À ta prochaine conversation, laisse ton interlocuteur finir sa phrase avant de répondre.',
  honesty:'Lors de ta prochaine explication, précise un point dont tu n’es pas encore sûr.',
  kindness:'Après ton bilan, prends deux minutes pour encourager quelqu’un.',
  consistency:'Après une routine du matin, prends deux minutes pour relire un passage biblique.',
  restraint:'Avant d’ouvrir une autre application, fais une pause et rappelle-toi ton intention.'
};
for(const [k,text] of Object.entries(reflection))guided[k].faith=text;
// The four anchors match the existing Monday–Friday routine in the timetable.
const anchors={
  morning:'Après les études du matin',lunch:'Après le dîner',
  sport:'Après le sport',study:'Après l’étude biblique'
};
const habits={
  priority:'je choisis une action qui sert ma priorité du jour.',
  patience:'je prends le temps de relire une consigne avant d’agir.',
  honesty:'je relève une information que je dois vérifier.',
  kindness:'je prends deux minutes pour encourager quelqu’un.',
  consistency:'je reprends pendant deux minutes une activité déjà commencée.',
  restraint:'je fais une pause avant d’ouvrir une autre application.'
};
const has = (map,k) => typeof k==='string' && Object.hasOwn(map,k);
const scopeOf = k => has(scopes,k) ? k : 'other';
const day = time => { const d=new Date(time); return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-') };
const DAY=86400000;
function empty(){ return {version:1,paused:false,aim:'',anchor:'',log:[]} }
function decode(raw){
  if(raw===null)return empty();
  const x=JSON.parse(raw);
  if(x?.version!==1 || typeof x.paused!=='boolean' || !(x.aim===''||has(aims,x.aim)) ||
    !Array.isArray(x.log) || x.log.length>60 || x.log.some(e=>!e||!has(scopes,e.from)||!has(events,e.kind)||
      !Number.isSafeInteger(e.at)||e.at<=0||e.at>8640000000000000))throw Error('Format');
  if(x.anchor!==undefined&&x.anchor!==''&&(!x.aim||!has(anchors,x.anchor)))throw Error('Routine');
  return {version:1,paused:x.paused,aim:x.aim,anchor:x.anchor||'',log:x.log.map(({from,kind,at})=>({from,kind,at}))};
}
// One observation of each kind per area per local day. Suggestions never emit facts.
function record(s,from,kind,at=Date.now()){
  if(s.paused||!has(events,kind)||!has(scopes,from))return s;
  if(['faith','psychology','review','personal','reflection'].includes(from))from='personal';
  const same=e=>e.from===from&&e.kind===kind&&day(e.at)===day(at);
  if(same(s.log[0]||{}))return s;
  const log=s.log.filter(e=>!same(e)&&at-e.at<30*DAY && !(from===e.from&&
    ((['farm','limit'].includes(kind)&&['farm','limit'].includes(e.kind))||
     (['margin','budget'].includes(kind)&&['margin','budget'].includes(e.kind))||
     (['smaller','helped'].includes(kind)&&['smaller','helped'].includes(e.kind)&&day(e.at)===day(at)))));
  return {...s,log:[{from,kind,at},...log].slice(0,60)};
}
function choose(s,aim,at=Date.now()){
  if(s.paused||s.aim===aim||!(aim===''||has(aims,aim)))return s;
  const base={...s,aim,anchor:aim?s.anchor:'',log:s.log.filter(e=>e.kind!=='aim')};
  return aim?record(base,'personal','aim',at):base;
}
function routine(s){
  return !s.paused&&s.aim&&s.anchor?anchors[s.anchor]+', '+habits[s.aim]:'';
}
// Walk the newest events once, even when several views need advice together.
function context(s,at=Date.now()){
  const today=day(at),resolved=new Set(),fresh=[];
  let helped=false,pressure,planned=false;
  for(const e of s.log){
    if(e.kind==='aim'||e.at>at||at-e.at>=3*DAY)continue;
    if(group[e.kind]==='ease'){
      if(day(e.at)!==today||helped||resolved.has(e.from))continue;
      pressure??=e;
    }
    if(e.kind==='helped')helped=true;
    if(['progress','skill','practice','finished','mission','cycle'].includes(e.kind))resolved.add(e.from);
    if(e.kind==='planned'&&day(e.at)===today)planned=true;
    fresh.push(e);
  }
  return {fresh,pressure,planned};
}
function suggest(s,target,at=Date.now(),view=context(s,at)){
  if(s.paused)return null;
  target=scopeOf(target);
  const {fresh,pressure,planned}=view;
  const relevant=e=>rules[group[e.kind]||'gain']?.[target]||
    (!group[e.kind]&&transfer[e.from]?.[target]);
  const cause=pressure||fresh.find(e=>e.from!==target&&relevant(e))||fresh.find(e=>e.from!==target)||fresh[0];
  if(!cause&&!s.aim)return null;
  const bucket=cause&&(group[cause.kind]||'gain');
  const local=guided[s.aim]?.[target];
  const custom=cause && (bucket==='gain'&&transfer[cause.from]?.[target]||rules[bucket]?.[target]);
  const prompt=custom||local||scopes[target][1];
  let tip=prompt;
  if(bucket==='ease'&&!custom) tip='En deux minutes, fais seulement le début. '+prompt;
  if(bucket==='break'&&!custom)tip='Après une courte pause, reprends à ton rythme. '+prompt;
  if(s.aim&&prompt!==local)tip+=' '+(pressure?aims[s.aim][1]:local||aims[s.aim][1]);
  return {cause,tip,action:prompt,minutes:pressure?2:5,aim:aims[s.aim]?.[0]||'',conflict:!!pressure&&planned};
}

// Offer destinations that actually use this event. Do not attribute an older
// suggestion to the most recent action, or repeat the current area.
const priorities={
  reflect:['tasks','schedule','synapse','ece','agri'],plan:['schedule','tasks','map'],
  ease:['tasks','schedule','kaizen'],water:['agri','finance','ece'],cost:['agri','tasks','farm'],
  check:['review','kaizen','memory'],repeat:['schedule','tasks','synapse'],break:['schedule','tasks']
};
function effects(s,scope,at=Date.now(),view=context(s,at)){
  if(s.paused)return [];
  const cause=view.pressure||view.fresh[0];
  const type=cause&&(group[cause.kind]||'gain');
  const handoff=type==='gain'?transfer[cause.from]:null;
  const local=guided[s.aim];
  const order=new Set([...(priorities[type]||[]),...Object.keys(handoff||{}),
    ...Object.keys(rules[type]||{}),...Object.keys(local||{}),'tasks','schedule','kaizen']);
  const result=[];
  for(const key of order){
    if(key===scope)continue;
    const pick=suggest(s,key,at,view);
    if(!pick||pick.cause!==cause)continue;
    if(cause&&!handoff?.[key]&&!rules[type]?.[key])continue;
    result.push({key,action:pick.action});
  }
  return result;
}
function feedback(s,scope,at=Date.now()){
  const from=['faith','psychology','review','personal','reflection'].includes(scope)?'personal':scope;
  const today=day(at);
  for(const e of s.log){
    if(e.at>at||day(e.at)!==today)continue;
    if(e.kind==='aim'||group[e.kind]==='ease')break;
    if(e.from===from&&['acted','helped'].includes(e.kind))return e.kind;
    if(!['acted','helped'].includes(e.kind))break;
  }
  return '';
}
function practiceDays(s,at=Date.now()){
  const start=new Date(at);
  start.setHours(0,0,0,0);start.setDate(start.getDate()-6);
  return new Set(s.log.filter(e=>['acted','habit'].includes(e.kind)&&e.at>=start&&e.at<=at).map(e=>day(e.at))).size;
}
const taskKey=value=>String(value??'').normalize('NFC').trim().toLocaleLowerCase('fr-CA')
  .replace(/[’‘]/g,"'").replace(/\s+/g,' ').replace(/[.!]+$/,'').trim();
if(typeof module==='object'&&module.exports) module.exports={scopes,events,aims,decode,choose,record,suggest,empty,day,routine,context,effects,feedback,practiceDays,taskKey};
