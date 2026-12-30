<script setup lang="ts">
import { ArrowLeft, Leaf, LoaderCircle, LockKeyhole, Sprout } from "lucide-vue-next";
import { layoutTree, personName, type publicTree } from "@racines/domain";
import FamilyTree from "./FamilyTree.vue";
import PersonFinder from "./PersonFinder.vue";

const props = defineProps<{
  data: ReturnType<typeof publicTree>;
  error: string;
  demo: boolean;
}>();
defineEmits<{ retry: [] }>();
const { localePath, t } = useAppLocale();
const data = toRef(props, "data");
const selectedId = ref("");
const search = ref("");
const finderPersonIds = ref<string[] | null>(null);
const lineagePersonId = ref("");
const emptyPhoto = () => "";
const fullGraph = computed(() => layoutTree({
  persons: data.value?.persons || [],
  unions: data.value?.unions || [],
  parentLinks: data.value?.parentLinks || [],
  twinLinks: data.value?.twinLinks || [],
  supplementaryIntroductions: data.value?.supplementaryIntroductions || [],
  rootPersonId: data.value?.family?.rootPersonId,
}));
const selectedPerson = computed(() =>
  data.value?.persons?.find((person: any) => person.id === selectedId.value),
);

function showLineage(id: string) {
  selectedId.value = id;
  lineagePersonId.value = id;
  search.value = "";
  finderPersonIds.value = null;
}

useHead(() => ({
  title: data.value ? `${data.value.family.name} — RACINES` : t("Arbre généalogique public"),
}));
</script>

<template>
  <div class="public-family-page">
    <header class="public-header">
      <a class="brand" :href="localePath('/')">
        <span class="brand-symbol"><Leaf :size="26" /></span>
        <div><strong>RACINES</strong><span>{{ t("Arbre généalogique public") }}</span></div>
      </a>
      <div class="public-header-actions">
        <LocaleSwitcher />
        <a class="btn secondary" :href="localePath('/')"><ArrowLeft :size="16" />{{ t("Espace privé") }}</a>
      </div>
    </header>
    <main v-if="data" class="public-main">
      <div v-if="demo" class="demo-bar">{{ t("Démonstration · personnes fictives") }}</div>
      <section class="public-intro">
        <span class="eyebrow">{{ t("UNE HISTOIRE À TRANSMETTRE") }}</span>
        <h1>{{ data.family.name }}</h1>
        <p>{{ data.family.description || t("Découvrez les générations et les liens de cette famille.") }}</p>
        <span class="public-safety"><LockKeyhole :size="14" />{{ t("Seules les fiches choisies par la famille sont visibles.") }}</span>
      </section>
      <p v-if="!data.persons.length" class="empty-state">{{ t("Aucune fiche publiée pour le moment.") }}</p>
      <template v-else>
      <PersonFinder
        :full-graph="fullGraph"
        v-model="search"
        class="public-person-finder"
        :persons="data.persons"
        :unions="data.unions"
        :parent-links="data.parentLinks"
        :twin-links="data.twinLinks || []"
        :root-person-id="data.family.rootPersonId"
        :photo-url="emptyPhoto"
        :placeholder="t('Nom, prénom ou année…')"
        @filter="finderPersonIds = $event"
        @select="selectedId = $event"
        @lineage="showLineage"
      />
      <FamilyTree
        :full-graph="fullGraph"
        :family-name="data.family.name"
        :persons="data.persons"
        :unions="data.unions"
        :parent-links="data.parentLinks"
        :supplementary-introductions="data.supplementaryIntroductions || []"
        :root-person-id="data.family.rootPersonId"
        :search="search"
        :highlight-person-ids="finderPersonIds"
        :lineage-person-id="lineagePersonId"
        :photo-url="emptyPhoto"
        :selected-id="selectedId"
        @select="selectedId = $event"
        @lineage="showLineage"
        @clear-lineage="lineagePersonId = ''"
      />
      <aside v-if="selectedPerson" class="public-person-summary">
        <span class="small-icon purple"><Sprout :size="19" /></span>
        <div><span>{{ t("Fiche publique") }}</span><strong>{{ personName(selectedPerson) }}</strong></div>
        <button class="btn primary small-btn" @click="showLineage(selectedPerson.id)">{{ t("Voir sa lignée") }}</button>
        <button class="icon-btn" :aria-label="t('Fermer')" @click="selectedId = ''">×</button>
      </aside>
      </template>
    </main>
    <main v-else class="public-loading">
      <template v-if="error">
        <h1>{{ t("Arbre indisponible") }}</h1>
        <p>{{ t(error) }}</p>
        <button class="btn primary" @click="$emit('retry')">{{ t("Réessayer") }}</button>
        <a class="btn secondary" :href="localePath('/')">{{ t("Retour à RACINES") }}</a>
      </template>
      <template v-else><LoaderCircle class="spin" :size="28" /><p>{{ t("Chargement de l’arbre…") }}</p></template>
    </main>
  </div>
</template>
