<template>
  <ModalDialog :open="settings.showMigration" :title="t('migration.title')" :closable="false">
    <p>{{ t("migration.body") }}</p>
    <div class="choices">
      <button class="choice" @click="chooseKeymapPreset('classic')">
        <strong>{{ t("migration.keepClassic") }}</strong>
        <span>P L F H S C T …</span>
      </button>
      <button class="choice primary" @click="chooseKeymapPreset('new')">
        <strong>{{ t("migration.tryNew") }}</strong>
        <span>B E L U O G D M …</span>
      </button>
    </div>
    <p class="hint">{{ t("migration.later") }}</p>
  </ModalDialog>
</template>

<script lang="ts">
export default { name: "MigrationDialog" };
</script>

<script setup lang="ts">
// Responsibility: first-launch popup that lets returning users keep the old shortcut layout or adopt the new one.
import { useI18n } from "vue-i18n";
import { chooseKeymapPreset, settings } from "@/Composables/UseSettings";
import ModalDialog from "./ModalDialog.vue";

const { t } = useI18n();
</script>

<style scoped>
.choices {
  display: flex;
  gap: 12px;
  margin: 14px 0;
}
.choice {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
  padding: 16px 10px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--panel-2);
  color: var(--text);
  cursor: pointer;
  font: 13px var(--font);
}
.choice span {
  font:
    12px ui-monospace,
    monospace;
  color: var(--muted);
}
.choice.primary {
  border-color: var(--accent);
}
.choice:hover {
  outline: 2px solid var(--accent);
}
</style>
