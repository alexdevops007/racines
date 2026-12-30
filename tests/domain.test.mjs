import test from "node:test";
import assert from "node:assert/strict";
import {
  createDemoData,
  layoutTree,
  getGenerationCount,
  validateParentLink,
  validateUnion,
  validatePersonDates,
  personName,
  getInitials,
  lifeDates,
  getFamilyMemberStats,
  getLineagePersonIds,
  localeFromPath,
  localePath,
  pathWithoutLocale,
  validateTwinLink,
  validateSupplementaryIntroduction,
  publicTree,
  TREE_CARD_WIDTH,
  TREE_CARD_HEIGHT,
  TREE_ROW_PITCH,
} from "../packages/domain/index.js";

const p = (id, familyId = "a", birthDate = "") => ({
  id,
  familyId,
  firstName: id,
  lastName: "Test",
  birthDate,
});
const link = (parentId, childId, kind = "biological", familyId = "a") => ({
  id: `${parentId}-${childId}`,
  familyId,
  parentId,
  childId,
  kind,
});
const union = (a, b, extras = {}) => ({
  id: `${a}-${b}`,
  familyId: "a",
  partnerIds: [a, b],
  status: "married",
  startDate: "",
  endDate: "",
  ...extras,
});
const rejects = (fn, code) => assert.throws(fn, (error) => error.code === code);
const assertCardsHaveClearance = (nodes, minimumGap = 72) => {
  for (const [index, node] of nodes.entries()) {
    for (const other of nodes.slice(index + 1)) {
      const verticalOverlap =
        node.y < other.y + TREE_CARD_HEIGHT &&
        node.y + TREE_CARD_HEIGHT > other.y;
      if (!verticalOverlap) continue;
      const horizontalClearance =
        node.x + TREE_CARD_WIDTH + minimumGap <= other.x ||
        other.x + TREE_CARD_WIDTH + minimumGap <= node.x;
      assert.equal(
        horizontalClearance,
        true,
        `${node.personId} and ${other.personId} overlap or touch in the same visual row`,
      );
    }
  }
};

test("locale URLs keep private, public and invitation routes canonical", () => {
  assert.equal(localeFromPath("/en/public/famille-kambala"), "en");
  assert.equal(localeFromPath("/public/famille-kambala"), null);
  assert.equal(localePath("/", "fr"), "/fr");
  assert.equal(
    localePath("/fr/public/famille-kambala?invitation=token#tree", "ln"),
    "/ln/public/famille-kambala?invitation=token#tree",
  );
  assert.equal(pathWithoutLocale("/en/public/famille-kambala"), "/public/famille-kambala");
});

test("fixture data is fictional, independent per call and family-scoped", () => {
  const demo = createDemoData();
  assert.equal(demo.families.length, 2);
  assert.equal(
    demo.persons.filter((person) => person.familyId === "family-paternal")
      .length,
    14,
  );
  assert.equal(
    demo.persons.filter((person) => person.familyId === "family-maternal")
      .length,
    10,
  );
  for (const family of demo.families) assert.match(family.history, /fictif/);
  for (const relation of demo.parentLinks) {
    assert.equal(
      demo.persons.find((person) => person.id === relation.parentId).familyId,
      relation.familyId,
    );
    assert.equal(
      demo.persons.find((person) => person.id === relation.childId).familyId,
      relation.familyId,
    );
    validateParentLink(demo, relation);
  }
  for (const relationship of demo.unions) validateUnion(demo, relationship);
  demo.persons[0].firstName = "CHANGED";
  assert.equal(createDemoData().persons[0].firstName, "Joseph");
});

test("parentage refuses cross-family references even with a known person id", () => {
  const data = { persons: [p("parent"), p("foreign", "b")], parentLinks: [] };
  rejects(
    () => validateParentLink(data, link("parent", "foreign")),
    "FAMILY_REFERENCE",
  );
});

test("parentage refuses self-links and transitive cycles", () => {
  const data = {
    persons: [p("a"), p("b"), p("c")],
    parentLinks: [link("a", "b"), link("b", "c")],
  };
  rejects(() => validateParentLink(data, link("a", "a")), "SELF_PARENT");
  rejects(() => validateParentLink(data, link("c", "a")), "ANCESTRY_CYCLE");
});

test("biological parent limit does not prevent an explicit adoptive parent", () => {
  const data = {
    persons: [p("a"), p("b"), p("c"), p("child")],
    parentLinks: [link("a", "child"), link("b", "child")],
  };
  rejects(
    () => validateParentLink(data, link("c", "child")),
    "BIOLOGICAL_PARENT_LIMIT",
  );
  assert.equal(validateParentLink(data, link("c", "child", "adoptive")), true);
});

test("one known parent and a child outside a union are valid", () => {
  const data = {
    persons: [p("parent"), p("child")],
    parentLinks: [],
    unions: [],
  };
  assert.equal(validateParentLink(data, link("parent", "child")), true);
  data.parentLinks.push(link("parent", "child"));
  const layout = layoutTree(data);
  assert.equal(layout.nodes.length, 2);
  assert.equal(layout.edges.length, 1);
  assert.equal(layout.nodes.find((node) => node.id === "child").generation, 1);
});

