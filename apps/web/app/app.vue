<script setup lang="ts">
import {
  Leaf,
  GitBranch,
  Users,
  BookOpen,
  Images,
  Settings2,
  ShieldCheck,
  LockKeyhole,
  Plus,
  Menu,
  X,
  Download,
  CalendarDays,
  MapPin,
  Heart,
  Pencil,
  Trash2,
  Mail,
  Copy,
  Check,
  LogOut,
  Sprout,
  ChevronDown,
  ChevronRight,
  Link2,
  Camera,
  ImagePlus,
  Clock3,
  Layers3,
  Eye,
  EyeOff,
  Info,
  LoaderCircle,
  Quote,
  CircleHelp,
  UserRound,
  CheckCircle2,
  Mars,
  Venus,
  CircleDot,
  HeartPulse,
  Ribbon,
} from "lucide-vue-next";
import {
  personName,
  getInitials,
  lifeDates,
  getGenerationCount,
  getFamilyMemberStats,
} from "@racines/domain";
const app = useFamilyApp();
const {
  demo,
  user,
  families,
  platformFamilies,
  familyId,
  family,
  persons,
  unions,
  parentLinks,
  stories,
  media,
  members,
  events,
  loading,
  error,
  toast,
  sessionReady,
  role,
  canEdit,
  canAdmin,
} = app;
const publicSlug = ref("");
if (import.meta.client) {
  const match = window.location.pathname.match(/^\/public\/([^/]+)\/?$/);
  const encodedSlug = match?.[1];
  if (encodedSlug)
    try {
      publicSlug.value = decodeURIComponent(encodedSlug);
    } catch {
      publicSlug.value = "invalid";
    }
}
const section = ref("tree");
const search = ref("");
const finderPersonIds = ref<string[] | null>(null);
const lineagePersonId = ref("");
const mobileNav = ref(false);
const selectedId = ref("");
const detailOpen = ref(false);
const modal = ref("");
const form = ref<Record<string, any>>({});
const formError = ref("");
const busy = ref(false);
const editId = ref("");
const pendingChildParent = ref("");
const uploadFile = ref<File | null>(null);
const uploadPreview = ref("");
const invitationResult = ref("");
const invitationToken = ref("");
const invitationExpiresAt = ref("");
const authForm = ref({ email: "", password: "", name: "" });
const showAuthPassword = ref(false);
const authError = ref("");
const galleryItem = ref<any>(null);
watch(user, () => {
  authForm.value.password = "";
  showAuthPassword.value = false;
});
const navItems = [
  { id: "tree", label: "Arbre généalogique", icon: GitBranch },
  { id: "people", label: "Les membres", icon: Users },
  { id: "history", label: "Notre histoire", icon: BookOpen },
  { id: "gallery", label: "Souvenirs", icon: Images },
];
const currentTitle = computed(
  () => navItems.find((n) => n.id === section.value)?.label || "Administration",
);
const selectedPerson = computed(() =>
  persons.value.find((p) => p.id === selectedId.value),
);
const generations = computed(() =>
  persons.value.length
    ? getGenerationCount({
        persons: persons.value,
        unions: unions.value,
        parentLinks: parentLinks.value,
      })
    : 0,
);
const memberStats = computed(() =>
  getFamilyMemberStats(persons.value, familyId.value),
);
const familyRoots = computed(() =>
  persons.value.filter(
    (p) => !parentLinks.value.some((l) => l.childId === p.id),
  ),
);
const filteredPersons = computed(() =>
  persons.value
    .filter(
      (person) =>
        finderPersonIds.value === null ||
        finderPersonIds.value.includes(person.id),
    )
    .sort((a, b) => personName(a).localeCompare(personName(b), "fr")),
);
const sortedStories = computed(() =>
  [...stories.value].sort((a, b) =>
    String(b.date).localeCompare(String(a.date)),
  ),
);
const portraits = computed(() =>
  persons.value.filter((p) => p.photoId || p.demoPortrait).slice(0, 8),
);
const parentRelations = computed(() =>
  parentLinks.value
    .filter((l) => l.childId === selectedId.value)
    .map((l) => ({
      link: l,
      person: persons.value.find((p) => p.id === l.parentId)!,
    }))
    .filter((r) => r.person),
);
const compareByBirth = (a: any, b: any) =>
  String(a?.birthDate || "9999").localeCompare(
    String(b?.birthDate || "9999"),
  ) || personName(a).localeCompare(personName(b), "fr");
const childRelations = computed(() =>
  parentLinks.value
    .filter((l) => l.parentId === selectedId.value)
    .map((l) => ({
      link: l,
      person: persons.value.find((p) => p.id === l.childId)!,
    }))
    .filter((r) => r.person)
    .sort((a, b) => compareByBirth(a.person, b.person)),
);
const partnerRelations = computed(() =>
  unions.value
    .filter((u) => u.partnerIds.includes(selectedId.value))
    .map((u) => ({
      union: u,
      person: persons.value.find(
        (p) =>
          p.id === u.partnerIds.find((id: string) => id !== selectedId.value),
      )!,
    }))
    .filter((r) => r.person),
);
const roleNames: Record<string, string> = {
  admin: "Administrateur",
  editor: "Contributeur",
  viewer: "Lecteur",
};
const categoryNames: Record<string, string> = {
  origins: "Nos origines",
  milestone: "Grand moment",
  memory: "Souvenir",
};
const unionNames: Record<string, string> = {
  married: "Mariage",
  partnered: "Union",
  separated: "Séparation",
  divorced: "Divorce",
  widowed: "Veuvage",
};
const relationNames: Record<string, string> = {
  biological: "Filiation",
  adoptive: "Adoption",
  guardian: "Tutelle",
};
const pageCopy: Record<
  string,
  { eyebrow: string; title: string; text: string }
