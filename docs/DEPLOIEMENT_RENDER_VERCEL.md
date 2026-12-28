# RACINES — Déploiement de préproduction

## Backend Render · Frontend Vercel · MongoDB Atlas · Cloudflare R2

**Version du guide : 28 décembre 2026**
**Application : RACINES 0.1.0**  
**Périmètre : préproduction réelle, sans données de démonstration**

> Ce guide ne contient aucun secret. Le fichier local `.env.preprod` est ignoré par Git. Il a été généré avec un nouveau mot de passe administrateur aléatoire, mais les identifiants Atlas et R2 ainsi que les URL réellement attribuées par Render et Vercel doivent être vérifiés avant le premier déploiement.

## 1. Résultat attendu

À la fin de la procédure :

- le frontend Nuxt statique est servi par un projet Vercel dédié à la préproduction ;
- toutes les requêtes navigateur vers `/api/*` restent sur le domaine Vercel et sont relayées vers Render ;
- l’API Express s’exécute comme Web Service Node sur Render ;
- MongoDB Atlas contient une base dédiée `racines_preprod` ;
- Cloudflare R2 conserve les portraits et souvenirs dans un bucket privé ;
- l’administrateur central est créé une seule fois avec `bootstrap.js` ;
- aucune famille fictive n’est installée et aucun bucket R2 n’est rendu public.

### Architecture

```text
Navigateur
    │ HTTPS : https://racines-preprod.vercel.app
    ▼
Vercel — fichiers Nuxt statiques
    │ /api/* : réécriture sans changement d’URL navigateur
    ▼
Render — API Express : https://racines-api-preprod.onrender.com
    ├── TLS ──► MongoDB Atlas / racines_preprod
    └── S3  ──► Cloudflare R2 / racines-preprod (privé)
```

Cette conservation d’une origine unique côté navigateur est obligatoire pour le fonctionnement actuel des cookies `HttpOnly`, du contrôle `Origin` et du jeton CSRF. Il ne faut pas configurer le frontend pour appeler directement l’URL `onrender.com`.

## 2. Noms proposés et valeurs à confirmer

Le dépôt contient des valeurs cohérentes entre `.env.preprod.example` et `vercel.json` :

| Élément | Valeur proposée | Action obligatoire |
| --- | --- | --- |
| Projet Vercel | `racines-preprod` | Vérifier l’URL réellement attribuée |
| URL frontend | `https://racines-preprod.vercel.app` | Reporter l’URL exacte dans `APP_ORIGIN` |
| Service Render | `racines-api-preprod` | Vérifier l’URL réellement attribuée |
| URL backend | `https://racines-api-preprod.onrender.com` | Reporter l’URL exacte dans les deux fichiers `vercel.json` |
| Base Atlas | `racines_preprod` | Conserver une base dédiée |
| Bucket R2 | `racines-preprod` | Créer un bucket privé standard |
| Région Render | `Frankfurt` conseillée | Choisir avant la création ; la région ne se change pas librement ensuite |
| Branche Git | `preprod` conseillée | Utiliser une branche stable dédiée |

Si Vercel ou Render ajoute un suffixe à un nom déjà pris, modifier les deux fichiers avant la mise en service. Ne pas continuer avec une URL supposée.

## 3. Préparation locale

### 3.1 Vérifier le projet

Depuis la racine du dépôt :

```bash
npm ci
npm test
RACINES_TEST_DB=memory npm run test:api
npm run typecheck
npm run build:live
```

Le build réel force `NUXT_PUBLIC_DEMO_MODE=false`. Les comptes Kambala/Lukusa et le sélecteur de démonstration ne doivent pas apparaître en préproduction.

### 3.2 Préparer le fichier privé

Le fichier demandé a déjà été généré localement :

```text
.env.preprod
```

Pour le recréer sur une autre copie du projet :

```bash
npm run setup:preprod
```

Le générateur :

- crée le fichier avec les droits `600` ;
- génère un mot de passe administrateur aléatoire indépendant du local ;
- peut reprendre uniquement le nom et l’adresse du compte administrateur local ;
- ne copie jamais le mot de passe local, l’URI MongoDB ni les clés R2 ;
- refuse d’écraser un `.env.preprod` existant.

Ouvrir ensuite `.env.preprod` dans VS Code et remplacer chaque occurrence `A_REMPLACER`.

### 3.3 Variables Render