test("twins require an explicit link even with matching birth dates and different mothers", () => {
  const data = {
    persons: [
      p("father"),
      p("mother-a"),
      p("mother-b"),
      p("child-a", "a", "2000-01-01"),
      p("child-b", "a", "2000-01-01"),
    ],
    unions: [],
    parentLinks: [
      link("father", "child-a"),
      link("mother-a", "child-a"),
      link("father", "child-b"),
      link("mother-b", "child-b"),
    ],
    twinLinks: [],
  };
  const unmarked = layoutTree(data);
  assert.deepEqual(unmarked.nodes.find((node) => node.id === "child-a").twinPersonIds, []);
  assert.deepEqual(unmarked.nodes.find((node) => node.id === "child-b").twinPersonIds, []);

  const twinLink = { id: "twin-link", familyId: "a", personIds: ["child-a", "child-b"] };
  assert.equal(validateTwinLink(data, twinLink), true);
  data.twinLinks.push(twinLink);
  const marked = layoutTree(data);
  assert.deepEqual(marked.nodes.find((node) => node.id === "child-a").twinPersonIds, ["child-b"]);
  assert.deepEqual(marked.nodes.find((node) => node.id === "child-b").twinPersonIds, ["child-a"]);
  assert.deepEqual(marked.edges, unmarked.edges);
  assert.deepEqual(
    marked.nodes.map(({ personId, x, y }) => [personId, x, y]),
    unmarked.nodes.map(({ personId, x, y }) => [personId, x, y]),
  );
  assert.equal(marked.edges.filter((edge) => edge.type === "parent").length, 4);
  rejects(
    () => validateTwinLink(data, { ...twinLink, id: "duplicate", personIds: ["child-b", "child-a"] }),
    "DUPLICATE_TWIN_LINK",
  );
  rejects(
    () => validateTwinLink(data, { ...twinLink, personIds: ["child-a", "child-a"] }),
    "INVALID_TWIN_LINK",
  );
  rejects(
    () => validateTwinLink(data, { ...twinLink, personIds: ["child-a", "foreign"] }),
    "FAMILY_REFERENCE",
  );
});

test("lineage search follows explicit parentage without crossing families", () => {
  const data = {
    persons: [
      p("grandparent"),
      p("parent"),
      p("focus"),
      p("child"),
      p("partner"),
      p("collateral"),
      p("foreign", "b"),
    ],
    parentLinks: [
      link("grandparent", "parent"),
      link("parent", "focus"),
      link("parent", "collateral"),
      link("focus", "child"),
      link("foreign", "child", "biological", "b"),
    ],
    unions: [union("focus", "partner")],
  };
  assert.deepEqual(
    getLineagePersonIds(data, "focus", "ancestors", false),
    ["grandparent", "parent", "focus"],
  );
  assert.deepEqual(
    getLineagePersonIds(data, "focus", "descendants"),
    ["focus", "child", "partner"],
  );
  assert.deepEqual(getLineagePersonIds(data, "missing"), []);
  assert.equal(getLineagePersonIds(data, "focus").includes("collateral"), false);
  assert.equal(getLineagePersonIds(data, "focus").includes("foreign"), false);
});

test("biological dates, real calendar dates and lifespan order are checked", () => {
  const data = {
    persons: [p("parent", "a", "2005-01-01"), p("child", "a", "2001-01-01")],
    parentLinks: [],
  };
  rejects(
    () => validateParentLink(data, link("parent", "child")),
    "PARENT_BIRTH_ORDER",
  );
  rejects(
    () => validatePersonDates({ birthDate: "2025-02-29" }),
    "INVALID_DATE",
  );
  rejects(
    () =>
      validatePersonDates({ birthDate: "1980-01-01", deathDate: "1979-01-01" }),
    "INVALID_LIFE_DATES",
  );
  assert.equal(validatePersonDates({ birthDate: "2024-02-29" }), true);
});

test("a parental role cannot silently duplicate another role for the same pair", () => {
  const data = {
    persons: [p("parent"), p("child")],
    parentLinks: [link("parent", "child")],
  };
  rejects(
    () =>
      validateParentLink(data, {
        ...link("parent", "child", "guardian"),
        id: "new-id",
      }),
    "DUPLICATE_PARENT",
  );
  assert.equal(validateParentLink(data, data.parentLinks[0]), true);
});

test("unions permit multiple partners over time but reject duplicate pair and ancestors", () => {
  const data = {
    persons: [p("a"), p("b"), p("c"), p("child")],
    parentLinks: [link("a", "child")],
    unions: [union("a", "b", { status: "divorced" })],
  };
  assert.equal(validateUnion(data, union("a", "c")), true);
  rejects(
    () => validateUnion(data, { ...union("a", "b"), id: "new-id" }),
    "DUPLICATE_UNION",
  );
  rejects(() => validateUnion(data, union("a", "child")), "UNION_ANCESTRY");
  rejects(
    () =>
      validateUnion(
        data,
        union("b", "c", { startDate: "2024-02-01", endDate: "2023-02-01" }),
      ),
    "UNION_DATE_ORDER",
  );
});

