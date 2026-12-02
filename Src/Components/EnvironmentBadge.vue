<template>
  <span class="env" :class="[kind, { offline: !isOnline }]" :title="tooltip" role="status">
    <span class="dot" />
    <strong class="full">{{ t("env." + kind) }}</strong>
    <strong class="short">{{ t("env.short." + kind) }}</strong>
    <span v-if="!isOnline" class="net">{{ t("env.offline") }}</span>
  </span>
</template>

<script lang="ts">
export default { name: "EnvironmentBadge" };
</script>

<script setup lang="ts">
// Responsibility: header badge showing whether this is the dev server, a local build or the online site, plus connection state.
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { classifyEnvironment, titlePrefix } from "@/Core/BuildEnvironment";

const { t } = useI18n();
const kind = classifyEnvironment({ isDev: import.meta.env.DEV, hostname: location.hostname, protocol: location.protocol });
const isOnline = ref(navigator.onLine);
const tooltip = computed(() => t("env.tooltip", { host: location.host || "file", commit: __BUILD_COMMIT__, time: __BUILD_TIME__.slice(0, 16).replace("T", " ") }));

function updateOnline(): void {
  isOnline.value = navigator.onLine;
}

onMounted(() => {
  document.title = titlePrefix(kind) + document.title.replace(/^\[(DEV|LOCAL)\] /, "");
  window.addEventListener("online", updateOnline);
  window.addEventListener("offline", updateOnline);
});
onBeforeUnmount(() => {
  window.removeEventListener("online", updateOnline);
  window.removeEventListener("offline", updateOnline);
});
</script>

<style scoped>
.env {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  border: 1px solid currentColor;
  white-space: nowrap;
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
}
.dev {
  color: #ffb454;
  background: rgba(255, 180, 84, 0.12);
}
.local {
  color: #c792ea;
  background: rgba(199, 146, 234, 0.12);
}
.online {
  color: #5fd38d;
  background: rgba(95, 211, 141, 0.12);
}
.short {
  display: none;
}
@media (max-width: 600px) {
  .full {
    display: none;
  }
  .short {
    display: inline;
  }
  .env {
    padding: 2px 8px;
    font-size: 11px;
  }
}
.net {
  color: #ff6b6b;
}
</style>
