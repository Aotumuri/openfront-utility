// Responsibility: scratch canvas — main pattern stays untouched, adopt replaces it, modes exclude each other.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });

const { applyChange, clearGrid, editor, grid, undo } = await import("@/Composables/UseEditor");
const { adoptScratch, discardScratch, startScratch } = await import("@/Composables/UseScratch");
const { startNewPart, cancelPartEdit } = await import("@/Composables/UsePartEditor");

describe("scratch canvas", () => {
  beforeEach(() => {
    if (editor.scratchMode) discardScratch();
    if (editor.partMode) cancelPartEdit();
    clearGrid();
  });

  it("starts from a copy and leaves the main pattern untouched on discard", () => {
    applyChange((g) => g.set(0, 0, true));
    expect(startScratch()).toBe(true);
    expect(grid.value.get(0, 0)).toBe(true);
    applyChange((g) => g.set(1, 1, true));
    discardScratch();
    expect(editor.scratchMode).toBe(false);
    expect(grid.value.get(1, 1)).toBe(false);
    expect(grid.value.get(0, 0)).toBe(true);
  });

  it("adopt replaces the main pattern and can be undone", () => {
    startScratch();
    applyChange((g) => g.set(2, 2, true));
    adoptScratch();
    expect(grid.value.get(2, 2)).toBe(true);
    undo();
    expect(grid.value.get(2, 2)).toBe(false);
  });

  it("refuses to nest and blocks part editing while active", () => {
    expect(startScratch()).toBe(true);
    expect(startScratch()).toBe(false);
    startNewPart();
    expect(editor.partMode).toBe(false);
  });
});
