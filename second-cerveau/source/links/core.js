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
  kindness:{agri:'Reformule une critique de client en demande précise avant de proposer une solution.',
    ece:'Dans ton retour sur un essai, décris le défaut observé sans juger la personne.',
    projects:'Propose une correction concrète sans blâmer l’auteur de l’erreur.',
    reflection:'Demande un exemple de réponse courtoise sans transmettre le message reçu.',
    evidence:'Dans ton compte rendu, reconnais aussi la contribution de la personne qui t’a aidé.',
    farm:'Avant de modifier un réglage, explique le changement à la personne qui prendra la relève.',
    field:'Demande la permission avant de partager une observation qui concerne quelqu’un.',
    map:'Relie une difficulté à une solution qui respecte les personnes concernées.',
    memory:'Note une formule qui aide à apaiser un échange, sans citer de nom.',
    backup:'Vérifie les destinataires avant de partager un document de travail.',
    career:'En cas de refus, prépare une réponse courtoise si tu le souhaites.',
    learning:'Explique à un camarade une étape que tu as trouvée difficile.',
    finance:'Avant de proposer ton aide, vérifie ce que ton budget permet.',
    review:'Qu’as-tu appris de ton essai, même si le résultat te déçoit ?',psychology:'Décris un fait sans jugement sur toi ou sur les autres.'},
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
// The classifier runs synchronously on this device. No phrase or word from
// the input is returned. Codes are fixed and separate from verified outcomes.
const intents={
  ease:['Peu de temps ou d’énergie','ease','Limite-toi à deux minutes.'],
  block:['Difficulté à résoudre','ease','Commence par le point qui bloque.'],
  cost:['Budget à vérifier','cost','Privilégie un essai sans dépense.'],
  water:['Irrigation','water','Prends le débit d’eau comme exemple.'],
  plan:['Organisation','plan','Fixe une échéance réaliste.'],
  improve:['Progrès évoqué','gain','Cherche ce qui a fonctionné.'],
  ask:['Question à éclaircir','check','Commence par une question vérifiable.'],
  insight:['Nouvelle piste','plan','Teste cette piste à petite échelle.'],
  learn:['Apprentissage','gain','Explique une notion avec tes mots.'],
  focus:['Priorité personnelle','reflect','Préserve le temps consacré à ta priorité.'],
  experiment:['Projet technique','gain','Pars d’un test reproductible.'],
  crop:['Projet agricole','gain','Appuie-toi sur une observation du terrain.'],
  work:['Projet professionnel','gain','Garde une preuve de ce que tu sais faire.'],
  adjust:['Étape modifiée','check','Vérifie l’effet de ta dernière modification.'],
  ...Object.fromEntries(Object.entries(aims).map(([k,[label,text]])=>[k,[label,'reflect',text]]))
};
function detect(raw){
  if(typeof raw!=='string')return '';
  const t=raw.slice(-4096).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[^a-z0-9?]+/g,' ').trim();
  if(!t||/\b(mot de passe|password|cle api|code secret|code de verification|token|otp|identifiant|bearer)\b/.test(t))return '';
  const x=t.replace(/\b(?:je (?:ne )?suis (?:pas|plus)|je ne me sens (?:pas|plus)) (?:du tout |tres )?(?:fatiguee?|stresse[e]?|epuisee?|bloquee?|debordee?)\b/g,' disponible ')
    .replace(/\b(?:pas|plus|aucun) (?:de )?(?:probleme|souci) (?:de )?budget\b/g,' ');
  if(/\b(pas (?:assez )?de temps|plus de temps (?:aujourd hui|pour moi)|peu de temps|manque (?:de|du) temps|manquer de temps|trop (?:de choses|chargee?)|fatiguee?s?|epuisee?|debordee?|stresse[e]?|surchargee?|besoin (?:d une |de )pause|pas d energie|short on time|tired|overwhelmed|seulement (?:[1-9]|10|15) (?:min|minutes?)|(?:n ai|ai) que (?:[1-9]|10|15|deux|cinq|dix) (?:min|minutes?))\b/.test(x))return 'ease';
  if(/\b(bloque[e]?|difficulte[s]?|comprends (?:plus|pas)|ne sais pas|ca (?:ne )?marche pas|n arrive pas|echoue|erreur|reprendre|aide moi|stuck)\b/.test(x))return 'block';
  if(/\b(budget|depense[s]?|couts?|argent|economis\w*|deficit|dette[s]?|trop cher|financ\w*|rentabilite|expense[s]?)\b/.test(x))return 'cost';
  if(/\b(patien(?:ce|te?s?)|impatien\w*)\b/.test(x))return 'patience';
  if(/\b(integrite|honnet\w*|dire la verite|sincer\w*)\b/.test(x))return 'honesty';
  if(/\b(bienveill\w*|gentilles\w*|encourager|pardonner|compassion|(?:vaincre|surmonter|combattre) le mal par le bien|(?:repondre au mal par|rendre) le bien(?: pour le mal)?)\b/.test(x))return 'kindness';
  if(/\b(maitrise de soi|me maitriser|repondre (?:avec douceur|calmement)|resister|tentation|distraction[s]?)\b/.test(x))return 'restraint';
  if(/\b(constance|discipline|habitude[s]?|regulier\w*|tous les jours|chaque jour|routine)\b/.test(x))return 'consistency';
  if(/\b(priorit\w*|important pour moi|en premier)\b/.test(x))return 'priority';
  if(/\b(jehovah|jesus|biblique|bible|spirituel\w*|prier\w*|foi)\b/.test(x))return 'focus';
  if(/\b(irrig\w*|debit|pompage|arroser|arrosage|goutte a goutte)\b/.test(x))return 'water';
  if(/\b(demain|echeance|organis\w*|planifi\w*|emploi du temps|rendez vous|horaire|urgent\w*|retard|deadline|plan (?:de|du))\b/.test(x))return 'plan';
  if(/\b(?:pas|jamais|rien) (?:encore )?(?:reussi|fini|termine|compris|avance)\b/.test(x))return 'block';
  if(/\b(?:j ai |nous avons |on a |enfin )(?:reussi|fini|termine|compris|avance|progresse|resolu|fait des progres)\b|\bca marche\b/.test(x))return 'improve';
  if(/\b(emploi|metier|candidature|cv|embauche|carriere|poste|entretien|portfolio)\b/.test(x))return 'work';
  if(/\b(ece|electronique|embarque\w*|capteur\w*|circuit\w*|logiciel|programme[r]?|linux|moteur|synapse|arduino)\b/.test(x))return 'experiment';
  if(/\b(agri\w*|ferme|plante[s]?|production|recolte\w*|culture[s]?|semis|tomate[s]?|pasteque[s]?)\b/.test(x))return 'crop';
  if(/\b(appren\w*|revis\w*|etud\w*|cours|exercice[s]?|examen[s]?|formation|comprendre)\b/.test(x))return 'learn';
  if(/\?|\b(pourquoi|comment|est ce|quel\w*|ou est|question)\b/.test(x))return 'ask';
  return 'insight';
}
const channels={chat:'ChatGPT',voice:'Voix',write:'Texte',action:'Action'};
const sourceCode=k=>['faith','psychology','review','personal','reflection'].includes(k)?'personal':scopeOf(k);
function sanitizeHint(h){
  if(!h||!has(intents,h.kind)||!has(scopes,h.from)||!has(channels,h.via)||!Number.isSafeInteger(h.at)||h.at<=0)return null;
  return {kind:h.kind,from:sourceCode(h.from),via:h.via,at:h.at};
}
const customHints={
  block:{tasks:'Isole le blocage et écris la première question à poser.',ece:'Reproduis le problème avec une seule entrée et compare au résultat attendu.',agri:'Repère la donnée manquante qui empêche de décider et mesure-la.',schedule:'Réserve deux minutes pour isoler la difficulté.'},
  ask:{tasks:'Écris une question et un critère qui permettra de trancher.',agri:'Choisis une observation de terrain qui permettrait de répondre.',ece:'Teste une hypothèse avec une mesure simple.',faith:'Vérifie un point de ta question dans son contexte.'},
  water:{farm:'Compare deux débits pour le même volume d’eau.',learning:'Explique comment passer des litres par minute à la durée d’arrosage.'},
  cost:{finance:'Compare une dépense prévue au montant disponible.',review:'Quelle dépense pourrais-tu éviter ou vérifier demain ?',learning:'Essaie une ressource déjà disponible avant tout achat.'},
  work:{career:'Vérifie une exigence de l’offre et associe-lui une preuve.',evidence:'Ajoute un résultat mesurable à une expérience qui correspond au poste.',tasks:'Choisis une compétence à illustrer par un résultat concret.'},
  experiment:{ece:'Choisis la grandeur à mesurer et prédis sa valeur avant ton test.'},
  crop:{agri:'Compare une hypothèse de production à une mesure de terrain.',farm:'Sélectionne une culture et vérifie ses besoins en eau avec une mesure de terrain.'},
  learn:{learning:'Explique une notion sans regarder le cours, puis vérifie-la.'},
  focus:{faith:'Quel geste concret correspond à ta priorité aujourd’hui ?',schedule:'Protège un moment pour ta priorité avant d’ajouter une activité.'}
};
const topics={experiment:'ece',crop:'agri',work:'career',learn:'learning'};
function adapt(s,target,h,base){
  const [label,bucket,lead]=intents[h.kind];
  const reduced=bucket==='ease';
  const tailored=customHints[h.kind]?.[target]||guided[h.kind]?.[target]||
    transfer[topics[h.kind]]?.[target]||(!topics[h.kind]&&!has(aims,h.kind)&&rules[bucket]?.[target]);
  const action=tailored||lead+' '+scopes[target][1];
  const extra=s.aim&&s.aim!==h.kind?(guided[s.aim]?.[target]||aims[s.aim][1]):'';
  return {...base,hint:h,label,action,tip:action+(extra&&extra!==action?' '+extra:''),minutes:reduced?2:5};
}

