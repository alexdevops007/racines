/**
 * RACINES shared genealogy domain. No database or browser dependencies.
 * Demonstration records are fictional and are never the user's actual family.
 */
export const TREE_CARD_WIDTH = 180;
export const TREE_CARD_HEIGHT = 124;
export const TREE_ROW_PITCH = 300;
export const TREE_PARTNER_OFFSET = 48;
const CARD_GAP = 72;
const GROUP_GAP = 160;
const PADDING = 56;
const KINDS = new Set(["biological", "adoptive", "guardian"]);
const UNION_STATUSES = new Set([
  "married",
  "partnered",
  "separated",
  "divorced",
  "widowed",
]);

export class GenealogyError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "GenealogyError";
    this.code = code;
  }
}

const fail = (code, message) => {
  throw new GenealogyError(code, message);
};
const text = (value) => (typeof value === "string" ? value.trim() : "");
export const APP_LOCALES = ["fr", "en", "ln"];

export function localeFromPath(path) {
  const code = String(path || "")
    .split("/")
    .filter(Boolean)[0];
  return APP_LOCALES.includes(code) ? code : null;
}

export function localePath(path, locale = "fr") {
  const safeLocale = APP_LOCALES.includes(locale) ? locale : "fr";
  const match = String(path || "/").match(/^([^?#]*)(.*)$/s);
  const pathname = match?.[1] || "/";
  const suffix = match?.[2] || "";
  const segments = pathname.split("/").filter(Boolean);
  if (APP_LOCALES.includes(segments[0])) segments.shift();
  const rest = segments.length ? `/${segments.join("/")}` : "";
  return `/${safeLocale}${rest}${suffix}`;
}

export function pathWithoutLocale(path) {
  const segments = String(path || "")
    .split("/")
    .filter(Boolean);
  if (APP_LOCALES.includes(segments[0])) segments.shift();
  return `/${segments.join("/")}`;
}
const exactDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
    ? null
    : value;
};

export function personName(person) {
  return (
    [text(person?.firstName), text(person?.lastName)]
      .filter(Boolean)
      .join(" ") || "Membre de la famille"
  );
}

export function getInitials(person) {
  const names = [text(person?.firstName), text(person?.lastName)].filter(
    Boolean,
  );
  if (!names.length) return "?";
  return names
    .map((name) => [...name][0])
    .join("")
    .toLocaleUpperCase("fr")
    .slice(0, 2);
}

export function lifeDates(person, locale = "fr") {
  const birth = /^\d{4}/.exec(person?.birthDate || "")?.[0];
  const death = /^\d{4}/.exec(person?.deathDate || "")?.[0];
  if (birth && death) return `${birth} – ${death}`;
  if (birth)
    return `${birth} – ${locale === "en" ? "present" : locale === "ln" ? "lelo" : "aujourd’hui"}`;
  if (death)
    return `${locale === "en" ? "Died in" : locale === "ln" ? "Akufá na" : "Décès en"} ${death}`;
  return locale === "en"
    ? "Dates not provided"
    : locale === "ln"
      ? "Mikolo ekomami te"
      : "Dates à renseigner";
}

/** Restrict both the public API and the local demo to the published fields. */
export function publicTree(family, { persons, unions, parentLinks, twinLinks = [], supplementaryIntroductions = [] }) {
  if (!family?.isPublic) return null;
  const visible = persons
    .filter(person => person.familyId === family.id && person.isPublic === true)
    .map(person => ({
      id: person.id,
      familyId: person.familyId,
      firstName: person.firstName,
      lastName: person.lastName || "",
      gender: person.gender || "unspecified",
      birthDate: person.birthDate || "",
      deathDate: person.deathDate || "",
    }));
  const ids = new Set(visible.map(person => person.id));
  const visibleRootId = ids.has(family.rootPersonId) ? family.rootPersonId : "";
  const visibleUnions = unions.filter(union => union.familyId === family.id);
  const rootPartnerIds = new Set(
    visibleUnions
      .filter(union => visibleRootId && union.partnerIds?.includes(visibleRootId))
      .map(union => union.partnerIds.find(id => id !== visibleRootId))
      .filter(Boolean),
  );
  const legacyIntroductions = visibleUnions
    .filter(union => union.role === "supplementary" && union.partnerIds?.includes(visibleRootId))
    .map(union => ({
      id: `legacy-${union.id}`,
      familyId: union.familyId,
      presentedPersonId: union.partnerIds.find(id => id !== visibleRootId),
      presenterPersonId: union.introducedById,
    }));
  return {
    family: {
      name: family.name,
      description: family.description || "",
      publicSlug: family.publicSlug,
      rootPersonId: ids.has(family.rootPersonId) ? family.rootPersonId : visible[0]?.id || "",
    },
    persons: visible,
    unions: visibleUnions
      .filter(union => union.partnerIds.every(id => ids.has(id)))
      .map(({ id, familyId, partnerIds, status, startDate, endDate, role, introducedById }) => {
        const introducedPartnerId = partnerIds.find(id => id !== visibleRootId);
        const isVisibleRootSupplement =
          role === "supplementary" &&
          Boolean(visibleRootId) &&
          partnerIds.includes(visibleRootId) &&
          Boolean(introducedById) &&
          introducedById !== visibleRootId &&
          introducedById !== introducedPartnerId &&
          ids.has(introducedById) &&
          visibleUnions.some(union =>
            union.id !== id &&
            union.partnerIds.includes(visibleRootId) &&
            union.partnerIds.includes(introducedById),
          );
        return {
          id,
          familyId,
          partnerIds,
          status,
          startDate,
          endDate,
          role: isVisibleRootSupplement ? "supplementary" : "primary",
          introducedById: isVisibleRootSupplement ? introducedById : "",
        };
      }),
    parentLinks: parentLinks
      .filter(link => link.familyId === family.id && ids.has(link.parentId) && ids.has(link.childId))
      .map(({ id, familyId, parentId, childId, kind }) =>
        ({ id, familyId, parentId, childId, kind })),
    twinLinks: twinLinks
      .filter(link => link.familyId === family.id && link.personIds?.length === 2 && link.personIds.every(id => ids.has(id)))
      .map(({ id, familyId, personIds }) => ({ id, familyId, personIds })),
    supplementaryIntroductions: [...legacyIntroductions, ...supplementaryIntroductions]
      .filter(introduction =>
        introduction.familyId === family.id &&
        introduction.presentedPersonId !== introduction.presenterPersonId &&
        ids.has(introduction.presentedPersonId) &&
        ids.has(introduction.presenterPersonId) &&
        rootPartnerIds.has(introduction.presentedPersonId) &&
        rootPartnerIds.has(introduction.presenterPersonId),
      )
      .map(({ id, familyId, presentedPersonId, presenterPersonId }) => ({
        id,
        familyId,
        presentedPersonId,
        presenterPersonId,
      })),
  };
}

/**
 * Counts genealogy records for one explicitly selected family only.
 * A death date is the current source of truth for the life-status split.
 */
export function getFamilyMemberStats(persons, familyId) {
  const stats = {
    total: 0,
    male: 0,
    female: 0,
    other: 0,
    unspecified: 0,
    living: 0,
    deceased: 0,
  };
  if (!text(familyId)) return stats;

  for (const person of persons || []) {
    if (person?.familyId !== familyId) continue;
    stats.total += 1;
    if (person.gender === "male") stats.male += 1;
    else if (person.gender === "female") stats.female += 1;
    else if (person.gender === "other") stats.other += 1;
    else stats.unspecified += 1;

    if (text(person.deathDate)) stats.deceased += 1;
    else stats.living += 1;
  }
  return stats;
}

/**
 * Returns one person's direct ancestry and/or descendants inside their family.
 * Partners are optional context only: an union never creates parentage.
 */
export function getLineagePersonIds(
  data,
  personId,
  direction = "all",
  includePartners = true,
) {
  if (!new Set(["all", "ancestors", "descendants"]).has(direction))
    throw new TypeError("La direction de lignée n’est pas valide.");
  const person = (data?.persons || []).find((item) => item?.id === personId);
  if (!person) return [];
  const people = new Map(
    (data.persons || [])
      .filter((item) => item?.id && item.familyId === person.familyId)
      .map((item) => [item.id, item]),
  );
  const links = (data.parentLinks || []).filter(
    (item) =>
      item?.familyId === person.familyId &&
      people.has(item.parentId) &&
      people.has(item.childId),
  );
  const selected = new Set([personId]);
  const walk = (startId, sourceKey, targetKey) => {
    const queue = [startId];
    while (queue.length) {
      const current = queue.shift();
      for (const relationship of links) {
        if (relationship[sourceKey] !== current) continue;
        const relatedId = relationship[targetKey];
        if (selected.has(relatedId)) continue;
        selected.add(relatedId);
        queue.push(relatedId);
      }
    }
  };
  if (direction === "all" || direction === "ancestors")
    walk(personId, "childId", "parentId");
  if (direction === "all" || direction === "descendants")
    walk(personId, "parentId", "childId");

  // Partners make the focused branch understandable, while their own ancestry
  // is deliberately not traversed unless it is linked by explicit parentage.
  if (includePartners) {
    const directLineage = new Set(selected);
    for (const relationship of data.unions || []) {
      if (
        relationship?.familyId !== person.familyId ||
        relationship.partnerIds?.length !== 2 ||
        !relationship.partnerIds.every((id) => people.has(id))
      )
        continue;
      if (relationship.partnerIds.some((id) => directLineage.has(id)))
        relationship.partnerIds.forEach((id) => selected.add(id));
    }
  }

  return [...people.keys()].filter((id) => selected.has(id));
}

/** Date validation is also exported for person create/update forms and APIs. */
export function validatePersonDates(person) {
  const birth = text(person?.birthDate);
  const death = text(person?.deathDate);
  if (birth && !exactDate(birth))
    fail("INVALID_DATE", "La date de naissance n’est pas valide.");
  if (death && !exactDate(death))
    fail("INVALID_DATE", "La date de décès n’est pas valide.");
  if (birth && death && death < birth)
    fail(
      "INVALID_LIFE_DATES",
      "La date de décès ne peut pas précéder la naissance.",
    );
  return true;
}

function familyPeople(data, familyId) {
  if (!text(familyId))
    fail("FAMILY_REQUIRED", "L’espace familial est obligatoire.");
  return new Map(
    (data.persons || [])
      .filter((p) => p.familyId === familyId)
      .map((p) => [p.id, p]),
  );
}

function reaches(start, target, links) {
  const children = new Map();
  for (const link of links) {
    if (!children.has(link.parentId)) children.set(link.parentId, []);
    children.get(link.parentId).push(link.childId);
  }
  const visited = new Set();
  const queue = [start];
  while (queue.length) {
    const current = queue.pop();
    if (current === target) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    queue.push(...(children.get(current) || []));
  }
  return false;
}

/** Throws GenealogyError. A spouse is never automatically a parent. */
export function validateParentLink(data, candidate) {
  if (!candidate || !KINDS.has(candidate.kind))
    fail("INVALID_PARENT_KIND", "Choisis un type de lien parental valide.");
  const people = familyPeople(data, candidate.familyId);
  const parent = people.get(candidate.parentId);
  const child = people.get(candidate.childId);
  if (!parent || !child)
    fail(
      "FAMILY_REFERENCE",
      "Les deux personnes doivent appartenir à cet espace familial.",
    );
  if (parent.id === child.id)
    fail("SELF_PARENT", "Une personne ne peut pas être son propre parent.");
  const links = (data.parentLinks || []).filter(
    (l) =>
      l.familyId === candidate.familyId &&
      (!candidate.id || l.id !== candidate.id),
  );
  if (links.some((l) => l.parentId === parent.id && l.childId === child.id)) {
    fail(
      "DUPLICATE_PARENT",
      "Un lien parental existe déjà entre ces deux personnes.",
    );
  }
  if (candidate.kind === "biological") {
    if (
      links.filter((l) => l.childId === child.id && l.kind === "biological")
        .length >= 2
    ) {
      fail(
        "BIOLOGICAL_PARENT_LIMIT",
        "Deux parents biologiques sont déjà renseignés pour cette personne.",
      );
    }
    if (
      exactDate(parent.birthDate) &&
      exactDate(child.birthDate) &&
      parent.birthDate >= child.birthDate
    ) {
      fail(
        "PARENT_BIRTH_ORDER",
        "Un parent biologique doit être né avant son enfant.",
      );
    }
  }
  if (reaches(child.id, parent.id, links))
    fail(
      "ANCESTRY_CYCLE",
      "Ce lien créerait une boucle dans l’arbre généalogique.",
    );
  const proposed = [...links, candidate];
  for (const union of data.unions || []) {
    if (union.familyId !== candidate.familyId || union.partnerIds?.length !== 2)
      continue;
    const [a, b] = union.partnerIds;
    if (reaches(a, b, proposed) || reaches(b, a, proposed)) {
      fail(
        "UNION_ANCESTRY",
        "Ce lien ferait de deux partenaires un ancêtre et son descendant. Vérifie les personnes sélectionnées.",
      );
    }
  }
  return true;
}

/** Explicit peer relationship: dates and parent identities never infer twins. */
export function validateTwinLink(data, candidate) {
  const personIds = candidate?.personIds;
  if (!Array.isArray(personIds) || personIds.length !== 2 || personIds[0] === personIds[1])
    fail("INVALID_TWIN_LINK", "Choisis deux personnes différentes pour ce lien de jumeaux.");
  const people = familyPeople(data, candidate.familyId);
  if (personIds.some((id) => !people.has(id)))
    fail("FAMILY_REFERENCE", "Les deux personnes doivent appartenir à cet espace familial.");
  const pair = [...personIds].sort().join("|");
  if ((data.twinLinks || []).some((link) =>
    link.familyId === candidate.familyId &&
    link.id !== candidate.id &&
    Array.isArray(link.personIds) &&
    [...link.personIds].sort().join("|") === pair,
  ))
    fail("DUPLICATE_TWIN_LINK", "Ce lien de jumeaux existe déjà.");
  return true;
}

/**
 * A supplementary presentation is a standalone relation between two direct
 * partners of the selected family root. It never creates an union or a
 * parent-child link. The presenter must have no explicitly recorded children.
 */
export function validateSupplementaryIntroduction(data, candidate) {
  const presentedPersonId = text(candidate?.presentedPersonId);
  const presenterPersonId = text(candidate?.presenterPersonId);
  if (!presentedPersonId || !presenterPersonId || presentedPersonId === presenterPersonId)
    fail("SUPPLEMENTARY_INTRODUCTION_PEOPLE", "Choisis deux partenaires différents pour cette présentation.");
  const people = familyPeople(data, candidate.familyId);
  if (!people.has(presentedPersonId) || !people.has(presenterPersonId))
    fail("FAMILY_REFERENCE", "Les deux partenaires doivent appartenir à cet espace familial.");
  const rootPersonId = text(data.rootPersonId);
  if (!rootPersonId || !people.has(rootPersonId))
    fail("SUPPLEMENTARY_INTRODUCTION_ROOT", "L’origine de l’arbre doit être définie avant cette présentation.");
  const isRootPartner = (personId) => (data.unions || []).some(union =>
    personId !== rootPersonId &&
    union.familyId === candidate.familyId &&
    union.partnerIds?.length === 2 &&
    union.partnerIds.includes(rootPersonId) &&
    union.partnerIds.includes(personId),
  );
  if (!isRootPartner(presentedPersonId) || !isRootPartner(presenterPersonId))
    fail("SUPPLEMENTARY_INTRODUCTION_ROOT_PARTNERS", "La présentation concerne uniquement deux partenaires directement liés à l’origine de l’arbre.");
  if (people.get(presentedPersonId)?.gender !== "female" || people.get(presenterPersonId)?.gender !== "female")
    fail("SUPPLEMENTARY_INTRODUCTION_GENDER", "La présentation ne concerne que les femmes partenaires du patriarche.");
  const presenterHasChildren = (data.parentLinks || []).some(link =>
    link.familyId === candidate.familyId && link.parentId === presenterPersonId,
  );
  if (presenterHasChildren)
    fail("SUPPLEMENTARY_INTRODUCER_HAS_CHILDREN", "La personne qui présente la partenaire doit actuellement n’avoir aucun enfant enregistré.");
  if ((data.supplementaryIntroductions || []).some(introduction =>
    introduction.familyId === candidate.familyId &&
    introduction.id !== candidate.id &&
    introduction.presentedPersonId === presentedPersonId,
  ))
    fail("DUPLICATE_SUPPLEMENTARY_INTRODUCTION", "Cette partenaire a déjà une personne présentatrice.");
  return true;
}

export function validateUnion(data, candidate) {
  if (
    !candidate ||
    !Array.isArray(candidate.partnerIds) ||
    candidate.partnerIds.length !== 2
  ) {
    fail("UNION_PARTNERS", "Une union doit réunir exactement deux personnes.");
  }
  if (!UNION_STATUSES.has(candidate.status))
    fail("UNION_STATUS", "Choisis un statut d’union valide.");
  if (candidate.role || candidate.introducedById || candidate.supplementNote)
    fail(
      "UNION_PRESENTATION_SEPARATE",
      "La présentation d’une partenaire se renseigne séparément de son union.",
    );
  const [a, b] = candidate.partnerIds;
  const people = familyPeople(data, candidate.familyId);
  if (!people.has(a) || !people.has(b))
    fail(
      "FAMILY_REFERENCE",
      "Les partenaires doivent appartenir à cet espace familial.",
    );
  if (a === b)
    fail("SELF_UNION", "Une union doit réunir deux personnes différentes.");
  const unions = (data.unions || []).filter(
    (u) =>
      u.familyId === candidate.familyId &&
      (!candidate.id || u.id !== candidate.id),
  );
  if (
    unions.some((u) => u.partnerIds.includes(a) && u.partnerIds.includes(b))
  ) {
    fail(
      "DUPLICATE_UNION",
      "Une union existe déjà entre ces deux personnes.",
    );
  }
  for (const key of ["startDate", "endDate"]) {
    if (text(candidate[key]) && !exactDate(candidate[key]))
      fail("INVALID_DATE", "Les dates de l’union doivent être valides.");
  }
  if (
    candidate.startDate &&
    candidate.endDate &&
    candidate.endDate < candidate.startDate
  ) {
    fail(
      "UNION_DATE_ORDER",
      "La fin de l’union ne peut pas précéder son début.",
    );
  }
  if (
    candidate.startDate &&
    [people.get(a), people.get(b)].some(
      (p) => exactDate(p.birthDate) && p.birthDate > candidate.startDate,
    )
  ) {
    fail(
      "UNION_BIRTH_ORDER",
      "L’union ne peut pas commencer avant la naissance d’un partenaire.",
    );
  }
  const links = (data.parentLinks || []).filter(
    (l) => l.familyId === candidate.familyId,
  );
  if (reaches(a, b, links) || reaches(b, a, links)) {
    fail(
      "UNION_ANCESTRY",
      "Une union ne peut pas relier un ancêtre à son descendant dans cet arbre.",
    );
  }
  return true;
}

function comparePeople(a, b) {
  const date = (a.birthDate || "9999").localeCompare(b.birthDate || "9999");
  return (
    date ||
    personName(a).localeCompare(personName(b), "fr") ||
    a.id.localeCompare(b.id)
  );
}

function componentBirthPerson(component) {
  const children = component.people.filter((person) =>
    component.childPersonIds.has(person.id),
  );
  return [...(children.length ? children : component.people)].sort(
    comparePeople,
  )[0];
}

function compareComponentsByBirth(a, b) {
  return (
    comparePeople(componentBirthPerson(a), componentBirthPerson(b)) ||
    a.id.localeCompare(b.id)
  );
}

function sortSiblingComponents(row, peopleById) {
  const groups = new Map();
  for (const component of row) {
    for (const [key, personIds] of component.siblingAnchors) {
      const person = [...personIds]
        .map((id) => peopleById.get(id))
        .filter(Boolean)
        .sort(comparePeople)[0];
      if (!person) continue;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ component, person });
    }
  }
  const prior = new Map(row.map((component, index) => [component.id, index]));
  const outgoing = new Map(row.map((component) => [component.id, new Set()]));
  const indegree = new Map(row.map((component) => [component.id, 0]));
  const reachesComponent = (start, target) => {
    const pending = [start];
    const visited = new Set();
    while (pending.length) {
      const current = pending.pop();
      if (current === target) return true;
      if (visited.has(current)) continue;
      visited.add(current);
      pending.push(...outgoing.get(current));
    }
    return false;
  };
  // Larger sibling groups take precedence if an unusual pedigree would impose
  // contradictory orders on the same partner unit.
  const orderedGroups = [...groups.entries()].sort(
    ([aKey, a], [bKey, b]) => b.length - a.length || aKey.localeCompare(bKey),
  );
  for (const [, entries] of orderedGroups) {
    if (entries.length < 2) continue;
    entries.sort(
      (a, b) =>
        comparePeople(a.person, b.person) ||
        prior.get(a.component.id) - prior.get(b.component.id),
    );
    for (let index = 1; index < entries.length; index++) {
      const before = entries[index - 1].component.id;
      const after = entries[index].component.id;
      if (
        before === after ||
        outgoing.get(before).has(after) ||
        reachesComponent(after, before)
      )
        continue;
      outgoing.get(before).add(after);
      indegree.set(after, indegree.get(after) + 1);
    }
  }
  const remaining = new Set(row.map((component) => component.id));
  const sorted = [];
  while (remaining.size) {
    const next = row
      .filter(
        (component) =>
          remaining.has(component.id) && indegree.get(component.id) === 0,
      )
      .sort((a, b) => prior.get(a.id) - prior.get(b.id))[0];
    if (!next) break;
    sorted.push(next);
    remaining.delete(next.id);
    for (const id of outgoing.get(next.id))
      indegree.set(id, indegree.get(id) - 1);
  }
  if (sorted.length === row.length) row.splice(0, row.length, ...sorted);
}