| Variable | Valeur / règle |
| --- | --- |
| `APP_ORIGIN` | URL HTTPS stable du projet Vercel, sans `/` final |
| `MONGODB_URI` | URI `mongodb+srv://` de l’utilisateur Atlas de préproduction |
| `MONGODB_DB` | `racines_preprod` |
| `NODE_VERSION` | `24.22.3` dans le fichier fourni ; toute version compatible `>=24.15 <25` convient |
| `NODE_ENV` | `production` |
| `PORT` | `4000` dans le fichier fourni ; l’API écoute toujours `process.env.PORT` |
| `TRUST_PROXY` | `1`, car Render place un proxy de confiance devant Express |
| `SESSION_DAYS` | `7` |
| `STORAGE_DRIVER` | `r2` |
| `R2_ACCOUNT_ID` | Identifiant du compte Cloudflare |
| `R2_BUCKET` | `racines-preprod` |
| `R2_ACCESS_KEY_ID` | Identifiant S3 du jeton R2 |
| `R2_SECRET_ACCESS_KEY` | Secret S3 du jeton R2 |
| `ADMIN_NAME` | Nom du premier administrateur central |
| `ADMIN_EMAIL` | Adresse utilisée pour la première connexion |
| `ADMIN_PASSWORD` | Valeur aléatoire déjà générée ; conserver dans un gestionnaire de mots de passe |

`COMPOSE_PROJECT_NAME` et `CADDY_SITE_ADDRESS` servent uniquement au déploiement Docker/Caddy documenté séparément. Render peut les ignorer si elles sont importées avec le fichier.

> Ne jamais ajouter `.env.preprod` au dépôt, à un ticket, à une conversation ou au PDF. Le fichier est déjà couvert par `.gitignore`.

## 4. Préparer MongoDB Atlas

1. Créer un projet Atlas réservé à la préproduction.
2. Créer un cluster dans une région proche de Render Frankfurt lorsque l’offre choisie le permet.
3. Créer un utilisateur de base dédié, avec un mot de passe long et unique.
4. Limiter ses droits à la base `racines_preprod` avec le rôle `readWrite` sur cette base. Ne pas utiliser un compte propriétaire global pour l’application.
5. Copier l’URI `mongodb+srv://...`, encoder les caractères réservés du mot de passe, puis la placer dans `MONGODB_URI`.
6. Après création du service Render, ouvrir **Connect → Outbound** sur Render et copier toutes les plages CIDR affichées.
7. Ajouter ces plages dans **Atlas → Database & Network Access → IP Access List** avec un commentaire tel que `Render preprod Frankfurt`.

Ne pas conserver `0.0.0.0/0`. Atlas avertit qu’une plage `/0` autorise le monde entier. Si un accès temporaire depuis le poste local est nécessaire pour le bootstrap, ajouter uniquement l’adresse IP publique actuelle, puis la retirer immédiatement après.

Le premier démarrage Render peut échouer tant que ses plages sortantes ne sont pas autorisées dans Atlas. Cet échec est préférable à une ouverture globale du cluster : ajouter les CIDR Render puis relancer un déploiement manuel.

## 5. Préparer Cloudflare R2

1. Créer un bucket standard nommé `racines-preprod`.
2. Laisser **Public Development URL / r2.dev désactivé** et ne rattacher aucun domaine public.
3. Créer un jeton R2 S3 avec la permission **Object Read & Write**.
4. Limiter le jeton au seul bucket `racines-preprod`.
5. Copier une seule fois l’Access Key ID et la Secret Access Key dans `.env.preprod`.
6. Renseigner l’identifiant du compte Cloudflare dans `R2_ACCOUNT_ID`.

Le code construit actuellement l’endpoint standard :

```text
https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com
```

Ne pas choisir un bucket à juridiction spéciale EU, US ou FedRAMP sans faire évoluer `apps/api/src/storage.js`, car ces buckets exigent un endpoint différent.

Le navigateur ne contacte jamais R2 directement. Toutes les lectures repassent par Express après vérification de la session, de la famille et du rôle.

## 6. Déployer l’API sur Render

### 6.1 Créer le Web Service

Dans Render : **New → Web Service → dépôt Git RACINES**.

| Réglage Render | Valeur |
| --- | --- |
| Name | `racines-api-preprod` |
| Region | `Frankfurt` |
| Branch | `preprod` ou la branche choisie |
| Root Directory | laisser vide : la racine du monorepo est nécessaire |
| Runtime | `Node` |
| Build Command | voir ci-dessous |
| Start Command | `npm run start --workspace=@racines/api` |
| Health Check Path | `/api/health` |
| Auto-Deploy | activé sur la branche de préproduction |

Build Command :

