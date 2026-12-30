import { TREE_CARD_HEIGHT, TREE_CARD_WIDTH, TREE_ROW_PITCH } from "@racines/domain";
import type { TreeEdge, TreeNode } from "@racines/domain";

export const PRINT_WIDTH = 1050;
export const PRINT_HEIGHT = 628;
const MARGIN = 20;
const MIN_HORIZONTAL_SCALE = 0.96;
const MIN_VERTICAL_SCALE = 0.8;
const MAX_SPAN = (PRINT_WIDTH - 2 * MARGIN - TREE_CARD_WIDTH) / MIN_HORIZONTAL_SCALE;

export interface PrintReference {
  direction: "parent" | "child" | "union";
  target: string;
  sheet: number;
  kind?: TreeEdge["kind"];
}

export interface PrintSheet {
  nodes: TreeNode[];
  edges: TreeEdge[];
  scaleX: number;
  scaleY: number;
  offsetX: number;
  offsetY: number;
  firstGeneration: number;
  lastGeneration: number;
}

function fitSheet(nodes: TreeNode[], cardHeight: number): PrintSheet {
  const left = nodes[0]!.x;
  const right = nodes[nodes.length - 1]!.x;
  let top = Infinity;
  let bottom = -Infinity;
  let firstGeneration = Infinity;
  let lastGeneration = -Infinity;
  for (const node of nodes) {
    top = Math.min(top, node.y);
    bottom = Math.max(bottom, node.y);
    firstGeneration = Math.min(firstGeneration, node.generation);
    lastGeneration = Math.max(lastGeneration, node.generation);
  }
  // Only the distances between card centres change. The type stays at print size.
  const scaleX = Math.min(1, (PRINT_WIDTH - 2 * MARGIN - TREE_CARD_WIDTH) / (right - left));
  const scaleY = Math.min(1, (PRINT_HEIGHT - 2 * MARGIN - cardHeight) / (bottom - top));
  const offsetX = (PRINT_WIDTH - scaleX * (left + right + TREE_CARD_WIDTH)) / 2;
  const offsetY = (PRINT_HEIGHT - scaleY * (top + bottom + TREE_CARD_HEIGHT)) / 2;
  return { nodes, edges: [], scaleX, scaleY, offsetX, offsetY, firstGeneration, lastGeneration };
}

export function planPrintTree(nodes: TreeNode[], edges: TreeEdge[], cardHeight: number = TREE_CARD_HEIGHT) {
  const rowsPerSheet = 1 + Math.floor(
    (PRINT_HEIGHT - 2 * MARGIN - cardHeight) /
      Math.max(cardHeight + 36, TREE_ROW_PITCH * MIN_VERTICAL_SCALE),
  );
  const bands = new Map<number, TreeNode[]>();
  const partners = new Map<string, string[]>();
  for (const edge of edges) {
    if (edge.type !== "union") continue;
    for (const [id, partner] of [[edge.source, edge.target], [edge.target, edge.source]] as const) {
      if (!partners.has(id)) partners.set(id, []);
      partners.get(id)!.push(partner);
    }
  }
  for (const node of nodes) {
    const band = Math.floor(node.generation / rowsPerSheet);
    if (!bands.has(band)) bands.set(band, []);
    bands.get(band)!.push(node);
  }

  const sheets: PrintSheet[] = [];
  const sheetByPerson = new Map<string, number>();
  for (const band of [...bands.keys()].sort((a, b) => a - b)) {
    const row = bands.get(band)!.sort((a, b) => a.x - b.x || a.y - b.y);
    const positions = new Map(row.map((node, index) => [node.personId, index]));
    let start = 0;
    while (start < row.length) {
      let end = start + 1;
      while (end < row.length && row[end]!.x - row[start]!.x <= MAX_SPAN) end++;
      // Keep neighbouring partners together when moving a cut leaves a useful page.
      if (end < row.length) {
        const right = row[end]!.x;
        for (let index = end - 1; index > start; index--) {
          const node = row[index]!;
          if (right - node.x > TREE_CARD_WIDTH + 56) break;
          if (partners.get(node.personId)?.some(id => (positions.get(id) ?? -1) >= end))
            end = index;
        }
      }
      const members = row.slice(start, end);
      for (const node of members) sheetByPerson.set(node.personId, sheets.length);
      sheets.push(fitSheet(members, cardHeight));
      start = end;
    }
  }

  const references = new Map<string, PrintReference[]>();
  function addReference(id: string, reference: PrintReference) {
    if (!references.has(id)) references.set(id, []);
    references.get(id)!.push(reference);
  }
  const handledParentGroups = new Set<string>();
  for (const edge of edges) {
    if (edge.type === "parent" && (edge.parentIds?.length || 0) > 1) {
      const groupKey = `${edge.target}|${edge.kind || "biological"}|${edge.parentIds!.join(",")}`;
      if (handledParentGroups.has(groupKey)) continue;
      handledParentGroups.add(groupKey);
      const groupEdges = edges.filter(
        (candidate) =>
          candidate.type === "parent" &&
          candidate.target === edge.target &&
          candidate.kind === edge.kind &&
          candidate.parentIds?.join(",") === edge.parentIds!.join(","),
      );
      const target = sheetByPerson.get(edge.target);
      if (target === undefined) continue;
      const parentSheets = edge.parentIds!.map((id) => sheetByPerson.get(id));
      if (parentSheets.every((sheet) => sheet === target)) {
        const visibleConnector = groupEdges.find((candidate) => candidate.path);
        if (visibleConnector) sheets[target]!.edges.push(visibleConnector);
      } else {
        const localParentId = edge.parentIds!.find(
          (parentId) => sheetByPerson.get(parentId) === target,
        );
        if (localParentId) {
          const parent = nodes.find((node) => node.personId === localParentId);
          const child = nodes.find((node) => node.personId === edge.target);
          const connector = groupEdges.find((candidate) => candidate.path);
          if (parent && child && connector) {
            const parentX = parent.x + TREE_CARD_WIDTH / 2;
            const childX = child.x + TREE_CARD_WIDTH / 2;
            const parentBottom = parent.y + cardHeight;
            const middleY = Math.round((parentBottom + child.y) / 2);
            sheets[target]!.edges.push({
              ...connector,
              source: localParentId,
              path: `M ${parentX} ${parentBottom} L ${parentX} ${middleY} L ${childX} ${middleY} L ${childX} ${child.y}`,
            });
          }
        }
        // Keep cross-sheet references for every remote recorded parent.
        for (const parentId of edge.parentIds!) {
          const source = sheetByPerson.get(parentId);
          if (source === undefined || source === target) continue;
          addReference(parentId, {
            direction: "child",
            target: edge.target,
            sheet: target,
            kind: edge.kind,
          });
          addReference(edge.target, {
            direction: "parent",
            target: parentId,
            sheet: source,
            kind: edge.kind,
          });
        }
      }
      continue;
    }
    const source = sheetByPerson.get(edge.source);
    const target = sheetByPerson.get(edge.target);
    if (source === undefined || target === undefined) continue;
    if (source === target) {
      sheets[source]!.edges.push(edge);
      continue;
    }
    addReference(edge.source, {
      direction: edge.type === "union" ? "union" : "child",
      target: edge.target,
      sheet: target,
      kind: edge.kind,
    });
    addReference(edge.target, {
      direction: edge.type === "union" ? "union" : "parent",
      target: edge.source,
      sheet: source,
      kind: edge.kind,
    });
  }
  return { sheets, references, sheetByPerson };
}
