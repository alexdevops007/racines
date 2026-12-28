# État du projet — RACINES

**Version : 0.1.0**  
**Date du constat : 28 décembre 2026**
**État : socle multi-familles implémenté, testé et compilé ; connexions de déploiement réelles à vérifier.**

## Périmètre livré

Le portail gère un nombre ouvert de familles nommées. Le super-administrateur crée chaque tenant et invite son premier administrateur familial, sans obtenir d’accès automatique à son arbre privé. Chaque administrateur familial gère ensuite les comptes, rôles, fiches, unions, filiations, récits et photos de sa famille. Les rôles administrateur, contributeur et lecteur sont vérifiés par l’API.

Le frontend utilise Nuxt/Vue et Tailwind ; l’API utilise Node.js/Express et le pilote MongoDB. Le dépôt fournit la configuration MongoDB locale avec Docker, les paramètres de préproduction Atlas, ainsi que le stockage privé des images en local ou sur Cloudflare R2. Les identifiants réels sont à fournir dans l’environnement de déploiement.

La publication d’un arbre est désactivée par défaut. Un administrateur familial peut activer une adresse `/public/:slug` et choisir individuellement les personnes visibles. La réponse publique exclut les lieux, biographies, récits et médias privés. La démonstration contient **24 personnes fictives** réparties entre les familles Kambala et Lukusa.

Les espaces privé et public proposent une recherche par identité, lieu ou année, des filtres par genre, décès renseigné et génération, puis une vue centrée sur la lignée complète, les ascendants ou les descendants de la personne choisie. La recherche privée reste locale au tenant déjà autorisé ; la recherche publique ne reçoit que les fiches explicitement publiées.

L’arbre privé comme l’arbre public disposent d’un mode grand écran. Le contrôle reste disponible avec le zoom et le recentrage, utilise l’API plein écran lorsqu’elle est autorisée et une vue fixe couvrant la fenêtre dans le cas contraire. La touche `Échap` restaure la page.

Ces deux arbres peuvent aussi être imprimés depuis un aperçu A4 paysage. Le frontend pagine la géométrie déjà autorisée, répète les repères de feuille et crée un chevauchement supérieur aux dimensions d’une carte pour éviter toute personne tronquée. Les textes, cartes et connecteurs restent vectoriels dans le PDF ; aucun portrait privé n’y est intégré.

L’interface est disponible en français, anglais et lingala, avec le français par défaut. Les URLs privées, publiques et d’invitation portent `/fr`, `/en` ou `/ln`. La préférence est conservée dans le navigateur ; les données familiales restent des documents MongoDB uniques, indépendants de la langue d’affichage.

Le chargement initial authentifié passe par `/api/workspace`. Les données secondaires sont demandées à l'ouverture de leur rubrique, le placement de l'arbre est mutualisé et les nouveaux médias disposent d'une miniature privée de 640 px maximum. Les ressources Nuxt versionnées sont configurées pour être mises en cache par Caddy et Vercel, tandis que l'API conserve `no-store`.

## Vérifications confirmées