```bash
npm ci --omit=dev --workspace=@racines/api --workspace=@racines/domain --include-workspace-root=false --no-audit --no-fund
```

L’application écoute déjà sur `0.0.0.0` et utilise `PORT`. Le `package.json` impose une version Node bornée à la majeure 24, compatible avec Render.

### 6.2 Importer l’environnement

Dans **Environment → Add variable → Import from .env**, importer `.env.preprod`, puis contrôler chaque ligne avant d’enregistrer.

Avant le déploiement, vérifier impérativement :

- aucune valeur `A_REMPLACER` ne reste ;
- `APP_ORIGIN` est l’URL Vercel finale ;
- `NODE_ENV=production` et `TRUST_PROXY=1` ;
- le bucket R2 est privé ;
- l’URI Atlas désigne `racines_preprod` et non la base locale ou la production future.

Ne pas définir de Pre-Deploy Command avec `bootstrap.js` : le bootstrap refuse volontairement une base déjà remplie et ferait échouer tous les déploiements suivants.

### 6.3 Choisir le plan

Un service gratuit peut convenir à une courte démonstration, mais Render le met en veille après une période d’inactivité et n’offre ni Shell ni One-Off Jobs. Pour une préproduction régulièrement testée, un Web Service payant est recommandé afin d’éviter le réveil lent et de pouvoir exécuter le bootstrap dans le Shell.

### 6.4 Vérifier Render

Après autorisation des plages Render dans Atlas et redéploiement :

```bash
curl -i https://racines-api-preprod.onrender.com/api/health
```

Résultat attendu : statut HTTP `200` et corps `{"status":"ok"}`.

Un `401` sur `/api/auth/session` sans cookie est normal. Une réponse `200` de santé prouve la connexion Atlas, pas encore R2.

## 7. Configurer le relais Vercel → Render

Le dépôt contient `vercel.json` et `apps/web/vercel.json`. La première réécriture de chaque fichier doit viser l’URL Render réellement attribuée :

```json
{
  "source": "/api/:path*",
  "destination": "https://racines-api-preprod.onrender.com/api/:path*"
}
```

Modifier cette destination si le sous-domaine Render diffère. La seconde réécriture renvoie les routes SPA telles que `/public/nom-famille` vers `index.html`.

Le fichier désactive explicitement la mise en cache Vercel des réécritures `/api/*`. L’API renvoie aussi `Cache-Control: no-store`. Ne pas activer de cache CDN sur les sessions, les arbres privés, les médias protégés ou les invitations.

## 8. Déployer le frontend sur Vercel

### 8.1 Créer un projet dédié

Utiliser un projet Vercel séparé nommé `racines-preprod`. Sa branche de production doit être la branche Git de préproduction. Cela fournit une URL stable. Les URL éphémères de Pull Request ne sont pas ajoutées automatiquement à `APP_ORIGIN` et leurs écritures seront donc refusées par sécurité.

Dans **Add New → Project → Import Git Repository** :

| Réglage Vercel | Valeur |
| --- | --- |
| Project Name | `racines-preprod` |
| Root Directory | Racine du dépôt ou `apps/web` pour un projet existant |
| Include source files outside of the Root Directory in the Build Step | Activé si la racine est `apps/web` |
| Framework Preset | Other |
| Install Command | Utiliser la commande du fichier `vercel.json` du répertoire choisi |
| Build Command | Utiliser la commande du fichier `vercel.json` du répertoire choisi |
| Output Directory | `apps/web/.output/public` depuis la racine ou `.output/public` depuis `apps/web` |
| Node.js Version | `24.x` |

Dans **Settings → Build and Deployment**, désactiver les anciennes surcharges des commandes et du répertoire de sortie. Vercel lit la configuration du répertoire choisi. Avec `apps/web` comme racine, le build a besoin du verrou npm commun et du paquet `packages/domain`. Les deux configurations installent les dépendances de ces espaces avec `npm ci` et appellent `npm run build:live`. Ce script force la génération statique dans `apps/web/.output/public` et désactive la démonstration.

Pour un projet existant, enregistrer les réglages puis lancer un déploiement du nouveau commit. Vérifier que `/fr` affiche la connexion et que `/api/health` répond en JSON.

### 8.2 Première URL et synchronisation

Après le premier build, noter l’URL stable attribuée par Vercel.

Si elle n’est pas exactement `https://racines-preprod.vercel.app` :

1. modifier `APP_ORIGIN` sur Render ;
2. enregistrer avec **Save and deploy** ;
3. attendre la fin du redéploiement Render ;
4. redéployer Vercel si `vercel.json` a également changé.

