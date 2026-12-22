<script setup lang="ts">
import {
  GitBranch,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UserRound,
} from "lucide-vue-next";
import { layoutTree, lifeDates, personName } from "@racines/domain";

const props = withDefaults(
  defineProps<{
    modelValue: string;
    persons: any[];
    unions: any[];
    parentLinks: any[];
    rootPersonId?: string;
    photoUrl: (person: any) => string;
    showResults?: boolean;
    placeholder?: string;
  }>(),
  {
    showResults: true,
    rootPersonId: "",
    placeholder: "Nom, prénom, lieu ou année…",
  },
);
const emit = defineEmits<{
  "update:modelValue": [value: string];
  filter: [ids: string[] | null];
  select: [id: string];
  lineage: [id: string];
}>();

const filtersOpen = ref(false);
const gender = ref("all");
const lifeStatus = ref("all");
const generation = ref("all");
const query = computed({
  get: () => props.modelValue,
  set: (value: string) => emit("update:modelValue", value),
});
const graph = computed(() =>
  layoutTree({
    persons: props.persons,
    unions: props.unions,
    parentLinks: props.parentLinks,
    rootPersonId: props.rootPersonId,
  }),
);
const generationByPerson = computed(
  () =>
    new Map(
      graph.value.nodes.map((node: any) => [node.personId, node.generation]),
    ),
);
const generations = computed(() =>
  [...new Set(graph.value.nodes.map((node: any) => node.generation))].sort(
    (a: any, b: any) => a - b,
  ),
);
const normalize = (value: unknown) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr");
const activeFilterCount = computed(
  () =>
    Number(gender.value !== "all") +
    Number(lifeStatus.value !== "all") +
    Number(generation.value !== "all"),
);
const active = computed(
  () => Boolean(query.value.trim()) || activeFilterCount.value > 0,
);
const filtered = computed(() => {
  const needle = normalize(query.value.trim());
  return [...props.persons]
    .filter((person) => {
      const searchable = normalize(
        [
          personName(person),
          person.birthDate,
          person.deathDate,
          person.birthPlace,
          person.location,
          person.occupation,
        ].join(" "),
      );
      if (needle && !searchable.includes(needle)) return false;
      if (gender.value !== "all" && person.gender !== gender.value)
        return false;
      if (lifeStatus.value === "deceased" && !person.deathDate) return false;
      if (lifeStatus.value === "unknown" && person.deathDate) return false;
      if (
        generation.value !== "all" &&
        generationByPerson.value.get(person.id) !== Number(generation.value)
      )
        return false;
      return true;
    })
    .sort((a, b) => personName(a).localeCompare(personName(b), "fr"));
});
const visibleResults = computed(() => filtered.value.slice(0, 40));

watch(
  [filtered, active],
  ([items, isActive]) =>
    emit(
      "filter",
      isActive ? (items as any[]).map((person) => person.id) : null,
    ),
  { immediate: true },
);

function reset() {
  query.value = "";
  gender.value = "all";
  lifeStatus.value = "all";
  generation.value = "all";
}
</script>

<template>
  <section class="person-finder" aria-label="Rechercher et filtrer les membres">
    <div class="person-finder-toolbar">
      <div class="search-field">
        <Search :size="18" />
        <input
          v-model="query"
          type="search"
          :placeholder="placeholder"
          aria-label="Rechercher une personne dans cette famille"
        />
        <kbd>/</kbd>
      </div>
      <button
        class="btn secondary finder-filter-button"
        type="button"
        :aria-expanded="filtersOpen"
        @click="filtersOpen = !filtersOpen"
      >
        <SlidersHorizontal :size="16" />Filtres
        <span v-if="activeFilterCount" class="filter-count">{{ activeFilterCount }}</span>
      </button>
      <button
        v-if="active"
        class="text-action finder-reset"
        type="button"
        @click="reset"
      >
        <RotateCcw :size="14" />Tout effacer
      </button>
      <span class="finder-result-count" aria-live="polite">
        {{ filtered.length }} personne{{ filtered.length > 1 ? "s" : "" }}
      </span>
    </div>

    <div v-if="filtersOpen" class="person-filter-grid">
      <label>
        Genre
        <select v-model="gender">
          <option value="all">Tous les genres</option>
          <option value="female">Femme</option>
          <option value="male">Homme</option>
          <option value="other">Autre</option>
          <option value="unspecified">Non précisé</option>
        </select>
      </label>
      <label>
        Information de décès
        <select v-model="lifeStatus">
          <option value="all">Toutes les fiches</option>
          <option value="unknown">Décès non renseigné</option>
          <option value="deceased">Personne décédée</option>
        </select>
      </label>
      <label>
        Génération dans l’arbre
        <select v-model="generation">
          <option value="all">Toutes les générations</option>
          <option v-for="item in generations" :key="item" :value="String(item)">
            Génération {{ Number(item) + 1 }}
          </option>
        </select>
      </label>
    </div>

    <div v-if="showResults && active" class="finder-results">
      <div class="finder-results-heading">
        <strong>Résultats de la recherche</strong>
        <span v-if="filtered.length > visibleResults.length">
          40 premiers résultats affichés
        </span>
      </div>
      <div v-if="!visibleResults.length" class="finder-no-result">
        Aucun membre ne correspond à ces critères.
      </div>
      <article
        v-for="person in visibleResults"
        :key="person.id"
        class="finder-result-row"
      >
        <Portrait :person="person" :src="photoUrl(person)" />
        <div class="finder-result-identity">
          <strong>{{ personName(person) }}</strong>
          <span>
            Génération {{ Number(generationByPerson.get(person.id) || 0) + 1 }}
            · {{ lifeDates(person) }}
          </span>
        </div>
        <div class="finder-result-actions">
          <button class="btn secondary small-btn" type="button" @click="emit('select', person.id)">
            <UserRound :size="15" />Voir la fiche
          </button>
          <button class="btn primary small-btn" type="button" @click="emit('lineage', person.id)">
            <GitBranch :size="15" />Voir sa lignée
          </button>
        </div>
      </article>
    </div>
  </section>
</template>
