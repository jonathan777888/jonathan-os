# Liens entre les activités

Les repères, les validations et les gestes de deux minutes relient les interfaces de Second Cerveau et de Synapse. L’entrée directe `#bilan-liens` ouvre la feuille Bilan de « Ma relation avec Jésus ». `#liens` ouvre Kaizen.

## Comportement

- Le repère choisi dans le panneau Welson influence chaque activité. L’utilisateur peut l’associer à une des quatre routines existantes du lundi au vendredi. La carte apparaît alors dans Emploi du temps. Cocher le geste invite à vérifier son effet dans le bilan et Kaizen. On peut annuler le geste.
- Avec un repère actif, enregistrer une sauvegarde datée du bilan déclenche une réflexion. La lecture de la page, les brouillons, les réponses et les sauvegardes automatiques ne déclenchent rien.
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