function disjointSets(ids) {
  const parent = new Map(ids.map((id) => [id, id]));
  const find = (id) => {
    let root = id;
    while (parent.get(root) !== root) root = parent.get(root);
    while (id !== root) {
      const next = parent.get(id);
      parent.set(id, root);
      id = next;
    }
    return root;
  };
  return {
    find,
    join(a, b) {
      const x = find(a);
      const y = find(b);
      if (x !== y) parent.set(y, x);
    },
  };
}

function graphComponents(people, unions, links, mergePartners) {
  const dsu = disjointSets(people.map((p) => p.id));
  if (mergePartners) for (const union of unions) dsu.join(...union.partnerIds);
  const map = new Map();
  for (const person of people) {
    const id = dsu.find(person.id);
    if (!map.has(id))
      map.set(id, {
        id,
        people: [],
        parents: new Set(),
        children: new Set(),
        childPersonIds: new Set(),
        siblingAnchors: new Map(),
        rank: 0,
        x: 0,
      });
    map.get(id).people.push(person);
  }
  let internalLink = false;
  const parentsByChildPerson = new Map();
  for (const link of links) {
    const parent = map.get(dsu.find(link.parentId));
    const child = map.get(dsu.find(link.childId));
    if (parent.id === child.id) {
      internalLink = true;
      continue;
    }
    parent.children.add(child.id);
    child.parents.add(parent.id);
    child.childPersonIds.add(link.childId);
    if (!parentsByChildPerson.has(link.childId))
      parentsByChildPerson.set(link.childId, new Set());
    parentsByChildPerson.get(link.childId).add(link.parentId);
  }
  for (const [childId, parentIds] of parentsByChildPerson) {
    const child = map.get(dsu.find(childId));
    const key = [...parentIds].sort().join("|");
    if (!child.siblingAnchors.has(key)) child.siblingAnchors.set(key, new Set());
    child.siblingAnchors.get(key).add(childId);
  }
  const indegree = new Map([...map].map(([id, c]) => [id, c.parents.size]));
  const queue = [...map.values()].filter((c) => !c.parents.size);
  const ordered = [];
  for (let i = 0; i < queue.length; i++) {
    const component = queue[i];
    ordered.push(component);
    for (const childId of component.children) {
      const child = map.get(childId);
      child.rank = Math.max(child.rank, component.rank + 1);
      indegree.set(childId, indegree.get(childId) - 1);
      if (!indegree.get(childId)) queue.push(child);
    }
  }
  return { map, ordered, cyclic: internalLink || ordered.length !== map.size };
}

