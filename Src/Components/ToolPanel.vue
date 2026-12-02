<template>
  <nav class="tools" :aria-label="t('tools.title')">
    <button v-for="tool in TOOLS" :key="tool.id" class="tool" :class="{ active: editor.tool === tool.id }" :title="`${t('tools.' + tool.id)} (${keyHint(tool.action)})`" :aria-pressed="editor.tool === tool.id" @click="editor.tool = tool.id">
      <component :is="tool.icon" :size="20" />
      <span class="label">{{ t("tools." + tool.id) }}</span>
    </button>
    <span class="sep" />
    <button class="tool" :disabled="!editor.canUndo" :title="`${t('edit.undo')} (${keyHint('edit.undo')})`" @click="undo">
      <Undo2 :size="20" /><span class="label">{{ t("edit.undo") }}</span>
    </button>
    <button class="tool" :disabled="!editor.canRedo" :title="`${t('edit.redo')} (${keyHint('edit.redo')})`" @click="redo">
      <Redo2 :size="20" /><span class="label">{{ t("edit.redo") }}</span>
    </button>
  </nav>
</template>

<script lang="ts">
export default { name: "ToolPanel" };
</script>

<script setup lang="ts">
// Responsibility: vertical (desktop) / horizontal (mobile) tool selector with undo/redo.
import { useI18n } from "vue-i18n";
import { Eraser, Hand, Minus, PaintBucket, Pencil, Redo2, Square, SquareDashed, Circle, CircleDot, Stamp, Star, Grid3x3, Undo2, SprayCan } from "lucide-vue-next";
import { editor, redo, undo, type ToolId } from "@/Composables/UseEditor";
import { getKeymap } from "@/Composables/UseSettings";
import type { ActionId } from "@/Core/Keymap";

const { t } = useI18n();
const TOOLS: { id: ToolId; icon: unknown; action: ActionId }[] = [
  { id: "pen", icon: Pencil, action: "tool.pen" },
  { id: "eraser", icon: Eraser, action: "tool.eraser" },
  { id: "line", icon: Minus, action: "tool.line" },
  { id: "rect", icon: Square, action: "tool.rect" },
  { id: "ellipse", icon: Circle, action: "tool.ellipse" },
  { id: "circle", icon: CircleDot, action: "tool.circle" },
  { id: "star", icon: Star, action: "tool.star" },
  { id: "fill", icon: PaintBucket, action: "tool.fill" },
  { id: "shade", icon: Grid3x3, action: "tool.shade" },
  { id: "dither", icon: SprayCan, action: "tool.dither" },
  { id: "stamp", icon: Stamp, action: "tool.stamp" },
  { id: "select", icon: SquareDashed, action: "tool.select" },
  { id: "pan", icon: Hand, action: "tool.pan" },
];

function keyHint(action: ActionId): string {
  return (getKeymap()[action]?.[0] ?? "").replace("mod+", "⌘/Ctrl+").toUpperCase();
}
</script>

<style scoped>
.tools {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px;
  overflow-y: auto;
}
.tool {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  width: 100%;
  min-width: 52px;
  padding: 7px 4px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text);
  cursor: pointer;
  font: 10px/1.1 var(--font);
}
.tool:hover:not(:disabled) {
  background: var(--panel-2);
}
.tool.active {
  background: var(--accent);
  color: #fff;
}
.tool:disabled {
  opacity: 0.35;
  cursor: default;
}
.label {
  max-width: 56px;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sep {
  height: 1px;
  background: var(--border);
  margin: 4px 0;
}
@media (max-width: 900px) {
  .tools {
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: center;
    overflow: visible;
    padding: 4px;
  }
  .tool {
    width: auto;
    min-width: 44px;
    min-height: 44px;
    flex: 1 0 44px;
    max-width: 72px;
  }
  .sep {
    display: none;
  }
}
@media (max-width: 600px) {
  .tools {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
  .tool {
    max-width: none;
  }
  .label {
    display: none;
  }
}
</style>