test("legacy supplementary union markers stay readable but cannot be written as unions", () => {
  const data = {
    rootPersonId: "husband",
    persons: [
      { ...p("wife", "a", "1950-01-01"), gender: "female" },
      { ...p("wife-two", "a", "1952-01-01"), gender: "female" },
      { ...p("husband", "a", "1948-01-01"), gender: "male" },
      { ...p("supplement", "a", "1954-01-01"), gender: "female" },
      { ...p("supplement-two", "a", "1956-01-01"), gender: "female" },
      p("child", "a", "1980-01-01"),
      p("child-two", "a", "1982-01-01"),
      p("unrelated"),
    ],
    unions: [union("wife", "husband"), union("wife-two", "husband")],
    parentLinks: [
      link("supplement", "child"),
      link("husband", "child"),
      link("supplement-two", "child-two"),
      link("husband", "child-two"),
    ],
  };
  const supplementary = union("husband", "supplement", {
    role: "supplementary",
    introducedById: "wife",
    supplementNote: "Présentée par la première épouse.",
  });
  rejects(() => validateUnion(data, supplementary), "UNION_PRESENTATION_SEPARATE");
  rejects(
    () => validateUnion(data, { ...union("husband", "supplement"), introducedById: "wife" }),
    "UNION_PRESENTATION_SEPARATE",
  );
  rejects(
    () => validateUnion(data, union("child", "wife-two", {
      role: "supplementary",
      introducedById: "wife",
    })),
    "UNION_PRESENTATION_SEPARATE",
  );
  const secondSupplementary = union("husband", "supplement-two", {
    role: "supplementary",
    introducedById: "wife-two",
  });
  rejects(() => validateUnion(data, secondSupplementary), "UNION_PRESENTATION_SEPARATE");

  const result = layoutTree({
    ...data,
    unions: [...data.unions, supplementary, secondSupplementary],
    rootPersonId: "husband",
  });
  const nodes = new Map(result.nodes.map(node => [node.personId, node]));
  const parentEdges = result.edges.filter(edge => edge.type === "parent");
  assert.deepEqual(
    parentEdges.map(edge => edge.source).sort(),
    ["husband", "husband", "supplement", "supplement-two"],
  );
  assert.equal(nodes.get("wife").generation, nodes.get("husband").generation);
  assert.equal(nodes.get("husband").generation, nodes.get("supplement").generation);
  assert.equal(nodes.get("child").generation, nodes.get("wife").generation + 1);
  assert.equal(nodes.get("wife").y, nodes.get("supplement").y);
  assert.equal(nodes.get("wife-two").y, nodes.get("supplement-two").y);
  assert.equal(
    Math.abs(nodes.get("wife").x - nodes.get("supplement").x),
    TREE_CARD_WIDTH + 72,
  );
  assert.equal(
    Math.abs(nodes.get("wife-two").x - nodes.get("supplement-two").x),
    TREE_CARD_WIDTH + 72,
  );
  assert.equal(nodes.get("child").y - nodes.get("wife").y, TREE_ROW_PITCH);
  assert.ok(nodes.get("husband").y < nodes.get("wife").y);
  assert.equal(nodes.get("husband").isLineage, true);
  assert.equal(nodes.get("wife").isPartner, true);
  assert.equal(nodes.get("supplement").isPartner, true);
  assert.deepEqual(nodes.get("husband").unions.map(item => item.number), [1, 2, 3, 4]);
  const unions = result.edges.filter(edge => edge.type === "union");
  assert.equal(new Set(unions.map(edge => edge.slot)).size, 4);
  assert.equal(unions.find(edge => edge.source === "wife" || edge.target === "wife").number, 1);
  assert.ok(unions.some(edge => edge.role === "supplementary" && edge.introducedById === "wife"));
  const introductions = unions.filter(edge => edge.role === "supplementary");
  assert.deepEqual(
    introductions.map(edge => [edge.introducedById, edge.introducedPartnerId]).sort(),
    [["wife", "supplement"], ["wife-two", "supplement-two"]],
  );
  assert.ok(nodes.get("supplement").unions.some(item =>
    item.role === "supplementary" &&
    item.introducedById === "wife" &&
    item.introducedPartnerId === "supplement",
  ));
  assert.ok(nodes.get("supplement-two").unions.some(item =>
    item.role === "supplementary" &&
    item.introducedById === "wife-two" &&
    item.introducedPartnerId === "supplement-two",
  ));

  const descendantSupplement = union("child", "descendant-partner", {
    role: "supplementary",
    introducedById: "wife",
  });
  const descendantLayout = layoutTree({
    ...data,
    persons: [...data.persons, p("descendant-partner")],
    unions: [...data.unions, supplementary, secondSupplementary, descendantSupplement],
    rootPersonId: "husband",
  });
  const descendantEdge = descendantLayout.edges.find(edge => edge.id === descendantSupplement.id);
  assert.equal(descendantEdge.role, "primary");
  assert.equal(descendantEdge.introducedById, "");
});

test("a supplementary introduction is an independent root-partner link with a childless presenter", () => {
  const data = {
    rootPersonId: "founder",
    persons: [
      { ...p("founder"), gender: "male" },
      { ...p("presenter-a"), gender: "female" },
      { ...p("presenter-b"), gender: "female" },
      { ...p("presented"), gender: "female" },
      { ...p("male-partner"), gender: "male" },
      p("child"),
      p("unrelated"),
    ],
    unions: [
      union("founder", "presenter-a"),
      union("founder", "presenter-b"),
      union("founder", "presented"),
      union("founder", "male-partner"),
    ],
    parentLinks: [link("presented", "child")],
    supplementaryIntroductions: [],
  };
  const introduction = {
    id: "presentation-a",
    familyId: "a",
    presenterPersonId: "presenter-a",
    presentedPersonId: "presented",
  };
  assert.equal(validateSupplementaryIntroduction(data, introduction), true);
  assert.deepEqual(data.parentLinks.map(item => item.parentId), ["presented"]);
  assert.equal(data.unions.length, 4);

  rejects(
    () => validateSupplementaryIntroduction(data, { ...introduction, presenterPersonId: "presenter-b", presentedPersonId: "unrelated" }),
    "SUPPLEMENTARY_INTRODUCTION_ROOT_PARTNERS",
  );
  rejects(
    () => validateSupplementaryIntroduction(data, { ...introduction, presenterPersonId: "founder" }),
    "SUPPLEMENTARY_INTRODUCTION_ROOT_PARTNERS",
  );
  rejects(
    () => validateSupplementaryIntroduction(data, { ...introduction, presenterPersonId: "male-partner" }),
    "SUPPLEMENTARY_INTRODUCTION_GENDER",
  );
  rejects(
    () => validateSupplementaryIntroduction(data, { ...introduction, presenterPersonId: "presented" }),
    "SUPPLEMENTARY_INTRODUCTION_PEOPLE",
  );
  rejects(
    () => validateSupplementaryIntroduction(data, { ...introduction, familyId: "b" }),
    "FAMILY_REFERENCE",
  );
  data.supplementaryIntroductions.push(introduction);
  rejects(
    () => validateSupplementaryIntroduction(data, { ...introduction, id: "duplicate", presenterPersonId: "presenter-b" }),
    "DUPLICATE_SUPPLEMENTARY_INTRODUCTION",
  );

  const result = layoutTree({ ...data, rootPersonId: "founder" });
  const nodes = new Map(result.nodes.map(node => [node.personId, node]));
  assert.equal(nodes.get("presented").isPartner, true);
  assert.equal(nodes.get("presenter-a").isPartner, true);
  assert.equal(nodes.get("presented").unions[0].role, "supplementary");
  assert.equal(nodes.get("presented").unions[0].introducedById, "presenter-a");
  assert.equal(
    Math.abs(nodes.get("presenter-a").x - nodes.get("presented").x),
    TREE_CARD_WIDTH + 72,
  );
  assert.equal(result.edges.filter(edge => edge.type === "union").length, 4);
  assert.equal(result.edges.filter(edge => edge.type === "parent").length, 1);
});

