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
  UsersRound,
} from "lucide-vue-next";
import {
  personName,
  getInitials,
  lifeDates,
  layoutTree,
  getFamilyMemberStats,
} from "@racines/domain";
import type { Person } from "@racines/domain";
const i18n = useAppLocale();
const { initializeLocale, intlLocale, locale, localePath, t } = i18n;
initializeLocale();
useHead(() => ({
  title: `RACINES — ${t("Notre maison de famille")}`,
  htmlAttrs: { lang: locale.value },
  meta: [
    {
      name: "description",
      content: t(
        "Un espace intime pour ceux qui comptent. Votre famille, ses liens, ses souvenirs.",
      ),
    },
  ],
}));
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
  twinLinks,
  supplementaryIntroductions,
  stories,
  media,
  members,
  events,
  loading,
  treeReady,
  section,
  sectionLoading,
  sectionError,
  error,
  toast,
  sessionReady,
  role,
  canEdit,
  canAdmin,
} = app;
const publicSlug = ref("");
if (import.meta.client) {
  const path = window.location.pathname.replace(/^\/(?:fr|en|ln)(?=\/|$)/, "") || "/";
  const match = path.match(/^\/public\/([^/]+)\/?$/);
  const encodedSlug = match?.[1];
  if (encodedSlug)
    try {
      publicSlug.value = decodeURIComponent(encodedSlug);
    } catch {
      publicSlug.value = "invalid";
    }
}
const publicData = shallowRef<Awaited<ReturnType<typeof app.loadPublicTree>>>(null);
const publicError = ref("");
async function loadPublicPage() {
  publicError.value = "";
  try {
    publicData.value = await app.loadPublicTree(publicSlug.value);
    if (!publicData.value) publicError.value = "Cet arbre public est introuvable.";
  } catch (reason: any) {
    publicError.value = reason.response?.status === 404
      ? "Cet arbre public est introuvable."
      : "La connexion est momentanément indisponible. Réessayez.";
  }
}
// Start the data request while Nuxt loads the page and the tree components.
if (import.meta.client) {
  if (publicSlug.value) void loadPublicPage();
  else void app.init();
}
const search = ref("");
const finderPersonIds = ref<string[] | null>(null);
const lineagePersonId = ref("");
const mobileNav = ref(false);
const menuButton = ref<HTMLButtonElement | null>(null);
const sidebar = ref<HTMLElement | null>(null);
let narrowLayout: MediaQueryList | undefined;
function closeMenu() {
  mobileNav.value = false;
  nextTick(() => menuButton.value?.focus());
}
function resetMenuLayout() {
  if (!narrowLayout?.matches) mobileNav.value = false;
}
watch(mobileNav, open => {
  if (open) nextTick(() => sidebar.value?.querySelector<HTMLButtonElement>(".sidebar-close")?.focus());
});
function menuKeydown(event: KeyboardEvent) {
  if (!mobileNav.value) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeMenu();
  }
  if (event.key !== "Tab" || !sidebar.value) return;
  const controls = sidebar.value.querySelectorAll<HTMLElement>("button,select");
  const first = controls[0];
  const last = controls[controls.length - 1];
  if (document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}
const selectedId = ref("");
const detailOpen = ref(false);
const modal = ref("");
const form = ref<Record<string, any>>({});
const relationPersonSearch = ref("");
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
watch(
  () => modal.value,
  (value) => {
    if (value !== "relation") relationPersonSearch.value = "";
  },
);
watch(() => user.value?.id, () => {
  authForm.value.password = "";
  showAuthPassword.value = false;
  detailOpen.value = false;
  modal.value = "";
  galleryItem.value = null;
});
const navItems = computed(() => [
  { id: "tree", label: t("Arbre généalogique"), icon: GitBranch },
  { id: "people", label: t("Les membres"), icon: Users },
  { id: "history", label: t("Notre histoire"), icon: BookOpen },
  { id: "gallery", label: t("Souvenirs"), icon: Images },
]);
const currentTitle = computed(
  () =>
    navItems.value.find((n) => n.id === section.value)?.label ||
    t("Administration"),
);
const selectedPerson = computed(() =>
  persons.value.find((p) => p.id === selectedId.value),
);
const fullGraph = computed(() => layoutTree({
  persons: persons.value,
  unions: unions.value,
  parentLinks: parentLinks.value,
  twinLinks: twinLinks.value,
  supplementaryIntroductions: supplementaryIntroductions.value,
  rootPersonId: family.value?.rootPersonId,
}));
const generations = computed(() => fullGraph.value.nodes.reduce(
  (count, node) => Math.max(count, node.generation + 1), 0,
));
const memberStats = computed(() =>
  getFamilyMemberStats(persons.value, familyId.value),
);
const familyRoots = computed(() =>
  {
    const children = new Set(parentLinks.value.map(link => link.childId));
    return persons.value.filter(p => !children.has(p.id));
  },
);
const finderIds = computed(() => finderPersonIds.value === null ? null : new Set(finderPersonIds.value));
const filteredPersons = computed(() =>
  persons.value
    .filter(
      (person) =>
        finderIds.value === null || finderIds.value.has(person.id),
    )
    .sort((a, b) =>
      personName(a).localeCompare(personName(b), intlLocale.value),
    ),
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
  ) || personName(a).localeCompare(personName(b), intlLocale.value);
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
const twinRelations = computed(() =>
  twinLinks.value
    .filter((link) => link.personIds.includes(selectedId.value))
    .map((link) => ({
      link,
      person: persons.value.find((person) => person.id === link.personIds.find((id) => id !== selectedId.value))!,
    }))
    .filter((relation) => relation.person),
);
const twinCandidates = computed(() => {
  const linkedIds = new Set(twinRelations.value.map((relation) => relation.person.id));
  return persons.value.filter((person) => person.id !== selectedId.value && !linkedIds.has(person.id));
});
const partnerRelations = computed(() =>
  unions.value
    .filter((u) => u.partnerIds.includes(selectedId.value))
    .map((u) => ({
      union: (() => {
        const visual = fullGraph.value.edges.find((edge) => edge.type === "union" && edge.id === u.id);
        return {
          ...u,
          role: visual?.role || "primary",
          introducedById: visual?.introducedById || "",
        };
      })(),
      person: persons.value.find(
        (p) =>
          p.id === u.partnerIds.find((id: string) => id !== selectedId.value),
      )!,
    }))
    .filter((r) => r.person),
);
const selectedPresentation = computed(() =>
  supplementaryIntroductions.value.find(
    (introduction) => introduction.presentedPersonId === selectedId.value,
  ),
);
const isSelectedRootPartner = computed(() => {
  const rootId = family.value?.rootPersonId;
  return Boolean(rootId && selectedPerson.value?.gender === "female" && selectedId.value !== rootId && unions.value.some(
    (union) => union.partnerIds.includes(rootId) && union.partnerIds.includes(selectedId.value),
  ));
});
const supplementaryPresenterCandidates = computed(() => {
  if (!isSelectedRootPartner.value) return [];
  const rootId = family.value?.rootPersonId;
  const currentPresenterId = selectedPresentation.value?.presenterPersonId;
  const partnerIds = new Set(
    unions.value
      .filter((union) => rootId && union.partnerIds.includes(rootId))
      .map((union) => union.partnerIds.find((id) => id !== rootId))
      .filter((id): id is string => Boolean(id) && id !== selectedId.value),
  );
  return persons.value
    .filter((person) => person.gender === "female" && partnerIds.has(person.id))
    .filter((person) => person.id === currentPresenterId || !parentLinks.value.some((link) => link.parentId === person.id))
    .sort((a, b) => personName(a).localeCompare(personName(b), intlLocale.value));
});
const selectedPresenter = computed(() =>
  persons.value.find((person) => person.id === selectedPresentation.value?.presenterPersonId),
);
const relationPersonCandidates = computed(() => {
  const query = relationPersonSearch.value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase(intlLocale.value)
    .trim();
  return persons.value
    .filter((person) => person.id !== selectedId.value)
    .filter((person) =>
      person.id === form.value.personId ||
      !query ||
      personName(person)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase(intlLocale.value)
        .includes(query),
    )
    .sort((a, b) => personName(a).localeCompare(personName(b), intlLocale.value));
});
const roleNames = computed<Record<string, string>>(() => ({
  admin: t("Administrateur"),
  editor: t("Contributeur"),
  viewer: t("Lecteur"),
}));
const categoryNames = computed<Record<string, string>>(() => ({
  origins: t("Nos origines"),
  milestone: t("Grand moment"),
  memory: t("Souvenir"),
}));
const unionNames = computed<Record<string, string>>(() => ({
  married: t("Mariage"),
  partnered: t("Union"),
  separated: t("Séparation"),
  divorced: t("Divorce"),
  widowed: t("Veuvage"),
}));
const relationNames = computed<Record<string, string>>(() => ({
  biological: t("Filiation"),
  adoptive: t("Adoption"),
  guardian: t("Tutelle"),
}));
const pageCopy = computed<Record<
  string,
  { eyebrow: string; title: string; text: string }
