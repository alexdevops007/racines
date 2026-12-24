import {
  createDemoData,
  validateParentLink,
  validateUnion,
  validatePersonDates,
} from "@racines/domain";
import type { Person, Union, ParentLink } from "@racines/domain";

type RecordData = Record<string, any>;
const DEMO_KEY = "racines-demo-v2";
export function useFamilyApp() {
  const { t } = useAppLocale();
  const config = useRuntimeConfig();
  const demo = String(config.public.demoMode) === "true";
  const apiBase = String(config.public.apiBase || "/api").replace(/\/$/, "");
  const user = ref<RecordData | null>(null);
  const csrfToken = ref("");
  const families = ref<RecordData[]>([]);
  const platformFamilies = ref<RecordData[]>([]);
  const familyId = ref("");
  const persons = ref<Person[]>([]);
  const unions = ref<Union[]>([]);
  const parentLinks = ref<ParentLink[]>([]);
  const stories = ref<RecordData[]>([]);
  const media = ref<RecordData[]>([]);
  const members = ref<RecordData[]>([]);
  const events = ref<RecordData[]>([]);
  const loading = ref(true);
  const error = ref("");
  const toast = ref("");
  const sessionReady = ref(false);
  let demoData: any = createDemoData();
  let toastTimer: ReturnType<typeof setTimeout>;
  let loadCounter = 0;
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
      if (e?.response?.status === 401 && !path.includes("/auth/login")) {
        loadCounter++;
        user.value = null;
        families.value = [];
        platformFamilies.value = [];
        clearFamilyData();
      }
      throw new Error(
        (e?.data?.error?.message && t(e.data.error.message)) ||
          e?.data?.message ||
          (e?.response?.status === 401
            ? t("Connectez-vous pour accéder à votre famille.")
            : t("La connexion est momentanément indisponible. Réessayez.")),
      );
    }
  }
  function clearFamilyData() {
    persons.value = [];
    unions.value = [];
    parentLinks.value = [];
    stories.value = [];
    media.value = [];
    members.value = [];
    events.value = [];
  }
  async function loadFamilies() {
    const expectedUserId = user.value?.id;
    if (demo) {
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
    } else {
      const response = await request("/families");
      if (!expectedUserId || user.value?.id !== expectedUserId) return;
      families.value = response.families;
    }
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
      platformFamilies.value = (await request("/platform/families")).families;
    }
  }
  async function loadFamily() {
    const requestId = ++loadCounter;
    clearFamilyData();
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
        const values = await Promise.all([
          request(`${base}/tree`),
          request(`${base}/stories`),
          request(`${base}/media`),
          canAdmin.value
            ? request(`${base}/members`)
            : Promise.resolve({ members: [] }),
          canAdmin.value
            ? request(`${base}/audit`)
            : Promise.resolve({ events: [] }),
        ]);
        if (requestId !== loadCounter || activeId !== familyId.value) return;
        persons.value = values[0].persons;
        unions.value = values[0].unions;
        parentLinks.value = values[0].parentLinks;
        stories.value = values[1].stories;
        media.value = values[2].media;
        members.value = values[3].members;
        events.value = values[4].events;
      }
    } catch (e: any) {
      if (requestId === loadCounter) error.value = e.message;
    } finally {
      if (requestId === loadCounter) loading.value = false;
    }
  }
  async function init() {
    loading.value = true;
    try {
      if (demo) {
        try {
          const saved = sessionStorage.getItem(DEMO_KEY);
          if (saved) demoData = JSON.parse(saved);
        } catch {
          demoData = createDemoData();
        }
        user.value =
          demoData.users.find((u: any) => u.isPlatformAdmin) ||
          demoData.users[0];
      } else {
        try {
          const session = await request("/auth/session");
          user.value = session.user;
          csrfToken.value = session.csrfToken;
        } catch {
          user.value = null;
        }
      }
      if (user.value?.isPlatformAdmin) await loadPlatformFamilies();
      else if (user.value) await loadFamilies();
    } finally {
      loading.value = false;
      sessionReady.value = true;
    }
  }
  async function login(email: string, password: string) {
    const result = await request("/auth/login", "POST", { email, password });
    user.value = result.user;
    csrfToken.value = result.csrfToken;
    if (result.user?.isPlatformAdmin) await loadPlatformFamilies();
    else await loadFamilies();
  }
  async function acceptInvitation(
    token: string,
    name: string,
    password: string,
  ) {
    const result = await request("/auth/accept-invitation", "POST", {
      token,
      name,
      password,
    });
    user.value = result.user;
    csrfToken.value = result.csrfToken;
    if (result.user?.isPlatformAdmin) await loadPlatformFamilies();
    else await loadFamilies();
  }
  async function logout() {
    loadCounter++;
    if (!demo) await request("/auth/logout", "POST", {});
    user.value = null;
    csrfToken.value = "";
    families.value = [];
    platformFamilies.value = [];
    familyId.value = "";
    clearFamilyData();
  }
  async function switchFamily(id: string) {
    if (!families.value.some((f) => f.id === id)) return;
    familyId.value = id;
    await loadFamily();
  }
  async function switchDemoRole(id: string) {
    if (!demo) return;
    loadCounter++;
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
        ))
          validateUnion(candidateData, union);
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
  async function addLink(values: RecordData) {
    checkEdit();
    if (demo) {
      const record: any = {
        id: crypto.randomUUID(),
        familyId: familyId.value,
        ...values,
      };
      validateParentLink(
        {
          persons: demoData.persons,
          parentLinks: demoData.parentLinks,
          unions: demoData.unions,
        },
        record,
      );
      demoData.parentLinks.push(record);
      demoEvent("parent-link.created");
      persistDemo();
    } else await request(`${familyPath()}/parent-links`, "POST", values);
    await loadFamily();
    notify(t("Le lien familial a été ajouté."));
  }
  async function addUnion(values: RecordData) {
    checkEdit();
    if (demo) {
      const record: any = {
        id: crypto.randomUUID(),
        familyId: familyId.value,
        ...values,
      };
      validateUnion(
        {
          persons: demoData.persons,
          parentLinks: demoData.parentLinks,
          unions: demoData.unions,
        },
        record,
      );
      demoData.unions.push(record);
      demoEvent("union.created");
      persistDemo();
    } else await request(`${familyPath()}/unions`, "POST", values);
    await loadFamily();
    notify(t("L’union a été enregistrée."));
  }
  async function removeRelation(kind: string, id: string) {
    checkEdit();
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
    await loadFamily();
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
    await loadFamily();
    notify(t("Le récit a été supprimé."));
  }
  function photoUrl(person: RecordData) {
    if (person.photoId) return mediaUrl(person.photoId);
    return person.demoPortrait || "";
  }
  function mediaUrl(id: string) {
    if (demo) return media.value.find((m) => m.id === id)?.dataUrl || "";
    return `${apiBase}${familyPath()}/media/${encodeURIComponent(id)}/content`;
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
      Object.assign(
        demoData.families.find((f: any) => f.id === familyId.value),
        values,
      );
      demoEvent("family.updated");
      persistDemo();
    } else await request(familyPath(), "PATCH", values);
    await loadFamilies();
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
    return await request(`${familyPath()}/invitations`, "POST", {
      email,
      role: inviteRole,
    });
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
    init,
    login,
    logout,
    acceptInvitation,
    switchFamily,
    switchDemoRole,
    resetDemo,
    savePerson,
    deletePerson,
    addLink,
    addUnion,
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
    loadPlatformFamilies,
  };
}