> = {
  tree: {
    eyebrow: "LES LIENS QUI NOUS UNISSENT",
    title: "Nos racines, notre histoire.",
    text: "Un lieu pour retrouver les nôtres, transmettre nos souvenirs et faire vivre chaque génération.",
  },
  people: {
    eyebrow: "CHAQUE VISAGE, UNE HISTOIRE",
    title: "Une famille. Mille parcours.",
    text: "Retrouvez les proches qui font notre richesse et découvrez ce qui nous relie.",
  },
  history: {
    eyebrow: "LA MÉMOIRE EN PARTAGE",
    title: "D’où nous venons.",
    text: "Les récits, les lieux et les petits instants qui construisent notre grande histoire.",
  },
  gallery: {
    eyebrow: "CES INSTANTS QUI RESTENT",
    title: "Nos souvenirs précieux.",
    text: "Des portraits aux moments partagés, une mémoire vivante à transmettre.",
  },
  admin: {
    eyebrow: "PRENDRE SOIN DE NOTRE ESPACE",
    title: "La famille, en confiance.",
    text: "Invitez vos proches, choisissez leurs droits et veillez sur votre espace familial.",
  },
};
const page = computed(() => pageCopy[section.value] || pageCopy.tree!);
function navigate(id: string) {
  section.value = id;
  search.value = "";
  finderPersonIds.value = null;
  if (id !== "tree") lineagePersonId.value = "";
  mobileNav.value = false;
  detailOpen.value = false;
}
async function changeFamily(id: string) {
  detailOpen.value = false;
  selectedId.value = "";
  search.value = "";
  finderPersonIds.value = null;
  lineagePersonId.value = "";
  await app.switchFamily(id);
  if (!canAdmin.value && section.value === "admin") section.value = "tree";
}
async function changeDemoRole(event: Event) {
  detailOpen.value = false;
  modal.value = "";
  await app.switchDemoRole((event.target as HTMLSelectElement).value);
  if (!canAdmin.value && section.value === "admin") section.value = "tree";
}
function selectPerson(id: string) {
  selectedId.value = id;
  detailOpen.value = true;
}
function showLineage(id: string) {
  selectedId.value = id;
  lineagePersonId.value = id;
  search.value = "";
  finderPersonIds.value = null;
  detailOpen.value = false;
  section.value = "tree";
  mobileNav.value = false;
}
function openModal(name: string, data?: any) {
  formError.value = "";
  editId.value = "";
  invitationResult.value = "";
  pendingChildParent.value = "";
  uploadFile.value = null;
  if (uploadPreview.value) URL.revokeObjectURL(uploadPreview.value);
  uploadPreview.value = "";
  modal.value = name;
  if (name === "person") {
    form.value = {
      firstName: "",
      lastName: "",
      gender: "unspecified",
      birthDate: "",
      deathDate: "",
      birthPlace: "",
      location: "",
      occupation: "",
      bio: "",
      isPublic: false,
      ...(data || {}),
    };
    editId.value = data?.id || "";
  }
  if (name === "relation")
    form.value = {
      type: "parent",
      personId: "",
      kind: "biological",
      status: "married",
      startDate: "",
      endDate: "",
    };
  if (name === "story") {
    form.value = {
      title: "",
      content: "",
      date: "",
      category: "memory",
      ...(data || {}),
    };
    editId.value = data?.id || "";
  }
  if (name === "upload")
    form.value = { title: "", caption: "", personId: data?.personId || "" };
  if (name === "invite") form.value = { email: "", role: "viewer" };
  if (name === "family")
    form.value = {
      name: family.value?.name || "",
      description: family.value?.description || "",
      history: family.value?.history || "",
      rootPersonId: family.value?.rootPersonId || "",
      isPublic: family.value?.isPublic === true,
      publicSlug: family.value?.publicSlug || "",
    };
  if (name === "confirm") form.value = { ...data };
}
function addChild() {
  const parent = selectedId.value;
  openModal("person");
  pendingChildParent.value = parent;
  form.value.lastName = selectedPerson.value?.lastName || "";
}
function closeModal() {
  if (!busy.value) {
    modal.value = "";
    formError.value = "";
    if (uploadPreview.value) URL.revokeObjectURL(uploadPreview.value);
    uploadPreview.value = "";
  }
}
function actionPrimary() {
  if (section.value === "history") openModal("story");
  else if (section.value === "gallery") openModal("upload");
  else if (section.value === "admin") openModal("invite");
  else openModal("person");
}
const primaryLabel = computed(() =>
  section.value === "history"
    ? "Écrire un récit"
    : section.value === "gallery"
      ? "Ajouter des photos"
      : section.value === "admin"
        ? "Inviter un proche"
        : "Ajouter un proche",
);
async function perform(callback: () => Promise<any>, close = true) {
  if (busy.value) return;
  busy.value = true;
  formError.value = "";
  try {
    await callback();
    if (close) modal.value = "";
  } catch (e: any) {
    formError.value = e.message;
  } finally {
    busy.value = false;
  }
}
async function submitPerson() {
  await perform(async () => {
    const p = await app.savePerson(form.value, editId.value || undefined);
    if (pendingChildParent.value) {
      try {
        await app.addLink({
          parentId: pendingChildParent.value,
          childId: p.id,
          kind: "biological",
        });
      } catch (e: any) {
        editId.value = p.id;
        pendingChildParent.value = "";
        selectedId.value = p.id;
        detailOpen.value = true;
        throw new Error(
          `La fiche est créée, mais le lien n’a pas pu être ajouté. Fermez cette fenêtre puis ajoutez le lien depuis sa fiche : ${e.message}`,
        );
      }
    }
    selectedId.value = p.id;
    detailOpen.value = true;
  });
}
async function submitRelation() {
  await perform(async () => {
    if (!form.value.personId)
      throw new Error("Choisissez une personne à relier.");
    if (form.value.type === "union")
      await app.addUnion({
        partnerIds: [selectedId.value, form.value.personId],
        status: form.value.status,
        startDate: form.value.startDate,
        endDate: form.value.endDate,
      });
    else
      await app.addLink({
        parentId:
          form.value.type === "parent" ? form.value.personId : selectedId.value,
        childId:
          form.value.type === "parent" ? selectedId.value : form.value.personId,
        kind: form.value.kind,
      });
  });
}
async function submitStory() {
  await perform(() =>
    app.saveStory(
      {
        title: form.value.title,
        content: form.value.content,
        date: form.value.date,
        category: form.value.category,
      },
      editId.value || undefined,
    ),
  );
}
async function submitUpload() {
  await perform(async () => {
    if (!uploadFile.value) throw new Error("Choisissez une photo à ajouter.");
    await app.uploadMedia(
      uploadFile.value,
      form.value.title,
      form.value.caption,
      form.value.personId,
    );
  });
}
function onFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  uploadFile.value = file;
  if (uploadPreview.value) URL.revokeObjectURL(uploadPreview.value);
  uploadPreview.value = URL.createObjectURL(file);
  if (!form.value.title) form.value.title = file.name.replace(/\.[^.]+$/, "");
}
async function submitInvitation() {
  await perform(async () => {
    const result = await app.invite(form.value.email, form.value.role);
    invitationExpiresAt.value = result.invitation.expiresAt;
    invitationResult.value = `${window.location.origin}/?invitation=${encodeURIComponent(result.token)}`;
  }, false);
}
async function submitFamily() {
  const values = { ...form.value };
  if (!values.publicSlug) delete values.publicSlug;
  await perform(() => app.saveFamily(values));
}
async function copyInvite() {
  try {
    await navigator.clipboard.writeText(invitationResult.value);
    app.notify("Le lien a été copié.");
  } catch {
    app.notify("Sélectionnez le lien pour le copier manuellement.");
  }
}
async function confirmAction() {
  await perform(async () => {
    const { type, id } = form.value;
    if (type === "person") {
      await app.deletePerson(id);
      detailOpen.value = false;
      selectedId.value = "";
    }
    if (type === "story") await app.deleteStory(id);
    if (type === "media") {
      await app.deleteMedia(id);
      galleryItem.value = null;
    }
    if (type === "member") await app.deleteMember(id);
    if (type === "union" || type === "parent")
      await app.removeRelation(type, id);
    if (type === "reset") await app.resetDemo();
  });
}
async function inlineAction(callback: () => Promise<any>) {
  try {
    await callback();
  } catch (e: any) {
    app.notify(e.message);
  }
}
async function onLogin() {
  if (busy.value) return;
  busy.value = true;
  authError.value = "";
  try {
    if (invitationToken.value) {
      await app.acceptInvitation(
        invitationToken.value,
        authForm.value.name,
        authForm.value.password,
      );
      invitationToken.value = "";
      window.history.replaceState({}, "", window.location.pathname);
    } else await app.login(authForm.value.email, authForm.value.password);
  } catch (e: any) {
    authError.value = e.message;
  } finally {
    busy.value = false;
  }
}
function dateLabel(date: string) {
  if (!date) return "Une date à raconter";
  const d = new Date(date.length === 10 ? date + "T12:00:00" : date);
  return Number.isNaN(d.getTime())
    ? "Une date à raconter"
    : new Intl.DateTimeFormat("fr-FR", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(d);
}
function eventLabel(action: string) {
  const map: Record<string, string> = {
    "person.created": "Une fiche a été créée",
    "person.updated": "Une fiche a été mise à jour",
    "person.deleted": "Une fiche a été supprimée",
    "parent-link.created": "Un lien de filiation a été ajouté",
    "parent.created": "Un lien de filiation a été ajouté",
    "union.created": "Une union a été enregistrée",
    "story.created": "Un récit a été ajouté",
    "story.updated": "Un récit a été mis à jour",
    "media.created": "Une photo a été ajoutée",
    "invitation.created": "Une invitation a été créée",
    "membership.updated": "Des droits ont été modifiés",
    "membership.deleted": "Un accès a été retiré",
    "family.updated": "L’espace a été mis à jour",
  };
  return map[action] || "Une modification a été enregistrée";
}
function searchShortcut(event: KeyboardEvent) {
  if (
    event.key === "/" &&
    !modal.value &&
    !(event.target as HTMLElement)?.closest("input,textarea,select")
  ) {
    event.preventDefault();
    document.querySelector<HTMLInputElement>(".search-field input")?.focus();
  }
}
onBeforeUnmount(() => document.removeEventListener("keydown", searchShortcut));
onMounted(async () => {
  if (publicSlug.value) return;
  document.addEventListener("keydown", searchShortcut);
  invitationToken.value =
    new URLSearchParams(window.location.search).get("invitation") || "";
  await app.init();
});
</script>

<template>
  <PublicFamilyPage v-if="publicSlug" :slug="publicSlug" />
  <div v-else-if="!sessionReady" class="boot-screen">
    <span class="brand-symbol"><Leaf :size="30" /></span><strong>RACINES</strong
    ><LoaderCircle :size="23" class="spin" />
    <p>Votre maison de famille se prépare…</p>
  </div>
  <div v-else-if="!user || (invitationToken && !demo)" class="auth-page">
    <aside class="auth-art">
      <div class="brand">
        <span class="brand-symbol"><Leaf :size="28" /></span>
        <div><strong>RACINES</strong><span>Notre maison de famille</span></div>
      </div>
      <div class="auth-copy">
        <span class="eyebrow">UN HÉRITAGE QUI NOUS RASSEMBLE</span>
        <h1>
          Les racines nous unissent.<br />Les histoires nous font grandir.
        </h1>
        <p>
          Un espace intime pour ceux qui comptent. Votre famille, ses liens, ses
          souvenirs.
        </p>
        <div class="auth-illustration" aria-hidden="true">
          <div class="auth-person"><Heart /></div>
          <span class="auth-stem" />
          <div class="auth-branches">
            <span><Users /></span><span><Sprout /></span
            ><span><BookOpen /></span>
          </div>
        </div>
      </div>
      <span class="auth-private"
        ><LockKeyhole :size="15" />Un espace privé, sur invitation
        uniquement</span
      >
    </aside>
    <main class="auth-main">
      <div class="auth-form">
        <span class="small-icon purple"><LockKeyhole :size="24" /></span>
        <h2>
          {{
            invitationToken
              ? "Bienvenue dans la famille."
              : "Heureux de vous retrouver."
          }}
        </h2>
        <p>
          {{
            invitationToken
              ? "Choisissez votre nom et votre mot de passe pour accepter cette invitation."
              : "Connectez-vous pour retrouver votre espace familial."
          }}
        </p>
        <form @submit.prevent="onLogin">
          <label v-if="invitationToken"
            >Votre nom<input
              v-model="authForm.name"
              autocomplete="name"
              required
              maxlength="100"
              placeholder="Prénom et nom" /></label
          ><label v-else
            >Adresse e-mail<input
              v-model="authForm.email"
              type="email"
              autocomplete="email"
              required
              placeholder="vous@exemple.fr" /></label
          ><label
            >Mot de passe
            <span class="auth-password-field">
              <input
                v-model="authForm.password"
                :type="showAuthPassword ? 'text' : 'password'"
                :autocomplete="
                  invitationToken ? 'new-password' : 'current-password'
                "
                :minlength="invitationToken ? 12 : undefined"
                required
                :placeholder="
                  invitationToken
                    ? '12 caractères minimum'
                    : 'Votre mot de passe'
                "
              />
              <button
                class="auth-password-toggle"
                type="button"
                :aria-label="
                  showAuthPassword
                    ? 'Masquer le mot de passe'
                    : 'Afficher le mot de passe'
                "
                :aria-pressed="showAuthPassword"
                :title="
                  showAuthPassword
                    ? 'Masquer le mot de passe'
                    : 'Afficher le mot de passe'
                "
                @click="showAuthPassword = !showAuthPassword"
              >
                <EyeOff v-if="showAuthPassword" :size="18" />
                <Eye v-else :size="18" />
              </button>
            </span>
          </label>
          <p v-if="authError" class="form-error" role="alert">
            {{ authError }}
          </p>
          <button class="btn primary full" :disabled="busy">
            <LoaderCircle v-if="busy" :size="17" class="spin" />{{
              invitationToken
                ? "Rejoindre ma famille"
                : "Entrer dans mon espace"
            }}
          </button>
        </form>
        <p class="auth-help">
          <CircleHelp :size="15" />Pour obtenir un accès ou réinitialiser votre
          mot de passe, contactez l’administrateur de votre famille.
        </p>
        <button v-if="demo" class="btn quiet full" @click="app.init">
          Revenir à la démonstration
        </button>
      </div>
      <span class="auth-footer"
        >Chaque famille mérite un lieu pour se raconter.</span
      >
    </main>
  </div>
  <PlatformAdmin
    v-else-if="user?.isPlatformAdmin"
    :user="user"
    :families="platformFamilies"
    :demo="demo"
    :create-family="app.createPlatformFamily"
    :invite-admin="app.invitePlatformAdmin"
    :logout="app.logout"
    :switch-demo-role="app.switchDemoRole"
  />
  <div v-else class="app-layout">
    <div v-if="mobileNav" class="nav-shade" @click="mobileNav = false" />
    <aside class="sidebar" :class="{ 'sidebar-open': mobileNav }">
      <div class="brand">
        <span class="brand-symbol"><Leaf :size="26" /></span>
        <div><strong>RACINES</strong><span>Notre maison de famille</span></div>
        <button
          class="icon-btn sidebar-close"
          aria-label="Fermer le menu"
          @click="mobileNav = false"
        >
          <X :size="20" />
        </button>
      </div>
      <div class="family-switch">
        <span class="sidebar-caption">VOTRE ESPACE FAMILIAL</span>
        <div class="family-select-wrap">
          <span class="family-emblem"><Sprout :size="21" /></span
          ><select
            :value="familyId"
            aria-label="Choisir un espace familial"
            @change="changeFamily(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="f in families" :key="f.id" :value="f.id">
              {{ f.name }}
            </option></select
          ><ChevronDown :size="15" class="select-chevron" />
        </div>
        <span class="family-side">{{
          role === "admin" ? "Administration familiale" : "Espace familial privé"
        }}</span>
      </div>
      <nav class="main-nav" aria-label="Navigation principale">
        <button
          v-for="item in navItems"
          :key="item.id"
          :class="{ 'nav-active': section === item.id }"
          @click="navigate(item.id)"
        >
          <component :is="item.icon" :size="20" /><span>{{ item.label }}</span
          ><span v-if="item.id === 'people'" class="nav-count">{{
            persons.length
          }}</span>
        </button>
        <div class="nav-divider" />
        <button
          v-if="canAdmin"
          :class="{ 'nav-active': section === 'admin' }"
          @click="navigate('admin')"
        >
          <Settings2 :size="20" /><span>Administration</span>
        </button>
      </nav>
      <div class="sidebar-bottom">
        <div class="heritage-note">
          <span class="note-leaf"><Leaf :size="31" /></span>
          <p>
            Les plus belles histoires<br />se transmettent<br /><em
              >en famille.</em
            >
          </p>
          <span class="note-line" />
        </div>
        <div class="private-note">
          <ShieldCheck :size="17" />
          <div>
            <strong>Notre cercle privé</strong
            ><span>Nos souvenirs restent entre nous.</span>
          </div>
        </div>
        <button
          class="sidebar-profile"
          @click="inlineAction(app.logout)"
          title="Se déconnecter"
        >
          <span class="user-avatar">{{ user.name?.slice(0, 1) || "A" }}</span
          ><span
            ><strong>{{ user.name }}</strong
            ><small>{{
              user.isPlatformAdmin ? "Administrateur central" : roleNames[role]
            }}</small></span
          ><LogOut :size="17" />
        </button>
      </div>
    </aside>
    <main class="main-content">
      <header class="topbar">
        <div class="breadcrumbs">
          <button
            class="icon-btn mobile-menu"
            aria-label="Ouvrir le menu"
            @click="mobileNav = true"
          >
            <Menu :size="22" /></button
          ><span>Mon espace</span><ChevronRight :size="14" /><strong>{{
            currentTitle
          }}</strong>
        </div>
        <div class="topbar-right">
          <span class="private-pill"
            ><LockKeyhole :size="13" />Espace privé</span
          ><span class="topbar-divider" /><span class="user-avatar small">{{
            user.name?.slice(0, 1) || "A"
          }}</span
          ><button
            class="topbar-logout"
            type="button"
            aria-label="Se déconnecter de l’espace familial"
            @click="inlineAction(app.logout)"
          >
            <LogOut :size="16" /><span>Se déconnecter</span>
          </button>
        </div>
      </header>
      <div v-if="demo" class="demo-bar">
        <span><span class="demo-dot" />Démonstration · personnes fictives</span
        ><label
          ><span>Explorer en tant que</span
          ><select
            :value="user.id"
            aria-label="Choisir un rôle de démonstration"
            @change="changeDemoRole"
          >
            <option value="demo-admin">Administrateur central</option>
            <option value="demo-kambala">Admin · Famille Kambala</option>
            <option value="demo-lukusa">Admin · Famille Lukusa</option>
          </select></label
        >
      </div>
      <div class="page-content">
        <section class="page-heading">
          <div>
            <div class="eyebrow"><span />{{ page.eyebrow }}</div>
            <h1>{{ page.title }}</h1>
            <p>{{ page.text }}</p>
          </div>
          <div
            class="heading-family"
            v-if="section === 'tree' && persons.length"
          >
            <div class="avatar-stack">
              <Portrait
                v-for="p in portraits.slice(0, 4)"
                :key="p.id"
                :person="p"
                :src="app.photoUrl(p)"
              /><span class="avatar-more"
                >+{{ Math.max(0, persons.length - 4) }}</span
              >
            </div>
            <strong>{{ generations }} générations liées</strong
            ><span>Et tant d’histoires à transmettre</span>
          </div>
          <button
            v-else-if="canEdit"
            class="btn primary"
            @click="actionPrimary"
          >
            <Plus :size="18" />{{ primaryLabel }}
          </button>
        </section>
        <div v-if="error" class="error-banner" role="alert">
          <Info :size="20" />
          <p>{{ error }}</p>
          <button class="btn small-btn" @click="app.loadFamily">
            Réessayer
          </button>
        </div>
        <div v-if="!family && !loading" class="empty-state">
          <ShieldCheck :size="36" />
          <h2>Votre espace se prépare.</h2>
          <p>Un administrateur doit vous rattacher à votre famille.</p>
        </div>
        <template v-if="family">
          <div v-if="section === 'tree'" class="tree-page">
            <div class="family-summary">
              <div>
                <Users :size="18" /><strong>{{ persons.length }}</strong
                ><span>membres de la famille</span>
              </div>
              <i />
              <div>
                <Layers3 :size="18" /><strong>{{ generations }}</strong
                ><span>générations</span>
              </div>
              <i />
              <div>
                <Heart :size="18" /><strong>{{ unions.length }}</strong
                ><span>unions</span>
              </div>
              <span class="summary-spacer" /><button
                v-if="canAdmin"
                class="text-action"
                @click="openModal('family')"
              >
                <Settings2 :size="16" />Réglages de l’arbre
              </button>
            </div>
            <div class="section-toolbar member-search-toolbar">
              <PersonFinder
                v-model="search"
                :persons="persons"
                :unions="unions"
                :parent-links="parentLinks"
                :root-person-id="family?.rootPersonId"
                :photo-url="app.photoUrl"
                @filter="finderPersonIds = $event"
                @select="selectPerson"
                @lineage="showLineage"
              />
              <div class="toolbar-actions">
                <button
                  v-if="canEdit"
                  class="btn secondary export-btn"
                  @click="inlineAction(app.exportFamily)"
                >
                  <Download :size="17" /><span>Exporter</span></button
                ><button
                  v-if="canEdit"
                  class="btn primary"
                  @click="openModal('person')"
                >
                  <Plus :size="18" />Ajouter un proche
                </button>
              </div>
            </div>
            <FamilyTree
              :persons="persons"
              :unions="unions"
              :parent-links="parentLinks"
              :root-person-id="family?.rootPersonId"
              :search="search"
              :highlight-person-ids="finderPersonIds"
              :lineage-person-id="lineagePersonId"
              :photo-url="app.photoUrl"
              :selected-id="selectedId"
              @select="selectPerson"
              @clear-lineage="lineagePersonId = ''"
              ><template #empty-action
                ><button
                  v-if="canEdit"
                  class="btn primary"
                  @click="openModal('person')"
                >
                  <Plus :size="17" />Commencer notre arbre
                </button></template
              ></FamilyTree
            >
            <div class="below-tree">
              <article class="family-memory-note">
                <span class="quote-icon"><Quote :size="24" /></span>
                <div>
                  <span class="section-eyebrow"
                    >LA MÉMOIRE DE NOTRE FAMILLE</span
                  >
                  <p>
                    {{
                      family.description ||
                      "Nos liens dessinent un héritage vivant. Prenons le temps de le raconter."
                    }}
                  </p>
                  <button class="text-action" @click="navigate('history')">
                    <BookOpen :size="15" />Découvrir notre histoire
                  </button>
                </div>
                <span class="watermark-leaf"><Leaf :size="82" /></span>
              </article>
              <article class="contribute-note">
                <span class="small-icon peach"><Heart :size="20" /></span>
                <div>
                  <h3>Un souvenir à partager ?</h3>
                  <p>
                    Une anecdote, une photo, un prénom… Chaque détail enrichit
                    notre histoire.
                  </p>
                  <button
                    class="text-action"
                    @click="canEdit ? openModal('story') : navigate('history')"
                  >
                    {{ canEdit ? "Écrire un récit" : "Lire les récits"
                    }}<Pencil v-if="canEdit" :size="14" />
                  </button>
                </div>
              </article>
            </div>
          </div>
          <section v-else-if="section === 'people'">
            <div class="family-stats" aria-labelledby="family-stats-title">
              <div class="family-stats-heading">
                <div>
                  <span class="section-eyebrow">EN QUELQUES CHIFFRES</span>
                  <h2 id="family-stats-title">La famille aujourd’hui</h2>
                </div>
                <p v-if="memberStats.unspecified">
                  Genre non précisé : {{ memberStats.unspecified }}
                </p>
              </div>
              <dl class="family-stats-grid" aria-live="polite">
                <div class="family-stat stat-members">
                  <span aria-hidden="true"><Users :size="20" /></span>
                  <dt>Membres</dt>
                  <dd>{{ memberStats.total }}</dd>
                </div>
                <div class="family-stat stat-men">
                  <span aria-hidden="true"><Mars :size="20" /></span>
                  <dt>Hommes</dt>
                  <dd>{{ memberStats.male }}</dd>
                </div>
                <div class="family-stat stat-women">
                  <span aria-hidden="true"><Venus :size="20" /></span>
                  <dt>Femmes</dt>
                  <dd>{{ memberStats.female }}</dd>
                </div>
                <div class="family-stat stat-other">
                  <span aria-hidden="true"><CircleDot :size="20" /></span>
                  <dt>Autres</dt>
                  <dd>{{ memberStats.other }}</dd>
                </div>
                <div class="family-stat stat-living">
                  <span aria-hidden="true"><HeartPulse :size="20" /></span>
                  <dt>Vivants</dt>
                  <dd>{{ memberStats.living }}</dd>
                </div>
                <div class="family-stat stat-deceased">
                  <span aria-hidden="true"><Ribbon :size="20" /></span>
                  <dt>Décédés</dt>
                  <dd>{{ memberStats.deceased }}</dd>
                </div>
              </dl>
            </div>
            <PersonFinder
              v-model="search"
              class="people-finder"
              :persons="persons"
              :unions="unions"
              :parent-links="parentLinks"
              :root-person-id="family?.rootPersonId"
              :photo-url="app.photoUrl"
              :show-results="false"
              @filter="finderPersonIds = $event"
              @select="selectPerson"
              @lineage="showLineage"
            />
            <div v-if="!filteredPersons.length" class="empty-state">
              <Users :size="34" />
              <h3>Aucun membre trouvé.</h3>
              <p>Essayez un autre nom ou ajoutez votre premier proche.</p>
            </div>
            <div class="people-grid">
              <button
                v-for="p in filteredPersons"
                :key="p.id"
                class="member-card"
                @click="selectPerson(p.id)"
              >
                <div class="member-topline">
                  <span
                    class="person-mini-tag"
                    :class="p.deathDate ? 'tag-muted' : 'tag-lavender'"
                    >{{
                      p.deathDate ? "En notre mémoire" : "Notre famille"
                    }}</span
                  ><span class="member-detail-icon"
                    ><ChevronRight :size="17"
                  /></span>
                </div>
                <Portrait :person="p" :src="app.photoUrl(p)" size="large" />
                <h3>{{ personName(p) }}</h3>
                <p>{{ p.occupation || "Une histoire à découvrir" }}</p>
                <div class="member-card-meta">
                  <span><CalendarDays :size="14" />{{ lifeDates(p) }}</span
                  ><span v-if="p.location || p.birthPlace"
                    ><MapPin :size="14" />{{ p.location || p.birthPlace }}</span
                  >
                </div>
              </button>
            </div>
          </section>
          <section v-else-if="section === 'history'" class="history-page">
            <article class="origins-card">
              <div>
                <span class="eyebrow">DE GÉNÉRATION EN GÉNÉRATION</span>
                <h2>{{ family.name }}</h2>
                <p class="preserve-lines">
                  {{
                    family.history ||
                    "Notre histoire attend d’être racontée. Partagez les origines de votre famille, ses valeurs et les lieux qui vous rassemblent."
                  }}
                </p>
                <button
                  v-if="canAdmin"
                  class="btn secondary"
                  @click="openModal('family')"
                >
                  <Pencil :size="16" />Enrichir notre histoire
                </button>
              </div>
              <div class="origins-art" aria-hidden="true">
                <Leaf :size="120" /><span
                  >Les racines d’hier.<br />Les liens de demain.</span
                >
              </div>
            </article>
            <div class="section-title">
              <div>
                <h2>Le fil de nos souvenirs</h2>
                <p>Les moments qui nous ont façonnés.</p>
              </div>
              <span class="count-badge"
                >{{ stories.length }} récit{{
                  stories.length > 1 ? "s" : ""
                }}</span
              >
            </div>
            <div v-if="!stories.length" class="empty-state">
              <BookOpen :size="36" />
              <h3>Le premier chapitre reste à écrire.</h3>
              <p>
                Racontez un souvenir, un grand moment ou les origines de votre
                famille.
              </p>
              <button
                v-if="canEdit"
                class="btn primary"
                @click="openModal('story')"
              >
                <Plus :size="17" />Écrire notre premier récit
              </button>
            </div>
            <div class="timeline">
              <article
                v-for="(story, index) in sortedStories"
                :key="story.id"
                class="story-card"
              >
                <div class="timeline-marker">
                  <span>{{ story.date?.slice(0, 4) || "Mémoire" }}</span
                  ><i />
                </div>
                <div class="story-content">
                  <div class="story-top">
                    <span
                      class="person-mini-tag"
                      :class="index % 2 ? 'tag-peach' : 'tag-lavender'"
                      >{{ categoryNames[story.category] || "Souvenir" }}</span
                    ><span>{{ dateLabel(story.date) }}</span>
                    <div v-if="canEdit" class="story-actions">
                      <button
                        class="icon-btn"
                        :aria-label="`Modifier ${story.title}`"
                        @click="openModal('story', story)"
                      >
                        <Pencil :size="16" /></button
                      ><button
                        class="icon-btn"
                        :aria-label="`Supprimer ${story.title}`"
                        @click="
                          openModal('confirm', {
                            type: 'story',
                            id: story.id,
                            label: story.title,
                          })
                        "
                      >
                        <Trash2 :size="16" />
                      </button>
                    </div>
                  </div>
                  <h3>{{ story.title }}</h3>
                  <p class="preserve-lines">{{ story.content }}</p>
                </div>
              </article>
            </div>
          </section>
          <section v-else-if="section === 'gallery'" class="gallery-page">
            <div class="gallery-intro">
              <span class="small-icon peach"><Camera :size="22" /></span>
              <div>
                <h2>Le livre des moments partagés</h2>
                <p>
                  Les photos de cette famille sont accessibles uniquement à ses
                  membres.
                </p>
              </div>
              <span class="count-badge"
                >{{ media.length }} photo{{ media.length > 1 ? "s" : "" }}</span
              >
            </div>
            <div v-if="media.length" class="gallery-grid">
              <button
                v-for="item in media"
                :key="item.id"
                class="gallery-card"
                @click="galleryItem = item"
              >
                <img
                  :src="app.mediaUrl(item.id)"
                  :alt="item.title"
                  loading="lazy"
                />
                <div>
                  <h3>{{ item.title }}</h3>
                  <p>{{ item.caption || dateLabel(item.createdAt) }}</p>
                </div>
              </button>
            </div>
            <div v-else class="upload-empty">
              <div class="photo-stack" aria-hidden="true">
                <span><Images :size="36" /></span
                ><span><Heart :size="34" /></span
                ><span><Camera :size="36" /></span>
              </div>
              <h3>Faisons une place à nos souvenirs.</h3>
              <p>
                Un mariage, un repas du dimanche, un sourire.<br />Commencez
                votre collection de moments précieux.
              </p>
              <button
                v-if="canEdit"
                class="btn primary"
                @click="openModal('upload')"
              >
                <ImagePlus :size="18" />Ajouter ma première photo
              </button>
            </div>
            <template v-if="demo && portraits.length"
              ><div class="section-title">
                <div>
                  <h2>Les visages de l’arbre</h2>
                  <p>Portraits fictifs illustrant la démonstration.</p>
                </div>
              </div>
              <div class="portraits-gallery">
                <button
                  v-for="p in portraits"
                  :key="p.id"
                  @click="selectPerson(p.id)"
                >
                  <Portrait
                    :person="p"
                    :src="app.photoUrl(p)"
                    size="gallery"
                  /><strong>{{ personName(p) }}</strong
                  ><span>{{ p.occupation || "Notre famille" }}</span>
                </button>
              </div></template
            >
          </section>
          <section
            v-else-if="section === 'admin' && canAdmin"
            class="admin-page"
          >
            <div class="admin-notice">
              <ShieldCheck :size="24" />
              <div>
                <strong>Vous administrez cet espace familial.</strong>
                <p>
                  Chaque invitation donne accès uniquement à
                  {{ family?.name }}. Les autres familles de la plateforme
                  restent inaccessibles.
                </p>
              </div>
            </div>
            <div class="admin-grid">
              <article class="settings-card">
                <div class="section-title">
                  <div>
                    <h2>Notre espace</h2>
                    <p>Son identité et ses origines.</p>
                  </div>
                  <span class="small-icon purple"><Sprout :size="20" /></span>
                </div>
                <dl class="settings-list">
                  <div>
                    <dt>Nom de la famille</dt>
                    <dd>{{ family.name }}</dd>
                  </div>
                  <div>
                    <dt>Origine de l’arbre</dt>
                    <dd>
                      {{
                        personName(
                          persons.find((p) => p.id === family?.rootPersonId),
                        ) || "À définir"
                      }}
                    </dd>
                  </div>
                  <div>
                    <dt>Confidentialité</dt>
                    <dd>
                      <LockKeyhole :size="14" />{{
                        family.isPublic ? "Arbre public filtré" : "Sur invitation"
                      }}
                    </dd>
                  </div>
                </dl>
                <button class="btn secondary" @click="openModal('family')">
                  <Settings2 :size="16" />Personnaliser l’espace
                </button>
              </article>
              <article class="settings-card role-explainer">
                <div class="section-title">
                  <div>
                    <h2>À chacun sa place</h2>
                    <p>Des droits simples, choisis avec soin.</p>
                  </div>
                </div>
                <div>
                  <span class="small-icon purple"
                    ><Settings2 :size="18"
                  /></span>
                  <p>
                    <strong>Administrateur</strong
                    ><span
                      >Gère les contenus, les invitations et les droits.</span
                    >
                  </p>
                </div>
                <div>
                  <span class="small-icon peach"><Pencil :size="18" /></span>
                  <p>
                    <strong>Contributeur</strong
                    ><span>Enrichit l’arbre, les récits et les souvenirs.</span>
                  </p>
                </div>
                <div>
                  <span class="small-icon mint"><Eye :size="18" /></span>
                  <p>
                    <strong>Lecteur</strong
                    ><span>Explore les contenus de sa famille.</span>
                  </p>
                </div>
              </article>
            </div>
            <article class="members-access">
              <div class="section-title">
                <div>
                  <h2>Les accès à cette famille</h2>
                  <p>
                    {{ members.length }} compte{{
                      members.length > 1 ? "s" : ""
                    }}
                    rattaché{{ members.length > 1 ? "s" : "" }} à cet espace.
                  </p>
                </div>
                <button class="btn secondary" @click="openModal('invite')">
                  <Mail :size="16" />Inviter
                </button>
              </div>
              <div v-if="!members.length" class="small-empty">
                Aucun compte familial pour le moment. Votre accès central reste
                actif.
              </div>
              <div
                v-for="member in members"
                :key="member.id"
                class="access-row"
              >
                <span class="user-avatar">{{
                  (member.name || member.email || "?").slice(0, 1).toUpperCase()
                }}</span>
                <div>
                  <strong>{{ member.name || "Membre de la famille" }}</strong
                  ><span>{{ member.email }}</span>
                </div>
                <select
                  :value="member.role"
                  :aria-label="`Droits de ${member.name || member.email}`"
                  @change="
                    inlineAction(() =>
                      app.updateMember(
                        member.id,
                        ($event.target as HTMLSelectElement).value,
                      ),
                    )
                  "
                >
                  <option value="viewer">Lecteur</option>
                  <option value="editor">Contributeur</option>
                  <option value="admin">Administrateur</option></select
                ><button
                  class="icon-btn"
                  :aria-label="`Retirer l’accès de ${member.name || member.email}`"
                  @click="
                    openModal('confirm', {
                      type: 'member',
                      id: member.id,
                      label: member.name || member.email,
                    })
                  "
                >
                  <Trash2 :size="16" />
                </button>
              </div>
            </article>
            <article class="activity-card">
              <div class="section-title">
                <div>
                  <h2>La vie de notre espace</h2>
                  <p>Les dernières modifications de cette famille.</p>
                </div>
                <Clock3 :size="20" />
              </div>
              <div v-if="!events.length" class="small-empty">
                Les prochaines contributions apparaîtront ici.
              </div>
              <div
                v-for="event in events.slice(0, 8)"
                :key="event.id"
                class="activity-row"
              >
                <span class="activity-dot" />
                <div>
                  <strong>{{ eventLabel(event.action) }}</strong
                  ><span
                    >{{ event.actorName || "Un administrateur" }} ·
                    {{ dateLabel(event.createdAt || event.at) }}</span
                  >
                </div>
              </div>
            </article>
            <div v-if="demo" class="demo-reset">
              <p>
                Les modifications de la démonstration restent dans cet onglet.
              </p>
              <button
                class="text-action"
                @click="
                  openModal('confirm', {
                    type: 'reset',
                    label: 'la démonstration',
                  })
                "
              >
                Réinitialiser la démonstration
              </button>
            </div>
          </section>
        </template>
        <footer class="page-footer">
          <span><Leaf :size="14" />RACINES · Notre maison de famille</span
          ><span>Nos liens d’aujourd’hui. Notre héritage de demain.</span>
        </footer>
      </div>
    </main>
  </div>
  <Transition name="toast"
    ><div v-if="toast" class="toast-message" role="status">
      <CheckCircle2 :size="18" />{{ toast }}
    </div></Transition
  >

  <AppDialog
    v-if="detailOpen && selectedPerson && !modal"
    title="Un membre de notre famille"
    :subtitle="family?.name"
    drawer
    @close="detailOpen = false"
    ><div class="profile-hero">
      <Portrait
        :person="selectedPerson"
        :src="app.photoUrl(selectedPerson)"
        size="profile"
      /><button
        v-if="canEdit"
        class="profile-camera"
        aria-label="Ajouter un portrait"
        @click="openModal('upload', { personId: selectedId })"
      >
        <Camera :size="17" /></button
      ><span v-if="selectedPerson.deathDate" class="person-mini-tag tag-muted"
        >En notre mémoire</span
      >
      <h2>{{ personName(selectedPerson) }}</h2>
      <p>
        {{ selectedPerson.occupation || "Chaque vie mérite d’être racontée." }}
      </p>
      <div class="profile-dates">
        <CalendarDays :size="15" />{{ lifeDates(selectedPerson) }}
      </div>
    </div>
    <div class="profile-actions">
      <button class="btn primary" @click="showLineage(selectedPerson.id)">
        <GitBranch :size="16" />Voir sa lignée
      </button>
      <button
        v-if="canEdit"
        class="btn secondary"
        @click="openModal('person', selectedPerson)"
      >
        <Pencil :size="16" />Modifier</button
      ><button v-if="canEdit" class="btn secondary" @click="openModal('relation')">
        <Link2 :size="16" />Ajouter un lien
      </button>
    </div>
    <section class="profile-section">
      <h3>Son histoire</h3>
      <p class="preserve-lines">
        {{
          selectedPerson.bio ||
          "Un souvenir, une passion, un parcours… Cette histoire attend d’être enrichie."
        }}
      </p>
      <div v-if="selectedPerson.birthPlace" class="profile-fact">
        <MapPin :size="16" /><span
          >Naissance à <strong>{{ selectedPerson.birthPlace }}</strong></span
        >
      </div>
      <div v-if="selectedPerson.location" class="profile-fact">
        <MapPin :size="16" /><span
          >Réside à <strong>{{ selectedPerson.location }}</strong></span
        >
      </div>
    </section>
    <section class="profile-section">
      <h3>
        Ses parents <span>{{ parentRelations.length }}</span>
      </h3>
      <p v-if="!parentRelations.length" class="small-empty">
        Les parents ne sont pas encore renseignés.
      </p>
      <div
        v-for="item in parentRelations"
        :key="item.link.id"
        class="relative-row"
      >
        <button @click="selectedId = item.person.id">
          <Portrait
            :person="item.person"
            :src="app.photoUrl(item.person)"
          /><span
            ><strong>{{ personName(item.person) }}</strong
            ><small>{{ relationNames[item.link.kind] }}</small></span
          ></button
        ><button
          v-if="canEdit"
          class="icon-btn"
          aria-label="Supprimer ce lien de parenté"
          @click="
            openModal('confirm', {
              type: 'parent',
              id: item.link.id,
              label: 'ce lien de parenté',
            })
          "
        >
          <X :size="15" />
        </button>
      </div>
    </section>
    <section class="profile-section">
      <h3>
        Ses unions <span>{{ partnerRelations.length }}</span>
      </h3>
      <p v-if="!partnerRelations.length" class="small-empty">
        Aucune union renseignée.
      </p>
      <div
        v-for="item in partnerRelations"
        :key="item.union.id"
        class="relative-row"
      >
        <button @click="selectedId = item.person.id">
          <Portrait
            :person="item.person"
            :src="app.photoUrl(item.person)"
          /><span
            ><strong>{{ personName(item.person) }}</strong
            ><small
              >{{ unionNames[item.union.status]
              }}{{
                item.union.startDate
                  ? " · " + item.union.startDate.slice(0, 4)
                  : ""
              }}</small
            ></span
          ></button
        ><button
          v-if="canEdit"
          class="icon-btn"
          aria-label="Supprimer cette union"
          @click="
            openModal('confirm', {
              type: 'union',
              id: item.union.id,
              label: 'cette union',
            })
          "
        >
          <X :size="15" />
        </button>
      </div>
    </section>
    <section class="profile-section">
      <h3>
        Ses enfants <span>{{ childRelations.length }}</span><button
          v-if="canEdit"
          class="icon-btn"
          aria-label="Créer la fiche d’un enfant"
          @click="addChild"
        >
          <Plus :size="17" />
        </button>
      </h3>
      <p v-if="!childRelations.length" class="small-empty">
        Aucun enfant renseigné.
      </p>
      <div
        v-for="item in childRelations"
        :key="item.link.id"
        class="relative-row"
      >
        <button @click="selectedId = item.person.id">
          <Portrait
            :person="item.person"
            :src="app.photoUrl(item.person)"
          /><span
            ><strong>{{ personName(item.person) }}</strong
            ><small>{{ relationNames[item.link.kind] }}</small></span
          ></button
        ><button
          v-if="canEdit"
          class="icon-btn"
          aria-label="Supprimer ce lien de parenté"
          @click="
            openModal('confirm', {
              type: 'parent',
              id: item.link.id,
              label: 'ce lien de parenté',
            })
          "
        >
          <X :size="15" />
        </button>
      </div>
      <button v-if="canEdit" class="text-action" @click="addChild">
        <Plus :size="15" />Créer la fiche d’un enfant
      </button>
    </section>
    <button
      v-if="canEdit"
      class="text-action danger-text profile-delete"
      @click="
        openModal('confirm', {
          type: 'person',
          id: selectedId,
          label: personName(selectedPerson),
        })
      "
    >
      <Trash2 :size="15" />Supprimer cette fiche
    </button></AppDialog
  >

  <AppDialog
    v-if="modal === 'person'"
    :title="editId ? 'Une histoire à enrichir' : 'Une nouvelle branche'"
    :subtitle="
      pendingChildParent
        ? 'Créer la fiche d’un enfant de ' +
          personName(persons.find((p) => p.id === pendingChildParent))
        : 'Les détails pourront être complétés au fil du temps.'
    "
    wide
    @close="closeModal"
    ><form class="form-grid" @submit.prevent="submitPerson">
      <label
        >Prénom <span>*</span
        ><input
          v-model="form.firstName"
          required
          maxlength="80"
          placeholder="Prénom" /></label
      ><label
        >Nom<input
          v-model="form.lastName"
          maxlength="80"
          placeholder="Nom de famille" /></label
      ><label
        >Genre<select v-model="form.gender">
          <option value="unspecified">Non précisé</option>
          <option value="female">Femme</option>
          <option value="male">Homme</option>
          <option value="other">Autre</option>
        </select></label
      ><label
        >Profession ou activité<input
          v-model="form.occupation"
          maxlength="150"
          placeholder="Un métier, une passion…" /></label
      ><label
        >Date de naissance<input v-model="form.birthDate" type="date" /></label
      ><label
        >Date de décès <small>si applicable</small
        ><input
          v-model="form.deathDate"
          type="date"
          :min="form.birthDate || undefined" /></label
      ><label
        >Lieu de naissance<input
          v-model="form.birthPlace"
          maxlength="180"
          placeholder="Ville, pays" /></label
      ><label
        >Lieu de résidence<input
          v-model="form.location"
          maxlength="180"
          placeholder="Ville, pays" /></label
      ><label class="span-2"
        >Quelques mots sur cette personne<textarea
          v-model="form.bio"
          rows="4"
          maxlength="12000"
          placeholder="Son parcours, ses passions, ce que vous aimez partager d’elle…"
        />
      </label>
      <label v-if="canAdmin" class="span-2 publication-choice">
        <input v-model="form.isPublic" type="checkbox" />
        <span
          ><strong>Afficher cette personne dans l’arbre public</strong
          ><small
            >Seuls son nom, son genre et ses dates seront publiés. Les lieux,
            la biographie et les photos restent privés.</small
          ></span
        >
      </label>
      <p class="form-hint span-2">
        <Info :size="15" />{{
          pendingChildParent
            ? "Le lien avec ce parent sera ajouté à la création."
            : "Les parents, enfants et unions se renseignent ensuite depuis la fiche."
        }}
      </p>
      <p v-if="formError" class="form-error span-2" role="alert">
        {{ formError }}
      </p>
      <div class="dialog-actions span-2">
        <button class="btn secondary" type="button" @click="closeModal">
          Annuler</button
        ><button class="btn primary" :disabled="busy">
          <LoaderCircle v-if="busy" class="spin" :size="17" />{{
            editId ? "Enregistrer les modifications" : "Ajouter à notre famille"
          }}
        </button>
      </div>
    </form></AppDialog
  >
  <AppDialog
    v-if="modal === 'relation'"
    title="Tisser un lien familial"
    :subtitle="
      'Relier ' + personName(selectedPerson) + ' à un membre de cet arbre.'
    "
    @close="closeModal"
    ><form @submit.prevent="submitRelation">
      <label
        >Quel lien souhaitez-vous ajouter ?<select v-model="form.type">
          <option value="parent">
            Un parent de {{ selectedPerson?.firstName }}
          </option>
          <option value="child">
            Un enfant de {{ selectedPerson?.firstName }}
          </option>
          <option value="union">Une union / un mariage</option>
        </select></label
      ><label
        >Personne à relier<select v-model="form.personId" required>
          <option disabled value="">
            Sélectionner un membre de la famille
          </option>
          <option
            v-for="p in persons.filter((p) => p.id !== selectedId)"
            :key="p.id"
            :value="p.id"
          >
            {{ personName(p) }}
          </option>
        </select></label
      ><template v-if="form.type === 'union'"
        ><label
          >Nature de l’union<select v-model="form.status">
            <option
              v-for="(label, value) in unionNames"
              :key="value"
              :value="value"
            >
              {{ label }}
            </option>
          </select></label
        >
        <div class="form-grid">
          <label
            >Début de l’union<input
              v-model="form.startDate"
              type="date" /></label
          ><label
            >Fin de l’union<input
              v-model="form.endDate"
              type="date"
              :min="form.startDate || undefined"
          /></label>
        </div>
        <p class="form-hint">
          <Info :size="15" />Une union n’ajoute pas automatiquement de lien de
          parenté avec les enfants.
        </p></template
      ><label v-else
        >Type de filiation<select v-model="form.kind">
          <option value="biological">Filiation biologique</option>
          <option value="adoptive">Adoption</option>
          <option value="guardian">Tutelle</option>
        </select></label
      >
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" @click="closeModal">
          Annuler</button
        ><button class="btn primary" :disabled="busy">
          <Link2 :size="16" />Créer ce lien
        </button>
      </div>
    </form></AppDialog
  >
  <AppDialog
    v-if="modal === 'story'"
    :title="editId ? 'Faire vivre ce récit' : 'Un souvenir à transmettre'"
    subtitle="Les petits détails font les grandes histoires."
    wide
    @close="closeModal"
    ><form @submit.prevent="submitStory">
      <label
        >Titre du récit <span>*</span
        ><input
          v-model="form.title"
          required
          minlength="2"
          maxlength="180"
          placeholder="Un dimanche dans la maison de famille…"
      /></label>
      <div class="form-grid">
        <label
          >Catégorie<select v-model="form.category">
            <option value="memory">Souvenir</option>
            <option value="origins">Nos origines</option>
            <option value="milestone">Grand moment</option>
          </select></label
        ><label
          >Date <small>facultative</small
          ><input v-model="form.date" type="date"
        /></label>
      </div>
      <label
        >Votre récit <span>*</span
        ><textarea
          v-model="form.content"
          required
          rows="9"
          maxlength="24000"
          placeholder="Qui était là ? Que s’est-il passé ? Qu’aimeriez-vous transmettre aux prochaines générations ?"
        />
      </label>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" @click="closeModal">
          Annuler</button
        ><button class="btn primary" :disabled="busy">
          <BookOpen :size="17" />Enregistrer ce récit
        </button>
      </div>
    </form></AppDialog
  >
  <AppDialog
    v-if="modal === 'upload'"
    title="Une image, mille souvenirs"
    subtitle="Une photo privée, partagée uniquement avec cette famille."
    @close="closeModal"
    ><form @submit.prevent="submitUpload">
      <label class="file-drop"
        ><input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          @change="onFile"
        /><img
          v-if="uploadPreview"
          :src="uploadPreview"
          alt="Aperçu de la photo choisie"
        /><template v-else
          ><span class="small-icon purple"><ImagePlus :size="27" /></span
          ><strong>Choisir une photo</strong
          ><span>JPEG, PNG ou WebP · 8 Mo maximum</span></template
        ><span v-if="uploadPreview" class="file-change"
          >Choisir une autre photo</span
        ></label
      ><label
        >Titre<input
          v-model="form.title"
          maxlength="200"
          required
          placeholder="Un moment à garder" /></label
      ><label
        >Légende<textarea
          v-model="form.caption"
          rows="3"
          maxlength="5000"
          placeholder="Le lieu, les personnes, le souvenir…"
        /></label
      ><label
        >Utiliser comme portrait de<select v-model="form.personId">
          <option value="">Aucun · photo de souvenir</option>
          <option v-for="p in persons" :key="p.id" :value="p.id">
            {{ personName(p) }}
          </option>
        </select></label
      >
      <p v-if="demo" class="form-hint">
        <Info :size="15" />Dans la démonstration, la photo reste dans cet
        onglet.
      </p>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" @click="closeModal">
          Annuler</button
        ><button class="btn primary" :disabled="busy">
          <LoaderCircle v-if="busy" class="spin" :size="17" />Ajouter la photo
        </button>
      </div>
    </form></AppDialog
  >
  <AppDialog
    v-if="modal === 'family'"
    title="L’identité de notre famille"
    subtitle="Les premiers mots de votre histoire commune."
    wide
    @close="closeModal"
    ><form @submit.prevent="submitFamily">
      <label
        >Nom de l’espace familial<input
          v-model="form.name"
          required
          maxlength="120"
          placeholder="Le nom de votre famille" /></label
      ><label
        >Une phrase pour nous décrire<textarea
          v-model="form.description"
          rows="2"
          maxlength="500"
          placeholder="Les valeurs, les liens ou les lieux qui vous réunissent…"
        /></label
      ><label
        >L’histoire de notre famille<textarea
          v-model="form.history"
          rows="7"
          maxlength="24000"
          placeholder="D’où vient votre famille ? Qui sont les premiers ancêtres connus ?"
        /></label
      ><label
        >Personne à l’origine de l’arbre<select v-model="form.rootPersonId">
          <option value="">À définir</option>
          <option v-for="p in persons" :key="p.id" :value="p.id">
            {{ personName(p) }}
          </option>
        </select></label
      >
      <label class="publication-choice">
        <input v-model="form.isPublic" type="checkbox" />
        <span
          ><strong>Activer l’arbre public</strong
          ><small
            >La page publique contient uniquement les personnes cochées comme
            visibles et leurs liens communs.</small
          ></span
        >
      </label>
      <label v-if="form.isPublic"
        >Adresse publique<input
          v-model="form.publicSlug"
          required
          maxlength="80"
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          placeholder="famille-durand" /><small
          >Adresse : /public/{{ form.publicSlug }}</small
        ></label
      >
      <p class="form-hint">
        <Info :size="15" />Ce repère met une personne en valeur ; l’arbre
        conserve tous les liens et toutes les branches.
      </p>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" @click="closeModal">
          Annuler</button
        ><button class="btn primary" :disabled="busy">Enregistrer</button>
      </div>
    </form></AppDialog
  >
  <AppDialog
    v-if="modal === 'invite'"
    title="Ouvrir la porte à un proche"
    :subtitle="'Invitation à ' + (family?.name || 'cette famille') + '.'"
    @close="closeModal"
    ><form v-if="!invitationResult" @submit.prevent="submitInvitation">
      <label
        >Adresse e-mail de votre proche<input
          v-model="form.email"
          type="email"
          required
          placeholder="proche@exemple.fr" /></label
      ><label
        >Son rôle dans cet espace<select v-model="form.role">
          <option value="viewer">Lecteur · consulter les contenus</option>
          <option value="editor">Contributeur · enrichir les contenus</option>
          <option value="admin">Administrateur · gérer l’espace</option>
        </select></label
      >
      <p class="form-hint">
        <LockKeyhole :size="16" />Cet accès concerne uniquement cette famille.
        Vous pourrez le retirer depuis l’administration.
      </p>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" @click="closeModal">
          Annuler</button
        ><button class="btn primary" :disabled="busy">
          <Mail :size="17" />Créer l’invitation
        </button>
      </div>
    </form>
    <div v-else class="invite-success">
      <span class="success-icon"><Check :size="28" /></span>
      <h3>
        {{
          demo ? "Invitation de démonstration" : "Votre invitation est prête."
        }}
      </h3>
      <p>
        {{
          demo
            ? "Ce lien illustre le parcours ; il ne crée pas de compte réel."
            : "Copiez ce lien et transmettez-le personnellement à votre proche. Aucun e-mail n’a été envoyé."
        }}
      </p>
      <p>
        <strong>{{ form.email }}</strong> · {{ roleNames[form.role] }}
      </p>
      <label
        >Lien d’invitation<input
          readonly
          :value="invitationResult"
          @focus="($event.target as HTMLInputElement).select()" /></label
      ><button class="btn primary full" @click="copyInvite">
        <Copy :size="17" />Copier le lien
      </button>
      <p class="form-hint">
        Le lien réel est personnel, à usage unique, et expire le
        {{ dateLabel(invitationExpiresAt) }}.
      </p>
    </div></AppDialog
  >
  <AppDialog
    v-if="modal === 'confirm'"
    :title="
      form.type === 'reset' ? 'Revenir au début ?' : 'Confirmer la suppression'
    "
    @close="closeModal"
    ><div class="confirm-content">
      <span class="small-icon peach"><Trash2 :size="24" /></span>
      <p v-if="form.type === 'person'">
        La fiche de <strong>{{ form.label }}</strong> et ses liens familiaux
        seront supprimés. Les autres personnes resteront dans l’arbre.
      </p>
      <p v-else-if="form.type === 'member'">
        L’accès de <strong>{{ form.label }}</strong> à cette famille sera
        retiré.
      </p>
      <p v-else-if="form.type === 'reset'">
        Les personnes, récits et photos ajoutés dans cet onglet seront remplacés
        par les exemples d’origine.
      </p>
      <p v-else>
        Souhaitez-vous supprimer <strong>{{ form.label }}</strong> ?
      </p>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" @click="closeModal">Conserver</button
        ><button class="btn danger" :disabled="busy" @click="confirmAction">
          {{ form.type === "reset" ? "Réinitialiser" : "Confirmer" }}
        </button>
      </div>
    </div></AppDialog
  >
  <AppDialog
    v-if="galleryItem && !modal"
    :title="galleryItem.title"
    wide
    @close="galleryItem = null"
    ><img
      class="lightbox-image"
      :src="app.mediaUrl(galleryItem.id)"
      :alt="galleryItem.title"
    />
    <p class="lightbox-caption">{{ galleryItem.caption }}</p>
    <div class="dialog-actions">
      <span>{{ dateLabel(galleryItem.createdAt) }}</span
      ><button
        v-if="canEdit"
        class="btn secondary danger-text"
        @click="
          openModal('confirm', {
            type: 'media',
            id: galleryItem.id,
            label: galleryItem.title,
          })
        "
      >
        <Trash2 :size="16" />Supprimer
      </button>
    </div></AppDialog
  >
</template>
