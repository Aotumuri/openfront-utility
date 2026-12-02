<template>
  <div class="app">
    <header class="top">
      <h1>{{ t("app.title") }}</h1>
      <EnvironmentBadge />
      <div class="spacer" />
      <button class="btn icon kbd-btn" :title="t('shortcuts.title')" @click="settings.showHelp = true"><Keyboard :size="16" /></button>
      <button class="btn icon" :title="t('about.title')" @click="settings.showAbout = true"><Info :size="16" /></button>
      <select v-model="settings.locale" class="lang" :aria-label="t('app.language')">
        <option value="en">English</option>
        <option value="ja">日本語</option>
      </select>
    </header>
    <PartEditBar />
    <ScratchBar />
    <main class="main">
      <aside class="tools"><ToolPanel /></aside>
      <section class="stage-wrap"><CanvasStage /></section>
      <aside class="side">
        <div class="tabs" role="tablist">
          <button v-for="tab in visibleTabs" :key="tab" role="tab" :aria-selected="editor.sideTab === tab" :class="{ active: editor.sideTab === tab }" @click="editor.sideTab = tab">{{ t("tabs." + tab) }}</button>
        </div>
        <div class="side-body">
          <DrawPanel v-show="editor.sideTab === 'draw'" />
          <PartsPanel v-show="editor.sideTab === 'parts'" />
          <PreviewPanel v-show="editor.sideTab === 'preview'" />
          <GalleryPanel v-show="editor.sideTab === 'gallery'" />
          <ProjectsPanel v-show="editor.sideTab === 'projects'" />
          <OutputPanel v-show="editor.sideTab === 'output'" />
        </div>
      </aside>
    </main>
    <div v-if="toastMessage" class="toast" role="status">{{ toastMessage }}</div>
    <UpdateBanner />
    <ShortcutDialog />
    <MigrationDialog />
    <AboutDialog />
    <OverwriteDialog />
  </div>
</template>

<script lang="ts">
export default { name: "App" };
</script>

<script setup lang="ts">
// Responsibility: application shell — header, tool rail, canvas, tabbed side panel and global dialogs.
import { computed, onMounted, watch } from "vue";
import { useI18n } from "vue-i18n";
import { Info, Keyboard } from "lucide-vue-next";
import ToolPanel from "./Components/ToolPanel.vue";
import CanvasStage from "./Components/CanvasStage.vue";
import DrawPanel from "./Components/DrawPanel.vue";
import EnvironmentBadge from "./Components/EnvironmentBadge.vue";
import ScratchBar from "./Components/ScratchBar.vue";
import PartEditBar from "./Components/PartEditBar.vue";
import PartsPanel from "./Components/PartsPanel.vue";
import PreviewPanel from "./Components/PreviewPanel.vue";
import GalleryPanel from "./Components/GalleryPanel.vue";
import ProjectsPanel from "./Components/ProjectsPanel.vue";
import OutputPanel from "./Components/OutputPanel.vue";
import ShortcutDialog from "./Components/ShortcutDialog.vue";
import MigrationDialog from "./Components/MigrationDialog.vue";
import AboutDialog from "./Components/AboutDialog.vue";
import UpdateBanner from "./Components/UpdateBanner.vue";
import OverwriteDialog from "./Components/OverwriteDialog.vue";
import { buildShareLink, editor, isLoadableHash, loadFromHash, startHashSync } from "./Composables/UseEditor";
import { overwriteGuard } from "./Composables/UseProjects";
import { readRememberedTool, rememberTool, settings } from "./Composables/UseSettings";
import { restoreCatalog } from "./Composables/UseCatalog";
import { toastMessage } from "./Composables/UseToast";
import { useGlobalShortcuts } from "./Composables/UseActions";

const { t, locale } = useI18n();
const TABS = ["draw", "parts", "preview", "gallery", "projects", "output"] as const;
/** Tabs offered right now; pattern-only tabs are hidden while a part is edited. */
const visibleTabs = computed(() => {
  if (editor.partMode) return TABS.filter((tab) => tab === "draw" || tab === "parts");
  if (editor.scratchMode) return TABS.filter((tab) => tab === "draw" || tab === "parts" || tab === "preview");
  return TABS;
});

useGlobalShortcuts();
watch(
  () => settings.locale,
  (l) => {
    locale.value = l;
    document.documentElement.lang = l;
  },
  { immediate: true },
);
watch(
  () => editor.tool,
  (tool) => rememberTool(tool),
);

onMounted(() => {
  const saved = readRememberedTool();
  if (saved && ["pen", "eraser", "line", "rect", "ellipse", "circle", "star", "fill", "shade", "stamp", "select", "pan"].includes(saved)) editor.tool = saved as typeof editor.tool;
  loadFromHash(location.hash);
  startHashSync();
  restoreCatalog();
  window.addEventListener("hashchange", onHashChange);
});

/** Loads a pattern from an edited URL hash, confirming first and restoring the URL if the user declines. */
function onHashChange(): void {
  const hash = location.hash;
  if (editor.partMode || editor.scratchMode || !isLoadableHash(hash)) return;
  overwriteGuard.request(
    () => loadFromHash(hash),
    () => window.history.replaceState(null, "", buildShareLink().slice(location.origin.length)),
  );
}
</script>
