<script setup lang="ts">
import {
  getLineagePersonIds,
  layoutTree,
  personName,
  lifeDates,
} from "@racines/domain";
import {
  Minus,
  Plus,
  Maximize,
  LocateFixed,
  GitBranch,
  Move,
  Sprout,
  X,
} from "lucide-vue-next";
const props = defineProps<{
  persons: any[];
  unions: any[];
  parentLinks: any[];
  rootPersonId?: string;
  search: string;
  photoUrl: (p: any) => string;
  selectedId?: string;
  highlightPersonIds?: string[] | null;
  lineagePersonId?: string;
}>();
const emit = defineEmits<{
  select: [id: string];
  add: [];
  clearLineage: [];
}>();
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
const activeRootId = computed(() =>
  lineageActive.value ? props.lineagePersonId : props.rootPersonId,
);
const graph = computed(() =>
  layoutTree({
    persons: treePersons.value,
    unions: treeUnions.value,
    parentLinks: treeParentLinks.value,
    rootPersonId: activeRootId.value,
  }),
);
const viewport = ref<HTMLElement | null>(null);
const zoom = ref(0.8);
const maxGeneration = ref("all");
const generationCount = computed(
  () => Math.max(0, ...graph.value.nodes.map((n: any) => n.generation)) + 1,
);
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
function matching(id: string) {
  if (
    props.highlightPersonIds &&
    !props.highlightPersonIds.includes(id)
  )
    return false;
  return (
    !props.search ||
    normalize(personName(people.value[id])).includes(normalize(props.search))
  );
}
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
// Keep the initial mobile tree readable; the overview remains an explicit action.
let userAdjustedView = false;
let resizeObserver: ResizeObserver | null = null;
let observedWidth = 0;
let observedHeight = 0;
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
  if (!viewport.value || userAdjustedView) return;
  if (viewport.value.clientWidth <= 600) {
    zoom.value = 1;
    nextTick(() => centerRoot());
  } else fitToViewport();
}
function fit() {
  userAdjustedView = true;
  fitToViewport();
}
function changeZoom(delta: number) {
  userAdjustedView = true;
  zoom.value = Math.max(
    0.3,
    Math.min(1.6, Math.round((zoom.value + delta) * 100) / 100),
  );
}
function focusRoot() {
  userAdjustedView = true;
  zoom.value = 1;
  nextTick(() => centerRoot("smooth"));
}
function observeViewport() {
  resizeObserver?.disconnect();
  const element = viewport.value;
  if (!element) return;
  observedWidth = element.clientWidth;
  observedHeight = element.clientHeight;
  resizeObserver ||= new ResizeObserver(() => {
    if (!viewport.value) return;
    const width = viewport.value.clientWidth;
    const height = viewport.value.clientHeight;
    if (width === observedWidth && height === observedHeight) return;
    observedWidth = width;
    observedHeight = height;
    if (!userAdjustedView) initialView();
  });
  resizeObserver.observe(element);
  nextTick(initialView);
}
onMounted(observeViewport);
onBeforeUnmount(() => resizeObserver?.disconnect());
watch(viewport, observeViewport, { flush: "post" });
watch(
  () => [activeRootId.value, lineageDirection.value],
  () => {
    maxGeneration.value = "all";
    userAdjustedView = false;
    nextTick(initialView);
  },
);
watch(
  () => [props.persons.length, props.unions.length, props.parentLinks.length],
  () => { if (!userAdjustedView) nextTick(initialView); },
);
let startX = 0,
  startY = 0,
  scrollX = 0,
  scrollY = 0,
  dragging = false,
  moved = false;