test("public trees expose a presentation only when both root partners are published", () => {
  const family = { id: "a", name: "Famille", isPublic: true, publicSlug: "famille", rootPersonId: "founder" };
  const persons = [
    { ...p("founder"), isPublic: true },
    { ...p("presenter"), isPublic: true },
    { ...p("presented"), isPublic: false },
  ];
  const data = {
    persons,
    unions: [union("founder", "presenter"), union("founder", "presented")],
    parentLinks: [],
    supplementaryIntroductions: [{ id: "presentation", familyId: "a", presenterPersonId: "presenter", presentedPersonId: "presented" }],
  };
  assert.deepEqual(publicTree(family, data).supplementaryIntroductions, []);
  persons[2].isPublic = true;
  assert.deepEqual(publicTree(family, data).supplementaryIntroductions, data.supplementaryIntroductions);
});

test("the family origin is alone above partners and all descendant branches stay with their lineage parent", () => {
  const persons = [
    { ...p("founder"), gender: "male" },
    { ...p("partner-a"), gender: "female" },
    { ...p("partner-b"), gender: "female" },
    p("child-a", "a", "1980-01-01"),
    p("child-b", "a", "1985-01-01"),
    p("grandchild", "a", "2010-01-01"),
    p("child-a-partner", "a", "1981-01-01"),
    p("grandchild-partner", "a", "2011-01-01"),
    p("great-grandchild", "a", "2015-01-01"),
  ];
  const parentLinks = [
    link("founder", "child-a"),
    link("partner-a", "child-a"),
    link("founder", "child-b"),
    link("partner-b", "child-b"),
    link("child-a", "grandchild"),
    link("child-a-partner", "grandchild"),
    link("grandchild", "great-grandchild"),
    link("grandchild-partner", "great-grandchild"),
  ];
  const unions = [
    union("founder", "partner-a"),
    union("founder", "partner-b"),
    union("child-a", "child-a-partner"),
    union("grandchild", "grandchild-partner"),
  ];
  const result = layoutTree({ persons, parentLinks, unions, rootPersonId: "founder" });
  const nodes = new Map(result.nodes.map((node) => [node.personId, node]));
  const center = (id) => nodes.get(id).x + TREE_CARD_WIDTH / 2;
  assert.equal(nodes.get("founder").y, Math.min(...result.nodes.map((node) => node.y)));
  assert.ok(result.nodes.filter((node) => node.personId !== "founder").every((node) => node.y > nodes.get("founder").y));
  assert.equal(nodes.get("partner-a").y, nodes.get("founder").y + TREE_ROW_PITCH);
  assert.equal(nodes.get("partner-b").y, nodes.get("partner-a").y);
  assert.equal(nodes.get("child-a").y, nodes.get("partner-a").y + TREE_ROW_PITCH);
  assert.equal(
    nodes.get("child-a-partner").y,
    nodes.get("child-a").y + TREE_ROW_PITCH,
  );
  assert.equal(nodes.get("child-b").y, nodes.get("child-a").y);
  assert.equal(
    nodes.get("grandchild").y,
    nodes.get("child-a-partner").y + TREE_ROW_PITCH,
  );
  assert.equal(
    nodes.get("grandchild-partner").y,
    nodes.get("grandchild").y + TREE_ROW_PITCH,
  );
  assert.equal(
    nodes.get("great-grandchild").y,
    nodes.get("grandchild-partner").y + TREE_ROW_PITCH,
  );
  assert.ok(center("child-a") < center("child-b"));
  assert.equal(
    (center("grandchild") + center("grandchild-partner")) / 2,
    center("child-a"),
  );
  assert.equal(center("great-grandchild"), center("grandchild"));
  assert.equal(
    (center("child-a") + center("child-a-partner")) / 2,
    center("partner-a"),
  );
  assert.equal(center("child-b"), center("partner-b"));
  assert.deepEqual(
    result.edges.filter((edge) => edge.type === "parent" && edge.target === "child-a").map((edge) => edge.source).sort(),
    ["founder", "partner-a"],
  );
  const childAEdges = result.edges.filter(
    (edge) => edge.type === "parent" && edge.target === "child-a",
  );
  assert.equal(childAEdges.filter((edge) => edge.path).length, 1);
  assert.deepEqual(childAEdges[0].parentIds, ["founder", "partner-a"]);
  assert.deepEqual(childAEdges[0].parentLinkIds, ["founder-child-a", "partner-a-child-a"]);
  assert.deepEqual(
    result.edges.filter((edge) => edge.type === "parent" && edge.target === "child-b").map((edge) => edge.source).sort(),
    ["founder", "partner-b"],
  );
  const branchA = result.edges.find(
    (edge) => edge.type === "union" && edge.source === "founder" && edge.target === "partner-a",
  ).slot;
  const branchB = result.edges.find(
    (edge) => edge.type === "union" && edge.source === "founder" && edge.target === "partner-b",
  ).slot;
  const childAUnion = result.edges.find(
    (edge) => edge.type === "union" && edge.source === "child-a",
  );
  const grandchildUnion = result.edges.find(
    (edge) => edge.type === "union" && edge.source === "grandchild",
  );
  assert.notEqual(branchA, branchB);
  assert.ok(
    result.edges
      .filter((edge) => edge.type === "parent" && edge.target === "child-a")
      .every((edge) => edge.branchSlot === branchA),
  );
  assert.ok(
    result.edges
      .filter((edge) => edge.type === "parent" && edge.target === "grandchild")
      .every((edge) => edge.branchSlot === childAUnion.slot),
  );
  assert.ok(
    result.edges
      .filter((edge) => edge.type === "parent" && edge.target === "great-grandchild")
      .every((edge) => edge.branchSlot === grandchildUnion.slot),
  );
  assert.notEqual(childAUnion.slot, branchA);
  assert.notEqual(grandchildUnion.slot, childAUnion.slot);
  assert.equal(
    new Set(result.edges.filter((edge) => edge.type === "union").map((edge) => edge.slot)).size,
    result.edges.filter((edge) => edge.type === "union").length,
  );
  for (const [index, node] of result.nodes.entries()) {
    for (const other of result.nodes.slice(index + 1)) {
      const overlaps =
        node.x < other.x + TREE_CARD_WIDTH &&
        node.x + TREE_CARD_WIDTH > other.x &&
        node.y < other.y + TREE_CARD_HEIGHT &&
        node.y + TREE_CARD_HEIGHT > other.y;
      assert.equal(overlaps, false, `${node.personId} overlaps ${other.personId}`);
    }
  }
});