| Vérification | État au 28 décembre 2026 |
| --- | --- |
| Règles, placement, ordre des fratries, statistiques, lignée, URLs et configuration | **23 tests sur 23 réussis**, dont 3 pour MongoDB, 1 pour les routes de langue et 1 pour la cohérence des configurations Vercel |
| Routes, séparation plateforme/familles, publication, miniatures et proxy Express/Supertest | **25 tests sur 25 réussis**, avec `RACINES_TEST_DB=memory` explicite |
| Contrôle TypeScript du frontend | Réussi |
| Compilation du frontend en mode réel, `build:live` | Réussie |
| Compilation Vercel simulée en local | Installation et génération réussies depuis la racine et `apps/web` avec `VERCEL=1`. Vérification de `index.html`, des ressources Nuxt et de `demoMode:false` dans le dossier configuré. |
| Dépendances npm | `npm audit` indique 0 vulnérabilité. `npm install-scripts ls` indique 0 script en attente. Installation complète vérifiée sur Node 24.22.3 et npm 11.19.1. |
| Publication de l’aperçu Sites privé | Succès confirmé par le service de déploiement |
| Parcours navigateur sur la démonstration compilée | Fiche de Joseph, création d’une personne temporaire et ajout du lien parental avec Joseph observés |
| Simulation d’un compte familial | Une seule famille visible ; aucune navigation vers les autres tenants |
| Affichage mobile simulé | Vérification finale dans une iframe de **390 × 844 px**, sans débordement horizontal de la page ; menu ouvrable et refermable |
| Dernier ajustement du repère fondateur à 100 % de zoom | Observé sur la dernière démonstration compilée : zoom initial de 100 % et carte du fondateur lisible |
| Recherche et lignée, navigateur headless | Raccourci `/`, recherche de Joseph Kambala, vue des ascendants et largeur 390 × 844 px vérifiés sans erreur console |
| Déconnexion centrale et familiale | Boutons nommés visibles et parcours jusqu’à l’écran de connexion vérifiés dans Chrome headless à 390 × 844 px, sans débordement ni erreur console |
| Affichage/masquage du mot de passe | Icône œil testée au clavier et au clic à 390 × 844 px ; valeur conservée pendant le basculement puis effacée au changement de session |
| Nettoyage des anciens espaces locaux | « Famille paternelle » et « Famille maternelle » confirmées vides puis supprimées avec leurs deux adhésions centrales résiduelles ; **0 restante** |
| Ordre des enfants | Fratries classées de l’aîné au plus jeune par leur propre date de naissance ; partenaire plus âgé, ascendance du partenaire, nombres différents de descendants et date inconnue couverts par un test de régression |
| Statistiques familiales | Total, hommes, femmes, autres, vivants et décédés affichés dans « Les membres » ; genres non précisés signalés séparément et isolation par famille testée |
| Préproduction Render/Vercel | Guide source et PDF de 12 pages générés ; proxy Vercel `/api` et générateur privé `.env.preprod` préparés, sans connexion réelle aux fournisseurs |
| Configuration Atlas locale | URI `mongodb+srv` détectée ; Compose corrigé pour la respecter et contrôle des valeurs modèles ajouté. La connexion n’est pas encore validable car `<db_password>` est toujours présent dans le fichier privé |
| Interface multilingue | Chrome headless : français initial, passages EN/LN, URLs et attribut `lang` mis à jour, préférence conservée après rechargement et page publique LN directe traduite ; sélecteur utilisé au clavier à 390 × 844 px sans débordement |
| Grand écran de l’arbre | Chrome headless : ouverture avec `Entrée` à **1440 × 900 px**, panneau couvrant la fenêtre, état accessible mis à jour ; vue de secours également contrôlée à **390 × 844 px** et fermeture avec `Échap` |
| Impression PDF de l’arbre | Chrome headless : aperçu Kambala en **2 feuilles A4 paysage**, 14 membres uniques, 0 carte tronquée, 0 image matricielle ; PDF `%PDF` de **314 873 octets** et exactement 2 pages ; ouverture au clavier contrôlée à **390 × 844 px** |
| Rapidité du chargement | Chromium, compilation réelle et API Express sur base de test en mémoire avec délai de 120 ms par requête : **7 → 1** appels au démarrage, médiane de 3 chargements **418 → 176 ms** pour 14 membres. Navigation clavier à 390 × 844 px : récits 1 appel, galerie 1, administration 2, annuaire/arbre 0. Arbre public et catalogue central : 1 appel chacun. Accès révoqué : données effacées et nouvel état vérifié. Miniatures 640 px et compatibilité des anciennes photos vérifiées par les tests API. |
| Serveur de développement local actif | Lecture seule via `localhost:3000` : `/fr` HTTP 200 en 12 ms, `/api/health` HTTP 200 en 104 ms, `/api/workspace` anonyme HTTP 401 en 6 ms. Ces mesures HTTP ne couvrent pas le rendu d'une famille réelle. |

