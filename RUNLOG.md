# Journal de livraison — RACINES

**Version : 0.1.0**  
**Date : 29 décembre 2026**

Ce journal consigne les travaux et résultats confirmés pour la préparation du starter. Il distingue les vérifications terminées des intégrations qui restent à exécuter.

| Étape | Travail effectué | Résultat et portée |
| --- | --- | --- |
| Structure | Monorepo Nuxt/Vue, API Express, domaine généalogique partagé et configuration d’exploitation | Sources et documentation préparées pour le starter |
| Multi-familles | Catalogue de tenants nommés, création par l’administration centrale et délégation au premier administrateur familial | Le compte central reste hors des routes familiales privées ; scénarios HTTP vérifiés avec l’adaptateur de test en mémoire |
| Généalogie de démonstration | Familles fictives Kambala et Lukusa, 24 personnes, unions, filiations et huit récits | Données et portraits entièrement fictifs ; trois générations dans chaque arbre |
| Validation du graphe, des URLs et de la configuration | Cycles, références étrangères, doublons, limites biologiques, adoption, dates, ordre des fratries, statistiques, lignée, géométrie, routes de langue et variables MongoDB | **22/22 tests réussis**, dont 3 de configuration MongoDB et 1 de canonicalisation des URLs localisées |
| Correction du dessin | Séparation des lignes de connexion de groupes parentaux distincts qui se touchaient dans l’un des arbres fictifs | Test de régression ajouté ; aucune carte ne se chevauche dans les deux exemples |
| API et confidentialité | Connexion, séparation plateforme/tenant, CSRF, filiations, invitations, publication filtrée, révocation, images et export | **24/24 tests Express/Supertest réussis** avec `RACINES_TEST_DB=memory` |
| Arbre public | Publication familiale désactivée par défaut et choix explicite des personnes visibles | Endpoint sans session testé ; lieux, biographies, récits, médias et personnes non publiées absents |
| Proxy de développement | En-tête `X-Forwarded-For` ajouté par Nitro avec `TRUST_PROXY=0` | Avertissement `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` supprimé en développement sans faire confiance à l’en-tête ; test de régression réussi |
| Tentative MongoDB 8 | Lancement d’un véritable processus MongoDB temporaire | Bloqué par une erreur de topologie CPU de l’environnement d’exécution |
| Tentative MongoDB 7 | Nouvelle tentative avec un binaire MongoDB 7 | Bloquée par une opération non autorisée sur l’hôte |
| Contrôle statique et compilation | Contrôle TypeScript et génération du frontend avec `build:live` | Réussis |
| Build Vercel | Ajout de `build:live` à `@racines/web`, délégation depuis la racine, cible Nuxt statique explicite et chemins de sortie adaptés. Les commandes Vercel retirent la variable npm `cache-dir` avant exécution. | Les commandes des deux configurations ont réussi en local avec `VERCEL=1` et `npm_config_cache_dir` injecté. Chaque sortie contient `index.html`, les ressources attendues et `demoMode:false`. Déploiement distant à vérifier. |
| Dépendances npm | Mise à jour de sharp, du serveur MongoDB de test et des dépendances indirectes. Autorisation limitée à `esbuild@0.28.2` et refus explicite du script facultatif de fsevents. | Audit complet de 15 alertes à 0, installation propre réussie et aucun script en attente. 23 tests du projet et 25 tests API en mémoire réussis. |
| Publication Sites | Publication de la démonstration en accès privé | Succès natif confirmé ; adresse indiquée ci-dessous |
| Navigateur, démonstration compilée | Ouverture de la fiche Joseph, création d’une personne temporaire et ajout du lien parental | Parcours observés dans la démonstration |
| Interface multi-familles | Console centrale, espace d’administration familiale et page publique en lecture seule | Typecheck et compilation `build:live` réussis ; recette visuelle réelle restant à effectuer |
| Recherche et lignée | Recherche par identité/lieu/année, filtres genre/décès/génération, fiche ou vue complète/ascendants/descendants, dans le privé et le public filtré | Test Chrome headless réussi : raccourci `/`, Joseph Kambala, vue ascendants à 2 cartes, largeur 390 × 844 px sans débordement et aucune erreur console |
| Déconnexion visible | Bouton textuel dans l’en-tête central et familial ; priorité au bouton sur les indicateurs secondaires en mobile | Les deux boutons sont visibles à 390 × 844 px et ramènent à l’écran de connexion ; le scénario de révocation serveur fait partie des **24/24 tests API réussis** |
| Visibilité du mot de passe | Icône œil/œil barré dans la connexion et l’acceptation d’invitation, bouton accessible et non soumis avec le formulaire | Chrome headless à 390 × 844 px : `password` → `text` au clavier, valeur conservée, retour à `password` au clic, puis champ vide et remasqué après changement de session ; aucun débordement ni erreur console en démonstration |
| Nettoyage des familles héritées | Lecture ciblée de MongoDB local, comptage des dépendances puis suppression exacte de « Famille paternelle » (`family-paternal`) et « Famille maternelle » (`family-maternal`) | 0 personne/relation/récit/média/utilisateur/invitation ; **2 familles et 2 adhésions centrales supprimées**, contrôle final : **0 restante** |
| Ordre de naissance des enfants | Tri final des composants d’une même fratrie d’après la propre naissance de chaque enfant, après le placement graphique, et même tri dans « Ses enfants » | Test avec entrées désordonnées, partenaires plus âgés et dotés de leur propre ascendance, nombres différents de descendants et naissance inconnue : aîné → cadet → benjamin → date inconnue, réussi |
| Statistiques de la famille | Six compteurs dans « Les membres » et calcul partagé limité au `familyId` courant ; genre non précisé affiché à part | Test de domaine réussi avec une fiche étrangère ignorée ; Chrome headless à 390 × 844 px : 2 colonnes, aucune erreur console ni débordement horizontal |
| Documentation Render/Vercel | Procédure Atlas, R2 privé, API Render, frontend Vercel, proxy de même origine, bootstrap, recette et dépannage | Guide Markdown et PDF de 12 pages générés ; couverture inspectée, `.env.preprod` ignoré et protégé ; aucune connexion externe ni création de service effectuée |
| Passage local vers Atlas | `docker-compose.yml` respecte désormais `MONGODB_URI`, production exige URI et nom de base explicites, valeurs modèles refusées et commande `npm run check:db` ajoutée | Syntaxe Compose validée et 3 tests de configuration réussis ; l’URI privée actuelle contient encore `<db_password>`, donc aucune connexion Atlas réussie n’est revendiquée |
| Interface multilingue | Traductions FR/EN/LN, français par défaut, préfixes d’URL privés/publics/invitations, formats de date localisés et préférence persistante | Chrome headless : `/` → `/fr`, sélection EN → `/en`, rechargement → `/en`, sélection LN → `/ln`, puis ouverture directe d’une page publique LN traduite ; à 390 × 844 px, passage FR → EN au clavier, focus conservé et aucune largeur excédentaire ; données métier laissées dans leur stockage unique |
| Grand écran de l’arbre | Contrôle FR/EN/LN dans le pied de l’arbre, API plein écran avec repli couvrant la fenêtre, zoom/déplacement conservés, libellé et `aria-pressed` réactifs, sortie par le bouton ou `Échap` | Chrome headless : activation avec `Entrée`, panneau de **1440 × 900 px**, repli mobile de **390 × 844 px** avec zone d’arbre de 707 px de haut, puis fermeture par `Échap` ; l’API native a été refusée par l’environnement headless et le repli prévu a donc été exercé |
| Impression PDF de l’arbre | Aperçu premium distinct, cartes et connecteurs vectoriels, feuilles A4 paysage numérotées, chevauchement empêchant la coupe des cartes, commandes imprimer/fermer et traductions FR/EN/LN | Chrome headless : arbre Kambala réparti sur **2 feuilles**, 20 occurrences de cartes pour 14 membres uniques à cause du recouvrement, **0 carte tronquée**, 0 image matricielle ; PDF réel de **314 873 octets**, en-tête `%PDF` et exactement 2 pages ; bouton focalisé puis activé avec `Entrée` à 390 × 844 px |
| Optimisation du chargement | Endpoint de démarrage autorisé, chargement différé par rubrique, lecture parallèle MongoDB, requêtes groupées du catalogue central, calcul partagé du graphe, modules différés, miniatures WebP privées et cache des ressources Nuxt versionnées | Chromium sur le build réel et une API Express avec base en mémoire et 120 ms simulés par appel : 7 → 1 requêtes et médiane 418 → 176 ms sur trois chargements de 14 cartes. Navigation clavier à 390 × 844 px : 1 appel récits, 1 galerie, 2 administration, 0 annuaire ou arbre. Page publique et centrale : 1 appel chacune. Révocation observée avec effacement des données et nouvelle requête de démarrage. Planche fictive 2 547 884 → 206 192 octets. 25/25 tests API, dont contrôle des miniatures, de leur suppression et du refus d'accès étranger. Connexions de production non mesurées. |
| Serveur local actif | Trois requêtes HTTP en lecture seule, à travers Nuxt sur le port 3000 | `/fr` 200 en 12 ms ; `/api/health` 200 en 104 ms ; `/api/workspace` anonyme 401 en 6 ms. Aucun compte réel utilisé. |
| Dernière compilation de démonstration | Génération de l’aperçu statique avec la retouche du repère fondateur | Réussie |
| Affichage mobile final | Observation dans une iframe de 390 × 844 px | Zoom initial de 100 %, carte du fondateur lisible, menu ouvrable et refermable ; aucun débordement horizontal de la page |
| Contrôle de largeur mobile | Largeur du document et largeur défilable de 375 px dans l’iframe de 390 px | Égalité vérifiée ; les 15 px restants correspondent à la barre de défilement. Ce contrôle ne constitue pas une recette sur appareil physique |

