# État du projet — RACINES

**Version : 0.1.0**  
**Date du constat : 30 décembre 2026**
**État : socle multi-familles compilé et testé localement. La préproduction répond aux requêtes anonymes de contrôle.**

## Périmètre livré

Le portail gère un nombre ouvert de familles nommées. Le super-administrateur crée chaque tenant et invite son premier administrateur familial, sans obtenir d’accès automatique à son arbre privé. Chaque administrateur familial gère ensuite les comptes, rôles, fiches, unions, filiations, récits et photos de sa famille. Les rôles administrateur, contributeur et lecteur sont vérifiés par l’API.

Le frontend utilise Nuxt/Vue et Tailwind ; l’API utilise Node.js/Express et le pilote MongoDB. Le dépôt fournit la configuration MongoDB locale avec Docker, les paramètres de préproduction Atlas, ainsi que le stockage privé des images en local ou sur Cloudflare R2. Les identifiants réels sont à fournir dans l’environnement de déploiement.

La publication d’un arbre est désactivée par défaut. Dans **Lien public**, un administrateur familial peut sélectionner les personnes visibles, publier, copier l’adresse complète `/fr/public/:slug` ou désactiver le lien. La réponse publique exclut les lieux, biographies, récits et médias privés. La démonstration contient **24 personnes fictives** réparties entre les familles Kambala et Lukusa.

La fiche d’une personne permet aux administrateurs et contributeurs de corriger une filiation ou une union avec le crayon de la relation. Le formulaire « Tisser un lien familial » filtre rapidement « Personne à relier » par nom, sans distinction de casse ni d’accents. Le serveur contrôle les personnes, le rôle et le graphe avant de mettre à jour le lien existant.

Les espaces privé et public proposent une recherche par identité, lieu ou année, des filtres par genre, décès renseigné et génération, puis une vue centrée sur la lignée complète, les ascendants ou les descendants de la personne choisie. La recherche privée reste locale au tenant déjà autorisé ; la recherche publique ne reçoit que les fiches explicitement publiées.

L’arbre privé comme l’arbre public disposent d’un mode grand écran. Le contrôle reste disponible avec le zoom et le recentrage, utilise l’API plein écran lorsqu’elle est autorisée et une vue fixe couvrant la fenêtre dans le cas contraire. La touche `Échap` restaure la page.

Les arbres privés et publics regroupent les enfants par parents et distinguent les branches par la couleur des traits. Le menu **Toutes les branches** permet d’isoler les descendants d’un parent. Les grands arbres s’ouvrent à 90 % sur ordinateur et à 100 % sur mobile.

Les fiches de l’arbre portent un repère textuel et coloré pour le genre, la lignée directe et les partenaires hors lignée. Quand la personne choisie comme origine n’a pas de parents connus, elle est seule sur la première rangée. Ses partenaires sont alignés juste dessous. La même structure s’applique à chaque membre de lignée qui a une union : son ou ses partenaires sont sur la rangée suivante, puis chaque groupe d’enfants se poursuit sous ses propres parents. La rangée d’un enfant commence sous toutes les fiches du composant de chacun de ses parents, partenaires compris, même si un seul parent est renseigné ; l’enfant ne se retrouve donc pas à côté ou superposé au partenaire de son parent. Les groupes gardent au minimum 160 px entre eux et les fiches 72 px. Une passe finale contrôle toutes les fiches aux hauteurs qui se chevauchent et maintient 72 px d’écart horizontal, y compris entre des branches différentes. Pour un enfant à deux parents, la mère déclarée porte l’unique descente visuelle ; sans mère, elle part du parent de lignée avec son ancrage de branche hérité. Les autres relations parentales restent enregistrées. La filiation prend la couleur propre à l’union déclarée entre ses deux parents ; chaque union des générations suivantes reçoit une couleur distincte et la transmet à ses enfants. Sans union parentale déclarée, aucune couleur de compagnon n’est attribuée. Les traits de filiation font 4 px, les unions 3,5 px, et leur épaisseur demeure stable au zoom et dans l’impression. Les partenaires hors lignée qui n’ont pas d’ancrage de lignée conservent leur décalage visuel de 48 px et n’affichent pas de numéro de génération. Un contour discontinu et une étiquette les distinguent sans s’appuyer uniquement sur la couleur. La légende accessible associe les couleurs aux unions et lignées, et décrit les genres, les filiations et les statuts d’union.