function dragStart(event: PointerEvent) {
  if (
    (event.target as HTMLElement).closest("button") ||
    event.pointerType === "touch" ||
    !viewport.value
  )
    return;
  dragging = true;
  moved = false;
  startX = event.clientX;
  startY = event.clientY;
  scrollX = viewport.value.scrollLeft;
  scrollY = viewport.value.scrollTop;
  viewport.value.setPointerCapture(event.pointerId);
}
function dragMove(event: PointerEvent) {
  if (!dragging || !viewport.value) return;
  moved = true;
  viewport.value.scrollLeft = scrollX + startX - event.clientX;
  viewport.value.scrollTop = scrollY + startY - event.clientY;
}
function dragEnd() {
  dragging = false;
}
</script>
<template>
  <section class="tree-panel" aria-label="Arbre généalogique de la famille">
    <div class="tree-panel-header">
      <div class="tree-panel-title">
        <span class="small-icon purple"><GitBranch :size="18" /></span>
        <div>
          <h2>
            {{
              lineagePerson
                ? `Lignée de ${personName(lineagePerson)}`
                : "Notre arbre généalogique"
            }}
          </h2>
          <span>
            {{ treePersons.length }} personne{{ treePersons.length > 1 ? "s" : "" }}
            {{
              lineagePerson
                ? "dans cette vue"
                : "· fratries de l’aîné au plus jeune"
            }}
          </span>
        </div>
      </div>
      <div class="tree-header-controls">
        <label v-if="lineagePerson" class="select-inline lineage-direction">
          <span class="sr-only">Partie de la lignée affichée</span>
          <select v-model="lineageDirection">
            <option value="all">Lignée complète</option>
            <option value="ancestors">Ascendants</option>
            <option value="descendants">Descendants</option>
          </select>
        </label>
        <label class="select-inline"
          ><span class="sr-only">Générations affichées</span
          ><select v-model="maxGeneration">
            <option value="all">Toutes les générations</option>
            <option v-for="n in generationCount" :key="n" :value="String(n)">
              {{ n }} génération{{ n > 1 ? "s" : "" }}
            </option>
          </select></label
        >
        <button
          v-if="lineagePerson"
          class="icon-btn"
          type="button"
          aria-label="Quitter la vue de cette lignée"
          title="Revenir à l’arbre complet"
          @click="emit('clearLineage')"
        >
          <X :size="17" />
        </button>
      </div>
    </div>
    <div v-if="!treePersons.length" class="empty-state tree-empty">
      <span class="empty-icon"><Sprout :size="35" /></span>
      <h3>Tout commence par une personne.</h3>
      <p>
        Ajoutez le patriarche, la matriarche ou la personne à l’origine de votre
        histoire.
      </p>
      <slot name="empty-action" />
    </div>
    <div
      v-else
      ref="viewport"
      class="tree-viewport"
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
          <svg
            class="tree-lines"
            :width="graph.width"
            :height="graph.height"
            aria-hidden="true"
          >
            <path
              v-for="edge in visibleEdges"
              :key="edge.id"
              :d="edge.path"
              fill="none"
              :class="[
                'tree-edge',
                edge.type === 'union' ? 'tree-edge-union' : '',
                edge.kind === 'adoptive' ? 'tree-edge-adoptive' : '',
                edge.kind === 'guardian' ? 'tree-edge-guardian' : '',
              ]"
            />
          </svg>
          <button
            v-for="node in visibleNodes"
            :key="node.id"
            class="person-node"
            :class="{
              'node-root': node.personId === activeRootId,
              'node-selected': node.personId === selectedId,
              'node-dim': !matching(node.personId),
              'node-female': people[node.personId]?.gender === 'female',
            }"
            :style="{ left: node.x + 'px', top: node.y + 'px' }"
            :aria-label="`Voir la fiche de ${personName(people[node.personId])}`"
            @click="emit('select', node.personId)"
          >
            <span v-if="node.personId === activeRootId" class="root-tag"
              ><Sprout :size="11" />
              {{ lineagePerson ? "Personne recherchée" : "À l’origine de l’arbre" }}</span
            >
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
            <div class="node-meta">
              <span>{{ lifeDates(people[node.personId]) }}</span
              ><span class="node-gen">G{{ node.generation + 1 }}</span>
            </div>
          </button>
        </div>
      </div>
    </div>
    <footer class="tree-footer">
      <div class="tree-legend">
        <span><i class="legend-parent" />Filiation</span
        ><span><i class="legend-union" />Union</span
        ><span class="tree-help"
          ><Move :size="13" />Déplacez-vous dans l’arbre</span
        >
      </div>
      <div class="zoom-controls">
        <button
          class="icon-btn"
          aria-label="Dézoomer"
          @click="changeZoom(-0.1)"
        >
          <Minus :size="16" /></button
        ><span>{{ Math.round(zoom * 100) }} %</span
        ><button class="icon-btn" aria-label="Zoomer" @click="changeZoom(0.1)">
          <Plus :size="16" /></button
        ><span class="control-divider" /><button
          class="icon-btn"
          aria-label="Ajuster l’arbre à l’écran"
          title="Ajuster à l’écran"
          @click="fit"
        >
          <Maximize :size="17" /></button
        ><button
          class="icon-btn"
          aria-label="Centrer sur l’origine de l’arbre"
          :title="lineagePerson ? 'Recentrer la personne recherchée' : 'Retrouver l’origine'"
          @click="focusRoot"
        >
          <LocateFixed :size="17" />
        </button>
      </div>
    </footer>
  </section>
</template>
