<template>
  <div v-if="isPlacing" class="hint" role="status">
    <span class="msg"
      ><Stamp :size="14" /> <strong>{{ activePart ? t("placing.part", { name: activePart.name }) : t("placing.clip") }}</strong> — {{ t("placing.how") }}</span
    >
    <button class="btn" @click="rotateClipboard()"><RotateCw :size="14" /> {{ t("parts.rotate") }}</button>
    <button class="btn" @click="flipClipboard(true)"><FlipHorizontal2 :size="14" /> {{ t("parts.mirror") }}</button>
    <button class="btn" @click="stopPlacing()"><X :size="14" /> {{ t("placing.done") }}</button>
  </div>
</template>

<script lang="ts">
export default { name: "StampHintBar" };
</script>

<script setup lang="ts">
// Responsibility: floating bar over the canvas explaining how to place the stamped part and offering rotate / mirror / finish.
import { computed } from "vue";
import { FlipHorizontal2, RotateCw, Stamp, X } from "lucide-vue-next";
import { useI18n } from "vue-i18n";
import { clipboard, editor, flipClipboard, rotateClipboard } from "@/Composables/UseEditor";
import { activePartId, parts, stopPlacing } from "@/Composables/UseParts";

const { t } = useI18n();
/** True while the stamp tool holds something to place. */
const isPlacing = computed(() => editor.tool === "stamp" && clipboard.value !== null);
/** The shelf part being placed, when the brush came from the shelf. */
const activePart = computed(() => parts.value.find((p) => p.id === activePartId.value) ?? null);
</script>

<style scoped>
.hint {
  position: absolute;
  top: 8px;
  left: 8px;
  right: 8px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(10, 10, 14, 0.85);
  border: 1px solid var(--accent);
  color: #e6e8f0;
  font-size: 13px;
}
.msg {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1 1 260px;
}
</style>
