# Validation de livraison — RACINES 0.1.0

**Date du relevé : 29 décembre 2026**

Le domaine généalogique, les routes Express avec leur contrôle d’accès, le contrôle TypeScript et la compilation du frontend ont été vérifiés. Les services MongoDB, Atlas et R2 réels nécessitent encore une recette dans l’environnement de déploiement.

## 1. Résultats confirmés

| Contrôle | Résultat | Ce que le résultat établit |
| --- | --- | --- |
| `npm test` | **24/24 réussis** | 19 contrôles généalogiques, 3 contrôles de configuration MongoDB, 1 contrôle des URLs FR/EN/LN et 1 contrôle des deux configurations Vercel |
| `RACINES_TEST_DB=memory npm run test:api` | **29/29 réussis** | Routes Express via Supertest avec base et stockage de test en mémoire. Publication sélective, révocation, connexion groupée, correction des liens et miniatures privées |
| `npm run typecheck` | Réussi | Compatibilité des types du frontend à l’état vérifié |
| `npm run build:live` | Réussi | Génération du frontend en mode réel, sans exécution des services externes |
| Simulation Vercel | Réussie localement | Installation et compilation depuis la racine et `apps/web` avec `VERCEL=1` et une variable `npm_config_cache_dir` injectée. Les deux sorties contiennent `index.html`, les ressources Nuxt et `demoMode:false`. |
| `npm audit` et `npm install-scripts ls` | 0 vulnérabilité rapportée et 0 script en attente | Vérification sur le verrou complet avec Node 24.22.3 et npm 11.19.1. |
| Dernière compilation statique de démonstration | Réussie | Génération de l’aperçu comprenant l’ajustement final du repère fondateur |
| Publication Sites privée | Succès retourné par le service | La version de démonstration a été publiée à l’URL indiquée plus bas |
| Recette navigateur de la démonstration compilée | Parcours observés | Détail d’une personne, création d’une fiche, ajout d’une filiation et changement de rôle |
| Mise en page mobile simulée | Observée à **390 × 844 px** | Zoom initial de 100 %, fondateur lisible, menu fonctionnel et absence de débordement horizontal de la page |
| Recherche et lignée dans Chrome headless | Réussie | Raccourci `/`, recherche de Joseph Kambala, ouverture de sa lignée, filtre ascendants et nouveau contrôle mobile sans erreur console |
| Déconnexion central/famille | Réussie | Boutons textuels visibles à 390 × 844 px ; retour à la connexion sans débordement ni erreur console ; révocation serveur couverte par la suite API 24/24 |
| Affichage/masquage du mot de passe | Réussi | Champ masqué par défaut, affiché au clavier, valeur conservée, remasqué au clic puis vidé/remasqué après changement de session ; largeur mobile contenue |
| Nettoyage MongoDB local des deux anciennes familles | Réussi | Vacuité contrôlée avant suppression ; 2 documents famille et 2 adhésions centrales retirés ; 0 correspondance restante |
| Statistiques de la famille dans Chrome headless | Réussi | Famille Kambala : 14 membres, 7 hommes, 7 femmes, 0 autre, 14 vivants et 0 décédé ; grille sur 2 colonnes à 390 × 844 px, sans débordement ni erreur console |
| Documentation de préproduction Render/Vercel | Réussie localement | Guide source converti en PDF de 12 pages (475 Ko, 16 liens), couverture inspectée ; syntaxe `vercel.json` et structure privée `.env.preprod` contrôlées séparément |
| Navigation multilingue dans Chrome headless | Réussie | Français par défaut, bascules EN/LN, préfixes d’URL, attribut `lang`, persistance après rechargement et page publique LN directe ; sélecteur clavier sans débordement à 390 × 844 px |
| Grand écran de l’arbre dans Chrome headless | Réussi | Activation clavier, panneau couvrant 1440 × 900 px, contrôle mobile 390 × 844 px, état accessible et sortie avec `Échap` |
| Impression PDF de l’arbre dans Chrome headless | Réussie | Aperçu intégré et navigation mobile au clavier. Arbre de 19 fiches avec plan et 3 feuilles A4 paysage. Arbre de 255 fiches sur 51 pages. Aucune fiche tronquée ou répétée. Toutes les destinations internes vérifiées. |
| Partage et modification des liens | Réussis | Navigation à 390 × 844 px, publication de deux fiches et consultation sans compte en FR/EN/LN. Correction de la filiation et de l’union sur mobile. Révocation du lien sur ordinateur. |
| Connexion et affichage des cartes | Réussis | Médiane de trois essais par version avec 150 ms de délai simulé par requête. Connexion de 386 à 237 ms et arbre public de 193 à 179 ms. Détail dans [RUNLOG.md](../RUNLOG.md). |
| Optimisation de chargement | Réussie en simulation locale | Chromium, API Express en mémoire avec délai de 120 ms par requête et 14 cartes affichées : 7 appels contre 1, médiane de 418 ms contre 176 ms sur trois chargements. Navigation à 390 × 844 px au clavier, sans débordement ; récits/galerie/admin chargés à la demande. Arbre public et catalogue central : 1 appel chacun. Révocation suivie de l'effacement des données et d'une nouvelle vérification. |

