<template>
  <div v-if="isUpdateAvailable || isOfflineReady" class="update-banner" role="status">
    <span>{{ isUpdateAvailable ? t("pwa.updateAvailable") : t("pwa.offlineReady") }}</span>
    <button v-if="isUpdateAvailable" class="btn primary" @click="applyPendingUpdate">{{ t("pwa.update") }}</button>
    <button class="btn" @click="dismissPwaPrompt">{{ isUpdateAvailable ? t("pwa.later") : t("common.close") }}</button>
  </div>
</template>

<script lang="ts">
export default { name: "UpdateBanner" };
</script>

<script setup lang="ts">
// Responsibility: persistent prompt for "offline ready" and "new version available" with an explicit update button.
import { useI18n } from "vue-i18n";
import { applyPendingUpdate, dismissPwaPrompt, isOfflineReady, isUpdateAvailable } from "../Composables/UsePwaUpdate";

const { t } = useI18n();
</script>

<style scoped>
.update-banner {
  position: fixed;
  right: 16px;
  bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #000d;
  border: 1px solid var(--border);
  border-radius: 8px;
  z-index: 110;
}
</style>
