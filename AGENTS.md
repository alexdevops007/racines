# Consignes de développement — RACINES

## Objectif
Portail familial privé en français, avec deux arbres indépendants et une administration centrale. La confidentialité entre familles est une propriété du serveur, pas une option de l'interface.

## Avant de modifier
Lire README.md, STATE.md, CONTRACT.md et docs/ARCHITECTURE.md. Reprendre le backlog à la première étape non terminée ; ne pas réécrire le socle sans nécessité. Conserver Nuxt/Vue, Tailwind, Express, MongoDB et R2. Ne pas ajouter Redis.

## Invariants
- Une personne et ses relations appartiennent à exactement une famille. Aucune jointure automatique entre les deux arbres.
- Toute lecture/écriture familiale vérifie la session, l'appartenance actuelle et le rôle. La route ne fait jamais confiance au familyId d'un corps JSON.
- Un administrateur de famille ne peut jamais se promouvoir administrateur de plateforme.
- Les portraits et souvenirs R2 restent privés, servis après contrôle d'accès. Ne pas activer un bucket public.
- Une union ne crée pas implicitement de filiation. La filiation ne nécessite pas d'union.
- Aucun ancêtre ne peut devenir son propre descendant ; gérer plusieurs unions et un parent inconnu.
- Le mode démo est identifié et isolé. Ne jamais le présenter comme une authentification réelle.
- Aucune URI Atlas réelle, mot de passe, clé R2, session ou jeton d'invitation dans le code, les logs, les tests ou le ZIP.
- Les données de démonstration sont fictives. Les données réelles ne doivent pas être inventées.

## Validation utile
Exécuter les tests de domaine si les relations changent. Exécuter les tests API d'isolation si une route, une permission ou le stockage change. Vérifier une compilation et le typecheck frontend après une modification de composants. Vérifier mobile et clavier sur les parcours modifiés. Éviter les tests qui répètent sans valeur la structure du code.

## Livraison
Mettre à jour STATE.md, BACKLOG.md et RUNLOG.md avec les résultats réellement observés. Identifier toute connexion externe non testée. Les fichiers .env restent ignorés et le starter portable exclut l'identité du Site privé.
