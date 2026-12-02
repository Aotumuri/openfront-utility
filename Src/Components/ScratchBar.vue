<template>
  <div v-if="editor.scratchMode" class="scratch-bar" role="region" :aria-label="t('scratch.title')">
    <strong>{{ t("scratch.title") }}</strong>
    <span class="msg">{{ t("scratch.hint") }}</span>
    <div class="spacer" />
    <button class="btn" @click="adoptScratch()"><Check :size="14" /> {{ t("scratch.adopt") }}</button>
    <button class="btn" @click="discardScratch()"><X :size="14" /> {{ t("scratch.discard") }}</button>
  </div>
</template>

<script lang="ts">
export default { name: "ScratchBar" };
</script>

<script setup lang="ts">
// Responsibility: top bar shown on the scratch canvas with adopt / discard actions.
import { Check, X } from "lucide-vue-next";
import { useI18n } from "vue-i18n";
import { editor } from "@/Composables/UseEditor";
import { adoptScratch, discardScratch } from "@/Composables/UseScratch";

const { t } = useI18n();
</script>

<style scoped>
.scratch-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  background: #8a5a00;
  color: #fff;
}
.msg {
  font-size: 13px;
}
.spacer {
  flex: 1;
}
</style>
