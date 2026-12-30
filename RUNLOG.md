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

## Repères de l’arbre et unions explicites — 30 décembre 2026

Les fiches utilisent des couleurs distinctes pour homme, femme, autre et genre non précisé, avec l’étiquette de genre affichée dans chaque carte et reprise dans la légende. La lignée directe est distinguée des partenaires par le texte, une bordure continue ou discontinue et une teinte séparée. Les partenaires gardent leur génération logique pour le placement des descendants et les filtres, mais leurs cartes sont décalées de 48 px vers le bas à côté du membre de lignée et n’affichent pas de numéro G. L’union elle-même reçoit un numéro et une couleur/motif stable dans le dessin ; la légende associe numéro, personnes, type et statut.

Le modèle accepte une union suppléante avec une personne présentatrice déjà liée à l’un des deux partenaires par une autre union de la même famille. Cette relation est étiquetée dans l’arbre et le profil ; elle ne crée pas de parenté. La validation rejette une personne présentatrice absente, étrangère à la famille ou participant directement à la nouvelle union. L’affichage public masque le rôle et l’identité de présentation quand la personne n’est pas publiée. Le formulaire n’infère aucun parent à partir de l’union.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **25/25**. Génération logique conservée, carte partenaire décalée de 48 px, filiation explicite uniquement, unions colorées ; U en détails. |
| API | `npm run test:api:memory` : **30/30** réussis, incluant création/modification d’une union suppléante et rejet de la personne présentatrice invalide. Test HTTP en mémoire ; MongoDB persistant non exercé. |
| Frontend | Démo statique générée après le décalage ; `vue-tsc --noEmit -p apps/web/tsconfig.json` réussi. `npm run typecheck` Nuxt bloqué par `ENOSPC` dans `.nuxt` ; `build:live` non relancé. |
| Clavier, mobile et PDF | Chromium avait vérifié avant le décalage la légende clavier, les partenaires, le mobile 390 × 844 px sans débordement et le PDF paysage. Le décalage final est couvert par test domaine ; Chromium n’a pas été relancé, faute d’espace disque Nuxt. |
| Modifications externes | Aucun déploiement et aucune connexion à Atlas ou R2. |

Les documents `STATE.md` et `BACKLOG.md` reflètent désormais ces capacités et ces résultats. Le détail des validations historiques reste ci-dessus ; le rapport le plus récent remplace les anciennes références 24 tests de domaine et 29 tests API.

## Hiérarchie de l’organigramme familial — 30 décembre 2026

La personne d’origine sans parents connus occupe seule la première rangée. Les partenaires du groupe d’origine sont rangés juste en dessous et chacun ancre visuellement sa branche d’enfants : un enfant n’est plus placé à mi-chemin entre une mère et un père éloignés. Les filiations exactes par identifiant restent tracées jusqu’à chaque enfant, y compris le lien vers l’autre parent. Les branches et générations suivantes sont placées sous ces groupes, avec l’ordre de naissance des fratries conservé. Les liens d’union ne créent toujours aucun lien de parenté.

Le test domaine vérifie un fondateur avec deux partenaires, deux groupes d’enfants, une union chez l’un des enfants et une génération suivante. Il vérifie que le fondateur est seul en haut, que les partenaires puis les enfants et petits-enfants occupent les rangées prévues, que chaque groupe reste près de sa mère/partenaire d’ancrage, que les arêtes de l’autre parent gardent leur source déclarée et qu’aucune carte ne se chevauche. Un second cas vérifie qu’avec une seule partenaire alignée sous le fondateur, son trait parental contourne sa fiche au lieu de la traverser.

| Vérification | Résultat observé |
| --- | --- |
| Domaine, configuration, URLs et compilation de configuration | `npm test` : **27/27 réussis**. |
| API et MongoDB | Aucun changement API ; test API non relancé. Docker a refusé l’accès à son socket et aucun serveur local ne répondait ; les données de famille réelles n’ont pas été consultées ni modifiées. |
| Frontend | `vue-tsc --noEmit -p apps/web/tsconfig.json` réussi. |
| Interface, PDF et appareils | Le moteur commun écran/PDF est couvert par le test domaine ; aperçu navigateur, impression et appareils physiques non relancés pendant cette modification. |
| Déploiement | Aucun déploiement effectué. |

## Couleurs et épaisseur des liens à toutes les générations — 30 décembre 2026

