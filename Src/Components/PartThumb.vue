<template><canvas ref="el" :style="{ width: size + 'px', height: size + 'px' }" /></template>

<script lang="ts">
export default { name: "PartThumb" };
</script>

<script setup lang="ts">
// Responsibility: small canvas thumbnail of a stored part in two colours.
import { onMounted, ref, watch } from "vue";
import type { Part } from "@/Core/PartLibrary";

const props = defineProps<{ part: Part; primary: string; secondary: string; size: number }>();
const el = ref<HTMLCanvasElement>();

function render(): void {
  const canvas = el.value;
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const px = Math.round(props.size * dpr);
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = props.primary;
  ctx.fillRect(0, 0, px, px);
  const { width, height, bits } = props.part;
  const cell = Math.max(1, Math.floor(Math.min(px / width, px / height)));
  const ox = Math.floor((px - width * cell) / 2);
  const oy = Math.floor((px - height * cell) / 2);
  ctx.fillStyle = props.secondary;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (bits[y * width + x] === "1") ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
}

onMounted(render);
watch(props, render, { deep: true });
</script>

<style scoped>
canvas {
  image-rendering: pixelated;
  border-radius: 4px;
  display: block;
}
</style>