test("two recorded parents without an union share one visual filiation connector", () => {
  const result = layoutTree({
    persons: [p("parent-a"), p("parent-b"), p("child", "a", "2000-01-01")],
    parentLinks: [link("parent-a", "child"), link("parent-b", "child")],
    rootPersonId: "parent-a",
  });
  const parentEdges = result.edges.filter(
    (edge) => edge.type === "parent" && edge.target === "child",
  );
  assert.equal(parentEdges.length, 2);
  assert.equal(parentEdges.filter((edge) => edge.path).length, 1);
  assert.ok(parentEdges.find((edge) => edge.source === "parent-a").path);
  assert.equal(parentEdges.find((edge) => edge.source === "parent-b").path, "");
  assert.deepEqual(parentEdges[0].parentIds, ["parent-a", "parent-b"]);
  assert.deepEqual(parentEdges[0].parentLinkIds, ["parent-a-child", "parent-b-child"]);
  assert.equal(result.edges.filter((edge) => edge.type === "union").length, 0);
});

test("without a recorded mother, the child descent uses the lineage parent and keeps the branch color", () => {
  const result = layoutTree({
    persons: [p("lineage-parent"), p("other-parent"), p("child", "a", "2000-01-01")],
    unions: [union("lineage-parent", "other-parent")],
    parentLinks: [
      link("lineage-parent", "child"),
      link("other-parent", "child"),
    ],
    rootPersonId: "lineage-parent",
  });
  const parentEdges = result.edges.filter(
    (edge) => edge.type === "parent" && edge.target === "child",
  );
  const unionEdge = result.edges.find((edge) => edge.type === "union");
  assert.ok(parentEdges.find((edge) => edge.source === "lineage-parent").path);
  assert.equal(parentEdges.find((edge) => edge.source === "other-parent").path, "");
  assert.equal(parentEdges[0].branchSlot, unionEdge.slot);
});

test("lineages without an explicit partner union keep the neutral filiation color", () => {
  const result = layoutTree({
    persons: [
      p("origin"),
      p("child-a", "a", "1980-01-01"),
      p("child-b", "a", "1982-01-01"),
      p("grandchild-a", "a", "2005-01-01"),
      p("grandchild-b", "a", "2007-01-01"),
    ],
    unions: [],
    parentLinks: [
      link("origin", "child-a"),
      link("origin", "child-b"),
      link("child-a", "grandchild-a"),
      link("child-b", "grandchild-b"),
    ],
    rootPersonId: "origin",
  });
  const branchSlot = (childId) => result.edges.find(
    (edge) => edge.type === "parent" && edge.target === childId,
  )?.branchSlot;
  assert.equal(branchSlot("child-a"), undefined);
  assert.equal(branchSlot("child-b"), undefined);
  assert.equal(branchSlot("grandchild-a"), undefined);
  assert.equal(branchSlot("grandchild-b"), undefined);
});

test("every lineage member places each partner below them and each child below the correct partner", () => {
  const persons = [
    { ...p("founder"), gender: "male" },
    { ...p("lineage-child", "a", "1980-01-01"), gender: "male" },
    { ...p("wife-a", "a", "1982-01-01"), gender: "female" },
    { ...p("wife-b", "a", "1984-01-01"), gender: "female" },
    p("child-a", "a", "2005-01-01"),
    p("child-b", "a", "2008-01-01"),
  ];
  const result = layoutTree({
    persons,
    rootPersonId: "founder",
    unions: [
      union("lineage-child", "wife-a"),
      union("lineage-child", "wife-b"),
    ],
    parentLinks: [
      link("founder", "lineage-child"),
      link("lineage-child", "child-a"),
      link("wife-a", "child-a"),
      link("lineage-child", "child-b"),
      link("wife-b", "child-b"),
    ],
  });
  const nodes = new Map(result.nodes.map((node) => [node.personId, node]));
  assert.equal(nodes.get("wife-a").y, nodes.get("lineage-child").y + TREE_ROW_PITCH);
  assert.equal(nodes.get("wife-b").y, nodes.get("lineage-child").y + TREE_ROW_PITCH);
  assert.equal(nodes.get("child-a").y, nodes.get("wife-a").y + TREE_ROW_PITCH);
  assert.equal(nodes.get("child-b").y, nodes.get("wife-b").y + TREE_ROW_PITCH);
  assert.ok(nodes.get("child-a").x < nodes.get("child-b").x);
  for (const [index, node] of result.nodes.entries()) {
    for (const other of result.nodes.slice(index + 1)) {
      const overlaps =
        node.x < other.x + TREE_CARD_WIDTH &&
        node.x + TREE_CARD_WIDTH > other.x &&
        node.y < other.y + TREE_CARD_HEIGHT &&
        node.y + TREE_CARD_HEIGHT > other.y;
      assert.equal(overlaps, false, `${node.personId} overlaps ${other.personId}`);
    }
  }
});

