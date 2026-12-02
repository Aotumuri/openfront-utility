// Responsibility: hasUnsavedChanges — drives the confirm dialog shown before the current pattern is replaced.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });

const editorModule = await import("@/Composables/UseEditor");
const projectsModule = await import("@/Composables/UseProjects");
const { applyChange, clearGrid, editor } = editorModule;
const { hasUnsavedChanges, projects, saveAsProject } = projectsModule;

describe("hasUnsavedChanges", () => {
  beforeEach(() => {
    projects.value = [];
    clearGrid();
    editor.primary = "#ffffff";
    editor.secondary = "#000000";
  });

  it("is false for an empty canvas", () => {
    expect(hasUnsavedChanges()).toBe(false);
  });

  it("is true once cells are drawn and nothing is saved", () => {
    applyChange((g) => g.set(0, 0, true));
    expect(hasUnsavedChanges()).toBe(true);
  });

  it("is false right after saving, and true again after further edits", () => {
    applyChange((g) => g.set(0, 0, true));
    saveAsProject("a");
    expect(hasUnsavedChanges()).toBe(false);
    applyChange((g) => g.set(1, 1, true));
    expect(hasUnsavedChanges()).toBe(true);
  });

  it("treats a colour change as unsaved", () => {
    applyChange((g) => g.set(0, 0, true));
    saveAsProject("a");
    editor.primary = "#ff0000";
    expect(hasUnsavedChanges()).toBe(true);
  });
});
