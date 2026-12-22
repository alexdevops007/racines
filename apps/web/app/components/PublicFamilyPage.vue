<script setup lang="ts">
import { ArrowLeft, Leaf, LoaderCircle, LockKeyhole, Sprout } from "lucide-vue-next";
import { personName } from "@racines/domain";

const props = defineProps<{ slug: string }>();
const config = useRuntimeConfig();
const apiBase = String(config.public.apiBase || "/api").replace(/\/$/, "");
const data = ref<any>(null);
const error = ref("");
const selectedId = ref("");
const search = ref("");
const finderPersonIds = ref<string[] | null>(null);
const lineagePersonId = ref("");
const emptyPhoto = () => "";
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
      <a class="brand" href="/">
        <span class="brand-symbol"><Leaf :size="26" /></span>
        <div><strong>RACINES</strong><span>Arbre généalogique public</span></div>
      </a>
      <a class="btn secondary" href="/"><ArrowLeft :size="16" />Espace privé</a>
    </header>
    <main v-if="data" class="public-main">
      <section class="public-intro">
        <span class="eyebrow">UNE HISTOIRE À TRANSMETTRE</span>
        <h1>{{ data.family.name }}</h1>
        <p>{{ data.family.description || "Découvrez les générations et les liens de cette famille." }}</p>
        <span class="public-safety"><LockKeyhole :size="14" />Seules les fiches choisies par la famille sont visibles.</span>
      </section>
      <PersonFinder
        v-model="search"
        class="public-person-finder"
        :persons="data.persons"
        :unions="data.unions"
        :parent-links="data.parentLinks"
        :root-person-id="data.family.rootPersonId"
        :photo-url="emptyPhoto"
        placeholder="Nom, prénom ou année…"
        @filter="finderPersonIds = $event"
        @select="selectedId = $event"
        @lineage="showLineage"
      />
      <FamilyTree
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
        <div><span>Fiche publique</span><strong>{{ personName(selectedPerson) }}</strong></div>
        <button class="btn primary small-btn" @click="showLineage(selectedPerson.id)">Voir sa lignée</button>
        <button class="icon-btn" aria-label="Fermer" @click="selectedId = ''">×</button>
      </aside>
    </main>
    <main v-else class="public-loading">
      <template v-if="error">
        <h1>Arbre indisponible</h1><p>{{ error }}</p><a class="btn primary" href="/">Retour à RACINES</a>
      </template>
      <template v-else><LoaderCircle class="spin" :size="28" /><p>Chargement de l’arbre…</p></template>
    </main>
  </div>
</template>