test("large family branches reserve independent space instead of overlapping cards", () => {
  const persons = [{ ...p("origin"), gender: "male" }];
  const unions = [];
  const parentLinks = [];
  const childCountForBranch = (branch) =>
    branch === 0 ? 6 : branch < 3 ? 4 : 3;
  for (let branch = 0; branch < 6; branch++) {
    const partnerId = `partner-${branch}`;
    persons.push({ ...p(partnerId, "a", `195${branch}-01-01`), gender: "female" });
    unions.push(union("origin", partnerId));
    const childCount = childCountForBranch(branch);
    for (let childIndex = 0; childIndex < childCount; childIndex++) {
      const childId = `child-${branch}-${childIndex}`;
      const childPartnerId = `child-partner-${branch}-${childIndex}`;
      const grandchildId = `grandchild-${branch}-${childIndex}`;
      persons.push(
        p(childId, "a", `${1970 + branch * 4 + childIndex}-01-01`),
        { ...p(childPartnerId, "a", `198${childIndex}-03-01`), gender: "female" },
        p(grandchildId, "a", `200${childIndex}-01-01`),
      );
      unions.push(union(childId, childPartnerId));
      parentLinks.push(
        link("origin", childId),
        link(partnerId, childId),
        link(childId, grandchildId),
        link(childPartnerId, grandchildId),
      );
    }
  }
  const result = layoutTree({
    persons,
    unions,
    parentLinks,
    rootPersonId: "origin",
  });
  assert.equal(result.nodes.length, 76);
  const nodes = new Map(result.nodes.map((node) => [node.personId, node]));
  const rootPartnerY = nodes.get("partner-0").y;
  assert.ok(rootPartnerY - nodes.get("origin").y >= TREE_ROW_PITCH);
  for (let branch = 0; branch < 6; branch++) {
    const partnerId = `partner-${branch}`;
    assert.equal(nodes.get(partnerId).y, rootPartnerY);
    for (let childIndex = 0; childIndex < childCountForBranch(branch); childIndex++) {
      const childId = `child-${branch}-${childIndex}`;
      const childPartnerId = `child-partner-${branch}-${childIndex}`;
      const grandchildId = `grandchild-${branch}-${childIndex}`;
      assert.equal(nodes.get(childId).y, nodes.get(partnerId).y + TREE_ROW_PITCH);
      assert.equal(nodes.get(childPartnerId).y, nodes.get(childId).y + TREE_ROW_PITCH);
      assert.equal(nodes.get(grandchildId).y, nodes.get(childPartnerId).y + TREE_ROW_PITCH);
    }
  }
  const branchBounds = (branch) => {
    const members = result.nodes.filter((node) =>
      node.personId === `partner-${branch}` ||
      node.personId.startsWith(`child-${branch}-`) ||
      node.personId.startsWith(`child-partner-${branch}-`) ||
      node.personId.startsWith(`grandchild-${branch}-`),
    );
    return {
      left: Math.min(...members.map((node) => node.x)),
      right: Math.max(...members.map((node) => node.x + TREE_CARD_WIDTH)),
    };
  };
  assert.ok(branchBounds(0).right + 150 < branchBounds(1).left);
  assertCardsHaveClearance(result.nodes);
  for (const [index, node] of result.nodes.entries()) {
    for (const other of result.nodes.slice(index + 1)) {
      const overlaps =
        node.x < other.x + TREE_CARD_WIDTH &&
        node.x + TREE_CARD_WIDTH > other.x &&
        node.y < other.y + TREE_CARD_HEIGHT &&
        node.y + TREE_CARD_HEIGHT > other.y;
      assert.equal(overlaps, false, `${node.personId} overlaps ${other.personId}`);
    }
  }
});

test("a mother anchors the single child descent, while the founder stays connected by union", () => {
  const persons = [
    { ...p("founder"), gender: "male" },
    { ...p("mother"), gender: "female" },
    p("child", "a", "1980-01-01"),
  ];
  const result = layoutTree({
    persons,
    unions: [union("founder", "mother")],
    parentLinks: [link("founder", "child"), link("mother", "child")],
    rootPersonId: "founder",
  });
  const nodes = new Map(result.nodes.map((node) => [node.personId, node]));
  const root = nodes.get("founder");
  const mother = nodes.get("mother");
  const child = nodes.get("child");
  const motherPath = result.edges.find(
    (edge) => edge.type === "parent" && edge.source === "mother",
  ).path;
  const fatherPath = result.edges.find(
    (edge) => edge.type === "parent" && edge.source === "founder",
  ).path;
  assert.ok(motherPath);
  assert.equal(fatherPath, "");
  assert.equal(
    result.edges.filter((edge) => edge.type === "parent" && edge.target === "child" && edge.path).length,
    1,
  );
  const coordinates = motherPath.match(/-?\d+(?:\.\d+)?/g).map(Number);
  const rootCenterX = root.x + TREE_CARD_WIDTH / 2;
  const motherCenterX = mother.x + TREE_CARD_WIDTH / 2;
  assert.equal(root.x, mother.x);
  assert.equal(child.x, mother.x);
  assert.equal(coordinates[0], motherCenterX);
  assert.equal(coordinates[1], mother.y + TREE_CARD_HEIGHT);
  assert.equal(rootCenterX, motherCenterX);
  const unionCoordinates = result.edges
    .find((edge) => edge.type === "union")
    .path.match(/-?\d+(?:\.\d+)?/g)
    .map(Number);
  assert.equal(unionCoordinates[0], rootCenterX);
  assert.equal(unionCoordinates[1], root.y + TREE_CARD_HEIGHT);
  assert.equal(unionCoordinates.at(-2), rootCenterX);
  assert.equal(unionCoordinates.at(-1), mother.y);
});