/**
 * Layered genealogy layout, one card per person. A selected founder with no
 * known parents stands alone above the partner row. Each lineage person's
 * union partners occupy the next visual row, with descendants placed below
 * their recorded parent group. Logical generations remain independent of
 * these visual partner rows.
 * Pedigree collapse and cross-generation unions can prevent same-rank units;
 * the layout then falls back to individual ranks without hiding anyone.
 */
export function layoutTree(input = {}) {
  const seen = new Set();
  const people = (input.persons || [])
    .filter((p) => p?.id && !seen.has(p.id) && seen.add(p.id))
    .sort(comparePeople);
  if (!people.length) return { nodes: [], edges: [], width: 720, height: 360 };
  const byId = new Map(people.map((p) => [p.id, p]));
  const links = (input.parentLinks || []).filter(
    (l) =>
      byId.has(l.parentId) &&
      byId.has(l.childId) &&
      l.parentId !== l.childId &&
      byId.get(l.parentId).familyId === l.familyId &&
      byId.get(l.childId).familyId === l.familyId,
  );
  const unions = (input.unions || []).filter(
    (u) =>
      u.partnerIds?.length === 2 &&
      u.partnerIds[0] !== u.partnerIds[1] &&
      u.partnerIds.every(
        (id) => byId.has(id) && byId.get(id).familyId === u.familyId,
      ),
  );
  const twinLinks = (input.twinLinks || []).filter(
    (link) =>
      link.personIds?.length === 2 &&
      link.personIds[0] !== link.personIds[1] &&
      link.personIds.every(
        (id) => byId.has(id) && byId.get(id).familyId === link.familyId,
      ),
  );
  const directRootPartnerIds = new Set(
    unions
      .filter(union => union.partnerIds.includes(input.rootPersonId))
      .map(union => union.partnerIds.find(id => id !== input.rootPersonId))
      .filter(Boolean),
  );
  const legacyIntroductions = unions
    .filter(union => union.role === "supplementary" && union.partnerIds.includes(input.rootPersonId))
    .map(union => ({
      id: `legacy-${union.id}`,
      familyId: union.familyId,
      presenterPersonId: union.introducedById,
      presentedPersonId: union.partnerIds.find(id => id !== input.rootPersonId),
      unionId: union.id,
    }));
  const supplementaryIntroductions = [...legacyIntroductions, ...(input.supplementaryIntroductions || [])]
    .filter(introduction =>
      introduction.familyId &&
      byId.has(introduction.presenterPersonId) &&
      byId.has(introduction.presentedPersonId) &&
      introduction.presenterPersonId !== introduction.presentedPersonId &&
      directRootPartnerIds.has(introduction.presenterPersonId) &&
      directRootPartnerIds.has(introduction.presentedPersonId),
    )
    .map(introduction => ({
      ...introduction,
      source: introduction.presenterPersonId,
      target: introduction.presentedPersonId,
      unionId: introduction.unionId || unions.find(union =>
        union.partnerIds.includes(input.rootPersonId) &&
        union.partnerIds.includes(introduction.presentedPersonId),
      )?.id,
    }))
    .filter(introduction => introduction.unionId);
  let graph = graphComponents(people, unions, links, true);
  if (graph.cyclic) graph = graphComponents(people, unions, links, false);
  // Invalid legacy cycles should never crash the interface or hide a person.
  // API validators prevent writing them; the extra row makes repair possible.
  if (graph.cyclic) {
    const ranked = new Set(graph.ordered.map((c) => c.id));
    const repairRank =
      graph.ordered.reduce((m, c) => Math.max(m, c.rank), 0) + 1;
    for (const c of graph.map.values())
      if (!ranked.has(c.id)) {
        c.rank = repairRank;
        graph.ordered.push(c);
      }
  }
  const components = graph.map;
  const componentByPerson = new Map();
  for (const component of components.values())
    for (const person of component.people) componentByPerson.set(person.id, component);
  const siblingGroupComponents = new Map();
  for (const component of components.values()) {
    for (const key of component.siblingAnchors.keys()) {
      if (!siblingGroupComponents.has(key))
        siblingGroupComponents.set(key, new Set());
      siblingGroupComponents.get(key).add(component.id);
    }
  }
  const preferredSiblingEntry = (component) =>
    [...component.siblingAnchors.entries()].sort(
      ([aKey], [bKey]) =>
        siblingGroupComponents.get(bKey).size -
          siblingGroupComponents.get(aKey).size || aKey.localeCompare(bKey),
    )[0];
  const preferredSiblingPersonId = (component) => {
    const entry = preferredSiblingEntry(component);
    if (!entry) return "";
    return [...entry[1]]
      .map((id) => byId.get(id))
      .filter(Boolean)
      .sort(comparePeople)[0]?.id;
  };
  const root = input.rootPersonId;
  const rootComponent = root ? componentByPerson.get(root) : null;
  const rootIsTop = Boolean(rootComponent && rootComponent.rank === 0);
  const rootHasPartners = rootIsTop && unions.some((u) => u.partnerIds.includes(root));
  const lineageIds = root && byId.has(root)
    ? new Set(getLineagePersonIds({ persons: people, unions, parentLinks: links }, root, "all", false))
    : new Set();
  const parentIdsByChild = new Map();
  for (const link of links) {
    if (!parentIdsByChild.has(link.childId)) parentIdsByChild.set(link.childId, new Set());
    parentIdsByChild.get(link.childId).add(link.parentId);
  }
  const branchAnchorPersonIds = new Set(root ? [root] : []);
  const partnerIds = new Set();
  const connectedByUnion = new Set(lineageIds);
  let expandedUnionNetwork = true;
  while (expandedUnionNetwork) {
    expandedUnionNetwork = false;
    for (const union of unions) {
      if (!union.partnerIds.some(id => connectedByUnion.has(id))) continue;
      for (const id of union.partnerIds) {
        if (!connectedByUnion.has(id)) {
          connectedByUnion.add(id);
          expandedUnionNetwork = true;
        }
      }
    }
  }
  for (const id of connectedByUnion) if (!lineageIds.has(id)) partnerIds.add(id);
  const orderedUnions = [...unions].sort((a, b) => a.id.localeCompare(b.id));
  const supplementaryUnionIds = new Set(
    supplementaryIntroductions.map((introduction) => introduction.unionId),
  );
  const unionVisuals = new Map();
  for (const [index, union] of orderedUnions.entries()) {
    // The color belongs to the union itself and is unique across this tree,
    // so descendants and the legend can identify the same partner branch.
    unionVisuals.set(union.id, { slot: index });
  }
  const parentAnchorIds = (parentIds) => {
    const maternalParentIds = parentIds
      .filter((id) => byId.get(id)?.gender === "female")
      .sort();
    if (maternalParentIds.length) {
      const rootMother = maternalParentIds.find((id) => id === root);
      return [rootMother || maternalParentIds[0]];
    }
    // If the parent group has no recorded mother, keep its descent attached
    // to the selected lineage origin when present, rather than to a partner.
    if (parentIds.includes(root)) return [root];
    const lineageParentIds = parentIds.filter((id) => lineageIds.has(id)).sort();
    const inheritedLineageParent = lineageParentIds.find((id) =>
      branchAnchorPersonIds.has(id),
    );
    const inheritedBranchParent = lineageParentIds.find((id) =>
      Number.isInteger(branchSlotByPerson.get(id)),
    );
    const anchorId =
      inheritedLineageParent ||
      inheritedBranchParent ||
      lineageParentIds[0] ||
      [...parentIds].sort()[0];
    return anchorId ? [anchorId] : [];
  };
  const partnerRowPitch = (count) =>
    Math.max(
      TREE_ROW_PITCH,
      TREE_CARD_HEIGHT + 80 + Math.max(0, count - 1) * 36,
    );
  const rootPartnerPitch = rootHasPartners
    ? partnerRowPitch(rootComponent.people.length - 1)
    : TREE_ROW_PITCH;
  const branchSlotByPerson = new Map();
  const rootUnions = rootHasPartners
    ? orderedUnions.filter((union) => union.partnerIds.includes(root))
    : [];
  for (const union of rootUnions) {
    const slot = unionVisuals.get(union.id)?.slot;
    if (!Number.isInteger(slot)) continue;
    for (const personId of union.partnerIds)
      if (personId !== root) branchSlotByPerson.set(personId, slot);
  }
  for (const component of graph.ordered) {
    for (const person of component.people) {
      if (person.id === root || !lineageIds.has(person.id)) continue;
      const parentIds = [...(parentIdsByChild.get(person.id) || [])].sort();
      if (parentIds.length) branchAnchorPersonIds.add(person.id);
      const slot = parentIds
        .map((id) => branchSlotByPerson.get(id))
        .find((value) => Number.isInteger(value));
      if (Number.isInteger(slot)) branchSlotByPerson.set(person.id, slot);
    }
  }
  const verticalUnionAnchorByComponent = new Map();
  for (const component of graph.ordered) {
    if (component.people.length < 2) continue;
    const primary =
      component.people.find((person) => person.id === root) ||
      component.people.find(
        (person) =>
          branchAnchorPersonIds.has(person.id) &&
          Number.isInteger(branchSlotByPerson.get(person.id)),
      ) ||
      component.people.find((person) => branchAnchorPersonIds.has(person.id));
    if (primary) verticalUnionAnchorByComponent.set(component.id, primary.id);
  }
  // If a child has both partners recorded in a union, start that child's
  // lineage in the color of that exact union. Otherwise inherit the nearest
  // explicitly anchored parent branch, without inferring parentage from an
  // unrelated union.
  const unionSlotByParentGroup = new Map();
  for (const union of orderedUnions) {
    const key = [...union.partnerIds].sort().join("|");
    unionSlotByParentGroup.set(key, unionVisuals.get(union.id)?.slot);
  }
  for (const component of graph.ordered) {
    for (const person of component.people) {
      if (person.id === root || !lineageIds.has(person.id)) continue;
      const parentIds = [...(parentIdsByChild.get(person.id) || [])].sort();
      const matchingUnionSlot = parentIds.length === 2
        ? unionSlotByParentGroup.get(parentIds.join("|"))
        : undefined;
      if (Number.isInteger(matchingUnionSlot)) {
        branchSlotByPerson.set(person.id, matchingUnionSlot);
        continue;
      }
      const inheritedSlot = parentIds
        .map((id) => branchSlotByPerson.get(id))
        .find((slot) => Number.isInteger(slot));
      if (Number.isInteger(inheritedSlot)) branchSlotByPerson.set(person.id, inheritedSlot);
      else branchSlotByPerson.delete(person.id);
    }
  }
  const rows = new Map();
  for (const component of graph.ordered) {
    const preferredChild = preferredSiblingPersonId(component);
    component.people.sort((a, b) => {
      if (a.id === preferredChild) return -1;
      if (b.id === preferredChild) return 1;
      if (a.id === root) return -1;
      if (b.id === root) return 1;
      const aPartner = partnerIds.has(a.id);
      const bPartner = partnerIds.has(b.id);
      if (aPartner !== bPartner) return aPartner ? 1 : -1;
      const aIsChild = component.childPersonIds.has(a.id);
      const bIsChild = component.childPersonIds.has(b.id);
      if (aIsChild !== bIsChild) return aIsChild ? -1 : 1;
      return comparePeople(a, b);
    });
    component.width =
      component.people.length * TREE_CARD_WIDTH +
      (component.people.length - 1) * CARD_GAP;
    if (!rows.has(component.rank)) rows.set(component.rank, []);
    rows.get(component.rank).push(component);
  }
  const baseComponentWidths = new Map(
    graph.ordered.map((component) => [component.id, component.width]),
  );
  const childGroupsByParentComponent = new Map();
  for (const component of graph.ordered) {
    const siblingKey = preferredSiblingEntry(component)?.[0];
    if (!siblingKey) continue;
    const anchorId = parentAnchorIds(siblingKey.split("|"))[0];
    const parentComponent = componentByPerson.get(anchorId);
    if (!parentComponent || parentComponent.id === component.id) continue;
    if (!childGroupsByParentComponent.has(parentComponent.id))
      childGroupsByParentComponent.set(parentComponent.id, new Map());
    const groups = childGroupsByParentComponent.get(parentComponent.id);
    if (!groups.has(siblingKey)) groups.set(siblingKey, []);
    groups.get(siblingKey).push(component);
  }
  // Reserve horizontal room for the full descendant subtrees before placing
  // any row. This prevents a wide cousin branch from spilling into its
  // neighbour's family as later generations are added.
  for (const component of [...graph.ordered].reverse()) {
    const groups = [...(childGroupsByParentComponent.get(component.id)?.values() || [])];
    const groupWidths = groups.map((children) =>
      children.reduce((sum, child) => sum + child.width, 0) +
      Math.max(0, children.length - 1) * GROUP_GAP,
    );
    const descendantWidth =
      groupWidths.reduce((sum, width) => sum + width, 0) +
      Math.max(0, groupWidths.length - 1) * GROUP_GAP;
    component.width = Math.max(baseComponentWidths.get(component.id) || 0, descendantWidth);
  }
  const rootPartnerOffsets = new Map();
  if (rootHasPartners) {
    let rootPartners = rootComponent.people
      .filter((person) => person.id !== root)
      .map((person) => person.id);
    const rootPartnerIds = new Set(rootPartners);
    const introducedBySource = new Map();
    for (const introduction of supplementaryIntroductions) {
      if (
        !rootPartnerIds.has(introduction.source) ||
        !rootPartnerIds.has(introduction.target) ||
        introduction.source === introduction.target
      ) continue;
      if (!introducedBySource.has(introduction.source))
        introducedBySource.set(introduction.source, []);
      introducedBySource.get(introduction.source).push(introduction.target);
    }
    const originalPartnerOrder = new Map(rootPartners.map((id, index) => [id, index]));
    for (const sourceId of [...rootPartners]) {
      const targets = [...new Set(introducedBySource.get(sourceId) || [])]
        .sort((a, b) => originalPartnerOrder.get(a) - originalPartnerOrder.get(b));
      if (!targets.length) continue;
      rootPartners = rootPartners.filter((id) => !targets.includes(id));
      const sourceIndex = rootPartners.indexOf(sourceId);
      if (sourceIndex >= 0) rootPartners.splice(sourceIndex + 1, 0, ...targets);
    }
    const branchWidths = rootPartners.map((partnerId) => {
      const branches = graph.ordered.filter((component) => {
        const key = preferredSiblingEntry(component)?.[0];
        return key?.split("|").includes(root) && key.split("|").includes(partnerId);
      });
      return Math.max(
        TREE_CARD_WIDTH,
        branches.reduce((sum, component) => sum + component.width, 0) +
          Math.max(0, branches.length - 1) * GROUP_GAP,
      );
    });
    const partnerCursor = branchWidths.reduce((sum, width) => sum + width, 0) +
      Math.max(0, branchWidths.length - 1) * GROUP_GAP;
    const hasRootIntroductions = [...introducedBySource.values()].some(
      (targets) => targets.length,
    );
    let rootOffset;
    if (hasRootIntroductions) {
      // Keep each introducer beside the partner they presented. The wider
      // branch spans remain reserved below, so this only tightens the spouse
      // row and does not squeeze descendant groups together.
      const partnerStripWidth =
        rootPartners.length * TREE_CARD_WIDTH +
        Math.max(0, rootPartners.length - 1) * CARD_GAP;
      const partnerStripStart = (partnerCursor - partnerStripWidth) / 2;
      for (const [index, partnerId] of rootPartners.entries())
        rootPartnerOffsets.set(
          partnerId,
          partnerStripStart + index * (TREE_CARD_WIDTH + CARD_GAP),
        );
      rootOffset = partnerStripStart + (partnerStripWidth - TREE_CARD_WIDTH) / 2;
    } else {
      const partnerCenters = [];
      let partnerOffset = 0;
      for (const [index, partnerId] of rootPartners.entries()) {
        const offset = partnerOffset + (branchWidths[index] - TREE_CARD_WIDTH) / 2;
        rootPartnerOffsets.set(partnerId, offset);
        partnerCenters.push(offset + TREE_CARD_WIDTH / 2);
        partnerOffset += branchWidths[index] + GROUP_GAP;
      }
      rootOffset = partnerCenters.reduce((sum, value) => sum + value, 0) /
        partnerCenters.length - TREE_CARD_WIDTH / 2;
    }
    rootPartnerOffsets.set(root, rootOffset);
    rootComponent.width = Math.max(
      rootComponent.width,
      rootOffset + TREE_CARD_WIDTH,
      partnerCursor,
    );
  }
  const verticalPartnerOffsetsByComponent = new Map();
  for (const [componentId, primaryId] of verticalUnionAnchorByComponent) {
    if (rootHasPartners && componentId === rootComponent.id) continue;
    const component = components.get(componentId);
    const partnerPeople = component.people.filter(
      (person) => person.id !== primaryId,
    );
    if (!partnerPeople.length) continue;
    const partnerWidth =
      partnerPeople.length * TREE_CARD_WIDTH +
      Math.max(0, partnerPeople.length - 1) * CARD_GAP;
    const partnerStart = (component.width - partnerWidth) / 2;
    const offsets = new Map([
      [primaryId, partnerStart + (partnerWidth - TREE_CARD_WIDTH) / 2],
    ]);
    for (const [index, person] of partnerPeople.entries())
      offsets.set(person.id, partnerStart + index * (TREE_CARD_WIDTH + CARD_GAP));
    verticalPartnerOffsetsByComponent.set(componentId, offsets);
  }
  const displayYByPerson = new Map();
  for (const component of graph.ordered) {
    if (rootIsTop && component.id === rootComponent.id) {
      for (const person of component.people)
        displayYByPerson.set(
          person.id,
          person.id === root ? PADDING : PADDING + rootPartnerPitch,
        );
      continue;
    }
    const siblingKey = preferredSiblingEntry(component)?.[0];
    const parentIds = siblingKey ? siblingKey.split("|") : [];
    // A parent's union partners occupy a visible row too, even when a child
    // has only that one parent recorded. Reserve the whole parent component
    // before placing descendants so a child can never land on a partner card.
    const parentRows = parentIds.flatMap((id) => {
      const parentComponent = componentByPerson.get(id);
      return parentComponent
        ? parentComponent.people.map((person) => displayYByPerson.get(person.id))
        : [displayYByPerson.get(id)];
    }).filter(Number.isFinite);
    const fallbackRow = rootIsTop
      ? Math.max(1, component.rank + (rootHasPartners ? 1 : 0))
      : component.rank;
    const baseY = parentRows.length
      ? Math.max(...parentRows) + TREE_ROW_PITCH
      : PADDING + fallbackRow * TREE_ROW_PITCH;
    const primaryId = verticalUnionAnchorByComponent.get(component.id);
    for (const person of component.people) {
      displayYByPerson.set(
        person.id,
        primaryId
          ? person.id === primaryId
            ? baseY
            : baseY + partnerRowPitch(component.people.length - 1)
          : baseY + (partnerIds.has(person.id) ? TREE_PARTNER_OFFSET : 0),
      );
    }
  }
  const sortedRanks = [...rows.keys()].sort((a, b) => a - b);
  for (const row of rows.values())
    row.sort((a, b) =>
      a.people.some((p) => p.id === root)
        ? -1
        : b.people.some((p) => p.id === root)
          ? 1
          : compareComponentsByBirth(a, b),
    );
  const rowWidth = (row) =>
    row.reduce((sum, c) => sum + c.width, 0) +
    Math.max(0, row.length - 1) * GROUP_GAP;
  const contentWidth = Math.max(...[...rows.values()].map(rowWidth), 680);
  const centerRows = () => {
    for (const row of rows.values()) {
      let x = PADDING + (contentWidth - rowWidth(row)) / 2;
      for (const c of row) {
        c.x = x;
        x += c.width + GROUP_GAP;
      }
    }
  };
  centerRows();
  const midpoint = (c) => c.x + c.width / 2;
  const personLeft = (id) => {
    const component = componentByPerson.get(id);
    if (!component) return NaN;
    if (rootHasPartners && component.id === rootComponent.id) {
      const offset = rootPartnerOffsets.get(id);
      return Number.isFinite(offset) ? component.x + offset : NaN;
    }
    const verticalOffset = verticalPartnerOffsetsByComponent
      .get(component.id)
      ?.get(id);
    if (Number.isFinite(verticalOffset)) return component.x + verticalOffset;
    const index = component.people.findIndex((person) => person.id === id);
    return index < 0 ? NaN : component.x + index * (TREE_CARD_WIDTH + CARD_GAP);
  };
  const personMidpoint = (id) => personLeft(id) + TREE_CARD_WIDTH / 2;
  const average = (values) => values.reduce((a, b) => a + b, 0) / values.length;
  const parentGroupAnchor = (parentIds) => {
    const anchorIds = parentAnchorIds(parentIds);
    const centers = anchorIds.map(personMidpoint).filter(Number.isFinite);
    return centers.length ? average(centers) : null;
  };
  // Alternating barycentric sweeps reduce avoidable parent/child crossings.
  for (let pass = 0; pass < 4; pass++) {
    for (const [direction, ranks] of [
      ["parents", sortedRanks],
      ["children", [...sortedRanks].reverse()],
    ]) {
      for (const rank of ranks) {
        const row = rows.get(rank);
        const prior = new Map(row.map((c, i) => [c.id, i]));
        const score = (c) => {
          const neighbors = [...c[direction]]
            .map((id) => components.get(id))
            .filter(Boolean);
          return neighbors.length
            ? average(neighbors.map(midpoint))
            : midpoint(c);
        };
        row.sort(
          (a, b) => score(a) - score(b) || prior.get(a.id) - prior.get(b.id),
        );
        let x = PADDING + (contentWidth - rowWidth(row)) / 2;
        for (const c of row) {
          c.x = x;
          x += c.width + GROUP_GAP;
        }
      }
    }
  }
  // Barycentric sweeps reduce crossings, but each explicit sibling group is
  // ordered by the children's own birth dates. A partner's ancestry and every
  // descendant branch, including the selected root, are deliberately excluded
  // from these constraints.
  for (const rank of sortedRanks) {
    const row = rows.get(rank);
    // A final top-down pass keeps the members of a family together even
    // when the children of different parents have interleaved birth dates.
    const anchors = new Map(row.map(component => {
      const parents = [...component.parents].map(id => components.get(id));
      const siblingKey = preferredSiblingEntry(component)?.[0];
      const parentAnchor = siblingKey
        ? parentGroupAnchor(siblingKey.split("|"))
        : null;
      return [component.id, parentAnchor ?? (parents.length ? average(parents.map(midpoint)) : midpoint(component))];
    }));
    row.sort((a, b) => anchors.get(a.id) - anchors.get(b.id));
    sortSiblingComponents(row, byId);
    let x = PADDING + (contentWidth - rowWidth(row)) / 2;
    for (const component of row) {
      component.x = x;
      x += component.width + GROUP_GAP;
    }
  }
  // Centre each parent over the span of its children. Start with the last
  // generation so an entire branch stays aligned as the tree grows.
  for (const rank of [...sortedRanks].reverse()) {
    const row = rows.get(rank);
    let cursor = PADDING + contentWidth;
    for (let i = row.length - 1; i >= 0; i--) {
      const c = row[i];
      const children = [...c.children].map(id => components.get(id)).filter(child => child.rank > rank);
      const parents = [...c.parents].map(id => components.get(id)).filter(parent => parent.rank < rank);
      let desired = c.x;
      if (children.length) {
        const centers = children.map(midpoint);
        desired = (Math.min(...centers) + Math.max(...centers) - c.width) / 2;
      } else if (rank === sortedRanks.at(-1) && parents.length) {
        const siblingKey = preferredSiblingEntry(c)?.[0];
        const parentAnchor = siblingKey
          ? parentGroupAnchor(siblingKey.split("|"))
          : null;
        desired = (parentAnchor ?? average(parents.map(midpoint))) - c.width / 2;
      }
      c.x = Math.min(cursor - c.width, desired);
      cursor = c.x - GROUP_GAP;
    }
    cursor = PADDING;
    for (const c of row) {
      c.x = Math.max(cursor, c.x);
      cursor = c.x + c.width + GROUP_GAP;
    }
  }
  // Arrange each child group beneath its actual recorded parent group.
  // Union-connected people share a logical component, but only explicit
  // parent links define which children belong beneath each partner.
  if ((rootIsTop && rootHasPartners) || verticalUnionAnchorByComponent.size) {
    for (const rank of sortedRanks.filter((value) => value > rootComponent.rank)) {
      const row = rows.get(rank);
      const groupsByParents = new Map();
      for (const [index, component] of row.entries()) {
        const siblingKey = preferredSiblingEntry(component)?.[0];
        const parentIds = siblingKey ? siblingKey.split("|") : [];
        const parents = [...component.parents]
          .map((id) => components.get(id))
          .filter(Boolean);
        const anchor =
          parentGroupAnchor(parentIds) ??
          (parents.length ? average(parents.map(midpoint)) : midpoint(component));
        const key = siblingKey || `component:${component.id}`;
        if (!groupsByParents.has(key))
          groupsByParents.set(key, { key, anchor, prior: index, components: [] });
        groupsByParents.get(key).components.push(component);
      }
      const groups = [...groupsByParents.values()].sort(
        (a, b) => a.anchor - b.anchor || a.prior - b.prior,
      );
      let cursor = Number.NEGATIVE_INFINITY;
      for (const group of groups) {
        const width =
          group.components.reduce((sum, component) => sum + component.width, 0) +
          Math.max(0, group.components.length - 1) * GROUP_GAP;
        let x = Math.max(cursor, group.anchor - width / 2);
        for (const [index, component] of group.components.entries()) {
          component.x = x;
          x += component.width +
            (index < group.components.length - 1 ? GROUP_GAP : 0);
        }
        cursor = x + GROUP_GAP;
      }
    }
  }
  // A wide descendant group near the left edge must not be pushed away from
  // its lineage parent just to stay inside the canvas. Shift the complete
  // layout right instead so every parent-child group keeps its anchor.
  const minimumX = Math.min(...[...components.values()].map((component) => component.x));
  const layoutOffsetX = Math.max(0, PADDING - minimumX);
  if (layoutOffsetX) {
    for (const component of components.values()) component.x += layoutOffsetX;
  }
  const nodes = [];
  for (const rank of sortedRanks) {
    for (const c of rows.get(rank)) {
      c.people.forEach((person, i) =>
        nodes.push({
          id: person.id,
          personId: person.id,
          x: Math.round(personLeft(person.id)),
          y: Math.round(
            displayYByPerson.get(person.id) ??
              PADDING + rank * TREE_ROW_PITCH,
          ),
          generation: rank,
          gender: person.gender || "unspecified",
          isLineage: lineageIds.has(person.id),
          isPartner: partnerIds.has(person.id),
          unions: [],
        }),
      );
    }
  }
  // Place cards with vertically overlapping bounds into collision-free bands.
  // The main family layout groups by lineage, but partners and one-parent
  // descendants can produce different logical rows at the same visual height.
  // This final guard preserves their left-to-right order and enforces a real
  // card gap for every pair that could otherwise overlap on screen.
  const byVisualY = [...nodes].sort(
    (a, b) => a.y - b.y || a.x - b.x || a.personId.localeCompare(b.personId),
  );
  let collisionBand = [];
  let collisionBandBottom = Number.NEGATIVE_INFINITY;
  const spaceCollisionBand = () => {
    collisionBand.sort(
      (a, b) => a.x - b.x || a.y - b.y || a.personId.localeCompare(b.personId),
    );
    let right = Number.NEGATIVE_INFINITY;
    for (const node of collisionBand) {
      if (Number.isFinite(right)) node.x = Math.max(node.x, right + CARD_GAP);
      right = node.x + TREE_CARD_WIDTH;
    }
  };
  for (const node of byVisualY) {
    if (collisionBand.length && node.y >= collisionBandBottom) {
      spaceCollisionBand();
      collisionBand = [];
      collisionBandBottom = Number.NEGATIVE_INFINITY;
    }
    collisionBand.push(node);
    collisionBandBottom = Math.max(
      collisionBandBottom,
      node.y + TREE_CARD_HEIGHT,
    );
  }
  spaceCollisionBand();
  const positions = new Map(nodes.map((n) => [n.personId, n]));
  const rootPartnerNodes = rootHasPartners
    ? rootComponent.people
        .filter((person) => person.id !== root)
        .map((person) => positions.get(person.id))
        .filter(Boolean)
    : [];
  const rootX = rootIsTop ? positions.get(root).x + TREE_CARD_WIDTH / 2 : NaN;
  const rootLeftRail = rootPartnerNodes.length
    ? Math.min(...rootPartnerNodes.map((node) => node.x)) - 24
    : NaN;
  const rootRightRail = rootPartnerNodes.length
    ? Math.max(...rootPartnerNodes.map((node) => node.x + TREE_CARD_WIDTH)) + 24
    : NaN;
  const rootRailX =
    rootX - rootLeftRail <= rootRightRail - rootX ? rootLeftRail : rootRightRail;
  const rootPartnersByX = [...rootPartnerNodes].sort((a, b) => a.x - b.x);
  const displayOrderedUnions = [...unions].sort((a, b) => {
    const aNodes = a.partnerIds.map(id => positions.get(id)).filter(Boolean);
    const bNodes = b.partnerIds.map(id => positions.get(id)).filter(Boolean);
    const aTop = Math.min(...aNodes.map(node => node.y));
    const bTop = Math.min(...bNodes.map(node => node.y));
    const aLeft = Math.min(...aNodes.map(node => node.x));
    const bLeft = Math.min(...bNodes.map(node => node.x));
    const aRight = Math.max(...aNodes.map(node => node.x));
    const bRight = Math.max(...bNodes.map(node => node.x));
    return aTop - bTop || aLeft - bLeft || aRight - bRight || a.id.localeCompare(b.id);
  });
  const unionBadges = new Map();
  for (const [index, union] of displayOrderedUnions.entries()) {
    const visual = { ...unionVisuals.get(union.id), number: index + 1 };
    unionVisuals.set(union.id, visual);
    for (const personId of union.partnerIds) {
      if (!unionBadges.has(personId)) unionBadges.set(personId, []);
      unionBadges.get(personId).push({
        id: union.id,
        number: visual.number,
        slot: visual.slot,
        status: union.status,
        role: supplementaryUnionIds.has(union.id) ? "supplementary" : "primary",
        introducedById: supplementaryIntroductions.find((introduction) => introduction.unionId === union.id)?.source || "",
        introducedPartnerId:
          supplementaryIntroductions.find((introduction) => introduction.unionId === union.id)?.target || "",
      });
    }
  }
  for (const node of nodes) node.unions = unionBadges.get(node.personId) || [];
  // A shared horizontal lane means a shared parent group. Unrelated groups
  // whose spans touch need separate lanes, otherwise two families can appear
  // joined even though the underlying parent records are independent.
  const parentsByChildKind = new Map();
  const parentLinkIdsByChildKind = new Map();
  for (const link of links) {
    const key = `${link.childId}|${link.kind}`;
    if (!parentsByChildKind.has(key)) parentsByChildKind.set(key, []);
    parentsByChildKind.get(key).push(link.parentId);
    if (!parentLinkIdsByChildKind.has(key)) parentLinkIdsByChildKind.set(key, []);
    parentLinkIdsByChildKind.get(key).push(link.id);
  }
  const routeGroups = new Map();
  const groupForLink = new Map();
  for (const link of links) {
    const child = positions.get(link.childId);
    const parentIds = [
      ...parentsByChildKind.get(`${link.childId}|${link.kind}`),
    ].sort();
    const parentNodes = parentIds.map((id) => positions.get(id));
    const parentBottom = Math.max(
      ...parentNodes.map((n) => n.y + TREE_CARD_HEIGHT),
    );
    const rowKey = `${parentBottom}|${child.y}`;
    const key = `${link.familyId}|${link.kind}|${parentIds.join(",")}|${rowKey}`;
    if (!routeGroups.has(key))
      routeGroups.set(key, {
        key,
        rowKey,
        parentBottom,
        childTop: child.y,
        minX: Infinity,
        maxX: -Infinity,
        lane: 0,
      });
    const group = routeGroups.get(key);
    const xs = [...parentNodes, child].map((n) => n.x + TREE_CARD_WIDTH / 2);
    group.minX = Math.min(group.minX, ...xs);
    group.maxX = Math.max(group.maxX, ...xs);
    groupForLink.set(link.id, group);
  }
  const routeRows = new Map();
  for (const group of routeGroups.values()) {
    if (!routeRows.has(group.rowKey)) routeRows.set(group.rowKey, []);
    routeRows.get(group.rowKey).push(group);
  }
  for (const groups of routeRows.values()) {
    groups.sort(
      (a, b) =>
        a.minX - b.minX || a.maxX - b.maxX || a.key.localeCompare(b.key),
    );
    const lanes = [];
    for (const [index, group] of groups.entries()) {
      group.branch = index % 4;
      let lane = lanes.findIndex((end) => end + 16 < group.minX);
      if (index > 0 && lane === groups[index - 1].lane) {
        lane = lanes.findIndex((end, slot) => slot !== lane && end + 16 < group.minX);
      }
      if (lane < 0) lane = lanes.length;
      lanes[lane] = group.maxX;
      group.lane = lane;
    }
    for (const [index, group] of groups.entries()) {
      const gap = group.childTop - group.parentBottom;
      const start = group.parentBottom + Math.min(20, gap / 4);
      const end = group.childTop - Math.min(20, gap / 4);
      group.junctionY = Math.round(
        lanes.length === 1
          ? (start + end) / 2
          : start + (group.lane * (end - start)) / (lanes.length - 1),
      );
    }
  }
  const edges = [];
  for (const union of unions) {
    const first = positions.get(union.partnerIds[0]);
    const second = positions.get(union.partnerIds[1]);
    const [a, b] = first.x <= second.x ? [first, second] : [second, first];
    const startX = a.x + TREE_CARD_WIDTH;
    const endX = b.x;
    const ay = a.y + TREE_CARD_HEIGHT / 2;
    const by = b.y + TREE_CARD_HEIGHT / 2;
    const aCenterX = a.x + TREE_CARD_WIDTH / 2;
    const bCenterX = b.x + TREE_CARD_WIDTH / 2;
    const verticallyAligned = Math.abs(aCenterX - bCenterX) <= 1;
    const adjacent = Math.abs(a.y - b.y) <= 1 && endX - startX <= CARD_GAP + 1;
    const routeTop = Math.min(a.y, b.y) - 16;
    const rootPartnerId =
      rootHasPartners && union.partnerIds.includes(root)
        ? union.partnerIds.find((id) => id !== root)
        : "";
    let path;
    if (rootPartnerId) {
      const partner = positions.get(rootPartnerId);
      const partnerIndex = rootPartnersByX.findIndex((node) => node.personId === rootPartnerId);
      const founderBottom = positions.get(root).y + TREE_CARD_HEIGHT;
      const partnerTop = partner.y;
      const routeY =
        founderBottom +
        ((partnerIndex + 1) / (rootPartnersByX.length + 1)) *
          (partnerTop - founderBottom);
      const founderCenter = positions.get(root).x + TREE_CARD_WIDTH / 2;
      const partnerCenter = partner.x + TREE_CARD_WIDTH / 2;
      path = `M ${founderCenter} ${founderBottom} L ${founderCenter} ${routeY} L ${partnerCenter} ${routeY} L ${partnerCenter} ${partnerTop}`;
    } else if (verticallyAligned) {
      const top = a.y <= b.y ? a : b;
      const bottom = a.y <= b.y ? b : a;
      path = `M ${aCenterX} ${top.y + TREE_CARD_HEIGHT} L ${aCenterX} ${bottom.y}`;
    } else if (adjacent) path = `M ${startX} ${ay} L ${endX} ${by}`;
    else {
      path = `M ${startX} ${ay} C ${startX + 16} ${ay}, ${startX + 12} ${routeTop}, ${startX + 20} ${routeTop} L ${endX - 20} ${routeTop} C ${endX - 12} ${routeTop}, ${endX - 16} ${by}, ${endX} ${by}`;
    }
    edges.push({
      id: union.id,
      type: "union",
      source: first.personId,
      target: second.personId,
      status: union.status,
      role: supplementaryUnionIds.has(union.id) ? "supplementary" : "primary",
      introducedById: supplementaryIntroductions.find((introduction) => introduction.unionId === union.id)?.source || "",
      introducedPartnerId:
        supplementaryIntroductions.find((introduction) => introduction.unionId === union.id)?.target || "",
      ...unionVisuals.get(union.id),
      labelX: Math.round(
        rootPartnerId
          ? (positions.get(root).x + positions.get(rootPartnerId).x + TREE_CARD_WIDTH) / 2
          : (startX + endX) / 2,
      ),
      labelY: Math.round(adjacent ? (ay + by) / 2 - 13 : routeTop - 7),
      path,
    });
  }
  for (const link of links) {
    const parent = positions.get(link.parentId);
    const child = positions.get(link.childId);
    const x1 = parent.x + TREE_CARD_WIDTH / 2;
    const y1 = parent.y + TREE_CARD_HEIGHT;
    const x2 = child.x + TREE_CARD_WIDTH / 2;
    const y2 = child.y;
    const midY =
      groupForLink.get(link.id)?.junctionY ?? y1 + Math.max(24, (y2 - y1) / 2);
    const groupKey = `${link.childId}|${link.kind}`;
    const parentIds = [...new Set(parentsByChildKind.get(groupKey) || [])].sort();
    const parentLinkIds = [...(parentLinkIdsByChildKind.get(groupKey) || [])].sort();
    const anchorIds = parentAnchorIds(parentIds);
    const anchorParentId = anchorIds[0] || link.parentId;
    const representativeParentId = anchorParentId;
    const hasParentUnion =
      parentIds.length === 2 &&
      unions.some(
        (union) =>
          union.partnerIds.length === 2 &&
          parentIds.every((id) => union.partnerIds.includes(id)),
      );
    let path = "";
    if (parentIds.length === 1) {
      // A single recorded parent keeps its direct connector.
      const radius = Math.min(10, Math.abs(x2 - x1) / 2);
      const direction = x2 >= x1 ? 1 : -1;
      path =
        rootHasPartners && link.parentId === root
          ? `M ${x1} ${y1} L ${rootRailX} ${y1} L ${rootRailX} ${midY} L ${x2} ${midY} L ${x2} ${y2}`
          : x1 === x2
            ? `M ${x1} ${y1} L ${x2} ${y2}`
            : `M ${x1} ${y1} L ${x1} ${midY - radius} Q ${x1} ${midY} ${x1 + direction * radius} ${midY} L ${x2 - direction * radius} ${midY} Q ${x2} ${midY} ${x2} ${midY + radius} L ${x2} ${y2}`;
    } else if (link.parentId === representativeParentId && hasParentUnion) {
      // The recorded union already connects the two parents. Draw one child
      // descent from this branch's lineage parent instead of two parallel
      // parent-to-child paths.
      path =
        rootHasPartners && link.parentId === root
          ? `M ${x1} ${y1} L ${rootRailX} ${y1} L ${rootRailX} ${midY} L ${x2} ${midY} L ${x2} ${y2}`
          : x1 === x2
            ? `M ${x1} ${y1} L ${x2} ${y2}`
            : `M ${x1} ${y1} L ${x1} ${midY - Math.min(10, Math.abs(x2 - x1) / 2)} Q ${x1} ${midY} ${x1 + (x2 >= x1 ? 10 : -10)} ${midY} L ${x2 - (x2 >= x1 ? 10 : -10)} ${midY} Q ${x2} ${midY} ${x2} ${midY + Math.min(10, Math.abs(x2 - x1) / 2)} L ${x2} ${y2}`;
    } else if (link.parentId === representativeParentId) {
      // Without a recorded union, connect both explicit parent records to a
      // shared filiation rail and let only one stem continue to the child.
      const parentNodes = parentIds.map((id) => positions.get(id));
      const parentCenters = parentNodes.map((node) => node.x + TREE_CARD_WIDTH / 2);
      const branchX = average(
        anchorIds
          .map((id) => {
            const node = positions.get(id);
            return node ? node.x + TREE_CARD_WIDTH / 2 : Number.NaN;
          })
          .filter(Number.isFinite),
      );
      const pairSegments = parentIds.map((parentId) => {
        const parentNode = positions.get(parentId);
        const centerX = parentNode.x + TREE_CARD_WIDTH / 2;
        const bottomY = parentNode.y + TREE_CARD_HEIGHT;
        if (rootHasPartners && parentId === root)
          return `M ${centerX} ${bottomY} L ${rootRailX} ${bottomY} L ${rootRailX} ${midY} L ${centerX} ${midY}`;
        const blocked = [...positions.values()].some(
          (node) =>
            node.personId !== parentId &&
            centerX > node.x &&
            centerX < node.x + TREE_CARD_WIDTH &&
            node.y >= bottomY &&
            node.y < midY,
        );
        if (blocked) {
          const sideX =
            centerX <= branchX
              ? parentNode.x - 16
              : parentNode.x + TREE_CARD_WIDTH + 16;
          return `M ${centerX} ${bottomY} L ${sideX} ${bottomY} L ${sideX} ${midY} L ${centerX} ${midY}`;
        }
        return `M ${centerX} ${bottomY} L ${centerX} ${midY}`;
      });
      pairSegments.push(
        parentCenters.length > 1
          ? `M ${Math.min(...parentCenters)} ${midY} L ${Math.max(...parentCenters)} ${midY}`
          : `M ${parentCenters[0]} ${midY}`,
      );
      pairSegments.push(`M ${branchX} ${midY} L ${x2} ${midY} L ${x2} ${y2}`);
      path = pairSegments.join(" ");
    }
    edges.push({
      id: link.id,
      type: "parent",
      kind: link.kind,
      branch: groupForLink.get(link.id)?.branch,
      branchSlot: branchSlotByPerson.get(link.childId),
      parentIds,
      parentLinkIds,
      junctionY: groupForLink.get(link.id)?.junctionY,
      source: parent.personId,
      target: child.personId,
      path,
    });
  }
  const twinPersonIdsByPerson = new Map();
  for (const link of twinLinks) {
    const [firstId, secondId] = link.personIds;
    for (const [personId, twinPersonId] of [[firstId, secondId], [secondId, firstId]]) {
      if (!twinPersonIdsByPerson.has(personId))
        twinPersonIdsByPerson.set(personId, new Set());
      twinPersonIdsByPerson.get(personId).add(twinPersonId);
    }
  }
  for (const node of nodes)
    node.twinPersonIds = [...(twinPersonIdsByPerson.get(node.personId) || [])];
  return {
    nodes,
    edges,
    width: Math.max(720, ...nodes.map((n) => n.x + TREE_CARD_WIDTH + PADDING)),
    height: Math.max(
      360,
      ...nodes.map((n) => n.y + TREE_CARD_HEIGHT + PADDING),
    ),
  };
}

