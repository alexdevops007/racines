# Déployer avec Atlas et Cloudflare R2

Ce document décrit le déploiement Docker/Caddy sur un serveur Linux. Pour séparer l’API sur Render et le frontend statique sur Vercel, consulter [DEPLOIEMENT_RENDER_VERCEL.md](DEPLOIEMENT_RENDER_VERCEL.md) ou le [guide PDF](Guide-deploiement-preproduction-Render-Vercel.pdf). Le fichier `.env.preprod` commun peut être généré avec `npm run setup:preprod`, puis complété uniquement dans l’environnement privé de l’opérateur.

## 1. Choisir le serveur et le domaine

Prévoir un serveur Linux compatible Docker et Docker Compose, avec les ports 80 et 443 accessibles et un domaine pointant vers son adresse. Le conteneur Caddy du starter gère les fichiers Nuxt, le relais vers Express et les certificats HTTPS. L'API n'expose pas de port public séparé.

Le workflow Sites a servi à préparer et publier un **aperçu privé** de l'interface. Le backend Node et la connexion MongoDB utilisent le déploiement Docker décrit ici. Le starter ne dépend pas d'un compte ChatGPT pour authentifier les membres une fois déployé sur votre domaine.

## 2. Préparer Atlas

Créer un projet/cluster dédié à la préproduction, puis un utilisateur de base disposant des droits nécessaires uniquement sur `racines_preprod`. Ajouter l'adresse de sortie du serveur à la liste d'accès réseau Atlas. Dans la chaîne de connexion fournie par Atlas, encoder les caractères réservés du mot de passe si nécessaire ; garder cette chaîne dans `.env.preprod` ou un gestionnaire de secrets.

Utiliser le schéma `mongodb+srv://...`. Le pilote active TLS avec cette forme de connexion ; le starter ne désactive pas la validation des certificats. La base locale et la base de préproduction portent des noms différents et utilisent des variables séparées.

## 3. Préparer R2

Créer un bucket dédié, par exemple `racines-preprod`. Garder l'accès public désactivé : pas de `r2.dev` et pas de domaine public. Créer un jeton API R2 donnant les droits de lecture/écriture d'objets sur ce seul bucket. Renseigner l'identifiant de compte, le nom du bucket, l'identifiant d'accès et le secret dans les variables indiquées ci-dessous.

Le backend envoie les images à R2 et les lit lui-même après le contrôle d'accès. Le navigateur n'effectue pas de PUT direct vers R2 ; aucune configuration CORS du bucket n'est nécessaire pour ce parcours. L'endpoint S3 est construit à partir de l'identifiant de compte et de `r2.cloudflarestorage.com`.

## 4. Configurer

Copier `.env.preprod.example` vers `.env.preprod`, puis renseigner :

| Variable | Valeur attendue |
| --- | --- |
| `APP_ORIGIN` | URL exacte du portail, par exemple `https://famille.example.com` |
| `CADDY_SITE_ADDRESS` | Le même domaine sans chemin, par exemple `famille.example.com` |
| `MONGODB_URI` | URI privée Atlas fournie par votre cluster |
| `MONGODB_DB` | `racines_preprod` |
| `NODE_ENV` | `production` |
| `TRUST_PROXY` | `1`, car une couche Caddy précède Express |
| `STORAGE_DRIVER` | `r2` |
| `R2_ACCOUNT_ID` | Identifiant du compte Cloudflare |
| `R2_BUCKET` | Nom exact du bucket privé |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | Identifiants S3 R2 privés |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Premier compte central, mot de passe unique d'au moins 12 caractères |

Le mode de démonstration est désactivé dans l'image Docker frontend. `SEED_DEMO_PASSWORD` n'est pas nécessaire en préproduction.

## 5. Construire, démarrer et initialiser

```bash
docker compose --env-file .env.preprod -f compose.preprod.yml up -d --build
docker compose --env-file .env.preprod -f compose.preprod.yml exec api node apps/api/src/bootstrap.js
docker compose --env-file .env.preprod -f compose.preprod.yml ps
```

L'initialisation crée uniquement le compte central. Elle refuse une base contenant déjà des comptes ou des familles ; elle n'écrase aucune donnée. Se connecter ensuite sur le domaine choisi, créer chaque famille depuis la console centrale et transmettre l’invitation de son premier administrateur.

Pour consulter les logs de service sans révéler le fichier d'environnement :

```bash
docker compose --env-file .env.preprod -f compose.preprod.yml logs --tail=80 api
```

Après une modification de `.env.preprod`, relancer `up -d` pour recréer les services concernés. Pour changer le mot de passe d'un compte avec la commande opérateur, les variables ADMIN_EMAIL/ADMIN_PASSWORD doivent être celles du compte visé au moment de cette commande ; le statut administrateur n'est pas changé.

## 6. Vérifier les parcours sur le serveur

Créer deux familles depuis le compte central, puis accepter leurs invitations administrateur dans des fenêtres privées distinctes. Vérifier que chaque compte reçoit uniquement son espace et que l'ouverture d'une URL API contenant l'identifiant de l'autre famille répond 404. Le compte central doit lui aussi recevoir 404 sur les routes privées familiales. Tester ensuite une page publique filtrée, une photo privée, une tentative d'écriture avec un lecteur et la révocation d'un accès.

Téléverser un portrait synthétique pour valider la chaîne navigateur → Express → R2 → lecture protégée. Se déconnecter et vérifier que l'URL de cette photo ne s'ouvre plus. Ces contrôles se font sur le compte Atlas/R2 effectivement configuré et complètent les tests du starter.

## Sauvegardes et restauration

Les fiches et les objets média sont deux ensembles à sauvegarder. Prévoir une sauvegarde Atlas/MongoDB et une copie du bucket R2 privé à la même période. Conserver les identifiants, les documents de média et les clés d'objets côté sauvegarde complète. L'export JSON du portail exclut les clés privées et les fichiers binaires ; il sert à consulter/exporter le contenu métier, pas à restaurer seul le système.

Pour le local, sauvegarder les deux volumes avant toute migration ou suppression. Restaurer dans un environnement isolé et vérifier des portraits et des relations, puis documenter la date et le résultat. Les répertoires `node_modules`, le cache Nuxt et le dossier de compilation n'ont pas besoin de sauvegarde : ils se reconstruisent à partir du code et du fichier lock.

## Dépannage

| Symptôme | Vérification |
| --- | --- |
| Connexion refusée pour origine | `APP_ORIGIN` doit correspondre au protocole, au nom d'hôte et au port visités ; `localhost` et `127.0.0.1` sont différents |
| API indisponible | État du conteneur, santé MongoDB, URI et accès réseau Atlas |
| Session qui ne persiste pas | HTTPS en préproduction, même origine, cookie autorisé, horloge du serveur |
| Photo impossible à importer | JPEG/PNG/WebP réel, moins de 8 Mo, dimensions acceptées et paramètres R2 |
| Accès 404 à une famille | Rattachement du compte et adhésion active ; ce retour est volontaire pour un espace non autorisé |
| Seed ou bootstrap refusé | La base est déjà remplie ; choisir une base de test séparée, sans effacer votre base réelle |
| Certificat Caddy absent | DNS du domaine, ports 80/443, pare-feu, aucune autre application occupant ces ports |
