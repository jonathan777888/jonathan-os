# Liens entre les activités

Les repères, les validations et les gestes de deux minutes relient les interfaces de Second Cerveau et de Synapse. L’entrée directe `#bilan-liens` ouvre la feuille Bilan de « Ma relation avec Jésus ». `#liens` ouvre Kaizen.

## Interprétation automatique

Une saisie dans les champs de travail pris en charge, une transcription finale ou une action métier peut orienter les propositions des 20 activités. Le panneau Welson montre deux pistes puis les autres destinations dans « Voir les effets possibles ailleurs ». Les tâches, résultats et projets restent sous le contrôle de l’utilisateur.

- Dans le bilan, écrire « Je n’ai que cinq minutes ». Après une brève pause, vérifier dans Tâches et Formation ECE que les gestes proposés sont plus courts. Le titre de la carte indique le thème retenu. Dans « Interprétation », on peut le corriger ou le retirer.
- Les règles de langue française utilisent la fin de la saisie (4 096 caractères maximum). Elles classent par exemple une difficulté, une priorité, un budget ou un projet agricole. Une phrase inconnue suggère une piste générique. Une réussite racontée ne valide aucun exercice. La dernière interprétation s’applique jusqu’au prochain constat ou à minuit. Un repère choisi manuellement reste distinct.
- Les questions de l’Agent, les notes, le bilan, les tâches, les ateliers, les exercices et plusieurs éditeurs de projets sont reliés par des champs explicitement nommés dans `observe.js` ou via leur commande de validation. Les actions ont des déclencheurs précis, par exemple un exercice terminé, un cycle Kaizen, une simulation, un enregistrement ou une case de révision. Ouvrir une vue, déplacer le pointeur ou préparer un brouillon par programme ne valide rien.
- Synapse, les outils VR, Welson ECE, Open World et AgriPilot utilisent les transcriptions déjà disponibles. La fonction ne lance ni enregistrement, ni demande d’accès au micro, ni requête distante. Le service vocal choisi conserve son fonctionnement habituel. Aucun accès aux conversations ChatGPT externes.
- « Désactiver l’interprétation » garde les signaux des actions validées. « Suspendre » met en pause l’ensemble des liens. Les formulaires de connexion, la prière privée, le journal verrouillé, les liens et le code source sont exclus de la lecture de texte. La sauvegarde explicite d’une prière signale uniquement un bilan.
- Le dernier indice ne contient que des codes de catégorie, de domaine, de canal et une date. Les ateliers bibliques isolés et les dossiers AgriPilot en session seule utilisent la mémoire des onglets ouverts du même profil et de la même version. Sans BroadcastChannel, cet effet temporaire est limité à la page active. Aucun texte ou fichier n’est transmis par ces liens.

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

La clé `welson.links.v1` distingue le répertoire de la version et le profil. Les pages secondaires d’un profil connecté nécessitent une vérification dans le même onglet. Les liens restent inactifs lors d’un changement de compte incertain ou d’une restauration en cours. En mode local, les personnes partageant un profil de navigateur peuvent voir les mêmes repères. La clé est exclue de la synchronisation existante. Les deux versions ont des historiques de liens indépendants.

Les réponses, prières, noms de bulles, photos, contenus des notes et chiffres ne font pas partie des événements. Welson pour AgriPilot peut utiliser la proposition générique dans le traitement local. Les brouillons enregistrés volontairement dans une application suivent ensuite les règles habituelles de cette application. On peut suspendre les liens, supprimer une observation ou effacer l’ensemble depuis le panneau.

## Intégration et tests

La construction Pages assemble les sources stable et pilote, puis applique les intégrations communes. À la fin de cette construction, `install.cjs` ajoute le module aux pages d’activité et vérifie les points d’insertion. L’écran d’autorisation Synapse Connect est exclu. Toute nouvelle page HTML du même répertoire reçoit la commande manuelle. Toute nouvelle section directe `.app > .page` avec un identifiant commençant par `page-` est prise en charge. Déclarer les règles spécifiques dans `core.js` et la correspondance avec la page dans `pages.js`. Appeler `window.WelsonLinks?.signal('projects','mission')` uniquement après une validation réussie, en utilisant les codes du domaine et de l’action concernés. Les suggestions elles-mêmes ne déclenchent aucun événement.

Depuis la racine du dépôt, le test des règles s’exécute avec `node second-cerveau/source/links/test.cjs`. Il est aussi inclus dans la construction. Après la construction des deux versions, exécuter `node second-cerveau/source/links/browser.cjs public` avec Playwright et Chromium. La variable `CHROMIUM` permet de sélectionner un exécutable local. Le test utilise un profil fictif et bloque les requêtes réseau externes.

## Projection du PC

Le mode facultatif « Réactif » vise 720p et jusqu’à 60 images par seconde. La résolution et la cadence réelles dépendent de la source, de l’appareil et du réseau. Les autres modes et les préférences optiques sont conservés. Le rendu utilise les nouvelles images vidéo lorsque le navigateur le permet. La loupe et le calibrage fonctionnent aussi sur une image fixe.

Le test `node second-cerveau/source/engineering-lab/projection.browser.cjs public` affiche une mire animée dans deux pages Chromium avec une liaison simulée. Sur une machine qui accepte les connexions WebRTC locales, ajouter `REAL_RTC=1` pour utiliser les deux pairs du navigateur. Aucune capture du bureau réel n’est nécessaire.
