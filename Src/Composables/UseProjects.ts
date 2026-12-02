// Responsibility: reactive store of saved projects (named patterns with version snapshots) persisted to localStorage.
import { ref, watch } from "vue";
import { addVersion, createProject, createVersion, deleteVersion, getLatestVersion, isSnapshotSaved, mergeProjects, parseProjects, renameProject, renameVersion, serializeProjects, type Project, type Version } from "@/Core/ProjectLibrary";
import { code, editor, grid, loadCode } from "./UseEditor";
import { createOverwriteGuard } from "./UseOverwriteGuard";

const STORAGE_KEY = "projects";

function load(): Project[] {
  try {
    return parseProjects(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

/** Saved projects, oldest first. */
export const projects = ref<Project[]>(load());
/** Id of the project that "Save version" targets, or null when none is open. */
export const activeProjectId = ref<string | null>(null);

watch(
  projects,
  (list) => {
    try {
      localStorage.setItem(STORAGE_KEY, serializeProjects(list));
    } catch {
      // storage unavailable (private mode / quota): projects stay in memory only
    }
  },
  { deep: true },
);

function nextId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function snapshotCurrent(name: string): Version {
  return createVersion(nextId("ver"), name, code.value, editor.primary, editor.secondary, Date.now());
}

function replaceProject(next: Project): void {
  projects.value = projects.value.map((p) => (p.id === next.id ? next : p));
}

/** Returns the project with the given id, if any. */
export function findProject(id: string | null): Project | undefined {
  return projects.value.find((p) => p.id === id);
}

/**
 * Saves the current pattern as a new project and makes it the active one.
 * @param name Display name; a numbered default is used when blank.
 * @returns The created project.
 */
export function saveAsProject(name?: string): Project {
  const project = createProject(nextId("proj"), name?.trim() || `#${projects.value.length + 1}`, snapshotCurrent("v1"));
  projects.value = [...projects.value, project];
  activeProjectId.value = project.id;
  return project;
}

/**
 * Appends the current pattern to a project as a new version.
 * @param projectId Target project.
 * @param name Display name; "v<n>" is used when blank.
 * @returns The created version, or null when the project does not exist.
 */
export function saveVersion(projectId: string, name?: string): Version | null {
  const project = findProject(projectId);
  if (!project) return null;
  const version = snapshotCurrent(name?.trim() || `v${project.versions.length + 1}`);
  replaceProject(addVersion(project, version));
  activeProjectId.value = projectId;
  return version;
}

/** Returns true when the canvas has drawn cells and the current pattern and colours match no saved version. */
export function hasUnsavedChanges(): boolean {
  if (grid.value.countSet() === 0) return false;
  return !isSnapshotSaved(projects.value, code.value, editor.primary, editor.secondary);
}

/** Shared confirmation for every action that replaces the current pattern (gallery, code import, URL, restore). */
export const overwriteGuard = createOverwriteGuard(hasUnsavedChanges);

/**
 * Loads a saved version into the editor and opens its project.
 * @returns False when the project or version does not exist.
 */
export function restoreVersion(projectId: string, versionId: string): boolean {
  const version = findProject(projectId)?.versions.find((v) => v.id === versionId);
  if (!version || !loadCode(version.code, { primary: version.primary, secondary: version.secondary })) return false;
  activeProjectId.value = projectId;
  return true;
}

/** Loads the newest version of a project into the editor. */
export function openProject(projectId: string): boolean {
  const project = findProject(projectId);
  return project ? restoreVersion(projectId, getLatestVersion(project).id) : false;
}

/** Renames a project; blank names are ignored. */
export function renameProjectById(projectId: string, name: string): void {
  const project = findProject(projectId);
  if (project) replaceProject(renameProject(project, name));
}

/** Renames a version; blank names are ignored. */
export function renameVersionById(projectId: string, versionId: string, name: string): void {
  const project = findProject(projectId);
  if (project) replaceProject(renameVersion(project, versionId, name));
}

/** Deletes a version; the last remaining version of a project is kept. */
export function removeVersion(projectId: string, versionId: string): void {
  const project = findProject(projectId);
  if (project) replaceProject(deleteVersion(project, versionId));
}

/** Deletes a whole project. */
export function removeProject(projectId: string): void {
  projects.value = projects.value.filter((p) => p.id !== projectId);
  if (activeProjectId.value === projectId) activeProjectId.value = null;
}

/** Serializes all projects as JSON for a backup file. */
export function exportProjects(): string {
  return serializeProjects(projects.value);
}

/**
 * Merges projects from a backup JSON text into the store.
 * @returns The number of projects added, or null when the text holds no valid project.
 */
export function importProjects(text: string): number | null {
  const imported = parseProjects(text);
  if (!imported.length) return null;
  const merged = mergeProjects(projects.value, imported);
  projects.value = merged.projects;
  return merged.added;
}
