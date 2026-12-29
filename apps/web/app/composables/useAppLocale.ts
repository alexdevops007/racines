import {
  localeFromPath,
  localePath as buildLocalePath,
  pathWithoutLocale,
} from "@racines/domain";

export type AppLocale = "fr" | "en" | "ln";

export const appLocales: Array<{ code: AppLocale; label: string }> = [
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
  { code: "ln", label: "Lingála" },
];

const translations: Record<Exclude<AppLocale, "fr">, Record<string, string>> = {
  en: {
    Language: "Language",
    "Notre maison de famille": "Our family home",
    "Arbre généalogique": "Family tree",
    "Les membres": "Family members",
    "Notre histoire": "Our story",
    Souvenirs: "Memories",
    Administration: "Administration",
    "Administration centrale": "Central administration",
    "Super-administrateur": "Platform administrator",
    "Se déconnecter": "Sign out",
    "Espace privé": "Private area",
    "Arbre généalogique public": "Public family tree",
    "Votre maison de famille se prépare…": "Preparing your family home…",
    "UN HÉRITAGE QUI NOUS RASSEMBLE": "A LEGACY THAT BRINGS US TOGETHER",
    "Les racines nous unissent. Les histoires nous font grandir.":
      "Roots connect us. Stories help us grow.",
    "Un espace intime pour ceux qui comptent. Votre famille, ses liens, ses souvenirs.":
      "A private place for those who matter. Your family, its bonds and memories.",
    "Un espace privé, sur invitation uniquement":
      "A private, invitation-only space",
    "Bienvenue dans la famille.": "Welcome to the family.",
    "Heureux de vous retrouver.": "Welcome back.",
    "Choisissez votre nom et votre mot de passe pour accepter cette invitation.":
      "Choose your name and password to accept this invitation.",
    "Connectez-vous pour retrouver votre espace familial.":
      "Sign in to access your family space.",
    "Votre nom": "Your name",
    "Adresse e-mail": "Email address",
    "Mot de passe": "Password",
    "Prénom et nom": "First and last name",
    "Votre mot de passe": "Your password",
    "12 caractères minimum": "At least 12 characters",
    "Afficher le mot de passe": "Show password",
    "Masquer le mot de passe": "Hide password",
    "Rejoindre ma famille": "Join my family",
    "Entrer dans mon espace": "Enter my space",
    "Pour obtenir un accès ou réinitialiser votre mot de passe, contactez l’administrateur de votre famille.":
      "To request access or reset your password, contact your family administrator.",
    "Revenir à la démonstration": "Return to the demo",
    "Chaque famille mérite un lieu pour se raconter.":
      "Every family deserves a place to tell its story.",
    "VOTRE ESPACE FAMILIAL": "YOUR FAMILY SPACE",
    "Choisir un espace familial": "Choose a family space",
    "Navigation principale": "Main navigation",
    "Fermer le menu": "Close menu",
    "Ouvrir le menu": "Open menu",
    "Mon espace": "My space",
    "Notre cercle privé": "Our private circle",
    "Nos souvenirs restent entre nous.": "Our memories stay private.",
    "Démonstration · personnes fictives": "Demo · fictional people",
    "Explorer en tant que": "Explore as",
    "Administrateur central": "Platform administrator",
    "Votre espace se prépare.": "Your space is being prepared.",
    "Un administrateur doit vous rattacher à votre famille.":
      "An administrator must connect your account to your family.",
    "membres de la famille": "family members",
    générations: "generations",
    unions: "unions",
    Exporter: "Export",
    "Écrire un récit": "Write a story",
    "Ajouter des photos": "Add photos",
    "Inviter un proche": "Invite a relative",
    "Ajouter un proche": "Add a relative",
    "EN QUELQUES CHIFFRES": "AT A GLANCE",
    "La famille aujourd’hui": "The family today",
    Membres: "Members",
    Hommes: "Men",
    Femmes: "Women",
    Autres: "Other",
    Vivants: "Living",
    Décédés: "Deceased",
    "Aucun membre trouvé.": "No family member found.",
    "Essayez un autre nom ou ajoutez votre premier proche.":
      "Try another name or add your first relative.",
    "Le premier chapitre reste à écrire.": "The first chapter is yet to be written.",
    "Le fil de nos souvenirs": "Our memory timeline",
    "Les moments qui nous ont façonnés.": "The moments that shaped us.",
    "Le livre des moments partagés": "Our shared moments",
    "Faisons une place à nos souvenirs.": "Let’s make room for our memories.",
    "Les visages de l’arbre": "Faces in the tree",
    "Portraits fictifs illustrant la démonstration.":
      "Fictional portraits illustrating the demo.",
    "Vous administrez cet espace familial.":
      "You administer this family space.",
    "Notre espace": "Our space",
    "Son identité et ses origines.": "Its identity and origins.",
    "Nom de la famille": "Family name",
    "Origine de l’arbre": "Tree origin",
    Confidentialité: "Privacy",
    "À chacun sa place": "A role for everyone",
    "Des droits simples, choisis avec soin.": "Simple, carefully chosen permissions.",
    Administrateur: "Administrator",
    Contributeur: "Contributor",
    Lecteur: "Reader",
    "Les accès à cette famille": "Access to this family",
    "La vie de notre espace": "Activity in our space",
    "Les dernières modifications de cette famille.":
      "The latest changes in this family.",
    "En notre mémoire": "In loving memory",
    Modifier: "Edit",
    "Son histoire": "Their story",
    "Ses parents": "Parents",
    "Ses unions": "Partners and unions",
    "Ses enfants": "Children",
    Prénom: "First name",
    Nom: "Last name",
    Genre: "Gender",
    "Non précisé": "Not specified",
    Femme: "Woman",
    Homme: "Man",
    Autre: "Other",
    "Profession ou activité": "Occupation or activity",
    "Date de naissance": "Date of birth",
    "Date de décès": "Date of death",
    "si applicable": "if applicable",
    "Lieu de naissance": "Place of birth",
    "Lieu de résidence": "Place of residence",
    "Quelques mots sur cette personne": "A few words about this person",
    "Afficher cette personne dans l’arbre public":
      "Show this person in the public tree",
    Enregistrer: "Save",
    Annuler: "Cancel",
    Supprimer: "Delete",
    Conserver: "Keep",
    "Quel lien souhaitez-vous ajouter ?": "Which relationship do you want to add?",
    "Personne à relier": "Person to connect",
    "Une union / un mariage": "A partnership / marriage",
    "Nature de l’union": "Type of union",
    Mariage: "Marriage",
    Union: "Partnership",
    Séparation: "Separation",
    Divorce: "Divorce",
    Veuvage: "Widowhood",
    "Début de l’union": "Union start",
    "Fin de l’union": "Union end",
    "Type de filiation": "Parent relationship type",
    "Filiation biologique": "Biological parenthood",
    Adoption: "Adoption",
    Tutelle: "Guardianship",
    "Titre du récit": "Story title",
    Catégorie: "Category",
    Souvenir: "Memory",
    "Nos origines": "Our origins",
    "Grand moment": "Milestone",
    Date: "Date",
    facultative: "optional",
    "Votre récit": "Your story",
    "Choisir une photo": "Choose a photo",
    "Choisir une autre photo": "Choose another photo",
    Titre: "Title",
    Légende: "Caption",
    "Utiliser comme portrait de": "Use as portrait for",
    "Aucun · photo de souvenir": "None · memory photo",
    "Nom de l’espace familial": "Family space name",
    "Une phrase pour nous décrire": "A sentence describing us",
    "L’histoire de notre famille": "Our family history",
    "Personne à l’origine de l’arbre": "Person at the origin of the tree",
    "À définir": "To be defined",
    "Activer l’arbre public": "Enable the public tree",
    "Adresse publique": "Public address",
    "Lien public": "Public link",
    "Toute personne ayant le lien peut consulter les fiches sélectionnées sans compte.":
      "Anyone with the link can view the selected records without an account.",
    "Personnes visibles": "Visible people",
    "Sélectionnez au moins une personne pour publier l’arbre.": "Select at least one person to publish the tree.",
    "Désactiver le lien": "Disable the link",
    "Publier l’arbre": "Publish the tree",
    "Aucune fiche publiée pour le moment.": "No records have been published yet.",
    "Adresse e-mail de votre proche": "Your relative’s email address",
    "Son rôle dans cet espace": "Their role in this space",
    "Créer l’invitation": "Create invitation",
    "Lien d’invitation": "Invitation link",
    "Le lien a été copié.": "The link was copied.",
    "Sélectionnez le lien pour le copier manuellement.":
      "Select the link to copy it manually.",
    "Une date à raconter": "A date to remember",
    "Une fiche a été créée": "A profile was created",
    "Une fiche a été mise à jour": "A profile was updated",
    "Une fiche a été supprimée": "A profile was deleted",
    "Un lien de filiation a été ajouté": "A parent-child link was added",
    "Un lien de filiation a été modifié": "A parent-child link was updated",
    "Une union a été modifiée": "A partnership was updated",
    "Une union a été enregistrée": "A partnership was recorded",
    "Un récit a été ajouté": "A story was added",
    "Un récit a été mis à jour": "A story was updated",
    "Une photo a été ajoutée": "A photo was added",
    "Une invitation a été créée": "An invitation was created",
    "Des droits ont été modifiés": "Access rights were changed",
    "Un accès a été retiré": "Access was removed",
    "L’espace a été mis à jour": "The family space was updated",
    "Une modification a été enregistrée": "A change was recorded",
    "Arbre généalogique de la famille": "Family genealogy tree",
    "Notre arbre généalogique": "Our family tree",
    "Lignée de {name}": "Lineage of {name}",
    personne: "person",
    personnes: "people",
    "dans cette vue": "in this view",
    "fratries de l’aîné au plus jeune": "siblings from oldest to youngest",
    "Lignée complète": "Full lineage",
    Ascendants: "Ancestors",
    Descendants: "Descendants",
    "Toutes les générations": "All generations",
    génération: "generation",
    "Tout commence par une personne.": "It all starts with one person.",
    "Ajoutez le patriarche, la matriarche ou la personne à l’origine de votre histoire.":
      "Add the person at the origin of your story.",
    "Personne recherchée": "Selected person",
    "À l’origine de l’arbre": "Tree origin",
    Filiation: "Parentage",
    "Déplacez-vous dans l’arbre": "Move around the tree",
    Dézoomer: "Zoom out",
    Zoomer: "Zoom in",
    "Ajuster l’arbre à l’écran": "Fit tree to screen",
    "Grand écran": "Full screen",
    "Afficher l’arbre en grand écran": "View the tree full screen",
    "Quitter le grand écran": "Exit full screen",
    "Imprimer en PDF": "Print PDF",
    "Imprimer l’arbre en PDF": "Print the tree to PDF",
    "Imprimer ou enregistrer en PDF": "Print or save as PDF",
    "Aperçu de l’arbre": "Tree preview",
    Agrandir: "Zoom in",
    Ajuster: "Fit",
    "Feuille {current} sur {total}": "Sheet {current} of {total}",
    "Colonne {column}/{columns} · rangée {row}/{rows}":
      "Column {column}/{columns} · row {row}/{rows}",
    "PDF vectoriel · A4 paysage": "Vector PDF · A4 landscape",
    "Généré le {date}": "Generated on {date}",
    "Revenir à l’arbre complet": "Return to the full tree",
    "Retrouver l’origine": "Find the tree origin",
    "Recentrer la personne recherchée": "Center the selected person",
    "Rechercher et filtrer les membres": "Search and filter family members",
    "Adresse e-mail ou mot de passe incorrect.": "Incorrect email address or password.",
    "Ce compte ne peut pas accepter cette invitation. Contactez l’administrateur central.":
      "This account cannot accept this invitation. Contact the platform administrator.",
    "Cet élément est introuvable ou inaccessible.": "This item could not be found or accessed.",
    "Cet élément existe déjà. Rechargez la page.": "This item already exists. Reload the page.",
    "Cette action est réservée aux administrateurs de la famille.":
      "This action is restricted to family administrators.",
    "Cette adresse appartient déjà à un autre périmètre d’administration.":
      "This address already belongs to another administration area.",
    "Cette adresse possède déjà un compte. Utilisez son mot de passe actuel.":
      "This address already has an account. Use its current password.",
    "Cette image ne peut pas être décodée. Utilisez une photo JPEG, PNG ou WebP valide, de moins de 40 mégapixels.":
      "This image cannot be decoded. Use a valid JPEG, PNG or WebP image under 40 megapixels.",
    "Cette invitation a déjà été utilisée.": "This invitation has already been used.",
    "Cette invitation est expirée, déjà utilisée ou invalide.":
      "This invitation has expired, has already been used or is invalid.",
    "Cette personne dispose déjà d’un accès à cette famille.":
      "This person already has access to this family.",
    "Choisissez d’abord une autre personne à la racine de cet arbre.":
      "Choose another person as the root of this tree first.",
    "Choisissez une photo à importer.": "Choose a photo to upload.",
    "Conservez au moins un administrateur dans cette famille.":
      "Keep at least one administrator in this family.",
    "Import limité à une image de 8 Mo, avec son titre et sa légende.":
      "Upload is limited to one 8 MB image with its title and caption.",
    "La fin de l’union ne peut pas précéder son début.":
      "The partnership end cannot be before its start.",
    "La session de sécurité a changé. Rechargez la page.":
      "The security session has changed. Reload the page.",
    "Le compte d’administration centrale ne peut pas devenir membre d’une famille.":
      "The central administration account cannot become a family member.",
    "Le format de la requête est invalide.": "The request format is invalid.",
    "Le formulaire est trop volumineux.": "The form is too large.",
    "Origine de la requête non autorisée.": "The request origin is not allowed.",
    "Ressource introuvable.": "Resource not found.",
    "Seul un administrateur familial peut publier une personne.":
      "Only a family administrator can publish a person.",
    "Trop de requêtes. Réessayez dans une minute.":
      "Too many requests. Try again in one minute.",
    "Trop de tentatives. Réessayez dans 15 minutes.":
      "Too many attempts. Try again in 15 minutes.",
    "Votre accès permet uniquement la consultation.": "Your access is read-only.",
    "Votre session a expiré. Reconnectez-vous.": "Your session has expired. Sign in again.",
    "Le service est temporairement indisponible. Réessayez dans quelques instants.":
      "The service is temporarily unavailable. Try again shortly.",
    "Rechercher une personne dans cette famille": "Search for a person in this family",
    "Nom, prénom, lieu ou année…": "Name, place or year…",
    "Nom, prénom ou année…": "Name or year…",
    Filtres: "Filters",
    "Tout effacer": "Clear all",
    "Tous les genres": "All genders",
    "Information de décès": "Death information",
    "Toutes les fiches": "All records",
    "Décès non renseigné": "No death recorded",
    "Personne décédée": "Deceased person",
    "Génération dans l’arbre": "Generation in the tree",
    "Résultats de la recherche": "Search results",
    "40 premiers résultats affichés": "First 40 results shown",
    "Aucun membre ne correspond à ces critères.":
      "No family member matches these criteria.",
    "Voir la fiche": "View record",
    "Voir sa lignée": "View lineage",
    "UNE HISTOIRE À TRANSMETTRE": "A STORY TO PASS ON",
    "Découvrez les générations et les liens de cette famille.":
      "Discover this family’s generations and relationships.",
    "Seules les fiches choisies par la famille sont visibles.":
      "Only records selected by the family are visible.",
    "Fiche publique": "Public record",
    Fermer: "Close",
    "Arbre indisponible": "Tree unavailable",
    "Retour à RACINES": "Back to RACINES",
    "Chargement de l’arbre…": "Loading the tree…",
    "Chargement…": "Loading…",
    "Cet arbre public est introuvable.": "This public tree could not be found.",
    "PILOTER LA PLATEFORME": "MANAGE THE PLATFORM",
    "Une administration centrale, des familles autonomes.":
      "Central administration, independent families.",
    "Créez chaque espace puis confiez-le à son premier administrateur. Les données privées restent administrées uniquement par la famille.":
      "Create each space and entrust it to its first administrator. Private data remains managed only by the family.",
    "Créer une famille": "Create a family",
    "Son administrateur recevra un lien d’activation à transmettre.":
      "Its administrator will receive an activation link to share.",
    "E-mail du premier administrateur": "First administrator’s email",
    "Créer et inviter l’administrateur": "Create and invite administrator",
    "Copiez ce lien et transmettez-le au premier administrateur.":
      "Copy this link and send it to the first administrator.",
    Copier: "Copy",
    "Familles de la plateforme": "Platform families",
    "Vue d’exploitation sans accès à leurs données généalogiques.":
      "Operational view without access to their genealogy data.",
    "Aucune famille pour le moment. Créez le premier espace ci-contre.":
      "No family yet. Create the first space.",
    "Inviter un admin": "Invite an administrator",
    Privée: "Private",
    "Adresse du nouvel administrateur": "New administrator’s email",
    "Créer le lien": "Create link",
    "Voir la page publique": "View public page",
    "Fermer la fenêtre": "Close window",
    "Administration familiale": "Family administration",
    Administrer: "Manage",
    "Ajouter la photo": "Add photo",
    "Ajouter ma première photo": "Add my first photo",
    "Ajouter un lien": "Add relationship",
    "Ajouter un portrait": "Add portrait",
    "Ajouter à notre famille": "Add to our family",
    "Arbre public filtré": "Filtered public tree",
    "Aucun enfant renseigné.": "No children recorded.",
    "Aucune union renseignée.": "No partnership recorded.",
    "CES INSTANTS QUI RESTENT": "MOMENTS THAT REMAIN",
    "CHAQUE VISAGE, UNE HISTOIRE": "EVERY FACE HAS A STORY",
    "Ce membre est introuvable.": "This member could not be found.",
    "Centrer sur l’origine de l’arbre": "Center on the tree origin",
    "Cet accès a été retiré.": "This access was removed.",
    "Cette action est réservée à l’administration centrale.":
      "This action is reserved for platform administration.",
    "Cette personne est introuvable.": "This person could not be found.",
    "Cette photo dépasse la limite de 8 Mo.": "This photo exceeds the 8 MB limit.",
    "Chaque invitation donne accès uniquement à cette famille. Les autres familles de la plateforme restent inaccessibles.":
      "Each invitation grants access only to this family. Other platform families remain inaccessible.",
    "Chaque vie mérite d’être racontée.": "Every life deserves to be remembered.",
    "Choisissez une image JPEG, PNG ou WebP.": "Choose a JPEG, PNG or WebP image.",
    "Commencer notre arbre": "Start our tree",
    Confirmer: "Confirm",
    "Confirmer la suppression": "Confirm deletion",
    "Connectez-vous pour accéder à votre famille.": "Sign in to access your family.",
    "Copier le lien": "Copy link",
    "Créer ce lien": "Create relationship",
    "Créer la fiche d’un enfant": "Create a child record",
    "DE GÉNÉRATION EN GÉNÉRATION": "FROM GENERATION TO GENERATION",
    "Des portraits aux moments partagés, une mémoire vivante à transmettre.":
      "From portraits to shared moments, a living memory to pass on.",
    "Découvrir notre histoire": "Discover our story",
    "D’où nous venons.": "Where we come from.",
    "Enregistrer ce récit": "Save this story",
    "Enregistrer les modifications": "Save changes",
    "Enrichir notre histoire": "Enrich our story",
    "Enrichit l’arbre, les récits et les souvenirs.":
      "Enriches the tree, stories and memories.",
    "Espace familial privé": "Private family space",
    "Et tant d’histoires à transmettre": "And so many stories to pass on",
    "Explore les contenus de sa famille.": "Explores their family content.",
    "Faire vivre ce récit": "Bring this story to life",
    "Genre non précisé": "Gender not specified",
    "Gère les contenus, les invitations et les droits.":
      "Manages content, invitations and permissions.",
    "Générations affichées": "Displayed generations",
    Inviter: "Invite",
    "Invitez vos proches, choisissez leurs droits et veillez sur votre espace familial.":
      "Invite relatives, choose their permissions and look after your family space.",
    "LA MÉMOIRE DE NOTRE FAMILLE": "OUR FAMILY MEMORY",
    "LA MÉMOIRE EN PARTAGE": "SHARING OUR MEMORY",
    "LES LIENS QUI NOUS UNISSENT": "THE BONDS THAT UNITE US",
    "La connexion est momentanément indisponible. Réessayez.":
      "The connection is temporarily unavailable. Please try again.",
    "La démonstration a été réinitialisée.": "The demo was reset.",
    "La famille et l’invitation de son administrateur sont prêtes.":
      "The family and its administrator invitation are ready.",
    "La famille, en confiance.": "A family space built on trust.",
    "La fiche et ses liens ont été supprimés.": "The record and its relationships were deleted.",
    "La photo a été ajoutée à vos souvenirs.": "The photo was added to your memories.",
    "La photo a été supprimée.": "The photo was deleted.",
    "Le décès doit être postérieur à la naissance.": "Death must occur after birth.",
    "Le lien a été supprimé.": "The relationship was deleted.",
    "Le lien familial a été ajouté.": "The family relationship was added.",
    "Le lien familial a été modifié.": "The family relationship was updated.",
    "Lien familial": "Family relationship",
    "Modifier le lien familial": "Edit family relationship",
    "Modifier le lien avec {name}": "Edit relationship with {name}",
    "Le prénom est obligatoire.": "First name is required.",
    "Le récit a été supprimé.": "The story was deleted.",
    "Les droits du membre ont été mis à jour.": "The member’s permissions were updated.",
    "Les parents ne sont pas encore renseignés.": "Parents have not been recorded yet.",
    "Les petits détails font les grandes histoires.": "Small details make great stories.",
    "Les photos de cette famille sont accessibles uniquement à ses membres.":
      "This family’s photos are available only to its members.",
    "Les plus belles histoires se transmettent en famille.":
      "The most beautiful stories are passed down through family.",
    "Les premiers mots de votre histoire commune.": "The first words of your shared story.",
    "Les racines d’hier. Les liens de demain.": "Yesterday’s roots. Tomorrow’s bonds.",
    "Les récits, les lieux et les petits instants qui construisent notre grande histoire.":
      "Stories, places and small moments that shape our shared history.",
    "Lire les récits": "Read stories",
    "L’export de cette famille a été téléchargé.": "This family’s export was downloaded.",
    "L’identité de notre famille": "Our family identity",
    "L’invitation administrateur est prête.": "The administrator invitation is ready.",
    "L’union a été enregistrée.": "The partnership was saved.",
    Mémoire: "Memory",
    "Naissance à": "Born in",
    "Nos liens dessinent un héritage vivant. Prenons le temps de le raconter.":
      "Our bonds form a living legacy. Let’s take time to tell its story.",
    "Nos liens d’aujourd’hui. Notre héritage de demain.":
      "Today’s bonds. Tomorrow’s legacy.",
    "Nos racines, notre histoire.": "Our roots, our story.",
    "Nos souvenirs précieux.": "Our precious memories.",
    "Notre famille": "Our family",
    "Famille {name}": "{name} family",
    "Notre histoire attend d’être racontée. Partagez les origines de votre famille, ses valeurs et les lieux qui vous rassemblent.":
      "Our story is waiting to be told. Share your family’s origins, values and gathering places.",
    "Ouvrir la porte à un proche": "Invite a relative",
    "PRENDRE SOIN DE NOTRE ESPACE": "CARE FOR OUR SPACE",
    "Partie de la lignée affichée": "Displayed part of the lineage",
    "Personnaliser l’espace": "Customise the space",
    Prête: "Ready",
    "Quitter la vue de cette lignée": "Leave this lineage view",
    "Racontez un souvenir, un grand moment ou les origines de votre famille.":
      "Tell a memory, a milestone or your family’s origins.",
    "Retrouvez les proches qui font notre richesse et découvrez ce qui nous relie.":
      "Find the relatives who enrich our lives and discover what connects us.",
    "Revenir au début ?": "Return to the beginning?",
    Réessayer: "Try again",
    "Réglages de l’arbre": "Tree settings",
    Réinitialiser: "Reset",
    "Réside à": "Lives in",
    "Supprimer ce lien de parenté": "Delete this parent relationship",
    "Supprimer cette fiche": "Delete this record",
    "Supprimer cette union": "Delete this partnership",
    "Sur invitation": "Invitation only",
    "Tisser un lien familial": "Create a family relationship",
    "Un lieu pour retrouver les nôtres, transmettre nos souvenirs et faire vivre chaque génération.":
      "A place to find our relatives, pass on memories and celebrate every generation.",
    "Un mariage, un repas du dimanche, un sourire. Commencez votre collection de moments précieux.":
      "A wedding, a Sunday meal, a smile. Start your collection of precious moments.",
    "Un membre de notre famille": "A member of our family",
    "Un souvenir à partager ?": "A memory to share?",
    "Un souvenir à transmettre": "A memory to pass on",
    "Un souvenir, une passion, un parcours… Cette histoire attend d’être enrichie.":
      "A memory, a passion, a life journey… This story is waiting to grow.",
    "Un titre et un récit sont nécessaires.": "A title and story are required.",
    "Une anecdote, une photo, un prénom… Chaque détail enrichit notre histoire.":
      "An anecdote, a photo, a name… Every detail enriches our story.",
    "Une famille. Mille parcours.": "One family. A thousand journeys.",
    "Une histoire à découvrir": "A story to discover",
    "Une histoire à enrichir": "A story to enrich",
    "Une image, mille souvenirs": "One picture, a thousand memories",
    "Une nouvelle branche": "A new branch",
    "Une photo privée, partagée uniquement avec cette famille.":
      "A private photo shared only with this family.",
    "Votre accès ne permet pas cette modification.":
      "Your access level does not allow this change.",
    "Votre espace familial a été mis à jour.": "Your family space was updated.",
    "Votre récit a été enregistré.": "Your story was saved.",
    "générations liées": "connected generations",
    "Écrire notre premier récit": "Write our first story",
    compte: "account",
    comptes: "accounts",
    administrateur: "administrator",
    administrateurs: "administrators",
    "famille créée": "family created",
    "familles créées": "families created",
    "Administrateur · gérer l’espace": "Administrator · manage the space",
    "Contributeur · enrichir les contenus": "Contributor · enrich content",
    "Lecteur · consulter les contenus": "Reader · view content",
    "D’où vient votre famille ? Qui sont les premiers ancêtres connus ?":
      "Where does your family come from? Who are the earliest known ancestors?",
    "Le lieu, les personnes, le souvenir…": "The place, the people, the memory…",
    "Le nom de votre famille": "Your family name",
    "Les valeurs, les liens ou les lieux qui vous réunissent…":
      "The values, relationships or places that bring you together…",
    "Qui était là ? Que s’est-il passé ? Qu’aimeriez-vous transmettre aux prochaines générations ?":
      "Who was there? What happened? What would you like to pass on to future generations?",
    "Son parcours, ses passions, ce que vous aimez partager d’elle…":
      "Their life journey, passions and what you love sharing about them…",
    "Un dimanche dans la maison de famille…": "A Sunday in the family home…",
    "Un moment à garder": "A moment to keep",
    "Un métier, une passion…": "A profession, a passion…",
    "Ville, pays": "City, country",
    photo: "photo",
    photos: "photos",
    "Aucun compte familial pour le moment. Votre accès central reste actif.":
      "No family account yet. Your platform access remains active.",
    "Ce lien illustre le parcours ; il ne crée pas de compte réel.":
      "This link illustrates the flow; it does not create a real account.",
    "Ce repère met une personne en valeur ; l’arbre conserve tous les liens et toutes les branches.":
      "This marker highlights one person; the tree keeps every relationship and branch.",
    "Cet accès concerne uniquement cette famille. Vous pourrez le retirer depuis l’administration.":
      "This access applies only to this family. You can remove it from administration.",
    "Choisissez une personne à relier.": "Choose a person to connect.",
    "Choisissez une photo à ajouter.": "Choose a photo to add.",
    "Copiez ce lien et transmettez-le personnellement à votre proche. Aucun e-mail n’a été envoyé.":
      "Copy this link and send it personally to your relative. No email was sent.",
    "Dans la démonstration, la photo reste dans cet onglet.":
      "In the demo, the photo remains in this browser tab.",
    "Invitation de démonstration": "Demo invitation",
    "La fiche est créée, mais le lien n’a pas pu être ajouté. Ajoutez le lien depuis sa fiche.":
      "The record was created, but the relationship could not be added. Add it from the record.",
    "La fiche et ses liens familiaux seront supprimés. Les autres personnes resteront dans l’arbre.":
      "The record and its family relationships will be deleted. Other people will remain in the tree.",
    "La page publique affiche le nom et la description de la famille, les personnes sélectionnées et les liens entre elles.":
      "The public page shows the family name and description, the selected people and their relationships.",
    "La description de la famille est également visible.": "The family description is also visible.",
    "Le lien avec ce parent sera ajouté à la création.":
      "The relationship with this parent will be added when the record is created.",
    "Le lien réel est personnel, à usage unique, et expire le":
      "The real link is personal, single-use and expires on",
    "Les modifications de la démonstration restent dans cet onglet.":
      "Demo changes remain in this browser tab.",
    "Les parents, enfants et unions se renseignent ensuite depuis la fiche.":
      "Parents, children and partnerships can then be added from the record.",
    "Les personnes, récits et photos ajoutés seront remplacés par les exemples d’origine.":
      "Added people, stories and photos will be replaced by the original examples.",
    "Les prochaines contributions apparaîtront ici.": "Future contributions will appear here.",
    "L’accès de cette personne à la famille sera retiré.":
      "This person’s access to the family will be removed.",
    "Membre de la famille": "Family member",
    "Modifier {name}": "Edit {name}",
    "Supprimer {name}": "Delete {name}",
    "Droits de {name}": "Permissions for {name}",
    "Retirer l’accès de {name}": "Remove {name}’s access",
    "Créer la fiche d’un enfant de {name}": "Create a profile for a child of {name}",
    "Les détails pourront être complétés au fil du temps.":
      "Details can be completed over time.",
    "Seuls son nom, son genre et ses dates seront publiés. Les lieux, la biographie et les photos restent privés.":
      "Only their name, gender and dates will be published. Places, biography and photos remain private.",
    "Relier {name} à un membre de cet arbre.": "Connect {name} to a member of this tree.",
    "Invitation à {name}.": "Invitation to {name}.",
    "JPEG, PNG ou WebP · 8 Mo maximum": "JPEG, PNG or WebP · 8 MB maximum",
    "Réinitialiser la démonstration": "Reset demo",
    "Souhaitez-vous supprimer cet élément ?": "Do you want to delete this item?",
    "Sélectionner un membre de la famille": "Select a family member",
    "Un administrateur": "An administrator",
    "Un enfant de": "A child of",
    "Un parent de": "A parent of",
    "Une union n’ajoute pas automatiquement de lien de parenté avec les enfants.":
      "A partnership does not automatically create a parent relationship with children.",
    "Votre invitation est prête.": "Your invitation is ready.",
  },
  ln: {
    Language: "Lokóta",
    "Notre maison de famille": "Ndako ya libota na biso",
    "Arbre généalogique": "Nzete ya libota",
    "Les membres": "Bato ya libota",
    "Notre histoire": "Lisolo na biso",
    Souvenirs: "Makundoli",
    Administration: "Bokambi",
    "Administration centrale": "Bokambi ya monene",
    "Super-administrateur": "Mokambi ya plateforme",
    "Se déconnecter": "Kobima",
    "Espace privé": "Esika ya sekele",
    "Arbre généalogique public": "Nzete ya libota ya bato nyonso",
    "Votre maison de famille se prépare…": "Ndako ya libota ezali kobongisama…",
    "UN HÉRITAGE QUI NOUS RASSEMBLE": "LIBULA OYO ESANGISAKA BISO",
    "Les racines nous unissent. Les histoires nous font grandir.":
      "Misisa esangisaka biso. Masolo ekolisaka biso.",
    "Un espace intime pour ceux qui comptent. Votre famille, ses liens, ses souvenirs.":
      "Esika ya sekele mpo na bato ya motuya. Libota, boyokani mpe makundoli na bino.",
    "Un espace privé, sur invitation uniquement":
      "Esika ya sekele, kaka na libyangi",
    "Bienvenue dans la famille.": "Boyei malamu na libota.",
    "Heureux de vous retrouver.": "Esengo ya komona bino lisusu.",
    "Choisissez votre nom et votre mot de passe pour accepter cette invitation.":
      "Pona nkombo mpe mot de passe mpo na kondima libyangi.",
    "Connectez-vous pour retrouver votre espace familial.":
      "Kota mpo na kokóma na esika ya libota.",
    "Votre nom": "Nkombo na yo",
    "Adresse e-mail": "Adresi e-mail",
    "Mot de passe": "Mot de passe",
    "Prénom et nom": "Nkombo mobimba",
    "Votre mot de passe": "Mot de passe na yo",
    "12 caractères minimum": "Makomi 12 ata moke",
    "Afficher le mot de passe": "Lakisa mot de passe",
    "Masquer le mot de passe": "Bomba mot de passe",
    "Rejoindre ma famille": "Kokɔta na libota na ngai",
    "Entrer dans mon espace": "Kokɔta na esika na ngai",
    "Pour obtenir un accès ou réinitialiser votre mot de passe, contactez l’administrateur de votre famille.":
      "Mpo na kozwa nzela to kobongisa mot de passe, loba na mokambi ya libota.",
    "Revenir à la démonstration": "Kozonga na ndakisa",
    "Chaque famille mérite un lieu pour se raconter.":
      "Libota nyonso ebongi kozala na esika ya kolobela lisolo na yango.",
    "VOTRE ESPACE FAMILIAL": "ESIKA YA LIBOTA NA BINO",
    "Choisir un espace familial": "Pona esika ya libota",
    "Navigation principale": "Nzela ya monene",
    "Fermer le menu": "Kanga menu",
    "Ouvrir le menu": "Fungola menu",
    "Mon espace": "Esika na ngai",
    "Notre cercle privé": "Lisanga na biso ya sekele",
    "Nos souvenirs restent entre nous.": "Makundoli na biso etikali kati na biso.",
    "Démonstration · personnes fictives": "Ndakisa · bato ya makanisi",
    "Explorer en tant que": "Tala lokola",
    "Administrateur central": "Mokambi ya monene",
    "Votre espace se prépare.": "Esika na bino ezali kobongisama.",
    "Un administrateur doit vous rattacher à votre famille.":
      "Mokambi asengeli kokangisa bino na libota na bino.",
    "membres de la famille": "bato ya libota",
    générations: "mabota ya bileko",
    unions: "boyokani",
    Exporter: "Kobimisa",
    "Écrire un récit": "Kokoma lisolo",
    "Ajouter des photos": "Kobakisa bafoto",
    "Inviter un proche": "Kobengisa ndeko",
    "Ajouter un proche": "Kobakisa ndeko",
    "EN QUELQUES CHIFFRES": "NA MITANGO MOKE",
    "La famille aujourd’hui": "Libota lelo",
    Membres: "Bato",
    Hommes: "Mibali",
    Femmes: "Basi",
    Autres: "Mosusu",
    Vivants: "Bazali na bomoi",
    Décédés: "Bakufi",
    "Aucun membre trouvé.": "Moto ya libota amonani te.",
    "Essayez un autre nom ou ajoutez votre premier proche.":
      "Meka nkombo mosusu to bakisa ndeko ya liboso.",
    "Le premier chapitre reste à écrire.": "Eteni ya liboso etikali kokomama.",
    "Le fil de nos souvenirs": "Molongo ya makundoli na biso",
    "Les moments qui nous ont façonnés.": "Bantango oyo etongaki biso.",
    "Le livre des moments partagés": "Buku ya bantango ya lisanga",
    "Faisons une place à nos souvenirs.": "Tópesa makundoli na biso esika.",
    "Les visages de l’arbre": "Bilongi ya nzete",
    "Portraits fictifs illustrant la démonstration.": "Bililingi ya ndakisa.",
    "Vous administrez cet espace familial.": "Bozali kokamba esika oyo ya libota.",
    "Notre espace": "Esika na biso",
    "Son identité et ses origines.": "Bomoto mpe ebandeli na yango.",
    "Nom de la famille": "Nkombo ya libota",
    "Origine de l’arbre": "Ebandeli ya nzete",
    Confidentialité: "Sekele",
    "À chacun sa place": "Moto nyonso na esika na ye",
    "Des droits simples, choisis avec soin.": "Makoki ya pete, eponami malamu.",
    Administrateur: "Mokambi",
    Contributeur: "Mosungi",
    Lecteur: "Motángi",
    "Les accès à cette famille": "Makoki ya kokɔta na libota oyo",
    "La vie de notre espace": "Misala ya esika na biso",
    "Les dernières modifications de cette famille.": "Mbongwana ya sika ya libota oyo.",
    "En notre mémoire": "Na bokundoli na biso",
    Modifier: "Kobongisa",
    "Son histoire": "Lisolo na ye",
    "Ses parents": "Baboti na ye",
    "Ses unions": "Boyokani na ye",
    "Ses enfants": "Bana na ye",
    Prénom: "Nkombo",
    Nom: "Nkombo ya libota",
    Genre: "Lolenge",
    "Non précisé": "Eyebani te",
    Femme: "Mwasi",
    Homme: "Mobali",
    Autre: "Mosusu",
    "Profession ou activité": "Mosala",
    "Date de naissance": "Mokolo ya mbotama",
    "Date de décès": "Mokolo ya liwa",
    "si applicable": "soki esengeli",
    "Lieu de naissance": "Esika ya mbotama",
    "Lieu de résidence": "Esika ya kofanda",
    "Quelques mots sur cette personne": "Maloba moke mpo na moto oyo",
    "Afficher cette personne dans l’arbre public": "Lakisa moto oyo na nzete ya bato nyonso",
    Enregistrer: "Kobomba",
    Annuler: "Kotika",
    Supprimer: "Kolongola",
    Conserver: "Kobatela",
    "Quel lien souhaitez-vous ajouter ?": "Boyokani nini bolingi kobakisa?",
    "Personne à relier": "Moto ya kokangisa",
    "Une union / un mariage": "Boyokani / libala",
    "Nature de l’union": "Lolenge ya boyokani",
    Mariage: "Libala",
    Union: "Boyokani",
    Séparation: "Bokabwani",
    Divorce: "Bopanzani ya libala",
    Veuvage: "Bokufeli molongani",
    "Début de l’union": "Ebandeli ya boyokani",
    "Fin de l’union": "Nsuka ya boyokani",
    "Type de filiation": "Lolenge ya bokitani",
    "Filiation biologique": "Bokitani ya makila",
    Adoption: "Koyamba mwana",
    Tutelle: "Bobateli",
    "Titre du récit": "Motó ya lisolo",
    Catégorie: "Lolenge",
    Souvenir: "Bokundoli",
    "Nos origines": "Ebandeli na biso",
    "Grand moment": "Ntango ya motuya",
    Date: "Mokolo",
    facultative: "na bolingi",
    "Votre récit": "Lisolo na bino",
    "Choisir une photo": "Pona foto",
    "Choisir une autre photo": "Pona foto mosusu",
    Titre: "Motó",
    Légende: "Maloba ya foto",
    "Utiliser comme portrait de": "Salela lokola elilingi ya",
    "Aucun · photo de souvenir": "Moto te · foto ya bokundoli",
    "Nom de l’espace familial": "Nkombo ya esika ya libota",
    "Une phrase pour nous décrire": "Liloba moko mpo na kolimbola biso",
    "L’histoire de notre famille": "Lisolo ya libota na biso",
    "Personne à l’origine de l’arbre": "Moto ya ebandeli ya nzete",
    "À définir": "Esengeli koponama",
    "Activer l’arbre public": "Fungola nzete ya bato nyonso",
    "Lien public": "Lien ya bato nyonso",
    "Toute personne ayant le lien peut consulter les fiches sélectionnées sans compte.":
      "Moto nyonso oyo azali na lien akoki kotala bafishi oyo eponami, ata azali na compte te.",
    "Personnes visibles": "Bato oyo bakomonana",
    "Sélectionnez au moins une personne pour publier l’arbre.": "Pona ata moto moko mpo na kolakisa nzete na bato nyonso.",
    "Désactiver le lien": "Kanga lien",
    "Publier l’arbre": "Lakisa nzete na bato nyonso",
    "Aucune fiche publiée pour le moment.": "Fishi moko te ebimisami naino.",
    "Adresse publique": "Adresi ya bato nyonso",
    "Adresse e-mail de votre proche": "E-mail ya ndeko na bino",
    "Son rôle dans cet espace": "Mokumba na ye na esika oyo",
    "Créer l’invitation": "Sala libyangi",
    "Lien d’invitation": "Lien ya libyangi",
    "Le lien a été copié.": "Lien ekopami.",
    "Sélectionnez le lien pour le copier manuellement.": "Pona lien mpo na kokopa yango.",
    "Une date à raconter": "Mokolo ya kolobela",
    "Une fiche a été créée": "Fisi ya moto esalami",
    "Une fiche a été mise à jour": "Fisi ya moto ebongisami",
    "Une fiche a été supprimée": "Fisi ya moto elongolami",
    "Un lien de filiation a été ajouté": "Bokangani ya moboti ná mwana ebakisami",
    "Un lien de filiation a été modifié": "Bokangani ya moboti ná mwana ebongisami",
    "Une union a été modifiée": "Boyokani ebongisami",
    "Une union a été enregistrée": "Boyokani ebombami",
    "Un récit a été ajouté": "Lisolo ebakisami",
    "Un récit a été mis à jour": "Lisolo ebongisami",
    "Une photo a été ajoutée": "Foto ebakisami",
    "Une invitation a été créée": "Libyangi esalami",
    "Des droits ont été modifiés": "Ndingisa ebongisami",
    "Un accès a été retiré": "Ndingisa elongolami",
    "L’espace a été mis à jour": "Esika ya libota ebongisami",
    "Une modification a été enregistrée": "Mbongwana ebombami",
    "Arbre généalogique de la famille": "Nzete ya libota",
    "Notre arbre généalogique": "Nzete ya libota na biso",
    "Lignée de {name}": "Molongo ya {name}",
    personne: "moto",
    personnes: "bato",
    "dans cette vue": "na emoneli oyo",
    "fratries de l’aîné au plus jeune": "bana kobanda mokóló tii leki",
    "Lignée complète": "Molongo mobimba",
    Ascendants: "Bankɔkɔ",
    Descendants: "Bakitani",
    "Toutes les générations": "Bileko nyonso",
    génération: "eleko",
    "Tout commence par une personne.": "Nyonso ebandaka na moto moko.",
    "Ajoutez le patriarche, la matriarche ou la personne à l’origine de votre histoire.":
      "Bakisa moto oyo abandi lisolo ya libota.",
    "Personne recherchée": "Moto oyo eponami",
    "À l’origine de l’arbre": "Na ebandeli ya nzete",
    Filiation: "Bokitani",
    "Déplacez-vous dans l’arbre": "Tambola na kati ya nzete",
    Dézoomer: "Kokómisa moke",
    Zoomer: "Kokómisa monene",
    "Ajuster l’arbre à l’écran": "Bongisa nzete na écran",
    "Grand écran": "Écran mobimba",
    "Afficher l’arbre en grand écran": "Lakisa nzete na écran mobimba",
    "Quitter le grand écran": "Bima na écran mobimba",
    "Imprimer en PDF": "Bimisa na PDF",
    "Imprimer l’arbre en PDF": "Bimisa nzete na PDF",
    "Imprimer ou enregistrer en PDF": "Bimisa to bomba lokola PDF",
    "Aperçu de l’arbre": "Emoniseli ya nzete",
    Agrandir: "Kómisa monene",
    Ajuster: "Bongisa na écran",
    "Feuille {current} sur {total}": "Lokasa {current} na {total}",
    "Colonne {column}/{columns} · rangée {row}/{rows}":
      "Likonzí {column}/{columns} · molɔngɔ {row}/{rows}",
    "PDF vectoriel · A4 paysage": "PDF vectoriel · A4 ya kolala",
    "Généré le {date}": "Esalami na {date}",
    "Revenir à l’arbre complet": "Zonga na nzete mobimba",
    "Retrouver l’origine": "Kozonga na ebandeli",
    "Recentrer la personne recherchée": "Tya moto oyo eponami na katikati",
    "Rechercher et filtrer les membres": "Luka mpe pona bato ya libota",
    "Adresse e-mail ou mot de passe incorrect.": "E-mail to mot de passe ezali malamu te.",
    "Ce compte ne peut pas accepter cette invitation. Contactez l’administrateur central.":
      "Compte oyo ekoki kondima libyangi oyo te. Benga mokambi ya monene.",
    "Cet élément est introuvable ou inaccessible.": "Likambo oyo emonani te to ekangami.",
    "Cet élément existe déjà. Rechargez la page.": "Likambo oyo esili kozala. Zongisa lokasa.",
    "Cette action est réservée aux administrateurs de la famille.":
      "Mosala oyo ezali kaka mpo na bakambi ya libota.",
    "Cette adresse appartient déjà à un autre périmètre d’administration.":
      "Adresi oyo esalelami deja na esika mosusu ya bokambi.",
    "Cette adresse possède déjà un compte. Utilisez son mot de passe actuel.":
      "Adresi oyo ezali deja na compte. Salela mot de passe na yango.",
    "Cette image ne peut pas être décodée. Utilisez une photo JPEG, PNG ou WebP valide, de moins de 40 mégapixels.":
      "Elilingi oyo ekoki kotangama te. Salela foto JPEG, PNG to WebP ya malamu, na se ya 40 mégapixels.",
    "Cette invitation a déjà été utilisée.": "Libyangi oyo esalelami deja.",
    "Cette invitation est expirée, déjà utilisée ou invalide.":
      "Libyangi oyo esili, esalelami deja to ezali malamu te.",
    "Cette personne dispose déjà d’un accès à cette famille.":
      "Moto oyo azali deja na nzela ya kokota na libota oyo.",
    "Choisissez d’abord une autre personne à la racine de cet arbre.":
      "Pona liboso moto mosusu lokola ebandeli ya nzete oyo.",
    "Choisissez une photo à importer.": "Pona foto ya kokotisa.",
    "Conservez au moins un administrateur dans cette famille.":
      "Batela ata mokambi moko na libota oyo.",
    "Import limité à une image de 8 Mo, avec son titre et sa légende.":
      "Bokoki kokotisa kaka foto moko ya 8 Mo elongo na motó mpe maloba na yango.",
    "La fin de l’union ne peut pas précéder son début.":
      "Nsuka ya boyokani ekoki kozala liboso ya ebandeli te.",
    "La session de sécurité a changé. Rechargez la page.":
      "Session ya bokengi ebongwani. Zongisa lokasa.",
    "Le compte d’administration centrale ne peut pas devenir membre d’une famille.":
      "Compte ya bokambi ya monene ekoki kokoma moto ya libota te.",
    "Le format de la requête est invalide.": "Lolenge ya bosenga ezali malamu te.",
    "Le formulaire est trop volumineux.": "Formulaire ezali monene mingi.",
    "Origine de la requête non autorisée.": "Esika oyo bosenga ewuti epesami ndingisa te.",
    "Ressource introuvable.": "Eloko emonani te.",
    "Seul un administrateur familial peut publier une personne.":
      "Kaka mokambi ya libota nde akoki kolakisa moto na bato nyonso.",
    "Trop de requêtes. Réessayez dans une minute.":
      "Bosenga eleki. Meka lisusu nsima ya miniti moko.",
    "Trop de tentatives. Réessayez dans 15 minutes.":
      "Bomeki mbala mingi. Meka lisusu nsima ya miniti 15.",
    "Votre accès permet uniquement la consultation.": "Nzela na bino epesi kaka kotala.",
    "Votre session a expiré. Reconnectez-vous.": "Session na bino esili. Kota lisusu.",
    "Le service est temporairement indisponible. Réessayez dans quelques instants.":
      "Service ezali te mpo na mwa ntango. Meka lisusu mwa moke.",
    "Rechercher une personne dans cette famille": "Luka moto na libota oyo",
    "Nom, prénom, lieu ou année…": "Nkombo, esika to mobu…",
    "Nom, prénom ou année…": "Nkombo to mobu…",
    Filtres: "Maponi",
    "Tout effacer": "Longola nyonso",
    "Tous les genres": "Lolenge nyonso",
    "Information de décès": "Sango ya liwa",
    "Toutes les fiches": "Bafishi nyonso",
    "Décès non renseigné": "Liwa ekomami te",
    "Personne décédée": "Moto akufá",
    "Génération dans l’arbre": "Eleko na nzete",
    "Résultats de la recherche": "Biyano ya boluki",
    "40 premiers résultats affichés": "Biyano 40 ya liboso",
    "Aucun membre ne correspond à ces critères.": "Moto moko te ayokani na maponi oyo.",
    "Voir la fiche": "Tala fishi",
    "Voir sa lignée": "Tala molongo na ye",
    "UNE HISTOIRE À TRANSMETTRE": "LISOLO YA KOTIKELA BAKITANI",
    "Découvrez les générations et les liens de cette famille.": "Tala bileko mpe boyokani ya libota oyo.",
    "Seules les fiches choisies par la famille sont visibles.": "Kaka bafishi oyo libota eponi nde emonanaka.",
    "Fiche publique": "Fishi ya bato nyonso",
    Fermer: "Kanga",
    "Arbre indisponible": "Nzete ezali te",
    "Retour à RACINES": "Zonga na RACINES",
    "Chargement de l’arbre…": "Nzete ezali koya…",
    "Chargement…": "Ezali koya…",
    "Cet arbre public est introuvable.": "Nzete oyo ya bato nyonso emonani te.",
    "PILOTER LA PLATEFORME": "KOKAMBA PLATEFORME",
    "Une administration centrale, des familles autonomes.": "Bokambi ya monene, mabota na bonsomi.",
    "Créez chaque espace puis confiez-le à son premier administrateur. Les données privées restent administrées uniquement par la famille.":
      "Sala esika ya libota mpe pesa yango na mokambi na yango. Ba données ya sekele etikali na bokambi ya libota.",
    "Créer une famille": "Sala libota",
    "Son administrateur recevra un lien d’activation à transmettre.": "Mokambi akozwa lien ya kotinda.",
    "E-mail du premier administrateur": "E-mail ya mokambi ya liboso",
    "Créer et inviter l’administrateur": "Sala mpe bengisa mokambi",
    "Copiez ce lien et transmettez-le au premier administrateur.": "Kopa lien oyo mpe tinda yango na mokambi ya liboso.",
    Copier: "Kokopa",
    "Familles de la plateforme": "Mabota ya plateforme",
    "Vue d’exploitation sans accès à leurs données généalogiques.": "Emoneli ya bokambi kozanga komona ba données ya mabota.",
    "Aucune famille pour le moment. Créez le premier espace ci-contre.": "Libota ezali naino te. Sala esika ya liboso.",
    "Inviter un admin": "Bengisa mokambi",
    Privée: "Ya sekele",
    "Adresse du nouvel administrateur": "E-mail ya mokambi ya sika",
    "Créer le lien": "Sala lien",
    "Voir la page publique": "Tala lokasa ya bato nyonso",
    "Fermer la fenêtre": "Kanga lininisa",
    "Administration familiale": "Bokambi ya libota",
    Administrer: "Kokamba",
    "Ajouter la photo": "Bakisa foto",
    "Ajouter ma première photo": "Bakisa foto na ngai ya liboso",
    "Ajouter un lien": "Bakisa boyokani",
    "Ajouter un portrait": "Bakisa elilingi",
    "Ajouter à notre famille": "Bakisa na libota na biso",
    "Arbre public filtré": "Nzete ya bato nyonso oyo eponami",
    "Aucun enfant renseigné.": "Mwana moko te akomami.",
    "Aucune union renseignée.": "Boyokani moko te ekomami.",
    "CES INSTANTS QUI RESTENT": "BANTANGO OYO ETIKALI",
    "CHAQUE VISAGE, UNE HISTOIRE": "ELONGI NYONSO EZALI NA LISOLO",
    "Ce membre est introuvable.": "Moto oyo ya libota amonani te.",
    "Centrer sur l’origine de l’arbre": "Tya ebandeli ya nzete na katikati",
    "Cet accès a été retiré.": "Nzela oyo elongolami.",
    "Cette action est réservée à l’administration centrale.":
      "Mosala oyo ezali kaka mpo na bokambi ya monene.",
    "Cette personne est introuvable.": "Moto oyo amonani te.",
    "Cette photo dépasse la limite de 8 Mo.": "Foto oyo eleki 8 Mo.",
    "Chaque invitation donne accès uniquement à cette famille. Les autres familles de la plateforme restent inaccessibles.":
      "Libyangi nyonso epesaka nzela kaka na libota oyo. Mabota mosusu etikali ya kokangama.",
    "Chaque vie mérite d’être racontée.": "Bomoi nyonso ebongi kolobelama.",
    "Choisissez une image JPEG, PNG ou WebP.": "Pona elilingi JPEG, PNG to WebP.",
    "Commencer notre arbre": "Bandisa nzete na biso",
    Confirmer: "Ndima",
    "Confirmer la suppression": "Ndima kolongola",
    "Connectez-vous pour accéder à votre famille.": "Kota mpo na kokóma na libota na yo.",
    "Copier le lien": "Kopa lien",
    "Créer ce lien": "Sala boyokani oyo",
    "Créer la fiche d’un enfant": "Sala fishi ya mwana",
    "DE GÉNÉRATION EN GÉNÉRATION": "KOBANDA ELEKO MOKO TI NA MOSUSU",
    "Des portraits aux moments partagés, une mémoire vivante à transmettre.":
      "Kobanda bililingi tii na bantango ya lisanga, bokundoli ya bomoi ya kotikela bakitani.",
    "Découvrir notre histoire": "Tala lisolo na biso",
    "D’où nous venons.": "Esika towuti.",
    "Enregistrer ce récit": "Bomba lisolo oyo",
    "Enregistrer les modifications": "Bomba mbongwana",
    "Enrichir notre histoire": "Bakisa lisolo na biso",
    "Enrichit l’arbre, les récits et les souvenirs.": "Abakisaka nzete, masolo mpe makundoli.",
    "Espace familial privé": "Esika ya sekele ya libota",
    "Et tant d’histoires à transmettre": "Mpe masolo mingi ya kotikela bakitani",
    "Explore les contenus de sa famille.": "Atalaka makambo ya libota na ye.",
    "Faire vivre ce récit": "Pesa lisolo oyo bomoi",
    "Genre non précisé": "Lolenge eyebani te",
    "Gère les contenus, les invitations et les droits.": "Akambaka makambo, libyangi mpe makoki.",
    "Générations affichées": "Bileko oyo emonani",
    Inviter: "Kobengisa",
    "Invitez vos proches, choisissez leurs droits et veillez sur votre espace familial.":
      "Bengisa bandeko, pona makoki na bango mpe batela esika ya libota.",
    "LA MÉMOIRE DE NOTRE FAMILLE": "BOKUNDOLI YA LIBOTA NA BISO",
    "LA MÉMOIRE EN PARTAGE": "BOKUNDOLI YA LISANGA",
    "LES LIENS QUI NOUS UNISSENT": "BOYOKANI OYO ESANGISAKA BISO",
    "La connexion est momentanément indisponible. Réessayez.": "Connexion ezali te sikoyo. Meka lisusu.",
    "La démonstration a été réinitialisée.": "Ndakisa ezongisami na ebandeli.",
    "La famille et l’invitation de son administrateur sont prêtes.": "Libota mpe libyangi ya mokambi esili kobongisama.",
    "La famille, en confiance.": "Libota na bondimi.",
    "La fiche et ses liens ont été supprimés.": "Fishi mpe boyokani na yango elongolami.",
    "La photo a été ajoutée à vos souvenirs.": "Foto ebakisami na makundoli.",
    "La photo a été supprimée.": "Foto elongolami.",
    "Le décès doit être postérieur à la naissance.": "Liwa esengeli kozala nsima ya mbotama.",
    "Le lien a été supprimé.": "Boyokani elongolami.",
    "Le lien familial a été ajouté.": "Boyokani ya libota ebakisami.",
    "Le lien familial a été modifié.": "Boyokani ya libota ebongisami.",
    "Lien familial": "Boyokani ya libota",
    "Modifier le lien familial": "Bongisa boyokani ya libota",
    "Modifier le lien avec {name}": "Bongisa boyokani ná {name}",
    "Le prénom est obligatoire.": "Nkombo esengeli.",
    "Le récit a été supprimé.": "Lisolo elongolami.",
    "Les droits du membre ont été mis à jour.": "Makoki ya moto ebongisami.",
    "Les parents ne sont pas encore renseignés.": "Baboti bakomami naino te.",
    "Les petits détails font les grandes histoires.": "Makambo ya mike etongaka masolo ya minene.",
    "Les photos de cette famille sont accessibles uniquement à ses membres.":
      "Kaka bato ya libota oyo nde bakoki komona bafoto na yango.",
    "Les plus belles histoires se transmettent en famille.": "Masolo ya kitoko etikalaka na libota.",
    "Les premiers mots de votre histoire commune.": "Maloba ya liboso ya lisolo na bino.",
    "Les racines d’hier. Les liens de demain.": "Misisa ya lobi. Boyokani ya lobi ekoya.",
    "Les récits, les lieux et les petits instants qui construisent notre grande histoire.":
      "Masolo, bisika mpe bantango ya mike oyo etongaka lisolo na biso.",
    "Lire les récits": "Tanga masolo",
    "L’export de cette famille a été téléchargé.": "Export ya libota oyo ezwami.",
    "L’identité de notre famille": "Bomoto ya libota na biso",
    "L’invitation administrateur est prête.": "Libyangi ya mokambi esili.",
    "L’union a été enregistrée.": "Boyokani ebombami.",
    Mémoire: "Bokundoli",
    "Naissance à": "Abotamaki na",
    "Nos liens dessinent un héritage vivant. Prenons le temps de le raconter.":
      "Boyokani na biso etongaka libula ya bomoi. Tólobela yango.",
    "Nos liens d’aujourd’hui. Notre héritage de demain.": "Boyokani ya lelo. Libula ya lobi.",
    "Nos racines, notre histoire.": "Misisa na biso, lisolo na biso.",
    "Nos souvenirs précieux.": "Makundoli na biso ya motuya.",
    "Notre famille": "Libota na biso",
    "Famille {name}": "Libota {name}",
    "Notre histoire attend d’être racontée. Partagez les origines de votre famille, ses valeurs et les lieux qui vous rassemblent.":
      "Lisolo na biso ezali kozela kolobelama. Kabola ebandeli, bizaleli mpe bisika ya libota.",
    "Ouvrir la porte à un proche": "Bengisa ndeko",
    "PRENDRE SOIN DE NOTRE ESPACE": "KOBATELA ESIKA NA BISO",
    "Partie de la lignée affichée": "Eteni ya molongo oyo emonani",
    "Personnaliser l’espace": "Bongisa esika",
    Prête: "Esili",
    "Quitter la vue de cette lignée": "Bima na emoneli ya molongo oyo",
    "Racontez un souvenir, un grand moment ou les origines de votre famille.":
      "Lobela bokundoli, ntango ya motuya to ebandeli ya libota.",
    "Retrouvez les proches qui font notre richesse et découvrez ce qui nous relie.":
      "Mona bandeko mpe boyokani oyo esangisaka bino.",
    "Revenir au début ?": "Kozonga na ebandeli?",
    Réessayer: "Meka lisusu",
    "Réglages de l’arbre": "Bobongisi ya nzete",
    Réinitialiser: "Zongisa na ebandeli",
    "Réside à": "Afandaka na",
    "Supprimer ce lien de parenté": "Longola boyokani oyo ya bokitani",
    "Supprimer cette fiche": "Longola fishi oyo",
    "Supprimer cette union": "Longola boyokani oyo",
    "Sur invitation": "Kaka na libyangi",
    "Tisser un lien familial": "Sala boyokani ya libota",
    "Un lieu pour retrouver les nôtres, transmettre nos souvenirs et faire vivre chaque génération.":
      "Esika ya komona bandeko, kotikela bakitani makundoli mpe kobatela eleko nyonso.",
    "Un mariage, un repas du dimanche, un sourire. Commencez votre collection de moments précieux.":
      "Libala, bilei ya lomingo, kosɛka. Bandisa makundoli ya bantango ya motuya.",
    "Un membre de notre famille": "Moto ya libota na biso",
    "Un souvenir à partager ?": "Bokundoli ya kokabola?",
    "Un souvenir à transmettre": "Bokundoli ya kotikela bakitani",
    "Un souvenir, une passion, un parcours… Cette histoire attend d’être enrichie.":
      "Bokundoli, bolingo, mobembo ya bomoi… Lisolo oyo ezali kozela kobakisama.",
    "Un titre et un récit sont nécessaires.": "Motó mpe lisolo esengeli.",
    "Une anecdote, une photo, un prénom… Chaque détail enrichit notre histoire.":
      "Lisolo moke, foto, nkombo… Likambo nyonso ebakisaka lisolo na biso.",
    "Une famille. Mille parcours.": "Libota moko. Banzela nkóto.",
    "Une histoire à découvrir": "Lisolo ya koyeba",
    "Une histoire à enrichir": "Lisolo ya kobakisa",
    "Une image, mille souvenirs": "Elilingi moko, makundoli nkóto",
    "Une nouvelle branche": "Etape ya sika",
    "Une photo privée, partagée uniquement avec cette famille.": "Foto ya sekele, kaka mpo na libota oyo.",
    "Votre accès ne permet pas cette modification.": "Makoki na yo epesi nzela na mbongwana oyo te.",
    "Votre espace familial a été mis à jour.": "Esika ya libota ebongisami.",
    "Votre récit a été enregistré.": "Lisolo na bino ebombami.",
    "générations liées": "bileko oyo ekangani",
    "Écrire notre premier récit": "Koma lisolo na biso ya liboso",
    compte: "compte",
    comptes: "ba compte",
    administrateur: "mokambi",
    administrateurs: "bakambi",
    "famille créée": "libota esalemi",
    "familles créées": "mabota esalemi",
    "Administrateur · gérer l’espace": "Mokambi · kokamba esika",
    "Contributeur · enrichir les contenus": "Mosungi · kobakisa makambo",
    "Lecteur · consulter les contenus": "Motángi · kotala makambo",
    "D’où vient votre famille ? Qui sont les premiers ancêtres connus ?":
      "Libota na bino ewuti wapi? Bankɔkɔ ya liboso oyo eyebani bazali banani?",
    "Le lieu, les personnes, le souvenir…": "Esika, bato, bokundoli…",
    "Le nom de votre famille": "Nkombo ya libota na bino",
    "Les valeurs, les liens ou les lieux qui vous réunissent…":
      "Bizaleli, boyokani to bisika oyo esangisaka bino…",
    "Qui était là ? Que s’est-il passé ? Qu’aimeriez-vous transmettre aux prochaines générations ?":
      "Banani bazalaki wana? Nini esalemaki? Nini bolingi kotikela bakitani?",
    "Son parcours, ses passions, ce que vous aimez partager d’elle…":
      "Mobembo ya bomoi na ye, bolingo na ye mpe oyo bolingi koloba mpo na ye…",
    "Un dimanche dans la maison de famille…": "Lomingo moko na ndako ya libota…",
    "Un moment à garder": "Ntango ya kobatela",
    "Un métier, une passion…": "Mosala, bolingo moko…",
    "Ville, pays": "Engumba, ekólo",
    photo: "foto",
    photos: "bafoto",
    "Aucun compte familial pour le moment. Votre accès central reste actif.":
      "Compte ya libota ezali naino te. Nzela na bino ya monene etikali kofungwama.",
    "Ce lien illustre le parcours ; il ne crée pas de compte réel.":
      "Lien oyo ezali kaka ndakisa; esalaka compte ya solo te.",
    "Ce repère met une personne en valeur ; l’arbre conserve tous les liens et toutes les branches.":
      "Elembo oyo elakisaka moto moko; nzete ebatelaka boyokani mpe bitape nyonso.",
    "Cet accès concerne uniquement cette famille. Vous pourrez le retirer depuis l’administration.":
      "Nzela oyo ezali kaka mpo na libota oyo. Bokoki kolongola yango na bokambi.",
    "Choisissez une personne à relier.": "Pona moto ya kokangisa.",
    "Choisissez une photo à ajouter.": "Pona foto ya kobakisa.",
    "Copiez ce lien et transmettez-le personnellement à votre proche. Aucun e-mail n’a été envoyé.":
      "Kopa lien oyo mpe tinda yango yo moko na ndeko. E-mail etindami te.",
    "Dans la démonstration, la photo reste dans cet onglet.":
      "Na ndakisa, foto etikali na onglet oyo.",
    "Invitation de démonstration": "Libyangi ya ndakisa",
    "La fiche est créée, mais le lien n’a pas pu être ajouté. Ajoutez le lien depuis sa fiche.":
      "Fishi esalemi, kasi boyokani ebakisami te. Bakisa yango na fishi.",
    "La fiche et ses liens familiaux seront supprimés. Les autres personnes resteront dans l’arbre.":
      "Fishi mpe boyokani na yango ekolongolama. Bato mosusu bakotikala na nzete.",
    "La page publique affiche le nom et la description de la famille, les personnes sélectionnées et les liens entre elles.":
      "Lokasa ya bato nyonso elakisi nkombo mpe ndimbola ya libota, bato oyo baponami mpe boyokani na bango.",
    "La description de la famille est également visible.": "Ndimbola ya libota mpe ezali komonana.",
    "Le lien avec ce parent sera ajouté à la création.":
      "Boyokani na moboti oyo ekobakisama tango fishi ekosalema.",
    "Le lien réel est personnel, à usage unique, et expire le":
      "Lien ya solo ezali ya moto moko, esalelamaka mbala moko mpe ekosila na",
    "Les modifications de la démonstration restent dans cet onglet.":
      "Mbongwana ya ndakisa etikali na onglet oyo.",
    "Les parents, enfants et unions se renseignent ensuite depuis la fiche.":
      "Baboti, bana mpe boyokani ekoki kobakisama na fishi.",
    "Les personnes, récits et photos ajoutés seront remplacés par les exemples d’origine.":
      "Bato, masolo mpe bafoto oyo ebakisami ekozongisama na bandakisa ya ebandeli.",
    "Les prochaines contributions apparaîtront ici.": "Makambo ya sika ekomonana awa.",
    "L’accès de cette personne à la famille sera retiré.":
      "Nzela ya moto oyo na libota ekolongolama.",
    "Membre de la famille": "Moto ya libota",
    "Modifier {name}": "Bongisa {name}",
    "Supprimer {name}": "Longola {name}",
    "Droits de {name}": "Makoki ya {name}",
    "Retirer l’accès de {name}": "Longola nzela ya {name}",
    "Créer la fiche d’un enfant de {name}": "Sala fishi ya mwana ya {name}",
    "Les détails pourront être complétés au fil du temps.":
      "Makambo mosusu ekoki kobakisama na sima.",
    "Seuls son nom, son genre et ses dates seront publiés. Les lieux, la biographie et les photos restent privés.":
      "Kaka nkombo, lolenge mpe mikolo na ye nde ekomonana. Bisika, lisolo mpe bafoto etikali ya sekele.",
    "Relier {name} à un membre de cet arbre.": "Kangisa {name} na moto ya nzete oyo.",
    "Invitation à {name}.": "Libyangi na {name}.",
    "JPEG, PNG ou WebP · 8 Mo maximum": "JPEG, PNG to WebP · 8 Mo mingi koleka",
    "Réinitialiser la démonstration": "Zongisa ndakisa na ebandeli",
    "Souhaitez-vous supprimer cet élément ?": "Bolingi kolongola likambo oyo?",
    "Sélectionner un membre de la famille": "Pona moto ya libota",
    "Un administrateur": "Mokambi moko",
    "Un enfant de": "Mwana ya",
    "Un parent de": "Moboti ya",
    "Une union n’ajoute pas automatiquement de lien de parenté avec les enfants.":
      "Boyokani ebakisaka bokitani ya bana yango moko te.",
    "Votre invitation est prête.": "Libyangi na bino esili.",
  },
};

