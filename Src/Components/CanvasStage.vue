<template>
  <div ref="stageEl" class="stage" :class="cursorClass" @contextmenu.prevent>
    <canvas ref="canvasEl" @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp" @pointercancel="onPointerUp" @pointerleave="hover = null" @wheel.prevent="onWheel" />
    <StampHintBar />
    <div class="hud">
      <span v-if="hover">{{ hover.x }}, {{ hover.y }}</span>
      <span>{{ grid.width }}×{{ grid.height }}</span>
      <span>{{ t("stage.pixels", { n: pixelCount }) }}</span>
      <span>{{ Math.round(editor.zoom * 100) / 100 }}px</span>
    </div>
  </div>
</template>

<script lang="ts">
export default { name: "CanvasStage" };
</script>

<script setup lang="ts">
// Responsibility: draws the pattern grid on a canvas and turns pointer gestures into tool strokes.
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import StampHintBar from "./StampHintBar.vue";
import { Painter } from "@/Core/Painter";
import { StrokeSession, paintClip, type StrokeOptions, type StrokeTool } from "@/Core/Stroke";
import { getBrushCells } from "@/Core/Shapes";
import { getSymmetryAxes } from "@/Core/Symmetry";
import { makeRect } from "@/Core/Transforms";
import type { Point } from "@/Core/Grid";
import { clipboard, editor, getSelection, grid, recordStroke, selectLasso, touch } from "@/Composables/UseEditor";

const { t } = useI18n();
const stageEl = ref<HTMLElement>();
const canvasEl = ref<HTMLCanvasElement>();
const OWN_FILL = "rgba(80,200,255,0.5)";
const COPY_FILL = "rgba(255,170,60,0.32)";
const hover = ref<Point | null>(null);
const spaceHeld = ref(false);
const pixelCount = computed(() => {
  void editor.revision;
  return grid.value.countSet();
});
const cursorClass = computed(() => (isPanning.value || editor.tool === "pan" || spaceHeld.value ? "pan" : "draw"));

const offscreen = document.createElement("canvas");
let stageW = 0;
let stageH = 0;
let frame = 0;
let session: StrokeSession | null = null;
let selectAnchor: Point | null = null;
/** Cells visited by the lasso drag in progress (empty when none). */
let lassoPath: Point[] = [];
const isPanning = ref(false);
const pointers = new Map<number, { x: number; y: number }>();
let panStart: { px: number; py: number; ox: number; oy: number } | null = null;
let pinchStart: { dist: number; zoom: number; cx: number; cy: number; panX: number; panY: number } | null = null;

const parseHex = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
};

/** True once the user panned or zoomed by hand; until then a resized stage is re-fitted automatically. */
let viewTouched = false;

function fitView(): void {
  viewTouched = false;
  const g = grid.value;
  const tiles = editor.tileMode ? 3 : 1;
  const margin = 24;
  const zoom = Math.max(2, Math.min(64, Math.floor(Math.min((stageW - margin * 2) / (g.width * tiles), (stageH - margin * 2) / (g.height * tiles)))));
  editor.zoom = zoom;
  editor.panX = Math.round((stageW - g.width * zoom) / 2);
  editor.panY = Math.round((stageH - g.height * zoom) / 2);
}

function scheduleDraw(): void {
  if (!frame) frame = requestAnimationFrame(draw);
}

