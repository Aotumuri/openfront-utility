<template>
  <section class="dither">
    <h3>{{ t("dither.title") }}</h3>
    <div class="presets">
      <button v-for="id in PRESET_IDS" :key="id" class="chip" :title="t('dither.preset.' + id)" @click="setDitherPattern(cloneDitherPattern(DITHER_PRESETS[id]))">{{ t("dither.preset." + id) }}</button>
    </div>
    <div class="cells" :style="{ gridTemplateColumns: `repeat(${pattern.width}, 22px)` }">
      <button v-for="(on, i) in pattern.cells" :key="i" class="cell" :class="{ on: on === 1 }" :aria-pressed="on === 1" @click="toggle(i)" />
    </div>
    <label class="slider"
      >{{ t("dither.width") }} <input type="range" :min="DITHER_MIN_SIZE" :max="DITHER_MAX_SIZE" :value="pattern.width" @input="resize(Number(($event.target as HTMLInputElement).value), pattern.height)" /><output>{{ pattern.width }}</output></label
    >
    <label class="slider"
      >{{ t("dither.height") }} <input type="range" :min="DITHER_MIN_SIZE" :max="DITHER_MAX_SIZE" :value="pattern.height" @input="resize(pattern.width, Number(($event.target as HTMLInputElement).value))" /><output>{{ pattern.height }}</output></label
    >
    <button class="btn" @click="setDitherPattern(invertDitherPattern(pattern))">{{ t("dither.invert") }}</button>
    <p class="hint">{{ t("dither.hint") }}</p>
  </section>
</template>

<script lang="ts">
export default { name: "DitherEditor" };
</script>

<script setup lang="ts">
// Responsibility: small editable grid + presets that define the dither tool's repeating pattern.
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { DITHER_MAX_SIZE, DITHER_MIN_SIZE, DITHER_PRESETS, cloneDitherPattern, invertDitherPattern, resizeDitherPattern, toggleDitherCell } from "@/Core/Dither";
import { editor, setDitherPattern } from "@/Composables/UseEditor";

const { t } = useI18n();
const PRESET_IDS = Object.keys(DITHER_PRESETS);
const pattern = computed(() => editor.ditherPattern);

/** Flips the pattern cell at flat index `i`. */
function toggle(i: number): void {
  const { width } = pattern.value;
  setDitherPattern(toggleDitherCell(pattern.value, i % width, Math.floor(i / width)));
}

/** Resizes the pattern, keeping its current look. */
function resize(width: number, height: number): void {
  setDitherPattern(resizeDitherPattern(pattern.value, width, height));
}
</script>

<style scoped>
.dither {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.chip {
  padding: 3px 8px;
  font-size: 11px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel-2);
  color: var(--text);
  cursor: pointer;
}
.cells {
  display: grid;
  gap: 2px;
  align-self: flex-start;
}
.cell {
  width: 22px;
  height: 22px;
  padding: 0;
  border: 1px solid var(--border);
  background: var(--panel-2);
  cursor: pointer;
}
.cell.on {
  background: var(--accent);
  border-color: var(--accent);
}
.slider {
  display: grid;
  grid-template-columns: 60px 1fr 28px;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
</style>
