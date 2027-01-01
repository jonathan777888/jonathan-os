# Liens entre les activités

Les repères, les validations et les gestes de deux minutes relient les interfaces de Second Cerveau et de Synapse. L’entrée directe `#bilan-liens` ouvre la feuille Bilan de « Ma relation avec Jésus ». `#liens` ouvre Kaizen.

## Interprétation automatique

Une saisie dans les champs de travail pris en charge, une transcription finale ou une action métier peut orienter les propositions des 20 activités. Le panneau Welson montre deux pistes puis les autres destinations dans « Voir les effets possibles ailleurs ». Les tâches, résultats et projets restent sous le contrôle de l’utilisateur.

- Dans le bilan, écrire « Je n’ai que cinq minutes ». Après une brève pause, vérifier dans Tâches et Formation ECE que les gestes proposés sont plus courts. Le titre de la carte indique le thème retenu. Dans « Interprétation », on peut le corriger ou le retirer.
- Les règles de langue française utilisent la fin de la saisie (4 096 caractères maximum). Elles classent par exemple une difficulté, une priorité, un budget ou un projet agricole. Une phrase inconnue suggère une piste générique. Une réussite racontée ne valide aucun exercice. La dernière interprétation s’applique jusqu’au prochain constat ou à minuit. Un repère choisi manuellement reste distinct.
- Les questions de l’Agent, les notes, le bilan, les tâches, les ateliers, les exercices et plusieurs éditeurs de projets sont reliés par des champs explicitement nommés dans `observe.js` ou via leur commande de validation. Les actions ont des déclencheurs précis, par exemple un exercice terminé, un cycle Kaizen, une simulation, un enregistrement ou une case de révision. Ouvrir une vue, déplacer le pointeur ou préparer un brouillon par programme ne valide rien.
- Synapse, les outils VR, Welson ECE, Open World et AgriPilot utilisent les transcriptions déjà disponibles. La fonction ne lance ni enregistrement, ni demande d’accès au micro, ni requête distante. Le service vocal choisi conserve son fonctionnement habituel. Les règles locales ne consultent pas directement ChatGPT. Le suivi facultatif des thèmes est décrit ci-dessous.
- « Désactiver l’interprétation » garde les signaux des actions validées. « Suspendre » met en pause l’ensemble des liens. Les formulaires de connexion, la prière privée, le journal verrouillé, les liens et le code source sont exclus de la lecture de texte. La sauvegarde explicite d’une prière signale uniquement un bilan.
- Le dernier indice ne contient que des codes de catégorie, de domaine, de canal et une date. Les ateliers bibliques isolés et les dossiers AgriPilot en session seule utilisent la mémoire des onglets ouverts du même profil et de la même version. Sans BroadcastChannel, cet effet temporaire est limité à la page active. Aucun texte ou fichier n’est transmis par ces liens.

## ChatGPT et mode Instant

L’adresse `#instant` ouvre le panneau dans « Sauvegardes & Google ». « Voir les suggestions par activité » présente les actions que les thèmes orientent actuellement. Les vingt activités de Welson dans Second Cerveau sont couvertes. AgriPilot autonome et l’écran d’autorisation restent séparés.

« Appliquer un échange maintenant » propose des thèmes et affiche leur portée pendant la saisie. L’analyse se fait dans le navigateur. Vérifie les thèmes puis touche « Appliquer les thèmes » ou utilise Ctrl ou Cmd avec Entrée. L’envoi part dès la validation. Seuls les codes choisis sont transmis au compte. Le texte ne crée aucune entrée de journal. Il s’efface après l’envoi, au changement de page ou de compte, à la pause et à la fermeture de la page. Sans compte, les thèmes restent dans le profil local de la version ouverte.

Le panneau ne recherche pas de conversations dans ChatGPT. « Actualiser » relit les thèmes disponibles. « Choisir un fichier JSON » analyse localement les messages de l’utilisateur dans la branche active d’un fichier conversations.json, dans la limite de 48 Mo. Le choix des thèmes reste nécessaire avant l’envoi.

