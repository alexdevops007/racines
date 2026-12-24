import {
  TREE_CARD_HEIGHT,
  TREE_CARD_WIDTH,
  getInitials,
  lifeDates,
  personName,
} from "@racines/domain";

type Translator = (
  key: string,
  values?: Record<string, string | number>,
) => string;

interface PrintTreeOptions {
  familyName: string;
  treeTitle: string;
  locale: "fr" | "en" | "ln";
  intlLocale: string;
  persons: any[];
  nodes: any[];
  edges: any[];
  rootPersonId?: string;
  translate: Translator;
}

interface AxisRange {
  start: number;
  size: number;
}

const PAGE_WIDTH = 1024;
const PAGE_HEIGHT = 560;
const HORIZONTAL_OVERLAP = TREE_CARD_WIDTH + 20;
const VERTICAL_OVERLAP = TREE_CARD_HEIGHT + 24;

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

function axisRanges(total: number, pageSize: number, overlap: number) {
  const extent = Math.max(1, Math.ceil(total));
  if (extent <= pageSize) return [{ start: 0, size: extent }];
  const step = pageSize - overlap;
  const count = 1 + Math.ceil((extent - pageSize) / step);
  const distributedStep = (extent - pageSize) / (count - 1);
  return Array.from({ length: count }, (_, index): AxisRange => ({
    start:
      index === count - 1
        ? extent - pageSize
        : Math.round(index * distributedStep),
    size: pageSize,
  }));
}

