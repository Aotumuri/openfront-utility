<template>
  <div class="preview">
    <div class="modes">
      <button v-for="m in MODES" :key="m" class="chip" :class="{ active: mode === m }" @click="mode = m">{{ t("preview." + m) }}</button>
    </div>
    <label v-if="mode === 'map'" class="maps"
      >{{ t("preview.mapName") }}
      <select v-model="mapId">
        <option v-for="m in GAME_MAPS" :key="m.id" :value="m.id">{{ m.name }}</option>
      </select></label
    >
    <div v-if="mode === 'map'" class="modes">
      <button v-for="s in SIZES" :key="s" class="chip" :class="{ active: territorySize === s }" @click="territorySize = s">{{ t("preview.size." + s) }}</button>
    </div>
    <canvas ref="el" class="surface" />
    <label class="slider"
      >{{ t("preview.zoom") }} <input v-model.number="mult" type="range" min="1" max="6" /><output>{{ cell }}px</output></label
    >
    <div class="modes" role="group" :aria-label="t('preview.gameScale')">
      <span class="lbl">{{ t("preview.gameScale") }}</span>
      <button v-for="s in SCALES" :key="s.label" class="chip" :class="{ active: scaleOverride === s.value }" @click="scaleOverride = s.value">{{ t(s.label) }}</button>
    </div>
    <label class="check"><input v-model="teamSim" type="checkbox" /> {{ t("preview.teamSim") }}</label>
    <div v-if="teamSim" class="teams">
      <button v-for="c in TEAM_COLORS" :key="c" class="team" :class="{ active: team === c }" :style="{ background: c }" @click="team = c" />
      <p class="hint warn">{{ t("preview.teamWarn") }}</p>
    </div>
    <p class="hint">{{ t("preview.palettes") }}</p>
    <div class="palettes" v-if="palettes.length">
      <button v-for="p in palettes" :key="p.name" class="swatch" :title="p.name" :style="{ background: `linear-gradient(135deg, ${p.primaryColor} 50%, ${p.secondaryColor} 50%)` }" @click="usePalette(p)" />
    </div>
    <p v-if="mode === 'map'" class="credit">{{ t("preview.mapCredit") }} <a href="https://github.com/openfrontio/OpenFrontIO/tree/main/resources/maps" target="_blank" rel="noopener">OpenFront</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>)</p>
    <p class="credit">{{ t("preview.credit") }} <a href="https://brayflex.github.io/openfront-utility/" target="_blank" rel="noopener">brayflex.github.io/openfront-utility</a></p>
  </div>
</template>

<script lang="ts">
export default { name: "PreviewPanel" };
</script>

<script setup lang="ts">
// Responsibility: live preview of the pattern as repeated tiles, a simulated territory map, or a 3x3 seam check.
import { computed, onMounted, ref, shallowRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { code, editor, grid } from "@/Composables/UseEditor";
import { catalog } from "@/Composables/UseCatalog";
import type { PaletteEntry } from "@/Core/Cosmetics";
import { GAME_MAPS, loadGameMap, type GameMapLayers, type TerritorySize } from "@/Composables/UseGameMaps";

const { t } = useI18n();
const MODES = ["tile", "map", "seams"] as const;
const TEAM_COLORS = ["#d62d2d", "#2d6cd6", "#1fa89a", "#8a3fd0", "#e6c229", "#e8832a", "#3aa84a"];
const mode = ref<(typeof MODES)[number]>("map");
const mult = ref(3);
const teamSim = ref(false);
const team = ref(TEAM_COLORS[0]);
const el = ref<HTMLCanvasElement>();
const mapId = ref(GAME_MAPS[0].id);
const SIZES = ["small", "medium", "all"] as const;
const territorySize = ref<TerritorySize>("medium");
const mapLayers = shallowRef<GameMapLayers>();
/** Screen pixels per map tile in the map preview. */
const MAP_ZOOM = 3;
/** In-game pixel scale choices; null follows the pattern's own scale. */
const SCALES = [
  { value: null, label: "preview.scalePattern" },
  { value: 0, label: "preview.scale1" },
  { value: 1, label: "preview.scale2" },
  { value: 2, label: "preview.scale4" },
] as const;
const scaleOverride = ref<number | null>(null);
const cell = computed(() => 2 ** (scaleOverride.value ?? editor.scale) * mult.value);
const palettes = computed<PaletteEntry[]>(() => (catalog.value ? Object.values(catalog.value.palettes).slice(0, 60) : []));

function usePalette(p: PaletteEntry): void {
  editor.primary = p.primaryColor.toLowerCase();
  editor.secondary = p.secondaryColor.toLowerCase();
}

function makeTile(primary: string, cellPx: number): HTMLCanvasElement {
  const g = grid.value;
  const tile = document.createElement("canvas");
  tile.width = g.width * cellPx;
  tile.height = g.height * cellPx;
  const ctx = tile.getContext("2d")!;
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, tile.width, tile.height);
  ctx.fillStyle = editor.secondary;
  for (let y = 0; y < g.height; y++) for (let x = 0; x < g.width; x++) if (g.get(x, y)) ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
  return tile;
}