L’aperçu local peut aussi proposer un passage biblique et une question. « Voir le geste proposé » ouvre une méditation sans valider de geste. Le thème détaillé de cette méditation reste sur l’appareil. Seuls les libellés sélectionnés correspondent aux codes envoyés.

Dans Kaizen, la portée des derniers thèmes compte les activités pratiques distinctes qui ont une règle ou un conseil spécifique associé. Les thèmes reçus à la même seconde forment un groupe. Chaque activité compte pour un niveau jusqu’à 5. Le nombre exact et les activités liées sont affichés. Cette mesure de couverture exclut la foi, n’attribue aucun XP et ne modifie ni le journal ni les niveaux de décision.

Les deux versions écoutent le flux du compte connecté. L’indication « Affichage en direct » confirme l’abonnement aux modifications. Chaque signal déclenche une relecture privée, y compris si une lecture précédente est en cours. L’application relit aussi les données au retour sur la page, à la reconnexion et périodiquement tant que la page est visible. Le contrôle de secours passe de 60 à 10 secondes si l’abonnement est indisponible. Aucun de ces contrôles ne déclenche un envoi. Les thèmes orientent les suggestions pendant sept jours ou pour la journée en cas de difficulté ou de manque de temps. Les choix locaux récents gardent la priorité.

Un flux réservé au propriétaire est provisionné dans la base de l’application. Les deux versions utilisent le même flux. Le flux des thèmes accepte vingt codes et leurs dates, sans texte, pièce jointe, nom de conversation ou identifiant ChatGPT. « Suspendre les thèmes » suspend la réception des thèmes et des pensées sur le compte et masque le journal. « Effacer les thèmes » retire les thèmes du compte et réinitialise la date de réception admissible. Le cache du compte est limité à la session de l’onglet. Les pages secondaires s’appuient sur cette session et reçoivent les mises à jour d’une page principale ouverte sur le même profil. Les autorisations de l’outil d’envoi des ateliers restent inchangées.

Le volet « Mes réflexions privées · effets possibles » nécessite un profil connecté et vérifié. Les réflexions restent dans le journal privé du serveur. Seul le flux des thèmes fait partie de la publication Realtime. Le client écoute les modifications de sa propre ligne sous les règles d’accès existantes. Il ignore le contenu du signal et lit les réflexions par la fonction du compte. Aucun texte ne transite par la diffusion entre onglets ni par le cache des thèmes. Fermer le volet, quitter la page ou masquer l’onglet retire le texte de l’affichage.

Le journal ouvert actualise sa première page à chaque nouvelle modification. Lors de la lecture des pages plus anciennes, un bouton permet de revenir aux nouveautés. Les heures de réception et du message original sont distinctes. « Effacer les thèmes » conserve les réflexions déjà enregistrées.

Le test `node second-cerveau/source/links/instant.browser.cjs public` utilise un compte fictif et bloque le réseau externe. Il contrôle les vingt destinations sur les deux versions, le choix des thèmes, l’import, la suspension, la déconnexion et la protection des sauvegardes.

## Comportement

- « Continuer dans une autre activité » propose jusqu’à deux destinations qui utilisent réellement le dernier constat pertinent. « Voir les effets possibles ailleurs » donne accès aux autres activités. Le bouton ouvre la vue correspondante sans cocher de tâche. Une flèche oblique ouvre un nouvel onglet pour conserver la page d’origine.
- Depuis Tâches et Agent IA, une tâche ouverte de même titre, domaine, échéance et branche déclenche une demande de confirmation. Annuler laisse le brouillon intact. Les anciennes tâches ne sont pas supprimées. Les notes et tâches de l’Agent IA sont ajoutées uniquement par les commandes prévues dans son interface.
- Le suivi sur sept jours compte les jours civils locaux, aujourd’hui compris. Un nouveau repère ou constat permet de valider un autre geste dans la journée. Les recommandations sont recalculées à minuit ou à l’expiration des constats.