## Vérifications du 29 décembre 2026

| Parcours | Résultat observé |
| --- | --- |
| Tests automatisés | `npm test` 23/23, `npm run test:api:memory` 29/29, `npm run typecheck` et `npm run build:live` réussis. |
| Lien public | Chromium à 390 × 844 px. Activation depuis l’arbre, sélection de deux personnes, copie vers un presse-papiers simulé et réouverture depuis Administration. Après suppression des cookies, deux fiches visibles en FR, EN et LN. Après désactivation à 1440 × 900 px, la nouvelle visite affiche l’indisponibilité. |
| Correction des liens | Édition au clavier de la filiation et du statut d’une union depuis une fiche. Rejet d’une inversion biologique incohérente. Tests HTTP des droits, du retrait d’accès, de l’isolation, des doublons, des cycles et des dates. |
| Impression | Aperçu intégré ouvert au clavier sur mobile et depuis le grand écran sur ordinateur. Contrôle de la commande d’impression de l’iframe et du zoom. Chrome a généré un PDF à partir du même document avec `Page.printToPDF`. Deux pages A4 paysage, 14 personnes distinctes, aucune carte tronquée, aucune image matricielle, 201 960 octets. |
| Chargement local | Trois essais par version avec API Express en mémoire et 150 ms de délai par requête. Connexion jusqu’aux 14 cartes en 438, 386 et 386 ms avant, puis 237, 233 et 237 ms après. Un seul appel de connexion au lieu de deux. Arbre public en 274, 193 et 179 ms avant, puis 212, 176 et 179 ms après. |
| Préproduction existante | Contrôle anonyme de `/fr` (200, 489 ms), de la route publique de test (200, 391 ms), de `/api/health` (200, 631 ms) et de l’API publique pour un arbre inexistant (404, 916 ms). Ces mesures ponctuelles portent sur la version déjà en ligne. |

