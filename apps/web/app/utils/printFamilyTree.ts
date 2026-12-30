import {
  TREE_CARD_HEIGHT,
  TREE_CARD_WIDTH,
  lifeDates,
  personName,
} from "@racines/domain";
import type { Person, TreeEdge, TreeNode, TwinLink } from "@racines/domain";
import { planPrintTree, PRINT_HEIGHT, PRINT_WIDTH } from "./printTreeLayout";
import type { PrintReference, PrintSheet } from "./printTreeLayout";
import {
  genderClass,
  genderLabelKey,
  lineageColor,
  parentColor,
  parentDash,
  parentKindKey,
  partnerLabelKey,
  unionColor,
  unionDash,
  unionStatusKey,
} from "./treeVisuals";

type Translator = (
  key: string,
  values?: Record<string, string | number>,
) => string;

interface PrintTreeOptions {
  familyName: string;
  treeTitle: string;
  locale: "fr" | "en" | "ln";
  intlLocale: string;
  persons: Partial<Person>[];
  nodes: TreeNode[];
  edges: TreeEdge[];
  twinLinks: TwinLink[];
  rootPersonId?: string;
  translate: Translator;
}

const PLAN_SIZE = 12;
const DETAILS_SIZE = 10;
const arrows = { parent: "↑", child: "↓", union: "↔" };

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[character]!,
  );
}

