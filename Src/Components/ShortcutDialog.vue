<template>
  <ModalDialog :open="settings.showHelp" :title="t('shortcuts.title')" @close="settings.showHelp = false">
    <div class="presets">
      <button class="chip" :class="{ active: settings.keymapPreset === 'classic' }" @click="chooseKeymapPreset('classic')">{{ t("shortcuts.classic") }}</button>
      <button class="chip" :class="{ active: settings.keymapPreset === 'new' }" @click="chooseKeymapPreset('new')">{{ t("shortcuts.new") }}</button>
    </div>
    <p class="hint">{{ t("shortcuts.hint") }}</p>
    <table>
      <tbody>
        <tr v-for="a in ACTIONS" :key="a">
          <td>{{ t("actions." + a) }}</td>
          <td class="keys">
            <kbd v-for="k in map[a]" :key="k">{{ pretty(k) }}</kbd>
            <button class="btn small" :class="{ recording: recording === a }" @click="record(a)">{{ recording === a ? t("shortcuts.press") : t("shortcuts.rebind") }}</button>
          </td>
        </tr>
      </tbody>
    </table>
    <p class="hint">{{ t("shortcuts.mouse") }}</p>
  </ModalDialog>
</template>

<script lang="ts">
export default { name: "ShortcutDialog" };
</script>

<script setup lang="ts">
// Responsibility: shortcut reference, preset switch and click-to-record rebinding.
import { computed, onBeforeUnmount, ref } from "vue";
import { useI18n } from "vue-i18n";
import { ACTIONS, eventToCombo, type ActionId } from "@/Core/Keymap";
import { chooseKeymapPreset, getKeymap, settings } from "@/Composables/UseSettings";
import ModalDialog from "./ModalDialog.vue";

const { t } = useI18n();
const map = computed(() => getKeymap());
const recording = ref<ActionId | null>(null);

const pretty = (k: string) => k.replace("mod", "⌘/Ctrl").replace(/\+/g, " + ").toUpperCase();

function onKey(e: KeyboardEvent): void {
  if (!recording.value) return;
  e.preventDefault();
  e.stopPropagation();
  const combo = eventToCombo(e);
  if (!combo) return;
  if (combo !== "escape") settings.keymapOverrides = { ...settings.keymapOverrides, [recording.value]: [combo] };
  recording.value = null;
}
window.addEventListener("keydown", onKey, true);
onBeforeUnmount(() => window.removeEventListener("keydown", onKey, true));

function record(a: ActionId): void {
  recording.value = a;
}
</script>

<style scoped>
.presets {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}
.chip {
  flex: 1;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel-2);
  color: var(--text);
  cursor: pointer;
}
.chip.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
td {
  padding: 4px 6px;
  border-bottom: 1px solid var(--border);
}
.keys {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
}
kbd {
  padding: 1px 6px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--panel-2);
  font:
    12px ui-monospace,
    monospace;
}
.small {
  padding: 2px 8px;
  font-size: 11px;
}
.recording {
  background: var(--accent);
  color: #fff;
}
</style>