export function getGenerationCount(data) {
  const { nodes } = layoutTree(data);
  return nodes.length
    ? Math.max(...nodes.map((node) => node.generation)) + 1
    : 0;
}

const DEMO_DATE = "2026-12-18T00:00:00.000Z";
const P = "family-paternal";
const M = "family-maternal";
const demoPerson = (
  id,
  familyId,
  firstName,
  lastName,
  gender,
  birthDate,
  extras = {},
) => ({
  id,
  familyId,
  firstName,
  lastName,
  gender,
  birthDate,
  deathDate: "",
  birthPlace: "Kinshasa",
  location: "Kinshasa",
  occupation: "",
  bio: "",
  isPublic: true,
  createdAt: DEMO_DATE,
  updatedAt: DEMO_DATE,
  ...extras,
});
const demoLink = (familyId, parentId, childId, kind = "biological") => ({
  id: `${parentId}_${childId}`,
  familyId,
  parentId,
  childId,
  kind,
});
const demoUnion = (id, familyId, a, b, startDate, status = "married") => ({
  id,
  familyId,
  partnerIds: [a, b],
  status,
  startDate,
  endDate: "",
});
const portrait = (number) => `/images/portrait-${number}.webp`;

const DEMO_DATA = {
  families: [
    {
      id: P,
      name: "Famille Kambala",
      accent: "#6D5BD0",
      rootPersonId: "pat-joseph",
      publicSlug: "famille-kambala",
      isPublic: true,
      createdAt: DEMO_DATE,
      description: "Des racines profondes, des liens qui grandissent.",
      history:
        "Cette famille de démonstration raconte trois générations réunies autour de Joseph et Élisabeth. De la maison de leur jeunesse aux nouvelles villes de leurs enfants, chacun ajoute un chapitre à une histoire commune.\n\nLes repas du dimanche, les récits des aînés et les photographies transmises d’une génération à l’autre sont les premiers repères de cette mémoire. Cet espace invite chaque proche à compléter les dates, raconter un souvenir et préserver ce qui compte.\n\nTous les noms, dates et récits présentés ici sont fictifs. Remplacez-les par l’histoire de votre propre famille.",
    },
    {
      id: M,
      name: "Famille Lukusa",
      accent: "#0E8A7B",
      rootPersonId: "mat-etienne",
      publicSlug: "famille-lukusa",
      isPublic: true,
      createdAt: DEMO_DATE,
      description: "La mémoire se transmet, l’histoire continue.",
      history:
        "La famille Lukusa de démonstration commence avec Étienne et Anne. Leurs enfants et petits-enfants ont conservé le goût des retrouvailles, de la musique et des histoires racontées à plusieurs voix.\n\nSon arbre possède sa propre mémoire et ses propres membres. Les liens de parenté connus sont renseignés sans supposer de mariage ni inventer un parent absent. Une adoption illustre la possibilité de représenter plusieurs formes de filiation.\n\nLes personnes et événements de cet espace sont entièrement fictifs et indépendants de ceux de toute autre famille de la plateforme.",
    },
  ],
  persons: [
    demoPerson("pat-joseph", P, "Joseph", "Kambala", "male", "1954-05-12", {
      occupation: "Enseignant retraité",
      demoPortrait: portrait(1),
      bio: "Joseph aime transmettre les histoires de son enfance et réunir les siens autour d’une grande table. Dans cet exemple fictif, il est à l’origine de l’arbre Kambala.",
    }),
    demoPerson(
      "pat-elisabeth",
      P,
      "Élisabeth",
      "Mawete",
      "female",
      "1957-08-03",
      {
        occupation: "Couturière retraitée",
        demoPortrait: portrait(2),
        bio: "Élisabeth conserve les photographies, les recettes et les petits objets qui racontent la vie de la maison. Elle aime les jardins et les moments partagés.",
      },
    ),
    demoPerson("pat-andre", P, "André", "Kambala", "male", "1980-03-19", {
      occupation: "Architecte",
      location: "Paris",
      demoPortrait: portrait(3),
      bio: "André a gardé le goût de dessiner les maisons et les lieux de son enfance. Il partage ses souvenirs avec la génération suivante.",
    }),
    demoPerson("pat-claire", P, "Claire", "Banza", "female", "1983-07-14", {
      occupation: "Infirmière",
      location: "Paris",
      demoPortrait: portrait(4),
      bio: "Claire apporte à la famille son énergie et son amour des voyages. Elle collecte les photos de leurs retrouvailles.",
    }),
    demoPerson("pat-martine", P, "Martine", "Kambala", "female", "1984-09-27", {
      occupation: "Libraire",
      location: "Bruxelles",
      demoPortrait: portrait(5),
      bio: "Martine aime les livres, les langues et les histoires racontées aux enfants. Elle contribue à la mémoire familiale.",
    }),
    demoPerson("pat-luc", P, "Luc", "Mubenga", "male", "1981-01-21", {
      occupation: "Technicien",
      location: "Bruxelles",
      demoPortrait: portrait(6),
      bio: "Luc apprécie les rencontres familiales et joue volontiers de la guitare lorsque toute la maison se retrouve.",
    }),
    demoPerson("pat-daniel", P, "Daniel", "Kambala", "male", "1987-11-08", {
      occupation: "Entrepreneur",
      bio: "Daniel est resté proche de la maison familiale. Il organise les retrouvailles et veille à ce que chacun garde le contact.",
    }),
    demoPerson("pat-nadia", P, "Nadia", "Ilunga", "female", "1989-02-16", {
      occupation: "Enseignante",
      bio: "Nadia aime les promenades et les activités créatives. Elle a rejoint cette histoire familiale avec ses propres traditions.",
    }),
    demoPerson("pat-gabriel", P, "Gabriel", "Kambala", "male", "2001-06-05", {
      occupation: "Designer",
      location: "Paris",
      demoPortrait: portrait(7),
      bio: "Gabriel explore les archives familiales et imagine de nouvelles façons de les partager.",
    }),
    demoPerson("pat-sarah", P, "Sarah", "Kambala", "female", "2003-10-23", {
      occupation: "Étudiante",
      location: "Lyon",
      demoPortrait: portrait(8),
      bio: "Sarah aime photographier les petits moments du quotidien et recueillir les souvenirs des aînés.",
    }),
    demoPerson("pat-noe", P, "Noé", "Mubenga", "male", "2006-04-11", {
      location: "Bruxelles",
      bio: "Noé appartient à la troisième génération de cette famille fictive.",
    }),
    demoPerson("pat-ines", P, "Inès", "Mubenga", "female", "2012-12-02", {
      location: "Bruxelles",
      bio: "Inès aime entendre les anecdotes de ses grands-parents. Ce profil est fictif.",
    }),
    demoPerson("pat-elia", P, "Élia", "Kambala", "female", "2014-08-20", {
      bio: "Élia appartient à la plus jeune génération de cet arbre de démonstration.",
    }),
    demoPerson("pat-isaac", P, "Isaac", "Kambala", "male", "2018-03-09", {
      bio: "Isaac est le plus jeune membre de cet exemple fictif.",
    }),
    demoPerson("mat-etienne", M, "Étienne", "Lukusa", "male", "1948-06-16", {
      deathDate: "2021-02-09",
      occupation: "Menuisier",
      bio: "Dans cet exemple fictif, Étienne est à l’origine de l’arbre Lukusa. Ses proches se souviennent de sa patience et de son atelier.",
    }),
    demoPerson("mat-anne", M, "Anne", "Mbuyi", "female", "1951-04-03", {
      occupation: "Commerçante retraitée",
      bio: "Anne aime transmettre les recettes et les chants appris pendant son enfance.",
    }),
    demoPerson("mat-louise", M, "Louise", "Lukusa", "female", "1978-08-30", {
      occupation: "Enseignante",
      location: "Kinshasa",
      bio: "Louise est la mère de Nina. Seul le lien parental connu est renseigné dans cet exemple ; aucun conjoint n’est supposé.",
    }),
    demoPerson("mat-benoit", M, "Benoît", "Lukusa", "male", "1982-05-24", {
      occupation: "Ingénieur",
      location: "Montréal",
      bio: "Benoît conserve les messages et les photos des proches éloignés.",
    }),
    demoPerson("mat-esther", M, "Esther", "Kabeya", "female", "1984-01-17", {
      occupation: "Bibliothécaire",
      location: "Montréal",
      bio: "Esther apporte à la famille sa passion pour les récits et la musique.",
    }),
    demoPerson("mat-celeste", M, "Céleste", "Lukusa", "female", "1986-09-07", {
      occupation: "Artisane",
      bio: "Céleste est la mère de Léa et la mère adoptive de Hugo. Les deux liens sont distingués dans cet arbre fictif.",
    }),
    demoPerson("mat-nina", M, "Nina", "Lukusa", "female", "1999-07-01", {
      occupation: "Étudiante",
      location: "Dakar",
      bio: "Nina aide à recueillir les souvenirs de la famille Lukusa.",
    }),
    demoPerson("mat-samuel", M, "Samuel", "Lukusa", "male", "2007-11-12", {
      location: "Montréal",
      bio: "Samuel fait partie de la troisième génération de cette famille fictive.",
    }),
    demoPerson("mat-lea", M, "Léa", "Lukusa", "female", "2010-03-25", {
      bio: "Léa aime dessiner les maisons et les visages de sa famille. Ce profil est fictif.",
    }),
    demoPerson("mat-hugo", M, "Hugo", "Lukusa", "male", "2016-12-08", {
      bio: "Le lien de Hugo avec Céleste est explicitement enregistré comme une adoption dans cet exemple.",
    }),
  ],
  unions: [
    demoUnion(
      "pat-union-founders",
      P,
      "pat-joseph",
      "pat-elisabeth",
      "1978-07-22",
    ),
    demoUnion("pat-union-andre", P, "pat-andre", "pat-claire", "2004-06-12"),
    demoUnion("pat-union-martine", P, "pat-martine", "pat-luc", "2008-09-20"),
    demoUnion("pat-union-daniel", P, "pat-daniel", "pat-nadia", "2013-04-27"),
    {
      ...demoUnion(
        "mat-union-founders",
        M,
        "mat-etienne",
        "mat-anne",
        "1975-08-02",
        "widowed",
      ),
      endDate: "2021-02-09",
    },
    demoUnion("mat-union-benoit", M, "mat-benoit", "mat-esther", "2006-07-15"),
  ],
  parentLinks: [
    ...["pat-andre", "pat-martine", "pat-daniel"].flatMap((child) =>
      ["pat-joseph", "pat-elisabeth"].map((parent) =>
        demoLink(P, parent, child),
      ),
    ),
    ...["pat-gabriel", "pat-sarah"].flatMap((child) =>
      ["pat-andre", "pat-claire"].map((parent) => demoLink(P, parent, child)),
    ),
    ...["pat-noe", "pat-ines"].flatMap((child) =>
      ["pat-martine", "pat-luc"].map((parent) => demoLink(P, parent, child)),
    ),
    ...["pat-elia", "pat-isaac"].flatMap((child) =>
      ["pat-daniel", "pat-nadia"].map((parent) => demoLink(P, parent, child)),
    ),
    ...["mat-louise", "mat-benoit", "mat-celeste"].flatMap((child) =>
      ["mat-etienne", "mat-anne"].map((parent) => demoLink(M, parent, child)),
    ),
    demoLink(M, "mat-louise", "mat-nina"),
    demoLink(M, "mat-benoit", "mat-samuel"),
    demoLink(M, "mat-esther", "mat-samuel"),
    demoLink(M, "mat-celeste", "mat-lea"),
    demoLink(M, "mat-celeste", "mat-hugo", "adoptive"),
  ],
  // Demo twins are empty by default: the family must explicitly identify them.
  twinLinks: [],
  supplementaryIntroductions: [],
  stories: [
    {
      id: "pat-story-origins",
      familyId: P,
      title: "Là où tout a commencé",
      date: "1978-07-22",
      category: "origins",
      content:
        "Une rencontre, puis une maison ouverte aux proches. Dans cette histoire fictive, Joseph et Élisabeth commencent une nouvelle vie ensemble à Kinshasa. Au fil des années, cette maison devient le point de rendez-vous des dimanches et des grandes nouvelles.",
    },
    {
      id: "pat-story-sunday",
      familyId: P,
      title: "Les dimanches à la maison",
      date: "1995-08-13",
      category: "memory",
      content:
        "On se souvient du bruit des conversations, des enfants dans la cour et du repas qui prenait tout l’après-midi. Ce souvenir de démonstration montre comment conserver une scène de vie, même simple, pour ceux qui viendront après nous.",
    },
    {
      id: "pat-story-distance",
      familyId: P,
      title: "Des racines, plusieurs horizons",
      date: "2010-09-04",
      category: "milestone",
      content:
        "Paris, Bruxelles, Kinshasa : les adresses changent, les liens restent. Cette étape fictive raconte les premiers grands départs et la manière dont la famille garde le contact entre les retrouvailles.",
    },
    {
      id: "pat-story-reunion",
      familyId: P,
      title: "Trois générations, une même table",
      date: "2025-12-28",
      category: "memory",
      content:
        "Une photo de groupe, des histoires que l’on n’avait jamais entendues, et l’envie de tout conserver. Cette rencontre imaginaire donne naissance à un espace commun pour raconter, transmettre et se retrouver.",
    },
    {
      id: "mat-story-origins",
      familyId: M,
      title: "L’atelier et la maison",
      date: "1975-08-02",
      category: "origins",
      content:
        "Étienne fabriquait des meubles et Anne tenait une petite boutique. Dans cette histoire fictive, leur quotidien devient le premier chapitre d’une famille attachée à la patience, au travail et aux moments partagés.",
    },
    {
      id: "mat-story-tradition",
      familyId: M,
      title: "Les recettes racontent aussi",
      date: "1998-06-21",
      category: "memory",
      content:
        "Une recette écrite à la main peut porter beaucoup de souvenirs. Cet exemple invite à raconter d’où viennent les plats, les chansons et les traditions que la famille aime transmettre.",
    },
    {
      id: "mat-story-welcome",
      familyId: M,
      title: "Une nouvelle place dans l’histoire",
      date: "2019-05-18",
      category: "milestone",
      content:
        "Dans cette famille fictive, l’arrivée de Hugo ouvre un nouveau chapitre. L’adoption est représentée clairement dans l’arbre, avec la même place pour chaque enfant dans la mémoire commune.",
    },
    {
      id: "mat-story-memory",
      familyId: M,
      title: "Garder vivants les souvenirs",
      date: "2021-04-11",
      category: "memory",
      content:
        "Les proches se réunissent pour raconter Étienne : une habitude, une parole, un objet de son atelier. Ce récit de démonstration montre comment un espace familial peut préserver la mémoire des personnes disparues.",
    },
  ],
  media: [],
  users: [
    {
      id: "demo-admin",
      name: "Alex",
      email: "admin@racines.example.test",
      isPlatformAdmin: true,
    },
    {
      id: "demo-kambala",
      name: "Administratrice Kambala",
      email: "kambala@racines.example.test",
      isPlatformAdmin: false,
      familyId: P,
    },
    {
      id: "demo-lukusa",
      name: "Administrateur Lukusa",
      email: "lukusa@racines.example.test",
      isPlatformAdmin: false,
      familyId: M,
    },
  ],
  memberships: [
    {
      id: "membership-admin-kambala",
      familyId: P,
      userId: "demo-kambala",
      role: "admin",
      name: "Administratrice Kambala",
      email: "kambala@racines.example.test",
    },
    {
      id: "membership-admin-lukusa",
      familyId: M,
      userId: "demo-lukusa",
      role: "admin",
      name: "Administrateur Lukusa",
      email: "lukusa@racines.example.test",
    },
  ],
};

/** Always return independent state: demo mutations cannot modify future seeds. */
export function createDemoData() {
  return structuredClone(DEMO_DATA);
}