function edgeClass(edge: any) {
  return [
    "tree-edge",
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
    body { padding: 72px 0 28px; background: #eeeaf3; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .print-toolbar { position: fixed; z-index: 20; inset: 0 0 auto; min-height: 56px; padding: 10px 24px; display: flex; align-items: center; justify-content: center; gap: 12px; background: #282139; color: #f8f4ff; box-shadow: 0 8px 28px rgb(35 27 49 / .18); }
    .print-toolbar strong { margin-right: 12px; font-size: 14px; font-weight: 600; }
    .print-toolbar button { min-height: 36px; padding: 8px 15px; border: 1px solid rgb(255 255 255 / .24); border-radius: 9px; color: inherit; background: transparent; font: inherit; font-weight: 600; cursor: pointer; }
    .print-toolbar .primary { border-color: #8060c3; background: #7652b8; }
    .sheet { width: 297mm; height: 210mm; margin: 0 auto 22px; padding: 8mm 9mm; display: grid; grid-template-rows: auto 1fr auto; gap: 2.5mm; overflow: hidden; background: #fff; box-shadow: 0 18px 55px rgb(38 27 53 / .15); break-after: page; page-break-after: always; }
    .sheet:last-child { break-after: auto; page-break-after: auto; }
    .sheet-header { min-height: 56px; display: flex; align-items: center; justify-content: space-between; gap: 20px; border-bottom: 1px solid #e9e2f0; padding-bottom: 10px; }
    .brand { min-width: 0; display: flex; align-items: center; gap: 12px; }
    .brand-mark { width: 38px; height: 38px; display: grid; place-items: center; flex: 0 0 auto; border-radius: 11px; background: #eee7f8; color: #7251b0; font-family: Georgia, serif; font-size: 21px; font-weight: 700; }
    .eyebrow { margin-bottom: 3px; color: #8a75a0; font-size: 9px; font-weight: 700; letter-spacing: .13em; text-transform: uppercase; }
    h1 { margin: 0; overflow: hidden; color: #443451; font-family: Georgia, "Times New Roman", serif; font-size: 22px; font-weight: 500; line-height: 1.05; text-overflow: ellipsis; white-space: nowrap; }
    .tree-title { margin-top: 4px; color: #9b8ba9; font-size: 10px; }
    .page-meta { flex: 0 0 auto; text-align: right; }
    .page-meta strong { display: block; color: #685477; font-size: 11px; }
    .page-meta span { display: block; margin-top: 4px; color: #aa9bb6; font-size: 9px; }
    .tree-area { position: relative; width: ${PAGE_WIDTH}px; height: ${PAGE_HEIGHT}px; align-self: center; justify-self: center; overflow: hidden; border: 1px solid #e5ddec; border-radius: 12px; background-color: #fcfbfe; background-image: radial-gradient(#d7cddd75 .75px, transparent .75px); background-size: 18px 18px; }
    .tree-lines { position: absolute; pointer-events: none; }
    .tree-edge { fill: none; stroke: #cbbbdc; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
    .tree-edge-union { stroke: #c99798; stroke-width: 2; }
    .tree-edge-adoptive { stroke: #86a898; stroke-dasharray: 6 4; }
    .tree-edge-guardian { stroke: #b09a6c; stroke-dasharray: 2 4; }
    .person-node { position: absolute; width: ${TREE_CARD_WIDTH}px; height: ${TREE_CARD_HEIGHT}px; padding: 12px 12px 8px; border: 1.25px solid #d8cfe3; border-radius: 11px; background: #fff; box-shadow: 0 4px 12px rgb(63 42 81 / .07); }
    .person-node.female { background: #fffcfc; border-color: #dfd1dc; }
    .person-node.root { border: 1.8px solid #9b77b7; box-shadow: 0 0 0 3px rgb(155 119 183 / .10); }
    .root-tag { position: absolute; top: -11px; left: 14px; max-width: 150px; padding: 3px 6px; overflow: hidden; border: 1px solid #decce9; border-radius: 4px; background: #f3edf9; color: #8866a3; font-size: 9px; font-weight: 700; line-height: 1; text-overflow: ellipsis; white-space: nowrap; }
    .person-main { display: flex; align-items: center; gap: 9px; min-width: 0; }
    .avatar { width: 39px; height: 39px; display: grid; place-items: center; flex: 0 0 auto; border: 2px solid #ece3f2; border-radius: 50%; background: #eee8f4; color: #8769a0; font-size: 12px; font-weight: 700; }
    .female .avatar { border-color: #f0e3e4; background: #f4e9e8; color: #a97880; }
    .person-name { min-width: 0; }
    .person-name strong, .person-name span { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .person-name strong { color: #4e405a; font-size: 13px; font-weight: 700; }
    .person-name span { margin-top: 3px; color: #927fa2; font-size: 11px; }
    .node-meta { margin-top: 8px; padding-top: 6px; display: flex; align-items: center; justify-content: space-between; gap: 8px; border-top: 1px solid #eee7f3; color: #9987a7; font-size: 9px; }
    .node-meta > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .generation { flex: 0 0 auto; padding: 2px 4px; border-radius: 3px; background: #f4eef8; color: #856d96; font-weight: 700; }
    .sheet-footer { min-height: 25px; display: flex; align-items: center; justify-content: space-between; gap: 18px; color: #9b8ca8; font-size: 9px; }
    .legend { display: flex; align-items: center; gap: 15px; }
    .legend span { display: inline-flex; align-items: center; gap: 5px; }
    .legend i { width: 16px; height: 2px; display: inline-block; background: #cbbbdc; }
    .legend .union { background: #c99798; }
    .vector-note { color: #b1a3bc; }
    @page { size: A4 landscape; margin: 0; }
    @media print {
      html, body { width: 297mm; background: #fff; }
      body { padding: 0; }
      .print-toolbar { display: none !important; }
      .sheet { margin: 0; box-shadow: none; }
    }
  `;
}

export function printFamilyTree(options: PrintTreeOptions) {
  const { translate: t } = options;
  if (!options.nodes.length) return false;
  const personById = new Map(
    options.persons.map((person) => [person.id, person]),
  );
  const width = Math.max(
    1,
    ...options.nodes.map((node) => node.x + TREE_CARD_WIDTH + 32),
  );
  const height = Math.max(
    1,
    ...options.nodes.map((node) => node.y + TREE_CARD_HEIGHT + 32),
  );
  const columns = axisRanges(width, PAGE_WIDTH, HORIZONTAL_OVERLAP);
  const rows = axisRanges(height, PAGE_HEIGHT, VERTICAL_OVERLAP);
  const totalSheets = columns.length * rows.length;
  const generatedAt = new Intl.DateTimeFormat(options.intlLocale, {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date());
  let sheetIndex = 0;
  const sheets = rows
    .flatMap((row, rowIndex) =>
      columns.map((column, columnIndex) => {
        sheetIndex += 1;
        const offsetX = columns.length === 1 ? (PAGE_WIDTH - column.size) / 2 : 0;
        const offsetY = rows.length === 1 ? (PAGE_HEIGHT - row.size) / 2 : 0;
        const nodes = options.nodes
          .filter(
            (node) =>
              node.x >= column.start &&
              node.x + TREE_CARD_WIDTH <= column.start + column.size &&
              node.y >= row.start &&
              node.y + TREE_CARD_HEIGHT <= row.start + row.size,
          )
          .map((node) => {
            const person = personById.get(node.personId) || {};
            const isRoot = node.personId === options.rootPersonId;
            const classes = [
              "person-node",
              person.gender === "female" ? "female" : "",
              isRoot ? "root" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return `<article class="${classes}" data-person-id="${escapeHtml(node.personId)}" style="left:${offsetX + node.x - column.start}px;top:${offsetY + node.y - row.start}px">
              ${isRoot ? `<span class="root-tag">${escapeHtml(t("À l’origine de l’arbre"))}</span>` : ""}
              <div class="person-main">
                <span class="avatar">${escapeHtml(getInitials(person))}</span>
                <div class="person-name"><strong>${escapeHtml(person.firstName || personName(person))}</strong><span>${escapeHtml(person.lastName || " ")}</span></div>
              </div>
              <div class="node-meta"><span>${escapeHtml(lifeDates(person, options.locale))}</span><span class="generation">G${Number(node.generation) + 1}</span></div>
            </article>`;
          })
          .join("");
        const edges = options.edges
          .map(
            (edge) =>
              `<path class="${edgeClass(edge)}" d="${escapeHtml(edge.path)}" />`,
          )
          .join("");
        return `<section class="sheet">
          <header class="sheet-header">
            <div class="brand"><span class="brand-mark">R</span><div><div class="eyebrow">RACINES · ${escapeHtml(t("Arbre généalogique"))}</div><h1>${escapeHtml(options.familyName)}</h1><div class="tree-title">${escapeHtml(options.treeTitle)}</div></div></div>
            <div class="page-meta"><strong>${escapeHtml(t("Feuille {current} sur {total}", { current: sheetIndex, total: totalSheets }))}</strong><span>${escapeHtml(t("Colonne {column}/{columns} · rangée {row}/{rows}", { column: columnIndex + 1, columns: columns.length, row: rowIndex + 1, rows: rows.length }))}</span></div>
          </header>
          <div class="tree-area">
            <svg class="tree-lines" style="left:${offsetX}px;top:${offsetY}px" width="${column.size}" height="${row.size}" viewBox="${column.start} ${row.start} ${column.size} ${row.size}" aria-hidden="true">${edges}</svg>
            ${nodes}
          </div>
          <footer class="sheet-footer"><div class="legend"><span><i></i>${escapeHtml(t("Filiation"))}</span><span><i class="union"></i>${escapeHtml(t("Union"))}</span></div><span class="vector-note">${escapeHtml(t("PDF vectoriel · A4 paysage"))}</span><span>${escapeHtml(t("Généré le {date}", { date: generatedAt }))}</span></footer>
        </section>`;
      }),
    )
    .join("");

  const printWindow = window.open("", "_blank", "width=1280,height=900");
  if (!printWindow) return false;
  const documentTitle = `${options.familyName} — ${t("Arbre généalogique")}`;
  printWindow.document.open();
  printWindow.document.write(`<!doctype html><html lang="${escapeHtml(options.locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(documentTitle)}</title><style>${printStyles()}</style></head><body>
    <div class="print-toolbar"><strong>${escapeHtml(t("Imprimer ou enregistrer en PDF"))}</strong><button id="print-tree" class="primary" type="button">${escapeHtml(t("Imprimer en PDF"))}</button><button id="close-print" type="button">${escapeHtml(t("Fermer"))}</button></div>
    ${sheets}
  </body></html>`);
  printWindow.document.close();
  printWindow.opener = null;
  printWindow.document
    .getElementById("print-tree")
    ?.addEventListener("click", () => printWindow.print());
  printWindow.document
    .getElementById("close-print")
    ?.addEventListener("click", () => printWindow.close());
  printWindow.focus();
  return true;
}
