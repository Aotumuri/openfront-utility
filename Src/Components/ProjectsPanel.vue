<template>
  <div class="projects">
    <section>
      <div class="row buttons">
        <button class="btn" @click="askNewProject"><Plus :size="14" /> {{ t("projects.saveNew") }}</button>
        <button class="btn" :disabled="!selected" @click="askNewVersion"><Save :size="14" /> {{ t("projects.saveVersion") }}</button>
      </div>
      <p v-if="!projects.length" class="hint">{{ t("projects.empty") }}</p>
    </section>

    <div class="cards">
      <article v-for="p in projects" :key="p.id" class="card" :class="{ active: p.id === selectedId }">
        <button class="thumb-btn" :title="t('projects.select')" @click="select(p.id)">
          <PatternThumb :code="latest(p).code" :primary="latest(p).primary" :secondary="latest(p).secondary" :size="96" />
        </button>
        <input class="name" :value="p.name" :aria-label="t('projects.rename')" @change="renameProjectById(p.id, ($event.target as HTMLInputElement).value)" />
        <span class="dim">{{ t("projects.versionCount", { n: p.versions.length }, p.versions.length) }}</span>
      </article>
    </div>

    <section v-if="selected" class="versions">
      <h3>{{ t("projects.versionsOf", { name: selected.name }) }}</h3>
      <ul class="list">
        <li v-for="v in newestFirst(selected)" :key="v.id">
          <PatternThumb :code="v.code" :primary="v.primary" :secondary="v.secondary" :size="48" />
          <div class="info">
            <input class="name" :value="v.name" :aria-label="t('projects.rename')" @change="renameVersionById(selected.id, v.id, ($event.target as HTMLInputElement).value)" />
            <span class="dim">{{ formatDate(v.createdAt) }}</span>
          </div>
          <button class="btn icon" :title="t('projects.restore')" @click="askRestore(selected.id, v.id)"><RotateCcw :size="14" /></button>
          <button class="btn icon" :title="t('common.delete')" :disabled="selected.versions.length <= 1" @click="askDeleteVersion(selected.id, v.id)"><Trash2 :size="14" /></button>
        </li>
      </ul>
      <button class="btn danger" @click="askDeleteProject(selected.id)"><Trash2 :size="14" /> {{ t("projects.deleteProject") }}</button>
    </section>

    <section>
      <h3>{{ t("projects.backup") }}</h3>
      <div class="row buttons">
        <button class="btn" :disabled="!projects.length" @click="download"><Download :size="14" /> {{ t("projects.export") }}</button>
        <label class="btn file"><Upload :size="14" /> {{ t("projects.import") }}<input type="file" accept=".json,application/json" @change="importFile" /></label>
      </div>
      <p class="hint">{{ t("projects.backupHint") }}</p>
    </section>

    <SaveDialog :open="dialog !== null" :title="dialogTitle" :message="dialogMessage" :confirm-label="dialogConfirm" :with-name="dialog?.kind === 'newProject' || dialog?.kind === 'newVersion'" :initial-name="dialogInitial" @close="dialog = null" @confirm="confirmDialog" />
  </div>
</template>

<script lang="ts">
export default { name: "ProjectsPanel" };
</script>

<script setup lang="ts">
// Responsibility: side panel to save, browse, restore and back up projects and their versions.
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { Download, Plus, RotateCcw, Save, Trash2, Upload } from "lucide-vue-next";
import PatternThumb from "./PatternThumb.vue";
import SaveDialog from "./SaveDialog.vue";
import { editor } from "@/Composables/UseEditor";
import { activeProjectId, exportProjects, findProject, hasUnsavedChanges, importProjects, projects, removeProject, removeVersion, renameProjectById, renameVersionById, restoreVersion, saveAsProject, saveVersion } from "@/Composables/UseProjects";
import { showToast } from "@/Composables/UseToast";
import { getLatestVersion, type Project, type Version } from "@/Core/ProjectLibrary";

type DialogState = { kind: "newProject" } | { kind: "newVersion"; projectId: string } | { kind: "restore"; projectId: string; versionId: string } | { kind: "deleteVersion"; projectId: string; versionId: string } | { kind: "deleteProject"; projectId: string };

