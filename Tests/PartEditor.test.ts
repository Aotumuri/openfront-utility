// Responsibility: part editing mode — document swap, in-place update of a shared part, cancel and empty-canvas handling.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });

const { applyChange, clearGrid, editor, grid, getSizeLimits, undo } = await import("@/Composables/UseEditor");
const { parts, addPart } = await import("@/Composables/UseParts");
const { cancelPartEdit, editPart, finishPartEdit, partEdit, startNewPart } = await import("@/Composables/UsePartEditor");
const { Clip } = await import("@/Core/Transforms");

describe("part editing mode", () => {
  beforeEach(() => {
    if (editor.partMode) cancelPartEdit();
    parts.value = [];
    clearGrid();
  });

  it("edits a part in place and restores the pattern afterwards", () => {
    applyChange((g) => g.set(1, 1, true));
    const part = addPart(new Clip(2, 2, [1, 0, 0, 0]), "p");
    expect(editPart(part.id)).toBe(true);
    expect(editor.partMode).toBe(true);
    expect([grid.value.width, grid.value.height]).toEqual([2, 2]);
    applyChange((g) => g.set(1, 1, true));
    const saved = finishPartEdit();
    expect(saved?.id).toBe(part.id);
    expect(parts.value).toHaveLength(1);
    expect(parts.value[0].bits).toBe("1001");
    expect(editor.partMode).toBe(false);
    expect(grid.value.get(1, 1)).toBe(true);
  });

  it("saves as a new part and keeps the original", () => {
    const part = addPart(new Clip(2, 2, [1, 1, 1, 1]), "p");
    editPart(part.id);
    applyChange((g) => g.set(0, 0, false));
    finishPartEdit(true);
    expect(parts.value.map((p) => p.bits)).toEqual(["1111", "0111"]);
  });

  it("creates a new part from an empty canvas and refuses to save nothing", () => {
    startNewPart(4, 3);
    expect(partEdit.partId).toBeNull();
    expect(finishPartEdit()).toBeNull();
    expect(editor.partMode).toBe(true);
    applyChange((g) => g.set(3, 2, true));
    expect(finishPartEdit()?.width).toBe(4);
    expect(parts.value).toHaveLength(1);
  });

  it("cancel discards changes and brings back the pattern with its undo history", () => {
    applyChange((g) => g.set(0, 0, true));
    const part = addPart(new Clip(2, 2, [1, 0, 0, 0]));
    editPart(part.id);
    applyChange((g) => g.set(1, 1, true));
    cancelPartEdit();
    expect(parts.value[0].bits).toBe("1000");
    expect(grid.value.get(0, 0)).toBe(true);
    undo();
    expect(grid.value.get(0, 0)).toBe(false);
  });

  it("allows parts taller than a pattern while editing", () => {
    expect(getSizeLimits().maxHeight).toBe(65);
    startNewPart(8, 8);
    expect(getSizeLimits().maxHeight).toBe(129);
  });
});