Le dernier ajustement du repère fondateur a été vérifié sur la dernière démonstration compilée : au zoom initial de 100 % en vue mobile, sa carte reste lisible.

## 2. Couverture du domaine généalogique

Les tests se trouvent dans [tests/domain.test.mjs](../tests/domain.test.mjs). Ils vérifient les points suivants :

- Les données de démonstration sont indépendantes d’un appel à l’autre et ne relient pas les tenants Kambala et Lukusa.
- Un lien parental ne peut pas employer une personne appartenant à l’autre espace, créer un lien vers soi-même ni former un cycle d’ascendance.
- Deux parents biologiques peuvent être renseignés ; un lien adoptif explicite demeure possible. Les doublons sont refusés.
- Un enfant peut avoir un seul parent connu et exister sans union renseignée entre les parents.
- Les enfants d’une même fratrie sont placés de l’aîné au plus jeune selon leur propre date de naissance ; les dates inconnues viennent après les dates connues. La naissance et l’ascendance d’un partenaire, comme le nombre et l’âge des descendants, ne modifient pas le rang de l’enfant.
- Les statistiques comptent uniquement les fiches portant le `familyId` demandé, distinguent chaque valeur de genre et répartissent les fiches entre décès renseigné et non renseigné.
- La vue de lignée suit récursivement les filiations explicites, distingue ascendants et descendants, garde les partenaires comme contexte et ignore les fiches d’un autre tenant.
- Les dates calendaires, l’ordre naissance/décès, les dates biologiques et les dates d’union sont contrôlés par les fonctions concernées.
- Plusieurs unions avec des partenaires différents restent possibles. Une union ne crée pas automatiquement une filiation.
- Les arbres d’exemple montrent trois générations, sans doublon de carte ni chevauchement de cartes.
- Le placement conserve les personnes isolées, les adoptions et les remariages. Il ne se bloque pas sur un ancien graphe invalide à réparer.
- Les segments de deux groupes parentaux indépendants qui se toucheraient sont décalés afin de ne pas suggérer une parenté inexistante.
- Les chemins privés, publics et d’invitation sont canonicalisés sous `/fr`, `/en` ou `/ln` sans perdre les paramètres ni le fragment.

Le calcul produit un arbre Kambala de **1 404 × 552 px** et un arbre Lukusa de **940 × 552 px**, avant application du zoom de l’interface. Ces dimensions concernent les exemples fournis, pas tous les arbres possibles.

## 3. Couverture et limites des tests API

Les **29 scénarios réussis** couvrent l’authentification, les cookies, la séparation entre administration centrale et familles, la création d’une famille et de son premier administrateur, l’isolation des espaces, les rôles, le contrôle d’origine, le jeton CSRF, les invitations à usage unique, la révocation d’un accès, la publication filtrée, la déconnexion et le traitement de `X-Forwarded-For` par le proxy Nuxt local. Les tests du démarrage vérifient la réponse de `/api/workspace` et son équivalence avec celle de la connexion groupée. Les tests de modification contrôlent les filiations et les unions avant enregistrement. Le test média vérifie la taille des miniatures, leur confidentialité, la compatibilité des anciens enregistrements et la suppression des deux objets. [Tests API](../apps/api/test/security.test.js)

Ils vérifient aussi le refus des références photo étrangères, la protection de la racine lors d’une suppression, les limites de filiation biologique, le décodage et la normalisation d’images, ainsi que l’exclusion des clés privées dans les réponses et exports. Un compte ordinaire ne peut pas élargir son accès à la seconde famille au moyen d’une invitation ou d’une adhésion supplémentaire.

Pour cette livraison, ils ont été exécutés avec :

```bash
RACINES_TEST_DB=memory npm run test:api
```

Cette commande fixe explicitement `RACINES_TEST_DB=memory`. **L’application Express et les requêtes Supertest sont réelles ; la base est un adaptateur de test en mémoire**, exposant les opérations utilisées par l’application. Le stockage média est également remplacé par un stockage de test en mémoire. La limitation de débit est désactivée pour les scénarios fonctionnels et activée uniquement dans le test de régression du proxy local.

Ces résultats ne prouvent donc pas le comportement du pilote sur un serveur MongoDB réel, la persistance, l’index unique réel des adresses publiques, la suppression TTL, la concurrence interprocessus, le montage des volumes Docker ou une communication avec R2.

