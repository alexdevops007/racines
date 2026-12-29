<script setup lang="ts">
import { Copy, ExternalLink, LoaderCircle, Search } from "lucide-vue-next";
import { personName, lifeDates, type Person } from "@racines/domain";

const props = defineProps<{
  family: { name: string; description?: string; publicSlug?: string; isPublic?: boolean };
  persons: Person[];
  demo: boolean;
  save: (values: { isPublic: boolean; publicPersonIds?: string[] }) => Promise<void>;
}>();
const emit = defineEmits<{ close: [] }>();
const { t, locale, intlLocale, localePath } = useAppLocale();
const enabled = ref(props.family.isPublic === true);
const selected = ref(new Set(props.persons.filter(p => p.isPublic).map(p => p.id)));
const query = ref("");
const busy = ref(false);
const error = ref("");
const copyStatus = ref("");
const link = ref<HTMLInputElement>();
const address = computed(() =>
  props.family.publicSlug
    ? new URL(localePath(`/public/${props.family.publicSlug}`), window.location.origin).href
    : "",
);
const selectionChanged = computed(() =>
  props.persons.some(person => selected.value.has(person.id) !== (person.isPublic === true)),
);
const changed = computed(() =>
  enabled.value !== Boolean(props.family.isPublic) ||
  (enabled.value && (selectionChanged.value || !address.value)),
);
const normalize = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const directory = computed(() => props.persons
  .map(person => ({ person, name: personName(person) }))
  .sort((a, b) => a.name.localeCompare(b.name, intlLocale.value)),
);
const visible = computed(() => {
  const needle = normalize(query.value.trim());
  return needle ? directory.value.filter(entry => normalize(entry.name).includes(needle)) : directory.value;
});

async function copyLink() {
  try {
    await navigator.clipboard.writeText(address.value);
    copyStatus.value = t("Le lien a été copié.");
  } catch {
    link.value?.select();
    copyStatus.value = t("Sélectionnez le lien pour le copier manuellement.");
  }
}
async function submit() {
  if (busy.value || !changed.value || (enabled.value && !selected.value.size)) return;
  busy.value = true;
  error.value = "";
  copyStatus.value = "";
  try {
    await props.save({
      isPublic: enabled.value,
      ...(enabled.value && selectionChanged.value ? { publicPersonIds: [...selected.value] } : {}),
    });
    if (!enabled.value) emit("close");
    else {
      await nextTick();
      link.value?.focus();
    }
  } catch (reason: any) {
    error.value = reason.message;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AppDialog :title="t('Lien public')" :subtitle="family.name" wide @close="!busy && emit('close')">
    <form class="public-share" @submit.prevent="submit">
      <p>{{ t("Toute personne ayant le lien peut consulter les fiches sélectionnées sans compte.") }}</p>
      <p v-if="family.description">{{ t("La description de la famille est également visible.") }}</p>
      <label class="publication-choice">
        <input v-model="enabled" type="checkbox" :disabled="busy" />
        <strong>{{ t("Activer l’arbre public") }}</strong>
      </label>
      <template v-if="enabled">
        <div v-if="!changed && address && selected.size" class="share-address">
          <input ref="link" :value="address" readonly :aria-label="t('Adresse publique')" @focus="link?.select()" />
          <div class="share-buttons">
            <button v-if="!demo" class="btn primary" type="button" :disabled="busy" @click="copyLink">
              <Copy :size="16" />{{ t("Copier le lien") }}
            </button>
            <a class="btn secondary" :href="address" :target="demo ? '_self' : '_blank'" rel="noopener noreferrer">
              <ExternalLink :size="16" />{{ t("Voir la page publique") }}
            </a>
          </div>
          <small v-if="demo">{{ t("Démonstration · personnes fictives") }}</small>
          <p v-if="copyStatus" role="status">{{ copyStatus }}</p>
        </div>
        <div class="share-selection">
          <strong>{{ t("Personnes visibles") }}</strong>
          <span aria-live="polite">{{ selected.size }} / {{ persons.length }}</span>
        </div>
        <p v-if="!selected.size">{{ t("Sélectionnez au moins une personne pour publier l’arbre.") }}</p>
        <div v-if="persons.length > 6" class="search-field">
          <Search :size="17" />
          <input v-model="query" type="search" :placeholder="t('Prénom et nom')" :aria-label="t('Rechercher une personne dans cette famille')" />
        </div>
        <div class="share-people">
          <label v-for="{ person, name } in visible" :key="person.id">
            <input v-model="selected" type="checkbox" :value="person.id" :disabled="busy" />
            <span>{{ name }}</span>
            <small>{{ lifeDates(person, locale) }}</small>
          </label>
          <p v-if="query && !visible.length">{{ t("Aucun membre trouvé.") }}</p>
        </div>
      </template>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <div class="dialog-actions">
        <button class="btn secondary" type="button" :disabled="busy" @click="emit('close')">
          {{ t(changed ? "Annuler" : "Fermer") }}
        </button>
        <button v-if="changed" class="btn primary" :disabled="busy || (enabled && !selected.size)">
          <LoaderCircle v-if="busy" class="spin" :size="16" />
          {{ t(!enabled ? "Désactiver le lien" : family.isPublic ? "Enregistrer" : "Publier l’arbre") }}
        </button>
      </div>
    </form>
  </AppDialog>
</template>
