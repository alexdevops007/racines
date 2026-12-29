/**
 * RACINES shared genealogy domain. No database or browser dependencies.
 * Demonstration records are fictional and are never the user's actual family.
 */
export const TREE_CARD_WIDTH = 180;
export const TREE_CARD_HEIGHT = 96;
export const TREE_ROW_PITCH = 196;
const CARD_GAP = 28;
const GROUP_GAP = 52;
const PADDING = 32;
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
export function publicTree(family, { persons, unions, parentLinks }) {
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
  return {
    family: {
      name: family.name,
      description: family.description || "",
      publicSlug: family.publicSlug,
      rootPersonId: ids.has(family.rootPersonId) ? family.rootPersonId : visible[0]?.id || "",
    },
    persons: visible,
    unions: unions
      .filter(union => union.familyId === family.id && union.partnerIds.every(id => ids.has(id)))
      .map(({ id, familyId, partnerIds, status, startDate, endDate }) =>
        ({ id, familyId, partnerIds, status, startDate, endDate })),
    parentLinks: parentLinks
      .filter(link => link.familyId === family.id && ids.has(link.parentId) && ids.has(link.childId))
      .map(({ id, familyId, parentId, childId, kind }) =>
        ({ id, familyId, parentId, childId, kind })),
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
    parentsByChildPerson.get(link.childId).add(parent.id);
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
 * Layered genealogy layout, one card per person. Partners form same-rank units.
 * Pedigree collapse and unusual cross-generation unions can prevent same-rank
 * units. In that case the layout falls back to individual ranks, preserving all
 * people and drawing the union between its actual ranks instead of hiding data.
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
  const siblingGroupComponents = new Map();
  for (const component of components.values()) {
    for (const key of component.siblingAnchors.keys()) {
      if (!siblingGroupComponents.has(key))
        siblingGroupComponents.set(key, new Set());
      siblingGroupComponents.get(key).add(component.id);
    }
  }
  const preferredSiblingPersonId = (component) => {
    const entry = [...component.siblingAnchors.entries()].sort(
      ([aKey], [bKey]) =>
        siblingGroupComponents.get(bKey).size -
          siblingGroupComponents.get(aKey).size || aKey.localeCompare(bKey),
    )[0];
    if (!entry) return "";
    return [...entry[1]]
      .map((id) => byId.get(id))
      .filter(Boolean)
      .sort(comparePeople)[0]?.id;
  };
  const root = input.rootPersonId;
  const rows = new Map();
  for (const component of graph.ordered) {
    const preferredChild = preferredSiblingPersonId(component);
    component.people.sort((a, b) => {
      if (a.id === preferredChild) return -1;
      if (b.id === preferredChild) return 1;
      if (a.id === root) return -1;
      if (b.id === root) return 1;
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
  const average = (values) => values.reduce((a, b) => a + b, 0) / values.length;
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
      return [component.id, parents.length ? average(parents.map(midpoint)) : midpoint(component)];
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
        desired = average(parents.map(midpoint)) - c.width / 2;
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
  const nodes = [];
  for (const rank of sortedRanks) {
    for (const c of rows.get(rank)) {
      c.people.forEach((person, i) =>
        nodes.push({
          id: person.id,
          personId: person.id,
          x: Math.round(c.x + i * (TREE_CARD_WIDTH + CARD_GAP)),
          y: PADDING + rank * TREE_ROW_PITCH,
          generation: rank,
        }),
      );
    }
  }
  const positions = new Map(nodes.map((n) => [n.personId, n]));
  // A shared horizontal lane means a shared parent group. Unrelated groups
  // whose spans touch need separate lanes, otherwise two families can appear
  // joined even though the underlying parent records are independent.
  const parentsByChildKind = new Map();
  for (const link of links) {
    const key = `${link.childId}|${link.kind}`;
    if (!parentsByChildKind.has(key)) parentsByChildKind.set(key, []);
    parentsByChildKind.get(key).push(link.parentId);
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
    const adjacent = a.y === b.y && endX - startX <= CARD_GAP + 1;
    let path;
    if (adjacent) path = `M ${startX} ${ay} L ${endX} ${by}`;
    else {
      const top = Math.min(a.y, b.y) - 16;
      path = `M ${startX} ${ay} C ${startX + 16} ${ay}, ${startX + 12} ${top}, ${startX + 20} ${top} L ${endX - 20} ${top} C ${endX - 12} ${top}, ${endX - 16} ${by}, ${endX} ${by}`;
    }
    edges.push({
      id: union.id,
      type: "union",
      source: first.personId,
      target: second.personId,
      status: union.status,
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
    // Shared intermediate level produces a recognisable sibling branch.
    const radius = Math.min(10, Math.abs(x2 - x1) / 2);
    const direction = x2 >= x1 ? 1 : -1;
    const path =
      x1 === x2
        ? `M ${x1} ${y1} L ${x2} ${y2}`
        : `M ${x1} ${y1} L ${x1} ${midY - radius} Q ${x1} ${midY} ${x1 + direction * radius} ${midY} L ${x2 - direction * radius} ${midY} Q ${x2} ${midY} ${x2} ${midY + radius} L ${x2} ${y2}`;
    edges.push({
      id: link.id,
      type: "parent",
      kind: link.kind,
      branch: groupForLink.get(link.id)?.branch,
      source: parent.personId,
      target: child.personId,
      path,
    });
  }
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
