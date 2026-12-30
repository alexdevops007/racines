# Backlog

## G00 — Socle livré
- Administration centrale séparée, création d’un nombre ouvert de familles nommées et délégation au premier administrateur familial.
- Invitations privées et trois rôles par famille ; un compte familial reste limité à son tenant.
- Déconnexion explicite et visible dans les en-têtes central et familial, y compris sur mobile.
- Affichage/masquage accessible du mot de passe de connexion, masqué par défaut et effacé au changement de session.
- Anciens espaces locaux « Famille paternelle » et « Famille maternelle » supprimés après contrôle de vacuité ; aucun socle neuf ne les crée.
- Arbres interactifs, fiches, unions, filiations et contrôle des cycles.
- Recherche familiale par identité, lieu ou année, filtres structurés et vue centrée sur les ascendants/descendants d’une personne.
- Classement déterministe des enfants d’une fratrie de l’aîné au plus jeune selon leur propre naissance, indépendamment du partenaire, de son ascendance et des descendants de chaque enfant.
- Statistiques de la famille dans « Les membres » : total, hommes, femmes, autres, vivants et décédés, avec genres non précisés séparés.
- Mémoire familiale, galerie et photos protégées ; MongoDB local Docker, configuration Atlas/R2, URI Atlas respectée par Compose et diagnostic de connexion sans écriture.
- Arbre public sur activation de l’administrateur familial. Sélection des fiches, copie du lien complet, consultation sans compte et désactivation vérifiées avec des données fictives.
- Correction des filiations et unions depuis la fiche d’un membre, avec recherche rapide insensible aux accents dans « Personne à relier ». Validation des références, des dates et des cycles par le serveur.
- Proxy Nuxt local compatible avec le limiteur Express sans faire confiance à une adresse cliente déclarée ; saut Caddy explicite en déploiement.
- Documentation, compilation, tests ciblés et aperçu Sites privé.
- Guide source et PDF pour une préproduction Render/Vercel, réécriture API de même origine et génération locale sécurisée de `.env.preprod`.
- Interface français/anglais/lingala avec français par défaut, routes `/fr`, `/en`, `/ln`, préférence navigateur persistante et données familiales inchangées au changement de langue.
- Mode grand écran accessible pour l’arbre privé et public, avec plein écran natif si disponible, vue de secours et sortie par `Échap`.
- Interface adaptative en portrait et paysage. Sélecteurs de branches et de générations visibles sur téléphone, navigation clavier du menu familial, commandes tactiles et zoom à deux doigts dans l’arbre.
- Placement des fratries par parents déclarés, centrage des branches, couleurs distinctes et sélection des descendants d’un parent.
- Repères accessibles dans l’arbre : couleurs et étiquettes textuelles pour les genres, bordure discontinue et mention pour les partenaires hors lignée, et légende des filiations et unions numérotées. Une présentation autonome relie uniquement deux femmes partenaires directes de la racine ; la personne présentée peut avoir des enfants, la présentatrice doit n’en avoir aucun enregistré. Le choix se fait depuis la fiche présentée, sans « Personne à relier » ni création d’union/filiation. La flèche et le nom apparaissent près de la personne présentée, et les deux fiches sont voisines sous l’origine. La légende et le PDF distinguent la présentation de la filiation.
- Repère de jumeaux/jumelles créé par association manuelle depuis la fiche : marque `×2` sur les deux cartes, explication accessible, détail dans la légende et le PDF, retrait possible. Aucune déduction par date ou parenté ; le lien ne crée pas de filiation et la version publique le masque tant que les deux personnes ne sont pas publiées.
- Origine sans parent connu seule en haut de l’organigramme, partenaires alignés dessous et chacun placé au-dessus de sa branche d’enfants ; chaque membre de lignée avec enfants ancre sa propre branche reliée à la famille complète. Pour chaque membre avec une union, son ou ses partenaires se placent dessous et les enfants restent sous le groupe parental correspondant. La rangée des enfants commence après les fiches des partenaires de chaque parent, y compris quand une seule filiation est enregistrée. Une passe finale de placement garantit au moins 72 px entre toutes les fiches dont les hauteurs se chevauchent. Deux filiations de parents déclarés forment un seul connecteur visuel : la mère porte la descente si elle est identifiée, sinon le parent de lignée avec la couleur héritée. Les deux relations parentales restent enregistrées. Les fratries restent rangées du plus âgé au plus jeune par date de naissance. Chaque union déclarée entre les deux parents donne sa couleur à leur branche d’enfants ; l’union d’un descendant ouvre une autre couleur. Aucune couleur de compagnon n’est inventée sans union parentale enregistrée. Espacement minimal de 72 px entre fiches et 160 px entre groupes de fratries. Traits de filiation à 4 px et d’union à 3,5 px, maintenus au zoom. La légende associe les couleurs aux unions. Codes d’union gardés dans les détails. Les autres partenaires n’affichent pas de numéro de génération. Présentation entre partenaires directs de l’origine enregistrée séparément des unions et filiations.
- Impression A4 paysage avec une fiche par personne, plan des grands arbres, renvois entre pages et navigation au clavier dans l’aperçu intégré.
- Légende des genres, filiations, unions et couleurs incluse dans l’aperçu imprimable en paysage.
- Démarrage authentifié d'une seule requête, chargement par rubrique, placement partagé de l'arbre, miniatures privées et cache des ressources statiques versionnées. Benchmark local et contrôles d'isolation réussis.
- Compilation statique Vercel depuis la racine ou `apps/web` avec `build:live`. Vérification des deux configurations, des scripts npm et du verrou de dépendances.

## G01 — Histoire familiale réelle
Remplacer les exemples avec les noms et renseignements fournis par chaque famille. Choisir la racine de chaque arbre, valider les filiations connues et laisser les inconnues vides. Prévoir un référent de confiance par famille. Ce travail demande des renseignements réels, pas un modèle d'IA qui invente des liens.

## G02 — Exploitation durable
Automatiser les sauvegardes chiffrées, tester une restauration Atlas + médias, ajouter supervision des erreurs, réinitialisation de mot de passe par lien à durée limitée, authentification à deux facteurs, révocation de toutes les sessions d'un compte. Ajouter une file d'emails si les invitations doivent être envoyées automatiquement (pas de Redis obligatoire).

Pour les arbres comptant des centaines de milliers ou des millions de fiches, concevoir et mesurer un rendu virtualisé ou à la demande des sous-arbres. Le canevas actuel préserve l’espace entre les cartes, mais ne garantit pas le rendu simultané d’un million de personnes lisibles.

Mesurer les performances après déploiement de la nouvelle version sur Render/Vercel et Atlas, notamment la latence entre services et le démarrage après mise en veille. Le contrôle anonyme de la préproduction existante et les comparaisons locales avec délai simulé figurent dans RUNLOG.md.

## G03 — Archives et impression
Import/export GEDCOM 7, export SVG grand format destiné à l’imprimeur, liens de sources documentaires, dates approximatives ou inconnues, changement de nom, lieux historiques et notes de fiabilité. L'export JSON du starter n'est pas un export GEDCOM.

## G04 — Grandes familles
Pagination côté serveur de l'annuaire et des médias, arbre virtualisé ou vue centrée sur une personne pour plusieurs milliers de fiches, résolution des très grandes parentèles, tests de charge, quotas de stockage. Le starter vise de petites et moyennes familles.

## G05 — Collaboration
Propositions de correction à valider, historique de version des fiches, gestion fine de l'affichage des dates et lieux des mineurs, commentaires modérés, calendrier familial, notifications opt-in. Chaque module conserve le cloisonnement familial.