Les modifications du 29 décembre ont été vérifiées localement. Le déploiement de cette version, l’authentification en préproduction, la persistance Atlas, les fichiers R2 et les dialogues d’impression de Safari et Firefox restent à vérifier.

## Placement des branches et impression adaptative du 29 décembre 2026

Le moteur commun à l’écran et au PDF regroupe les enfants selon les parents déclarés. Les générations conservent leur ordre de naissance. Le test avec deux fratries de cinq et six enfants vérifie les 18 relations et le placement des deux parents au-dessus de leurs enfants.

Les 24 tests du projet, le contrôle TypeScript et la compilation `build:live` ont réussi. Sur Chromium à 1440 × 900 px, le menu des branches a permis de passer de 19 à 10 personnes puis de retrouver les 19 fiches. À 390 × 844 px, l’aperçu et les changements de feuille ont été vérifiés au clavier en français, anglais et lingala.

Les PDF A4 paysage des arbres fictifs de 8, 14, 19 et 255 personnes occupent respectivement 1, 2, 4 et 51 pages, plan compris. Aucun chevauchement de fiches, aucune fiche coupée ou répétée et aucune image matricielle. Les 21 destinations du PDF de 19 personnes et les 286 destinations de celui de 255 personnes ont été vérifiées dans les fichiers. Les essais complémentaires incluent une lignée de 33 générations, une fratrie de 35 enfants et une fiche avec 160 caractères.

