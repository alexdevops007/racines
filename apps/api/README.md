# API RACINES

API Express 5 en JavaScript ESM, Node.js 24 et pilote officiel MongoDB. Le serveur lit les variables du processus, puis le fichier `.env` à la racine du dépôt sans remplacer les variables déjà fournies. Le frontend appelle `/api` sur sa propre origine ; utilisez le proxy Nuxt en développement et le reverse proxy du déploiement. Aucun CORS ouvert n’est nécessaire.

## Configuration

| Variable | Usage |
| --- | --- |
| `PORT` | Port HTTP interne ; défaut `4000`. Conservez cette valeur avec les fichiers Docker fournis : le reverse proxy et les contrôles de santé utilisent ce même port. |
| `MONGODB_URI` | Connexion privée à MongoDB local ou Atlas. |
| `MONGODB_DB` | Nom de la base ; défaut `racines_local`. |
| `APP_ORIGIN` | Origine exacte du frontend, par exemple `http://localhost:3000`. Plusieurs origines explicites peuvent être séparées par une virgule. |
| `NODE_ENV` | `production` active les cookies Secure et impose une origine HTTPS. |
| `ALLOW_HTTP_LOCAL` | `true` uniquement pour un déploiement Docker local HTTP ; désactive Secure. Ne pas utiliser en préproduction publique. |
| `TRUST_PROXY` | `1` uniquement derrière un proxy de confiance unique, serveur API inaccessible directement ; défaut désactivé. En développement via le proxy Nuxt, conserver `0` : l’API ignore alors l’en-tête transmis et limite sur l’adresse de la socket locale. |
| `SESSION_DAYS` | Validité de la session, entre 1 et 30 jours ; défaut 7. |
| `STORAGE_DRIVER` | `local` ou `r2`. |
| `STORAGE_LOCAL_DIR` | Répertoire privé persistant des images en mode local. Un chemin relatif est résolu depuis la racine du dépôt, indépendamment du dossier de lancement ; défaut `.data/media`. Le chemin absolu Docker `/app/.data/media` est conservé. Ne jamais servir ce répertoire comme dossier statique. |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | Configuration du bucket R2 privé. Les identifiants restent dans le serveur. |

Ne publiez jamais le fichier `.env`. Les URI Atlas et les clés R2 ne doivent pas apparaître dans les variables `NUXT_PUBLIC_*` ni dans les journaux. L’API refuse une URI contenant encore `<db_password>` ou une autre valeur modèle. Une fois le mot de passe Atlas renseigné localement, contrôlez la connexion sans modifier la base avec `npm run check:db` depuis la racine.

## Initialisation

Depuis la racine du dépôt :

```bash
npm run bootstrap --workspace=@racines/api
```

La commande exige `ADMIN_EMAIL` et `ADMIN_PASSWORD` (12 caractères minimum). `ADMIN_NAME` est facultatif et vaut « Administrateur » par défaut. Elle crée uniquement le compte d’administration centrale. Après connexion, celui-ci crée chaque famille et l’invitation de son premier administrateur depuis la console de plateforme. Le bootstrap s’arrête si la base contient déjà des utilisateurs ou des familles ; il n’efface aucune donnée.

Pour une base de démonstration **séparée et vide**, renseignez `SEED_DEMO_PASSWORD`, puis :

```bash
npm run seed --workspace=@racines/api
```

Le jeu fictif contient trois comptes : `admin@racines.example.test` pour la plateforme, `kambala@racines.example.test` et `lukusa@racines.example.test` pour les deux administrations familiales. Le mot de passe est celui que vous avez choisi dans l’environnement. Le Compose local fourni utilise `NODE_ENV=development`, ce qui autorise le seed et les cookies HTTP locaux. Le seed est interdit en production/préproduction HTTPS. Pour un autre montage local utilisant `NODE_ENV=production` sur HTTP, l’exception `ALLOW_HTTP_LOCAL=true` est nécessaire et doit rester strictement locale.

Dans Docker, les commandes d’administration se lancent depuis le répertoire `/app` déjà défini par l’image : `docker compose exec api node apps/api/src/bootstrap.js` ou `docker compose exec api node apps/api/src/seed.js`. L’API reçoit les variables du fichier d’environnement au moment de la création du conteneur. Après avoir modifié `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SEED_DEMO_PASSWORD` ou une autre variable, relancez `docker compose up -d` avant d’exécuter la commande concernée. L’image ne contient pas de copie du fichier `.env`.

## Comptes et étanchéité des espaces

Le compte `isPlatformAdmin` crée et inventorie les familles via `/api/platform/*`, mais les routes privées `/api/families/:fid` lui sont refusées. Chaque compte familial possède un `familyId` fixe, en plus de son adhésion et de son rôle. L’API vérifie à chaque requête le compte actif, cette appartenance unique, l’adhésion actuelle et le rôle. Une adhésion accidentelle à une deuxième famille ne donne aucun droit. Une invitation ne peut pas rattacher un compte existant à une autre famille ni transformer un compte central en membre familial.

Un accès inconnu ou extérieur à la famille renvoie une réponse 404 générique. Les identifiants des fiches, liens, récits et médias sont toujours recherchés avec `familyId`. Les comptes lecteurs ne peuvent pas écrire ; les éditeurs peuvent gérer le contenu ; les administrateurs de famille gèrent aussi les accès, l’histoire générale, la racine et la publication de l’arbre.

## Publication publique