Les enfants et générations suivantes sont désormais positionnés sous le parent de lignée de leur groupe, même lorsqu’un autre parent est plus éloigné sur le plan. Les deux filiations enregistrées restent visibles jusqu’à l’enfant. La couleur de l’union du fondateur suit sa branche de filiation jusqu’aux descendants ; une union propre à un descendant reçoit une couleur distincte de sa branche héritée. La légende à l’écran et dans le PDF explique cette continuité. Les traits sont plus épais et leur épaisseur ne diminue pas avec le zoom.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **27/27 réussis**, y compris l’alignement des enfants, petits-enfants et arrière-petits-enfants, la couleur commune aux deux filiations de chaque génération et la distinction des unions propres aux descendants. |
| TypeScript frontend | `vue-tsc --noEmit -p apps/web/tsconfig.json` réussi après les changements du composant, des types et de l’impression. |
| Compilation frontend | `npm run build:live` réussi ; Nuxt a émis un avertissement non bloquant `NUXT_B2010` sur les métadonnées statiques du plugin composants. |
| Affichage et impression | Les deux rendus consomment les mêmes arêtes colorées ; l’aperçu navigateur et l’impression matérielle n’ont pas été relancés. Le serveur local refusait la connexion lors du dernier contrôle. |
| Famille réelle et déploiement | Aucune donnée familiale réelle modifiée ; aucun déploiement effectué. |

## Un connecteur de filiation pour les deux parents — 30 décembre 2026

Chaque membre de lignée qui a des enfants sert d’ancre à sa propre branche, sans couper cette branche du reste de l’arbre. Lorsqu’un enfant a plusieurs parents enregistrés du même type de filiation, les deux IDs parentaux restent présents dans le modèle, mais le dessin utilise un seul connecteur partagé vers l’enfant. Si les parents ont une union enregistrée, le trait descend de l’ancre de lignée et l’union visible relie les deux parents ; sans union, un embranchement commun les relie au même trait descendant. Aucune union ni filiation n’est ajoutée aux données.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **28/28 réussis**, dont deux parents sans union rendus par un connecteur commun, le maintien des deux relations explicites, une seule descente par enfant et les branches jusqu’aux arrière-petits-enfants. |
| Frontend/PDF | `vue-tsc --noEmit -p apps/web/tsconfig.json` réussi. `npm run build:live` réussi ; les feuilles PDF gardent des renvois individuels quand les parents ne tiennent pas sur la même page. Nuxt affiche un avertissement non bloquant `NUXT_B2010` sur les métadonnées du plugin composants. |
| Famille réelle et déploiement | Aucun enregistrement réel modifié ; aucun déploiement effectué. |

## Descente unique depuis la mère et ordre de naissance — 30 décembre 2026

Pour un enfant dont les deux parents sont déclarés, une seule arête porte maintenant la descente visuelle. Elle part de la mère quand une personne de genre féminin est identifiée parmi les parents ; en son absence, elle part du parent de lignée et préserve la couleur de branche héritée. Les deux liens parent-enfant d’origine restent dans le modèle et l’union conserve son trait distinct. L’ordre des fratries demeure du plus âgé au plus jeune selon la date de naissance de chaque enfant ; les dates absentes restent après les dates connues.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **29/29 réussis**, dont les cas mère présente, mère absente, un connecteur unique, la couleur de branche et le tri par date de naissance. |
| Famille réelle et déploiement | Aucune donnée familiale réelle consultée ou modifiée ; aucun déploiement effectué. |

## Une rangée de partenaires pour chaque membre de lignée — 30 décembre 2026

Le placement en deux rangées du patriarche et de ses partenaires s’applique maintenant aux membres de lignée des générations suivantes. Le membre de lignée reste au-dessus de son ou ses partenaires ; les enfants sont placés sous le parent d’ancrage du groupe enregistré. Plusieurs partenaires conservent des branches d’enfants séparées, et les traits d’union relient les fiches placées sur des rangées différentes. Les filiations restent les relations explicites fournies par la famille.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **30/30 réussis**, avec l’origine, les partenaires de descendants, plusieurs partenaires, les enfants associés à la bonne branche, le connecteur unique et l’absence de chevauchement. |
| Famille réelle et déploiement | Aucune donnée familiale réelle modifiée ; aucun déploiement effectué. |

## Espacement adaptatif des branches — 30 décembre 2026

