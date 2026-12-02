<template>
  <div class="parts">
    <section>
      <h3>{{ t("parts.title") }}</h3>
      <div class="row buttons">
        <button class="btn" :disabled="editor.partMode" @click="startNewPart()"><FilePlus2 :size="14" /> {{ t("partEdit.new") }}</button>
        <button class="btn" :disabled="editor.partMode || (!editor.selection && !clipboard)" @click="register"><Plus :size="14" /> {{ t("parts.register") }}</button>
      </div>
      <div v-if="!parts.length" class="guide">
        <p>{{ t("parts.guideTitle") }}</p>
        <ol>
          <li>{{ t("parts.guide1") }}</li>
          <li>{{ t("parts.guide2") }}</li>
          <li>{{ t("parts.guide3") }}</li>
        </ol>
      </div>
      <p v-else class="hint">{{ t("parts.placeHint") }}</p>
      <ul class="shelf">
        <li v-for="part in parts" :key="part.id" :class="{ active: part.id === activePartId && editor.tool === 'stamp' }">
          <button class="thumb" :title="t('parts.use')" :disabled="editor.partMode" @click="usePart(part)">
            <PartThumb :part="part" :primary="editor.primary" :secondary="editor.secondary" :size="56" />
          </button>
          <input class="name" :value="part.name" :aria-label="t('parts.rename')" @change="renamePart(part.id, ($event.target as HTMLInputElement).value)" />
          <span class="dim">{{ part.width }}×{{ part.height }}</span>
          <div class="acts">
            <button class="btn place" :disabled="editor.partMode" @click="usePart(part)"><Stamp :size="14" /> {{ t(part.id === activePartId && editor.tool === "stamp" ? "parts.placing" : "parts.place") }}</button>
            <button class="btn icon" :class="{ on: part.id === secondPartId }" :title="t('parts.setB')" @click="toggleSecondPart(part.id)">B</button>
            <button class="btn icon" :disabled="editor.partMode" :title="t('partEdit.edit')" @click="editPart(part.id)"><Pencil :size="14" /></button>
            <button class="btn icon" :title="t('parts.delete')" @click="removePart(part.id)"><Trash2 :size="14" /></button>
          </div>
        </li>
      </ul>
    </section>

    <section>
      <h3>{{ t("parts.brush") }}</h3>
      <div class="row buttons">
        <button class="btn" :disabled="!clipboard" @click="rotateClipboard()"><RotateCw :size="14" /> {{ t("parts.rotate") }}</button>
        <button class="btn" :disabled="!clipboard" @click="flipClipboard(true)"><FlipHorizontal2 :size="14" /> {{ t("parts.mirror") }}</button>
      </div>
      <label class="check"><input v-model="editor.randomOrient" type="checkbox" /> {{ t("parts.random") }}</label>
      <label class="check"><input v-model="editor.clipOverwrite" type="checkbox" /> {{ t("aids.overwrite") }}</label>
      <label class="slider"
        >{{ t("parts.spacing") }} <input v-model.number="editor.stampSpacing" type="range" min="1" max="32" /><output>{{ editor.stampSpacing }}</output></label
      >
      <p class="hint">{{ t("parts.hint") }}</p>
    </section>

    <section>
      <h3>{{ t("parts.tileTitle") }}</h3>
      <div class="row buttons">
        <button v-for="l in LAYOUTS" :key="l" class="btn" :class="{ on: tileLayout === l }" @click="tileLayout = l">{{ t("parts.layout." + l) }}</button>
      </div>
      <button class="btn" :disabled="!activePartId" @click="fill"><Grid3x3 :size="14" /> {{ t("parts.fill") }}</button>
      <p class="hint">{{ t("parts.tileHint") }}</p>
    </section>
  </div>
</template>

<script lang="ts">
export default { name: "PartsPanel" };
</script>

<script setup lang="ts">
// Responsibility: side panel for the parts shelf and the stamp brush options.
import { FilePlus2, FlipHorizontal2, Grid3x3, Pencil, Plus, RotateCw, Stamp, Trash2 } from "lucide-vue-next";
import { useI18n } from "vue-i18n";
import PartThumb from "./PartThumb.vue";
import { activePartId, fillCanvasWithParts, parts, registerPart, removePart, renamePart, secondPartId, tileLayout, toggleSecondPart, usePart } from "@/Composables/UseParts";
import { clipboard, editor, flipClipboard, rotateClipboard } from "@/Composables/UseEditor";
import { editPart, startNewPart } from "@/Composables/UsePartEditor";
import { showToast } from "@/Composables/UseToast";

const { t } = useI18n();
const LAYOUTS = ["repeat", "mirror", "checker"] as const;

function fill(): void {
  fillCanvasWithParts();
}

function register(): void {
  showToast(t(registerPart() ? "parts.registered" : "parts.nothing"));
}
</script>

<style scoped>
.btn.on {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
.parts {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.shelf {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.shelf li {
  display: grid;
  grid-template-columns: 60px 1fr auto;
  align-items: center;
  gap: 8px;
  padding: 4px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--panel-2);
}
.shelf li.active {
  border-color: var(--accent);
}
.acts {
  grid-column: 1 / -1;
  display: flex;
  gap: 6px;
}
.place {
  flex: 1;
}
.guide {
  padding: 8px 10px;
  border: 1px dashed var(--border);
  border-radius: 8px;
  font-size: 13px;
}
.guide p {
  margin: 0 0 4px;
  font-weight: 600;
}
.guide ol {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.thumb {
  padding: 2px;
  border: 0;
  background: none;
  cursor: pointer;
}
.name {
  min-width: 0;
  background: transparent;
  color: var(--text);
  border: 1px solid transparent;
  border-radius: 4px;
  padding: 2px 4px;
}
.name:focus {
  border-color: var(--border);
}
.dim {
  font-size: 11px;
  color: var(--muted);
}
.check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.slider {
  display: grid;
  grid-template-columns: 70px 1fr 28px;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.row {
  display: flex;
  gap: 8px;
}
.buttons .btn {
  flex: 1;
}
</style>
