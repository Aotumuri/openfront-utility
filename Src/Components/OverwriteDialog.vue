<template>
  <SaveDialog :open="overwriteGuard.pending.value !== null" :title="t('overwrite.title')" :message="t('overwrite.message')" :confirm-label="t('overwrite.confirm')" @close="overwriteGuard.reject" @confirm="overwriteGuard.accept" />
</template>

<script lang="ts">
export default { name: "OverwriteDialog" };
</script>

<script setup lang="ts">
// Responsibility: global confirmation shown before unsaved work is replaced by another pattern.
import { useI18n } from "vue-i18n";
import { overwriteGuard } from "@/Composables/UseProjects";
import SaveDialog from "./SaveDialog.vue";

const { t } = useI18n();
</script>