- Le repère choisi dans le panneau Welson influence chaque activité. L’utilisateur peut l’associer à une des quatre routines existantes du lundi au vendredi. La carte apparaît alors dans Emploi du temps. Cocher le geste invite à vérifier son effet dans le bilan et Kaizen. On peut annuler le geste.
- Une sauvegarde datée du bilan déclenche une réflexion même sans repère. La simple consultation ne déclenche rien.
- Certaines actions enregistrées ont des effets automatiques. Par exemple, un exercice ECE validé propose une mesure à essayer en agriculture. Smart Farm réoriente les contrôles de terrain et de coût. Un déficit calculé entraîne une vérification du budget. Un calcul corrigé remplace ce signal.
- Les actions proposées sont des suggestions. Un brouillon de tâche ou de cycle est soumis à la validation de l’utilisateur. Les liens ne modifient aucun résultat d’examen, trophée ou point d’expérience.
- Chaque interface propose des constats manuels dont « Peu de temps », « À reprendre » et « Une idée ». Un besoin de simplifier prend le dessus sur l’ouverture de nouvelles activités pour la journée. Le retour « Ça m’a aidé » permet de sortir de ce mode.
- Le site indépendant AgriPilot reste séparé. Les liens s’appliquent au module Welson pour AgriPilot intégré. En mode session seule, les chiffres et validations de dossier ne produisent pas d’événement durable.

## Stockage et confidentialité

Les règles fonctionnent localement. Le stockage des liens contient uniquement des codes prédéfinis et des dates. Les suggestions tiennent compte des trois derniers jours au maximum, et la durée réduite vaut pour la journée en cours. L’historique conserve au plus 60 entrées, avec retrait des entrées de plus de 30 jours à la prochaine nouvelle observation. Le repère et le moment de la routine restent actifs jusqu’au retrait. Chaque type d’événement est compté au plus une fois par jour et par domaine. Les gestes n’attribuent aucune note à la vie spirituelle.

La clé `welson.links.v1` distingue le répertoire de la version et le profil. Les pages secondaires d’un profil connecté nécessitent une vérification dans le même onglet. Les liens restent inactifs lors d’un changement de compte incertain ou d’une restauration en cours. En mode local, les personnes partageant un profil de navigateur peuvent voir les mêmes repères. La clé est exclue de la synchronisation existante. Les historiques locaux des deux versions restent indépendants. Les thèmes ChatGPT partagés par le compte sont traités séparément.

Les réponses, prières, noms de bulles, photos, contenus des notes et chiffres ne font pas partie des événements. Welson pour AgriPilot peut utiliser la proposition générique dans le traitement local. Les brouillons enregistrés volontairement dans une application suivent ensuite les règles habituelles de cette application. On peut suspendre les liens, supprimer une observation ou effacer l’ensemble depuis le panneau.

## Intégration et tests

La construction Pages assemble les sources stable et pilote, puis applique les intégrations communes. À la fin de cette construction, `install.cjs` ajoute le module aux pages d’activité et vérifie les points d’insertion. L’écran d’autorisation Synapse Connect est exclu. Toute nouvelle page HTML du même répertoire reçoit la commande manuelle. Toute nouvelle section directe `.app > .page` avec un identifiant commençant par `page-` est prise en charge. Déclarer les règles spécifiques dans `core.js` et la correspondance avec la page dans `pages.js`. Appeler `window.WelsonLinks?.signal('projects','mission')` uniquement après une validation réussie, en utilisant les codes du domaine et de l’action concernés. Les suggestions elles-mêmes ne déclenchent aucun événement.

Depuis la racine du dépôt, le test des règles s’exécute avec `node second-cerveau/source/links/test.cjs`. Il est aussi inclus dans la construction. Après la construction des deux versions, exécuter `node second-cerveau/source/links/browser.cjs public` avec Playwright et Chromium. La variable `CHROMIUM` permet de sélectionner un exécutable local. Le test utilise un profil fictif et bloque les requêtes réseau externes.

## Projection du PC

