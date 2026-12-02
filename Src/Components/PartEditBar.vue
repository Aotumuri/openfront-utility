<template>
  <div v-if="editor.partMode" class="part-bar" role="region" :aria-label="t('partEdit.title')">
    <strong>{{ t(partEdit.partId ? "partEdit.editing" : "partEdit.creating") }}</strong>
    <input v-model="partEdit.name" class="name" :placeholder="t('partEdit.namePlaceholder')" :aria-label="t('parts.rename')" />
    <div class="spacer" />
    <button class="btn primary" @click="save(false)"><Check :size="14" /> {{ t("partEdit.save") }}</button>
    <button v-if="partEdit.partId" class="btn" @click="save(true)"><CopyPlus :size="14" /> {{ t("partEdit.saveNew") }}</button>
    <button class="btn" @click="cancelPartEdit()"><X :size="14" /> {{ t("partEdit.cancel") }}</button>
  </div>
</template>

<script lang="ts">
export default { name: "PartEditBar" };
</script>

<script setup lang="ts">
// Responsibility: top bar shown during part editing with name field and save / cancel actions.
import { Check, CopyPlus, X } from "lucide-vue-next";
import { useI18n } from "vue-i18n";
import { editor } from "@/Composables/UseEditor";
import { cancelPartEdit, finishPartEdit, partEdit } from "@/Composables/UsePartEditor";
import { showToast } from "@/Composables/UseToast";

const { t } = useI18n();

function save(asNew: boolean): void {
  showToast(t(finishPartEdit(asNew) ? "partEdit.saved" : "partEdit.empty"));
}
</script>

<style scoped>
.part-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  background: var(--accent);
  color: #fff;
}
.name {
  min-width: 120px;
  padding: 3px 6px;
  border-radius: 4px;
  border: 1px solid var(--border);
  background: var(--panel-2);
  color: var(--text);
}
.spacer {
  flex: 1;
}
</style>