>>(() => ({
  tree: {
    eyebrow: t("LES LIENS QUI NOUS UNISSENT"),
    title: t("Nos racines, notre histoire."),
    text: t("Un lieu pour retrouver les nôtres, transmettre nos souvenirs et faire vivre chaque génération."),
  },
  people: {
    eyebrow: t("CHAQUE VISAGE, UNE HISTOIRE"),
    title: t("Une famille. Mille parcours."),
    text: t("Retrouvez les proches qui font notre richesse et découvrez ce qui nous relie."),
  },
  history: {
    eyebrow: t("LA MÉMOIRE EN PARTAGE"),
    title: t("D’où nous venons."),
    text: t("Les récits, les lieux et les petits instants qui construisent notre grande histoire."),
  },
  gallery: {
    eyebrow: t("CES INSTANTS QUI RESTENT"),
    title: t("Nos souvenirs précieux."),
    text: t("Des portraits aux moments partagés, une mémoire vivante à transmettre."),
  },
  admin: {
    eyebrow: t("PRENDRE SOIN DE NOTRE ESPACE"),
    title: t("La famille, en confiance."),
    text: t("Invitez vos proches, choisissez leurs droits et veillez sur votre espace familial."),
  },
}));
const page = computed(
  () => pageCopy.value[section.value] || pageCopy.value.tree!,
);
function navigate(id: string) {
  section.value = id;
  search.value = "";
  finderPersonIds.value = null;
  if (id !== "tree") lineagePersonId.value = "";
  if (mobileNav.value) closeMenu();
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
  if (name === "relation") {
    relationPersonSearch.value = "";
    form.value = {
      type: data?.type || "parent",
      personId: data?.person.id || "",
      partnerIds: data?.union?.partnerIds,
      kind: data?.link?.kind || "biological",
      status: data?.union?.status || "married",
      startDate: data?.union?.startDate || "",
      endDate: data?.union?.endDate || "",
    };
    editId.value = data?.link?.id || data?.union?.id || "";
  }
  if (name === "presentation") {
    form.value = { presenterPersonId: data?.presenterPersonId || "" };
    editId.value = data?.id || "";
  }
  if (name === "twin") form.value = { twinPersonId: "" };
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
    relationPersonSearch.value = "";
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
    ? t("Écrire un récit")
    : section.value === "gallery"
      ? t("Ajouter des photos")
      : section.value === "admin"
        ? t("Inviter un proche")
        : t("Ajouter un proche"),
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
        await app.saveRelation("parent-link", {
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
          `${t("La fiche est créée, mais le lien n’a pas pu être ajouté. Ajoutez le lien depuis sa fiche.")} ${e.message}`,
        );
      }
    }
    selectedId.value = p.id;
    detailOpen.value = true;
  });
}
async function submitRelation() {
  await perform(async () => {
    const { type, personId, kind, partnerIds, status, startDate, endDate } = form.value;
    if (!personId)
      throw new Error(t("Choisissez une personne à relier."));
    const id = editId.value || undefined;
    if (type === "union") {
      await app.saveRelation("union", {
        partnerIds: partnerIds?.[1] === selectedId.value
          ? [personId, selectedId.value]
          : [selectedId.value, personId],
        status,
        startDate,
        endDate,
      }, id);
      return;
    }
    await app.saveRelation("parent-link", {
      parentId: type === "parent" ? personId : selectedId.value,
      childId: type === "parent" ? selectedId.value : personId,
      kind,
    }, id);
  });
}
async function submitSupplementaryIntroduction() {
  await perform(async () => {
    if (!form.value.presenterPersonId)
      throw new Error(t("Choisissez la partenaire qui a présenté {name}.", { name: personName(selectedPerson.value) }));
    await app.saveSupplementaryIntroduction(
      selectedId.value,
      form.value.presenterPersonId,
      editId.value || undefined,
    );
  });
}
async function submitTwinLink() {
  await perform(() => app.saveTwinLink(selectedId.value, form.value.twinPersonId));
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
    if (!uploadFile.value) throw new Error(t("Choisissez une photo à ajouter."));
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
    invitationResult.value = `${window.location.origin}${localePath("/")}?invitation=${encodeURIComponent(result.token)}`;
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
    app.notify(t("Le lien a été copié."));
  } catch {
    app.notify(t("Sélectionnez le lien pour le copier manuellement."));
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
    if (type === "twin-link")
      await app.removeRelation("twin-link", id);
    if (type === "supplementary-introduction")
      await app.removeRelation("supplementary-introduction", id);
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
const dateFormatter = computed(() => new Intl.DateTimeFormat(intlLocale.value, {
  year: "numeric", month: "long", day: "numeric",
}));
function dateLabel(date: string) {
  if (!date) return t("Une date à raconter");
  const d = new Date(date.length === 10 ? date + "T12:00:00" : date);
  return Number.isNaN(d.getTime())
    ? t("Une date à raconter")
    : dateFormatter.value.format(d);
}
function eventLabel(action: string) {
  const map: Record<string, string> = {
    "person.created": "Une fiche a été créée",
    "person.updated": "Une fiche a été mise à jour",
    "person.deleted": "Une fiche a été supprimée",
    "parent-link.created": "Un lien de filiation a été ajouté",
    "parent-link.updated": "Un lien de filiation a été modifié",
    "parent.created": "Un lien de filiation a été ajouté",
    "union.created": "Une union a été enregistrée",
    "union.updated": "Une union a été modifiée",
    "story.created": "Un récit a été ajouté",
    "story.updated": "Un récit a été mis à jour",
    "media.created": "Une photo a été ajoutée",
    "invitation.created": "Une invitation a été créée",
    "membership.updated": "Des droits ont été modifiés",
    "membership.deleted": "Un accès a été retiré",
    "family.updated": "L’espace a été mis à jour",
  };
  return t(map[action] || "Une modification a été enregistrée");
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
onMounted(() => {
  window.addEventListener("popstate", initializeLocale);
  if (publicSlug.value) return;
  narrowLayout = window.matchMedia("(max-width: 800px)");
  narrowLayout.addEventListener("change", resetMenuLayout);
  document.addEventListener("keydown", searchShortcut);
  invitationToken.value =
    new URLSearchParams(window.location.search).get("invitation") || "";
});
onBeforeUnmount(() => window.removeEventListener("popstate", initializeLocale));
onBeforeUnmount(() => narrowLayout?.removeEventListener("change", resetMenuLayout));
</script>

<template>
  <LazyPublicFamilyPage
    v-if="publicSlug"
    :data="publicData"
    :error="publicError"
    :demo="demo"
    @retry="loadPublicPage"
  />
  <div v-else-if="!sessionReady" class="boot-screen">
    <span class="brand-symbol"><Leaf :size="30" /></span><strong>RACINES</strong
    ><LoaderCircle :size="23" class="spin" />
    <p>{{ t("Votre maison de famille se prépare…") }}</p>
  </div>
  <div v-else-if="!user || (invitationToken && !demo)" class="auth-page">
    <aside class="auth-art">
      <div class="brand">
        <span class="brand-symbol"><Leaf :size="28" /></span>
        <div><strong>RACINES</strong><span>{{ t("Notre maison de famille") }}</span></div>
        <LocaleSwitcher />
      </div>
      <div class="auth-copy">
        <span class="eyebrow">{{ t("UN HÉRITAGE QUI NOUS RASSEMBLE") }}</span>
        <h1>
          {{ t("Les racines nous unissent. Les histoires nous font grandir.") }}
        </h1>
        <p>
          {{ t("Un espace intime pour ceux qui comptent. Votre famille, ses liens, ses souvenirs.") }}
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
        ><LockKeyhole :size="15" />{{ t("Un espace privé, sur invitation uniquement") }}</span
      >
    </aside>
    <main class="auth-main">
      <div class="auth-form">
        <span class="small-icon purple"><LockKeyhole :size="24" /></span>
        <h2>
          {{
            invitationToken
              ? t("Bienvenue dans la famille.")
              : t("Heureux de vous retrouver.")
          }}
        </h2>
        <p>
          {{
            invitationToken
              ? t("Choisissez votre nom et votre mot de passe pour accepter cette invitation.")
              : t("Connectez-vous pour retrouver votre espace familial.")
          }}
        </p>
        <form @submit.prevent="onLogin">
          <label v-if="invitationToken"
            >{{ t("Votre nom") }}<input
              v-model="authForm.name"
              autocomplete="name"
              required
              maxlength="100"
              :placeholder="t('Prénom et nom')" /></label
          ><label v-else
            >{{ t("Adresse e-mail") }}<input
              v-model="authForm.email"
              type="email"
              autocomplete="email"
              required
              placeholder="vous@exemple.fr" /></label
          ><label
            >{{ t("Mot de passe") }}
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
                    ? t('12 caractères minimum')
                    : t('Votre mot de passe')
                "
              />
              <button
                class="auth-password-toggle"
                type="button"
                :aria-label="
                  showAuthPassword
                    ? t('Masquer le mot de passe')
                    : t('Afficher le mot de passe')
                "
                :aria-pressed="showAuthPassword"
                :title="
                  showAuthPassword
                    ? t('Masquer le mot de passe')
                    : t('Afficher le mot de passe')
                "
                @click="showAuthPassword = !showAuthPassword"
              >
                <EyeOff v-if="showAuthPassword" :size="18" />
                <Eye v-else :size="18" />
              </button>
            </span>
          </label>
          <p v-if="authError || error" class="form-error" role="alert">
            {{ authError || error }}
          </p>
          <button class="btn primary full" :disabled="busy">
            <LoaderCircle v-if="busy" :size="17" class="spin" />{{
              invitationToken
                ? t("Rejoindre ma famille")
                : t("Entrer dans mon espace")
            }}
          </button>
        </form>
        <p class="auth-help">
          <CircleHelp :size="15" />{{ t("Pour obtenir un accès ou réinitialiser votre mot de passe, contactez l’administrateur de votre famille.") }}
        </p>
        <button v-if="demo" class="btn quiet full" @click="app.init">
          {{ t("Revenir à la démonstration") }}
        </button>
      </div>
      <span class="auth-footer"
        >{{ t("Chaque famille mérite un lieu pour se raconter.") }}</span
      >
    </main>
  </div>
  <LazyPlatformAdmin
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
    <div v-if="mobileNav" class="nav-shade" @click="closeMenu" />
    <aside id="family-sidebar" ref="sidebar" class="sidebar" :class="{ 'sidebar-open': mobileNav }"
      :role="mobileNav ? 'dialog' : undefined" :aria-modal="mobileNav || undefined"
      :aria-label="t('Navigation principale')" @keydown="menuKeydown">
      <div class="brand">
        <span class="brand-symbol"><Leaf :size="26" /></span>
        <div><strong>RACINES</strong><span>{{ t("Notre maison de famille") }}</span></div>
        <button
          class="icon-btn sidebar-close"
          :aria-label="t('Fermer le menu')"
          @click="closeMenu"
        >
          <X :size="20" />
        </button>
      </div>
      <div class="family-switch">
        <span class="sidebar-caption">{{ t("VOTRE ESPACE FAMILIAL") }}</span>
        <div class="family-select-wrap">
          <span class="family-emblem"><Sprout :size="21" /></span
          ><select
            :value="familyId"
            :aria-label="t('Choisir un espace familial')"
            @change="changeFamily(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="f in families" :key="f.id" :value="f.id">
              {{ f.name }}
            </option></select
          ><ChevronDown :size="15" class="select-chevron" />
        </div>
        <span class="family-side">{{
          role === "admin" ? t("Administration familiale") : t("Espace familial privé")
        }}</span>
      </div>
      <nav class="main-nav" :aria-label="t('Navigation principale')">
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
          <Settings2 :size="20" /><span>{{ t("Administration") }}</span>
        </button>
      </nav>
      <div class="sidebar-bottom">
        <div class="heritage-note">
          <span class="note-leaf"><Leaf :size="31" /></span>
          <p>
            {{ t("Les plus belles histoires se transmettent en famille.") }}
          </p>
          <span class="note-line" />
        </div>
        <div class="private-note">
          <ShieldCheck :size="17" />
          <div>
            <strong>{{ t("Notre cercle privé") }}</strong
            ><span>{{ t("Nos souvenirs restent entre nous.") }}</span>
          </div>
        </div>
        <button
          class="sidebar-profile"
          @click="inlineAction(app.logout)"
          :title="t('Se déconnecter')"
        >
          <span class="user-avatar">{{ user.name?.slice(0, 1) || "A" }}</span
          ><span
            ><strong>{{ user.name }}</strong
            ><small>{{
              user.isPlatformAdmin ? t("Administrateur central") : roleNames[role]
            }}</small></span
          ><LogOut :size="17" />
        </button>
      </div>
    </aside>
    <main class="main-content" :inert="mobileNav">
      <header class="topbar">
        <div class="breadcrumbs">
          <button
            class="icon-btn mobile-menu"
            ref="menuButton"
            aria-controls="family-sidebar"
            :aria-expanded="mobileNav"
            :aria-label="t('Ouvrir le menu')"
            @click="mobileNav = true"
          >
            <Menu :size="22" /></button
          ><span>{{ t("Mon espace") }}</span><ChevronRight :size="14" /><strong>{{
            currentTitle
          }}</strong>
        </div>
        <div class="topbar-right">
          <LocaleSwitcher />
          <span class="private-pill"
            ><LockKeyhole :size="13" />{{ t("Espace privé") }}</span
          ><span class="topbar-divider" /><span class="user-avatar small">{{
            user.name?.slice(0, 1) || "A"
          }}</span
          ><button
            class="topbar-logout"
            type="button"
            :aria-label="t('Se déconnecter')"
            @click="inlineAction(app.logout)"
          >
            <LogOut :size="16" /><span>{{ t("Se déconnecter") }}</span>
          </button>
        </div>
      </header>
      <div v-if="demo" class="demo-bar">
        <span><span class="demo-dot" />{{ t("Démonstration · personnes fictives") }}</span
        ><label
          ><span>{{ t("Explorer en tant que") }}</span
          ><select
            :value="user.id"
            :aria-label="t('Explorer en tant que')"
            @change="changeDemoRole"
          >
            <option value="demo-admin">{{ t("Administrateur central") }}</option>
            <option value="demo-kambala">
              {{ t("Administrateur") }} · {{ t("Famille {name}", { name: "Kambala" }) }}
            </option>
            <option value="demo-lukusa">
              {{ t("Administrateur") }} · {{ t("Famille {name}", { name: "Lukusa" }) }}
            </option>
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
            <strong>{{ generations }} {{ t("générations liées") }}</strong
            ><span>{{ t("Et tant d’histoires à transmettre") }}</span>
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
          <button class="btn small-btn" @click="inlineAction(app.loadFamilies)">
            {{ t("Réessayer") }}
          </button>
        </div>
        <div v-if="!family && !loading" class="empty-state">
          <ShieldCheck :size="36" />
          <h2>{{ t("Votre espace se prépare.") }}</h2>
          <p>{{ t("Un administrateur doit vous rattacher à votre famille.") }}</p>
        </div>
        <div v-if="family && ((loading && !treeReady) || sectionLoading)" class="empty-state" role="status" aria-live="polite">
          <LoaderCircle :size="28" class="spin" />
          <p>{{ t("Chargement…") }}</p>
        </div>
        <div v-else-if="family && sectionError" class="error-banner" role="alert">
          <Info :size="20" />
          <p>{{ sectionError }}</p>
          <button class="btn small-btn" @click="app.loadSection">{{ t("Réessayer") }}</button>
        </div>
        <template v-else-if="family && treeReady">
          <div v-if="section === 'tree'" class="tree-page">
            <div class="family-summary">
              <div>
                <Users :size="18" /><strong>{{ persons.length }}</strong
                ><span>{{ t("membres de la famille") }}</span>
              </div>
              <i />
              <div>
                <Layers3 :size="18" /><strong>{{ generations }}</strong
                ><span>{{ t("générations") }}</span>
              </div>
              <i />
              <div>
                <Heart :size="18" /><strong>{{ unions.length }}</strong
                ><span>{{ t("unions") }}</span>
              </div>
              <span class="summary-spacer" />
              <button v-if="canAdmin" class="text-action public-link-action" @click="openModal('share')">
                <Link2 :size="16" />{{ t("Lien public") }}
              </button>
              <button
                v-if="canAdmin"
                class="text-action"
                @click="openModal('family')"
              >
                <Settings2 :size="16" />{{ t("Réglages de l’arbre") }}
              </button>
            </div>
            <div class="section-toolbar member-search-toolbar">
              <LazyPersonFinder
                v-model="search"
                :full-graph="fullGraph"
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
                  <Download :size="17" /><span>{{ t("Exporter") }}</span></button
                ><button
                  v-if="canEdit"
                  class="btn primary"
                  @click="openModal('person')"
                >
                  <Plus :size="18" />{{ t("Ajouter un proche") }}
                </button>
              </div>
            </div>
            <LazyFamilyTree
              :full-graph="fullGraph"
              :family-name="family?.name"
              :persons="persons"
              :unions="unions"
              :parent-links="parentLinks"
              :twin-links="twinLinks"
              :supplementary-introductions="supplementaryIntroductions"
              :root-person-id="family?.rootPersonId"
              :search="search"
              :highlight-person-ids="finderPersonIds"
              :lineage-person-id="lineagePersonId"
              :photo-url="app.photoUrl"
              :selected-id="selectedId"
              @select="selectPerson"
              @lineage="showLineage"
              @clear-lineage="lineagePersonId = ''"
              ><template #empty-action
                ><button
                  v-if="canEdit"
                  class="btn primary"
                  @click="openModal('person')"
                >
                  <Plus :size="17" />{{ t("Commencer notre arbre") }}
                </button></template
              ></LazyFamilyTree
            >
            <div class="below-tree">
              <article class="family-memory-note">
                <span class="quote-icon"><Quote :size="24" /></span>
                <div>
                  <span class="section-eyebrow"
                    >{{ t("LA MÉMOIRE DE NOTRE FAMILLE") }}</span
                  >
                  <p>
                    {{
                      family.description ||
                      t("Nos liens dessinent un héritage vivant. Prenons le temps de le raconter.")
                    }}
                  </p>
                  <button class="text-action" @click="navigate('history')">
                    <BookOpen :size="15" />{{ t("Découvrir notre histoire") }}
                  </button>
                </div>
                <span class="watermark-leaf"><Leaf :size="82" /></span>
              </article>
              <article class="contribute-note">
                <span class="small-icon peach"><Heart :size="20" /></span>
                <div>
                  <h3>{{ t("Un souvenir à partager ?") }}</h3>
                  <p>
                    {{ t("Une anecdote, une photo, un prénom… Chaque détail enrichit notre histoire.") }}
                  </p>
                  <button
                    class="text-action"
                    @click="canEdit ? openModal('story') : navigate('history')"
                  >
                    {{ canEdit ? t("Écrire un récit") : t("Lire les récits")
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
                  <span class="section-eyebrow">{{ t("EN QUELQUES CHIFFRES") }}</span>
                  <h2 id="family-stats-title">{{ t("La famille aujourd’hui") }}</h2>
                </div>
                <p v-if="memberStats.unspecified">
                  {{ t("Genre non précisé") }} : {{ memberStats.unspecified }}
                </p>
              </div>
              <dl class="family-stats-grid" aria-live="polite">
                <div class="family-stat stat-members">
                  <span aria-hidden="true"><Users :size="20" /></span>
                  <dt>{{ t("Membres") }}</dt>
                  <dd>{{ memberStats.total }}</dd>
                </div>
                <div class="family-stat stat-men">
                  <span aria-hidden="true"><Mars :size="20" /></span>
                  <dt>{{ t("Hommes") }}</dt>
                  <dd>{{ memberStats.male }}</dd>
                </div>
                <div class="family-stat stat-women">
                  <span aria-hidden="true"><Venus :size="20" /></span>
                  <dt>{{ t("Femmes") }}</dt>
                  <dd>{{ memberStats.female }}</dd>
                </div>
                <div class="family-stat stat-other">
                  <span aria-hidden="true"><CircleDot :size="20" /></span>
                  <dt>{{ t("Autres") }}</dt>
                  <dd>{{ memberStats.other }}</dd>
                </div>
                <div class="family-stat stat-living">
                  <span aria-hidden="true"><HeartPulse :size="20" /></span>
                  <dt>{{ t("Vivants") }}</dt>
                  <dd>{{ memberStats.living }}</dd>
                </div>
                <div class="family-stat stat-deceased">
                  <span aria-hidden="true"><Ribbon :size="20" /></span>
                  <dt>{{ t("Décédés") }}</dt>
                  <dd>{{ memberStats.deceased }}</dd>
                </div>
              </dl>
            </div>
            <LazyPersonFinder
              :full-graph="fullGraph"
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
              <h3>{{ t("Aucun membre trouvé.") }}</h3>
              <p>{{ t("Essayez un autre nom ou ajoutez votre premier proche.") }}</p>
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
                      p.deathDate ? t("En notre mémoire") : t("Notre famille")
                    }}</span
                  ><span class="member-detail-icon"
                    ><ChevronRight :size="17"
                  /></span>
                </div>
                <Portrait :person="p" :src="app.photoUrl(p)" size="large" />
                <h3>{{ personName(p) }}</h3>
                <p>{{ p.occupation || t("Une histoire à découvrir") }}</p>
                <div class="member-card-meta">
                  <span><CalendarDays :size="14" />{{ lifeDates(p, locale) }}</span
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
                <span class="eyebrow">{{ t("DE GÉNÉRATION EN GÉNÉRATION") }}</span>
                <h2>{{ family.name }}</h2>
                <p class="preserve-lines">
                  {{
                    family.history ||
                    t("Notre histoire attend d’être racontée. Partagez les origines de votre famille, ses valeurs et les lieux qui vous rassemblent.")
                  }}
                </p>
                <button
                  v-if="canAdmin"
                  class="btn secondary"
                  @click="openModal('family')"
                >
                  <Pencil :size="16" />{{ t("Enrichir notre histoire") }}
                </button>
              </div>
              <div class="origins-art" aria-hidden="true">
                <Leaf :size="120" /><span
                  >{{ t("Les racines d’hier. Les liens de demain.") }}</span
                >
              </div>
            </article>
            <div class="section-title">
              <div>
                <h2>{{ t("Le fil de nos souvenirs") }}</h2>
                <p>{{ t("Les moments qui nous ont façonnés.") }}</p>
              </div>
              <span class="count-badge"
                >{{ stories.length }} récit{{
                  stories.length > 1 ? "s" : ""
                }}</span
              >
            </div>
            <div v-if="!stories.length" class="empty-state">
              <BookOpen :size="36" />
              <h3>{{ t("Le premier chapitre reste à écrire.") }}</h3>
              <p>
                {{ t("Racontez un souvenir, un grand moment ou les origines de votre famille.") }}
              </p>
              <button
                v-if="canEdit"
                class="btn primary"
                @click="openModal('story')"
              >
                <Plus :size="17" />{{ t("Écrire notre premier récit") }}
              </button>
            </div>
            <div class="timeline">
              <article
                v-for="(story, index) in sortedStories"
                :key="story.id"
                class="story-card"
              >
                <div class="timeline-marker">
                  <span>{{ story.date?.slice(0, 4) || t("Mémoire") }}</span
                  ><i />
                </div>
                <div class="story-content">
                  <div class="story-top">
                    <span
                      class="person-mini-tag"
                      :class="index % 2 ? 'tag-peach' : 'tag-lavender'"
                      >{{ categoryNames[story.category] || t("Souvenir") }}</span
                    ><span>{{ dateLabel(story.date) }}</span>
                    <div v-if="canEdit" class="story-actions">
                      <button
                        class="icon-btn"
                        :aria-label="t('Modifier {name}', { name: story.title })"
                        @click="openModal('story', story)"
                      >
                        <Pencil :size="16" /></button
                      ><button
                        class="icon-btn"
                        :aria-label="t('Supprimer {name}', { name: story.title })"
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
                <h2>{{ t("Le livre des moments partagés") }}</h2>
                <p>
                  {{ t("Les photos de cette famille sont accessibles uniquement à ses membres.") }}
                </p>
              </div>
              <span class="count-badge"
                >{{ media.length }} {{ t(media.length > 1 ? "photos" : "photo") }}</span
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
                  :src="app.mediaUrl(item.id, 'thumb')"
                  :alt="item.title"
                  loading="lazy"
                  decoding="async"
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
              <h3>{{ t("Faisons une place à nos souvenirs.") }}</h3>
              <p>
                {{ t("Un mariage, un repas du dimanche, un sourire. Commencez votre collection de moments précieux.") }}
              </p>
              <button
                v-if="canEdit"
                class="btn primary"
                @click="openModal('upload')"
              >
                <ImagePlus :size="18" />{{ t("Ajouter ma première photo") }}
              </button>
            </div>
            <template v-if="demo && portraits.length"
              ><div class="section-title">
                <div>
                  <h2>{{ t("Les visages de l’arbre") }}</h2>
                  <p>{{ t("Portraits fictifs illustrant la démonstration.") }}</p>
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
                  ><span>{{ p.occupation || t("Notre famille") }}</span>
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
                <strong>{{ t("Vous administrez cet espace familial.") }}</strong>
                <p>
                  {{ t("Chaque invitation donne accès uniquement à cette famille. Les autres familles de la plateforme restent inaccessibles.") }}
                </p>
              </div>
            </div>
            <div class="admin-grid">
              <article class="settings-card">
                <div class="section-title">
                  <div>
                    <h2>{{ t("Notre espace") }}</h2>
                    <p>{{ t("Son identité et ses origines.") }}</p>
                  </div>
                  <span class="small-icon purple"><Sprout :size="20" /></span>
                </div>
                <dl class="settings-list">
                  <div>
                    <dt>{{ t("Nom de la famille") }}</dt>
                    <dd>{{ family.name }}</dd>
                  </div>
                  <div>
                    <dt>{{ t("Origine de l’arbre") }}</dt>
                    <dd>
                      {{
                        personName(
                          persons.find((p) => p.id === family?.rootPersonId),
                        ) || t("À définir")
                      }}
                    </dd>
                  </div>
                  <div>
                    <dt>{{ t("Confidentialité") }}</dt>
                    <dd>
                      <LockKeyhole :size="14" />{{
                        family.isPublic ? t("Arbre public filtré") : t("Sur invitation")
                      }}
                    </dd>
                  </div>
                </dl>
                <div class="share-buttons">
                  <button class="btn primary public-link-action" @click="openModal('share')">
                    <Link2 :size="16" />{{ t("Lien public") }}
                  </button>
                  <button class="btn secondary" @click="openModal('family')">
                    <Settings2 :size="16" />{{ t("Personnaliser l’espace") }}
                  </button>
                </div>
              </article>
              <article class="settings-card role-explainer">
                <div class="section-title">
                  <div>
                    <h2>{{ t("À chacun sa place") }}</h2>
                    <p>{{ t("Des droits simples, choisis avec soin.") }}</p>
                  </div>
                </div>
                <div>
                  <span class="small-icon purple"
                    ><Settings2 :size="18"
                  /></span>
                  <p>
                    <strong>{{ t("Administrateur") }}</strong
                    ><span
                      >{{ t("Gère les contenus, les invitations et les droits.") }}</span
                    >
                  </p>
                </div>
                <div>
                  <span class="small-icon peach"><Pencil :size="18" /></span>
                  <p>
                    <strong>{{ t("Contributeur") }}</strong
                    ><span>{{ t("Enrichit l’arbre, les récits et les souvenirs.") }}</span>
                  </p>
                </div>
                <div>
                  <span class="small-icon mint"><Eye :size="18" /></span>
                  <p>
                    <strong>{{ t("Lecteur") }}</strong
                    ><span>{{ t("Explore les contenus de sa famille.") }}</span>
                  </p>
                </div>
              </article>
            </div>
            <article class="members-access">
              <div class="section-title">
                <div>
                  <h2>{{ t("Les accès à cette famille") }}</h2>
                  <p>
                    {{ members.length }} compte{{
                      members.length > 1 ? "s" : ""
                    }}
                    rattaché{{ members.length > 1 ? "s" : "" }} à cet espace.
                  </p>
                </div>
                <button class="btn secondary" @click="openModal('invite')">
                  <Mail :size="16" />{{ t("Inviter") }}
                </button>
              </div>
              <div v-if="!members.length" class="small-empty">
                {{ t("Aucun compte familial pour le moment. Votre accès central reste actif.") }}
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
                  <strong>{{ member.name || t("Membre de la famille") }}</strong
                  ><span>{{ member.email }}</span>
                </div>
                <select
                  :value="member.role"
                  :aria-label="t('Droits de {name}', { name: member.name || member.email })"
                  @change="
                    inlineAction(() =>
                      app.updateMember(
                        member.id,
                        ($event.target as HTMLSelectElement).value,
                      ),
                    )
                  "
                >
                  <option value="viewer">{{ t("Lecteur") }}</option>
                  <option value="editor">{{ t("Contributeur") }}</option>
                  <option value="admin">{{ t("Administrateur") }}</option></select
                ><button
                  class="icon-btn"
                  :aria-label="t('Retirer l’accès de {name}', { name: member.name || member.email })"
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
                  <h2>{{ t("La vie de notre espace") }}</h2>
                  <p>{{ t("Les dernières modifications de cette famille.") }}</p>
                </div>
                <Clock3 :size="20" />
              </div>
              <div v-if="!events.length" class="small-empty">
                {{ t("Les prochaines contributions apparaîtront ici.") }}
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
                    >{{ event.actorName || t("Un administrateur") }} ·
                    {{ dateLabel(event.createdAt || event.at) }}</span
                  >
                </div>
              </div>
            </article>
            <div v-if="demo" class="demo-reset">
              <p>
                {{ t("Les modifications de la démonstration restent dans cet onglet.") }}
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
                {{ t("Réinitialiser la démonstration") }}
              </button>
            </div>
          </section>
        </template>
        <footer class="page-footer">
          <span><Leaf :size="14" />RACINES · {{ t("Notre maison de famille") }}</span
          ><span>{{ t("Nos liens d’aujourd’hui. Notre héritage de demain.") }}</span>
        </footer>
      </div>
    </main>
  </div>
  <Transition name="toast"
    ><div v-if="toast" class="toast-message" role="status">
      <CheckCircle2 :size="18" />{{ toast }}
    </div></Transition
  >

  <LazyPublicTreeShare
    v-if="modal === 'share' && family && canAdmin"
    :family="family"
    :persons="persons"
    :demo="demo"
    :save="app.saveFamily"
    @close="closeModal"
  />
  <AppDialog
    v-if="detailOpen && selectedPerson && !modal"
    :title="t('Un membre de notre famille')"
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
        :aria-label="t('Ajouter un portrait')"
        @click="openModal('upload', { personId: selectedId })"
      >
        <Camera :size="17" /></button
      ><span v-if="selectedPerson.deathDate" class="person-mini-tag tag-muted"
        >{{ t("En notre mémoire") }}</span
      >
      <h2>{{ personName(selectedPerson) }}</h2>
      <p>
        {{ selectedPerson.occupation || t("Chaque vie mérite d’être racontée.") }}
      </p>
      <div class="profile-dates">
        <CalendarDays :size="15" />{{ lifeDates(selectedPerson, locale) }}
      </div>
    </div>
    <div class="profile-actions">
      <button class="btn primary" @click="showLineage(selectedPerson.id)">
        <GitBranch :size="16" />{{ t("Voir sa lignée") }}
      </button>
      <button
        v-if="canEdit"
        class="btn secondary"
        @click="openModal('person', selectedPerson)"
      >
        <Pencil :size="16" />{{ t("Modifier") }}</button
      ><button v-if="canEdit" class="btn secondary" @click="openModal('relation')">
        <Link2 :size="16" />{{ t("Ajouter un lien") }}
      </button>
    </div>
    <section class="profile-section">
      <h3>{{ t("Son histoire") }}</h3>
      <p class="preserve-lines">
        {{
          selectedPerson.bio ||
          t("Un souvenir, une passion, un parcours… Cette histoire attend d’être enrichie.")
        }}
      </p>
      <div v-if="selectedPerson.birthPlace" class="profile-fact">
        <MapPin :size="16" /><span
          >{{ t("Naissance à") }} <strong>{{ selectedPerson.birthPlace }}</strong></span
        >
      </div>
      <div v-if="selectedPerson.location" class="profile-fact">
        <MapPin :size="16" /><span
          >{{ t("Réside à") }} <strong>{{ selectedPerson.location }}</strong></span
        >
      </div>
    </section>
    <section class="profile-section">
      <h3>
        {{ t("Ses parents") }} <span>{{ parentRelations.length }}</span>
      </h3>
      <p v-if="!parentRelations.length" class="small-empty">
        {{ t("Les parents ne sont pas encore renseignés.") }}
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
          :aria-label="t('Modifier le lien avec {name}', { name: personName(item.person) })"
          :title="t('Modifier le lien familial')"
          @click="openModal('relation', { ...item, type: 'parent' })"
        >
          <Pencil :size="16" />
        </button><button
          v-if="canEdit"
          class="icon-btn"
          :aria-label="t('Supprimer ce lien de parenté')"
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
        {{ t("Ses jumeaux / jumelles") }} <span>{{ twinRelations.length }}</span><button
          v-if="canEdit"
          class="icon-btn"
          :aria-label="t('Ajouter un lien de jumeaux')"
          @click="openModal('twin')"
        >
          <Plus :size="17" />
        </button>
      </h3>
      <p v-if="!twinRelations.length" class="small-empty">
        {{ t("Aucun lien de jumeaux n’est renseigné.") }}
      </p>
      <div v-for="item in twinRelations" :key="item.link.id" class="relative-row">
        <button @click="selectedId = item.person.id">
          <Portrait :person="item.person" :src="app.photoUrl(item.person)" />
          <span><strong>{{ personName(item.person) }}</strong><small>{{ t("Jumeau / jumelle") }}</small></span>
        </button>
        <button
          v-if="canEdit"
          class="icon-btn"
          :aria-label="t('Retirer le lien de jumeaux avec {name}', { name: personName(item.person) })"
          @click="openModal('confirm', { type: 'twin-link', id: item.link.id, label: 'ce lien de jumeaux' })"
        ><X :size="15" /></button>
      </div>
    </section>
    <section class="profile-section">
      <h3>
        {{ t("Ses unions") }} <span>{{ partnerRelations.length }}</span>
      </h3>
      <p v-if="!partnerRelations.length" class="small-empty">
        {{ t("Aucune union renseignée.") }}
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
          :aria-label="t('Modifier le lien avec {name}', { name: personName(item.person) })"
          :title="t('Modifier le lien familial')"
          @click="openModal('relation', { ...item, type: 'union' })"
        >
          <Pencil :size="16" />
        </button><button
          v-if="canEdit"
          class="icon-btn"
          :aria-label="t('Supprimer cette union')"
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
    <section v-if="isSelectedRootPartner" class="profile-section">
      <h3>{{ t("Présentation au patriarche") }}</h3>
      <div v-if="selectedPresentation && selectedPresenter" class="relative-row">
        <button @click="selectedId = selectedPresenter.id">
          <Portrait :person="selectedPresenter" :src="app.photoUrl(selectedPresenter)" />
          <span>
            <strong>{{ personName(selectedPresenter) }}</strong>
            <small>{{ t("Présentée par {name}", { name: personName(selectedPresenter) }) }}</small>
          </span>
        </button>
        <button
          v-if="canEdit"
          class="icon-btn"
          :aria-label="t('Modifier la présentation de {name}', { name: personName(selectedPerson) })"
          @click="openModal('presentation', selectedPresentation)"
        ><Pencil :size="16" /></button>
        <button
          v-if="canEdit"
          class="icon-btn"
          :aria-label="t('Supprimer la présentation de {name}', { name: personName(selectedPerson) })"
          @click="openModal('confirm', { type: 'supplementary-introduction', id: selectedPresentation.id, label: 'cette présentation' })"
        ><X :size="15" /></button>
      </div>
      <p v-else class="small-empty">
        {{ t("Aucune présentation n’est renseignée pour le moment.") }}
      </p>
      <p v-if="canEdit && !supplementaryPresenterCandidates.length" class="small-empty">
        {{ t("Aucune autre femme du patriarche sans enfant enregistré n’est disponible.") }}
      </p>
      <button
        v-if="canEdit && supplementaryPresenterCandidates.length"
        class="btn secondary"
        @click="openModal('presentation', selectedPresentation)"
      >
        <Link2 :size="16" />{{ t(selectedPresentation ? "Modifier la présentation" : "Ajouter une présentation") }}
      </button>
    </section>
    <section class="profile-section">
      <h3>
        {{ t("Ses enfants") }} <span>{{ childRelations.length }}</span><button
          v-if="canEdit"
          class="icon-btn"
          :aria-label="t('Créer la fiche d’un enfant')"
          @click="addChild"
        >
          <Plus :size="17" />
        </button>
      </h3>
      <p v-if="!childRelations.length" class="small-empty">
        {{ t("Aucun enfant renseigné.") }}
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
          :aria-label="t('Modifier le lien avec {name}', { name: personName(item.person) })"
          :title="t('Modifier le lien familial')"
          @click="openModal('relation', { ...item, type: 'child' })"
        >
          <Pencil :size="16" />
        </button><button
          v-if="canEdit"
          class="icon-btn"
          :aria-label="t('Supprimer ce lien de parenté')"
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
        <Plus :size="15" />{{ t("Créer la fiche d’un enfant") }}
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
      <Trash2 :size="15" />{{ t("Supprimer cette fiche") }}
    </button></AppDialog
  >

  <AppDialog
    v-if="modal === 'person'"
    :title="editId ? t('Une histoire à enrichir') : t('Une nouvelle branche')"
    :subtitle="
      pendingChildParent
        ? t('Créer la fiche d’un enfant de {name}', {
            name: personName(persons.find((p) => p.id === pendingChildParent)),
          })
        : t('Les détails pourront être complétés au fil du temps.')
    "
    wide
    @close="closeModal"
    ><form class="form-grid" @submit.prevent="submitPerson">
      <label
        >{{ t("Prénom") }} <span>*</span
        ><input
          v-model="form.firstName"
          required
          maxlength="80"
          :placeholder="t('Prénom')" /></label
      ><label
        >{{ t("Nom") }}<input
          v-model="form.lastName"
          maxlength="80"
          :placeholder="t('Nom de la famille')" /></label
      ><label
        >{{ t("Genre") }}<select v-model="form.gender">
          <option value="unspecified">{{ t("Non précisé") }}</option>
          <option value="female">{{ t("Femme") }}</option>
          <option value="male">{{ t("Homme") }}</option>
          <option value="other">{{ t("Autre") }}</option>
        </select></label
      ><label
        >{{ t("Profession ou activité") }}<input
          v-model="form.occupation"
          maxlength="150"
          :placeholder="t('Un métier, une passion…')" /></label
      ><label
        >{{ t("Date de naissance") }}<input v-model="form.birthDate" type="date" /></label
      ><label
        >{{ t("Date de décès") }} <small>{{ t("si applicable") }}</small
        ><input
          v-model="form.deathDate"
          type="date"
          :min="form.birthDate || undefined" /></label
      ><label
        >{{ t("Lieu de naissance") }}<input
          v-model="form.birthPlace"
          maxlength="180"
          :placeholder="t('Ville, pays')" /></label
      ><label
        >{{ t("Lieu de résidence") }}<input
          v-model="form.location"
          maxlength="180"
          :placeholder="t('Ville, pays')" /></label
      ><label class="span-2"
        >{{ t("Quelques mots sur cette personne") }}<textarea
          v-model="form.bio"
          rows="4"
          maxlength="12000"
          :placeholder="t('Son parcours, ses passions, ce que vous aimez partager d’elle…')"
        />
      </label>
      <label v-if="canAdmin" class="span-2 publication-choice">
        <input v-model="form.isPublic" type="checkbox" />
        <span
          ><strong>{{ t("Afficher cette personne dans l’arbre public") }}</strong
          ><small>{{
            t("Seuls son nom, son genre et ses dates seront publiés. Les lieux, la biographie et les photos restent privés.")
          }}</small></span
        >
      </label>
      <p class="form-hint span-2">
        <Info :size="15" />{{
          pendingChildParent
            ? t("Le lien avec ce parent sera ajouté à la création.")
            : t("Les parents, enfants et unions se renseignent ensuite depuis la fiche.")
        }}
      </p>
      <p v-if="formError" class="form-error span-2" role="alert">
        {{ formError }}
      </p>
      <div class="dialog-actions span-2">
        <button class="btn secondary" type="button" @click="closeModal">
          {{ t("Annuler") }}</button
        ><button class="btn primary" :disabled="busy">
          <LoaderCircle v-if="busy" class="spin" :size="17" />{{
            editId ? t("Enregistrer les modifications") : t("Ajouter à notre famille")
          }}
        </button>
      </div>
    </form></AppDialog
  >
  <AppDialog
    v-if="modal === 'relation'"
    :title="t(editId ? 'Modifier le lien familial' : 'Tisser un lien familial')"
    :subtitle="t('Relier {name} à un membre de cet arbre.', { name: personName(selectedPerson) })"
    @close="closeModal"
    ><form @submit.prevent="submitRelation">
      <label v-if="!editId || form.type !== 'union'"
        >{{ t(editId ? "Lien familial" : "Quel lien souhaitez-vous ajouter ?") }}<select v-model="form.type">
          <option value="parent">
            {{ t("Un parent de") }} {{ selectedPerson?.firstName }}
          </option>
          <option value="child">
            {{ t("Un enfant de") }} {{ selectedPerson?.firstName }}
          </option>
          <option v-if="!editId" value="union">{{ t("Une union / un mariage") }}</option>
        </select></label
      ><label
        >{{ t("Rechercher une personne") }}<input
          v-model="relationPersonSearch"
          type="search"
          :placeholder="t('Nom ou prénom…')"
          :aria-label="t('Rechercher une personne à relier')"
          autocomplete="off"
        /></label
      ><label
        >{{ t("Personne à relier") }}<select v-model="form.personId" required>
          <option disabled value="">
            {{ t("Sélectionner un membre de la famille") }}
          </option>
          <option
            v-for="p in relationPersonCandidates"
            :key="p.id"
            :value="p.id"
          >
            {{ personName(p) }}
          </option>
        </select></label
      ><p
        v-if="relationPersonSearch.trim() && !relationPersonCandidates.length"
        class="form-hint"
        role="status"
      >{{ t("Aucun membre ne correspond à ces critères.") }}</p>
      <template v-if="form.type === 'union'"
        ><label
          >{{ t("Nature de l’union") }}<select v-model="form.status">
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
            >{{ t("Début de l’union") }}<input
              v-model="form.startDate"
              type="date" /></label
          ><label
            >{{ t("Fin de l’union") }}<input
              v-model="form.endDate"
              type="date"
              :min="form.startDate || undefined"
          /></label>
        </div>
        <p class="form-hint">
          <Info :size="15" />{{ t("Une union n’ajoute pas automatiquement de lien de parenté avec les enfants.") }}
        </p>
        </template
      ><label v-else
        >{{ t("Type de filiation") }}<select v-model="form.kind">
          <option value="biological">{{ t("Filiation biologique") }}</option>
          <option value="adoptive">{{ t("Adoption") }}</option>
          <option value="guardian">{{ t("Tutelle") }}</option>
        </select></label
      >
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" @click="closeModal">
          {{ t("Annuler") }}</button
        ><button class="btn primary" :disabled="busy">
          <Link2 :size="16" />{{ t(editId ? "Enregistrer les modifications" : "Créer ce lien") }}
        </button>
      </div>
    </form></AppDialog
  >
  <AppDialog
    v-if="modal === 'presentation'"
    :title="t(editId ? 'Modifier la présentation' : 'Présentée au patriarche')"
    :subtitle="t('Indiquer qui a présenté {name} au patriarche.', { name: personName(selectedPerson) })"
    @close="closeModal"
  ><form @submit.prevent="submitSupplementaryIntroduction">
      <label>{{ t("Présentée par") }}<select v-model="form.presenterPersonId" required>
        <option disabled value="">{{ t("Choisir une femme du patriarche sans enfant") }}</option>
        <option v-for="person in supplementaryPresenterCandidates" :key="person.id" :value="person.id">
          {{ personName(person) }}{{ person.id === selectedPresentation?.presenterPersonId ? ` · ${t("présentatrice actuelle")}` : "" }}
        </option>
      </select></label>
      <p class="form-hint">
        <Info :size="15" />{{ t("La liste contient les autres femmes du patriarche sans enfant enregistré. Cette présentation ne crée ni union ni lien de filiation.") }}
      </p>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" @click="closeModal">{{ t("Annuler") }}</button>
        <button class="btn primary" :disabled="busy || !form.presenterPersonId">
          <LoaderCircle v-if="busy" class="spin" :size="17" />
          <Link2 :size="16" />{{ t(editId ? "Enregistrer les modifications" : "Enregistrer la présentation") }}
        </button>
      </div>
    </form></AppDialog>
  <AppDialog
    v-if="modal === 'twin'"
    :title="t('Déclarer un lien de jumeaux')"
    :subtitle="t('Associer explicitement {name} à son jumeau ou sa jumelle.', { name: personName(selectedPerson) })"
    @close="closeModal"
  >
    <form @submit.prevent="submitTwinLink">
      <label>
        {{ t("Jumeau ou jumelle") }}
        <select v-model="form.twinPersonId" required>
          <option disabled value="">{{ t("Choisir une personne de la famille") }}</option>
          <option v-for="person in twinCandidates" :key="person.id" :value="person.id">
            {{ personName(person) }}
          </option>
        </select>
      </label>
      <p v-if="!twinCandidates.length" class="form-hint">
        {{ t("Aucune autre personne disponible dans cette famille.") }}
      </p>
      <p class="form-hint">
        <Info :size="15" />{{ t("Ce lien est déclaré manuellement : une date identique ou une mère différente ne suffit pas à identifier des jumeaux.") }}
      </p>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" @click="closeModal">{{ t("Annuler") }}</button>
        <button class="btn primary" :disabled="busy || !twinCandidates.length || !form.twinPersonId">
          <UsersRound :size="16" />{{ t("Enregistrer le lien") }}
        </button>
      </div>
    </form>
  </AppDialog>
  <AppDialog
    v-if="modal === 'story'"
    :title="editId ? t('Faire vivre ce récit') : t('Un souvenir à transmettre')"
    :subtitle="t('Les petits détails font les grandes histoires.')"
    wide
    @close="closeModal"
    ><form @submit.prevent="submitStory">
      <label
        >{{ t("Titre du récit") }} <span>*</span
        ><input
          v-model="form.title"
          required
          minlength="2"
          maxlength="180"
          :placeholder="t('Un dimanche dans la maison de famille…')"
      /></label>
      <div class="form-grid">
        <label
          >{{ t("Catégorie") }}<select v-model="form.category">
            <option value="memory">{{ t("Souvenir") }}</option>
            <option value="origins">{{ t("Nos origines") }}</option>
            <option value="milestone">{{ t("Grand moment") }}</option>
          </select></label
        ><label
          >{{ t("Date") }} <small>{{ t("facultative") }}</small
          ><input v-model="form.date" type="date"
        /></label>
      </div>
      <label
        >{{ t("Votre récit") }} <span>*</span
        ><textarea
          v-model="form.content"
          required
          rows="9"
          maxlength="24000"
          :placeholder="t('Qui était là ? Que s’est-il passé ? Qu’aimeriez-vous transmettre aux prochaines générations ?')"
        />
      </label>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" @click="closeModal">
          {{ t("Annuler") }}</button
        ><button class="btn primary" :disabled="busy">
          <BookOpen :size="17" />{{ t("Enregistrer ce récit") }}
        </button>
      </div>
    </form></AppDialog
  >
  <AppDialog
    v-if="modal === 'upload'"
    :title="t('Une image, mille souvenirs')"
    :subtitle="t('Une photo privée, partagée uniquement avec cette famille.')"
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
          ><strong>{{ t("Choisir une photo") }}</strong
          ><span>{{ t("JPEG, PNG ou WebP · 8 Mo maximum") }}</span></template
        ><span v-if="uploadPreview" class="file-change"
          >{{ t("Choisir une autre photo") }}</span
        ></label
      ><label
        >{{ t("Titre") }}<input
          v-model="form.title"
          maxlength="200"
          required
          :placeholder="t('Un moment à garder')" /></label
      ><label
        >{{ t("Légende") }}<textarea
          v-model="form.caption"
          rows="3"
          maxlength="5000"
          :placeholder="t('Le lieu, les personnes, le souvenir…')"
        /></label
      ><label
        >{{ t("Utiliser comme portrait de") }}<select v-model="form.personId">
          <option value="">{{ t("Aucun · photo de souvenir") }}</option>
          <option v-for="p in persons" :key="p.id" :value="p.id">
            {{ personName(p) }}
          </option>
        </select></label
      >
      <p v-if="demo" class="form-hint">
        <Info :size="15" />{{ t("Dans la démonstration, la photo reste dans cet onglet.") }}
      </p>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" @click="closeModal">
          {{ t("Annuler") }}</button
        ><button class="btn primary" :disabled="busy">
          <LoaderCircle v-if="busy" class="spin" :size="17" />{{ t("Ajouter la photo") }}
        </button>
      </div>
    </form></AppDialog
  >
  <AppDialog
    v-if="modal === 'family'"
    :title="t('L’identité de notre famille')"
    :subtitle="t('Les premiers mots de votre histoire commune.')"
    wide
    @close="closeModal"
    ><form @submit.prevent="submitFamily">
      <label
        >{{ t("Nom de l’espace familial") }}<input
          v-model="form.name"
          required
          maxlength="120"
          :placeholder="t('Le nom de votre famille')" /></label
      ><label
        >{{ t("Une phrase pour nous décrire") }}<textarea
          v-model="form.description"
          rows="2"
          maxlength="500"
          :placeholder="t('Les valeurs, les liens ou les lieux qui vous réunissent…')"
        /></label
      ><label
        >{{ t("L’histoire de notre famille") }}<textarea
          v-model="form.history"
          rows="7"
          maxlength="24000"
          :placeholder="t('D’où vient votre famille ? Qui sont les premiers ancêtres connus ?')"
        /></label
      ><label
        >{{ t("Personne à l’origine de l’arbre") }}<select v-model="form.rootPersonId">
          <option value="">{{ t("À définir") }}</option>
          <option v-for="p in persons" :key="p.id" :value="p.id">
            {{ personName(p) }}
          </option>
        </select></label
      >
      <label class="publication-choice">
        <input v-model="form.isPublic" type="checkbox" />
        <span
          ><strong>{{ t("Activer l’arbre public") }}</strong
          ><small
            >{{ t("La page publique affiche le nom et la description de la famille, les personnes sélectionnées et les liens entre elles.") }}</small
          ></span
        >
      </label>
      <label v-if="form.isPublic"
        >{{ t("Adresse publique") }}<input
          v-model="form.publicSlug"
          required
          maxlength="80"
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          placeholder="famille-durand" /><small
          >{{ t("Adresse publique") }} : {{ localePath(`/public/${form.publicSlug}`) }}</small
        ></label
      >
      <p class="form-hint">
        <Info :size="15" />{{ t("Ce repère met une personne en valeur ; l’arbre conserve tous les liens et toutes les branches.") }}
      </p>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" @click="closeModal">
          {{ t("Annuler") }}</button
        ><button class="btn primary" :disabled="busy">{{ t("Enregistrer") }}</button>
      </div>
    </form></AppDialog
  >
  <AppDialog
    v-if="modal === 'invite'"
    :title="t('Ouvrir la porte à un proche')"
    :subtitle="t('Invitation à {name}.', { name: family?.name || t('Notre famille') })"
    @close="closeModal"
    ><form v-if="!invitationResult" @submit.prevent="submitInvitation">
      <label
        >{{ t("Adresse e-mail de votre proche") }}<input
          v-model="form.email"
          type="email"
          required
          placeholder="proche@exemple.fr" /></label
      ><label
        >{{ t("Son rôle dans cet espace") }}<select v-model="form.role">
          <option value="viewer">{{ t("Lecteur · consulter les contenus") }}</option>
          <option value="editor">{{ t("Contributeur · enrichir les contenus") }}</option>
          <option value="admin">{{ t("Administrateur · gérer l’espace") }}</option>
        </select></label
      >
      <p class="form-hint">
        <LockKeyhole :size="16" />{{ t("Cet accès concerne uniquement cette famille. Vous pourrez le retirer depuis l’administration.") }}
      </p>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" @click="closeModal">
          {{ t("Annuler") }}</button
        ><button class="btn primary" :disabled="busy">
          <Mail :size="17" />{{ t("Créer l’invitation") }}
        </button>
      </div>
    </form>
    <div v-else class="invite-success">
      <span class="success-icon"><Check :size="28" /></span>
      <h3>
        {{
          demo ? t("Invitation de démonstration") : t("Votre invitation est prête.")
        }}
      </h3>
      <p>
        {{
          demo
            ? t("Ce lien illustre le parcours ; il ne crée pas de compte réel.")
            : t("Copiez ce lien et transmettez-le personnellement à votre proche. Aucun e-mail n’a été envoyé.")
        }}
      </p>
      <p>
        <strong>{{ form.email }}</strong> · {{ roleNames[form.role] }}
      </p>
      <label
        >{{ t("Lien d’invitation") }}<input
          readonly
          :value="invitationResult"
          @focus="($event.target as HTMLInputElement).select()" /></label
      ><button class="btn primary full" @click="copyInvite">
        <Copy :size="17" />{{ t("Copier le lien") }}
      </button>
      <p class="form-hint">
        {{ t("Le lien réel est personnel, à usage unique, et expire le") }}
        {{ dateLabel(invitationExpiresAt) }}.
      </p>
    </div></AppDialog
  >
  <AppDialog
    v-if="modal === 'confirm'"
    :title="
      form.type === 'reset' ? t('Revenir au début ?') : t('Confirmer la suppression')
    "
    @close="closeModal"
    ><div class="confirm-content">
      <span class="small-icon peach"><Trash2 :size="24" /></span>
      <p v-if="form.type === 'person'">
        {{ t("La fiche et ses liens familiaux seront supprimés. Les autres personnes resteront dans l’arbre.") }}
      </p>
      <p v-else-if="form.type === 'member'">
        {{ t("L’accès de cette personne à la famille sera retiré.") }}
      </p>
      <p v-else-if="form.type === 'reset'">
        {{ t("Les personnes, récits et photos ajoutés seront remplacés par les exemples d’origine.") }}
      </p>
      <p v-else>
        {{ t("Souhaitez-vous supprimer cet élément ?") }}
      </p>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" @click="closeModal">{{ t("Conserver") }}</button
        ><button class="btn danger" :disabled="busy" @click="confirmAction">
          {{ form.type === "reset" ? t("Réinitialiser") : t("Confirmer") }}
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
        <Trash2 :size="16" />{{ t("Supprimer") }}
      </button>
    </div></AppDialog
  >
</template>