test("a child with one recorded parent is placed below that parent's partner row", () => {
  const result = layoutTree({
    persons: [
      { ...p("origin"), gender: "male" },
      { ...p("origin-partner"), gender: "female" },
      { ...p("child"), gender: "male" },
      { ...p("child-partner"), gender: "female" },
      p("grandchild"),
    ],
    unions: [
      union("origin", "origin-partner"),
      union("child", "child-partner"),
    ],
    parentLinks: [
      link("origin", "child"),
      link("child", "grandchild"),
    ],
    rootPersonId: "origin",
  });
  const nodes = new Map(result.nodes.map((node) => [node.personId, node]));
  assert.ok(
    nodes.get("child").y >= nodes.get("origin-partner").y + TREE_ROW_PITCH,
  );
  assert.ok(
    nodes.get("grandchild").y >= nodes.get("child-partner").y + TREE_ROW_PITCH,
  );
  assertCardsHaveClearance(result.nodes);
});

test("a later parental link cannot turn existing spouses into ancestor and descendant", () => {
  const data = {
    persons: [p("a"), p("b"), p("child")],
    parentLinks: [link("a", "child")],
    unions: [union("a", "b")],
  };
  rejects(() => validateParentLink(data, link("child", "b")), "UNION_ANCESTRY");
});

test("family data draws three generations, every person once and no overlapping cards", () => {
  const demo = createDemoData();
  for (const family of demo.families) {
    const data = {
      persons: demo.persons.filter((person) => person.familyId === family.id),
      unions: demo.unions.filter((item) => item.familyId === family.id),
      parentLinks: demo.parentLinks.filter(
        (item) => item.familyId === family.id,
      ),
      rootPersonId: family.rootPersonId,
    };
    const result = layoutTree(data);
    assert.equal(result.nodes.length, data.persons.length);
    assert.equal(
      new Set(result.nodes.map((node) => node.id)).size,
      data.persons.length,
    );
    assert.equal(getGenerationCount(data), 3);
    assert.deepEqual(layoutTree(data), result);
    for (const node of result.nodes) {
      assert.ok(node.x >= 0 && node.y >= 0);
      assert.ok(node.x + TREE_CARD_WIDTH <= result.width);
      assert.ok(node.y + TREE_CARD_HEIGHT <= result.height);
      for (const other of result.nodes) {
        if (node.id === other.id) continue;
        const overlaps =
          node.x < other.x + TREE_CARD_WIDTH &&
          node.x + TREE_CARD_WIDTH > other.x &&
          node.y < other.y + TREE_CARD_HEIGHT &&
          node.y + TREE_CARD_HEIGHT > other.y;
        assert.equal(overlaps, false, `${node.id} overlaps ${other.id}`);
      }
    }
    for (const relationship of data.unions) {
      const [a, b] = relationship.partnerIds.map((id) =>
        result.nodes.find((node) => node.id === id),
      );
      assert.equal(a.generation, b.generation);
    }
    for (const edge of result.edges)
      assert.ok(!/NaN|undefined|Infinity/.test(edge.path));
  }
});

test("remarriage, adoption, isolated people and disconnected roots remain visible", () => {
  const data = {
    persons: ["a", "b", "c", "child1", "child2", "isolated"].map((id) => p(id)),
    unions: [union("a", "b", { status: "divorced" }), union("a", "c")],
    parentLinks: [
      link("a", "child1"),
      link("b", "child1"),
      link("a", "child2"),
      link("c", "child2", "adoptive"),
    ],
  };
  const result = layoutTree(data);
  assert.equal(result.nodes.length, 6);
  assert.equal(result.edges.filter((edge) => edge.type === "union").length, 2);
  assert.equal(
    result.edges.filter((edge) => edge.kind === "adoptive").length,
    1,
  );
  assert.ok(result.nodes.some((node) => node.id === "isolated"));
});

test("siblings are ordered only by their own birth dates, never by partners or descendants", () => {
  const data = {
    persons: [
      p("youngest", "a", "1990-06-01"),
      p("parent-b", "a", "1952-01-01"),
      p("youngest-partner", "a", "1960-01-01"),
      p("youngest-partner-parent", "a", "1935-01-01"),
      p("youngest-child-a", "a", "2010-01-01"),
      p("youngest-child-b", "a", "2012-01-01"),
      p("youngest-child-c", "a", "2014-01-01"),
      p("unknown"),
      p("eldest-partner", "a", "1970-01-01"),
      p("eldest-partner-parent", "a", "1940-01-01"),
      p("eldest-child", "a", "2008-01-01"),
      p("middle", "a", "1985-03-01"),
      p("middle-child", "a", "2020-01-01"),
      p("parent-a", "a", "1950-01-01"),
      p("eldest", "a", "1980-02-01"),
    ],
    unions: [
      union("parent-a", "parent-b"),
      union("eldest", "eldest-partner"),
      union("youngest", "youngest-partner"),
    ],
    parentLinks: [
      ...["youngest", "unknown", "middle", "eldest"].flatMap((child) => [
        link("parent-a", child),
        link("parent-b", child),
      ]),
      link("youngest-partner-parent", "youngest-partner"),
      link("eldest-partner-parent", "eldest-partner"),
      ...["youngest-child-a", "youngest-child-b", "youngest-child-c"].flatMap(
        (child) => [link("youngest", child), link("youngest-partner", child)],
      ),
      link("eldest", "eldest-child"),
      link("eldest-partner", "eldest-child"),
      link("middle", "middle-child"),
    ],
  };
  const result = layoutTree(data);
  const x = (id) => result.nodes.find((node) => node.id === id).x;
  assert.ok(x("eldest") < x("middle"));
  assert.ok(x("middle") < x("youngest"));
  assert.ok(x("youngest") < x("unknown"));
  assert.ok(x("eldest") < x("eldest-partner"));
  assert.ok(x("youngest") < x("youngest-partner"));

  const withPartnerAsRoot = layoutTree({
    ...data,
    rootPersonId: "eldest-partner",
  });
  const rootedX = (id) =>
    withPartnerAsRoot.nodes.find((node) => node.id === id).x;
  assert.ok(rootedX("eldest") < rootedX("middle"));
  assert.ok(rootedX("middle") < rootedX("youngest"));
  assert.equal(rootedX("eldest"), rootedX("eldest-partner"));
});

