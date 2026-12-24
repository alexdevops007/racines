<script setup lang="ts">
import { ArrowLeft, Leaf, LoaderCircle, LockKeyhole, Sprout } from "lucide-vue-next";
import { layoutTree, personName } from "@racines/domain";

const props = defineProps<{ slug: string }>();
const { localePath, t } = useAppLocale();
const config = useRuntimeConfig();
const apiBase = String(config.public.apiBase || "/api").replace(/\/$/, "");
const data = shallowRef<any>(null);
const error = ref("");
const selectedId = ref("");
const search = ref("");
const finderPersonIds = ref<string[] | null>(null);
const lineagePersonId = ref("");
const emptyPhoto = () => "";
const fullGraph = computed(() => layoutTree({
  persons: data.value?.persons || [],
  unions: data.value?.unions || [],
  parentLinks: data.value?.parentLinks || [],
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

onMounted(async () => {
  try {
    data.value = await $fetch(
      `${apiBase}/public/families/${encodeURIComponent(props.slug)}`,
    );
    document.title = `${data.value.family.name} — RACINES`;
  } catch (reason: any) {
    error.value =
      reason?.data?.error?.message || "Cet arbre public est introuvable.";
  }
});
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
      <section class="public-intro">
        <span class="eyebrow">{{ t("UNE HISTOIRE À TRANSMETTRE") }}</span>
        <h1>{{ data.family.name }}</h1>
        <p>{{ data.family.description || t("Découvrez les générations et les liens de cette famille.") }}</p>
        <span class="public-safety"><LockKeyhole :size="14" />{{ t("Seules les fiches choisies par la famille sont visibles.") }}</span>
      </section>
      <LazyPersonFinder
        :full-graph="fullGraph"
        v-model="search"
        class="public-person-finder"
        :persons="data.persons"
        :unions="data.unions"
        :parent-links="data.parentLinks"
        :root-person-id="data.family.rootPersonId"
        :photo-url="emptyPhoto"
        :placeholder="t('Nom, prénom ou année…')"
        @filter="finderPersonIds = $event"
        @select="selectedId = $event"
        @lineage="showLineage"
      />
      <LazyFamilyTree
        :full-graph="fullGraph"
        :family-name="data.family.name"
        :persons="data.persons"
        :unions="data.unions"
        :parent-links="data.parentLinks"
        :root-person-id="data.family.rootPersonId"
        :search="search"
        :highlight-person-ids="finderPersonIds"
        :lineage-person-id="lineagePersonId"
        :photo-url="emptyPhoto"
        :selected-id="selectedId"
        @select="selectedId = $event"
        @clear-lineage="lineagePersonId = ''"
      />
      <aside v-if="selectedPerson" class="public-person-summary">
        <span class="small-icon purple"><Sprout :size="19" /></span>
        <div><span>{{ t("Fiche publique") }}</span><strong>{{ personName(selectedPerson) }}</strong></div>
        <button class="btn primary small-btn" @click="showLineage(selectedPerson.id)">{{ t("Voir sa lignée") }}</button>
        <button class="icon-btn" :aria-label="t('Fermer')" @click="selectedId = ''">×</button>
      </aside>
    </main>
    <main v-else class="public-loading">
      <template v-if="error">
        <h1>{{ t("Arbre indisponible") }}</h1><p>{{ t(error) }}</p><a class="btn primary" :href="localePath('/')">{{ t("Retour à RACINES") }}</a>
      </template>
      <template v-else><LoaderCircle class="spin" :size="28" /><p>{{ t("Chargement de l’arbre…") }}</p></template>
    </main>
  </div>
</template>
