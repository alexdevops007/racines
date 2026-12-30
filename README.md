# RACINES — Notre maison de famille

**Starter v0.1.0 · 28 décembre 2026 · Interface FR/EN/LN, français par défaut**

Une plateforme pour créer des espaces familiaux autonomes, conserver leur histoire et explorer les liens entre générations. L’**administrateur central** crée les familles et délègue chacune à son premier administrateur familial ; il n’accède pas automatiquement aux arbres privés. Chaque famille possède son propre arbre, ses membres, ses récits, ses photos et ses autorisations.

## Ce qui fonctionne

| Module | Fonctions |
| --- | --- |
| Arbre | Générations, portraits, unions, filiations, fratries de l’aîné au plus jeune, zoom, déplacement, grand écran, impression PDF A4 vectorielle, recherche filtrée, vue de lignée et choix de la racine |
| Personnes | Ajout, consultation, modification et suppression des fiches ; statistiques familiales par genre et statut de vie ; prénom, nom, dates, lieux, activité et biographie |
| Relations | Parents biologiques, adoption, tutelle, plusieurs unions, parent inconnu, enfant sans union renseignée |
| Mémoire | Présentation et histoire de la famille, récits datés, frise chronologique |
| Souvenirs | Import JPEG/PNG/WebP, légende, galerie, attribution d'un portrait à une fiche |
| Accès | Connexion avec affichage/masquage du mot de passe, déconnexion privée, invitations à usage unique, administrateur/contributeur/lecteur, révocation d'un accès |
| Administration centrale | Création des familles et invitation de leur premier administrateur, sans accès automatique aux données généalogiques |
| Administration familiale | Réglages, comptes et rôles, journal récent, export JSON et publication contrôlée d’un arbre public |
| Langues | Français par défaut, anglais et lingala ; URLs localisées et préférence conservée dans le navigateur |
| Stockage | MongoDB en Docker local, connexion Atlas en préproduction ; photos privées en local ou Cloudflare R2 |

Les personnes présentes dans l'aperçu sont **entièrement fictives** : 14 personnes dans la famille Kambala, 10 dans la famille Lukusa, trois générations et huit récits. Les portraits adultes sont des illustrations générées. Aucun de ces liens ne décrit votre famille réelle.

## Trois façons de lancer le projet

### A. Voir immédiatement l'aperçu livré, sans base de données

Prérequis : **Node.js 24 LTS**. Le ZIP contient un dossier `preview/` déjà compilé.

```bash
node scripts/preview-demo.mjs
```

Ouvrir **http://localhost:4173**. Aucune installation npm n'est nécessaire pour cette consultation. Les modifications de démonstration restent dans la session du navigateur. Les trois profils de démonstration servent à explorer l'interface ; leur sélecteur n'est pas une authentification réelle.

Pour travailler sur le code de l'aperçu :

```bash
npm ci
npm run dev:demo
```

Ouvrir **http://localhost:3000**. Cette commande explicite active `NUXT_PUBLIC_DEMO_MODE=true`. Le mode réel est la valeur par défaut du frontend hors de ces commandes de démonstration.

### B. Utiliser la plateforme réelle en local avec Docker

Prérequis : **Docker Desktop avec Compose** et **Node.js 24 LTS** pour le petit script d'initialisation. Ouvrir le dossier du projet dans VS Code, puis son terminal.

```bash
node scripts/setup-local.mjs
```

Le script crée `.env` avec deux mots de passe aléatoires. Il ne les affiche pas. Ouvrir ce fichier dans VS Code pour personnaliser `ADMIN_NAME`, `ADMIN_EMAIL` et les mots de passe. Ne pas envoyer ce fichier dans une conversation ni le committer.

Une fois ces valeurs enregistrées, démarrer les services :

```bash
docker compose up -d --build
```

Si vous changez `.env` après un démarrage, relancez `docker compose up -d` avant l'initialisation afin que le conteneur reçoive les nouvelles valeurs. Si vous modifiez `WEB_PORT`, ajustez aussi le port de `APP_ORIGIN` à l'adresse réellement utilisée dans le navigateur.

