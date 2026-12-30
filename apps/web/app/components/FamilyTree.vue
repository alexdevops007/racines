<script setup lang="ts">
import {
  getLineagePersonIds,
  layoutTree,
  personName,
  lifeDates,
  TREE_CARD_HEIGHT,
  TREE_CARD_WIDTH,
} from "@racines/domain";
import type { TreeLayout } from "@racines/domain";
import { buildPrintDocument } from "../utils/printFamilyTree";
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
} from "../utils/treeVisuals";
import {
  Minus,
  Plus,
  Maximize,
  Maximize2,
  Minimize2,
  LocateFixed,
  GitBranch,
  Move,
  Sprout,
  Printer,
  UsersRound,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-vue-next";
const props = defineProps<{
  persons: any[];
  fullGraph?: TreeLayout;
  familyName?: string;
  unions: any[];
  parentLinks: any[];
  twinLinks?: any[];
  supplementaryIntroductions?: any[];
  rootPersonId?: string;
  search: string;
  photoUrl: (p: any) => string;
  selectedId?: string;
  highlightPersonIds?: string[] | null;
  lineagePersonId?: string;
}>();
const emit = defineEmits<{
  select: [id: string];
  lineage: [id: string];
  add: [];
  clearLineage: [];
}>();
const { intlLocale, locale, t } = useAppLocale();
const panel = ref<HTMLElement | null>(null);
const printDocument = ref("");
const printFrame = ref<HTMLIFrameElement | null>(null);
const printReady = ref(false);
const currentSheet = ref(1);
const sheetCount = ref(0);
const actualSize = ref(false);
let previewObserver: ResizeObserver | undefined;
const nativeFullscreen = ref(false);
const fallbackFullscreen = ref(false);
const isFullscreen = computed(
  () => nativeFullscreen.value || fallbackFullscreen.value,
);
const people = computed(() =>
  Object.fromEntries(props.persons.map((p) => [p.id, p])),
);
const lineageDirection = ref<"all" | "ancestors" | "descendants">("all");
const lineageActive = computed(
  () => Boolean(props.lineagePersonId && people.value[props.lineagePersonId]),
);
const lineagePerson = computed(() =>
  lineageActive.value ? people.value[props.lineagePersonId!] : null,
);
const lineageIds = computed(() =>
  lineageActive.value
    ? new Set(
        getLineagePersonIds(
          {
            persons: props.persons,
            unions: props.unions,
            parentLinks: props.parentLinks,
          },
          props.lineagePersonId!,
          lineageDirection.value,
        ),
      )
    : null,
);
const treePersons = computed(() =>
  lineageIds.value
    ? props.persons.filter((person) => lineageIds.value!.has(person.id))
    : props.persons,
);
const treePersonIds = computed(
  () => new Set(treePersons.value.map((person) => person.id)),
);
const treeUnions = computed(() =>
  props.unions.filter((relationship) =>
    relationship.partnerIds?.every((id: string) => treePersonIds.value.has(id)),
  ),
);
const treeParentLinks = computed(() =>
  props.parentLinks.filter(
    (relationship) =>
      treePersonIds.value.has(relationship.parentId) &&
      treePersonIds.value.has(relationship.childId),
  ),
);
const treeTwinLinks = computed(() =>
  (props.twinLinks || []).filter(
    (link) => link.personIds?.length === 2 && link.personIds.every((id: string) => treePersonIds.value.has(id)),
  ),
);
const treeSupplementaryIntroductions = computed(() =>
  (props.supplementaryIntroductions || []).filter(
    (introduction) =>
      treePersonIds.value.has(introduction.presenterPersonId) &&
      treePersonIds.value.has(introduction.presentedPersonId),
  ),
);
const activeRootId = computed(() =>
  lineageActive.value ? props.lineagePersonId : props.rootPersonId,
);
const graph = computed(() =>
  !lineageActive.value && props.fullGraph ? props.fullGraph : layoutTree({
    persons: treePersons.value,
    unions: treeUnions.value,
    parentLinks: treeParentLinks.value,
    twinLinks: treeTwinLinks.value,
    supplementaryIntroductions: treeSupplementaryIntroductions.value,
    rootPersonId: activeRootId.value,
  }),
);
const viewport = ref<HTMLElement | null>(null);
const zoom = ref(0.8);
const maxGeneration = ref("all");
const generationCount = computed(
  () => Math.max(0, ...graph.value.nodes.map((n: any) => n.generation)) + 1,
);
const branchParents = computed(() => {
  const ids = new Set(treeParentLinks.value.map(link => link.parentId));
  return graph.value.nodes.filter(node => ids.has(node.personId));
});
function showBranch(event: Event) {
  const id = (event.target as HTMLSelectElement).value;
  if (!id) return;
  lineageDirection.value = "descendants";
  emit("lineage", id);
}
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const highlightIds = computed(() => props.highlightPersonIds ? new Set(props.highlightPersonIds) : null);
const searchNeedle = computed(() => normalize(props.search));
function matching(id: string) {
  if (
    highlightIds.value &&
    !highlightIds.value.has(id)
  )
    return false;
  return (
    !searchNeedle.value ||
    normalize(personName(people.value[id])).includes(searchNeedle.value)
  );
}
function nodeDescription(node: any) {
  const gender = t(genderLabelKey(node.gender));
  const role = node.isPartner
    ? t(partnerLabelKey(node.gender, node.unions?.some((union: any) => union.role === "supplementary")))
    : node.isLineage
      ? t("Membre de la lignée")
      : "";
  const introducer = introducedByName(node);
  const introducedBy = introducer ? t("Présentée par {name}", { name: introducer }) : "";
  const twins = twinNames(node);
  const twinDescription = twins ? t("Jumeau / jumelle de {name}", { name: twins }) : "";
  return [t("Voir la fiche"), personName(people.value[node.personId]), gender, role, introducedBy, twinDescription]
    .filter(Boolean)
    .join(" · ");
}
function twinNames(node: any) {
  return (node.twinPersonIds || [])
    .map((id: string) => people.value[id])
    .filter(Boolean)
    .map((person: any) => personName(person))
    .join(", ");
}
function introducedByName(node: any) {
  const introduction = node.unions?.find(
    (union: any) =>
      union.role === "supplementary" &&
      union.introducedPartnerId === node.personId &&
      union.introducedById,
  );
  return introduction ? personName(people.value[introduction.introducedById]) : "";
}
const unionEdges = computed(() => graph.value.edges.filter((edge: any) => edge.type === "union"));
const supplementaryIntroductions = computed(() =>
  unionEdges.value.filter((edge: any) => edge.role === "supplementary" && edge.introducedById && edge.introducedPartnerId),
);
const parentKinds = computed(() => [...new Set(graph.value.edges.filter((edge: any) => edge.type === "parent").map((edge: any) => edge.kind || "biological"))]);
const unionStatuses = computed(() => [...new Set(unionEdges.value.map((edge: any) => edge.status || "partnered"))]);
const visibleNodes = computed(() =>
  graph.value.nodes.filter(
    (n: any) =>
      maxGeneration.value === "all" ||
      n.generation < Number(maxGeneration.value),
  ),
);
const visibleIds = computed(
  () => new Set(visibleNodes.value.map((n: any) => n.id)),
);
const visibleEdges = computed(() =>
  graph.value.edges.filter(
    (e: any) =>
      visibleIds.value.has(e.source) && visibleIds.value.has(e.target),
  ),
);
const lineageColorEntries = computed(() => {
  return unionEdges.value
    .filter((edge: any) => Number.isInteger(edge.slot))
    .map((edge: any) => ({
      slot: edge.slot as number,
      label: `${personName(people.value[edge.source])} + ${personName(people.value[edge.target])}`,
    }))
    .sort((a: any, b: any) => a.slot - b.slot);
});
const branchZones = computed(() => {
  const rootId = activeRootId.value;
  if (!rootId) return [];
  const rootUnions = visibleEdges.value.filter(
    (edge: any) =>
      edge.type === "union" &&
      (edge.source === rootId || edge.target === rootId),
  );
  const nodesById = new Map(visibleNodes.value.map((node: any) => [node.personId, node]));
  const zones = rootUnions.map((unionEdge: any) => {
    const partnerId = unionEdge.source === rootId ? unionEdge.target : unionEdge.source;
    const memberIds = new Set([partnerId]);
    for (const edge of visibleEdges.value) {
      if (edge.type !== "parent" || edge.branchSlot !== unionEdge.slot) continue;
      if (edge.source !== rootId) memberIds.add(edge.source);
      memberIds.add(edge.target);
    }
    const members = [...memberIds]
      .map((id) => nodesById.get(id))
      .filter(Boolean) as any[];
    if (!members.length) return null;
    const top = Math.min(...members.map((node) => node.y));
    const bottom = Math.max(...members.map((node) => node.y + TREE_CARD_HEIGHT));
    const left = Math.min(...members.map((node) => node.x)) - 32;
    const right = Math.max(...members.map((node) => node.x + TREE_CARD_WIDTH)) + 32;
    return {
      slot: unionEdge.slot,
      left,
      top: Math.max(0, top - 28),
      width: right - left,
      height: bottom - Math.max(0, top - 28) + 28,
      ink: lineageColor(unionEdge.slot),
    };
  }).filter(Boolean) as Array<{
    slot: number;
    left: number;
    top: number;
    width: number;
    height: number;
    ink: string;
  }>;
  // Pedigree collapse can legitimately put one person in two founder branches.
  // Keep the visual tint only where branch areas are disjoint.
  const overlaps = zones.some((zone, index) =>
    zones.slice(index + 1).some((other) =>
      zone.left < other.left + other.width &&
      zone.left + zone.width > other.left,
    ),
  );
  return overlaps ? [] : zones;
});
// Keep the initial mobile tree readable; the overview remains an explicit action.
let viewMode: "auto" | "fit" | "root" | "manual" = "auto";
let resizeObserver: ResizeObserver | null = null;
let observedWidth = 0;
let observedHeight = 0;
const compactControls = ref(false);
function centerRoot(behavior: ScrollBehavior = "auto") {
  const node = graph.value.nodes.find(
    (n: any) => n.personId === activeRootId.value,
  ) || graph.value.nodes[0];
  const element = viewport.value;
  if (!node || !element) return;
  element.scrollTo({
    left: Math.max(0, (node.x + 90) * zoom.value - element.clientWidth / 2),
    top: Math.max(0, node.y * zoom.value - 40),
    behavior,
  });
}
function fitToViewport() {
  if (!viewport.value) return;
  zoom.value = Math.max(
    viewport.value.clientWidth <= 600 ? 0.15 : 0.35,
    Math.min(
      1,
      (viewport.value.clientWidth - 48) / graph.value.width,
      (viewport.value.clientHeight - 70) / graph.value.height,
    ),
  );
  nextTick(() => {
    if (viewport.value) {
      viewport.value.scrollTop = 0;
      viewport.value.scrollLeft = Math.max(
        0,
        (graph.value.width * zoom.value - viewport.value.clientWidth) / 2,
      );
    }
  });
}
function initialView() {
  if (!viewport.value || viewMode !== "auto") return;
  const width = viewport.value.clientWidth;
  const fitScale = Math.min((width - 48) / graph.value.width, (viewport.value.clientHeight - 70) / graph.value.height);
  if (width <= 600 || fitScale < 0.85) {
    zoom.value = width <= 600 ? 1 : 0.9;
    nextTick(() => centerRoot());
  } else fitToViewport();
}
function fit() {
  viewMode = "fit";
  fitToViewport();
}
function treePoint(x: number, y: number, width = viewport.value!.clientWidth) {
  const element = viewport.value!;
  const inset = Math.max(0, (width - graph.value.width * zoom.value) / 2);
  return {
    x: (element.scrollLeft + x - inset) / zoom.value,
    y: (element.scrollTop + y) / zoom.value,
  };
}
function zoomAt(scale: number, point: { x: number; y: number }, x: number, y: number) {
  const element = viewport.value;
  if (!element) return;
  viewMode = "manual";
  zoom.value = Math.max(0.15, Math.min(1.6, Math.round(scale * 100) / 100));
  nextTick(() => {
    const inset = Math.max(0, (element.clientWidth - graph.value.width * zoom.value) / 2);
    element.scrollLeft = point.x * zoom.value + inset - x;
    element.scrollTop = point.y * zoom.value - y;
  });
}
function changeZoom(delta: number) {
  if (!viewport.value) return;
  const x = viewport.value.clientWidth / 2;
  const y = viewport.value.clientHeight / 2;
  zoomAt(zoom.value + delta, treePoint(x, y), x, y);
}
function zoomKey(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === "+" || event.key === "-") {
    event.preventDefault();
    changeZoom(event.key === "+" ? 0.1 : -0.1);
  }
}
let pinch: { distance: number; scale: number; point: { x: number; y: number } } | null = null;
function pinchZoom(event: TouchEvent) {
  if (event.type === "touchmove") viewMode = "manual";
  if (event.touches.length !== 2 || !viewport.value) {
    pinch = null;
    return;
  }
  if (event.cancelable) event.preventDefault();
  const first = event.touches[0]!;
  const second = event.touches[1]!;
  const rect = viewport.value.getBoundingClientRect();
  const x = (first.clientX + second.clientX) / 2 - rect.left;
  const y = (first.clientY + second.clientY) / 2 - rect.top;
  const distance = Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
  if (!pinch) {
    pinch = { distance: Math.max(1, distance), scale: zoom.value, point: treePoint(x, y) };
    return;
  }
  zoomAt(pinch.scale * distance / pinch.distance, pinch.point, x, y);
}
function focusRoot() {
  viewMode = "root";
  zoom.value = 1;
  nextTick(() => centerRoot("smooth"));
}
async function printTree() {
  if (isFullscreen.value) await toggleFullscreen();
  printReady.value = false;
  currentSheet.value = 1;
  sheetCount.value = 0;
  actualSize.value = false;
  printDocument.value = buildPrintDocument({
    familyName: props.familyName || t("Notre famille"),
    treeTitle: lineagePerson.value
      ? t("Lignée de {name}", { name: personName(lineagePerson.value) })
      : t("Notre arbre généalogique"),
    locale: locale.value,
    intlLocale: intlLocale.value,
    persons: treePersons.value,
    nodes: visibleNodes.value,
    edges: visibleEdges.value,
    twinLinks: treeTwinLinks.value,
    rootPersonId: activeRootId.value,
    translate: t,
  });
}
function preparePreview() {
  const frame = printFrame.value;
  const doc = frame?.contentDocument;
  const sheets = doc?.querySelectorAll<HTMLElement>(".sheet");
  if (!frame || !doc || !sheets?.length) return;
  sheetCount.value = sheets.length;
  const width = sheets[0]!.offsetWidth;
  doc.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closePreview();
  });
  doc.addEventListener("click", (event) => {
    const link = (event.target as Element | null)?.closest("a[href^='#']");
    if (!link) return;
    event.preventDefault();
    const destination = doc.getElementById(link.getAttribute("href")!.slice(1));
    if (!destination) return;
    doc.querySelector(".highlighted")?.classList.remove("highlighted");
    destination.classList.add("highlighted");
    const sheet = destination.closest(".sheet");
    if (sheet) currentSheet.value = Number(sheet.id.slice(5));
    destination.scrollIntoView({ block: "center", inline: "center" });
  });
  doc.addEventListener("scroll", () => {
    const selected = sheets[currentSheet.value - 1]?.getBoundingClientRect();
    if (selected && selected.top >= -1 && selected.bottom <= frame.clientHeight + 1) return;
    const active = doc.elementFromPoint(10, frame.clientHeight / 2)?.closest(".sheet");
    if (active) currentSheet.value = Number(active.id.slice(5));
  }, { passive: true });
  previewObserver?.disconnect();
  previewObserver = new ResizeObserver(() => {
    const scale = Math.min(1, frame.clientWidth / width);
    doc.documentElement.style.setProperty("--preview-scale", String(scale));
  });
  previewObserver.observe(frame);
  printReady.value = true;
}
function showSheet(page: number) {
  const target = printFrame.value?.contentDocument?.getElementById(`page-${page}`);
  currentSheet.value = page;
  target?.scrollIntoView({ block: "start", inline: "nearest" });
}
function togglePreviewSize() {
  actualSize.value = !actualSize.value;
  printFrame.value?.contentDocument?.documentElement.classList.toggle("actual-size", actualSize.value);
  showSheet(currentSheet.value);
}
function closePreview() {
  previewObserver?.disconnect();
  printDocument.value = "";
}
function observeViewport() {
  resizeObserver?.disconnect();
  const element = viewport.value;
  if (!element) return;
  observedWidth = element.clientWidth;
  observedHeight = element.clientHeight;
  compactControls.value = observedWidth <= 620;
  resizeObserver ||= new ResizeObserver(() => {
    if (!viewport.value) return;
    const width = viewport.value.clientWidth;
    const height = viewport.value.clientHeight;
    if (width === observedWidth && height === observedHeight) return;
    if (viewMode === "fit") fitToViewport();
    else if (viewMode === "root") nextTick(() => centerRoot());
    else if (viewMode === "manual") {
      const center = treePoint(observedWidth / 2, observedHeight / 2, observedWidth);
      zoomAt(zoom.value, center, width / 2, height / 2);
    } else initialView();
    observedWidth = width;
    observedHeight = height;
    compactControls.value = width <= 620;
  });
  resizeObserver.observe(element);
  nextTick(initialView);
}
function setFallbackFullscreen(active: boolean) {
  fallbackFullscreen.value = active;
  document.body.classList.toggle("tree-fullscreen-open", active);
}
function syncFullscreen() {
  nativeFullscreen.value = document.fullscreenElement === panel.value;
  if (nativeFullscreen.value) setFallbackFullscreen(false);
  nextTick(() => {
    initialView();
  });
}
async function toggleFullscreen() {
  const element = panel.value;
  if (!element) return;
  if (nativeFullscreen.value) {
    await document.exitFullscreen().catch(() => undefined);
    return;
  }
  if (fallbackFullscreen.value) {
    setFallbackFullscreen(false);
    return;
  }
  if (document.fullscreenEnabled && element.requestFullscreen) {
    try {
      await element.requestFullscreen();
      nativeFullscreen.value = true;
      return;
    } catch {
      /* A fixed viewport remains available when native fullscreen is refused. */
    }
  }
  setFallbackFullscreen(true);
  nextTick(() => {
    initialView();
  });
}
async function selectPerson(personId: string) {
  if (nativeFullscreen.value)
    await document.exitFullscreen().catch(() => undefined);
  else if (fallbackFullscreen.value) setFallbackFullscreen(false);
  emit("select", personId);
}
function fullscreenKeydown(event: KeyboardEvent) {
  if (
    event.key === "Escape" &&
    fallbackFullscreen.value &&
    !document.fullscreenElement
  )
    setFallbackFullscreen(false);
}
onMounted(() => {
  observeViewport();
  document.addEventListener("fullscreenchange", syncFullscreen);
  document.addEventListener("keydown", fullscreenKeydown);
});
onBeforeUnmount(() => {
  previewObserver?.disconnect();
  resizeObserver?.disconnect();
  document.removeEventListener("fullscreenchange", syncFullscreen);
  document.removeEventListener("keydown", fullscreenKeydown);
  setFallbackFullscreen(false);
  if (document.fullscreenElement === panel.value)
    document.exitFullscreen().catch(() => undefined);
});
watch(viewport, observeViewport, { flush: "post" });
watch(lineageActive, active => {
  if (!active) lineageDirection.value = "all";
});
watch(
  () => [activeRootId.value, lineageDirection.value],
  () => {
    maxGeneration.value = "all";
    viewMode = "auto";
    nextTick(initialView);
  },
);
watch(
  () => [props.persons.length, props.unions.length, props.parentLinks.length],
  () => { if (viewMode === "auto") nextTick(initialView); },
);
let startX = 0,
  startY = 0,
  scrollX = 0,
  scrollY = 0,
  dragging = false;