const STORAGE_KEY = "racines-locale";
const COOKIE_NAME = "racines_locale";
const isAppLocale = (value: unknown): value is AppLocale =>
  appLocales.some((item) => item.code === value);

export function useAppLocale() {
  const locale = useState<AppLocale>("racines-app-locale", () => "fr");

  function translate(key: string, values: Record<string, string | number> = {}) {
    let message = locale.value === "fr" ? key : translations[locale.value][key] || key;
    for (const [name, value] of Object.entries(values))
      message = message.replaceAll(`{${name}}`, String(value));
    return message;
  }

  function persist(next: AppLocale) {
    if (!import.meta.client) return;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* The URL remains the source of truth if browser storage is blocked. */
    }
    try {
      document.cookie = `${COOKIE_NAME}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    } catch {
      /* Cookie restrictions must not block language selection. */
    }
    document.documentElement.lang = next;
  }

  function initializeLocale() {
    if (!import.meta.client) return locale.value;
    const fromUrl = localeFromPath(window.location.pathname);
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      /* Fall back to the cookie or French. */
    }
    const cookieValue = document.cookie
      .split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${COOKIE_NAME}=`))
      ?.slice(COOKIE_NAME.length + 1);
    locale.value =
      fromUrl ||
      (isAppLocale(saved) ? saved : null) ||
      (isAppLocale(cookieValue) ? cookieValue : null) ||
      "fr";
    persist(locale.value);
    if (!fromUrl) {
      const next = buildLocalePath(
        `${window.location.pathname}${window.location.search}${window.location.hash}`,
        locale.value,
      );
      window.history.replaceState({}, "", next);
    }
    return locale.value;
  }

  function setLocale(next: AppLocale) {
    if (!isAppLocale(next)) return;
    locale.value = next;
    persist(next);
    if (import.meta.client) {
      const target = buildLocalePath(
        `${window.location.pathname}${window.location.search}${window.location.hash}`,
        next,
      );
      window.history.pushState({}, "", target);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  }

  const intlLocale = computed(() =>
    locale.value === "en" ? "en-GB" : locale.value === "ln" ? "ln-CD" : "fr-FR",
  );

  return {
    locale,
    locales: appLocales,
    t: translate,
    intlLocale,
    initializeLocale,
    setLocale,
    localePath: (path: string) => buildLocalePath(path, locale.value),
    pathWithoutLocale,
  };
}
