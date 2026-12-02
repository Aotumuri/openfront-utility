<template>
  <ModalDialog :open="open" :title="t('image.title')" @close="emit('close')">
    <div class="wrap">
      <label class="btn file">{{ t("image.choose") }}<input type="file" accept="image/*" @change="onFile" /></label>
      <template v-if="bitmap">
        <div class="row">
          <label
            >{{ t("image.fit") }}
            <select v-model="fit">
              <option value="stretch">{{ t("image.stretch") }}</option>
              <option value="contain">{{ t("image.contain") }}</option>
              <option value="cover">{{ t("image.cover") }}</option>
            </select>
          </label>
          <label
            >{{ t("image.mode") }}
            <select v-model="s.mode">
              <option value="brightness">{{ t("image.brightness") }}</option>
              <option value="target-color">{{ t("image.targetColor") }}</option>
              <option value="rgb-rules">{{ t("image.rgbRules") }}</option>
            </select>
          </label>
          <label>{{ t("image.alpha") }} <input v-model.number="s.alphaThreshold" type="range" min="0" max="255" /></label>
        </div>
        <div v-if="s.mode === 'brightness'" class="row">
          <label
            >{{ t("image.darkOn") }}
            <select v-model="s.brightness.comparator">
              <option value="lte">{{ t("image.darker") }}</option>
              <option value="gte">{{ t("image.lighter") }}</option>
            </select>
          </label>
          <label>{{ t("image.threshold") }} <input v-model.number="s.brightness.threshold" type="range" min="0" max="255" /></label>
          <label
            >{{ t("image.dither") }}
            <select v-model="s.dither">
              <option value="none">{{ t("image.ditherNone") }}</option>
              <option value="floyd-steinberg">{{ t("image.ditherFloyd") }}</option>
              <option value="ordered">{{ t("image.ditherOrdered") }}</option>
            </select>
          </label>
        </div>
        <div v-else-if="s.mode === 'target-color'" class="row">
          <label>{{ t("image.color") }} <input v-model="s.targetColor.hex" type="color" /></label>
          <label>{{ t("image.tolerance") }} <input v-model.number="s.targetColor.tolerance" type="range" min="0" :max="MAX_DISTANCE" /></label>
          <label
            >{{ t("image.match") }}
            <select v-model="s.targetColor.matchMode">
              <option value="match">{{ t("image.matchOn") }}</option>
              <option value="exclude">{{ t("image.matchOff") }}</option>
            </select>
          </label>
        </div>
        <div v-else class="row">
          <label v-for="ch in CHANNELS" :key="ch"
            >{{ ch.toUpperCase() }}
            <select v-model="s.rgbRules[ch].comparator">
              <option value="ignore">–</option>
              <option value="lte">≤</option>
              <option value="gte">≥</option>
            </select>
            <input v-model.number="s.rgbRules[ch].threshold" type="range" min="0" max="255" />
          </label>
          <label
            >{{ t("image.combine") }}
            <select v-model="s.rgbRules.combineMode">
              <option value="all">{{ t("image.all") }}</option>
              <option value="any">{{ t("image.any") }}</option>
            </select>
          </label>
        </div>
        <canvas ref="previewEl" class="preview" />
        <div class="row end">
          <button class="btn primary" @click="apply">{{ t("image.apply") }}</button>
        </div>
      </template>
    </div>
  </ModalDialog>
</template>

<script lang="ts">
export default { name: "ImageImportDialog" };
</script>

<script setup lang="ts">
// Responsibility: image -> pattern import with live threshold preview.
import { nextTick, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { applyChange, editor, grid } from "@/Composables/UseEditor";
import { convertRasterToGrid, createDefaultConversionSettings } from "@/Core/ImageConversion";
import { Grid } from "@/Core/Grid";
import ModalDialog from "./ModalDialog.vue";

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();
const { t } = useI18n();
const MAX_DISTANCE = 442;
const CHANNELS = ["red", "green", "blue"] as const;
const s = reactive(createDefaultConversionSettings());
const fit = ref<"stretch" | "contain" | "cover">("contain");
const bitmap = ref<ImageBitmap | null>(null);
const previewEl = ref<HTMLCanvasElement>();
let result: Grid | null = null;

async function onFile(e: Event): Promise<void> {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  bitmap.value = await createImageBitmap(file);
  await nextTick();
  refresh();
}

function refresh(): void {
  const bmp = bitmap.value;
  if (!bmp) return;
  const { width, height } = grid.value;
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const k = fit.value === "stretch" ? 0 : fit.value === "contain" ? Math.min(width / bmp.width, height / bmp.height) : Math.max(width / bmp.width, height / bmp.height);
  const w = fit.value === "stretch" ? width : bmp.width * k;
  const h = fit.value === "stretch" ? height : bmp.height * k;
  ctx.drawImage(bmp, (width - w) / 2, (height - h) / 2, w, h);
  const data = ctx.getImageData(0, 0, width, height);
  result = convertRasterToGrid({ width, height, data: data.data }, s);
  const p = previewEl.value;
  if (!p) return;
  const cell = Math.max(2, Math.floor(480 / width));
  p.width = width * cell;
  p.height = height * cell;
  const pctx = p.getContext("2d")!;
  pctx.fillStyle = editor.primary;
  pctx.fillRect(0, 0, p.width, p.height);
  pctx.fillStyle = editor.secondary;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (result.get(x, y)) pctx.fillRect(x * cell, y * cell, cell, cell);
}

function apply(): void {
  if (!result) return;
  const next = result;
  applyChange((g) => g.copyFrom(next));
  emit("close");
}

watch([s, fit], refresh, { deep: true });
watch(
  () => props.open,
  (o) => o && refresh(),
);
</script>

<style scoped>
.wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.row label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 12px;
  color: var(--muted);
}
.end {
  justify-content: flex-end;
}
.file input {
  display: none;
}
.file {
  cursor: pointer;
  align-self: flex-start;
}
.preview {
  max-width: 100%;
  image-rendering: pixelated;
  border-radius: 8px;
  border: 1px solid var(--border);
}
</style>
