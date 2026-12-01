<template><canvas ref="el" :style="{ width: size + 'px', height: size + 'px' }" /></template>

<script lang="ts">
export default { name: "PatternThumb" };
</script>

<script setup lang="ts">
// Responsibility: small canvas thumbnail of a pattern code in two colours (single tile or repeated).
import { onMounted, ref, watch } from "vue";
import { tryDecodePattern } from "@/Core/PatternCodec";

const props = defineProps<{ code: string; primary: string; secondary: string; size: number; tiled?: boolean }>();
const el = ref<HTMLCanvasElement>();

function render(): void {
  const canvas = el.value;
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const px = Math.round(props.size * dpr);
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = props.primary;
  ctx.fillRect(0, 0, px, px);
  const data = tryDecodePattern(props.code);
  if (!data) return;
  const { grid } = data;
  const tile = document.createElement("canvas");
  tile.width = grid.width;
  tile.height = grid.height;
  const tctx = tile.getContext("2d")!;
  tctx.fillStyle = props.primary;
  tctx.fillRect(0, 0, grid.width, grid.height);
  tctx.fillStyle = props.secondary;
  for (let y = 0; y < grid.height; y++) for (let x = 0; x < grid.width; x++) if (grid.get(x, y)) tctx.fillRect(x, y, 1, 1);
  if (props.tiled) {
    const cell = Math.max(1, Math.floor(px / (Math.max(grid.width, grid.height) * 1.6)));
    const scaled = document.createElement("canvas");
    scaled.width = grid.width * cell;
    scaled.height = grid.height * cell;
    const sctx = scaled.getContext("2d")!;
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(tile, 0, 0, scaled.width, scaled.height);
    ctx.fillStyle = ctx.createPattern(scaled, "repeat")!;
    ctx.fillRect(0, 0, px, px);
  } else {
    const scale = Math.min(px / grid.width, px / grid.height);
    const w = grid.width * scale;
    const h = grid.height * scale;
    ctx.drawImage(tile, (px - w) / 2, (px - h) / 2, w, h);
  }
}

onMounted(render);
watch(props, render);
</script>