// Fixed choices only. The editable meditation never enters this state.
// These three choices belong to a private exercise. They are not new
// subscription topics and never enter the shared list of twenty codes.
Object.assign(aims,{
  trust:['Confiance en Jéhovah','Identifie ce qui peut t’aider à avancer sereinement.'],
  motive:['Agir de bon gré','Choisis une action que tu peux offrir librement.'],
  responsibility:['Assumer ma part','Distingue ce qui dépend de toi et choisis une petite réparation.']
});
Object.assign(habits,{
  trust:'je repère un souci et une action à ma portée.',
  motive:'je vérifie pourquoi je veux dire oui.',
  responsibility:'je choisis un point que je peux corriger.'
});
const gestures={
  kindness:{
    title:'Vaincre le mal par le bien',verse:'Romains 12:17-21 · Jean 18:22, 23',
    why:'Renoncer à te venger et poser une limite avec respect, c’est suivre l’exemple de Jésus. Hébreux 13:16 rappelle que faire le bien plaît à Dieu.',
    thought:'Quand un garde l’a frappé, Jésus lui a demandé pourquoi. Il a dénoncé le geste sans rendre le coup.',
    question:'Comment poser une limite sans blesser à mon tour ?',
    example:'« Je veux bien en parler quand nous serons calmes. Pour le moment, je me retire. »',
    action:'Écrire une réponse respectueuse qui pose une limite, sans obligation de l’envoyer.',
    result:'Qu’est-ce qui m’a aidé à trouver des mots calmes ?',
    kaizen:'Repère le mot que tu as changé pour éviter une accusation.'},
  restraint:{
    title:'Répondre avec douceur',verse:'Proverbes 15:1 · Jacques 1:19, 20',
    why:'Prendre le temps de répondre avec douceur favorise la paix et peut éviter que la colère dirige tes paroles.',
    thought:'Une réponse douce peut calmer la colère. Je peux prendre le temps de choisir mes mots.',
    question:'Quel signe m’indique que j’ai besoin d’une pause ?',
    action:'Faire une pause avant de répondre et reformuler une phrase avec douceur.',
    result:'Qu’est-ce que cette pause a changé dans ma réponse ?',
    kaizen:'Choisis un signal qui te rappellera de faire une pause.'},
  honesty:{
    title:'Dire la vérité',verse:'Éphésiens 4:25 · Proverbes 12:22',
    why:'Jéhovah prend plaisir à la fidélité. Rectifier une inexactitude est une façon concrète de respecter la vérité.',
    thought:'Je peux reconnaître ce que j’ignore et corriger une erreur avec franchise.',
    question:'Quel fait dois-je vérifier avant de l’affirmer ?',
    action:'Vérifier une affirmation et corriger ce qui est inexact.',
    result:'Quelle précision ai-je apportée ?',
    kaizen:'Garde la source qui t’a permis de vérifier ce fait.'},
  patience:{
    title:'Écouter avant de parler',verse:'Jacques 1:19 · Proverbes 18:13',
    why:'En laissant l’autre finir, tu appliques le conseil de Dieu d’écouter volontiers et tu réduis le risque de le juger trop vite.',
    thought:'En écoutant jusqu’au bout, je laisse à l’autre le temps de se faire comprendre.',
    question:'Quelle idée ai-je peut-être mal comprise ?',
    action:'Laisser une personne finir sa phrase puis reformuler son idée pour vérifier ma compréhension.',
    result:'Qu’ai-je découvert en écoutant ?',
    kaizen:'Repère ce qui t’a aidé à écouter sans interrompre.'},
  priority:{
    title:'Discerner ce qui compte',verse:'Philippiens 1:10 · Matthieu 6:33',
    why:'Réserver du temps au Royaume est une façon de donner la priorité à ce que Jésus a enseigné.',
    thought:'Je peux examiner ce qui mérite mon temps avant de remplir ma journée.',
    question:'À quoi ai-je envie de réserver un moment aujourd’hui ?',
    action:'Libérer un créneau pour une priorité en reportant une tâche moins urgente.',
    result:'À quoi ai-je consacré le temps libéré ?',
    kaizen:'Note quelle distraction tu as pu écarter.'},
  consistency:{
    title:'Persévérer dans le bien',verse:'Galates 6:9, 10 · Hébreux 13:16',
    why:'Un encouragement discret est une manière de continuer à faire le bien, ce qui plaît à Dieu.',
    thought:'Même un geste discret peut faire du bien à quelqu’un.',
    question:'Qui pourrait avoir besoin d’un encouragement ?',
    action:'Remercier une personne pour une chose précise qu’elle a faite.',
    result:'Qu’ai-je remarqué en exprimant ma reconnaissance ?',
    kaizen:'Choisis un moment naturel pour répéter ce geste.'},
  trust:{
    title:'Chercher refuge auprès de Jéhovah',verse:'Psaume 90:1 · Hébreux 11:6',
    why:'Hébreux 11:6 relie la foi au désir de plaire à Dieu. Chercher son soutien dans une difficulté peut être une expression de cette confiance.',
    thought:'Le psalmiste décrit Jéhovah comme une demeure. Je peux lui confier ce qui me préoccupe, même si je ressens encore de la peur.',
    question:'Quel souci aimerais-je confier à Jéhovah aujourd’hui ?',
    action:'Relire le Psaume 90:1 et prendre un moment pour parler à Jéhovah en privé.',
    result:'Après ce moment, quel petit pas me paraît possible ?',
    kaizen:'Repère ce qui t’a aidé à trouver un moment de calme.'},
  motive:{
    title:'Agir de bon gré',verse:'Galates 1:10 · 2 Corinthiens 9:7',
    why:'À propos des dons, Paul explique que Dieu aime celui qui donne avec joie. Cela invite à examiner ses raisons d’aider, sans céder à la pression.',
    thought:'Je peux être bienveillant et dire non avec respect. Une décision importante mérite aussi que je prenne le temps de réfléchir à mes motivations.',
    question:'Si personne ne me félicitait, pourquoi ferais-je ce choix ?',
    example:'« Je ne suis pas disponible aujourd’hui. Merci d’avoir pensé à moi. »',
    action:'Avant de répondre à une demande, choisir librement ce que je peux offrir ou décliner avec respect.',
    result:'Qu’est-ce qui a guidé ma réponse ?',
    kaizen:'Repère une situation où tu as pu réfléchir avant de répondre.'},
  responsibility:{
    title:'Assumer ma part',verse:'Galates 6:5 · Proverbes 28:13',
    why:'Reconnaître une erreur et changer de conduite met en pratique le conseil biblique qui associe cette démarche à la compassion.',
    thought:'Je peux reconnaître ma part de responsabilité sans porter celle de tout le monde.',
    question:'Qu’est-ce qui dépend réellement de moi ?',
    action:'Identifier une erreur précise et choisir une première façon de la corriger.',
    result:'Qu’ai-je pu corriger, même en partie ?',
    kaizen:'Repère un moyen d’éviter la même erreur la prochaine fois.'}
};
const practicing=s=>has(gestures,s.aim)&&Number.isSafeInteger(s.appliedAt);
const applied=(s,now=Date.now())=>practicing(s)&&s.appliedAt>0&&s.appliedAt<=now&&day(s.appliedAt)===day(now);
function planGesture(s,aim,anchor,now=Date.now()){
  if(s.paused||!has(gestures,aim)||(anchor!==''&&!has(anchors,anchor)))return s;
  if(practicing(s)&&s.aim===aim)return {...s,anchor};
  const plan={...choose(s,aim,now),anchor,appliedAt:0};
  delete plan.hint;
  return plan;
}
function confirmGesture(s,done,now=Date.now()){
  if(s.paused||!practicing(s)||typeof done!=='boolean'||applied(s,now)===done)return s;
  return {...s,appliedAt:done?now:0};
}
function gestureTip(s,target,now){
  if(!practicing(s))return '';
  const g=gestures[s.aim],done=applied(s,now);
  switch(target){
    case 'tasks':return done?'Geste confirmé. Tu peux revenir sur son effet dans le bilan du jour.':g.action;
    case 'schedule':return routine(s)||g.action;
    case 'review':return done?g.result:'Quel moment conviendrait pour essayer ce geste ?';
    case 'kaizen':return done?g.kaizen:'Repère une occasion concrète d’essayer ce geste.';
    case 'faith':return done?g.result:g.question;
    case 'synapse':return done?'Geste confirmé. Fais le point dans le bilan du jour.':g.action;
    default:return '';
  }
}