Le canevas réserve maintenant la largeur des sous-arbres avant le placement : 48 px au minimum entre fiches et 112 px entre groupes de frères et sœurs. Les rangées de partenaires gagnent de la hauteur quand il faut router plus d’unions, et les zones disjointes issues du patriarche reçoivent un fond teinté discret. Le canevas s’étend au lieu de réduire les cartes pour faire tenir tout l’arbre dans la fenêtre ; le zoom de synthèse reste une vue d’ensemble.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **31/31 réussis**, y compris un arbre synthétique de 76 personnes, six branches d’origine, 23 couples descendants et aucun chevauchement de fiches ; l’espace d’une branche à l’autre est aussi vérifié. |
| Frontend | `vue-tsc --noEmit -p apps/web/tsconfig.json` réussi. `npm run build:live` réussi en 4,6 s ; l’avertissement Nuxt `NUXT_B2010` sur les métadonnées statiques demeure non bloquant. `git diff --check` réussi. |
| Limite de volume | Le rendu simultané d’un million de fiches n’est pas garanti ni testé. Une telle échelle demande un rendu virtualisé ou le chargement des sous-arbres à la demande. |
| Famille réelle et déploiement | Aucune donnée familiale réelle modifiée ; aucun déploiement effectué. |

## Épaisseur et couleur des liens de lignée — 30 décembre 2026

Les filiations utilisent un trait de 4 px et les unions un trait de 3,5 px à l’écran comme dans le PDF. Chaque branche issue de l’origine garde une couleur stable sur ses descendants. Les enfants qui n’ont pas d’union enregistrée reçoivent aussi une couleur dédiée, propagée à leur descendance. La légende de l’arbre et celle du PDF relient les couleurs aux partenaires ou aux premiers descendants concernés. Un test couvre deux lignées sans union et vérifie que les couleurs restent distinctes jusqu’aux petits-enfants.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **32/32 réussis**, dont le test de couleurs distinctes transmises dans les lignées sans union. |
| Frontend | `vue-tsc --noEmit -p apps/web/tsconfig.json` réussi. `npm run build:live` réussi en **5,69 s** ; avertissement Nuxt non bloquant `NUXT_B2010` sur les métadonnées statiques. `git diff --check` réussi. |
| Famille réelle et déploiement | Aucune donnée familiale réelle consultée ou modifiée ; aucun déploiement effectué. |

## Espacement par groupe parental et couleur par union — 30 décembre 2026

Les espaces réservés passent à 72 px entre fiches et 160 px entre groupes de frères et sœurs. Les couleurs sont maintenant uniques par union dans l’arbre. La filiation d’un enfant prend la couleur de l’union seulement si les deux parents de cette filiation appartiennent explicitement à cette union ; une union descendant reçoit sa propre couleur pour sa branche. Sans union parentale correspondante, aucune couleur de compagnon n’est ajoutée. La légende de l’arbre et celle du PDF répertorient les couleurs des unions.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **32/32 réussis**, avec les couleurs d’unions distinctes à chaque génération, la couleur héritée sans nouvelle union et l’espacement supérieur à 150 px entre deux branches du scénario synthétique de 76 personnes. |
| Frontend | `vue-tsc --noEmit -p apps/web/tsconfig.json` réussi. `npm run build:live` réussi en **5,51 s** ; avertissement Nuxt non bloquant `NUXT_B2010` sur les métadonnées statiques. `git diff --check` réussi. |
| Volume extrême et déploiement | L’affichage simultané d’un million de fiches n’est pas pris en charge ni validé ; cela requiert un rendu virtualisé ou un chargement des sous-arbres à la demande. Aucune donnée réelle consultée ou modifiée, aucun déploiement effectué. |

## Rangée réservée aux partenaires avant les enfants — 30 décembre 2026

La capture montrait deux fiches collées parce qu’un descendant lié à un seul parent pouvait être placé à la même hauteur que le partenaire de ce parent. Le calcul vertical tient maintenant compte de toutes les personnes du composant parental avant de placer un enfant. La correction s’applique aussi aux générations suivantes et conserve les filiations réellement enregistrées.

Une seconde passe regroupe les fiches dont les rectangles se recouvrent verticalement, puis impose au moins 72 px entre elles. Elle couvre aussi les recouvrements entre branches et générations visuelles distinctes, après le placement familial principal. Le test synthétique de 76 personnes vérifie cette marge pour toutes les paires de fiches à hauteur commune.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **33/33 réussis**. Les tests couvrent le parent avec partenaire, l’enfant relié à un seul parent, le descendant du parent avec partenaire et une marge de 72 px entre les fiches susceptibles de se chevaucher dans l’arbre synthétique de 76 personnes. |
| Famille réelle et déploiement | Aucune donnée familiale réelle consultée ou modifiée ; aucun déploiement effectué. |

