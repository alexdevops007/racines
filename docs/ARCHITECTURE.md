# Architecture et règles métier

## Organisation

Le navigateur affiche une application Nuxt 4 / Vue 3 avec trois parcours distincts : administration centrale, espace familial privé et arbre public filtré. Caddy sert les fichiers compilés et relaie `/api/*` vers Express. Les cookies restent sur la même origine. Le backend se connecte à MongoDB via le pilote officiel et à un bucket R2 privé via son API S3 ; en local, un volume privé remplace R2. Aucun Redis n'est requis.

La préproduction gérée peut employer une topologie équivalente sans Caddy : Vercel sert la compilation Nuxt statique et réécrit `/api/*` vers l’API Render. L’URL ne change pas dans le navigateur, de sorte que les cookies `HttpOnly`, le contrôle d’origine et CSRF restent sur l’origine Vercel. Le fallback SPA Vercel renvoie les routes publiques directes vers `index.html`. Les réponses `/api` ne doivent pas être mises en cache par le CDN. Render reste le seul composant à connaître Atlas et R2.

```mermaid
flowchart TD
  U["Navigateur familial"] --> W["Caddy : HTTPS et frontend Nuxt"]
  W --> API["Express : session, famille, rôle"]
  API --> DB["MongoDB local ou Atlas"]
  API --> PHOTO["Photos privées : volume local ou R2"]
```

Le frontend est une SPA : il n'incorpore aucune donnée familiale réelle dans le HTML compilé. Les photographies de démonstration et les jeux fictifs sont des ressources illustratives connues, sans lien avec les fiches réelles de production. Les routes de l’interface portent un préfixe de langue, sans fragment `#` : `/fr`, `/en` et `/ln`, y compris pour les pages publiques et les invitations. Le fallback SPA de Caddy et de Vercel rend chaque URL directement ouvrable.

La reprise d’une session utilise `/api/workspace`. À la connexion ou à l’acceptation d’une invitation, le paramètre `workspace=1` joint les mêmes données à la réponse d’authentification. Une seule requête vérifie l’appartenance actuelle puis renvoie la famille et le graphe ou le catalogue central. Les récits, médias, comptes et journal sont demandés par rubrique. Les ressources Nuxt portant une empreinte de contenu bénéficient d’un cache navigateur de longue durée dans les configurations Vercel et Caddy. Les données JSON et les fichiers privés continuent d’être servis avec `no-store`.

Le français est la langue initiale et la langue de repli. Une visite sans préfixe reprend la préférence du navigateur conservée pendant un an dans `localStorage` et dans le cookie non sensible `racines_locale`, ou choisit le français si aucune préférence n’existe. L’URL reste prioritaire lorsqu’un préfixe explicite est fourni. Le sélecteur met à jour l’URL, la préférence et l’attribut `lang` du document ; les dates utilisent la locale correspondante.

Cette préférence ne fait pas partie du périmètre d’autorisation et ne modifie aucune donnée métier. Les routes API restent sans locale, les documents MongoDB ne sont pas dupliqués et le changement de langue conserve la même session, le même `familyId` et les mêmes fiches. Les contenus rédigés par les familles restent dans leur langue de saisie ; l’application traduit uniquement son interface et ses libellés.

La configuration MongoDB de production exige une URI et un nom de base explicites. Les marqueurs laissés par le générateur Atlas, notamment `<db_password>`, sont refusés avant l’ouverture réseau. Le Compose local transmet `MONGODB_URI` lorsqu’elle est définie, ce qui permet d’utiliser Atlas sans que l’adresse soit remplacée silencieusement par celle du conteneur MongoDB. La commande `npm run check:db` effectue uniquement un `ping` et ne journalise jamais l’URI privée.

## Modèle familial

Une **Family** est un tenant nommé et un espace d'autorisation. Le super-administrateur crée ce tenant et produit l’invitation de son premier administrateur, sans devenir membre de la famille. Une **Person** est une fiche généalogique et n'est pas forcément un compte de connexion. Un **User** est un compte ; une **Membership** lui donne un rôle dans un espace. On peut enregistrer un grand-parent décédé ou un enfant dans l'arbre sans créer de compte pour cette personne.

