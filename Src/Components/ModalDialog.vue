<template>
  <dialog ref="el" class="modal" @close="emit('close')" @cancel.prevent="emit('close')">
    <header>
      <h2>{{ title }}</h2>
      <button v-if="closable !== false" class="btn" :aria-label="t('common.close')" @click="emit('close')"><X :size="16" /></button>
    </header>
    <div class="body"><slot /></div>
  </dialog>
</template>

<script lang="ts">
export default { name: "ModalDialog" };
</script>

<script setup lang="ts">
// Responsibility: reusable native <dialog> wrapper controlled by an `open` prop.
import { onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { X } from "lucide-vue-next";

const props = defineProps<{ open: boolean; title: string; closable?: boolean }>();
const emit = defineEmits<{ close: [] }>();
const { t } = useI18n();
const el = ref<HTMLDialogElement>();

function sync(): void {
  const d = el.value;
  if (!d) return;
  if (props.open && !d.open) d.showModal();
  else if (!props.open && d.open) d.close();
}
watch(() => props.open, sync);
onMounted(sync);
</script>

<style scoped>
.modal {
  width: min(640px, 94vw);
  max-height: 88vh;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--panel);
  color: var(--text);
  padding: 0;
}
.modal::backdrop {
  background: rgba(0, 0, 0, 0.6);
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
}
h2 {
  margin: 0;
  font-size: 17px;
}
.body {
  padding: 16px 18px;
  overflow-y: auto;
  max-height: calc(88vh - 64px);
}
</style>