Ne pas mettre l’URL Render dans `APP_ORIGIN` : l’origine envoyée par le navigateur est celle de Vercel.

### 8.3 Vérifier le proxy

```bash
curl -i https://racines-preprod.vercel.app/api/health
```

Le résultat attendu est le même `200` que sur Render. Si Render répond directement mais pas Vercel, contrôler la destination dans `vercel.json` et les logs **External Origins** de Vercel.

## 9. Créer l’administrateur central

Le bootstrap doit être lancé une seule fois sur une base Atlas vide. Il crée uniquement le compte central ; il ne crée aucune famille fictive.

### Option A — service Render payant

Ouvrir le service Render → **Shell**, puis exécuter :

```bash
npm run bootstrap
```

Le message attendu confirme la création d’un administrateur central. Toute seconde exécution est refusée si la base contient déjà un compte ou une famille.

### Option B — service Render gratuit

Le plan gratuit ne propose pas de Shell ni de One-Off Job. Depuis le poste local :

1. ajouter temporairement l’IP publique du poste dans l’IP Access List Atlas ;
2. vérifier que `.env.preprod` est complet ;
3. exécuter :

```bash
node --env-file=.env.preprod apps/api/src/bootstrap.js
```

4. retirer immédiatement l’IP du poste de la liste Atlas.

Ne pas lancer `npm run seed` en préproduction. Le seed installe des personnes fictives et est volontairement distinct du bootstrap.

## 10. Recette fonctionnelle obligatoire

### 10.1 Authentification et origine

- ouvrir l’URL Vercel, jamais l’URL Render pour utiliser le portail ;
- se connecter avec `ADMIN_EMAIL` et le mot de passe de `.env.preprod` ;
- vérifier que le cookie `racines_session` est `HttpOnly`, `Secure`, `SameSite=Lax` et limité au chemin `/api` ;
- se déconnecter puis vérifier que `/api/auth/session` répond de nouveau `401` ;
- confirmer l’absence du bandeau « Démonstration · personnes fictives ».

### 10.2 Administration multi-familles

1. Créer deux familles de recette sans données personnelles réelles.
2. Inviter un administrateur différent dans chacune.
3. Accepter les invitations dans deux fenêtres privées.
4. Vérifier que chaque compte ne voit qu’une famille.
5. Vérifier qu’un identifiant de l’autre famille renvoie `404` sur une route privée.
6. Vérifier qu’un administrateur familial ne peut pas accéder à `/api/platform/families`.

### 10.3 Stockage R2 privé

1. Importer une image synthétique JPEG/PNG/WebP de moins de 8 Mo.
2. Vérifier son affichage après conversion WebP.
3. Copier son URL `/api/families/.../media/.../content`.
4. Se déconnecter et vérifier que cette URL ne livre plus l’image.
5. Confirmer dans Cloudflare que l’objet se trouve sous `families/<familyId>/...`.
6. Confirmer que le bucket ne possède ni `r2.dev` ni domaine public.

### 10.4 Arbre public

- publier uniquement quelques fiches fictives de recette ;
- vérifier `/public/<slug>` après rechargement direct ;
- confirmer l’absence des biographies, lieux privés, récits et médias ;
- désactiver ensuite la publication si elle n’est pas encore validée métier.

## 11. Exploitation et sauvegardes

Les données sont réparties entre Atlas et R2. L’export JSON du portail n’inclut pas les fichiers image et ne remplace pas une sauvegarde.

Avant toute recette importante :

- activer ou vérifier les sauvegardes Atlas adaptées au plan choisi ;
- copier/versionner les objets du bucket R2 dans une cible privée ;
- consigner ensemble la date de sauvegarde Atlas et celle de R2 ;
- tester une restauration dans une autre base et un autre bucket ;
- ne jamais restaurer une sauvegarde de production dans la préproduction sans autorisation et anonymisation.

Pour un rollback applicatif : utiliser le rollback Render et promouvoir un déploiement Vercel antérieur correspondant. Un rollback du code ne restaure ni Atlas ni R2.