Une **Union** réunit deux personnes et précise un statut ainsi que des dates facultatives. Un **ParentLink** relie un parent à un enfant avec une nature biologique, adoptive ou tutélaire. Les deux concepts restent indépendants : le mariage n'ajoute pas d'enfant, et un enfant peut avoir des parents qui ne se sont jamais mariés. Une personne peut avoir plusieurs unions avec des partenaires différents.

Les personnes sont affichées une fois. Le moteur groupe les partenaires lorsqu'ils peuvent partager une génération, place les descendants en dessous et attribue des couloirs aux liens de parenté pour réduire les ambiguïtés entre branches. Les personnes isolées sont conservées dans la vue. La racine privilégie la personne choisie sans masquer les autres membres. Des pedigrees fortement entrecroisés peuvent demander une navigation spécialisée ; le graphe actuel convient aux premières centaines de fiches selon la taille de l'écran, sans garantie de performance chiffrée.

À l’intérieur d’une même fratrie explicite, les unités enfant/partenaire sont ordonnées de gauche à droite par la propre date de naissance de chaque enfant, de l’aîné au plus jeune. La naissance et l’ascendance du partenaire, comme le nombre, l’âge ou la disposition des descendants, sont exclus du calcul de ce rang. Les dates connues précèdent les dates absentes ; en cas d’égalité ou d’absence, le nom puis l’identifiant assurent un ordre déterministe sans inventer une date.

La recherche et ses filtres travaillent sur les fiches déjà chargées pour la famille autorisée, jamais sur un index global. Une personne trouvée peut devenir le centre d’une vue de lignée : le domaine parcourt récursivement les liens parent-enfant explicites vers les ascendants, les descendants ou les deux, puis ajoute les partenaires uniquement comme contexte. Cette vue ne transforme jamais une union en filiation et ne traverse aucune relation portant un autre `familyId`. Sur la page publique, le même calcul reçoit seulement le sous-ensemble déjà filtré par l’API publique.

Les statistiques de la page des membres sont calculées sur ce même sous-ensemble familial déjà autorisé, avec une vérification explicite du `familyId`. Elles séparent total, hommes, femmes, autre, genre non précisé, vivants et décédés. La présence d’une date de décès est l’unique indicateur de décès disponible dans ce modèle ; son absence classe actuellement la fiche parmi les vivants.

Le placement commun à l’écran et à l’impression regroupe les fratries par parents déclarés et centre les parents sur la largeur de leur branche. Chaque fratrie conserve son ordre de naissance. L’aperçu PDF reprend le graphe visible dans une iframe locale. Il adapte les distances entre fiches, puis répartit les personnes sur des feuilles A4 paysage par génération et position horizontale. Une personne figure sur une seule feuille. Les relations entre feuilles reçoivent un renvoi à chaque extrémité. Les branches très denses disposent d’un répertoire de liens. Les connecteurs SVG et les textes restent vectoriels. Les portraits restent dans l’espace familial.

Les dates inconnues restent vides ; une date renseignée doit être une vraie date ISO. Le contrôle évite les cycles, les références croisées entre familles, les auto-relations, les doublons, plus de deux parents biologiques, les dates de naissance/décès incohérentes et les unions entre ancêtre et descendant. La qualité historique des liens reste à valider avec les proches.

## Cloisonnement

Les collections métier portent `familyId`. Les requêtes sur une fiche utilisent le couple `{familyId, id}` ; un identifiant valide de l'autre famille ne suffit donc jamais. Les identifiants présents dans le corps d'une requête ne remplacent pas la famille déterminée par l'URL et l'autorisation serveur. Les parents, partenaires et photos référencés sont contrôlés dans la même famille.

Un compte familial porte aussi son `familyId` de rattachement. L'API exige à la fois ce rattachement et une adhésion active. Une adhésion ajoutée par erreur à une autre famille ne suffit pas à élargir l'accès. Les comptes centraux explicitement créés avec `isPlatformAdmin` utilisent exclusivement les routes `/api/platform/*` et ne peuvent pas ouvrir `/api/families/:fid`. Un administrateur familial ne peut pas modifier ce statut.

Lorsqu'une personne existe dans plusieurs familles, des fiches indépendantes préservent les périmètres. Les arbres ne se fusionnent pas et ne partagent pas automatiquement leurs photos ou récits.

