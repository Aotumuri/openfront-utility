// Responsibility: saved projects (named patterns with version snapshots): creation, editing, validation and (de)serialization.
import { tryDecodePattern } from "./PatternCodec";

/** One saved snapshot of a pattern. */
export interface Version {
  id: string;
  name: string;
  /** Base64 pattern code (grid and scale). */
  code: string;
  primary: string;
  secondary: string;
  /** Creation time in epoch milliseconds. */
  createdAt: number;
}

/** A named project holding its snapshots, oldest first. */
export interface Project {
  id: string;
  name: string;
  /** Last modification time in epoch milliseconds. */
  updatedAt: number;
  /** Never empty; the last entry is the latest state. */
  versions: Version[];
}

const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

/** Builds a snapshot of the given pattern. */
export function createVersion(id: string, name: string, code: string, primary: string, secondary: string, now: number): Version {
  return { id, name, code, primary, secondary, createdAt: now };
}

/** Creates a project whose only version is `first`. */
export function createProject(id: string, name: string, first: Version): Project {
  return { id, name, updatedAt: first.createdAt, versions: [first] };
}

/** Returns the latest version of a project. */
export function getLatestVersion(project: Project): Version {
  return project.versions[project.versions.length - 1];
}

/** Returns a copy of `project` with `version` appended. */
export function addVersion(project: Project, version: Version): Project {
  return { ...project, updatedAt: version.createdAt, versions: [...project.versions, version] };
}

/** Returns a copy of `project` without the version `versionId`; the last remaining version is never removed. */
export function deleteVersion(project: Project, versionId: string): Project {
  if (project.versions.length <= 1) return project;
  return { ...project, versions: project.versions.filter((v) => v.id !== versionId) };
}

/** Returns a copy of `project` with the version renamed; blank names are ignored. */
export function renameVersion(project: Project, versionId: string, name: string): Project {
  const trimmed = name.trim();
  if (!trimmed) return project;
  return { ...project, versions: project.versions.map((v) => (v.id === versionId ? { ...v, name: trimmed } : v)) };
}

/** Returns a copy of `project` with a new name; blank names are ignored. */
export function renameProject(project: Project, name: string): Project {
  const trimmed = name.trim();
  return trimmed ? { ...project, name: trimmed } : project;
}

/** Returns true when `value` has the shape of a valid stored version. */
export function isVersion(value: unknown): value is Version {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== "string" || typeof v.name !== "string" || typeof v.code !== "string") return false;
  if (typeof v.primary !== "string" || typeof v.secondary !== "string") return false;
  if (!COLOR_PATTERN.test(v.primary) || !COLOR_PATTERN.test(v.secondary)) return false;
  return typeof v.createdAt === "number" && Number.isFinite(v.createdAt) && tryDecodePattern(v.code) !== null;
}

/** Returns true when `value` has the shape of a valid stored project with at least one version. */
export function isProject(value: unknown): value is Project {
  if (typeof value !== "object" || value === null) return false;
  const p = value as Record<string, unknown>;
  if (typeof p.id !== "string" || typeof p.name !== "string" || typeof p.updatedAt !== "number") return false;
  return Array.isArray(p.versions) && p.versions.length > 0 && p.versions.every(isVersion);
}

/** Parses a persisted or imported project list, dropping invalid entries. */
export function parseProjects(raw: string | null): Project[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(isProject) : [];
  } catch {
    return [];
  }
}

/** Serializes projects for storage or export. */
export function serializeProjects(projects: Project[]): string {
  return JSON.stringify(projects);
}

/**
 * Merges imported projects into an existing list; entries whose id already exists are skipped.
 * @returns The merged list and how many projects were added.
 */
export function mergeProjects(existing: Project[], imported: Project[]): { projects: Project[]; added: number } {
  const known = new Set(existing.map((p) => p.id));
  const fresh = imported.filter((p) => !known.has(p.id));
  return { projects: [...existing, ...fresh], added: fresh.length };
}

/** Returns true when some version of `projects` stores exactly this code and colour pair. */
export function isSnapshotSaved(projects: Project[], code: string, primary: string, secondary: string): boolean {
  return projects.some((p) => p.versions.some((v) => v.code === code && v.primary === primary && v.secondary === secondary));
}
