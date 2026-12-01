<template>
  <div class="preview">
    <div class="modes">
      <button v-for="m in MODES" :key="m" class="chip" :class="{ active: mode === m }" @click="mode = m">{{ t("preview." + m) }}</button>
    </div>
    <canvas ref="el" class="surface" />
    <label class="slider"
      >{{ t("preview.zoom") }} <input v-model.number="mult" type="range" min="1" max="6" /><output>{{ cell }}px</output></label
    >
    <label class="check"><input v-model="teamSim" type="checkbox" /> {{ t("preview.teamSim") }}</label>
    <div v-if="teamSim" class="teams">
      <button v-for="c in TEAM_COLORS" :key="c" class="team" :class="{ active: team === c }" :style="{ background: c }" @click="team = c" />
      <p class="hint warn">{{ t("preview.teamWarn") }}</p>
    </div>
    <p class="hint">{{ t("preview.palettes") }}</p>
    <div class="palettes" v-if="palettes.length">
      <button v-for="p in palettes" :key="p.name" class="swatch" :title="p.name" :style="{ background: `linear-gradient(135deg, ${p.primaryColor} 50%, ${p.secondaryColor} 50%)` }" @click="usePalette(p)" />
    </div>
    <p class="credit">{{ t("preview.credit") }} <a href="https://brayflex.github.io/openfront-utility/" target="_blank" rel="noopener">brayflex.github.io/openfront-utility</a></p>
  </div>
</template>

<script lang="ts">
export default { name: "PreviewPanel" };
</script>

<script setup lang="ts">
// Responsibility: live preview of the pattern as repeated tiles, a simulated territory map, or a 3x3 seam check.
import { computed, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { code, editor, grid } from "@/Composables/UseEditor";
import { catalog } from "@/Composables/UseCatalog";
import type { PaletteEntry } from "@/Core/Cosmetics";

const { t } = useI18n();
const MODES = ["tile", "map", "seams"] as const;
const TEAM_COLORS = ["#d62d2d", "#2d6cd6", "#1fa89a", "#8a3fd0", "#e6c229", "#e8832a", "#3aa84a"];
const mode = ref<(typeof MODES)[number]>("map");
const mult = ref(3);
const teamSim = ref(false);
const team = ref(TEAM_COLORS[0]);
const el = ref<HTMLCanvasElement>();
const cell = computed(() => 2 ** editor.scale * mult.value);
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

function blob(ctx: CanvasRenderingContext2D, circles: [number, number, number][]): void {
  ctx.beginPath();
  for (const [x, y, r] of circles) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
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
  const pattern = ctx.createPattern(tile, "repeat")!;
  if (mode.value === "tile") {
    ctx.fillStyle = pattern;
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
  // Simulated map: ocean, two flat rival territories and the player's patterned territory.
  ctx.fillStyle = "#0d2a47";
  ctx.fillRect(0, 0, cssW, cssH);
  const sx = cssW / 340;
  const scaleCircles = (c: [number, number, number][]) => c.map(([x, y, r]) => [x * sx, y, r * sx] as [number, number, number]);
  const rivals: [string, [number, number, number][]][] = [
    [
      "#9c3a3a",
      [
        [270, 70, 40],
        [300, 110, 34],
      ],
    ],
    [
      "#35609c",
      [
        [250, 200, 42],
        [205, 225, 30],
      ],
    ],
  ];
  for (const [color, circles] of rivals) {
    blob(ctx, scaleCircles(circles));
    ctx.fillStyle = color;
    ctx.fill();
  }
  const mine = scaleCircles([
    [120, 120, 70],
    [70, 165, 50],
    [170, 175, 55],
    [150, 70, 40],
  ]);
  blob(ctx, mine);
  ctx.fillStyle = pattern;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.stroke();
}

watch([code, () => editor.primary, () => editor.secondary, mode, mult, teamSim, team, () => editor.scale], render);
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