L'isolation est **applicative**, avec une base et des collections communes. Les opérateurs autorisés de la base disposent d'un accès technique plus large, mais le compte central de l’application n’a pas d’accès implicite au contenu des tenants. Un déploiement avec bases séparées par famille est une évolution possible si un niveau d'isolation opérationnelle différent est souhaité.

## Authentification et médias

- Mots de passe hachés avec scrypt et un sel aléatoire ; jamais renvoyés au navigateur.
- Le formulaire masque le mot de passe par défaut, propose un bouton accessible pour l’afficher temporairement et efface sa valeur locale à chaque changement de session.
- Jeton de session aléatoire, haché dans MongoDB ; cookie HttpOnly et SameSite=Lax, Secure en préproduction HTTPS.
- Déconnexion explicite dans les en-têtes central et familial ; l’API révoque la session avant le retour à l’écran de connexion.
- Origine contrôlée pour les écritures, jeton CSRF pour les opérations authentifiées et limites de tentatives de connexion.
- Invitations hachées, expirant après 72 heures et consommées une fois. Le détenteur d'une invitation vers un compte existant doit aussi connaître le mot de passe de ce compte.
- Relecture de l'appartenance et du rôle à chaque requête familiale ; pas de rôle durable seulement dans le navigateur.
- Normalisation des images avec sharp, limitation de taille/pixels, suppression des métadonnées et lecture via une route authentifiée sans cache partagé.
- Miniature WebP privée, de 640 px maximum, stockée à l'import et lue après les mêmes contrôles que l'image complète. Les anciens enregistrements peuvent produire la miniature à la demande. Les deux clés restent internes et les deux objets sont supprimés avec le média.
- Audit familial des opérations, limité aux 100 événements les plus récents dans l'écran.
- Publication désactivée par défaut. L’administrateur familial peut remplacer la sélection des fiches visibles avec `publicPersonIds`. Le serveur contrôle les identifiants dans la famille avant de modifier les indicateurs de visibilité. La page publique reçoit le nom et la description de la famille, les noms, genres et dates des personnes choisies et leurs liens communs. Les lieux, biographies, récits et médias restent privés.

Les clés des objets R2 et les secrets de connexion ne sont pas inclus dans les réponses métier. L'export fournit les métadonnées utiles, sans convertir les images en ressources publiques.

## Cohérence et limites

Les changements du graphe sont sérialisés par un verrou à durée limitée dans MongoDB pour réduire les modifications concurrentes contradictoires. Le MongoDB local ne nécessite pas de replica set. Il n'y a pas de transaction distribuée englobant MongoDB et R2 : une exploitation avancée doit prévoir une réconciliation des éventuels objets orphelins après panne réseau.

Le limiteur de requêtes intégré compte les tentatives dans le processus API. Le déploiement fourni utilise une seule instance. Un déploiement multi-instance doit ajouter un contrôle partagé au niveau du proxy ou un mécanisme adapté, sans supposer que les compteurs locaux se synchronisent.

En développement, Nitro relaie `/api` et ajoute `X-Forwarded-For`, mais Express conserve `trust proxy=false` et ignore cet en-tête : tous les appels du proxy local partagent donc la clé de limitation de la socket. Derrière Caddy, l’API n’est pas publiée directement et `TRUST_PROXY=1` autorise exactement ce saut afin de retrouver l’adresse cliente. La validation reste active en production pour signaler une couche proxy non déclarée.

Sur la topologie Vercel → Render, `TRUST_PROXY=1` déclare le proxy Render directement connecté. Selon la chaîne `X-Forwarded-For` effectivement observée, la limitation peut voir l’adresse de sortie Vercel plutôt que l’utilisateur final. Il ne faut pas élargir aveuglément la confiance proxy pour corriger cela : mesurer les en-têtes fournis, puis faire évoluer vers une fonction de confiance explicite si une granularité par utilisateur devient nécessaire.

Cette version ne propose ni import GEDCOM, ni export SVG grand format destiné à l’imprimeur, ni workflow de validation des corrections. Elle fournit en revanche l’impression PDF A4 paginée de l’arbre affiché. Le détail des extensions se trouve dans BACKLOG.md. Les tests de livraison et les connexions externes réellement vérifiées sont distingués dans VALIDATION.md.