function render(): void {
  const canvas = el.value;
  if (!canvas) return;
  const cssW = canvas.clientWidth || 340;
  const cssH = 260;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const primary = teamSim.value ? team.value : editor.primary;
  const tile = makeTile(primary, cell.value);
  if (mode.value === "tile") {
    ctx.fillStyle = ctx.createPattern(tile, "repeat")!;
    ctx.fillRect(0, 0, cssW, cssH);
    return;
  }
  if (mode.value === "seams") {
    const w = tile.width;
    const h = tile.height;
    const ox = Math.max(0, (cssW - w * 3) / 2);
    const oy = Math.max(0, (cssH - h * 3) / 2);
    ctx.fillStyle = "#15161b";
    ctx.fillRect(0, 0, cssW, cssH);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) ctx.drawImage(tile, ox + x * w, oy + y * h);
    ctx.strokeStyle = "rgba(255,80,170,0.8)";
    ctx.lineWidth = 1;
    ctx.strokeRect(ox + w, oy + h, w, h);
    return;
  }
  // Real OpenFront terrain with rival territories and the player's patterned territory.
  const layers = mapLayers.value;
  if (!layers) {
    ctx.fillStyle = "#0d2a47";
    ctx.fillRect(0, 0, cssW, cssH);
    return;
  }
  // The whole map is fitted to the canvas; smaller territories show a window around the player at a fixed zoom.
  const { width: mapW, height: mapH } = layers.info;
  const zoom = layers.size === "all" ? Math.min(cssW / mapW, cssH / mapH) : MAP_ZOOM;
  const viewW = Math.min(mapW, cssW / zoom);
  const viewH = Math.min(mapH, cssH / zoom);
  const viewX = Math.max(0, Math.min(mapW - viewW, layers.focus.x - viewW / 2));
  const viewY = Math.max(0, Math.min(mapH - viewH, layers.focus.y - viewH / 2));
  const offX = (cssW - viewW * zoom) / 2;
  const offY = (cssH - viewH * zoom) / 2;
  const drawLayer = (target: CanvasRenderingContext2D, layer: HTMLCanvasElement): void => target.drawImage(layer, viewX, viewY, viewW, viewH, offX, offY, viewW * zoom, viewH * zoom);
  ctx.fillStyle = "#0d2a47";
  ctx.fillRect(0, 0, cssW, cssH);
  drawLayer(ctx, layers.terrain);
  drawLayer(ctx, layers.rivals);
  // Pattern clipped to the player's territory on a scratch canvas.
  const scratch = document.createElement("canvas");
  scratch.width = canvas.width;
  scratch.height = canvas.height;
  const scratchCtx = scratch.getContext("2d")!;
  scratchCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scratchCtx.imageSmoothingEnabled = false;
  scratchCtx.fillStyle = scratchCtx.createPattern(tile, "repeat")!;
  scratchCtx.fillRect(0, 0, cssW, cssH);
  scratchCtx.globalCompositeOperation = "destination-in";
  drawLayer(scratchCtx, layers.playerMask);
  ctx.drawImage(scratch, 0, 0, cssW, cssH);
  drawLayer(ctx, layers.borders);
}

watch(
  [mapId, territorySize],
  async ([id, size]) => {
    mapLayers.value = await loadGameMap(id, size);
    render();
  },
  { immediate: true },
);
watch([code, () => editor.primary, () => editor.secondary, mode, mult, teamSim, team, scaleOverride, () => editor.scale], render);
onMounted(render);
</script>

<style scoped>
.preview {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.modes {
  display: flex;
  gap: 6px;
}
.lbl {
  align-self: center;
  font-size: 12px;
  color: var(--muted);
  white-space: nowrap;
}
.chip {
  flex: 1;
  padding: 6px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel-2);
  color: var(--text);
  cursor: pointer;
  font-size: 12px;
}
.chip.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
.surface {
  width: 100%;
  height: 260px;
  border-radius: 10px;
  background: #000;
  image-rendering: pixelated;
}
.maps {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 13px;
}
.maps select {
  flex: 1;
}
.slider {
  display: grid;
  grid-template-columns: 70px 1fr 44px;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.check {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 13px;
}
.teams {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.team {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
}
.team.active {
  border-color: #fff;
}
.warn {
  flex-basis: 100%;
  color: #f0b429;
}
.palettes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(26px, 1fr));
  gap: 6px;
  max-height: 120px;
  overflow-y: auto;
}
.swatch {
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid var(--border);
  cursor: pointer;
  padding: 0;
}
.credit {
  font-size: 11px;
  color: var(--muted);
}
.credit a {
  color: var(--accent-2);
}
</style>