function draw(): void {
  frame = 0;
  const canvas = canvasEl.value;
  if (!canvas || stageW === 0) return;
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(stageW * dpr) || canvas.height !== Math.round(stageH * dpr)) {
    canvas.width = Math.round(stageW * dpr);
    canvas.height = Math.round(stageH * dpr);
    canvas.style.width = `${stageW}px`;
    canvas.style.height = `${stageH}px`;
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#15161b";
  ctx.fillRect(0, 0, stageW, stageH);

  const g = grid.value;
  const { zoom, panX, panY } = editor;
  const [pr, pg, pb] = parseHex(editor.primary);
  const [sr, sg, sb] = parseHex(editor.secondary);
  offscreen.width = g.width;
  offscreen.height = g.height;
  const octx = offscreen.getContext("2d")!;
  const img = octx.createImageData(g.width, g.height);
  for (let i = 0; i < g.cells.length; i++) {
    const on = g.cells[i] === 1;
    img.data[i * 4] = on ? sr : pr;
    img.data[i * 4 + 1] = on ? sg : pg;
    img.data[i * 4 + 2] = on ? sb : pb;
    img.data[i * 4 + 3] = 255;
  }
  octx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const range = editor.tileMode ? 1 : 0;
  for (let ty = -range; ty <= range; ty++) {
    for (let tx = -range; tx <= range; tx++) {
      const x = panX + tx * g.width * zoom;
      const y = panY + ty * g.height * zoom;
      if (x > stageW || y > stageH || x + g.width * zoom < 0 || y + g.height * zoom < 0) continue;
      ctx.drawImage(offscreen, x, y, g.width * zoom, g.height * zoom);
      if (tx !== 0 || ty !== 0) {
        ctx.fillStyle = "rgba(10,10,16,0.55)";
        ctx.fillRect(x, y, g.width * zoom, g.height * zoom);
      }
    }
  }
  const W = g.width * zoom;
  const H = g.height * zoom;
  if (editor.showGrid && zoom >= 6) {
    for (let i = 0; i <= g.width; i++) line(ctx, panX + i * zoom, panY, panX + i * zoom, panY + H, i % 5 === 0 ? "rgba(128,128,140,0.55)" : "rgba(128,128,140,0.22)");
    for (let j = 0; j <= g.height; j++) line(ctx, panX, panY + j * zoom, panX + W, panY + j * zoom, j % 5 === 0 ? "rgba(128,128,140,0.55)" : "rgba(128,128,140,0.22)");
  }
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(panX, panY, W, H);
  drawSymmetryGuides(ctx, W, H);
  drawHover(ctx);
  drawSelection(ctx);
}