function edgeClass(edge: TreeEdge) {
  return [
    "tree-edge",
    edge.type === "parent" ? `tree-branch-${edge.branch}` : "",
    edge.type === "union" ? "tree-edge-union" : "",
    edge.kind === "adoptive" ? "tree-edge-adoptive" : "",
    edge.kind === "guardian" ? "tree-edge-guardian" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function printStyles() {
  return `
    :root { color-scheme: light; font-family: Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #29223a; background: #eeeaf3; }
    * { box-sizing: border-box; }
    html, body { margin: 0; min-height: 100%; }
    body { padding: 16px 0; background: #eeeaf3; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .sheet { width: 297mm; height: 210mm; margin: 0 auto 22px; padding: 8mm 9mm; display: grid; grid-template-rows: 58px ${PRINT_HEIGHT}px 30px; gap: 6px; overflow: hidden; background: #fff; box-shadow: 0 18px 55px rgb(38 27 53 / .15); break-after: page; page-break-after: always; }
    .sheet:last-child { break-after: auto; page-break-after: auto; }
    .sheet-header, .sheet-footer { display: flex; align-items: center; justify-content: space-between; gap: 18px; }
    .sheet-header { border-bottom: 1px solid #dcd4e6; padding-bottom: 6px; }
    .brand { min-width: 0; display: flex; align-items: center; gap: 12px; }
    .brand-mark { width: 38px; height: 38px; display: grid; place-items: center; flex: 0 0 auto; border-radius: 11px; background: #eee7f8; color: #674793; font-family: Georgia, serif; font-size: 21px; font-weight: 700; }
    h1 { margin: 0; color: #3f304e; font-family: Georgia, "Times New Roman", serif; font-size: 21px; line-height: 1.1; font-weight: 500; }
    .tree-title { margin-top: 3px; color: #60536f; font-size: 12px; }
    .brand.long-title h1 { font-size: 16px; }
    .brand.long-title .tree-title { font-size: 11px; }
    .page-meta { flex: 0 0 auto; text-align: right; }
    .page-meta strong { display: block; color: #493761; font-size: 15px; }
    .page-meta span { display: block; margin-top: 4px; color: #675779; font-size: 12px; }
    a { color: #5c3992; text-decoration: none; }
    a:hover, a:focus-visible { text-decoration: underline; }
    .tree-area { position: relative; width: ${PRINT_WIDTH}px; height: ${PRINT_HEIGHT}px; justify-self: center; background-color: #fcfbfe; border-radius: 10px; outline: 1px solid #e4ddee; }
    .tree-lines { position: absolute; inset: 0; pointer-events: none; }
    .tree-edge { fill: none; stroke: #805aa5; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
    .tree-branch-1 { stroke: #347981; }
    .tree-branch-2 { stroke: #946223; }
    .tree-branch-3 { stroke: #506aa1; }
    .tree-edge-union { stroke: #b56569; stroke-width: 3.5; }
    .tree-edge-adoptive { stroke: #40866f; stroke-dasharray: 6 4; }
    .tree-edge-guardian { stroke: #916323; stroke-dasharray: 2 4; }
    .person-node { position: absolute; transform: translate(-50%, -50%); width: ${TREE_CARD_WIDTH}px; min-height: ${TREE_CARD_HEIGHT}px; padding: 7px 9px; border: 1.25px solid #a99eb2; border-radius: 10px; background: #f8f6fa; display: flex; flex-direction: column; justify-content: center; gap: 3px; }
    .person-node.gender-male { background: #f1f7fd; border-color: #6d91b4; }
    .person-node.gender-female { background: #fff3f6; border-color: #b56d83; }
    .person-node.gender-other { background: #fff8e7; border-color: #a98430; }
    .person-node.gender-unspecified { background: #f8f6fa; border-color: #a99eb2; }
    .person-node.partner { border: 2px dashed #08776d; box-shadow: inset 5px 0 0 #08776d; }
    .person-node.root { outline: 2px solid #77539d; outline-offset: 1px; }
    .twin-tag { position: absolute; top: 4px; right: 4px; min-width: 20px; height: 17px; padding: 0 3px; display: inline-grid; place-items: center; border: 1px solid #6e5590; border-radius: 5px; color: #4f386e; background: #f0eaf7; font-size: 9px; font-weight: 750; }
    .person-node.root.partner { border-style: dashed; }
    .root-tag { position: absolute; top: -12px; left: 8px; border: 1px solid #d4c7e7; border-radius: 4px; padding: 2px 5px; background: #efe8f8; color: #5e3c81; font-size: 10px; font-weight: 700; line-height: 1.15; }
    .person-name { font-size: 15px; line-height: 1.18; color: #302339; overflow-wrap: anywhere; text-wrap: balance; }
    .person-name strong { display: block; font-weight: 700; }
    .person-name span { display: block; font-size: .94em; color: #49385a; }
    .person-name.long { font-size: 13px; }
    .person-name.extended { font-size: 12px; }
    .identity-row, .union-tags { display: flex; align-items: center; gap: 3px; min-height: 15px; white-space: nowrap; overflow: hidden; }
    .identity-tag, .union-tag { display: inline-flex; align-items: center; min-height: 15px; padding: 1px 4px; border: 1px solid #cfc6d8; border-radius: 4px; background: #fff; color: #41364b; font-size: 9px; font-weight: 700; line-height: 1.1; }
    .identity-tag.partner { border: 1px dashed #08776d; background: #eaf6f4; color: #075f58; }
    .identity-tag.lineage { border-color: #b7a3cb; background: #f4eff8; color: #5e4775; }
    .intro-tag { max-width: 100%; min-height: 15px; padding: 1px 4px; display: flex; align-items: center; gap: 4px; overflow: hidden; border: 1px dashed #08776d; border-radius: 4px; background: #eaf6f4; color: #075f58; font-size: 9px; font-weight: 700; line-height: 1.1; }
    .intro-tag span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .union-tag { display:none; }/* hidden on chart; shown in detail only */
    .union-edge-label rect { fill: none; stroke-width: 0.0; }
    .union-edge-label text { font: 700 00px Inter, sans-serif; }
    .node-meta, .continuations { display: flex; align-items: center; justify-content: space-between; gap: 4px; font-size: 11px; }
    .node-meta { padding-top: 4px; border-top: 1px solid #e6deee; color: #594b67; }
    .generation { padding: 2px 4px; border-radius: 3px; background: #eee7f7; color: #5c4576; font-weight: 700; }
    .continuations { justify-content: flex-start; font-weight: 700; }
    .continuations a { border-radius: 4px; background: #eee8f8; padding: 2px 4px; white-space: nowrap; }
    .sheet-footer { border-top: 1px solid #e0d8ea; padding-top: 5px; color: #584867; font-size: 11px; }
    .legend, .navigation { display: flex; align-items: center; gap: 13px; }
    .legend span { display: inline-flex; align-items: center; gap: 5px; }
    .legend i { width: 16px; height: 2px; display: inline-block; background: #88709e; }
    .legend .union { background: #b56569; }
    .legend .introduction { width: 16px; height: 14px; display: inline-grid; place-items: center; border: 1px dashed #08776d; border-radius: 4px; color: #075f58; background: #eaf6f4; }
    .legend .introduction::after { content: "↖"; font-size: 10px; line-height: 1; }
    .legend .twin { width: 16px; height: 14px; display: inline-grid; place-items: center; border: 1px solid #6e5590; border-radius: 4px; color: #4f386e; background: #f0eaf7; font-size: 8px; font-weight: 750; }
    .legend .twin::after { content: "×2"; }
    .legend .adoptive { border-top: 2px dashed #40866f; background: transparent; }
    .legend .guardian { border-top: 2px dotted #916323; background: transparent; }
    .legend .partner { height: 10px; width: 10px; border: 2px dashed #08776d; border-radius: 3px; background: #eaf6f4; }
    .legend .male { height: 10px; width: 10px; border: 2px solid #6d91b4; border-radius: 3px; background: #f1f7fd; }
    .legend .female { height: 10px; width: 10px; border: 2px solid #b56d83; border-radius: 3px; background: #fff3f6; }
    .legend .other { height: 10px; width: 10px; border: 2px solid #a98430; border-radius: 3px; background: #fff8e7; }
    .legend-page-content { display: grid; grid-template-columns: 1fr 1fr; align-content: start; gap: 18px 28px; padding: 12px 20px; color: #41364b; }
    .legend-group h2 { margin: 0 0 10px; color: #493761; font-size: 16px; }
    .legend-group p { margin: -2px 0 8px; color: #5d5268; font-size: 11px; line-height: 1.4; }
    .legend-group ul { list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: 8px 12px; margin: 0; padding: 0; }
    .legend-group li { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 12px; }
    .legend-symbol { width: 22px; height: 12px; flex: 0 0 auto; display: inline-block; border-top: 3px solid #72558e; }
    .legend-line { width: 26px; height: 8px; flex: 0 0 auto; }
    .legend-symbol.union { border-color: var(--union-ink); }
    .legend-symbol.introduction { border: 1px dashed #08776d; border-radius: 4px; color: #075f58; background: #eaf6f4; text-align: center; font-size: 10px; line-height: 10px; }
    .legend-symbol.introduction::after { content: "↖"; }
    .legend-symbol.person { width: 14px; height: 14px; border: 2px solid #6d91b4; border-radius: 4px; background: #f1f7fd; }
    .legend-symbol.person.female { border-color: #b56d83; background: #fff3f6; }
    .legend-symbol.person.other { border-color: #a98430; background: #fff8e7; }
    .legend-symbol.person.unspecified { border-color: #a99eb2; background: #f8f6fa; }
    .legend-symbol.person.partner { border: 2px dashed #08776d; background: #eaf6f4; }
    .legend-symbol.dash { border-top-style: dashed; }
    .legend-symbol.dot { border-top-style: dotted; }
    .navigation a { font-weight: 700; }
    .plan { display: grid; grid-template-columns: repeat(2, 1fr); grid-auto-rows: 94px; gap: 10px 18px; }
    .plan a { display: flex; align-items: center; gap: 14px; padding: 10px 16px; border-radius: 9px; border: 1px solid #ded3ed; background: #faf8fd; font-size: 14px; }
    .plan b { flex-shrink: 0; font-size: 19px; color: #5c3992; }
    .plan strong, .plan small { display: block; }
    .plan strong { overflow-wrap: anywhere; color: #342446; }
    .plan small { margin-top: 5px; color: #665476; font-size: 12px; }
    .details { display: grid; grid-auto-rows: 61px; align-content: start; }
    .detail { display: grid; grid-template-columns: 1fr 145px 1fr; gap: 16px; align-items: center; border-bottom: 1px solid #ddd4ea; font-size: 13px; }
    .detail a { overflow-wrap: anywhere; color: #392c4b; }
    .detail b { color: #633f96; }
    .detail > span { text-align: center; color: #68577e; font-weight: 600; }
    @media screen {
      .sheet { zoom: var(--preview-scale, 1); }
      .actual-size .sheet { zoom: 1; }
      .person-node.highlighted, .detail.highlighted { outline: 3px solid #7858a3; outline-offset: 3px; }
    }
    @page { size: A4 landscape; margin: 0; }
    @media print {
      html, body { width: 297mm; background: #fff; }
      body { padding: 0; }
      .sheet { margin: 0; box-shadow: none; }
      .tree-area { background-image: none; }
      .person-node, .person-node.root { box-shadow: none; }
    }
  `;
}

export function buildPrintDocument(options: PrintTreeOptions) {
  const { translate: t, nodes, edges, locale } = options;
  if (!nodes.length) return "";
  const people = new Map(options.persons.map(person => [person.id, person]));
  const names = new Map(nodes.map(node => [node.personId, personName(people.get(node.personId))]));
  const visiblePersonIds = new Set(nodes.map(node => node.personId));
  const twinLinks = options.twinLinks.filter(link => link.personIds.every(id => visiblePersonIds.has(id)));
  const anchors = new Map(nodes.map((node, index) => [node.personId, `person-${index + 1}`]));
  const name = (id: string) => escapeHtml(names.get(id));
  const longNames = nodes.some(node => names.get(node.personId)!.length > 54);
  const { sheets, references, sheetByPerson } = planPrintTree(nodes, edges, longNames ? 148 : TREE_CARD_HEIGHT);
  const planPages = sheets.length > 2 ? Math.ceil(sheets.length / PLAN_SIZE) : 0;
  const unionEdges = edges.filter(edge => edge.type === "union");
  const hasSupplementaryIntroductions = unionEdges.some(
    edge => edge.role === "supplementary" && edge.introducedById && edge.introducedPartnerId,
  );
  const hasTwins = twinLinks.length > 0;
  const lineageEntries = new Map<number, string>();
  for (const edge of unionEdges) {
    if (!Number.isInteger(edge.slot)) continue;
    lineageEntries.set(
      edge.slot as number,
      `${names.get(edge.source) || ""} + ${names.get(edge.target) || ""}`,
    );
  }
  const sortedLineageEntries = [...lineageEntries.entries()].sort(([a], [b]) => a - b);
  const keyPages = Math.max(
    1,
    Math.ceil(unionEdges.length / 18),
    Math.ceil(sortedLineageEntries.length / 18),
    Math.ceil(twinLinks.length / 18),
  );
  const pageOf = (id: string) => sheetByPerson.get(id)! + planPages + keyPages + 1;
  const planPage = (index: number) => Math.floor(index / PLAN_SIZE) + 1;
  const pageLabel = (page: number) => escapeHtml(t("p. {page}", { page }));
  const generationRange = (sheet: PrintSheet) => sheet.firstGeneration === sheet.lastGeneration
    ? `G${sheet.firstGeneration + 1}`
    : `G${sheet.firstGeneration + 1} – G${sheet.lastGeneration + 1}`;

  // Dense branches get a named directory rather than overflowing a card with page numbers.
  const details: { id: string; link: PrintReference }[] = [];
  const detailStart = new Map<string, number>();
  const groups = new Map<string, PrintReference[][]>();
  for (const [id, links] of references) {
    const destinations = new Map<string, PrintReference[]>();
    for (const link of links) {
      const key = `${link.direction}-${link.sheet}-${link.kind || ""}`;
      if (!destinations.has(key)) destinations.set(key, []);
      destinations.get(key)!.push(link);
    }
    if (destinations.size <= 3) {
      groups.set(id, [...destinations.values()]);
      continue;
    }
    detailStart.set(id, details.length);
    for (const link of links) details.push({ id, link });
  }
  const total = planPages + keyPages + sheets.length + Math.ceil(details.length / DETAILS_SIZE);
  const date = new Intl.DateTimeFormat(options.intlLocale, { dateStyle: "medium" }).format(new Date());
  const legend = [
    ["", "Filiation"],
    ["union", "Union"],
    ["introduction", "Présentation"],
    ["twin", "Jumeaux / jumelles"],
    ["adoptive", "Adoption"],
    ["guardian", "Tutelle"],
  ].filter(([kind]) => !kind || (kind === "introduction"
    ? hasSupplementaryIntroductions
    : kind === "twin"
      ? hasTwins
      : edges.some(edge => edge.type === kind || edge.kind === kind)))
    .map(([kind, label]) => `<span><i class="${kind}"></i>${escapeHtml(t(label!))}</span>`)
    .join("");
  const directionLabel = { parent: t("Parents"), child: t("Enfants"), union: t("Union") };
  const directions = references.size
    ? `<span>${arrows.parent} ${escapeHtml(directionLabel.parent)} · ${arrows.child} ${escapeHtml(directionLabel.child)} · ${arrows.union} ${escapeHtml(directionLabel.union)}</span>`
    : "";
  const pages: string[] = [];
  function addSheet(title: string, subtitle: string, content: string, index = 0) {
    const page = pages.length + 1;
    const planLink = planPages && page > planPages
      ? `<a href="#page-${planPage(index)}">${escapeHtml(t("Plan de l’arbre"))}</a>`
      : "";
    const previous = page > 1 ? `<a href="#page-${page - 1}">← ${pageLabel(page - 1)}</a>` : "";
    const next = page < total ? `<a href="#page-${page + 1}">${pageLabel(page + 1)} →</a>` : "";
    pages.push(`<section class="sheet" id="page-${page}">
      <header class="sheet-header">
        <div class="brand${options.familyName.length > 60 || title.length > 60 ? " long-title" : ""}">
          <span class="brand-mark">R</span>
          <div><h1>${escapeHtml(options.familyName)}</h1><div class="tree-title">${escapeHtml(title)}</div></div>
        </div>
        <div class="page-meta"><strong>${escapeHtml(t("Feuille {current} sur {total}", { current: page, total }))}</strong><span>${escapeHtml(subtitle)}</span></div>
      </header>
      ${content}
      <footer class="sheet-footer">
        <div class="legend">${legend}</div>
        ${directions}
        <div class="navigation">${previous}${planLink}${next}</div>
        <span>${escapeHtml(t("Généré le {date}", { date }))}</span>
      </footer>
    </section>`);
  }

  for (let start = 0; start < sheets.length && planPages; start += PLAN_SIZE) {
    const entries = sheets.slice(start, start + PLAN_SIZE).map((sheet, offset) => {
      const page = planPages + keyPages + start + offset + 1;
      const firstRow = sheet.nodes.filter(node => node.generation === sheet.firstGeneration);
      const heading = firstRow.find(node => node.personId === options.rootPersonId) || firstRow[0]!;
      return `<a href="#page-${page}"><b>${pageLabel(page)}</b>
        <div><strong>${name(heading.personId)}</strong>
        <small>${generationRange(sheet)} · ${escapeHtml(t(sheet.nodes.length === 1 ? "1 personne" : "{count} personnes", { count: sheet.nodes.length }))}</small></div>
      </a>`;
    }).join("");
    addSheet(t("Plan de l’arbre"), options.treeTitle, `<div class="plan">${entries}</div>`);
  }

  for (let keyPage = 0; keyPage < keyPages; keyPage++) {
    const lineageRows = sortedLineageEntries
      .slice(keyPage * 18, (keyPage + 1) * 18)
      .map(([slot, label]) => `<li><svg class="legend-line" width="26" height="8" aria-hidden="true"><line x1="0" y1="4" x2="26" y2="4" stroke="${lineageColor(slot)}" stroke-width="4"/></svg>${escapeHtml(label)}</li>`)
      .join("");
    const unionRows = unionEdges.slice(keyPage * 18, (keyPage + 1) * 18).map(edge => {
      return `<li><i class="legend-symbol union" style="--union-ink:${unionColor(edge.slot)}"></i><strong style="color:${unionColor(edge.slot)}">U${edge.number}</strong> ${name(edge.source)} + ${name(edge.target)} · ${escapeHtml(t(unionStatusKey(edge.status)))}</li>`;
    }).join("");
    const twinRows = twinLinks.slice(keyPage * 18, (keyPage + 1) * 18)
      .map(link => `<li><i class="legend-symbol twin"></i>${name(link.personIds[0])} + ${name(link.personIds[1])}</li>`)
      .join("");
    const groups = keyPage === 0 ? `
      <section class="legend-group"><h2>${escapeHtml(t("Personnes"))}</h2><ul>
        <li><i class="legend-symbol person"></i>${escapeHtml(t("Homme"))}</li>
        <li><i class="legend-symbol person female"></i>${escapeHtml(t("Femme"))}</li>
        <li><i class="legend-symbol person other"></i>${escapeHtml(t("Autre"))}</li>
        <li><i class="legend-symbol person unspecified"></i>${escapeHtml(t("Non précisé"))}</li>
        <li><i class="legend-symbol person partner"></i>${escapeHtml(t("Compagne ou compagnon · hors lignée directe"))}</li>
        <li><i class="legend-symbol person"></i>${escapeHtml(t("Membre de la lignée"))}</li>
      </ul></section>
      <section class="legend-group"><h2>${escapeHtml(t("Filiations"))}</h2><ul>${[...new Set(edges.filter(edge => edge.type === "parent").map(edge => edge.kind || "biological"))].map(kind => `<li><i class="legend-symbol ${kind === "adoptive" ? "dash" : kind === "guardian" ? "dot" : ""}" style="border-color:${parentColor(kind)}"></i>${escapeHtml(t(parentKindKey(kind)))}</li>`).join("")}</ul><p>${escapeHtml(t("Deux parents déclarés partagent un connecteur unique vers l’enfant."))}</p></section>
      <section class="legend-group"><h2>${escapeHtml(t("Types d’union"))}</h2><ul>${[...new Set(unionEdges.map(edge => edge.status || "partnered"))].map(status => `<li><svg class="legend-line" width="26" height="8" aria-hidden="true"><line x1="0" y1="4" x2="26" y2="4" stroke="${unionColor(0)}" stroke-width="3.5"${unionDash(status) ? ` stroke-dasharray="${unionDash(status)}"` : ""}/></svg>${escapeHtml(t(unionStatusKey(status)))}</li>`).join("")}</ul></section>
      ${hasSupplementaryIntroductions ? `<section class="legend-group"><h2>${escapeHtml(t("Présentations au patriarche"))}</h2><ul><li><i class="legend-symbol introduction"></i>${escapeHtml(t("La flèche montre qui a présenté la partenaire au patriarche ; elle ne représente pas une filiation."))}</li></ul></section>` : ""}
      <section class="legend-group"><h2>${escapeHtml(t("Couleurs des lignées"))}</h2><p>${escapeHtml(t("La couleur de chaque lignée suit ses descendants."))}</p><ul>${lineageRows}</ul></section>
      <section class="legend-group"><h2>${escapeHtml(t("Code des unions"))}</h2><ul>${unionRows}</ul></section>
    ` : `<section class="legend-group"><h2>${escapeHtml(t("Couleurs des lignées"))}</h2><ul>${lineageRows}</ul></section><section class="legend-group"><h2>${escapeHtml(t("Code des unions"))}</h2><ul>${unionRows}</ul></section>`;
    const twinGroup = twinRows
      ? `<section class="legend-group"><h2>${escapeHtml(t("Jumeaux / jumelles"))}</h2><ul>${twinRows}</ul><p>${escapeHtml(t("Ces liens sont déclarés manuellement et ne sont jamais déduits des dates de naissance."))}</p></section>`
      : "";
    addSheet(
      t(keyPages > 1 ? "Légende · partie {page}" : "Légende des couleurs et des liens", { page: keyPage + 1 }),
      options.treeTitle,
      `<div class="legend-page-content">${groups}${twinGroup}</div>`,
    );
  }

  function renderReferences(id: string) {
    const start = detailStart.get(id);
    if (start !== undefined) {
      const page = planPages + keyPages + sheets.length + Math.floor(start / DETAILS_SIZE) + 1;
      return `<div class="continuations"><a href="#detail-${start}">${escapeHtml(t("Liens"))} · ${pageLabel(page)}</a></div>`;
    }
    const destinations = groups.get(id);
    if (!destinations) return "";
    const labels = destinations.map(links => {
      const link = links[0]!;
      const title = `${directionLabel[link.direction]} · ${links.map(item => names.get(item.target)).join(", ")}`;
      const page = pageOf(link.target);
      const target = links.length > 1 ? `page-${page}` : anchors.get(link.target);
      const count = links.length > 1 ? ` ×${links.length}` : "";
      return `<a href="#${target}" title="${escapeHtml(title)}">${arrows[link.direction]} ${pageLabel(page)}${count}</a>`;
    });
    return `<div class="continuations">${labels.join("")}</div>`;
  }

  sheets.forEach((sheet, index) => {
    const { scaleX, scaleY, offsetX, offsetY } = sheet;
    const cards = sheet.nodes.map(node => {
      const id = node.personId;
      const person = people.get(id);
      const isRoot = id === options.rootPersonId;
      const classes = ["person-node", genderClass(person?.gender), node.isPartner ? "partner" : "", isRoot ? "root" : ""];
      const length = names.get(id)!.length;
      const size = length > 54 ? "extended" : length > 30 ? "long" : "";
      const x = offsetX + (node.x + TREE_CARD_WIDTH / 2) * scaleX;
      const y = offsetY + (node.y + TREE_CARD_HEIGHT / 2) * scaleY;
      const supplementary = node.unions?.some(union => union.role === "supplementary") || false;
      const introduction = node.unions?.find(
        union => union.role === "supplementary" && union.introducedPartnerId === id && union.introducedById,
      );
      const twinNames = (node.twinPersonIds || [])
        .filter(twinId => visiblePersonIds.has(twinId))
        .map(twinId => names.get(twinId))
        .filter(Boolean)
        .join(", ");
      return `<article class="${classes.join(" ")}" id="${anchors.get(id)}" style="left:${x}px;top:${y}px">
        ${isRoot ? `<span class="root-tag">${escapeHtml(t("À l’origine de l’arbre"))}</span>` : ""}
        ${twinNames ? `<span class="twin-tag" aria-label="${escapeHtml(t("Jumeau / jumelle de {name}", { name: twinNames }))}" title="${escapeHtml(t("Jumeau / jumelle de {name}", { name: twinNames }))}">×2</span>` : ""}
        <div class="person-name ${size}">
          <strong>${escapeHtml(person?.firstName || names.get(id))}</strong>
          ${person?.lastName ? `<span>${escapeHtml(person.lastName)}</span>` : ""}
        </div>
        <div class="identity-row">
          <span class="identity-tag">${escapeHtml(t(genderLabelKey(person?.gender)))}</span>
          ${node.isPartner ? `<span class="identity-tag partner">${escapeHtml(t(partnerLabelKey(person?.gender, supplementary)))}</span>` : node.isLineage ? `<span class="identity-tag lineage">${escapeHtml(t("Membre de la lignée"))}</span>` : ""}
        </div>
        ${introduction ? `<div class="intro-tag" title="${escapeHtml(t("Présentée par {name}", { name: names.get(introduction.introducedById || "") || t("personne non publiée") }))}"><span aria-hidden="true">↖</span>${escapeHtml(t("Présentée par {name}", { name: names.get(introduction.introducedById || "") || t("personne non publiée") }))}</div>` : ""}
        ${node.unions?.length ? `<div class="union-tags">${node.unions.map(union => `<span class="union-tag" style="--union-ink:${unionColor(union.slot)}" title="${escapeHtml(t(unionStatusKey(union.status)))}">U${union.number}</span>`).join("")}</div>` : ""}
        <div class="node-meta"><span>${escapeHtml(lifeDates(person, locale))}</span>${!node.isPartner ? `<span class="generation">G${node.generation + 1}</span>` : ""}</div>
        ${renderReferences(id)}
      </article>`;
    }).join("");
    const paths = sheet.edges.map(edge => {
      const stroke = edge.type === "union"
        ? unionColor(edge.slot)
        : edge.branchSlot !== undefined
          ? lineageColor(edge.branchSlot)
          : parentColor(edge.kind);
      const dash = edge.type === "union" ? unionDash(edge.status) : parentDash(edge.kind);
      const style = `stroke:${stroke};stroke-width:${edge.type === "union" ? 3.5 : 4}${dash ? `;stroke-dasharray:${dash}` : ""}`;
      const label = edge.type === "union"
        ? `<g class="union-edge-label"><rect x="${(edge.labelX || 0) - 14}" y="${(edge.labelY || 0) - 9}" width="28" height="18" rx="7" stroke="${stroke}"/><text x="${edge.labelX}" y="${(edge.labelY || 0) + 4}" text-anchor="middle" fill="${stroke}">U${edge.number}</text></g>`
        : "";
      return `<path class="${edgeClass(edge)}" d="${escapeHtml(edge.path)}" style="${style}"/>${label}`;
    }).join("");
    const content = `<div class="tree-area">
      <svg class="tree-lines" width="${PRINT_WIDTH}" height="${PRINT_HEIGHT}" aria-hidden="true">
        <g transform="translate(${offsetX} ${offsetY}) scale(${scaleX} ${scaleY})">${paths}</g>
      </svg>
      ${cards}
    </div>`;
    addSheet(options.treeTitle, generationRange(sheet), content, index);
  });

  for (let start = 0; start < details.length; start += DETAILS_SIZE) {
    const rows = details.slice(start, start + DETAILS_SIZE).map(({ id, link }, offset) =>
      `<div class="detail" id="detail-${start + offset}">
        <a href="#${anchors.get(id)}"><b>${pageLabel(pageOf(id))}</b> · ${name(id)}</a>
        <span>${arrows[link.direction]} ${escapeHtml(directionLabel[link.direction])}</span>
        <a href="#${anchors.get(link.target)}"><b>${pageLabel(pageOf(link.target))}</b> · ${name(link.target)}</a>
      </div>`,
    ).join("");
    addSheet(t("Liens entre les pages"), options.treeTitle, `<div class="details">${rows}</div>`);
  }

  const documentTitle = `${options.familyName} — ${t("Arbre généalogique")}`;
  return `<!doctype html><html lang="${escapeHtml(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(documentTitle)}</title><style>${printStyles()}</style></head><body>
    ${pages.join("")}
  </body></html>`;
}
