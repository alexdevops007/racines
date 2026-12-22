# Prompts pour poursuivre avec Codex

Utiliser un prompt à la fois après avoir ouvert le dossier racines-famille. Les commandes et limites du starter sont décrites dans README.md et STATE.md.

## G00 — Vérifier l'installation
> Lis AGENTS.md, README.md, STATE.md et CONTRACT.md. Vérifie les dépendances, les variables .env sans afficher leurs valeurs, l'état MongoDB et les migrations d'index. Exécute les tests de relations et d'isolation. Lance le portail en mode réel. Corrige seulement les problèmes observés, puis mets à jour RUNLOG.md. Ne publie aucune donnée familiale et n'active pas le mode démo en préproduction.

Budget de travail indicatif pour ce contrôle : une session de 45–90 minutes avec un passage de diagnostic, les corrections nécessaires et un passage final. Aucun prix fournisseur n'est supposé. Ne pas répéter des tests déjà concluants sans risque concret restant.

## G01 — Ajouter nos vrais arbres
> À partir des données que je te fournis, prépare un import validé pour la famille indiquée. Conserve des identifiants distincts lorsqu'une même personne figure volontairement dans plusieurs tenants. Présente les ambiguïtés de parenté avant l'import. Ne déduis aucun lien d'un nom identique. Valide les cycles, dates et appartenances. Crée un export de sauvegarde avant toute mutation.

## G02 — Réinitialisation de mot de passe
> Ajoute un parcours de réinitialisation sécurisé avec jeton aléatoire haché, expiration courte, usage unique et réponse générique empêchant l'énumération des emails. Prépare le message sans envoyer d'email tant qu'un fournisseur n'est pas configuré. Révoque les sessions après modification. Couvre le rejeu, l'expiration et la révocation dans des tests d'intégration.

## G03 — Impression de l'arbre
> Ajoute un export SVG et PDF A3 de l'arbre de la famille active. Réutilise les permissions serveur, représente distinctement unions et filiations, laisse la légende lisible et ne coupe pas les cartes. L'export ne doit contenir aucune autre famille. Propose un aperçu avant téléchargement et conserve l'export JSON existant.

## G04 — Relecture avant préproduction
> Vérifie le déploiement compose.preprod.yml, les cookies HTTPS, l'origine autorisée, la configuration Atlas, les index, le bucket R2 privé et les sauvegardes. Lis les secrets uniquement via l'environnement et ne les affiche jamais. Teste avec des données synthétiques un administrateur central, deux administrateurs de tenants distincts et un lecteur familial. Vérifie aussi qu’une page publique ne révèle que les fiches publiées. Documente la différence entre les tests locaux et les contrôles réellement passés sur le serveur.
