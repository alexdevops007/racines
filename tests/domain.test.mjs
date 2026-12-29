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
  TREE_CARD_WIDTH,
  TREE_CARD_HEIGHT,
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
  assert.ok(rootedX("eldest") < rootedX("eldest-partner"));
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
  const horizontalJunction = (path) =>
    Number(path.match(/Q [-\d.]+ ([-\d.]+)/)[1]);
  assert.notEqual(
    horizontalJunction(esther.path),
    horizontalJunction(celeste.path),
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
