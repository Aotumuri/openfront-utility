<template>
  <div class="output">
    <section>
      <h3>{{ t("output.code") }}</h3>
      <textarea readonly rows="4" :value="code" />
      <button class="btn" @click="copy(code)"><Copy :size="14" /> {{ t("common.copy") }}</button>
    </section>

    <section>
      <h3>{{ t("output.load") }}</h3>
      <div class="row">
        <input v-model="incoming" type="text" :placeholder="t('output.loadPlaceholder')" />
        <button class="btn" @click="load">{{ t("output.loadBtn") }}</button>
      </div>
      <p v-if="error" class="hint warn">{{ t("output.invalid") }}</p>
    </section>

    <section>
      <h3>{{ t("output.share") }}</h3>
      <div class="row buttons">
        <button class="btn" @click="copy(buildShareLink())"><Link :size="14" /> {{ t("output.link") }}</button>
        <button class="btn" @click="copy(buildShareLink(true))"><Eye :size="14" /> {{ t("output.previewLink") }}</button>
        <button class="btn" @click="copy(discord)"><MessageSquare :size="14" /> {{ t("output.discord") }}</button>
        <button class="btn" @click="copy(devSnippet)"><Terminal :size="14" /> {{ t("output.dev") }}</button>
        <button class="btn" @click="downloadPng"><Download :size="14" /> {{ t("output.png") }}</button>
      </div>
      <div class="hint">
        <strong>{{ t("output.devTitle") }}</strong>
        <ol>
          <li>{{ t("output.devStep1") }}</li>
          <li>{{ t("output.devStep2") }}</li>
          <li>{{ t("output.devStep3") }}</li>
        </ol>
      </div>
    </section>

    <section>
      <h3>{{ t("output.import") }}</h3>
      <button class="btn" @click="imageOpen = true"><ImageIcon :size="14" /> {{ t("output.importImage") }}</button>
    </section>
    <ImageImportDialog :open="imageOpen" @close="imageOpen = false" />
  </div>
</template>

<script lang="ts">
export default { name: "OutputPanel" };
</script>

<script setup lang="ts">
// Responsibility: export (code, links, Discord/dev snippets, PNG) and import (code, image) actions.
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { Copy, Download, Eye, Image as ImageIcon, Link, MessageSquare, Terminal } from "lucide-vue-next";
import { buildShareLink, code, editor, grid, loadCode } from "@/Composables/UseEditor";
import { overwriteGuard } from "@/Composables/UseProjects";
import { copyText, showToast } from "@/Composables/UseToast";
import { buildDevSnippet } from "@/Core/DevSnippet";
import { tryDecodePattern } from "@/Core/PatternCodec";
import ImageImportDialog from "./ImageImportDialog.vue";

const { t } = useI18n();
const incoming = ref("");
const error = ref(false);
const imageOpen = ref(false);

const discord = computed(() => `\`\`\`\n${code.value}\n\`\`\`\nPrimary ${editor.primary}\nSecondary ${editor.secondary}`);
const devSnippet = computed(() => buildDevSnippet(code.value, editor.primary, editor.secondary));

async function copy(text: string): Promise<void> {
  showToast((await copyText(text)) ? t("common.copied") : t("common.copyFailed"));
}
function load(): void {
  const raw = incoming.value.trim();
  const fromLink = raw.includes("#") ? raw.slice(raw.indexOf("#")) : raw;
  const text = fromLink.replace(/^#/, "").split("?")[0];
  // invalid input is reported without asking to overwrite
  error.value = !tryDecodePattern(text);
  if (error.value) return;
  overwriteGuard.request(() => {
    if (!loadCode(text)) return;
    incoming.value = "";
    editor.sideTab = "draw";
  });
}
function downloadPng(): void {
  const g = grid.value;
  const cell = 8;
  const canvas = document.createElement("canvas");
  canvas.width = g.width * cell;
  canvas.height = g.height * cell;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = editor.primary;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = editor.secondary;
  for (let y = 0; y < g.height; y++) for (let x = 0; x < g.width; x++) if (g.get(x, y)) ctx.fillRect(x * cell, y * cell, cell, cell);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = "pattern.png";
  a.click();
}
</script>

<style scoped>
.hint ol {
  margin: 4px 0 0;
  padding-left: 18px;
}
.output {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
textarea {
  width: 100%;
  font:
    11px ui-monospace,
    monospace;
  word-break: break-all;
}
.row {
  display: flex;
  gap: 6px;
}
.row input {
  flex: 1;
  min-width: 0;
}
.buttons {
  flex-wrap: wrap;
}
.warn {
  color: #f0b429;
}
</style>
