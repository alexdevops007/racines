<script setup lang="ts">
import { getInitials, personName } from "@racines/domain";
const props = defineProps<{ person: any; src?: string; size?: string }>();
const broken = ref(false);
watch(
  () => props.src,
  () => (broken.value = false),
);
const sheetIndex = computed(() =>
  !props.person?.photoId
    ? Number(
        String(props.person?.demoPortrait || "").match(/portrait-(\d+)/)?.[1] ||
          0,
      ) - 1
    : -1,
);
const sheetStyle = computed(() => ({
  backgroundImage: "url('/images/portraits-sheet.webp')",
  backgroundSize: "400% 200%",
  backgroundPosition: `${((sheetIndex.value % 4) * 100) / 3}% ${Math.floor(sheetIndex.value / 4) * 100}%`,
}));
</script>
<template>
  <span
    class="portrait"
    :class="[
      size ? 'portrait-' + size : '',
      person?.gender === 'female' ? 'portrait-rose' : 'portrait-blue',
    ]"
    :title="personName(person)"
    role="img"
    :aria-label="personName(person)"
  >
    <span
      v-if="sheetIndex >= 0 && sheetIndex < 8"
      class="portrait-image"
      :style="sheetStyle"
    />
    <img
      v-else-if="src && !broken"
      :src="src"
      alt=""
      loading="lazy"
      decoding="async"
      @error="broken = true"
    />
    <span v-else>{{ getInitials(person) }}</span>
  </span>
</template>
