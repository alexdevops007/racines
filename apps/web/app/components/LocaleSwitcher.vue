<script setup lang="ts">
import { Languages } from "lucide-vue-next";

const { locale, locales, t, setLocale } = useAppLocale();
</script>

<template>
  <label class="locale-switcher">
    <Languages :size="16" aria-hidden="true" />
    <span class="sr-only">{{ t("Language") }}</span>
    <select
      :value="locale"
      :aria-label="t('Language')"
      @change="setLocale(($event.target as HTMLSelectElement).value as any)"
    >
      <option v-for="item in locales" :key="item.code" :value="item.code">
        {{ item.label }}
      </option>
    </select>
  </label>
</template>
