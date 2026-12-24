# Parcours concrets

## Le patriarche et ses trois enfants
Créer le patriarche, sa partenaire et leurs trois enfants comme cinq fiches. Créer l'union du couple. Sur chaque enfant, renseigner ses deux parents. L'arbre affiche les deux adultes en première génération et les trois enfants en deuxième. Les noms de famille peuvent différer ; le nom n'est jamais utilisé pour deviner une parenté.

## Un enfant devient parent
Créer son partenaire, leur union si elle est connue, puis chaque enfant. Associer explicitement les liens parent-enfant. La troisième génération apparaît. On peut créer la filiation même sans date de mariage, même sans mariage et même lorsque l'autre parent est inconnu.

Dans une fratrie, renseigner la date de naissance de chaque enfant pour obtenir l’ordre exact de gauche à droite, de l’aîné au plus jeune. Un enfant sans date reste visible mais apparaît après ceux dont la naissance est connue. La naissance ou l’ascendance de son partenaire éventuel, ainsi que le nombre et l’âge de ses propres enfants, ne changent pas sa place parmi ses frères et sœurs.

## Deux unions successives
Créer une union avec un premier partenaire et son statut connu, puis une autre avec le second. Affecter à chaque enfant ses parents réels. Ne pas rattacher automatiquement les enfants au nouveau partenaire. Les filiations restent consultables dans la fiche, quelle que soit la proximité visuelle des cartes.

## Adoption ou tutelle
Choisir la nature correcte lors de l'ajout du lien. L'adoption et la tutelle se distinguent du lien biologique et ne consomment pas la limite des deux parents biologiques. Une même paire parent/enfant ne doit pas recevoir deux relations contradictoires ; renseigner les détails utiles dans la biographie.

## Histoire familiale
Un administrateur écrit le texte de présentation dans les réglages. Un contributeur ajoute ensuite un récit daté dans Notre histoire : origine de la famille, arrivée dans une ville, réunion marquante ou souvenir. Les textes de l'exemple sont fictifs et doivent être remplacés par des informations fournies par les proches.

## Une photographie de grand-mère
Ouvrir sa fiche, choisir l'import d'un portrait et sélectionner une photo autorisée. L'API transforme l'image et l'enregistre dans le stockage privé de cette famille. La carte et la fiche utilisent ce portrait. Le même fichier reste soumis au contrôle d'accès lorsqu'on ouvre son URL directement.

## Une cousine reçoit un accès de lecture
Depuis Administration, saisir son email et choisir Lecteur. Copier le lien privé, puis le transmettre par le canal habituel. La cousine crée son compte depuis l'invitation ; elle peut parcourir son arbre, les fiches et les souvenirs. Les boutons d'édition sont absents et le serveur refuse également une écriture manuelle.

## Un membre quitte l'espace
Retirer son adhésion dans Administration. Sa session n'accorde plus l'accès aux données de la famille sur les requêtes suivantes. Les fiches historiques de l'arbre restent présentes : retirer un compte de connexion ne supprime pas une personne de l'histoire familiale.

## Corriger une erreur
Modifier les champs de la fiche ou supprimer le lien incorrect puis ajouter le bon lien. Les vérifications empêchent qu'un descendant devienne son propre ancêtre. Une fiche racine ne peut pas être supprimée avant d'en choisir une autre ou de retirer ce choix dans les réglages.

## Retrouver une personne et suivre sa lignée
Saisir un prénom, un nom, un lieu ou une année dans la recherche, puis affiner éventuellement par genre, décès renseigné ou génération. Ouvrir la fiche pour consulter ses informations, ou choisir **Voir sa lignée** pour isoler ses ascendants, ses descendants et les partenaires qui donnent le contexte. Le sélecteur de la vue permet ensuite de n’afficher que les ascendants ou que les descendants. Une personne collatérale n’est pas incluse automatiquement : seules les filiations explicites sont suivies.

## Consulter les chiffres de la famille
Ouvrir **Les membres** pour voir le total de fiches, les hommes, les femmes, les personnes ayant choisi « Autre », les vivants et les décédés. Une date de décès renseignée place la fiche parmi les personnes décédées ; sans cette date, elle est comptée parmi les vivants. Le genre « Non précisé » est signalé séparément afin de ne pas fausser le compteur « Autres ». Ces chiffres portent uniquement sur la famille ouverte.

## Imprimer l’arbre en PDF
Ouvrir l’arbre privé ou public, appliquer si nécessaire une recherche, une vue de lignée ou un filtre de génération, puis choisir **Imprimer en PDF** sous l’arbre. L’aperçu répartit automatiquement le graphe en feuilles A4 paysage et répète une carte au bord de deux feuilles lorsque cela évite de la couper. Vérifier les repères de colonne et de rangée, choisir **Imprimer en PDF**, puis l’option d’enregistrement PDF du navigateur. Les noms, dates, cartes et liaisons restent nets au zoom ; aucun portrait privé n’est copié dans le document.

## Administrer la plateforme et les familles
Le compte central crée les familles et invite leur premier administrateur depuis une console dédiée. Il ne peut pas sélectionner ni ouvrir leurs arbres privés. Chaque compte familial reste lié à une seule famille ; la séparation ne dépend pas du masquage d'un menu.

L’administrateur familial construit l’arbre, invite les membres et peut publier une vue filtrée. La publication est désactivée par défaut et chaque personne visible doit être choisie explicitement. Les lieux, biographies, récits et photographies restent dans l’espace privé.

## Consulter la plateforme dans sa langue
Une personne ouvre la plateforme en français par défaut, puis choisit English ou Lingála. L’URL passe respectivement sous `/en` ou `/ln` et la préférence est reprise à la visite suivante. Elle continue à consulter la même famille et les mêmes fiches : les contenus saisis ne sont ni copiés ni traduits automatiquement, et l’isolation du tenant reste contrôlée par l’API.