## Flèche de présentation des partenaires suppléantes — 30 décembre 2026

La carte de chaque partenaire présentée par une compagne du patriarche indique maintenant « Présentée par [nom] » avec une flèche directionnelle. La présentatrice et la suppléante sont regroupées côte à côte dans la rangée sous l’origine, même si la suppléante a une branche de descendants plus large. La largeur réservée aux sous-arbres n’est pas réduite. La légende dans l’arbre et le PDF expliquent explicitement que la flèche représente une présentation au sein de l’union, pas une filiation. Le détail de chaque relation reste également consultable dans la légende textuelle. Deux présentations issues de deux compagnes différentes sont couvertes par le test ; chaque flèche cible la bonne personne et aucune filiation n’est ajoutée.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **33/33 réussis**, dont les deux présentations suppléantes adjacentes à leur présentatrice et l’absence de filiation implicite. |
| Frontend | `npm run typecheck` réussi. `npm run build:live` réussi en **7,01 s** ; l’avertissement Nuxt `NUXT_B2010` sur les métadonnées statiques demeure non bloquant. `git diff --check` réussi. |
| Recette navigateur | Non effectuée dans cette passe : aucun navigateur local pilotable n’était disponible. |
| Famille réelle et déploiement | Aucune donnée familiale réelle consultée ou modifiée ; aucun déploiement effectué. |

## Repère explicite des jumeaux et jumelles — 30 décembre 2026

La famille peut déclarer une paire depuis la fiche de l’un des enfants : **Ses jumeaux / jumelles** → **+** → choisir l’autre personne → **Enregistrer le lien**. Les deux cartes affichent `×2`; les noms apparaissent dans les descriptions accessibles, la légende de l’arbre et l’impression PDF. L’association est symétrique et modifiable depuis l’une ou l’autre fiche. Elle ne crée ni ne change de filiation et ne dépend pas des dates, de la mère ou d’un parent commun. La page publique reçoit l’association uniquement si les deux personnes sont publiées.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **34/34 réussis**. La gémellité requiert une paire explicite, fonctionne avec des mères différentes, et n’altère ni les arêtes parent-enfant ni les coordonnées des fiches. Les paires inversées, personnes identiques et références inter-familles sont refusées. |
| API | `npm run test:api:memory` : **31/31 réussis**. Création/suppression limitée au rôle éditeur, rejet des liens dupliqués et des références inter-familles ; l’arbre public ne renvoie la paire que lorsque les deux fiches sont visibles. Le test utilise le double en mémoire, pas un MongoDB de production. |
| Frontend | `npm run typecheck` réussi. `npm run build:live` réussi en 3,82 s ; Nuxt a signalé l’avertissement existant `NUXT_B2010` sur les métadonnées du plugin composants et un avertissement `css.devSourcemap` déprécié. `git diff --check` réussi. |
| Recette navigateur | Non effectuée dans cette passe. Le formulaire, les cartes, la légende et l’impression compilent ; le parcours mobile réel reste à vérifier visuellement. |
| Famille réelle et déploiement | Aucune fiche familiale réelle consultée ou modifiée ; aucun déploiement effectué. |

## Présentation des suppléantes limitée aux unions du patriarche — 30 décembre 2026

Le choix « Présentée par » est maintenant disponible uniquement pour une union où l’un des partenaires est la personne à l’origine de l’arbre. La personne présentatrice doit déjà être l’autre partenaire d’une union explicite avec cette racine. Le patriarche et la personne concernée sont exclus. Les unions des descendants ne peuvent pas porter le rôle de suppléance ; les anciens marqueurs hors racine sont rendus comme des unions principales sans flèche. Les couleurs de l’union d’origine continuent de se transmettre à sa descendance, conformément aux règles de couleur des lignées.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **34/34 réussis**. Présentatrice racine refusée, présentation par une autre partenaire acceptée, suppléance non-racine refusée, marqueurs legacy non-racine sans flèche. |
| API | `npm run test:api:memory` : **31/31 réussis**. POST de suppléance hors racine et patriarche présenté comme introducer refusés ; aucun lien de filiation implicite. Double en mémoire, sans test de persistance MongoDB. |
| Frontend | `npm run typecheck` réussi. `npm run build:live` réussi en **3,81 s** ; avertissement Nuxt non bloquant `NUXT_B2010` sur les métadonnées statiques. `git diff --check` vérifié après mise à jour des notes. |
| Recette navigateur | Non effectuée dans cette passe ; formulaire, affichage de l’arbre et PDF sont compilés mais pas vérifiés visuellement. |
| Famille réelle et déploiement | Aucune donnée familiale réelle consultée ou modifiée ; aucun déploiement effectué. |

