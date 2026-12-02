<template>
  <section class="colors">
    <h3>{{ t("colors.title") }}</h3>
    <div class="pair">
      <label>{{ t("colors.primary") }}<input v-model="editor.primary" type="color" /></label>
      <button class="btn" :title="t('colors.swap')" @click="swap"><ArrowLeftRight :size="14" /></button>
      <label>{{ t("colors.secondary") }}<input v-model="editor.secondary" type="color" /></label>
    </div>
    <div class="row">
      <button class="btn" @click="saveCurrentPair()"><Star :size="14" /> {{ t("colors.savePair") }}</button>
      <button class="btn" :title="t('colors.addColorHint')" @click="saveColor(editor.primary)"><Plus :size="14" /> {{ t("colors.addPrimary") }}</button>
      <button class="btn" :title="t('colors.addColorHint')" @click="saveColor(editor.secondary)"><Plus :size="14" /> {{ t("colors.addSecondary") }}</button>
    </div>
    <template v-if="favoritePairs.length">
      <p class="hint">{{ t("colors.favorites") }}</p>
      <div class="presets mine">
        <span v-for="(p, i) in favoritePairs" :key="p.primary + p.secondary" class="chipwrap">
          <button class="swatch" :title="p.primary + ' / ' + p.secondary" :style="{ background: `linear-gradient(135deg, ${p.primary} 50%, ${p.secondary} 50%)` }" @click="applyPair(p)" />
          <button class="x" :title="t('common.delete')" @click="removePair(i)"><X :size="10" /></button>
        </span>
      </div>
    </template>
    <template v-if="paletteColors.length">
      <p class="hint">{{ t("colors.custom") }}</p>
      <div class="presets mine">
        <span v-for="c in paletteColors" :key="c" class="chipwrap">
          <button class="swatch" :title="c" :style="{ background: c }" @click="applyColor(c, $event.shiftKey || $event.altKey ? 'secondary' : 'primary')" />
          <button class="x" :title="t('common.delete')" @click="removeColor(c)"><X :size="10" /></button>
        </span>
      </div>
      <p class="hint">{{ t("colors.customHint") }}</p>
    </template>
    <input v-model="query" class="search" type="search" :placeholder="t('colors.search')" />
    <div class="presets">
      <button v-for="p in shown" :key="p.name" class="swatch" :title="p.name" :style="{ background: `linear-gradient(135deg, ${p.primaryColor} 50%, ${p.secondaryColor} 50%)` }" @click="apply(p)" />
    </div>
    <p class="hint">{{ t("colors.presetsHint", { n: filtered.length }) }}</p>
  </section>
</template>

<script lang="ts">
export default { name: "ColorPanel" };
</script>

<script setup lang="ts">
// Responsibility: primary/secondary colour pickers and the colour-preset swatch list.
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { ArrowLeftRight, Plus, Star, X } from "lucide-vue-next";
import presetData from "@/Data/ColorPresets.json";
import { editor } from "@/Composables/UseEditor";
import { applyColor, applyPair, favoritePairs, paletteColors, removeColor, removePair, saveColor, saveCurrentPair } from "@/Composables/UseColorFavorites";

interface Preset {
  name: string;
  primaryColor: string;
  secondaryColor: string;
}
const { t } = useI18n();
const presets = Object.values(presetData as Record<string, Preset>);
const query = ref("");
const filtered = computed(() => presets.filter((p) => p.name.toLowerCase().includes(query.value.toLowerCase().replace(/ /g, "_"))));
const shown = computed(() => filtered.value.slice(0, 120));

function apply(p: Preset): void {
  editor.primary = p.primaryColor.toLowerCase();
  editor.secondary = p.secondaryColor.toLowerCase();
}
function swap(): void {
  [editor.primary, editor.secondary] = [editor.secondary, editor.primary];
}
</script>

<style scoped>
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.mine {
  max-height: none;
}
.chipwrap {
  position: relative;
  display: block;
}
.chipwrap .swatch {
  width: 100%;
}
.x {
  position: absolute;
  top: -4px;
  right: -4px;
  display: none;
  width: 14px;
  height: 14px;
  padding: 0;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  cursor: pointer;
}
.chipwrap:hover .x {
  display: flex;
}
.colors {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.pair {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}
.pair label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
  color: var(--muted);
  flex: 1;
}
.pair input[type="color"] {
  width: 100%;
  height: 34px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
}
.presets {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(28px, 1fr));
  gap: 6px;
  max-height: 150px;
  overflow-y: auto;
}
.swatch {
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid var(--border);
  cursor: pointer;
  padding: 0;
}
.swatch:hover {
  outline: 2px solid var(--accent);
}
</style>