## 12. Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `502` ou health check en échec sur Render | URI Atlas invalide ou IP Render non autorisée | Lire les logs, ajouter toutes les plages **Connect → Outbound**, vérifier `MONGODB_URI` |
| `403 ORIGIN_INVALID` | `APP_ORIGIN` différent de l’URL Vercel visitée | Utiliser l’origine exacte, protocole compris, sans chemin |
| Session perdue après connexion | appel direct à Render, cookie bloqué ou HTTPS absent | Utiliser uniquement le domaine Vercel et le proxy `/api` |
| `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` | proxy présent mais `TRUST_PROXY` incorrect | Vérifier `NODE_ENV=production` et `TRUST_PROXY=1`; ne pas utiliser `true` sans limite |
| Toutes les personnes partagent une même limite de débit | chaîne de proxies Vercel/Render vue comme une adresse commune | Ne pas relâcher la confiance proxy ; mesurer puis faire évoluer vers une liste de proxies explicite si nécessaire |
| `Missing script: "build:live"` | Ancienne révision ou mauvais répertoire | Vérifier que le commit déployé contient `apps/web/package.json` et le `vercel.json` du répertoire sélectionné |
| `/public/<slug>` renvoie 404 après rechargement | fallback SPA absent | Vérifier la réécriture vers `/index.html` dans le `vercel.json` du répertoire sélectionné |
| `/api/health` fonctionne sur Render mais pas sur Vercel | mauvaise destination externe | Corriger l’URL `onrender.com` dans `vercel.json`, redéployer Vercel |
| Photo impossible à importer | valeurs R2 erronées, mauvais bucket ou token insuffisant | Vérifier les quatre variables R2 et la permission Object Read & Write sur ce bucket |
| R2 fonctionne sauf avec un bucket à juridiction | endpoint spécifique non pris en charge | Utiliser un bucket standard ou adapter explicitement `storage.js` |
| Bootstrap refusé | base non vide ou email/mot de passe invalide | Ne rien supprimer ; vérifier si le compte existe déjà et employer la procédure de réinitialisation |
| API lente après inactivité | mise en veille du plan Render gratuit | Attendre le réveil ou passer à un service payant pour une préproduction stable |

## 13. Checklist de mise en service

- [ ] `.env.preprod` reste ignoré par Git et protégé en `600`.
- [ ] Toutes les valeurs `A_REMPLACER` ont disparu.
- [ ] Les URL réelles Render/Vercel correspondent à `vercel.json` et `APP_ORIGIN`.
- [ ] Le frontend est compilé avec le mode démo désactivé.
- [ ] Atlas utilise une base et un utilisateur dédiés à la préproduction.
- [ ] Atlas n’autorise pas `0.0.0.0/0`.
- [ ] Toutes les plages sortantes Render nécessaires sont autorisées.
- [ ] Le bucket R2 est privé et le jeton est limité à ce bucket.
- [ ] `GET /api/health` répond `200` via Render et via Vercel.
- [ ] Le bootstrap a été exécuté une seule fois.
- [ ] Connexion, déconnexion, CSRF, invitations et rôles sont recettés.
- [ ] Deux familles fictives de recette ont confirmé l’isolation serveur.
- [ ] Une image synthétique a validé R2 et devient inaccessible après déconnexion.
- [ ] Une restauration Atlas + R2 est planifiée et documentée.

## 14. Sources officielles consultées

Sources vérifiées le 19 décembre 2026 :

- Render — [Déployer une application Node/Express](https://render.com/docs/deploy-node-express-app)
- Render — [Web Services](https://render.com/docs/web-services) et [health checks](https://render.com/docs/health-checks)
- Render — [Variables et import `.env`](https://render.com/docs/configure-environment-variables)
- Render — [Plages IP sortantes](https://render.com/docs/outbound-ip-addresses)
- Render — [Version Node](https://render.com/docs/node-version)
- Render — [Limites du plan gratuit](https://render.com/docs/free) et [accès Shell](https://render.com/docs/ssh)
- Vercel — [Nuxt et génération statique](https://vercel.com/docs/frameworks/full-stack/nuxt)
- Vercel — [Monorepos](https://vercel.com/docs/monorepos) et [réglages de build](https://vercel.com/docs/builds/configure-a-build)
- Vercel — [Réécritures vers une origine externe](https://vercel.com/docs/routing/rewrites)
- Vercel — [Configuration `vercel.json` et fallback SPA](https://vercel.com/docs/project-configuration/vercel-json)
- MongoDB Atlas — [IP Access List](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
- Cloudflare R2 — [S3](https://developers.cloudflare.com/r2/get-started/s3/) et [jetons limités au bucket](https://developers.cloudflare.com/r2/api/tokens/)

---

**Document généré pour RACINES — Notre maison de famille.**  
Les connexions réelles Render, Vercel, Atlas et R2 ne sont pas exécutées par la génération de ce guide. Elles doivent être recettées avec les comptes et domaines choisis par l’opérateur.