Le mode facultatif « Réactif » vise 720p et jusqu’à 60 images par seconde. La résolution et la cadence réelles dépendent de la source, de l’appareil et du réseau. Les autres modes et les préférences optiques sont conservés. Le rendu utilise les nouvelles images vidéo lorsque le navigateur le permet. La loupe et le calibrage fonctionnent aussi sur une image fixe.

Le test `node second-cerveau/source/engineering-lab/projection.browser.cjs public` affiche une mire animée dans deux pages Chromium avec une liaison simulée. Sur une machine qui accepte les connexions WebRTC locales, ajouter `REAL_RTC=1` pour utiliser les deux pairs du navigateur. Aucune capture du bureau réel n’est nécessaire.

## Influence RPG

Le lien `#influence` ouvre le registre dans Kaizen. Le menu de Welson et le panneau ChatGPT · Instant y donnent également accès. L’utilisateur choisit l’origine et l’activité bénéficiaire, puis documente un résultat, une mesure, un exercice, un livrable ou une action vérifiée. Une preuve déclarée et confirmée par jour et par activité bénéficiaire ajoute 25 XP. Les seuils sont 0, 25, 75, 150 et 250 XP. Le dernier niveau nécessite au moins deux origines distinctes. Une même activité ne peut pas être simultanément origine et destination.

Les dix-neuf activités pratiques ont leur progression propre. La relation spirituelle est sans niveau et sans XP. Une conviction peut être déclarée comme origine d’un geste pratique. Ni la lecture d’une conversation, ni un thème ChatGPT, ni une suggestion de Welson ne crée de preuve ou de point. Les preuves sont déclarées par l’utilisateur et ne constituent pas une certification externe.

Le registre est séparé des sauvegardes et de la base Supabase. Il reste dans le stockage local du navigateur, non chiffré, et est partagé entre les deux versions sur le même navigateur et profil vérifié. Aucun contenu de preuve n’est transmis. Le filtre par origine permet de retrouver les répercussions confirmées, sans changer les niveaux des activités. Une preuve peut être retirée avec recalcul. Les anciens historiques, notes et résultats des applications restent inchangés.

Tests: `node second-cerveau/source/links/influence.test.cjs` et `node second-cerveau/source/links/influence.browser.cjs public`. Les essais navigateur bloquent le réseau externe et utilisent des preuves fictives.

### Portée par pensée et tendance des décisions

Dans Kaizen, « Portée possible de mes pensées » affiche l’entrée la plus récente avec estimation ou repère biblique sur sept jours. Le menu des dates permet d’en choisir une autre. Chaque ligne ouvre l’activité liée. La portée de 1 à 5 décrit un effet envisagé pour cette pensée, sans progression cumulée. La tendance des décisions et les XP documentés restent indépendants. Le journal conserve les entrées privées existantes.

Une entrée sans heure de message ne participe jamais à la tendance des décisions. Sa portée peut apparaître à l’heure de réception si tous ses effets sont explicitement marqués `[0] [direct]`. Cette heure est signalée comme telle. Un repère qualitatif `[repere=code]` après le signe neutre et l’éventuelle mention d’envoi direct peut associer une méditation à la pensée. Seule une liste fermée de neuf repères est acceptée. Pour les entrées antérieures, seules des références bibliques reconnues dans le champ de méditation peuvent suggérer un repère. Le texte personnel n’est pas analysé par Kaizen.

Les nouveaux effets peuvent contenir une balise de portée après le signe, puis un espace et une explication. La limite de 500 caractères inclut ces éléments. Seules les correspondances suivantes sont acceptées, avec un chiffre de 1 à 5 par domaine.

| Activité | Balises admises |
| --- | --- |
| `psychology` | `[psychologie=2]`, `[confiance=4]` ou les deux dans une balise séparés par une virgule |
| `review` | `[relations=3]` |
| `kaizen` | `[discipline=2]` |
| `career` | `[travail=1]` |
| Autre activité pratique | `[impact=4]` |
| `faith` | Aucun indicateur numérique |