Pour utiliser Atlas à la place du conteneur MongoDB local, placez l’URI `mongodb+srv` privée dans `MONGODB_URI` et le nom de base dans `MONGODB_DB`. Dans l’URI copiée depuis Atlas, remplacez impérativement le marqueur `<db_password>` par le mot de passe de l’utilisateur de base, encodé pour une URL s’il contient des caractères réservés. Ne transmettez jamais ce mot de passe dans une conversation. Docker Compose respecte cette URI et ne la remplace plus par l’adresse du service local. Vérifiez-la sans écrire de données avec :

```bash
npm run check:db
```

Choisir **une seule** initialisation sur une base vide.

**Pour la plateforme réelle, créer uniquement le compte central :**

```bash
docker compose exec api node apps/api/src/bootstrap.js
```

Se connecter sur **http://localhost:8080** avec `ADMIN_EMAIL` et `ADMIN_PASSWORD` du fichier `.env`. Depuis l’administration centrale, créer ensuite chaque famille en indiquant le nom et l’adresse de son premier administrateur. Transmettre le lien d’invitation affiché ; cet administrateur prend alors en charge son arbre et ses utilisateurs.

**Pour tester le portail réel avec les exemples fictifs :**

```bash
docker compose exec api node apps/api/src/seed.js
```

Les comptes sont alors :

| Email | Accès |
| --- | --- |
| `admin@racines.example.test` | Administration centrale de la plateforme |
| `kambala@racines.example.test` | Administration de la famille Kambala |
| `lukusa@racines.example.test` | Administration de la famille Lukusa |

Leur mot de passe est la valeur **SEED_DEMO_PASSWORD** de votre `.env`. Aucun mot de passe universel n'est fourni. Le seed refuse une base déjà remplie et la préproduction. Il ne détruit ni ne remplace des données.

Le frontend et l'API passent par la même origine ; MongoDB est exposé uniquement sur `127.0.0.1`. Les volumes `mongo-data` et `media-data` conservent les informations entre les redémarrages. `docker compose down` arrête les conteneurs sans supprimer ces volumes. Ne pas ajouter `-v` si vous souhaitez conserver les données.

### C. Développer frontend et API dans VS Code

```bash
npm ci
npm run setup
docker compose up -d mongo
```

Dans `.env`, mettre **APP_ORIGIN=http://localhost:3000**. La valeur `MONGODB_URI=mongodb://127.0.0.1:27017` convient à l'API lancée sur votre machine.

```bash
npm run bootstrap
npm run dev:full
```

Ouvrir **http://localhost:3000**. Nuxt relaie `/api` vers Express sur le port 4000. Pour reprendre ensuite le lancement Docker complet, remettre `APP_ORIGIN=http://localhost:8080` dans `.env` et recréer l'API avec `docker compose up -d`.

### Rapidité de chargement

La connexion, l’acceptation d’une invitation et la reprise d’une session chargent chacune l’espace autorisé et son arbre en une seule requête. La page publique demande directement l’arbre publié pendant le chargement de ses composants. Les récits, la galerie et les accès administratifs sont demandés à l’ouverture de leur rubrique. En préproduction et production, les ressources Nuxt versionnées sont configurées pour être réutilisées par le navigateur. Les réponses API et les images familiales restent protégées par `Cache-Control: no-store`.

Pour déployer cette version sur Render et Vercel, mettre à jour l'API Render avant le frontend Vercel afin que `/api/workspace` soit disponible au premier chargement de la nouvelle interface.