function empty(){ return {version:1,paused:false,aim:'',anchor:'',log:[]} }
function decode(raw){
  if(raw===null)return empty();
  const x=JSON.parse(raw);
  if(x?.version!==1 || typeof x.paused!=='boolean' || !(x.aim===''||has(aims,x.aim)) ||
    !Array.isArray(x.log) || x.log.length>60 || x.log.some(e=>!e||!has(scopes,e.from)||!has(events,e.kind)||
      !Number.isSafeInteger(e.at)||e.at<=0||e.at>8640000000000000))throw Error('Format');
  if(x.anchor!==undefined&&x.anchor!==''&&(!x.aim||!has(anchors,x.anchor)))throw Error('Routine');
  if(x.appliedAt!==undefined&&(!has(gestures,x.aim)||!Number.isSafeInteger(x.appliedAt)||x.appliedAt<0||x.appliedAt>8640000000000000))throw Error('Geste');
  const hint=sanitizeHint(x.hint);
  return {version:1,paused:x.paused,aim:x.aim,anchor:x.anchor||'',log:x.log.map(({from,kind,at})=>({from,kind,at})),
    ...(practicing(x)?{appliedAt:x.appliedAt}:{}),
    ...(Number.isSafeInteger(x.chatAfter)&&x.chatAfter>0?{chatAfter:x.chatAfter}:{}),
    ...(x.manual===true?{manual:true}:hint?{hint}:{})};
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
  delete base.appliedAt;
  return aim?record(base,'personal','aim',at):base;
}
function routine(s){
  if(!s.paused&&s.anchor&&practicing(s))return anchors[s.anchor]+' · '+gestures[s.aim].action;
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
  const h=!s.manual&&s.hint;
  const hint=h&&h.at<=at&&day(h.at)===today&&(!fresh.length||h.at>=fresh[0].at)&&
    (!pressure||intents[h.kind][1]==='ease')?h:null;
  return {fresh,pressure,planned,hint};
}
// Local edits and choices win. For an imported conversation, use the most
// recent relevant subject for each activity and a general fallback elsewhere.
const chatChoices={
  map:['insight','plan','priority'],review:['improve','focus','adjust','consistency'],
  memory:['learn','insight','ask'],tasks:['plan','work','priority','block'],schedule:['plan','priority','consistency'],
  learning:['learn','ask'],kaizen:['consistency','improve','adjust'],synapse:['experiment','insight','plan'],
  faith:['focus','patience','honesty','kindness','restraint','priority'],reflection:['ask','block','insight'],
  projects:['experiment','adjust'],ece:['experiment','learn'],field:['experiment','water','crop'],
  farm:['water','crop'],career:['work'],evidence:['work','improve'],agri:['crop','water','cost'],
  finance:['cost','water','plan'],psychology:['ease','kindness','restraint','patience','block'],
  backup:['adjust','plan']
};
// A separate, reproducible measure of the breadth of a topic. Each practical
// destination with a specific rule counts once. Generic fallback tips do not.
function topicReach(keys){
  const codes=new Set(keys.filter(k=>has(intents,k)));
  return Object.keys(chatChoices).filter(to=>to!=='faith'&&[...codes].some(k=>
    chatChoices[to].includes(k)||has(customHints[k]||{},to)||has(guided[k]||{},to)));
}
// A suggestion on the draft only. Nothing here is a cloud topic or a score.
function draftPrinciple(raw,keys){
  if(!keys.length||typeof raw!=='string')return '';
  const t=raw.slice(0,4000).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]+/g,' ');
  if(/\b(approbation|plaire aux autres|plaire aux gens|peur de decevoir|dire non|de bon gre|culpabilis\w*)\b/.test(t))return 'motive';
  if(/\b(responsabilite|assumer ma part|reparer mon erreur|corriger mon erreur)\b/.test(t))return 'responsibility';
  if(/\b(jehovah|dieu)\b/.test(t)&&/\b(refuge|confiance|demeure|abri|maison|appuyer)\b/.test(t))return 'trust';
  return keys.find(k=>has(gestures,k))||'';
}
function chatHint(s,target,at,view){
  if(!view.chat?.length||s.paused||s.manual||view.pressure||view.hint)return null;
  const floor=Math.max(s.chatAfter||0,view.fresh[0]?.at||0,s.log.find(e=>e.kind==='aim')?.at||0);
  const possible=view.chat.filter(t=>t.at>floor&&t.at<=at&&at-t.at<7*DAY&&
    has(intents,t.kind)&&(!['ease','block'].includes(t.kind)||day(at)===day(t.at)));
  const best=possible[0]?.kind==='ease'?possible[0]:
    possible.find(t=>chatChoices[target]?.includes(t.kind))||possible[0];
  return best?{via:'chat',from:'personal',kind:best.kind,at:best.at}:null;
}
function suggest(s,target,at=Date.now(),view=context(s,at)){
  if(s.paused)return null;
  target=scopeOf(target);
  const {fresh,pressure,planned}=view;
  const cause=pressure||fresh[0];
  const hint=view.hint||chatHint(s,target,at,view);
  if(!cause&&!s.aim&&!hint)return null;
  const bucket=cause&&(group[cause.kind]||'gain');
  const step=gestureTip(s,target,at);
  const local=step||guided[s.aim]?.[target];
  const custom=cause && (bucket==='gain'&&transfer[cause.from]?.[target]||rules[bucket]?.[target]);
  const fallback={plan:'Pour cette piste, teste une première étape.',reflect:'Reprends la décision de ton bilan.',gain:'Réutilise ce qui a fonctionné.',water:'Pars du résultat de la simulation.',cost:'Vérifie les frais avant de continuer.',check:'Compare ton intention au résultat.',repeat:'Reprends le geste utile.'};
  const prompt=(!pressure&&step)||custom||local||((fallback[bucket]?fallback[bucket]+' ':'')+scopes[target][1]);
  let tip=prompt;
  if(bucket==='ease'&&!custom) tip='En deux minutes, fais seulement le début. '+prompt;
  if(bucket==='break'&&!custom)tip='Après une courte pause, reprends à ton rythme. '+prompt;
  if(s.aim&&prompt!==local)tip+=' '+(pressure?aims[s.aim][1]:local||aims[s.aim][1]);
  const base={cause:!pressure&&step?undefined:cause,tip,action:prompt,minutes:pressure?2:5,aim:aims[s.aim]?.[0]||'',conflict:!!pressure&&planned};
  if(!hint)return base;
  const tipWithHint=adapt(s,target,hint,base);
  if(step&&hint.kind!=='ease'&&hint.kind!=='block')tipWithHint.tip=tipWithHint.action+' '+step;
  return tipWithHint;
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
  const hint=view.hint||chatHint(s,scope,at,view);
  if(hint){
    const k=hint.kind;
    const order=new Set([...Object.keys(guided[k]||{}),...Object.keys(customHints[k]||{}),
      ...Object.keys(transfer[topics[k]]||{}),...(priorities[intents[k][1]]||[]),'tasks','schedule','kaizen']);
    return [...order].filter(key=>key!==scope).map(key=>({key,action:suggest(s,key,at,view).action}));
  }
  const cause=view.pressure||view.fresh[0];
  const type=cause&&(group[cause.kind]||'gain');
  const handoff=type==='gain'?transfer[cause.from]:null;
  const local=guided[s.aim];
  const order=new Set([...(practicing(s)&&!view.pressure?(applied(s,at)?['review','kaizen']:['tasks','schedule']):[]),...(priorities[type]||[]),...Object.keys(handoff||{}),
    ...Object.keys(rules[type]||{}),...Object.keys(local||{}),'tasks','schedule','kaizen']);
  const result=[];
  for(const key of order){
    if(key===scope)continue;
    const pick=suggest(s,key,at,view);
    if(!pick||pick.cause!==cause&&!gestureTip(s,key,at))continue;
    if(cause&&!handoff?.[key]&&!rules[type]?.[key]&&!gestureTip(s,key,at))continue;
    result.push({key,action:pick.action});
  }
  return result;
}
function feedback(s,scope,at=Date.now()){
  if(context(s,at).hint)return '';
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
if(typeof module==='object'&&module.exports) module.exports={gestures,planGesture,confirmGesture,applied,practicing,scopes,events,aims,decode,choose,record,suggest,empty,day,routine,context,effects,feedback,practiceDays,taskKey,detect,intents,sanitizeHint,chatChoices,topicReach,draftPrinciple};
