<template>
  <ModalDialog :open="open" :title="title" @close="emit('close')">
    <form class="wrap" @submit.prevent="emit('confirm', name)">
      <p v-if="message" class="msg">{{ message }}</p>
      <input v-if="withName" ref="inputEl" v-model="name" type="text" :placeholder="t('projects.namePlaceholder')" :aria-label="t('projects.name')" />
      <div class="row end">
        <button type="button" class="btn" @click="emit('close')">{{ t("common.cancel") }}</button>
        <button type="submit" class="btn primary">{{ confirmLabel }}</button>
      </div>
    </form>
  </ModalDialog>
</template>

<script lang="ts">
export default { name: "SaveDialog" };
</script>

<script setup lang="ts">
// Responsibility: small modal that asks for a name or a confirmation (save, rename, delete, restore).
import { nextTick, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import ModalDialog from "./ModalDialog.vue";

const props = defineProps<{ open: boolean; title: string; confirmLabel: string; message?: string; withName?: boolean; initialName?: string }>();
const emit = defineEmits<{ close: []; confirm: [name: string] }>();
const { t } = useI18n();
const name = ref("");
const inputEl = ref<HTMLInputElement>();

watch(
  () => props.open,
  async (isOpen) => {
    if (!isOpen) return;
    name.value = props.initialName ?? "";
    await nextTick();
    inputEl.value?.focus();
    inputEl.value?.select();
  },
);
</script>

<style scoped>
.wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.msg {
  margin: 0;
  font-size: 14px;
}
.row {
  display: flex;
  gap: 8px;
}
.end {
  justify-content: flex-end;
}
</style>
