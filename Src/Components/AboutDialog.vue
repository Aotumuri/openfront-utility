<template>
  <ModalDialog :open="settings.showAbout" :title="t('about.title')" @close="settings.showAbout = false">
    <p>{{ t("about.body") }}</p>
    <ul>
      <li>{{ t("about.previewCredit") }} <a href="https://brayflex.github.io/openfront-utility/" target="_blank" rel="noopener">brayflex.github.io/openfront-utility</a></li>
      <li>{{ t("about.mapCredit") }} <a href="https://github.com/openfrontio/OpenFrontIO/tree/main/resources/maps" target="_blank" rel="noopener">OpenFront</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>)</li>
      <li>{{ t("about.source") }} <a href="https://github.com/Aotumuri/openfront-utility" target="_blank" rel="noopener">GitHub</a></li>
      <li>{{ t("about.data") }} <a href="https://api.openfront.io/cosmetics.json" target="_blank" rel="noopener">cosmetics.json</a></li>
    </ul>
  </ModalDialog>
</template>

<script lang="ts">
export default { name: "AboutDialog" };
</script>

<script setup lang="ts">
// Responsibility: about / credits dialog (including the preview feature attribution).
import { useI18n } from "vue-i18n";
import { settings } from "@/Composables/UseSettings";
import ModalDialog from "./ModalDialog.vue";

const { t } = useI18n();
</script>

<style scoped>
a {
  color: var(--accent-2);
}
li {
  margin: 6px 0;
  font-size: 14px;
}
</style>