Les exemples sont fictifs. Les valeurs hors plage, les doublons dans une balise et les domaines inconnus ne produisent aucune estimation. Le tableau ne déduit aucun niveau d’un texte libre et ne conserve que les codes des domaines, les dates et les nombres en mémoire pendant l’affichage. Aucun contenu personnel n’est inclus dans les liens.

Le niveau d’expérience et le registre de preuves restent inchangés. Un indicateur distinct d’influence potentielle est calculé sur les sept derniers jours à partir des décisions pratiques attestées reçues dans les réflexions privées. Les effets textuels marqués `[+]`, `[-]` et `[0]` représentent respectivement une décision favorable, une décision à réorienter et une hypothèse neutre. Les textes antérieurs ou non marqués ainsi que les messages sans date attestée restent neutres. Une difficulté ou un doute ne constitue pas une décision défavorable. La foi demeure hors niveau.

Pour chaque activité, la dernière décision orientée d’un jour UTC est comptée une seule fois. Le niveau neutre est 3, auquel s’ajoute la différence entre les jours favorables et les jours à réorienter, bornée entre 1 et 5. Aucun XP, note de compétence ou jugement de valeur n’en résulte. L’indicateur est recalculé lorsque Kaizen est visible et dès que le flux signale une modification, avec une vérification périodique de secours. Il utilise au maximum les 100 réflexions récentes dans le profil vérifié, avec avertissement si cette limite est atteinte. Le client conserve seulement les directions, activités et dates en mémoire le temps de l’affichage, sans écrire de texte ou d’indicateur dans le stockage du navigateur. Toute pause, déconnexion, changement de profil ou masquage de la page retire les indicateurs.

Les tests de décision sont inclus dans `influence.test.cjs`. Les tests navigateur à profil fictif dans `instant.browser.cjs` vérifient le signal du compte, une notification pendant une lecture, la pagination, le mode de secours, les deux directions, l’absence de XP automatique, la neutralité des anciens textes, la suspension, le changement de compte et l’absence de texte privé dans le stockage.

## Jéhovah · Mettre en pratique

« Ce qui plaît à Jéhovah » décrit le principe biblique et l’étape du geste du jour. Le choix puis la confirmation manuelle font évoluer ce repère dans Kaizen et dans la bulle. Il n’attribue aucune note à la relation avec Dieu et ne prétend pas déduire son jugement (Hébreux 13:16 et 1 Samuel 16:7).

Ouvrir la bulle Jéhovah puis « Mettre en pratique », ou suivre `#mise-en-pratique`. Les anciens liens vers l’échelle restent accessibles. L’application ne calcule plus de niveau spirituel et ne lit plus de phase de foi dans les bilans. Elle conserve les anciennes données. Seuls les trophées techniques donnent des points dans le compteur de l’Academy.

Les neuf thèmes proposent chacun un passage, une méditation, une question et un geste. Écrire une réflexion est facultatif. Le texte reste dans le champ temporaire et disparaît au changement de thème, à la sortie ou à la validation. Le choix explicite applique un repère aux suggestions de cette version. L’emploi du temps permet une routine facultative du lundi au vendredi. Dans Tâches, le brouillon reprend uniquement le geste proposé et son enregistrement reste manuel.

`welson.links.v1` conserve le code du repère et de la routine, sans texte. Le champ facultatif `appliedAt` vaut zéro pour le geste choisi et l’horodatage local de la dernière confirmation pour le geste déclaré réalisé. Le bilan et Kaizen changent après cette confirmation. Le programme ne vérifie pas les faits. Une confirmation peut être annulée le jour même, ne compte pour aucun niveau ou jour de série et n’ajoute aucune preuve RPG. Le geste reste proposé les jours suivants jusqu’à son retrait. Un changement de repère retire la confirmation associée. Le stockage local est distinct par version et profil de navigateur, sans chiffrement. La suspension de Welson suspend également ce lien.

Après construction, exécuter `node second-cerveau/source/links/practice.browser.cjs public` avec Playwright et Chromium. Ce test bloque le réseau externe et utilise des exemples fictifs.