La présentation est un lien autonome entre deux femmes partenaires directes de la racine. Elle se saisit depuis la fiche de la femme présentée, dans « Présentation au patriarche » ; la liste propose uniquement les autres femmes de la racine qui n’ont aucun enfant explicite enregistré. La racine, les partenaires de descendants et la personne présentée sont exclus. Cette relation ne passe pas par « Personne à relier », ne crée ni union ni filiation, et peut être modifiée ou retirée depuis cette fiche. L’API vérifie le genre, le rôle, la famille, l’appartenance directe à la racine et l’absence d’enfant enregistré chez la présentatrice. L’affichage public ne conserve la présentation que lorsque la racine, les deux femmes et les unions avec la racine sont publiés.

La gémellité est enregistrée comme une association explicite entre deux personnes. Elle n’est jamais inférée d’une date, d’une mère ou d’un parent commun. Les deux cartes portent le repère `×2`, et la relation est décrite dans le profil, la légende et le PDF. Elle ne change pas les filiations ni le placement. Les contributeurs et administrateurs peuvent l’ajouter ou la retirer ; l’API vérifie les rôles et l’appartenance des deux personnes à la même famille. La page publique ne transmet le lien que si les deux fiches sont publiées.

Les sélecteurs de branches et de générations restent visibles sur les petits écrans. L’arbre accepte le zoom à deux doigts et au clavier. Les contrôles s’adaptent à la largeur du panneau, y compris en grand écran. Le menu familial mobile se ferme avec `Échap` et restitue le focus au bouton d’ouverture.

Les deux arbres disposent d’un aperçu A4 paysage intégré avec zoom et navigation entre feuilles. Chaque personne figure une seule fois. Les renvois indiquent les pages des proches. Les textes, cartes et connecteurs restent vectoriels. Une page de légende imprimable décrit les genres, la lignée, les types de filiation et les unions numérotées. Les portraits privés restent dans l’espace familial.

L’interface est disponible en français, anglais et lingala, avec le français par défaut. Les URLs privées, publiques et d’invitation portent `/fr`, `/en` ou `/ln`. La préférence est conservée dans le navigateur ; les données familiales restent des documents MongoDB uniques, indépendants de la langue d’affichage.

Le chargement d’une session existante passe par `/api/workspace`. La connexion et l’acceptation d’une invitation peuvent désormais inclure l’espace autorisé dans leur réponse. La page publique charge simultanément ses composants et les données publiées. Les autres rubriques sont chargées à la demande. Les ressources Nuxt versionnées sont mises en cache par Caddy et Vercel. L’API conserve `no-store`.

## Vérifications confirmées