test("neighbouring branches keep their children together despite interleaved birth dates and uneven descendants", () => {
  const persons = [p("root"), p("a", "a", "1950-01-01"), p("b", "a", "1951-01-01"), p("c", "a", "1952-01-01")];
  const parentLinks = ["a", "b", "c"].map(id => link("root", id));
  for (const [parent, count] of [["b", 5], ["c", 6]]) {
    for (let i = 0; i < count; i++) {
      const id = parent + i;
      persons.push(p(id, "a", `19${80 + i}-0${parent === "b" ? 1 : 2}-01`));
      parentLinks.push(link(parent, id));
    }
  }
  for (const [parent, child] of [["b0", "first"], ["b0", "second"], ["b0", "third"], ["b3", "fourth"]]) {
    persons.push(p(child));
    parentLinks.push(link(parent, child));
  }
  const result = layoutTree({ persons, parentLinks, rootPersonId: "root" });
  const x = id => result.nodes.find(node => node.personId === id).x;
  assert.equal(result.nodes.length, 19);
  assert.ok(x("b4") < x("c0"));
  assert.ok(x("b0") < x("b3") && x("c0") < x("c5"));
  assert.ok(x("b") >= x("b0") && x("b") <= x("b4"));
  assert.ok(x("c") >= x("c0") && x("c") <= x("c5"));
  assert.deepEqual(result.edges.map(edge => [edge.source, edge.target]).sort(),
    parentLinks.map(edge => [edge.parentId, edge.childId]).sort());
});

test("touching unrelated parental branches do not share a horizontal junction", () => {
  const demo = createDemoData();
  const result = layoutTree({
    persons: demo.persons.filter(
      (person) => person.familyId === "family-maternal",
    ),
    unions: demo.unions.filter((item) => item.familyId === "family-maternal"),
    parentLinks: demo.parentLinks.filter(
      (item) => item.familyId === "family-maternal",
    ),
  });
  // Esther is Samuel's mother, Céleste is Léa's mother. Their branch spans
  // touch in the compact layout, but must not look like shared parentage.
  const esther = result.edges.find(
    (edge) => edge.source === "mat-esther" && edge.target === "mat-samuel",
  );
  const celeste = result.edges.find(
    (edge) => edge.source === "mat-celeste" && edge.target === "mat-lea",
  );
  assert.notEqual(
    esther.junctionY,
    celeste.junctionY,
  );
});

test("invalid legacy cycles do not hang, crash or erase nodes in the repair view", () => {
  const result = layoutTree({
    persons: [p("a"), p("b")],
    unions: [],
    parentLinks: [link("a", "b"), link("b", "a")],
  });
  assert.equal(result.nodes.length, 2);
  assert.ok(result.width > 0 && result.height > 0);
});

test("foreign relationship rows are ignored by layout and cannot connect family cards", () => {
  const result = layoutTree({
    persons: [p("a"), p("b", "b")],
    unions: [union("a", "b")],
    parentLinks: [link("a", "b")],
  });
  assert.equal(result.edges.length, 0);
  assert.equal(result.nodes.length, 2);
});

test("empty trees and incomplete display information have predictable fallbacks", () => {
  assert.equal(getGenerationCount({ persons: [] }), 0);
  assert.deepEqual(layoutTree().nodes, []);
  assert.equal(
    personName({ firstName: " Élia ", lastName: " K. " }),
    "Élia K.",
  );
  assert.equal(getInitials({ firstName: "Élia", lastName: "Kambala" }), "ÉK");
  assert.equal(
    lifeDates({ birthDate: "1954-01-01", deathDate: "2020-01-01" }),
    "1954 – 2020",
  );
  assert.equal(lifeDates({}), "Dates à renseigner");
  assert.equal(lifeDates({}, "en"), "Dates not provided");
  assert.equal(lifeDates({ birthDate: "1954-01-01" }, "ln"), "1954 – lelo");
});

test("family member statistics stay scoped and split gender and life status", () => {
  const person = (id, gender, deathDate = "", familyId = "a") => ({
    ...p(id, familyId),
    gender,
    deathDate,
  });
  assert.deepEqual(
    getFamilyMemberStats(
      [
        person("man", "male"),
        person("woman", "female", "2020-01-01"),
        person("other", "other"),
        person("unknown", "unspecified", "2019-01-01"),
        person("missing", undefined),
        person("foreign", "male", "2018-01-01", "b"),
      ],
      "a",
    ),
    {
      total: 5,
      male: 1,
      female: 1,
      other: 1,
      unspecified: 2,
      living: 3,
      deceased: 2,
    },
  );
  assert.equal(getFamilyMemberStats([person("foreign", "male")], "b").total, 0);
});