Une famille et chaque personne sont privées par défaut. L’administrateur familial choisit les fiches publiques, puis active l’adresse `/public/<slug>`. L’endpoint public renvoie uniquement l’identité de la famille, les noms, genres et dates des personnes choisies, ainsi que les unions et filiations dont les deux extrémités sont publiques. Il exclut les lieux, biographies, récits, comptes, audits et médias. Les objets R2 restent privés.

Les sessions sont conservées dans MongoDB : le cookie HttpOnly/SameSite contient un jeton aléatoire dont seul le hachage est stocké. La révocation d’une adhésion prend effet immédiatement, même sur une session déjà ouverte. Les requêtes d’écriture exigent l’origine autorisée et l’en-tête `X-CSRF-Token` reçu à la connexion. La connexion et l’acceptation d’invitation exigent aussi l’origine autorisée.

Les invitations expirent après 72 heures et ne sont utilisables qu’une fois. L’administrateur copie et transmet lui-même le lien ; l’API n’envoie pas d’e-mail. Pour une adresse déjà inscrite dans le même espace, l’acceptation exige le mot de passe **actuel** du compte : une invitation ne permet jamais de réinitialiser ce mot de passe.

## Photos

L’import accepte une image JPEG, PNG ou WebP de 8 Mio maximum et 40 mégapixels maximum. Le serveur décode les octets, corrige l’orientation, redimensionne dans une zone de 1 800 × 1 800 pixels, convertit en WebP et retire les métadonnées. Le contenu est stocké dans un bucket R2 privé ou dans un répertoire local privé. Les clés d’objet ne sont jamais renvoyées au navigateur.

Chaque affichage de photo passe par `/api/families/:fid/media/:id/content`, qui revérifie la session et la famille. Il n’existe ni lien public ni URL signée réutilisable indépendamment de la session. Les réponses privées portent `Cache-Control: no-store`.

L’export JSON contient les fiches et les métadonnées des médias ; il ne contient pas les octets des images. Sauvegardez séparément MongoDB et le stockage des objets.

## Réinitialisation administrative d’un mot de passe

Renseignez `ADMIN_EMAIL` avec l’adresse du compte à réinitialiser et `ADMIN_PASSWORD` avec le nouveau mot de passe, dans l’environnement privé du serveur, puis :

```bash
node apps/api/src/reset-password.js
```

Toutes les sessions de ce compte sont révoquées. Cette commande nécessite l’accès d’exploitation au serveur ; il n’existe pas de formulaire public de récupération dans cette version.

## Tests

La suite contient 24 scénarios de comportement HTTP et d’autorisation : absence de session, séparation plateforme/familles, création d’un tenant, délégation au premier administrateur, publication filtrée, cloisonnement entre familles, rôles, CSRF, origine, champs interdits, références étrangères, cycles généalogiques, dates, photos, export, révocation, invitations, déconnexion et traitement sûr de l’en-tête proxy local.

### Mode MongoDB réel

```bash
npm test --workspace=@racines/api
```

Par défaut, `mongodb-memory-server-core` télécharge puis démarre un véritable processus MongoDB 8.0.17 jetable. Il ne s’agit pas du test double ci-dessous. Le premier lancement nécessite internet. Vous pouvez choisir `MONGOMS_VERSION` ou fournir `MONGODB_TEST_URI` pour utiliser votre serveur de test. La suite crée une base temporaire `racines_test_*`, puis supprime uniquement cette base.

### Mode test double explicite

Sur un hôte où le processus MongoDB ne peut pas démarrer, utilisez :

```bash
# Bash / macOS / Linux
RACINES_TEST_DB=memory npm test --workspace=@racines/api
```

```powershell
# PowerShell
$env:RACINES_TEST_DB = 'memory'
npm test --workspace=@racines/api
Remove-Item Env:RACINES_TEST_DB
```

Ce mode utilise un adaptateur en mémoire limité aux opérations exercées. Son bandeau annonce explicitement que la persistance MongoDB n’est **pas** testée. Il vérifie les contrôleurs HTTP et les règles d’accès avec de vraies requêtes Express/Supertest, de vrais cookies, de vrais hachages de mots de passe et le vrai décodeur d’images Sharp.

### Vérification effectuée pour la livraison

Les 24 scénarios passent en mode test double. Dans l’environnement de construction, MongoDB 8.0.17 s’est arrêté avant le démarrage (topologie CPU inaccessible) et MongoDB 7.0.24 s’est arrêté avec une opération système non permise. Aucune assertion MongoDB réelle n’a donc pu être exécutée. Ces échecs n’ont pas été transformés en tests ignorés. Exécutez le mode MongoDB réel sur votre poste/CI, puis vérifiez Docker, Atlas et R2 avec vos propres paramètres.

## Limites d’exploitation connues

Le MongoDB local peut fonctionner en instance autonome. Les modifications généalogiques utilisent un verrou de famille conservé dans MongoDB pour sérialiser les écritures concurrentes ; elles ne constituent pas une transaction couvrant plusieurs collections. Une interruption serveur au milieu d’une suppression ou d’une initialisation peut nécessiter une reprise ou une vérification des références. Pour une évolution exigeant l’atomicité, prévoyez un replica set et des transactions.

La limitation de débit Express est propre à chaque processus API. Déployez une seule instance pour cette version, ou complétez avec une protection de débit partagée au niveau du proxy. Le starter ne contient pas d’envoi d’e-mails, de MFA, de restauration JSON automatisée ni de supervision externe. Les fonctions de stockage R2 sont implémentées mais n’ont pas été exercées avec un compte réel lors de cette livraison.