function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, width = 1): void {
  ctx.beginPath();
  ctx.moveTo(x0 + 0.5, y0 + 0.5);
  ctx.lineTo(x1 + 0.5, y1 + 0.5);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawSymmetryGuides(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  const axes = getSymmetryAxes(editor.symmetry, grid.value.width, grid.value.height);
  const { panX, panY } = editor;
  const color = "rgba(255,80,170,0.9)";
  if (axes.vertical) line(ctx, panX + W / 2, panY - 8, panX + W / 2, panY + H + 8, color, 2);
  if (axes.horizontal) line(ctx, panX - 8, panY + H / 2, panX + W + 8, panY + H / 2, color, 2);
  if (axes.diagonal) line(ctx, panX, panY, panX + W, panY + H, color, 2);
  if (axes.center) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(panX + W / 2, panY + H / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHover(ctx: CanvasRenderingContext2D): void {
  if (!hover.value || editor.tool === "pan" || editor.tool === "select") return;
  const painter = new Painter(grid.value, { symmetry: editor.symmetry, wrap: editor.tileMode });
  const { zoom, panX, panY } = editor;
  ctx.fillStyle = "rgba(80,200,255,0.3)";
  ctx.strokeStyle = "rgba(80,200,255,0.95)";
  ctx.lineWidth = 1;
  if (editor.tool === "stamp" && clipboard.value) {
    const clip = clipboard.value;
    const ghost = grid.value.clone();
    paintClip(new Painter(ghost, { symmetry: editor.symmetry, wrap: editor.tileMode }), clip, hover.value, true);
    // the footprint under the cursor is drawn strongly, mirrored / wrapped copies lightly
    const own = grid.value.clone();
    paintClip(new Painter(own, { symmetry: "none", wrap: false }), clip, hover.value, true);
    for (let y = 0; y < ghost.height; y++) {
      for (let x = 0; x < ghost.width; x++) {
        if (ghost.get(x, y) === grid.value.get(x, y) || !ghost.get(x, y)) continue;
        ctx.fillStyle = own.get(x, y) !== grid.value.get(x, y) ? OWN_FILL : COPY_FILL;
        ctx.fillRect(panX + x * zoom, panY + y * zoom, zoom, zoom);
      }
    }
    return;
  }
  const cells = editor.tool === "pen" || editor.tool === "eraser" || editor.tool === "dither" ? getBrushCells(hover.value, editor.penSize) : [hover.value];
  for (const c of cells) {
    const { own, copies } = painter.splitTargets(c);
    ctx.fillStyle = COPY_FILL;
    for (const q of copies) ctx.fillRect(panX + q.x * zoom, panY + q.y * zoom, zoom, zoom);
    if (own) {
      ctx.fillStyle = OWN_FILL;
      ctx.fillRect(panX + own.x * zoom, panY + own.y * zoom, zoom, zoom);
    }
  }
}

function drawSelection(ctx: CanvasRenderingContext2D): void {
  const s = editor.selection;
  if (!s) {
    drawLassoPath(ctx);
    return;
  }
  const { zoom, panX, panY } = editor;
  const mask = getSelection()?.mask;
  if (mask) {
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (mask[y * s.w + x]) ctx.fillRect(panX + (s.x + x) * zoom, panY + (s.y + y) * zoom, zoom, zoom);
  }
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.strokeRect(panX + s.x * zoom, panY + s.y * zoom, s.w * zoom, s.h * zoom);
  ctx.setLineDash([]);
  drawLassoPath(ctx);
}

/** Draws the lasso path while it is being dragged. */
function drawLassoPath(ctx: CanvasRenderingContext2D): void {
  if (lassoPath.length < 2) return;
  const { zoom, panX, panY } = editor;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  lassoPath.forEach((p, i) => (i === 0 ? ctx.moveTo : ctx.lineTo).call(ctx, panX + (p.x + 0.5) * zoom, panY + (p.y + 0.5) * zoom));
  ctx.stroke();
}

function cellAt(e: PointerEvent | WheelEvent): Point {
  const rect = canvasEl.value!.getBoundingClientRect();
  return { x: Math.floor((e.clientX - rect.left - editor.panX) / editor.zoom), y: Math.floor((e.clientY - rect.top - editor.panY) / editor.zoom) };
}

function buildOptions(e: PointerEvent): StrokeOptions {
  return {
    tool: editor.tool as StrokeTool,
    erase: e.button === 2 || e.altKey,
    penSize: editor.penSize,
    starSize: editor.starSize,
    circleSize: editor.circleSize,
    shapeFill: editor.shapeFill,
    pixelPerfect: editor.pixelPerfect,
    penToggle: editor.penToggle,
    snap: e.shiftKey,
    clip: clipboard.value,
    clipOverwrite: editor.clipOverwrite,
    stampSpacing: editor.stampSpacing,
    randomOrient: editor.randomOrient,
    dither: editor.ditherPattern,
    symmetry: editor.symmetry,
    wrap: editor.tileMode,
  };
}

function onPointerDown(e: PointerEvent): void {
  canvasEl.value!.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    session?.cancel();
    session = null;
    selectAnchor = null;
    lassoPath = [];
    const [a, b] = [...pointers.values()];
    viewTouched = true;
    pinchStart = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: editor.zoom, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, panX: editor.panX, panY: editor.panY };
    touch();
    return;
  }
  if (pointers.size > 2) return;
  if (e.button === 1 || editor.tool === "pan" || spaceHeld.value) {
    isPanning.value = true;
    viewTouched = true;
    panStart = { px: e.clientX, py: e.clientY, ox: editor.panX, oy: editor.panY };
    return;
  }
  const cell = cellAt(e);
  if (editor.tool === "select") {
    editor.selection = null;
    editor.selectionMask = null;
    if (editor.selectShape === "lasso") lassoPath = [cell];
    else selectAnchor = cell;
    return;
  }
  session = new StrokeSession(grid.value, buildOptions(e), cell);
  touch();
}

function onPointerMove(e: PointerEvent): void {
  const cell = cellAt(e);
  hover.value = cell;
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinchStart && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    const zoom = Math.max(2, Math.min(80, pinchStart.zoom * (dist / pinchStart.dist)));
    const rect = canvasEl.value!.getBoundingClientRect();
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
    const worldX = (pinchStart.cx - rect.left - pinchStart.panX) / pinchStart.zoom;
    const worldY = (pinchStart.cy - rect.top - pinchStart.panY) / pinchStart.zoom;
    editor.zoom = zoom;
    editor.panX = cx - rect.left - worldX * zoom;
    editor.panY = cy - rect.top - worldY * zoom;
    return;
  }
  if (panStart) {
    editor.panX = panStart.ox + e.clientX - panStart.px;
    editor.panY = panStart.oy + e.clientY - panStart.py;
    return;
  }
  if (selectAnchor) {
    editor.selection = makeRect(selectAnchor.x, selectAnchor.y, cell.x, cell.y, grid.value);
    return;
  }
  if (lassoPath.length) {
    const last = lassoPath[lassoPath.length - 1];
    if (last.x !== cell.x || last.y !== cell.y) {
      lassoPath.push(cell);
      touch();
    }
    return;
  }
  if (session && pointers.has(e.pointerId)) {
    session.update(cell);
    touch();
  }
}

