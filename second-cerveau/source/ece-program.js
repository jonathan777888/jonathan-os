/* Static teaching material. No user responses or device identifiers in this file. */
(function(){
'use strict';
const steps=['Découverte','Fondamentaux','Simulation','Pratique guidée','Diagnostic','Autonomie','Projet'];
function milestones(r={}){
 return [r.level>=1,r.level>=4,!!r.lab,r.guided?.ok===true,!!r.fix,r.passed===true,r.level===5]
}
function stage(r){const s=milestones(r).indexOf(false);return s<0?steps.length:s}
const domains=[
{
 name:'Génie électrique',look:'Repère la tension indiquée sur une étiquette. Que faudrait-il connaître pour estimer le courant ?',
 start:['Quelle grandeur traverse une résistance ?','Le courant, en ampères','La tension, en volts','Le courant circule dans le circuit. La tension se mesure entre deux points.'],
 task:'Dans le modèle du robot, obtiens 2 A et une puissance comprise entre 20 et 28 W.',
 controls:[['Alimentation (V)',8,12,16,20],['Résistance (Ω)',4,6,8,10]],
 run:(u,r)=>[['Intensité (A)',u/r,u/r===2],['Puissance (W)',u*u/r,u*u/r>=20&&u*u/r<=28]],
 hints:['Règle d’abord le rapport entre tension et résistance.','Avec I = U/R, vérifie ensuite P = U × I.'],
 target:'Comparer deux charges et justifier le régime retenu.',edge:'Que devient la puissance si la résistance double à tension fixe ?'
},
{
 name:'Gestion énergétique',look:'Cherche une puissance en W. De quelle durée aurais-tu besoin pour calculer une dépense ?',
 start:['Quelle unité retrouverais-tu sur une facture de consommation ?','Le kilowattheure','Le kilowatt','Le kilowatt mesure une puissance. La durée transforme cette puissance en énergie.'],
 task:'Produis exactement 60 pièces à 10 pièces par heure. Chaque heure de production demande 2 kWh. Tarif en pointe de 0,20 $/kWh, tarif creux de 0,10 $/kWh. Respecte 1,60 $ avec au moins 2 h de pointe.',
 controls:[['Heures en pointe',1,2,3,4],['Heures creuses',2,3,4,5]],
 run:(a,b)=>[['Pièces',10*(a+b),a+b===6],['Coût ($)',.4*a+.2*b,.4*a+.2*b<=1.60001],['Heures en pointe',a,a>=2]],
 hints:['Compare deux horaires de même durée.','Le tarif est de 0,20 $/kWh en pointe et 0,10 $/kWh en heures creuses.'],
 target:'Comparer deux horaires à production égale.',edge:'Que se passe-t-il si une heure creuse passe en pointe ?'
},
{
 name:'Énergies renouvelables',look:'Sur un schéma solaire, distingue les panneaux de l’onduleur. Quelle information manque pour estimer le rendement ?',
 start:['Que compare le rendement d’un onduleur ?','Puissance utile et puissance reçue','Nombre de panneaux et durée du jour','Le rendement est un rapport entre deux puissances mesurées au même moment.'],
 task:'Avec des panneaux de 400 W à 75 % de leur puissance et une conversion à 90 %, livre au moins 1 000 W sans écrêtage. Limite le matériel à 1 200 points à raison de 150 par panneau et 0,5 par watt de limite.',
 controls:[['Panneaux',2,3,4,5],['Limite de sortie (W)',800,1000,1200,1600]],
 run:(n,lim)=>[['Sortie (W)',Math.min(270*n,lim),Math.min(270*n,lim)>=1000],['Écrêtage (W)',Math.max(0,270*n-lim),270*n<=lim],['Matériel (points)',150*n+lim/2,150*n+lim/2<=1200]],
 hints:['Les points simulés valent 150 par panneau et 0,5 par watt de limite.','Calcule 400 × 0,75 × 0,90 par panneau avant d’appliquer le plafond.'],
 target:'Dimensionner une chaîne de conversion à partir de deux profils de production.',edge:'Quel effet produit un plafond plus bas en plein soleil ?'
},
{
 name:'Microélectronique',look:'Cherche une référence de convertisseur dans une documentation. Qu’indique le nombre de bits ?',
 start:['Que permet un bit de résolution de plus à plage constante ?','Deux fois plus de codes','Une plage de tension nécessairement double','Le pas diminue à mesure que le nombre de codes augmente.'],
 task:'Numérise une entrée qui atteint 2,8 V sans saturation. Le pas doit rester inférieur à 15 mV avec au plus 8 bits.',
 controls:[['Plage (V)',2,3,4,5],['Résolution (bits)',6,7,8,9]],
 run:(p,n)=>[['Marge (V)',p-2.8,p>2.8],['Pas (mV)',p*1000/2**n,p*1000/2**n<15],['Bits',n,n<=8]],
 hints:['Réduire la plage améliore le pas, au risque de saturer.','Le pas en mV vaut 1 000 × plage / 2 puissance n.'],
 target:'Tracer une courbe de quantification et identifier un code saturé.',edge:'Comment traiter une entrée au-delà de la pleine échelle ?'
},
{
 name:'Systèmes embarqués',look:'Sur une carte, distingue le contrôleur de la mémoire à partir du schéma fourni par le fabricant.',
 start:['Quel problème un tampon circulaire de taille fixe doit-il gérer ?','La réutilisation de cases encore occupées','La création automatique de mémoire','Le producteur peut rattraper le lecteur et écraser des données non lues.'],
 task:'Stocke au moins 3 secondes à 10 mesures/s ou plus. Une mesure occupe 2 octets. Tu disposes de 64 octets.',
 controls:[['Échantillons/s',5,10,15,20],['Cases',16,24,32,48]],
 run:(f,n)=>[['Durée (s)',n/f,n/f>=3],['Fréquence (Hz)',f,f>=10],['Mémoire (octets)',n*2,n*2<=64]],
 hints:['La capacité en secondes dépend de la fréquence.','Chaque case coûte 2 octets. Le nombre de cases divisé par la fréquence donne la durée.'],
 target:'Tester l’écriture, le débordement et la lecture dans un tampon.',edge:'Que se passe-t-il après une écriture de plus que sa capacité ?'
},
{
 name:'IA embarquée',look:'Observe ce qu’une caméra peut réellement voir. Quelle erreur de classement serait la plus coûteuse ?',
 start:['Pour retrouver les défauts manqués, quelle population doit-on compter ?','Tous les défauts réels','Uniquement les alertes','Le rappel inclut les faux négatifs dans son dénominateur.'],
 task:'Sur 20 défauts réels, sélectionne un seuil et un modèle. Atteins 90 % de rappel et 85 % de précision en 25 ms ou moins. Les résultats proviennent d’un jeu fictif.',
 controls:[['Seuil (%)',30,50,70],['Modèle','Rapide','Équilibré','Étendu']],
 run:(s,m)=>{const i=['Rapide','Équilibré','Étendu'].indexOf(m),j=(s-30)/20;const [tp,fp]=[[[18,9],[16,5],[12,2]],[[20,8],[18,3],[16,1]],[[20,4],[19,2],[18,1]]][i][j];return [['Rappel (%)',5*tp,tp>=18],['Précision (%)',100*tp/(tp+fp),100*tp/(tp+fp)>=85],['Latence (ms)',[10,22,42][i],i<2],['Vrais positifs',tp],['Faux positifs',fp]]},
 hints:['Fais varier un seul paramètre. Compare les erreurs et le temps de calcul.','Précision = vrais positifs / alertes. Rappel = vrais positifs / 20.'],
 target:'Justifier un seuil à partir des erreurs et de la latence.',edge:'Dans quel cas un défaut passe-t-il inaperçu ?'
},
{
 name:'Conception numérique (FPGA)',look:'Cherche la fréquence d’horloge dans une fiche de carte. Distingue-la du rythme des impulsions en sortie.',
 start:['Combien d’états parcourt un compteur de 0 à 3 inclus ?','Quatre','Trois','La séquence 0, 1, 2, 3 inclut zéro.'],
 task:'Une horloge de 24 MHz doit produire une impulsion à 3 MHz. Choisis le modulo et la plus petite largeur suffisante.',
 controls:[['Modulo',4,6,8,12],['Largeur (bits)',2,3,4,5]],
 run:(n,w)=>[['Fréquence visée (MHz)',24/n,n===8],['Codes manquants',Math.max(n-2**w,0),n<=2**w],['Bits superflus',Math.max(w-Math.ceil(Math.log2(n)),0),w===Math.ceil(Math.log2(n))]],
 hints:['Sépare cadence de sortie théorique et capacité du registre.','Vérifie la condition 2 puissance bits ≥ modulo.'],
 target:'Présenter le chronogramme et vérifier le retour à zéro.',edge:'Que devient la séquence avec un registre trop court ?'
},
{
 name:'Informatique temps réel',look:'Dans une interface, repère une action qui doit répondre à temps. Quelle serait son échéance ?',
 start:['Une tâche rapide en moyenne peut-elle manquer un délai ?','Oui, la pire attente peut être longue','Non, la moyenne garantit chaque cycle','L’échéance doit être respectée pour chaque cycle requis.'],
 task:'Avec 3 ms de surcoût, réserve au moins 8 ms au calcul et 6 ms à la communication. Conserve au moins 3 ms de marge sur une échéance de 20 ms.',
 controls:[['Calcul (ms)',4,6,8,10],['Communication (ms)',2,4,6,8]],
 run:(c,t)=>[['Calcul (ms)',c,c>=8],['Communication (ms)',t,t>=6],['Marge (ms)',17-c-t,17-c-t>=3]],
 hints:['Un délai négatif signale un retard.','Retranche le surcoût, le calcul et la communication de l’échéance.'],
 target:'Tracer les délais et retrouver le pire cycle.',edge:'Quelle attente supplémentaire provoquerait le premier retard ?'
},
{
 name:'Vérification formelle',look:'Sur une interface à deux états, identifie une combinaison que le système doit toujours exclure.',
 start:['Combien de contre-exemples suffisent pour réfuter un invariant ?','Un seul','Tous les états doivent le violer','Une propriété universelle échoue dès sa première violation.'],
 task:'Dans ce modèle à deux portes, 00 est l’état initial. Garde accessibles 10 et 01 tout en interdisant 11. Le filtre A bloque une ouverture de A uniquement si B est déjà ouverte, et inversement.',
 controls:[['Filtre A','Inactif','Actif'],['Filtre B','Inactif','Actif']],
 run:(a,b)=>[['États accessibles',a===b&&a==='Actif'?3:4,a===b&&a==='Actif'],['Transitions vers 11',Number(a==='Inactif')+Number(b==='Inactif'),a==='Actif'&&b==='Actif']],
 hints:['Teste les deux ordres d’ouverture.','Cherche les chemins 00 → 10 → 11 et 00 → 01 → 11. Les transitions sont successives.'],
 target:'Écrire un invariant, trouver une trace fautive puis vérifier le modèle corrigé.',edge:'Inverse l’ordre des demandes et rejoue la trace.'
},
{
 name:'Automatisation',look:'Sur un schéma de convoyeur, cherche la différence entre une commande et le retour d’un capteur.',
 start:['Un bouton reste appuyé. Quel événement correspond à une seule pression ?','Le passage de 0 à 1','Chaque lecture à 1','Un front est une transition entre deux états successifs.'],
 task:'Cycle simulé du convoyeur. Obtiens 360 pièces/h avec au moins 7 s de traitement et au moins 3 s de retour pour chaque pièce.',
 controls:[['Traitement (s)',5,6,7,8],['Retour (s)',2,3,4,5]],
 run:(a,b)=>[['Pièces/h',3600/(a+b),a+b===10],['Traitement (s)',a,a>=7],['Retour (s)',b,b>=3]],
 hints:['Un cycle inclut le retour.','Calcule le temps disponible par pièce en divisant 3 600 par la cadence visée.'],
 target:'Modéliser la séquence, l’arrêt et la reprise sur demande.',edge:'Que fait une commande maintenue pendant deux cycles ?'
},
{
 name:'Instrumentation',look:'Sur la fiche d’une sonde, relève la grandeur mesurée, son unité et les deux bornes de la plage.',
 start:['Quelle est l’étendue du signal de 4 à 20 mA ?','16 mA','20 mA','Il faut retrancher le zéro de 4 mA.'],
 task:'Règle le zéro et le gain pour obtenir 4 mA à 0 % et 20 mA à 100 %. Vérifie aussi la réponse à mi-échelle.',
 controls:[['Zéro (mA)',0,2,4,6],['Étendue (mA)',12,14,16,20]],
 run:(a,b)=>[['0 % (mA)',a,a===4],['50 % (mA)',a+b/2,a+b/2===12],['100 % (mA)',a+b,a+b===20]],
 hints:['Le zéro décale toute la droite. Le gain en modifie la pente.','Compare les valeurs aux deux extrémités avant de vérifier le milieu.'],
 target:'Rédiger une fiche d’étalonnage à trois points.',edge:'Un écart constant indique-t-il forcément un gain incorrect ?'
},
{
 name:'Réseaux industriels',look:'Sur un tableau de bord, repère l’horodatage de deux événements. Un identifiant unique est-il aussi visible ?',
 start:['Un événement MQTT en QoS 1 peut-il être livré deux fois ?','Oui, il faut prévoir les répétitions','Non, jamais','Une livraison au moins une fois autorise les doublons.'],
 task:'Flux simulé A1, B1, A2, A1, B2. Traite les quatre événements uniques une seule fois avec une mémoire de trois identifiants au maximum. Le cache garde les derniers identifiants distincts.',
 controls:[['Clé','Numéro seul','Capteur + numéro'],['Identifiants gardés',1,2,3,4]],
 run:(k,n)=>{const seen=[],out=[];for(const m of ['A1','B1','A2','A1','B2']){const id=k==='Numéro seul'?m[1]:m;if(!seen.includes(id)){out.push(m);seen.push(id);if(seen.length>n)seen.shift()}}return [['Événements distincts',new Set(out).size,new Set(out).size===4],['Répétitions traitées',out.length-new Set(out).size,new Set(out).size===out.length],['Capacité',n,n<=3]]},
 hints:['A1 et B1 viennent de capteurs différents.','La deuxième occurrence de A1 arrive après trois identifiants distincts.'],
 target:'Montrer les événements avant et après déduplication.',edge:'Que se passe-t-il si la répétition arrive après la sortie du cache ?'
},
{
 name:'Réseaux informatiques',look:'Sur un écran de suivi, repère les indicateurs de délai et de perte. N’affiche aucun identifiant personnel.',
 start:['Quel indicateur quantifie les paquets non reçus ?','Le taux de perte','La latence moyenne','La latence mesure un délai tandis que la perte mesure une proportion.'],
 task:'Le modèle transporte des messages de 500 octets sur un lien utile de 40 kbit/s. Livre au moins 8 messages/s, avec au plus 10 % de perte initiale et sans dépasser le débit.',
 controls:[['Envois par seconde',6,8,10,12],['Perte simulée (%)',5,15,25]],
 run:(n,p)=>[['Messages reçus/s en moyenne',n*(1-p/100),n*(1-p/100)>=8],['Débit (kbit/s)',n*4,n*4<=40],['Perte (%)',p,p<=10]],
 hints:['La capacité concerne les envois. La perte réduit les réceptions.','Chaque message occupe 4 000 bits sans les en-têtes.'],
 target:'Comparer délai, pertes et capacité sur des traces fictives.',edge:'Quelle quantité mesurerais-tu pour distinguer perte et lenteur ?'
},
{
 name:'Traitement des signaux',look:'Sur une courbe, distingue fluctuations rapides et variation de fond. À quel rythme la mesure est-elle prise ?',
 start:['Que risque un échantillonnage trop lent ?','Une fréquence apparente incorrecte','Une précision automatiquement meilleure','Le repliement spectral peut produire une oscillation trompeuse.'],
 task:'Conserve une bande utile de 70 Hz, avec un filtre idéal à coupure égale ou supérieure à 70 Hz et strictement inférieure à la fréquence de Nyquist. Limite le débit à 320 octets/s à 2 octets par point.',
 controls:[['Échantillonnage (Hz)',100,140,160,200],['Coupure (Hz)',60,70,80,90]],
 run:(f,c)=>[['Bande (Hz)',c,c>=70],['Marge de Nyquist (Hz)',f/2-c,c<f/2],['Débit (octets/s)',2*f,2*f<=320]],
 hints:['Vérifie la limite de débit et la bande utile séparément.','Dans ce modèle idéal, la demi-fréquence doit dépasser la coupure.'],
 target:'Comparer les traces avant et après filtrage.',edge:'À quoi ressemble un signal au-delà de la limite de Nyquist ?'
},
{
 name:'Génie optique',look:'Sur une mire, repère les centres des deux images. Qu’est-ce qui distinguerait un flou d’un décalage ?',
 start:['À largeur fixe en pixels, que fait un champ plus large ?','Il diminue la densité angulaire','Il double toujours la netteté','Les pixels disponibles se répartissent sur plus de degrés.'],
 task:'Pour une mire virtuelle, atteins au moins 18 pixels par degré avec un champ d’au moins 60° et au plus 1 080 pixels par vue.',
 controls:[['Pixels par vue',720,900,1080,1440],['Champ (°)',50,60,70,80]],
 run:(p,a)=>[['Pixels par degré',p/a,p/a>=18],['Champ (°)',a,a>=60],['Pixels',p,p<=1080]],
 hints:['Compare les densités à champ identique.','Divise les pixels horizontaux par le champ horizontal. Ce simulateur ne modifie pas le casque.'],
 target:'Comparer deux mires et expliquer le compromis champ et densité.',edge:'Garde les pixels fixes puis élargis le champ de 10°.'
},
{
 name:'Physique quantique',look:'Sur un histogramme simulé, lis le nombre d’essais. Que faudrait-il pour distinguer probabilité et fréquence observée ?',
 start:['Quelle est la probabilité associée à une amplitude réelle de 0,5 ?','25 %','50 %','On élève le module de l’amplitude au carré.'],
 task:'Prépare une expérience numérique dont la probabilité de mesurer 1 vaut 25 %. Vise une espérance de 100 résultats 1, sans imposer un résultat exact à chaque série.',
 controls:[['Amplitude de 1',0.25,0.5,0.75,1],['Mesures',100,200,400,800]],
 run:(a,n)=>[['Probabilité (%)',100*a*a,a*a===.25],['Nombre attendu',n*a*a,n*a*a===100]],
 hints:['Le résultat attendu peut différer du compte observé.','Multiplie le nombre de mesures par le carré de l’amplitude.'],
 target:'Comparer des fréquences simulées à leur espérance.',edge:'Pourquoi deux séries indépendantes diffèrent-elles ?'
},
{
 name:'Bio-ingénierie',look:'Sur une courbe artificielle, distingue les pics du bruit. Compare les intervalles indiqués sur l’axe du temps.',
 start:['Sur un signal synthétique, que représente le nombre de points divisé par la fréquence en Hz ?','La durée en secondes','Le nombre de pics','La fréquence exprime des échantillons par seconde.'],
 task:'Enregistre un signal synthétique à 50 Hz au minimum pendant 12 s ou plus. Reste dans 1 200 octets à 2 octets par échantillon.',
 controls:[['Fréquence (Hz)',25,50,75,100],['Durée (s)',8,10,12,16]],
 run:(f,t)=>[['Fréquence (Hz)',f,f>=50],['Durée (s)',t,t>=12],['Stockage (octets)',f*t*2,f*t*2<=1200]],
 hints:['Compte les échantillons attendus avant de calculer la taille.','Multiplie la fréquence par la durée, puis par le nombre d’octets par point.'],
 target:'Tracer des pics synthétiques et compter les détections erronées.',edge:'Comment une impulsion large peut-elle être comptée deux fois ?'
}];
const path=()=>new URL('.',location.href).pathname;
globalThis.SynapseECE={domains,steps,stage,milestones,progressKey:()=> 'syn.pro.v1:'+path(),exploreKey:()=> 'syn.explore.v1:'+path()};
})();
