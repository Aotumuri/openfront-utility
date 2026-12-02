<template>
  <div class="draw">
    <PatternThumb :code="code" :primary="editor.primary" :secondary="editor.secondary" :size="120" tiled class="thumb" />

    <section>
      <h3>{{ t("symmetry.title") }}</h3>
      <div class="sym-grid">
        <button v-for="m in SYMMETRY_MODES" :key="m" class="chip" :class="{ active: editor.symmetry === m }" :disabled="!isModeAvailable(m, grid.width, grid.height)" :title="t('symmetry.' + m)" @click="editor.symmetry = m">
          <span class="glyph">{{ GLYPH[m] }}</span><span>{{ t("symmetry." + m) }}</span>
        </button>
      </div>
      <label class="check"><input v-model="editor.tileMode" type="checkbox" /> {{ t("aids.tileMode") }}</label>
      <p class="hint">{{ t("aids.tileModeHint") }}</p>
    </section>

    <section>
      <h3>{{ t("aids.title") }}</h3>
      <label v-if="isShown('pixelPerfect')" class="check"><input v-model="editor.pixelPerfect" type="checkbox" /> {{ t("aids.pixelPerfect") }}</label>
      <label v-if="isShown('penToggle')" class="check"><input v-model="editor.penToggle" type="checkbox" /> {{ t("aids.penToggle") }}</label>
      <label class="check"><input v-model="editor.showGrid" type="checkbox" /> {{ t("aids.showGrid") }}</label>
      <label v-if="isShown('shapeFill')" class="check"><input v-model="editor.shapeFill" type="checkbox" /> {{ t("aids.fillShapes") }}</label>
      <label v-if="isShown('clipOverwrite')" class="check"><input v-model="editor.clipOverwrite" type="checkbox" /> {{ t("aids.overwrite") }}</label>
      <p class="hint">{{ t("aids.shiftHint") }}</p>
    </section>

    <DitherEditor v-if="editor.tool === 'dither'" />

    <section v-if="hasRelevantSetting(SIZE_SETTINGS, editor.tool)">
      <h3>{{ t("tools.sizes") }}</h3>
      <label v-if="isShown('penSize')" class="slider"
        >{{ t("tools.penSize") }} <input v-model.number="editor.penSize" type="range" min="1" max="9" /><output>{{ editor.penSize }}</output></label
      >
      <label v-if="isShown('circleSize')" class="slider"
        >{{ t("tools.circleSize") }} <input v-model.number="editor.circleSize" type="range" min="1" max="30" /><output>{{ editor.circleSize }}</output></label
      >
      <label v-if="isShown('starSize')" class="slider"
        >{{ t("tools.starSize") }} <input v-model.number="editor.starSize" type="range" min="2" max="30" /><output>{{ editor.starSize }}</output></label
      >
    </section>

    <section>
      <h3>{{ t("canvas.title") }}</h3>
      <div class="row">
        <label>{{ t("canvas.width") }} <input type="number" :min="LIMITS.minSize" :max="getSizeLimits().maxWidth" :value="grid.width" @change="resizeGrid(Number(($event.target as HTMLInputElement).value), grid.height)" /></label>
        <label>{{ t("canvas.height") }} <input type="number" :min="LIMITS.minSize" :max="getSizeLimits().maxHeight" :value="grid.height" @change="resizeGrid(grid.width, Number(($event.target as HTMLInputElement).value))" /></label>
        <label
          >{{ t("canvas.scale") }}
          <select v-model.number="editor.scale">
            <option v-for="s in 8" :key="s" :value="s - 1">{{ 2 ** (s - 1) }}×</option>
          </select>
        </label>
      </div>
      <div class="row buttons">
        <button class="btn" @click="rotateSelectionOrAll(true)"><RotateCw :size="14" /> {{ t("canvas.rotate") }}</button>
        <button class="btn" @click="flip(true)"><FlipHorizontal2 :size="14" /> {{ t("canvas.flipH") }}</button>
        <button class="btn" @click="flip(false)"><FlipVertical2 :size="14" /> {{ t("canvas.flipV") }}</button>
        <button class="btn" @click="invert"><Contrast :size="14" /> {{ t("canvas.invert") }}</button>
        <button class="btn" @click="clearGrid"><Eraser :size="14" /> {{ t("canvas.clear") }}</button>
        <button class="btn" @click="editor.fitTick++"><Maximize :size="14" /> {{ t("canvas.fit") }}</button>
        <button class="btn" :disabled="editor.partMode || editor.scratchMode" :title="t('scratch.hint')" @click="startScratch()"><NotebookPen :size="14" /> {{ t("scratch.start") }}</button>
      </div>
      <p class="hint">{{ t("canvas.shiftHint") }}</p>
    </section>

    <section v-if="editor.selection || clipboard || editor.tool === 'select'">
      <h3>{{ t("selection.title") }}</h3>
      <div class="row buttons">
        <button v-for="shape in SHAPES" :key="shape" class="chip" :class="{ active: editor.selectShape === shape }" @click="editor.selectShape = shape">{{ t("selection." + shape) }}</button>
      </div>
      <div class="row buttons">
        <button class="btn" :disabled="!editor.selection" @click="runAction('edit.copy')"><Copy :size="14" /> {{ t("selection.copy") }}</button>
        <button class="btn" :disabled="!editor.selection" @click="runAction('edit.cut')"><Scissors :size="14" /> {{ t("selection.cut") }}</button>
        <button class="btn" :disabled="!clipboard" @click="runAction('edit.paste')"><ClipboardPaste :size="14" /> {{ t("selection.paste") }}</button>
        <button class="btn" :disabled="!clipboard" @click="flipClipboard(true)"><FlipHorizontal2 :size="14" /> {{ t("selection.mirrorBrush") }}</button>
        <button class="btn" :disabled="!editor.selection" @click="runAction('edit.delete')"><Trash2 :size="14" /> {{ t("selection.delete") }}</button>
        <button class="btn" :disabled="!editor.selection || editor.partMode" :title="t('selection.cropHint')" @click="cropToSelection()"><Crop :size="14" /> {{ t("selection.crop") }}</button>
      </div>
    </section>

    <ColorPanel />
  </div>