function onPointerUp(e: PointerEvent): void {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinchStart = null;
  if (panStart) {
    panStart = null;
    isPanning.value = false;
  }
  if (selectAnchor) {
    selectAnchor = null;
    if (editor.selection && editor.selection.w * editor.selection.h <= 1) editor.selection = null;
  }
  if (lassoPath.length) {
    selectLasso(lassoPath);
    lassoPath = [];
    touch();
  }
  if (session) {
    if (session.finish()) recordStroke(session.before);
    session = null;
    touch();
  }
}

function onWheel(e: WheelEvent): void {
  viewTouched = true;
  const rect = canvasEl.value!.getBoundingClientRect();
  const factor = Math.exp(-e.deltaY * 0.0015);
  const zoom = Math.max(2, Math.min(80, editor.zoom * factor));
  const worldX = (e.clientX - rect.left - editor.panX) / editor.zoom;
  const worldY = (e.clientY - rect.top - editor.panY) / editor.zoom;
  editor.zoom = zoom;
  editor.panX = e.clientX - rect.left - worldX * zoom;
  editor.panY = e.clientY - rect.top - worldY * zoom;
}

const keyDown = (e: KeyboardEvent) => {
  if (e.code === "Space" && !(e.target as HTMLElement).closest("input,textarea,select")) {
    spaceHeld.value = true;
    e.preventDefault();
  }
};
const keyUp = (e: KeyboardEvent) => {
  if (e.code === "Space") spaceHeld.value = false;
};

let observer: ResizeObserver;
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    const first = stageW === 0;
    const dw = entry.contentRect.width - stageW;
    const dh = entry.contentRect.height - stageH;
    stageW = entry.contentRect.width;
    stageH = entry.contentRect.height;
    if (first || !viewTouched) fitView();
    else {
      editor.panX += dw / 2;
      editor.panY += dh / 2;
    }
    scheduleDraw();
  });
  observer.observe(stageEl.value!);
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
});
onBeforeUnmount(() => {
  observer.disconnect();
  window.removeEventListener("keydown", keyDown);
  window.removeEventListener("keyup", keyUp);
  cancelAnimationFrame(frame);
});

watch(() => [editor.revision, editor.zoom, editor.panX, editor.panY, editor.showGrid, editor.symmetry, editor.tileMode, editor.selection, editor.primary, editor.secondary, editor.tool, editor.penSize, editor.ditherPattern, hover.value, grid.value], scheduleDraw, { deep: false });
watch(() => editor.fitTick, fitView);
// only the tile-mode toggle re-fits the view; other operations keep zoom and pan
watch(() => editor.tileMode, fitView);
// a size change keeps the grid centre where it was instead of re-fitting
watch(
  () => [grid.value.width, grid.value.height] as const,
  ([w, h], [oldW, oldH]) => {
    if (w === oldW && h === oldH) return;
    editor.panX += ((oldW - w) * editor.zoom) / 2;
    editor.panY += ((oldH - h) * editor.zoom) / 2;
  },
);
</script>

<style scoped>
.stage {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  touch-action: none;
  background: #15161b;
  border-radius: 10px;
}
.stage.draw {
  cursor: crosshair;
}
.stage.pan {
  cursor: grab;
}
canvas {
  display: block;
}
.hud {
  position: absolute;
  left: 8px;
  bottom: 8px;
  display: flex;
  gap: 10px;
  font:
    12px/1 ui-monospace,
    monospace;
  color: #c9cbd4;
  background: rgba(10, 10, 14, 0.65);
  padding: 5px 8px;
  border-radius: 6px;
  pointer-events: none;
}
</style>
