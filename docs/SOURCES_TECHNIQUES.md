# Références techniques

Références officielles consultées le 18 décembre 2026 pour les choix d'intégration. Les versions réellement installées sont figées dans `package-lock.json`.

- Nuxt — [déploiement et génération de SPA](https://nuxt.com/docs/4.x/getting-started/deployment). Le build avec `ssr: false` et `nuxt generate` produit le frontend statique servi par Caddy et l'aperçu Sites.
- Tailwind CSS — [installation avec Nuxt](https://tailwindcss.com/docs/installation/framework-guides/nuxt). Intégration par le plugin Vite et l'import CSS.
- MongoDB — [options du pilote Node](https://www.mongodb.com/docs/drivers/node/current/connect/connection-options/) et [connexion Atlas](https://www.mongodb.com/docs/atlas/driver-connection/). Les connexions `mongodb+srv` utilisent TLS par défaut.
- Cloudflare R2 — [SDK AWS JavaScript v3](https://developers.cloudflare.com/r2/examples/aws/aws-sdk-js-v3/). L'API Node utilise le client S3 compatible R2 avec des identifiants côté serveur.
- Le workflow Sites distingue un hébergement statique d'un backend Worker. Ce projet utilise Sites pour l'aperçu privé et conserve le backend MongoDB sur Node, conformément à la stack demandée.

Les contrôles d'autorisation propres à RACINES se trouvent dans le code et les tests ; les liens ci-dessus ne constituent pas une certification du produit.