</template>

<script lang="ts">
export default { name: "DrawPanel" };
</script>

<script setup lang="ts">
// Responsibility: right-hand "Draw" tab — symmetry, drawing aids and sizes for the active tool, canvas size/transform, colours.
import { useI18n } from "vue-i18n";
import { Crop, ClipboardPaste, Contrast, Copy, Eraser, FlipHorizontal2, FlipVertical2, Maximize, RotateCw, Scissors, Trash2, NotebookPen } from "lucide-vue-next";
import { startScratch } from "@/Composables/UseScratch";
import { isModeAvailable, SYMMETRY_MODES, type SymmetryMode } from "@/Core/Symmetry";
import { LIMITS } from "@/Core/PatternCodec";
import { hasRelevantSetting, isSettingRelevant, SIZE_SETTINGS, type ToolSetting } from "@/Core/ToolSettings";
import { clearGrid, clipboard, code, editor, flip, cropToSelection, flipClipboard, getSizeLimits, grid, invert, resizeGrid, rotateSelectionOrAll } from "@/Composables/UseEditor";
import { runAction } from "@/Composables/UseActions";
import PatternThumb from "./PatternThumb.vue";
import ColorPanel from "./ColorPanel.vue";
import DitherEditor from "./DitherEditor.vue";

const { t } = useI18n();
const SHAPES = ["rect", "lasso"] as const;
const GLYPH: Record<SymmetryMode, string> = { none: "∅", mirrorX: "↔", mirrorY: "↕", mirrorXY: "✛", rot2: "↻2", rot4: "↻4", diag: "⤡", dihedral8: "✱" };

/** Tells whether a tool-specific setting applies to the active tool. */
function isShown(setting: ToolSetting): boolean {
  return isSettingRelevant(setting, editor.tool);
}
</script>

<style scoped>
.draw {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.thumb {
  align-self: center;
  border-radius: 8px;
}
section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.sym-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}
.chip {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 6px 2px;
  font-size: 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel-2);
  color: var(--text);
  cursor: pointer;
}
.chip .glyph {
  font-size: 18px;
  line-height: 1;
}
.chip.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
.chip:disabled {
  opacity: 0.3;
  cursor: default;
}
.check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.slider {
  display: grid;
  grid-template-columns: 90px 1fr 28px;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.row label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
  color: var(--muted);
}
.row input,
.row select {
  width: 70px;
}
.buttons .btn {
  flex: 1 1 45%;
}
</style>
