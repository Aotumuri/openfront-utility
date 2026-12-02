<template>
  <div class="gallery">
    <details :open="!catalog">
      <summary>{{ t("gallery.load") }}</summary>
      <p class="hint">{{ t("gallery.loadHint") }}</p>
      <textarea v-model="pasted" rows="4" :placeholder="t('gallery.pastePlaceholder')" />
      <div class="row">
        <button class="btn" @click="loadPasted">{{ t("gallery.loadPasted") }}</button>
        <label class="btn file">{{ t("gallery.loadFile") }}<input type="file" accept=".json,application/json" @change="loadFile" /></label>
        <button class="btn" @click="tryFetch">{{ t("gallery.tryFetch") }}</button>
      </div>
      <p v-if="catalogError" class="hint warn">{{ t(catalogError) }}</p>
    </details>

    <template v-if="catalog">
      <div class="filters">
        <input v-model="query" type="search" :placeholder="t('gallery.search')" />
        <select v-model="rarity">
          <option value="">{{ t("gallery.allRarities") }}</option>
          <option v-for="r in RARITIES" :key="r" :value="r">{{ r }}</option>
        </select>
      </div>
      <p class="hint">{{ t("gallery.count", { n: filtered.length }) }}</p>
      <div class="cards">
        <article v-for="p in visible" :key="p.id" class="card">
          <button class="thumb-btn" :title="t('gallery.open')" @click="open(p, firstPalette(p))">
            <PatternThumb :code="p.pattern" :primary="firstPalette(p)?.primaryColor ?? '#ffffff'" :secondary="firstPalette(p)?.secondaryColor ?? '#000000'" :size="96" />
          </button>
          <div class="meta">
            <strong>{{ p.name }}</strong><span>{{ p.artist }}</span>
          </div>
          <div class="pal">
            <button v-for="pal in getPatternPalettes(p, catalog).slice(0, 5)" :key="pal.name" class="swatch" :title="pal.name" :style="{ background: `linear-gradient(135deg, ${pal.primaryColor} 50%, ${pal.secondaryColor} 50%)` }" @click="open(p, pal)" />
          </div>
        </article>
      </div>
      <button v-if="visible.length < filtered.length" class="btn" @click="limit += 60">{{ t("gallery.more") }}</button>
    </template>
  </div>
</template>

<script lang="ts">
export default { name: "GalleryPanel" };
</script>

<script setup lang="ts">
// Responsibility: browse a loaded cosmetics catalogue and open patterns (with palettes) in the editor.
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { catalog, catalogError, fetchCatalog, loadCatalogText } from "@/Composables/UseCatalog";
import { editor, loadCode } from "@/Composables/UseEditor";
import { overwriteGuard } from "@/Composables/UseProjects";
import { showToast } from "@/Composables/UseToast";
import { getPatternPalettes, type CosmeticPattern, type PaletteEntry } from "@/Core/Cosmetics";
import PatternThumb from "./PatternThumb.vue";

const { t } = useI18n();
const RARITIES = ["common", "uncommon", "rare", "epic", "legendary"];
const pasted = ref("");
const query = ref("");
const rarity = ref("");
const limit = ref(60);

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return (catalog.value?.patterns ?? []).filter((p) => (!rarity.value || p.rarity === rarity.value) && (!q || p.name.toLowerCase().includes(q) || p.artist.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)));
});
const visible = computed(() => filtered.value.slice(0, limit.value));

function firstPalette(p: CosmeticPattern): PaletteEntry | undefined {
  return catalog.value ? getPatternPalettes(p, catalog.value)[0] : undefined;
}
function open(p: CosmeticPattern, palette?: PaletteEntry): void {
  overwriteGuard.request(() => {
    loadCode(p.pattern, palette ? { primary: palette.primaryColor.toLowerCase(), secondary: palette.secondaryColor.toLowerCase() } : undefined);
    editor.sideTab = "draw";
    showToast(t("gallery.opened", { name: p.name }));
  });
}
function loadPasted(): void {
  if (loadCatalogText(pasted.value)) showToast(t("gallery.loaded", { n: catalog.value?.patterns.length ?? 0 }));
}
async function loadFile(e: Event): Promise<void> {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file && loadCatalogText(await file.text())) showToast(t("gallery.loaded", { n: catalog.value?.patterns.length ?? 0 }));
}
async function tryFetch(): Promise<void> {
  if (await fetchCatalog("https://api.openfront.io/cosmetics.json")) showToast(t("gallery.loaded", { n: catalog.value?.patterns.length ?? 0 }));
}
</script>

<style scoped>
.gallery {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
textarea {
  width: 100%;
  font:
    11px ui-monospace,
    monospace;
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}
.file input {
  display: none;
}
.file {
  cursor: pointer;
}
.filters {
  display: flex;
  gap: 6px;
}
.filters input {
  flex: 1;
}
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  gap: 10px;
}
.card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px;
  border-radius: 10px;
  background: var(--panel-2);
  border: 1px solid var(--border);
}
.thumb-btn {
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  align-self: center;
  border-radius: 6px;
  overflow: hidden;
  line-height: 0;
}
.meta {
  display: flex;
  flex-direction: column;
  font-size: 11px;
  min-height: 28px;
}
.meta span {
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pal {
  display: flex;
  gap: 4px;
}
.swatch {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1px solid var(--border);
  padding: 0;
  cursor: pointer;
}
.warn {
  color: #f0b429;
}
</style>
