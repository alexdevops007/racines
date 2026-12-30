import {
  createDemoData,
  publicTree,
  validateParentLink,
  validateSupplementaryIntroduction,
  validateTwinLink,
  validateUnion,
  validatePersonDates,
} from "@racines/domain";
import type { Family, Person, Union, ParentLink, TwinLink, SupplementaryIntroduction } from "@racines/domain";

type RecordData = Record<string, any>;
const DEMO_KEY = "racines-demo-v2";
export function useFamilyApp() {
  const { t } = useAppLocale();
  const config = useRuntimeConfig();
  const demo = String(config.public.demoMode) === "true";
  const apiBase = String(config.public.apiBase || "/api").replace(/\/$/, "");
  const user = ref<RecordData | null>(null);
  const csrfToken = ref("");
  const families = ref<Family[]>([]);
  const platformFamilies = ref<RecordData[]>([]);
  const familyId = ref("");
  // These collections are replaced as complete API snapshots after reads/writes.
  const persons = shallowRef<Person[]>([]);
  const unions = shallowRef<Union[]>([]);
  const parentLinks = shallowRef<ParentLink[]>([]);
  const twinLinks = shallowRef<TwinLink[]>([]);
  const supplementaryIntroductions = shallowRef<SupplementaryIntroduction[]>([]);
  const stories = shallowRef<RecordData[]>([]);
  const media = shallowRef<RecordData[]>([]);
  const members = shallowRef<RecordData[]>([]);
  const events = shallowRef<RecordData[]>([]);
  const loading = ref(true);
  const treeReady = ref(false);
  const section = ref("tree");
  const sectionLoading = ref(false);
  const sectionError = ref("");
  const error = ref("");
  const toast = ref("");
  const sessionReady = ref(false);
  let demoData: any = demo ? createDemoData() : null;
  let toastTimer: ReturnType<typeof setTimeout>;
  let loadCounter = 0;
  let sectionCounter = 0;
  let sessionVersion = 0;
  const family = computed(() =>
    families.value.find((f) => f.id === familyId.value),
  );
  const role = computed(() =>
    user.value?.isPlatformAdmin ? "admin" : family.value?.role || "viewer",
  );
  const canEdit = computed(() => ["admin", "editor"].includes(role.value));
  const canAdmin = computed(() => role.value === "admin");
  function notify(message: string) {
    toast.value = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.value = "";
    }, 4500);
  }
  function persistDemo() {
    if (!demo) return;
    try {
      sessionStorage.setItem(DEMO_KEY, JSON.stringify(demoData));
    } catch {
      /* A full tab store never blocks editing. */
    }
  }
  function demoEvent(action: string) {
    demoData.events ||= [];
    demoData.events.unshift({
      id: crypto.randomUUID(),
      familyId: familyId.value,
      action,
      actorName: user.value?.name,
      createdAt: new Date().toISOString(),
    });
  }
  function checkEdit(admin = false) {
    if (admin ? !canAdmin.value : !canEdit.value)
      throw new Error(t("Votre accès ne permet pas cette modification."));
  }
  async function request(path: string, method = "GET", body?: any) {
    const version = sessionVersion;
    try {
      return await $fetch<any>(`${apiBase}${path}`, {
        method: method as any,
        body,
        credentials: "include",
        headers:
          method !== "GET" && csrfToken.value
            ? { "X-CSRF-Token": csrfToken.value }
            : {},
      });
    } catch (e: any) {
      if (
        e?.response?.status === 401 &&
        !path.startsWith("/auth/") &&
        version === sessionVersion
      )
        clearSession();
      throw Object.assign(new Error(
        (e?.data?.error?.message && t(e.data.error.message)) ||
          e?.data?.message ||
          (e?.response?.status === 401
            ? t("Connectez-vous pour accéder à votre famille.")
            : t("La connexion est momentanément indisponible. Réessayez.")),
      ), { status: e?.response?.status });
    }
  }
  function clearFamilyData() {
    sectionCounter++;
    treeReady.value = false;
    sectionLoading.value = false;
    sectionError.value = "";
    persons.value = [];
    unions.value = [];
    parentLinks.value = [];
    twinLinks.value = [];
    supplementaryIntroductions.value = [];
    stories.value = [];
    media.value = [];
    members.value = [];
    events.value = [];
  }
  function clearSession() {
    sessionVersion++;
    loadCounter++;
    user.value = null;
    csrfToken.value = "";
    families.value = [];
    platformFamilies.value = [];
    familyId.value = "";
    section.value = "tree";
    loading.value = false;
    error.value = "";
    clearFamilyData();
  }
  function setTree(tree: { persons: Person[]; unions: Union[]; parentLinks: ParentLink[]; twinLinks?: TwinLink[]; supplementaryIntroductions?: SupplementaryIntroduction[] } | null) {
    persons.value = tree?.persons || [];
    unions.value = tree?.unions || [];
    parentLinks.value = tree?.parentLinks || [];
    twinLinks.value = tree?.twinLinks || [];
    supplementaryIntroductions.value = tree?.supplementaryIntroductions || [];
    treeReady.value = Boolean(tree);
  }
  async function loadWorkspace(initial?: RecordData) {
    const version = sessionVersion;
    const requestId = ++loadCounter;
    loading.value = true;
    error.value = "";
    try {
      const response = initial?.families ? initial : await request("/workspace");
      if (version !== sessionVersion || requestId !== loadCounter) return;
      const nextId = response.families[0]?.id || "";
      if (
        user.value?.id !== response.user.id ||
        familyId.value !== nextId ||
        family.value?.role !== response.families[0]?.role
      ) clearFamilyData();
      user.value = response.user;
      csrfToken.value = response.csrfToken;
      families.value = response.families;
      platformFamilies.value = response.platformFamilies;
      familyId.value = nextId;
      if (section.value === "admin" && !canAdmin.value) section.value = "tree";
      setTree(response.tree);
      await loadSection();
    } catch (e: any) {
      if (version === sessionVersion && requestId === loadCounter) {
        clearFamilyData();
        error.value = e.message;
      }
      throw e;
    } finally {
      if (version === sessionVersion && requestId === loadCounter) loading.value = false;
    }
  }
  async function loadFamilies() {
    if (!demo) return loadWorkspace();
    families.value = demoData.families
        .filter(
          (f: any) =>
            user.value?.isPlatformAdmin ||
            (user.value?.familyId === f.id &&
              demoData.memberships.some(
                (m: any) => m.userId === user.value?.id && m.familyId === f.id,
              )),
        )
        .map((f: any) => ({
          ...f,
          role: user.value?.isPlatformAdmin
            ? "admin"
            : demoData.memberships.find(
                (m: any) => m.userId === user.value?.id && m.familyId === f.id,
              )?.role || "viewer",
        }));
    if (!families.value.some((f) => f.id === familyId.value))
      familyId.value = families.value[0]?.id || "";
    if (familyId.value) await loadFamily();
    else {
      loadCounter++;
      clearFamilyData();
      loading.value = false;
    }
  }
  async function loadPlatformFamilies() {
    if (!user.value?.isPlatformAdmin) {
      platformFamilies.value = [];
      return;
    }
    if (demo) {
      platformFamilies.value = demoData.families.map((family: any) => ({
        ...structuredClone(family),
        memberCount: demoData.memberships.filter(
          (membership: any) => membership.familyId === family.id,
        ).length,
        adminCount: demoData.memberships.filter(
          (membership: any) =>
            membership.familyId === family.id && membership.role === "admin",
        ).length,
      }));
    } else {
      const version = sessionVersion;
      const response = await request("/platform/families");
      if (version === sessionVersion && user.value?.isPlatformAdmin)
        platformFamilies.value = response.families;
    }
  }
  async function loadFamily() {
    const requestId = ++loadCounter;
    error.value = "";
    loading.value = true;
    if (!familyId.value) {
      loading.value = false;
      return;
    }
    const activeId = familyId.value;
    try {
      if (demo) {
        const match = (items: any[]) =>
          structuredClone((items || []).filter((r) => r.familyId === activeId));
        persons.value = match(demoData.persons);
        unions.value = match(demoData.unions);
        parentLinks.value = match(demoData.parentLinks);
        twinLinks.value = match(demoData.twinLinks || []);
        supplementaryIntroductions.value = match(demoData.supplementaryIntroductions || []);
        treeReady.value = true;
        stories.value = match(demoData.stories);
        media.value = match(demoData.media);
        if (canAdmin.value) {
          members.value = match(demoData.memberships).map((m) => ({
            ...m,
            ...Object.fromEntries(
              Object.entries(
                demoData.users.find((u: any) => u.id === m.userId) || {},
              ).filter(([k]) => ["name", "email"].includes(k)),
            ),
          }));
          events.value = match(demoData.events);
        }
      } else {
        const base = `/families/${encodeURIComponent(activeId)}`;
        const tree = await request(`${base}/tree`);
        if (requestId !== loadCounter || activeId !== familyId.value) return;
        setTree(tree);
        await loadSection();
      }
    } catch (e: any) {
      if (requestId === loadCounter) {
        clearFamilyData();
        error.value = e.message;
      }
    } finally {
      if (requestId === loadCounter) loading.value = false;
    }
  }
  // Fetch only the data that the current page uses. Responses from a previous
  // page, family or session must never update the active view.
  async function loadSection() {
    const requestId = ++sectionCounter;
    const activeId = familyId.value;
    const activeSection = section.value;
    sectionError.value = "";
    sectionLoading.value = false;
    if (
      demo || !activeId || !treeReady.value ||
      !["history", "gallery", "admin"].includes(activeSection)
    ) return;
    if (activeSection === "admin" && !canAdmin.value) return;
    const base = `/families/${encodeURIComponent(activeId)}`;
    const current = () =>
      requestId === sectionCounter &&
      activeId === familyId.value &&
      activeSection === section.value;
    sectionLoading.value = true;
    try {
      if (activeSection === "history") {
        const response = await request(`${base}/stories`);
        if (current()) stories.value = response.stories;
      } else if (activeSection === "gallery") {
        const response = await request(`${base}/media`);
        if (current()) media.value = response.media;
      } else {
        const [accounts, audit] = await Promise.all([
          request(`${base}/members`),
          request(`${base}/audit`),
        ]);
        if (current()) {
          members.value = accounts.members;
          events.value = audit.events;
        }
      }
    } catch (e: any) {
      if (current()) {
        if (e.status === 403 || e.status === 404) {
          clearFamilyData();
          error.value = e.message;
          return;
        }
        sectionError.value = e.message;
        if (activeSection === "history") stories.value = [];
        else if (activeSection === "gallery") media.value = [];
        else {
          members.value = [];
          events.value = [];
        }
      }
    } finally {
      if (current()) sectionLoading.value = false;
    }
  }
  watch(section, () => { void loadSection(); }, { flush: "sync" });
  function restoreDemo() {
    try {
      const saved = sessionStorage.getItem(DEMO_KEY);
      if (saved) demoData = JSON.parse(saved);
    } catch {
      demoData = createDemoData();
    }
    // Older demo snapshots predate explicit twin links.
    demoData.twinLinks ||= [];
    demoData.supplementaryIntroductions ||= [];
  }
  async function loadPublicTree(slug: string) {
    if (demo) {
      restoreDemo();
      const published = demoData.families.find((item: any) => item.publicSlug === slug);
      return publicTree(published, demoData);
    }
    return $fetch<ReturnType<typeof publicTree>>(
      `${apiBase}/public/families/${encodeURIComponent(slug)}`,
      { credentials: "omit" },
    );
  }
  async function init() {
    loading.value = true;
    try {
      if (demo) {
        restoreDemo();
        user.value =
          demoData.users.find((u: any) => u.isPlatformAdmin) ||
          demoData.users[0];
      } else {
        try {
          await loadWorkspace();
        } catch (e: any) {
          // An anonymous visit normally receives 401; show the sign-in page.
          if (e.status !== 401) error.value = e.message;
        }
        return;
      }
      if (user.value?.isPlatformAdmin) await loadPlatformFamilies();
      else if (user.value) await loadFamilies();
    } finally {
      loading.value = false;
      sessionReady.value = true;
    }
  }
  async function login(email: string, password: string) {
    const session = await request("/auth/login?workspace=1", "POST", { email, password });
    sessionVersion++;
    await loadWorkspace(session);
  }
  async function acceptInvitation(
    token: string,
    name: string,
    password: string,
  ) {
    const session = await request("/auth/accept-invitation?workspace=1", "POST", {
      token,
      name,
      password,
    });
    sessionVersion++;
    await loadWorkspace(session);
  }
  async function logout() {
    if (!demo) await request("/auth/logout", "POST", {});
    clearSession();
  }
  async function switchFamily(id: string) {
    if (!families.value.some((f) => f.id === id)) return;
    clearFamilyData();
    familyId.value = id;
    await loadFamily();
  }
  async function switchDemoRole(id: string) {
    if (!demo) return;
    loadCounter++;
    sessionVersion++;
    user.value =
      demoData.users.find((u: any) => u.id === id) || demoData.users[0];
    clearFamilyData();
    if (user.value?.isPlatformAdmin) await loadPlatformFamilies();
    else await loadFamilies();
  }
  async function resetDemo() {
    if (!demo) return;
    demoData = createDemoData();
    persistDemo();
    await switchDemoRole("demo-admin");
    notify(t("La démonstration a été réinitialisée."));
  }
  const familyPath = () => `/families/${encodeURIComponent(familyId.value)}`;
  async function savePerson(values: RecordData, id?: string) {
    checkEdit();
    const wasEmpty = persons.value.length === 0;
    const data = Object.fromEntries(
      Object.entries(values).filter(([k]) =>
        [
          "firstName",
          "lastName",
          "gender",
          "birthDate",
          "deathDate",
          "birthPlace",
          "location",
          "bio",
          "occupation",
          "isPublic",
        ].includes(k),
      ),
    );
    if (!canAdmin.value) delete data.isPublic;
    let person;
    if (demo) {
      if (!data.firstName?.trim())
        throw new Error(t("Le prénom est obligatoire."));
      if (data.birthDate && data.deathDate && data.deathDate < data.birthDate)
        throw new Error(t("Le décès doit être postérieur à la naissance."));
      person = id
        ? demoData.persons.find(
            (p: any) => p.id === id && p.familyId === familyId.value,
          )
        : {
            id: crypto.randomUUID(),
            familyId: familyId.value,
            createdAt: new Date().toISOString(),
          };
      if (!person) throw new Error(t("Cette personne est introuvable."));
      const updated = {
        ...person,
        ...data,
        updatedAt: new Date().toISOString(),
      };
      validatePersonDates(updated);
      if (id) {
        const candidateData = {
          ...demoData,
          rootPersonId: demoData.families.find((family: any) => family.id === familyId.value)?.rootPersonId || "",
          persons: demoData.persons.map((p: any) =>
            p.id === id ? updated : p,
          ),
        };
        for (const link of demoData.parentLinks.filter(
          (l: any) => l.familyId === familyId.value,
        ))
          validateParentLink(candidateData, link);
        for (const union of demoData.unions.filter(
          (u: any) => u.familyId === familyId.value,
        )) {
          const { role, introducedById, supplementNote, ...currentUnion } = union;
          validateUnion(candidateData, currentUnion);
        }
      }
      Object.assign(person, updated);
      if (!id) demoData.persons.push(person);
      if (
        wasEmpty &&
        !demoData.families.find((f: any) => f.id === familyId.value)
          ?.rootPersonId
      )
        demoData.families.find(
          (f: any) => f.id === familyId.value,
        ).rootPersonId = person.id;
      demoEvent(id ? "person.updated" : "person.created");
      persistDemo();
    } else
      person = (
        await request(
          `${familyPath()}/persons${id ? "/" + encodeURIComponent(id) : ""}`,
          id ? "PATCH" : "POST",
          data,
        )
      ).person;
    if (wasEmpty) await loadFamilies();
    else await loadFamily();
    notify(
      t(
        id
          ? "La fiche a été mise à jour."
          : "Une nouvelle personne rejoint l’arbre.",
      ),
    );
    return person;
  }
  async function deletePerson(id: string) {
    checkEdit();
    if (family.value?.rootPersonId === id)
      throw new Error(
        "Dans les réglages, un administrateur doit d’abord choisir une autre origine ou effacer ce choix avant de supprimer cette fiche.",
      );
    if (demo) {
      demoData.persons = demoData.persons.filter(
        (p: any) => !(p.id === id && p.familyId === familyId.value),
      );
      demoData.parentLinks = demoData.parentLinks.filter(
        (l: any) => l.parentId !== id && l.childId !== id,
      );
      demoData.unions = demoData.unions.filter(
        (u: any) => !u.partnerIds.includes(id),
      );
      demoData.twinLinks = (demoData.twinLinks || []).filter(
        (link: TwinLink) => !link.personIds.includes(id),
      );
      demoEvent("person.deleted");
      persistDemo();
    } else
      await request(
        `${familyPath()}/persons/${encodeURIComponent(id)}`,
        "DELETE",
      );
    await loadFamily();
    notify(t("La fiche et ses liens ont été supprimés."));
  }
  async function saveRelation(
    kind: "parent-link" | "union",
    values: RecordData,
    id?: string,
  ) {
    checkEdit();
    const isUnion = kind === "union";
    const activeId = familyId.value;
    if (demo) {
      const records = isUnion ? demoData.unions : demoData.parentLinks;
      const existing = records.find(
        (item: ParentLink | Union) => item.familyId === activeId && item.id === id,
      );
      if (id && !existing) throw new Error(t("Cet élément est introuvable ou inaccessible."));
      const record = {
        ...existing,
        ...values,
        id: id || crypto.randomUUID(),
        familyId: activeId,
      };
      if (isUnion) {
        const rootPersonId = demoData.families.find((family: any) => family.id === activeId)?.rootPersonId || "";
        const { role, introducedById, supplementNote, ...currentUnion } = record as any;
        validateUnion({ ...demoData, rootPersonId }, currentUnion);
      }
      else validateParentLink(demoData, record);
      if (existing) Object.assign(existing, record);
      else records.push(record);
      demoEvent(`${kind}.${id ? "updated" : "created"}`);
      persistDemo();
    } else {
      const path = `${familyPath()}/${isUnion ? "unions" : "parent-links"}`;
      await request(id ? `${path}/${encodeURIComponent(id)}` : path, id ? "PATCH" : "POST", values);
    }
    if (activeId !== familyId.value) return;
    await loadFamily();
    if (id) notify(t("Le lien familial a été modifié."));
    else notify(t(isUnion ? "L’union a été enregistrée." : "Le lien familial a été ajouté."));
  }
  async function saveTwinLink(personId: string, twinPersonId: string) {
    checkEdit();
    const activeId = familyId.value;
    const twinLink = {
      id: crypto.randomUUID(),
      familyId: activeId,
      personIds: [personId, twinPersonId] as [string, string],
    };
    if (demo) {
      demoData.twinLinks ||= [];
      validateTwinLink(demoData, twinLink);
      demoData.twinLinks.push(twinLink);
      demoEvent("twin-link.created");
      persistDemo();
    } else {
      await request(`${familyPath()}/twin-links`, "POST", {
        personIds: twinLink.personIds,
      });
    }
    if (activeId !== familyId.value) return;
    await loadFamily();
    notify(t("Le lien de jumeaux a été ajouté."));
  }
  async function saveSupplementaryIntroduction(
    presentedPersonId: string,
    presenterPersonId: string,
    id?: string,
  ) {
    checkEdit();
    const activeId = familyId.value;
    const introduction: SupplementaryIntroduction = {
      id: id || crypto.randomUUID(),
      familyId: activeId,
      presentedPersonId,
      presenterPersonId,
    };
    if (demo) {
      demoData.supplementaryIntroductions ||= [];
      const existing = demoData.supplementaryIntroductions.find(
        (item: SupplementaryIntroduction) => item.familyId === activeId && item.id === id,
      );
      if (id && !existing) throw new Error(t("Cet élément est introuvable ou inaccessible."));
      validateSupplementaryIntroduction(
        {
          ...demoData,
          rootPersonId: demoData.families.find((item: Family) => item.id === activeId)?.rootPersonId || "",
        },
        introduction,
      );
      if (existing) Object.assign(existing, introduction);
      else demoData.supplementaryIntroductions.push(introduction);
      demoEvent(`supplementary-introduction.${id ? "updated" : "created"}`);
      persistDemo();
    } else {
      const path = `${familyPath()}/supplementary-introductions`;
      await request(
        id ? `${path}/${encodeURIComponent(id)}` : path,
        id ? "PATCH" : "POST",
        { presentedPersonId, presenterPersonId },
      );
    }
    if (activeId !== familyId.value) return;
    await loadFamily();
    notify(t(id ? "La présentation a été modifiée." : "La présentation a été enregistrée."));
  }
  async function removeRelation(kind: string, id: string) {
    checkEdit();
    if (kind === "supplementary-introduction") {
      if (demo) {
        demoData.supplementaryIntroductions = (demoData.supplementaryIntroductions || []).filter(
          (item: SupplementaryIntroduction) => !(item.id === id && item.familyId === familyId.value),
        );
        demoEvent("supplementary-introduction.deleted");
        persistDemo();
      } else {
        await request(`${familyPath()}/supplementary-introductions/${encodeURIComponent(id)}`, "DELETE");
      }
      await loadFamily();
      notify(t("La présentation a été supprimée."));
      return;
    }
    if (kind === "twin-link") {
      if (demo) {
        demoData.twinLinks = (demoData.twinLinks || []).filter(
          (link: TwinLink) => !(link.id === id && link.familyId === familyId.value),
        );
        demoEvent("twin-link.deleted");
        persistDemo();
      } else {
        await request(`${familyPath()}/twin-links/${encodeURIComponent(id)}`, "DELETE");
      }
      await loadFamily();
      notify(t("Le lien de jumeaux a été supprimé."));
      return;
    }
    if (demo) {
      const field = kind === "union" ? "unions" : "parentLinks";
      demoData[field] = demoData[field].filter(
        (r: any) => !(r.id === id && r.familyId === familyId.value),
      );
      demoEvent(`${kind}.deleted`);
      persistDemo();
    } else
      await request(
        `${familyPath()}/${kind === "union" ? "unions" : "parent-links"}/${encodeURIComponent(id)}`,
        "DELETE",
      );
    await loadFamily();
    notify(t("Le lien a été supprimé."));
  }
  async function saveStory(values: RecordData, id?: string) {
    checkEdit();
    if (demo) {
      if (!values.title?.trim() || !values.content?.trim())
        throw new Error(t("Un titre et un récit sont nécessaires."));
      if (id)
        Object.assign(
          demoData.stories.find(
            (s: any) => s.id === id && s.familyId === familyId.value,
          ),
          values,
        );
      else
        demoData.stories.unshift({
          id: crypto.randomUUID(),
          familyId: familyId.value,
          ...values,
        });
      demoEvent(id ? "story.updated" : "story.created");
      persistDemo();
    } else
      await request(
        `${familyPath()}/stories${id ? "/" + encodeURIComponent(id) : ""}`,
        id ? "PATCH" : "POST",
        values,
      );
    if (demo) await loadFamily();
    else if (section.value === "history") await loadSection();
    notify(t("Votre récit a été enregistré."));
  }
  async function deleteStory(id: string) {
    checkEdit();
    if (demo) {
      demoData.stories = demoData.stories.filter(
        (s: any) => !(s.id === id && s.familyId === familyId.value),
      );
      persistDemo();
    } else
      await request(
        `${familyPath()}/stories/${encodeURIComponent(id)}`,
        "DELETE",
      );
    if (demo) await loadFamily();
    else if (section.value === "history") await loadSection();
    notify(t("Le récit a été supprimé."));
  }
  function photoUrl(person: RecordData) {
    if (person.photoId) return mediaUrl(person.photoId, "thumb");
    return person.demoPortrait || "";
  }
  function mediaUrl(id: string, size?: "thumb") {
    if (demo) return media.value.find((m) => m.id === id)?.dataUrl || "";
    return `${apiBase}${familyPath()}/media/${encodeURIComponent(id)}/content${size === "thumb" ? "?size=thumb" : ""}`;
  }
  async function uploadMedia(
    file: File,
    title: string,
    caption: string,
    personId = "",
  ) {
    checkEdit();
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
      throw new Error(t("Choisissez une image JPEG, PNG ou WebP."));
    if (file.size > 8 * 1024 * 1024)
      throw new Error(t("Cette photo dépasse la limite de 8 Mo."));
    if (demo) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const item = {
        id: crypto.randomUUID(),
        familyId: familyId.value,
        title: title || file.name,
        caption,
        personId,
        contentType: file.type,
        size: file.size,
        dataUrl,
        createdAt: new Date().toISOString(),
      };
      demoData.media.unshift(item);
      if (personId) {
        const person = demoData.persons.find(
          (p: any) => p.id === personId && p.familyId === familyId.value,
        );
        if (person) person.photoId = item.id;
      }
      demoEvent("media.created");
      persistDemo();
    } else {
      const data = new FormData();
      data.append("file", file);
      data.append("title", title || file.name);
      data.append("caption", caption);
      if (personId) data.append("personId", personId);
      await request(`${familyPath()}/media`, "POST", data);
    }
    await loadFamily();
    notify(t("La photo a été ajoutée à vos souvenirs."));
  }
  async function deleteMedia(id: string) {
    checkEdit();
    if (demo) {
      demoData.media = demoData.media.filter(
        (m: any) => !(m.id === id && m.familyId === familyId.value),
      );
      for (const p of demoData.persons) if (p.photoId === id) delete p.photoId;
      persistDemo();
    } else
      await request(
        `${familyPath()}/media/${encodeURIComponent(id)}`,
        "DELETE",
      );
    await loadFamily();
    notify(t("La photo a été supprimée."));
  }
  async function saveFamily(values: RecordData) {
    checkEdit(true);
    if (demo) {
      const { publicPersonIds, ...fields } = values;
      if (publicPersonIds) {
        const selected = new Set(publicPersonIds);
        for (const person of demoData.persons) {
          if (person.familyId === familyId.value) person.isPublic = selected.has(person.id);
        }
      }
      Object.assign(
        demoData.families.find((f: any) => f.id === familyId.value),
        fields,
      );
      demoEvent("family.updated");
      persistDemo();
      await loadFamilies();
    } else {
      const version = sessionVersion;
      const { family: updated } = await request(familyPath(), "PATCH", values);
      if (version !== sessionVersion || updated.id !== familyId.value) return;
      families.value = families.value.map(item =>
        item.id === updated.id ? { ...item, ...updated } : item,
      );
      if (values.publicPersonIds) {
        const selected = new Set(values.publicPersonIds);
        persons.value = persons.value.map(person => ({
          ...person, isPublic: selected.has(person.id),
        }));
      }
      if (section.value === "admin") await loadSection();
    }
    notify(t("Votre espace familial a été mis à jour."));
  }
  async function createPlatformFamily(name: string, adminEmail: string) {
    if (!user.value?.isPlatformAdmin)
      throw new Error(t("Cette action est réservée à l’administration centrale."));
    let result;
    if (demo) {
      const base = name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "famille";
      const family = {
        id: crypto.randomUUID(),
        name: name.trim(),
        description: "",
        history: "",
        accent: "#6D5BD0",
        rootPersonId: "",
        publicSlug: `${base}-${demoData.families.length + 1}`,
        isPublic: false,
        createdAt: new Date().toISOString(),
      };
      demoData.families.push(family);
      persistDemo();
      result = {
        family,
        invitation: {
          email: adminEmail,
          role: "admin",
          expiresAt: new Date(Date.now() + 72 * 3600000).toISOString(),
        },
        token: `demo-${crypto.randomUUID()}`,
      };
    } else {
      result = await request("/platform/families", "POST", {
        name,
        adminEmail,
      });
    }
    await loadPlatformFamilies();
    notify(t("La famille et l’invitation de son administrateur sont prêtes."));
    return result;
  }
  async function invitePlatformAdmin(familyId: string, email: string) {
    if (!user.value?.isPlatformAdmin)
      throw new Error(t("Cette action est réservée à l’administration centrale."));
    const result = demo
      ? {
          invitation: {
            email,
            role: "admin",
            expiresAt: new Date(Date.now() + 72 * 3600000).toISOString(),
          },
          token: `demo-${crypto.randomUUID()}`,
        }
      : await request(
          `/platform/families/${encodeURIComponent(familyId)}/admin-invitations`,
          "POST",
          { email },
        );
    notify(t("L’invitation administrateur est prête."));
    return result;
  }
  async function invite(email: string, inviteRole: string) {
    checkEdit(true);
    if (demo) {
      demoEvent("invitation.created");
      persistDemo();
      await loadFamily();
      return {
        token: "demo-" + crypto.randomUUID(),
        invitation: {
          email,
          role: inviteRole,
          expiresAt: new Date(Date.now() + 72 * 3600000).toISOString(),
        },
      };
    }
    const result = await request(`${familyPath()}/invitations`, "POST", {
      email,
      role: inviteRole,
    });
    if (section.value === "admin") await loadSection();
    return result;
  }
  async function updateMember(id: string, newRole: string) {
    checkEdit(true);
    if (demo) {
      const member = demoData.memberships.find(
        (m: any) => m.id === id && m.familyId === familyId.value,
      );
      if (!member) throw new Error(t("Ce membre est introuvable."));
      if (
        member.role === "admin" &&
        newRole !== "admin" &&
        demoData.memberships.filter(
          (m: any) => m.familyId === familyId.value && m.role === "admin",
        ).length <= 1
      )
        throw new Error(
          "Conservez au moins un administrateur pour cette famille.",
        );
      member.role = newRole;
      demoEvent("membership.updated");
      persistDemo();
    } else
      await request(
        `${familyPath()}/members/${encodeURIComponent(id)}`,
        "PATCH",
        { role: newRole },
      );
    await loadFamilies();
    notify(t("Les droits du membre ont été mis à jour."));
  }
  async function deleteMember(id: string) {
    checkEdit(true);
    if (demo) {
      const m = demoData.memberships.find(
        (m: any) => m.id === id && m.familyId === familyId.value,
      );
      if (
        m?.role === "admin" &&
        demoData.memberships.filter(
          (m: any) => m.familyId === familyId.value && m.role === "admin",
        ).length <= 1
      )
        throw new Error(
          "Conservez au moins un administrateur pour cette famille.",
        );
      demoData.memberships = demoData.memberships.filter(
        (m: any) => m.id !== id,
      );
      demoEvent("membership.deleted");
      persistDemo();
    } else
      await request(
        `${familyPath()}/members/${encodeURIComponent(id)}`,
        "DELETE",
      );
    await loadFamilies();
    notify(t("Cet accès a été retiré."));
  }
  async function exportFamily() {
    checkEdit();
    const result = demo
      ? {
          family: family.value,
          persons: persons.value,
          unions: unions.value,
          parentLinks: parentLinks.value,
          twinLinks: twinLinks.value,
          supplementaryIntroductions: supplementaryIntroductions.value,
          stories: stories.value,
          media: media.value.map(({ dataUrl, ...m }) => m),
          exportedAt: new Date().toISOString(),
        }
      : await request(`${familyPath()}/export`);
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `racines-${familyId.value}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    notify(t("L’export de cette famille a été téléchargé."));
  }
  return {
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
    init,
    loadPublicTree,
    login,
    logout,
    acceptInvitation,
    switchFamily,
    switchDemoRole,
    resetDemo,
    savePerson,
    deletePerson,
    saveRelation,
    saveTwinLink,
    saveSupplementaryIntroduction,
    removeRelation,
    saveStory,
    deleteStory,
    uploadMedia,
    deleteMedia,
    photoUrl,
    mediaUrl,
    saveFamily,
    createPlatformFamily,
    invitePlatformAdmin,
    invite,
    updateMember,
    deleteMember,
    exportFamily,
    notify,
    loadFamily,
    loadFamilies,
    loadSection,
    loadPlatformFamilies,
  };
}