## 4. Vérifications MongoDB et services externes

Deux tentatives de lancement d’un véritable MongoDB temporaire ont été réalisées dans l’hôte de travail :

| Tentative | Constat |
| --- | --- |
| MongoDB 8 | Échec lié à la topologie CPU de l’hôte |
| MongoDB 7 | Échec sur une opération non autorisée par l’environnement |

Aucune de ces tentatives ne constitue un passage réussi de la suite sur MongoDB réel. Le mode normal de test est conservé : sans l’option mémoire, la suite utilise `MONGODB_TEST_URI` si cette variable est renseignée, ou tente de démarrer un processus MongoDB temporaire avec `mongodb-memory-server-core`.

Une connexion directe au MongoDB local déjà actif a toutefois été utilisée pour un nettoyage strictement ciblé : les deux anciennes familles nommées « Famille paternelle » et « Famille maternelle » ne contenaient aucune donnée généalogique, média, invitation ni compte familial. Leurs deux adhésions appartenaient au compte central. Les deux familles et ces deux adhésions ont été supprimées, puis leur absence a été vérifiée. Cette opération ponctuelle ne constitue pas un passage de la suite API sur MongoDB réel.

Pour une base MongoDB de test jetable, après configuration de cette variable :

```bash
npm run test:api
```

La suite crée une base de test dédiée et la supprime à la fin. Elle doit être exécutée sur un serveur réservé aux tests. Le workflow [CI](../.github/workflows/ci.yml) configure un service MongoDB réel, mais **son exécution n’a pas été effectuée pendant cette livraison**.

| Intégration | État de validation |
| --- | --- |
| Docker Compose local | Configuration fournie ; démarrage complet non exécuté dans cet hôte |
| Persistance MongoDB réelle | Non validée dans cet hôte |
| MongoDB Atlas de préproduction | URI `mongodb+srv` détectée et prise en compte par Compose ; connexion non validée car `<db_password>` reste à remplacer localement |
| Cloudflare R2 | Téléversement et lecture sur un bucket réel non exécutés |
| CI avec service MongoDB | Configurée ; non exécutée |
| Render et Vercel | Vérification anonyme de la préproduction existante. La page, le chemin public et la santé de l’API répondent 200. Un arbre inexistant répond 404 via le proxy. Déploiement de la nouvelle version et vérification authentifiée en attente. |

Les étapes de recette avec Atlas et R2 figurent dans [DEPLOIEMENT.md](DEPLOIEMENT.md).

## 5. Recette de l’interface et aperçu Sites

La recette navigateur historique a permis de consulter une fiche, de créer une personne temporaire et de lui rattacher un parent. Après l’évolution multi-familles, le typecheck et la compilation réelle ont été rejoués, mais la console centrale et la page publique n’ont pas encore fait l’objet d’une recette visuelle sur appareil réel. Les autorisations correspondantes sont couvertes séparément par les tests HTTP décrits plus haut.

La recherche ajoutée a été vérifiée dans Chrome headless sur la démonstration : le raccourci `/` a ciblé le champ, la recherche « Joseph » a présenté le résultat, **Voir sa lignée** a affiché « Lignée de Joseph Kambala », puis le filtre **Ascendants** a laissé deux cartes. À **390 × 844 px**, le bouton des filtres est resté visible et la largeur du document n’a pas dépassé celle de la fenêtre. Aucune erreur console n’a été observée. Ce contrôle ne remplace pas une recette manuelle sur téléphone physique.

Les boutons **Se déconnecter** des en-têtes central et familial ont également été vérifiés à **390 × 844 px**. Ils étaient tous deux visibles et ont chacun ramené l’utilisateur à « Heureux de vous retrouver. ». La largeur de page est restée contenue dans la fenêtre et aucune erreur console n’a été relevée. Le contrôle a utilisé le mode démonstration pour l’interface ; la révocation HTTP de la session réelle reste couverte par les tests API.

Le bouton œil du mot de passe a été vérifié sur le formulaire réel local à **390 × 844 px**. Le champ était initialement de type `password`, le clavier l’a basculé en `text` sans perdre la valeur saisie, puis un clic l’a remis en `password`. Aucun débordement horizontal n’a été constaté. Le 401 de détection de session anonyme observé au chargement est attendu avant connexion et ne provient pas du bouton.

Le bloc de statistiques de **Les membres** a été contrôlé dans Chrome headless sur la démonstration compilée. Pour la famille fictive Kambala, il affichait 14 membres, 7 hommes, 7 femmes, 0 autre, 14 vivants et 0 décédé. À **390 × 844 px**, les six cartes occupaient deux colonnes, le panneau restait entre les abscisses 18 et 372 dans une fenêtre de 390 px, sans débordement horizontal ni erreur console. Le test du domaine vérifie séparément qu’une fiche d’un autre tenant n’est pas comptée.