const { t } = useI18n();
const dialog = ref<DialogState | null>(null);
const selectedId = ref<string | null>(activeProjectId.value);
const selected = computed(() => findProject(selectedId.value) ?? null);

const dialogTitle = computed(() => {
  switch (dialog.value?.kind) {
    case "newProject":
      return t("projects.saveNew");
    case "newVersion":
      return t("projects.saveVersion");
    case "restore":
      return t("projects.restoreTitle");
    case "deleteVersion":
      return t("projects.deleteVersion");
    case "deleteProject":
      return t("projects.deleteProject");
    default:
      return "";
  }
});
const dialogMessage = computed(() => {
  switch (dialog.value?.kind) {
    case "restore":
      return t("projects.restoreUnsaved");
    case "deleteVersion":
      return t("projects.confirmDeleteVersion");
    case "deleteProject":
      return t("projects.confirmDeleteProject");
    default:
      return "";
  }
});
const dialogConfirm = computed(() => {
  switch (dialog.value?.kind) {
    case "restore":
      return t("projects.restoreAnyway");
    case "deleteVersion":
    case "deleteProject":
      return t("common.delete");
    default:
      return t("common.save");
  }
});
const dialogInitial = computed(() => {
  const d = dialog.value;
  if (d?.kind === "newProject") return `#${projects.value.length + 1}`;
  if (d?.kind === "newVersion") return `v${(findProject(d.projectId)?.versions.length ?? 0) + 1}`;
  return "";
});

function latest(p: Project): Version {
  return getLatestVersion(p);
}
function newestFirst(p: Project): Version[] {
  return [...p.versions].reverse();
}
function formatDate(ms: number): string {
  return new Date(ms).toLocaleString();
}
function select(id: string): void {
  selectedId.value = selectedId.value === id ? null : id;
}

function askNewProject(): void {
  dialog.value = { kind: "newProject" };
}
function askNewVersion(): void {
  if (selected.value) dialog.value = { kind: "newVersion", projectId: selected.value.id };
}
function askRestore(projectId: string, versionId: string): void {
  if (hasUnsavedChanges()) dialog.value = { kind: "restore", projectId, versionId };
  else doRestore(projectId, versionId);
}
function askDeleteVersion(projectId: string, versionId: string): void {
  dialog.value = { kind: "deleteVersion", projectId, versionId };
}
function askDeleteProject(projectId: string): void {
  dialog.value = { kind: "deleteProject", projectId };
}

function doRestore(projectId: string, versionId: string): void {
  if (!restoreVersion(projectId, versionId)) return;
  editor.sideTab = "draw";
  showToast(t("projects.restored", { name: findProject(projectId)?.name ?? "" }));
}

function confirmDialog(name: string): void {
  const d = dialog.value;
  dialog.value = null;
  if (!d) return;
  switch (d.kind) {
    case "newProject": {
      const project = saveAsProject(name);
      selectedId.value = project.id;
      showToast(t("projects.saved", { name: project.name }));
      break;
    }
    case "newVersion":
      if (saveVersion(d.projectId, name)) showToast(t("projects.versionSaved"));
      break;
    case "restore":
      doRestore(d.projectId, d.versionId);
      break;
    case "deleteVersion":
      removeVersion(d.projectId, d.versionId);
      break;
    case "deleteProject":
      removeProject(d.projectId);
      if (selectedId.value === d.projectId) selectedId.value = null;
      break;
  }
}

function download(): void {
  const url = URL.createObjectURL(new Blob([exportProjects()], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "OpenfrontProjects.json";
  a.click();
  URL.revokeObjectURL(url);
}

async function importFile(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const added = importProjects(await file.text());
  showToast(added === null ? t("projects.importFailed") : t("projects.imported", { n: added }));
  input.value = "";
}
</script>

<style scoped>
.projects {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.row {
  display: flex;
  gap: 8px;
}
.buttons .btn {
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
.card.active {
  border-color: var(--accent);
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
.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.list li {
  display: grid;
  grid-template-columns: 52px 1fr auto auto;
  align-items: center;
  gap: 8px;
  padding: 4px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--panel-2);
}
.info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.danger {
  color: #ff6b6b;
}
.file input {
  display: none;
}
.file {
  cursor: pointer;
}
</style>