| Vérification | État au 30 décembre 2026 |
| --- | --- |
| Règles, placement, ordre des fratries, statistiques, lignée, présentations autonomes, gémellité explicite, URLs et configuration | **36 tests sur 36 réussis**, dont présentatrice distincte de la racine et de la partenaire présentée, refus des personnes hors des partenaires directs de la racine, gémellité explicite et absence de chevauchement sur un arbre synthétique de 76 personnes |
| Routes, séparation plateforme/familles, publication, modification des liens, présentations autonomes, gémellité, miniatures et proxy Express/Supertest | **32 tests sur 32 réussis** avec `RACINES_TEST_DB=memory` (adaptateur mémoire ; persistance MongoDB réelle non testée) |
| Partage et édition sur mobile | Chromium à 390 × 844 px. Sélection et copie du lien, consultation anonyme de 2 fiches, FR/EN/LN, correction d’une filiation et d’une union, rejet d’une inversion incompatible. Désactivation confirmée sur ordinateur. |
| Connexion et premier affichage de 14 personnes | Médiane de 3 essais sur chaque version dans Chromium avec 150 ms de latence simulée par requête API. **386 → 237 ms**, 2 → 1 requête après soumission. Page publique **193 → 179 ms**, 1 requête. |
| Préproduction existante | `/fr`, une route publique de test et `/api/health` répondent 200. Un arbre inexistant répond 404 via l’API. Les modifications du 29 décembre sont locales. |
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
| Organigramme depuis l’origine | Fondateur seul en haut ; chaque membre de lignée au-dessus de ses partenaires, enfants sous leur groupe parental propre ; trois générations, partenaires multiples et absence de chevauchement couverts par `npm test` |
| Statistiques familiales | Total, hommes, femmes, autres, vivants et décédés affichés dans « Les membres » ; genres non précisés signalés séparément et isolation par famille testée |
| Préproduction Render/Vercel | Guide source et PDF de 12 pages générés ; proxy Vercel `/api` et générateur privé `.env.preprod` préparés, sans connexion réelle aux fournisseurs |
| Configuration Atlas locale | URI `mongodb+srv` détectée ; Compose corrigé pour la respecter et contrôle des valeurs modèles ajouté. La connexion n’est pas encore validable car `<db_password>` est toujours présent dans le fichier privé |
| Interface multilingue | Chrome headless : français initial, passages EN/LN, URLs et attribut `lang` mis à jour, préférence conservée après rechargement et page publique LN directe traduite ; sélecteur utilisé au clavier à 390 × 844 px sans débordement |
| Grand écran de l’arbre | Chrome headless : ouverture avec `Entrée` à **1440 × 900 px**, panneau couvrant la fenêtre, état accessible mis à jour ; vue de secours également contrôlée à **390 × 844 px** et fermeture avec `Échap` |
| Impression PDF de l’arbre | Chromium, aperçu au clavier à 390 × 844 px. Arbres fictifs de 8, 19 et 255 personnes sur respectivement 1, 4 et 51 pages A4 paysage, plan compris. Aucune fiche coupée ou répétée et aucune image matricielle. |
| Lecture des branches | Chromium à 1440 × 900 px. Fiches de 162 px de large à 90 %. Sélection d’une branche de 10 personnes puis retour aux 19 personnes. |
| Adaptation aux écrans | Dix dimensions de 320 × 568 à 1920 × 1080 dans Chromium. Navigation et formulaires, filtres, partage, administration et arbres sans débordement horizontal de page. Zoom tactile, clavier, sortie du menu avec `Échap` et recentrage contrôlés. |
| Repères visuels de l’arbre | Genres identifiés par couleur et étiquette textuelle ; partenaires à bordure discontinue dans leur génération ; légende ouvrable au clavier. L’aperçu PDF contient une légende imprimable. Contrôle Chromium antérieur à 1440 × 900 px et 390 × 844 px, sans débordement horizontal mobile. |
| Rapidité du chargement | Chromium, compilation réelle et API Express sur base de test en mémoire avec délai de 120 ms par requête : **7 → 1** appels au démarrage, médiane de 3 chargements **418 → 176 ms** pour 14 membres. Navigation clavier à 390 × 844 px : récits 1 appel, galerie 1, administration 2, annuaire/arbre 0. Arbre public et catalogue central : 1 appel chacun. Accès révoqué : données effacées et nouvel état vérifié. Miniatures 640 px et compatibilité des anciennes photos vérifiées par les tests API. |
| Serveur de développement local | Au contrôle du 30 décembre, `localhost:3000` refusait la connexion ; aucune vérification visuelle navigateur de cette modification n’est revendiquée. |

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
- Déploiement de la version du 29 décembre sur Render et Vercel et recette authentifiée du proxy externe `/api`.
- Mesures des temps de chargement sur les instances Render/Vercel et Atlas réelles, à chaud et après mise en veille, y compris l'accès aux miniatures R2. Le benchmark local utilise une latence simulée, sans connexion aux fournisseurs.
- Recette du portail réel avec un compte central, deux administrateurs familiaux et les identifiants d’intégration de préproduction.

## Limites de cette version

Les mutations du graphe utilisent un verrou MongoDB à durée limitée. Plusieurs écritures peuvent participer à une même opération ; elles ne forment pas une transaction globale. Une panne entre deux écritures peut demander une réconciliation. Il n’existe pas non plus de transaction commune à MongoDB et au stockage des photos.

La limitation de débit est conservée en mémoire par processus API. Une installation avec plusieurs processus nécessite une stratégie coordonnée. Aucun Redis n’est requis par ce starter.

En développement via Nuxt, l’en-tête `X-Forwarded-For` ajouté par Nitro reste volontairement ignoré par Express : `TRUST_PROXY=0` évite qu’un client choisisse sa clé de limitation. Derrière le Caddy fourni, l’API n’est pas exposée directement et `TRUST_PROXY=1` déclare l’unique saut de confiance.

La création d’une famille et de l’invitation initiale emploie une compensation applicative : si l’invitation échoue, la famille nouvellement créée est retirée. Ce n’est pas une transaction MongoDB globale. Les deux anciens espaces « Famille paternelle » et « Famille maternelle » ont été retirés de la base locale de travail après vérification de leur vacuité. Ce nettoyage n’est pas appliqué automatiquement à une autre installation ancienne.

Le dessin interactif vise les arbres familiaux du MVP. Les très grands arbres et les généalogies comportant de nombreuses branches entrecroisées demandent une évolution du placement et de la navigation. L’impression, elle, découpe toute géométrie produite en autant de feuilles que nécessaire, sans prétendre résoudre ces limites de placement. Les unions inhabituelles qui empêchent un rang commun sont conservées et dessinées avec des rangs individuels.

L’envoi automatique d’e-mails et la récupération autonome de mot de passe dans le portail ne sont pas inclus. Les invitations sont à transmettre manuellement ; une commande opérateur est fournie pour réinitialiser un mot de passe. Les autres évolutions sont décrites dans [BACKLOG.md](BACKLOG.md).
