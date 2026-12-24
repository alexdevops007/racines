<script setup lang="ts">
import { X } from "lucide-vue-next";
const props = defineProps<{
  title: string;
  subtitle?: string;
  drawer?: boolean;
  wide?: boolean;
}>();
const emit = defineEmits<{ close: [] }>();
const { t } = useAppLocale();
const box = ref<HTMLElement | null>(null);
const titleId = useId();
let before: Element | null = null;
function keydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
    emit("close");
  }
  if (event.key === "Tab" && box.value) {
    const nodes = Array.from(
      box.value.querySelectorAll<HTMLElement>(
        'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]',
      ),
    ).filter((el) => el.offsetParent !== null);
    const first = nodes[0],
      last = nodes[nodes.length - 1];
    if (!first) {
      event.preventDefault();
      return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
onMounted(() => {
  before = document.activeElement;
  document.body.style.overflow = "hidden";
  document.addEventListener("keydown", keydown);
  nextTick(() => {
    const first = box.value?.querySelector<HTMLElement>(
      "input,select,textarea,button",
    );
    first?.focus();
  });
});
onBeforeUnmount(() => {
  document.body.style.overflow = "";
  document.removeEventListener("keydown", keydown);
  if (before instanceof HTMLElement) before.focus();
});
</script>
<template>
  <Teleport to="body"
    ><div
      class="modal-backdrop"
      :class="{ 'drawer-backdrop': drawer }"
      @click.self="emit('close')"
    >
      <section
        ref="box"
        class="dialog"
        :class="{ 'dialog-drawer': drawer, 'dialog-wide': wide }"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
      >
        <header class="dialog-header">
          <div>
            <h2 :id="titleId">{{ title }}</h2>
            <p v-if="subtitle">{{ subtitle }}</p>
          </div>
          <button
            class="icon-btn"
            type="button"
            :aria-label="t('Fermer la fenêtre')"
            @click="emit('close')"
          >
            <X :size="20" />
          </button>
        </header>
        <div class="dialog-body"><slot /></div>
      </section></div
  ></Teleport>
</template>