## Parcours depuis la fiche de la personne présentée — 30 décembre 2026

La capture montrait l’ouverture du formulaire depuis la fiche de Marie Nzabi avec « Personne à relier » encore vide. Dans ce contexte, l’option « Union suppléante » ne pouvait pas apparaître. Le formulaire la révèle maintenant dès que le patriarche est choisi comme partenaire de Marie Nzabi ; une aide visible avant ce choix explique l’étape. Les personnes de la lignée restent exclues comme partenaires cibles d’une suppléance. Après le choix de la racine, « Présentée par » propose Ahono Marie si son union avec la racine est enregistrée, et exclut la racine ainsi que Marie Nzabi.

| Vérification | Résultat observé |
| --- | --- |
| Frontend | `npm run typecheck` réussi. `npm run build:live` réussi en **3,71 s** ; avertissement Nuxt non bloquant `NUXT_B2010` inchangé. |
| Contrôle du dépôt | `git diff --check` réussi. |
| Recette navigateur | Le parcours est corrigé dans le code, mais pas rejoué dans Firefox/Chromium connecté à la famille réelle. |
| Famille réelle et déploiement | Aucune donnée réelle modifiée et aucun déploiement effectué. |

## Recherche rapide de la personne à relier — 30 décembre 2026

Le formulaire « Tisser un lien familial » dispose maintenant d’un champ de recherche placé au-dessus du sélecteur « Personne à relier ». Il filtre immédiatement les personnes par nom ou prénom, sans distinction de casse ni d’accents. La sélection reste dans la liste même si l’utilisateur poursuit sa recherche ; l’absence de résultat est signalée par une annonce de statut accessible. Le contrôle est natif, utilisable au clavier et réinitialisé à l’ouverture ou à la fermeture du formulaire.

| Vérification | Résultat observé |
| --- | --- |
| Frontend | `npm run typecheck` réussi. `npm run build:live` réussi en **3,49 s** ; avertissement Nuxt non bloquant `NUXT_B2010` inchangé. |
| Contrôle du dépôt | `git diff --check` réussi. |
| Recette navigateur | Non effectuée dans cette passe ; l’affichage et la saisie mobile ne sont pas vérifiés visuellement. |
| Famille réelle et déploiement | Aucune donnée réelle modifiée et aucun déploiement effectué. |

## Présentation autonome entre partenaires de la racine — 30 décembre 2026

L’ancien parcours qui demandait de choisir le patriarche dans « Personne à relier » est supprimé. Depuis la fiche de la femme présentée, « Présentation au patriarche » permet maintenant de choisir une autre femme directement unie à la racine, à condition qu’aucun lien parent-enfant ne la déclare déjà parent. La relation est stockée dans sa propre collection et n’écrit ni union ni filiation. Elle reste limitée à deux femmes partenaires de la racine, s’affiche sur la fiche, dans l’arbre et dans la légende PDF, et peut être modifiée ou supprimée. La recherche déjà présente dans « Tisser un lien familial » reste disponible pour les relations parent-enfant et les unions.

| Vérification | Résultat observé |
| --- | --- |
| Domaine | `npm test` : **36/36 réussis**, dont la validation des deux femmes partenaires de la racine, de la présentatrice sans enfant, des doublons et des limites famille/racine. |
| API | `npm run test:api:memory` : **32/32 réussis**, avec le serveur HTTP local autorisé. Création, édition, suppression, permissions, rejet des champs legacy dans une union et absence de filiation implicite vérifiés. MongoDB réel non testé. |
| Frontend | `npm run typecheck` réussi. `npm run build:live` réussi après correction d’une balise Vue mal fermée ; avertissements Nuxt `NUXT_B2010` et `css.devSourcemap` non bloquants. |
| Contrôle du dépôt | `git diff --check` réussi. |
| Recette navigateur | Non effectuée dans cette passe ; l’interaction et l’espacement visuel n’ont pas été vérifiés dans un navigateur connecté. |
| Famille réelle et déploiement | Aucune donnée familiale réelle consultée ou modifiée ; aucun déploiement effectué. |