Le parcours multilingue a été exécuté sur la compilation réelle servie avec son fallback SPA. Une première ouverture de `/` a produit `/fr` et `lang=fr`. Le sélecteur a ensuite produit `/en` avec les libellés anglais, et cette langue a été reprise après un nouveau chargement de `/`. Le passage en lingala a produit `/ln`, `lang=ln` et les libellés attendus. Enfin, une ouverture directe de `/ln/public/famille-introuvable` a conservé le chemin et affiché l’erreur publique en lingala. La préférence a été observée dans `localStorage` et le cookie ; aucune écriture métier n’intervient dans ce parcours. Un contrôle complémentaire à **390 × 844 px** a focalisé le sélecteur puis choisi l’anglais avec la touche fléchée : le focus est resté sur le champ, l’URL est passée de `/fr` à `/en`, et la largeur du document est restée exactement égale aux 390 px de la fenêtre.

Le mode **Grand écran** a été contrôlé sur la démonstration compilée. Après focalisation de son bouton, la touche `Entrée` a étendu le panneau à **1440 × 900 px**, avec le libellé « Quitter le grand écran » et `aria-pressed=true`. L’environnement Chrome headless a refusé son API plein écran native ; la vue de secours prévue a donc couvert exactement la fenêtre. À **390 × 844 px**, le panneau a également occupé toute la fenêtre et laissé 707 px de hauteur utile à l’arbre. La touche `Échap` a retiré le mode, restauré le libellé initial et conservé la page sans débordement horizontal.

L’impression **PDF** a été contrôlée sur ce même build de démonstration. L’arbre Kambala de 14 membres a produit un aperçu de deux feuilles A4 paysage : les zones de recouvrement ont porté le total à 20 occurrences de cartes, mais les 14 identifiants uniques étaient tous présents et aucune carte ne dépassait de sa feuille. Chaque feuille comportait son en-tête, son pied et ses connecteurs SVG, sans élément `img`. L’appel d’impression de Chromium a produit en mémoire un document commençant par `%PDF`, de **314 873 octets** et exactement deux pages. À **390 × 844 px**, le bouton restait entièrement dans la fenêtre, portait le nom accessible « Imprimer l’arbre en PDF », recevait le focus et ouvrait l’aperçu avec `Entrée`. Ce contrôle valide le rendu du navigateur utilisé ; une recette reste recommandée avec les dialogues d’impression de Safari et Firefox.

La mise en page finale a été observée dans une iframe de **390 × 844 px**. Le zoom initial de l’arbre était de 100 %, la carte du fondateur était lisible et le menu pouvait être ouvert puis refermé. La largeur du document et sa largeur défilable étaient toutes deux de 375 px : les 15 px restants de l’iframe correspondaient à la barre de défilement, sans débordement horizontal de la page. Cette observation ne remplace pas une recette sur téléphone physique.

La publication privée est confirmée à cette URL :

[https://racines-maison-famille-alex.simisinta-officiel.chatgpt.site](https://racines-maison-famille-alex.simisinta-officiel.chatgpt.site)

L’ouverture de cette URL a présenté l’écran d’authentification de l’hébergement privé. La session de navigateur disponible n’a pas été authentifiée sur cet hébergement ; aucune vérification des parcours après cette connexion n’est revendiquée.

La démonstration fonctionne avec des données fictives dans le navigateur. Les généalogies, portraits et récits ne sont pas ceux de la famille de l’utilisateur. Elle ne constitue pas un déploiement opérationnel des connexions Atlas/R2.

## 6. Limites opérationnelles connues

Les changements du graphe sont sérialisés par un verrou MongoDB à durée limitée. Plusieurs documents peuvent être modifiés dans une même opération, sans transaction globale. Une panne au milieu de ces écritures peut laisser un état à réconcilier. Le stockage des photos et MongoDB ne partagent pas de transaction ; les sauvegardes et la reprise doivent couvrir les deux ensembles.

La limitation de débit repose sur la mémoire de chaque processus API. Elle nécessite une adaptation coordonnée avant une exploitation avec plusieurs processus ou instances. La suite HTTP vérifie la configuration du proxy local, mais ne mesure ni les seuils ni le comportement en charge.

Le placement généalogique répond au périmètre du MVP et aux exemples testés. Les très grands arbres, les nombreux remariages et les généalogies fortement entrecroisées peuvent demander un dessin plus spécialisé. Le placement conserve les personnes même lorsqu’il doit abandonner un rang commun pour certains partenaires.

Les invitations se transmettent manuellement : aucun e-mail automatique n’est envoyé. Le portail ne propose pas de parcours autonome de récupération du mot de passe ; la commande opérateur documentée dans le README est fournie. Ces limites ne doivent pas être présentées comme des fonctionnalités déjà livrées.