Le script `npm run build:live` fonctionne depuis la racine du dépôt et depuis `apps/web`. Pour un projet Vercel dont **Root Directory** vaut `apps/web`, activer **Include source files outside of the Root Directory in the Build Step** pour inclure `packages/domain` et le fichier `package-lock.json` commun. Laisser Vercel utiliser les commandes et le dossier de sortie du `vercel.json` correspondant. Les réglages sont détaillés dans le [guide de déploiement](docs/DEPLOIEMENT_RENDER_VERCEL.md#8-déployer-le-frontend-sur-vercel).

## Langues et URLs

L’interface propose le français (`/fr`), l’anglais (`/en`) et le lingala (`/ln`). Le français est utilisé lors de la première visite ; la racine `/` redirige ensuite vers la langue conservée. Le sélecteur de langue est disponible sur la connexion, l’administration centrale, l’espace familial et l’arbre public. Il conserve la préférence pendant un an dans le stockage local et dans le cookie `racines_locale`.

Les routes gardent leur structure après le préfixe : par exemple `/fr/public/famille-kambala`, `/en/public/famille-kambala` et `/ln/public/famille-kambala` désignent la même publication. Les liens d’invitation conservent également la langue active. Vercel et Caddy renvoient ces URLs directes vers la SPA.

Le changement de langue ne duplique ni ne transforme les données familiales. Les fiches, relations, récits et médias restent les mêmes documents MongoDB, protégés par le même `familyId`. Les textes écrits par les familles sont affichés tels qu’ils ont été saisis ; seules l’interface et la présentation des dates sont traduites.

## Créer et administrer une famille

1. Se connecter avec le compte central, créer une famille nommée et renseigner l’adresse de son premier administrateur.
2. Transmettre le lien produit. L’administrateur familial accepte l’invitation et ouvre son espace autonome.
3. Ajouter la personne à l'origine de l'arbre ; renseigner uniquement les faits connus.
4. Ajouter sa conjointe ou son conjoint puis créer une **union** depuis la fiche. Une union ne signifie pas automatiquement que toutes les personnes concernées sont parents des mêmes enfants.
5. Ajouter chaque enfant puis créer ses **liens parent-enfant**. Deux parents peuvent être renseignés ; un seul suffit si l'autre est inconnu.
6. Dans l'administration familiale, inviter les contributeurs et lecteurs, choisir l’origine de l’arbre et écrire la présentation.
7. Ajouter les récits datés et téléverser les photographies privées.
8. Pour partager l’arbre, ouvrir **Lien public** dans l’arbre ou dans **Administration**.

Pour corriger une relation, ouvrir la fiche d’une personne et cliquer sur le crayon à côté du proche, dans **Ses parents**, **Ses unions** ou **Ses enfants**. Le formulaire **Tisser un lien familial** propose un champ de recherche rapide dans **Personne à relier** ; il filtre les résultats au fil de la saisie et ignore les accents. Les administrateurs familiaux et les contributeurs peuvent changer la personne liée, le sens parent-enfant et le type de filiation. Pour une union, ils peuvent corriger le partenaire, le statut et les dates. Le serveur vérifie la cohérence de la relation avant l’enregistrement.

Dans l’arbre, les hommes, les femmes, les autres genres et les genres non précisés ont des fonds et contours distincts, accompagnés d’un libellé écrit. Les personnes hors de la lignée directe portent aussi un contour pointillé et un badge **Compagne**, **Compagnon** ou **Partenaire**. Chaque lignée possède une couleur de filiation qui se prolonge sur ses descendants, y compris quand aucun lien d’union n’est enregistré ; chaque union reçoit aussi sa couleur et un motif selon son statut : mariage, union, séparation, divorce ou veuvage. La légende nomme les branches colorées. Les traits sont épaissis pour rester visibles au zoom et à l’impression. Ces repères sont repris dans le PDF paysage et ne reposent pas uniquement sur la couleur.

Quand la personne choisie comme origine n’a pas de parents connus, elle est seule au sommet de l’organigramme. Ses partenaires sont alignés sur la rangée suivante. La même structure s’applique ensuite à chaque membre de lignée : son ou ses partenaires sont placés juste en dessous, puis chaque groupe d’enfants suit sa propre branche. Le placement réserve aussi la rangée de tous les partenaires d’un parent avant d’afficher ses enfants, même si un seul parent est renseigné : un enfant ne partage donc pas la rangée de son parent et de son partenaire. L’espace horizontal est réservé d’après la largeur nécessaire aux descendants de chaque branche : 72 px entre fiches et 160 px entre groupes de fratries. Une vérification finale garantit au moins 72 px entre toutes les fiches dont les hauteurs se chevauchent, même si elles relèvent de rangées ou de branches différentes. L’arbre s’étend au lieu de rapprocher les fiches. Des fonds teintés discrets distinguent les branches quand leurs zones ne se croisent pas. Si deux parents sont renseignés, le dessin utilise un connecteur partagé et une seule descente vers l’enfant : elle part de la mère identifiée par le genre renseigné ; si aucune mère n’est indiquée, elle part du parent de lignée, en gardant l’ancrage de branche hérité quand il est connu. Les deux relations explicites restent enregistrées. La filiation prend la couleur propre à l’union déclarée entre les deux parents ; chaque union d’un descendant ouvre une nouvelle couleur, transmise aux enfants de cette union. Sans union parentale enregistrée, aucune couleur de compagnon n’est inventée. Les traits de filiation font 4 px et les unions 3,5 px, sans réduction au zoom. Les fratries restent ordonnées selon leur propre date de naissance. Les numéros d’union restent accessibles dans les détails, sans charger le dessin de codes `U1`, `U2`, etc. Sur un très grand arbre, utilisez le zoom et le filtre de branche pour examiner les détails : le zoom de synthèse réduit volontairement les fiches à l’écran.

Pour enregistrer qu’une femme du patriarche a présenté une autre femme, ouvrez la fiche de la femme présentée, dans **Ses unions**, puis **Présentation au patriarche** → **Ajouter une présentation**. Dans **Présentée par**, choisissez une autre femme directement liée au patriarche et sans enfant enregistré. La racine, la personne présentée et les partenaires de ses descendants ne figurent pas dans ce choix. Vous pouvez modifier ou retirer la présentation depuis la même fiche. Le lien est autonome : il ne passe pas par **Personne à relier**, ne crée aucune union et n’ajoute aucune filiation. L’arbre place les deux femmes près l’une de l’autre et indique qui a présenté l’autre ; la légende et le PDF expliquent ce repère.

Pour identifier des jumeaux, ouvrir la fiche de l’un des enfants, puis **Ses jumeaux / jumelles** et le bouton **+**. Choisir l’autre personne et enregistrer. Le repère `×2` apparaît sur les deux fiches, avec le nom de l’autre jumeau dans leur description accessible, dans la légende de l’arbre et dans le PDF. Ce lien est symétrique et explicite : une date identique, une mère différente ou une filiation commune ne le crée jamais automatiquement. Il ne modifie aucune filiation. Le lien se retire depuis l’une ou l’autre fiche avec le bouton de suppression. Dans un arbre public, le repère n’est partagé que si les deux personnes sont publiées.

Pour le tester dans la démonstration, ouvrir une fiche, ajouter un lien vers une autre personne fictive, puis vérifier le repère sur les deux cartes et dans la légende. Retirer ensuite le lien depuis l’une des fiches. Dans une famille réelle, sélectionner uniquement les personnes dont la gémellité est confirmée par la famille ; les dates ne servent pas à la déduire.

Dans chaque fratrie, l’arbre place les enfants de gauche à droite selon leur propre date de naissance, de l’aîné au plus jeune. Une date complète permet un classement exact ; les enfants dont la naissance n’est pas renseignée apparaissent après ceux dont la date est connue, puis par nom pour conserver un affichage stable. Le conjoint ou la conjointe reste associé à la bonne personne sans modifier son rang dans la fratrie. L’âge, l’ascendance et la position du partenaire, ainsi que le nombre ou l’âge des descendants de l’enfant, n’interviennent jamais dans ce classement.

Si une même personne doit apparaître dans plusieurs familles, créer des fiches indépendantes. Cette duplication volontaire préserve l'étanchéité des tenants ; aucune synchronisation automatique n'est effectuée.

## Rechercher une personne et explorer sa lignée

Dans **Arbre généalogique** ou **Les membres**, rechercher par prénom, nom, lieu ou année. Les filtres permettent de réduire les résultats par genre, information de décès et génération. Le raccourci clavier `/` place directement le curseur dans la recherche.

La page **Les membres** résume la famille avec le nombre total de fiches, d’hommes, de femmes, de personnes ayant choisi « Autre », de personnes vivantes et de personnes décédées. Le statut de décès repose sur la date de décès renseignée ; une fiche sans date de décès est comptée parmi les vivants. Les genres non précisés restent distingués et ne sont pas ajoutés artificiellement à « Autres ».

Chaque résultat permet d’ouvrir la fiche ou de choisir **Voir sa lignée**. Cette vue conserve uniquement ses ascendants, ses descendants et les partenaires utiles au contexte ; elle peut ensuite être limitée aux ascendants ou aux descendants. Les liens reposent uniquement sur les filiations et unions explicitement enregistrées. La même recherche est disponible sur l’arbre public par nom ou année, uniquement parmi les personnes que la famille a choisi de publier ; les lieux privés ne sont jamais transmis à cette page.

Le bouton **Grand écran**, placé avec les contrôles de zoom sous l’arbre, étend l’arbre à toute la fenêtre tout en conservant le déplacement, le zoom et les filtres. Il utilise le plein écran du navigateur lorsqu’il est disponible, avec une vue agrandie de secours sinon. Le même bouton ou la touche `Échap` ramène à la page normale.

Le menu **Toutes les branches** permet de choisir un parent et de suivre ses descendants. La croix ramène à l’arbre complet. Sur un grand arbre, le zoom initial privilégie la lecture des fiches. Le bouton d’ajustement affiche l’ensemble de l’arbre.

Sur téléphone, les menus **Branches** et **Générations** restent accessibles en portrait et en paysage. Faire glisser l’arbre avec un doigt pour se déplacer et écarter ou rapprocher deux doigts pour zoomer. Au clavier, placer le focus sur l’arbre et utiliser les touches `+` et `−`. Le zoom reste centré sur la zone consultée. La touche `Échap` ferme le menu mobile et rend le focus au bouton d’ouverture.

Le bouton **Imprimer en PDF** ouvre l’aperçu dans la page. Une fiche apparaît une seule fois. Quand une branche continue sur une autre feuille, les flèches ↑, ↓ et ↔ indiquent la page des parents, des enfants ou du partenaire. Au-delà de deux feuilles d’arbre, le plan donne accès à chaque partie. Utiliser **Agrandir**, **Ajuster** et les flèches de navigation pour contrôler les feuilles. Choisir **Imprimer en PDF**, puis « Enregistrer au format PDF » dans le dialogue du navigateur. Les feuilles A4 paysage respectent la branche et les générations affichées. Les portraits privés restent dans l’espace familial.

## Partager l’arbre sans compte

Un administrateur familial ouvre **Lien public**, coche **Activer l’arbre public**, sélectionne les personnes visibles et choisit **Publier l’arbre**. Après l’enregistrement, **Copier le lien** fournit l’adresse complète et **Voir la page publique** permet de contrôler l’affichage. Toute personne qui possède l’adresse peut consulter la publication sans compte.

La page affiche le nom et la description de la famille, les noms, genres et dates des personnes choisies, ainsi que les relations entre ces personnes. Les biographies, lieux, récits et photos restent privés. Pour retirer une fiche, décocher son nom et enregistrer. Pour fermer l’accès, décocher **Activer l’arbre public** puis choisir **Désactiver le lien**. Le serveur vérifie cet état à chaque consultation.

## Donner un accès

Depuis **Administration**, créer une invitation pour une adresse email et choisir son rôle. Le portail présente un lien à copier et à transmettre vous-même. Aucun email n'est envoyé automatiquement. Le lien expire après 72 heures et ne fonctionne qu'une fois.

Un nouveau membre choisit son nom et un mot de passe d'au moins 12 caractères. Un compte existant doit utiliser son mot de passe actuel. Un compte familial reste limité à une seule famille. Le compte central gère le catalogue des familles mais ne peut pas ouvrir leurs routes privées.

| Rôle | Lecture | Fiches, liens, récits, photos | Export | Invitations et réglages |
| --- | --- | --- | --- | --- |
| Lecteur | Oui, sa famille | Non | Non | Non |
| Contributeur | Oui, sa famille | Oui | Oui | Non |
| Administrateur familial | Oui, sa famille | Oui | Oui | Oui, sa famille |
| Administrateur central | Non, sauf page publique | Non | Non | Création des familles et premier administrateur |

La modification d'un rôle ou le retrait d'un accès est vérifié sur les requêtes suivantes, même avec une session encore ouverte. Le dernier administrateur d'un espace ne peut pas être retiré sans en désigner un autre.

Le bouton **Se déconnecter** reste visible dans l’en-tête de l’administration centrale comme dans celui de chaque espace familial, y compris sur mobile. La déconnexion révoque la session serveur puis ramène à l’écran de connexion.

## Photos locales et Cloudflare R2

Par défaut, `STORAGE_DRIVER=local` garde les images dans un répertoire privé derrière l'API. Il n'existe pas de route publique de fichiers. Le mode R2 emploie la même API avec `STORAGE_DRIVER=r2` et les quatre valeurs R2 du modèle d'environnement. Le navigateur ne reçoit jamais les clés du bucket.

Les images de 8 Mo maximum sont décodées, orientées, converties en WebP et redimensionnées jusqu'à 1800 pixels. Une miniature WebP de 640 pixels maximum est générée pour les cartes et la galerie. Les anciens médias restent compatibles grâce à un redimensionnement à la demande. La visionneuse conserve le fichier normalisé haute résolution. Les métadonnées EXIF ne sont pas conservées. Les objets sont rangés sous `families/<familyId>/...` et lus après authentification et contrôle de famille. Le bucket doit rester privé, sans URL publique `r2.dev` et sans domaine public. La page publique de l’arbre ne sert aucune image R2.

## Préproduction Atlas + R2

Voir **docs/DEPLOIEMENT.md** pour les étapes détaillées : base Atlas dédiée, utilisateur de base à privilèges limités, accès réseau du serveur, bucket R2 privé, domaine HTTPS, variables et initialisation des espaces vides.

Pour un hébergement séparé avec **backend Render et frontend Vercel**, utiliser le guide [DEPLOIEMENT_RENDER_VERCEL.md](docs/DEPLOIEMENT_RENDER_VERCEL.md) ou sa version prête à imprimer [Guide PDF Render/Vercel](docs/Guide-deploiement-preproduction-Render-Vercel.pdf). Le dépôt fournit aussi `vercel.json` pour conserver `/api` sur l’origine du frontend et `npm run setup:preprod` pour générer un `.env.preprod` privé sans recopier les secrets locaux.

```bash
docker compose --env-file .env.preprod -f compose.preprod.yml up -d --build
docker compose --env-file .env.preprod -f compose.preprod.yml exec api node apps/api/src/bootstrap.js
```

L'aperçu Sites privé présente l'interface et les données fictives. L'application réelle MongoDB/Atlas + R2 s'exécute avec le serveur Node fourni : les accès externes de votre compte ne sont pas inventés ni préconfigurés dans le ZIP.

## Structure du starter

| Chemin | Contenu |
| --- | --- |
| `apps/web` | Nuxt 4, Vue 3, Tailwind 4, composants et interface FR/EN/LN |
| `apps/api/src` | Express 5, MongoDB, sessions, invitations et médias privés |
| `apps/api/test` | Tests d'intégration API et d'isolation sur un vrai processus MongoDB temporaire |
| `packages/domain` | Modèle généalogique, exemples, contrôles et disposition du graphe |
| `tests` | Tests des règles de parenté et de l'arbre |
| `infra` | Reverse proxy Caddy avec HTTPS en préproduction |
| `scripts` | Initialisation locale, copie Sites et aperçu autonome |
| `preview` | Aperçu compilé inclus dans le ZIP |
| `docs` | Architecture, déploiement, usages, sources, tests et évolutions |

`AGENTS.md`, `STATE.md`, `BACKLOG.md`, `RUNLOG.md` et `docs/CODEX_PROMPTS.md` permettent de poursuivre le projet sans perdre les choix déjà faits.

## Vérification

```bash
npm test
npm run test:api
npm run typecheck
npm run build:live
```

Le test API démarre un MongoDB temporaire avec `mongodb-memory-server-core`. Son premier lancement peut télécharger le binaire MongoDB. Aucun test ne doit viser votre base de préproduction. Les commandes et résultats réellement vérifiés à la livraison figurent dans **docs/VALIDATION.md**.

## Récupérer un accès

Un opérateur ayant accès au serveur peut mettre `ADMIN_EMAIL` à l'adresse du compte concerné et `ADMIN_PASSWORD` à son nouveau mot de passe dans l'environnement privé, recréer le conteneur API si le fichier d'environnement a changé, puis exécuter :

```bash
docker compose exec api node apps/api/src/reset-password.js
```

La commande change uniquement le mot de passe et révoque toutes les sessions de ce compte ; elle ne lui donne pas de nouveaux droits. Un parcours de récupération autonome par email reste une évolution du backlog.

## Périmètre de cette version

Le socle comprend les parcours familiaux essentiels et l’impression PDF paginée de l’arbre. L'import GEDCOM, les emails automatiques, la 2FA, l'historique complet de chaque version de fiche et la navigation interactive optimisée pour plusieurs milliers de personnes ne sont pas inclus. L'export JSON contient les fiches et les métadonnées des médias, pas les fichiers photo : les sauvegardes doivent donc couvrir **MongoDB et le stockage des images**. Les identifiants réels Atlas/R2 et le domaine de déploiement sont à renseigner dans votre environnement.