La copie locale du PDF fourni regroupe les huit fiches et les sept traits sur une feuille. Les quatre noms abrégés dans le fichier source ont conservé leur texte d’origine. La nouvelle version du frontend reste à déployer. Les tests ont utilisé des données fictives locales, sans connexion à Atlas ou R2.

## Adaptation aux écrans du 29 décembre 2026

Le panneau de l’arbre adapte ses commandes à la largeur disponible. Sur les petits écrans, les sélecteurs de branches et de générations restent visibles. En paysage, l’en-tête et les commandes occupent moins de hauteur. Le menu familial mobile reçoit le focus à l’ouverture et le restitue à la fermeture.

Chromium a été testé avec des réponses API fictives aux dimensions 320 × 568, 360 × 640, 390 × 844, 568 × 320, 844 × 390, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900 et 1920 × 1080. Les contrôles de largeur ont réussi pour la connexion, les sections familiales, le partage, les fiches, les formulaires, les administrations et les arbres public et privé. L’arbre public a été vérifié en français, anglais et lingala. Le zoom à deux doigts est passé de 100 à 149 %, puis la touche `−` l’a ramené à 139 %. La fiche d’origine est restée entièrement visible après recentrage et redimensionnement.

Les 24 tests du projet, le contrôle TypeScript et la compilation `build:live` passent. Les tests tactiles utilisent l’émulation de Chromium. Les appareils physiques, Safari et Firefox restent à vérifier. Aucune connexion à Atlas ou R2 et aucun déploiement pendant cette intervention.

## Publication privée

URL retournée lors du succès de publication :

[https://racines-maison-famille-alex.simisinta-officiel.chatgpt.site](https://racines-maison-famille-alex.simisinta-officiel.chatgpt.site)

L’ouverture dans le navigateur a montré la barrière d’authentification de l’hébergement privé. La session de vérification n’étant pas connectée, aucun parcours après authentification sur cette URL n’est revendiqué. La recette de l’interface a porté sur la démonstration compilée accessible dans l’environnement de travail.

## Actions non exécutées à cette livraison

Le démarrage Docker complet, les tests avec persistance MongoDB réelle, la connexion Atlas authentifiée et les opérations sur un bucket R2 réel n’ont pas été exécutés. La tentative Atlas s’est arrêtée sur le marqueur privé `<db_password>` encore non remplacé. Le workflow CI avec service MongoDB est configuré mais n’a pas été lancé pendant cette livraison.

Les tests de l’API n’emploient jamais silencieusement le double de base en mémoire : ce mode est choisi explicitement par `RACINES_TEST_DB=memory`. Il permet de contrôler le comportement HTTP et les règles applicatives sans présenter la persistance MongoDB comme validée.

Les limites d’exploitation — écritures multiples non transactionnelles, verrou temporaire des mutations, limitation de débit par processus, très grands arbres, absence d’e-mails automatiques et de récupération autonome du mot de passe — figurent dans [STATE.md](STATE.md) et [docs/VALIDATION.md](docs/VALIDATION.md).