Les tests HTTP utilisent la véritable application Express avec un adaptateur de base en mémoire et un stockage média simulé. Ils ne valident pas la persistance d’un serveur MongoDB réel. Le détail des résultats et de leurs limites figure dans [docs/VALIDATION.md](docs/VALIDATION.md).

## Aperçu disponible

L’aperçu privé est publié à cette adresse :

[Racines — Notre maison de famille](https://racines-maison-famille-alex.simisinta-officiel.chatgpt.site)

Le navigateur a constaté l’écran d’authentification de l’hébergement privé. La session disponible n’a pas franchi cet écran ; les parcours applicatifs ont été vérifiés séparément sur la démonstration compilée.

## Vérifications restant à exécuter dans un environnement adapté

- Démarrage de l’ensemble Docker et persistance effective dans les volumes.
- Tests API sur un vrai MongoDB. Le binaire MongoDB 8 a échoué sur la topologie CPU de l’hôte ; le binaire MongoDB 7 a rencontré une opération non autorisée.
- Exécution de la CI configurée avec un service MongoDB réel.
- Remplacement local du marqueur `<db_password>`, autorisation réseau de l’hôte puis validation avec `npm run check:db` sur le cluster Atlas choisi ; import/lecture privés dans le bucket R2 choisi.
- Création effective des projets Render/Vercel, confirmation de leurs URL et recette du proxy externe `/api`.
- Mesures des temps de chargement sur les instances Render/Vercel et Atlas réelles, à chaud et après mise en veille, y compris l'accès aux miniatures R2. Le benchmark local utilise une latence simulée, sans connexion aux fournisseurs.
- Recette du portail réel avec un compte central, deux administrateurs familiaux et les identifiants d’intégration de préproduction.

## Limites de cette version

Les mutations du graphe utilisent un verrou MongoDB à durée limitée. Plusieurs écritures peuvent participer à une même opération ; elles ne forment pas une transaction globale. Une panne entre deux écritures peut demander une réconciliation. Il n’existe pas non plus de transaction commune à MongoDB et au stockage des photos.

La limitation de débit est conservée en mémoire par processus API. Une installation avec plusieurs processus nécessite une stratégie coordonnée. Aucun Redis n’est requis par ce starter.

En développement via Nuxt, l’en-tête `X-Forwarded-For` ajouté par Nitro reste volontairement ignoré par Express : `TRUST_PROXY=0` évite qu’un client choisisse sa clé de limitation. Derrière le Caddy fourni, l’API n’est pas exposée directement et `TRUST_PROXY=1` déclare l’unique saut de confiance.

La création d’une famille et de l’invitation initiale emploie une compensation applicative : si l’invitation échoue, la famille nouvellement créée est retirée. Ce n’est pas une transaction MongoDB globale. Les deux anciens espaces « Famille paternelle » et « Famille maternelle » ont été retirés de la base locale de travail après vérification de leur vacuité. Ce nettoyage n’est pas appliqué automatiquement à une autre installation ancienne.

Le dessin interactif vise les arbres familiaux du MVP. Les très grands arbres et les généalogies comportant de nombreuses branches entrecroisées demandent une évolution du placement et de la navigation. L’impression, elle, découpe toute géométrie produite en autant de feuilles que nécessaire, sans prétendre résoudre ces limites de placement. Les unions inhabituelles qui empêchent un rang commun sont conservées et dessinées avec des rangs individuels.

L’envoi automatique d’e-mails et la récupération autonome de mot de passe dans le portail ne sont pas inclus. Les invitations sont à transmettre manuellement ; une commande opérateur est fournie pour réinitialiser un mot de passe. Les autres évolutions sont décrites dans [BACKLOG.md](BACKLOG.md).