function dragStart(event: PointerEvent) {
  if (
    (event.target as HTMLElement).closest("button") ||
    event.pointerType === "touch" ||
    !viewport.value
  )
    return;
  dragging = true;
  viewMode = "manual";
  startX = event.clientX;
  startY = event.clientY;
  scrollX = viewport.value.scrollLeft;
  scrollY = viewport.value.scrollTop;
  viewport.value.setPointerCapture(event.pointerId);
}
function dragMove(event: PointerEvent) {
  if (!dragging || !viewport.value) return;
  viewport.value.scrollLeft = scrollX + startX - event.clientX;
  viewport.value.scrollTop = scrollY + startY - event.clientY;
}
function dragEnd() {
  dragging = false;
}
</script>
<template>
  <section
    ref="panel"
    class="tree-panel"
    :class="{ 'tree-panel-expanded': fallbackFullscreen }"
    :aria-label="t('Arbre généalogique de la famille')"
  >
    <div class="tree-panel-header">
      <div class="tree-panel-title">
        <span class="small-icon purple"><GitBranch :size="18" /></span>
        <div>
          <h2>
            {{
              lineagePerson
                ? t("Lignée de {name}", { name: personName(lineagePerson) })
                : t("Notre arbre généalogique")
            }}
          </h2>
          <span>
            {{ treePersons.length }}
            {{ t(treePersons.length > 1 ? "personnes" : "personne") }}
            {{
              lineagePerson
                ? t("dans cette vue")
                : `· ${t("fratries de l’aîné au plus jeune")}`
            }}
          </span>
        </div>
      </div>
      <div class="tree-header-controls">
        <label v-if="!lineagePerson && branchParents.length > 1" class="select-inline lineage-direction">
          <span class="sr-only">{{ t("Afficher une branche") }}</span>
          <select @change="showBranch">
            <option value="">{{ t(compactControls ? "Branches" : "Toutes les branches") }}</option>
            <option v-for="node in branchParents" :key="node.personId" :value="node.personId">
              {{ personName(people[node.personId]) }} · G{{ node.generation + 1 }}
            </option>
          </select>
        </label>
        <label v-if="lineagePerson" class="select-inline lineage-direction">
          <span class="sr-only">{{ t("Partie de la lignée affichée") }}</span>
          <select v-model="lineageDirection">
            <option value="all">{{ t("Lignée complète") }}</option>
            <option value="ancestors">{{ t("Ascendants") }}</option>
            <option value="descendants">{{ t("Descendants") }}</option>
          </select>
        </label>
        <label class="select-inline"
          ><span class="sr-only">{{ t("Générations affichées") }}</span
          ><select v-model="maxGeneration">
            <option value="all">{{ t(compactControls ? "Générations" : "Toutes les générations") }}</option>
            <option v-for="n in generationCount" :key="n" :value="String(n)">
              {{ n }} {{ t("génération") }}{{ n > 1 && locale === "fr" ? "s" : "" }}
            </option>
          </select></label
        >
        <button
          v-if="lineagePerson"
          class="icon-btn"
          type="button"
          :aria-label="t('Quitter la vue de cette lignée')"
          :title="t('Revenir à l’arbre complet')"
          @click="emit('clearLineage')"
        >
          <X :size="17" />
        </button>
      </div>
    </div>
    <div v-if="!treePersons.length" class="empty-state tree-empty">
      <span class="empty-icon"><Sprout :size="35" /></span>
      <h3>{{ t("Tout commence par une personne.") }}</h3>
      <p>
        {{ t("Ajoutez le patriarche, la matriarche ou la personne à l’origine de votre histoire.") }}
      </p>
      <slot name="empty-action" />
    </div>
    <div
      v-else
      ref="viewport"
      class="tree-viewport"
      role="region"
      :aria-label="t('Arbre généalogique de la famille')"
      tabindex="0"
      @keydown="zoomKey"
      @wheel.passive="viewMode = 'manual'"
      @touchstart="pinchZoom"
      @touchmove="pinchZoom"
      @touchend="pinch = null"
      @touchcancel="pinch = null"
      @pointerdown="dragStart"
      @pointermove="dragMove"
      @pointerup="dragEnd"
      @pointercancel="dragEnd"
    >
      <div
        class="tree-scale-space"
        :style="{
          width: `${graph.width * zoom}px`,
          height: `${graph.height * zoom}px`,
          minWidth: '100%',
        }"
      >
        <div
          class="tree-stage"
          :style="{
            width: `${graph.width}px`,
            height: `${graph.height}px`,
            transform: `scale(${zoom})`,
            left:
              viewport && graph.width * zoom < viewport.clientWidth
                ? `${(viewport.clientWidth - graph.width * zoom) / 2}px`
                : '0',
          }"
        >
          <div
            v-for="zone in branchZones"
            :key="`branch-zone-${zone.slot}`"
            class="tree-branch-zone"
            aria-hidden="true"
            :style="{
              left: `${zone.left}px`,
              top: `${zone.top}px`,
              width: `${zone.width}px`,
              height: `${zone.height}px`,
              borderColor: zone.ink,
              backgroundColor: `color-mix(in srgb, ${zone.ink} 4%, transparent)`,
            }"
          />
          <svg
            class="tree-lines"
            :width="graph.width"
            :height="graph.height"
            aria-hidden="true"
          >
            <g
              v-for="edge in visibleEdges"
              :key="edge.id"
            >
              <path
                :d="edge.path"
                class="tree-edge"
                :style="{
                  stroke: edge.type === 'union'
                    ? unionColor(edge.slot)
                    : edge.branchSlot !== undefined
                      ? lineageColor(edge.branchSlot)
                      : parentColor(edge.kind),
                  strokeWidth: edge.type === 'union' ? 3.5 : 4,
                  strokeDasharray: edge.type === 'union' ? unionDash(edge.status) || undefined : parentDash(edge.kind) || undefined,
                }"
              />
              <g v-if="edge.type === 'union'" class="union-edge-label">
                <rect
                  :x="(edge.labelX || 0) - 14"
                  :y="(edge.labelY || 0) - 9"
                  width="28"
                  height="18"
                  rx="7"
                  :stroke="unionColor(edge.slot)"
                  fill="none"
                />
                <text
                  :x="edge.labelX"
                  :y="(edge.labelY || 0) + 4"
                  text-anchor="middle"
                  :fill="unionColor(edge.slot)"
                >U{{ edge.number }}</text>
              </g>
            </g>
          </svg>
          <button
            v-for="node in visibleNodes"
            :key="node.id"
            class="person-node"
            :class="{
              'node-root': node.personId === activeRootId,
              'node-selected': node.personId === selectedId,
              'node-dim': !matching(node.personId),
              [genderClass(node.gender)]: true,
              'node-partner': node.isPartner,
              'node-lineage': node.isLineage,
              'node-has-twin': Boolean(node.twinPersonIds?.length),
            }"
            :style="{ left: node.x + 'px', top: node.y + 'px' }"
            :aria-label="nodeDescription(node)"
            :title="personName(people[node.personId])"
            @click="selectPerson(node.personId)"
          >
            <span v-if="node.personId === activeRootId" class="root-tag"
              ><Sprout :size="11" />
              {{ lineagePerson ? t("Personne recherchée") : t("À l’origine de l’arbre") }}</span
            >
            <span
              v-if="node.twinPersonIds?.length"
              class="node-twin-marker"
              :title="t('Jumeau / jumelle de {name}', { name: twinNames(node) })"
              aria-hidden="true"
            ><UsersRound :size="14" /><span>×2</span></span>
            <div class="node-person">
              <Portrait
                :person="people[node.personId]"
                :src="photoUrl(people[node.personId])"
                size="node"
              />
              <div>
                <strong>{{ people[node.personId]?.firstName }}</strong
                ><span>{{ people[node.personId]?.lastName }}</span>
              </div>
            </div>
            <div class="node-identity">
              <span class="node-gender-tag">{{ t(genderLabelKey(node.gender)) }}</span>
              <span v-if="node.isPartner" class="node-partner-tag">
                {{ t(partnerLabelKey(node.gender, node.unions?.some((union: any) => union.role === 'supplementary'))) }}
              </span>
              <span v-else-if="node.isLineage" class="node-lineage-tag">{{ t("Membre de la lignée") }}</span>
            </div>
            <div
              v-if="introducedByName(node)"
              class="node-introduction"
              :title="t('Présentée par {name}', { name: introducedByName(node) })"
            >
              <span aria-hidden="true">↖</span>
              <span>{{ t("Présentée par {name}", { name: introducedByName(node) }) }}</span>
            </div>
            <div v-if="node.unions?.length" class="node-union-tags">
              <span
                v-for="relationship in node.unions"
                :key="relationship.id"
                class="node-union-tag"
                :title="t(unionStatusKey(relationship.status))"
                :style="{ '--union-ink': unionColor(relationship.slot) }"
              >U{{ relationship.number }} · {{ t(unionStatusKey(relationship.status)) }}</span>
            </div>
            <div class="node-meta">
              <span>{{ lifeDates(people[node.personId], locale) }}</span
              ><span v-if="!node.isPartner" class="node-gen">G{{ node.generation + 1 }}</span>
            </div>
          </button>
        </div>
      </div>
    </div>
    <details v-if="graph.edges.length" class="tree-key">
      <summary>{{ t("Légende des couleurs et des liens") }}</summary>
      <div class="tree-key-content">
        <section>
          <h3>{{ t("Personnes") }}</h3>
          <div class="tree-key-items">
            <span class="tree-key-person gender-male"><i />{{ t("Homme") }}</span>
            <span class="tree-key-person gender-female"><i />{{ t("Femme") }}</span>
            <span class="tree-key-person gender-other"><i />{{ t("Autre") }}</span>
            <span class="tree-key-person gender-unspecified"><i />{{ t("Non précisé") }}</span>
            <span class="tree-key-person is-partner"><i />{{ t("Compagne ou compagnon · hors lignée directe") }}</span>
            <span class="tree-key-person is-lineage"><i />{{ t("Membre de la lignée") }}</span>
          </div>
        </section>
        <section v-if="treeTwinLinks.length">
          <h3>{{ t("Jumeaux / jumelles") }}</h3>
          <div class="tree-union-key-list">
            <span v-for="link in treeTwinLinks" :key="link.id">
              <UsersRound :size="14" aria-hidden="true" />
              {{ personName(people[link.personIds[0]]) }} + {{ personName(people[link.personIds[1]]) }}
            </span>
          </div>
          <p class="tree-key-note">{{ t("Ces liens sont déclarés manuellement et ne sont jamais déduits des dates de naissance.") }}</p>
        </section>
        <section>
          <h3>{{ t("Filiations") }}</h3>
          <div class="tree-key-items">
            <span v-for="kind in parentKinds" :key="kind" class="tree-key-link">
              <svg width="22" height="8" aria-hidden="true"><line x1="0" y1="4" x2="22" y2="4" :stroke="parentColor(kind)" stroke-width="4" :stroke-dasharray="parentDash(kind) || undefined" /></svg>{{ t(parentKindKey(kind)) }}
            </span>
          </div>
          <p class="tree-key-note">{{ t("Deux parents déclarés partagent un connecteur unique vers l’enfant.") }}</p>
        </section>
        <section v-if="lineageColorEntries.length">
          <h3>{{ t("Couleurs des lignées") }}</h3>
          <div class="tree-key-items">
            <span v-for="entry in lineageColorEntries" :key="entry.slot" class="tree-key-link">
              <svg width="26" height="8" aria-hidden="true"><line x1="0" y1="4" x2="26" y2="4" :stroke="lineageColor(entry.slot)" stroke-width="4" /></svg>
              {{ entry.label }}
            </span>
          </div>
          <p class="tree-key-note">{{ t("La couleur de chaque lignée suit ses descendants.") }}</p>
        </section>
        <section>
          <h3>{{ t("Types d’union") }}</h3>
          <div class="tree-key-items">
            <span v-for="status in unionStatuses" :key="status" class="tree-key-link">
              <svg width="22" height="8" aria-hidden="true"><line x1="0" y1="4" x2="22" y2="4" :stroke="unionColor(0)" stroke-width="3.5" :stroke-dasharray="unionDash(status) || undefined" /></svg>{{ t(unionStatusKey(status)) }}
            </span>
          </div>
        </section>
        <section v-if="unionEdges.length">
          <h3>{{ t("Unions de cet arbre") }}</h3>
          <div class="tree-union-key-list">
            <span v-for="edge in unionEdges" :key="edge.id">
              <i :style="{ backgroundColor: unionColor(edge.slot) }">U{{ edge.number }}</i>
              {{ personName(people[edge.source]) }} + {{ personName(people[edge.target]) }}
              · {{ t(unionStatusKey(edge.status)) }}
            </span>
          </div>
          <p class="tree-key-note">{{ t("La couleur de l’union se prolonge dans sa branche de descendance.") }}</p>
        </section>
        <section v-if="supplementaryIntroductions.length">
          <h3>{{ t("Présentations au patriarche") }}</h3>
          <div class="tree-union-key-list">
            <span v-for="edge in supplementaryIntroductions" :key="edge.id">
              {{ personName(people[edge.introducedById || ""]) }} <b aria-hidden="true">→</b> {{ personName(people[edge.introducedPartnerId || ""]) }}
            </span>
          </div>
          <p class="tree-key-note">{{ t("La flèche montre qui a présenté la partenaire au patriarche ; elle ne représente pas une filiation.") }}</p>
        </section>
      </div>
    </details>
    <footer class="tree-footer">
      <div class="tree-legend">
        <span><i class="legend-parent" />{{ t("Filiation") }}</span
        ><span><i class="legend-union" />{{ t("Union") }}</span
        ><span v-if="treeTwinLinks.length"><UsersRound :size="14" />{{ t("Jumeaux / jumelles") }}</span
        ><span v-if="supplementaryIntroductions.length"><i class="legend-introduction" />{{ t("Présentation") }}</span
        ><span class="tree-help"
          ><Move :size="13" />{{ t("Déplacez-vous dans l’arbre") }}</span
        >
      </div>
      <div class="zoom-controls">
        <button
          class="icon-btn"
          :aria-label="t('Dézoomer')"
          @click="changeZoom(-0.1)"
        >
          <Minus :size="16" /></button
        ><span>{{ Math.round(zoom * 100) }} %</span
        ><button class="icon-btn" :aria-label="t('Zoomer')" @click="changeZoom(0.1)">
          <Plus :size="16" /></button
        ><span class="control-divider" /><button
          class="icon-btn"
          :aria-label="t('Ajuster l’arbre à l’écran')"
          :title="t('Ajuster l’arbre à l’écran')"
          @click="fit"
        >
          <Maximize :size="17" /></button
        ><button
          class="icon-btn"
          :aria-label="t('Centrer sur l’origine de l’arbre')"
          :title="lineagePerson ? t('Recentrer la personne recherchée') : t('Retrouver l’origine')"
          @click="focusRoot"
        >
          <LocateFixed :size="17" />
        </button><span class="control-divider" /><button
          v-if="visibleNodes.length"
          class="tree-print-control"
          type="button"
          :aria-label="t('Imprimer l’arbre en PDF')"
          :title="t('Imprimer l’arbre en PDF')"
          @click="printTree"
        >
          <Printer :size="17" />
          <span>{{ t("Imprimer en PDF") }}</span>
        </button><span class="control-divider" /><button
          class="tree-fullscreen-control"
          type="button"
          :aria-label="t(isFullscreen ? 'Quitter le grand écran' : 'Afficher l’arbre en grand écran')"
          :title="t(isFullscreen ? 'Quitter le grand écran' : 'Afficher l’arbre en grand écran')"
          :aria-pressed="isFullscreen"
          @click="toggleFullscreen"
        >
          <Minimize2 v-if="isFullscreen" :size="17" />
          <Maximize2 v-else :size="17" />
          <span>{{ t(isFullscreen ? "Quitter le grand écran" : "Grand écran") }}</span>
        </button>
      </div>
    </footer>
    <AppDialog
      v-if="printDocument"
      :title="t('Imprimer ou enregistrer en PDF')"
      @close="closePreview"
    >
      <iframe
        ref="printFrame"
        class="tree-print-preview"
        :title="t('Aperçu de l’arbre')"
        :srcdoc="printDocument"
        tabindex="-1"
        @load="preparePreview"
      />
      <div class="dialog-actions">
        <div v-if="sheetCount > 1" class="print-navigation">
          <button type="button" class="icon-btn" :aria-label="t('Feuille précédente')" :disabled="currentSheet === 1" @click="showSheet(currentSheet - 1)">
            <ChevronLeft :size="18" />
          </button>
          <span aria-live="polite">{{ t("Feuille {current} sur {total}", { current: currentSheet, total: sheetCount }) }}</span>
          <button type="button" class="icon-btn" :aria-label="t('Feuille suivante')" :disabled="currentSheet === sheetCount" @click="showSheet(currentSheet + 1)">
            <ChevronRight :size="18" />
          </button>
        </div>
        <button type="button" class="btn secondary" :disabled="!printReady" @click="togglePreviewSize">
          <Minus v-if="actualSize" :size="16" />
          <Plus v-else :size="16" />
          {{ t(actualSize ? "Ajuster" : "Agrandir") }}
        </button>
        <button
          type="button"
          class="btn primary"
          :disabled="!printReady"
          @click="printFrame?.contentWindow?.print()"
        >
          <Printer :size="17" />{{ t("Imprimer en PDF") }}
        </button>
      </div>
    </AppDialog>
  </section>
</template>
