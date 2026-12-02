// Responsibility: editor operations on a lasso selection — only masked cells are cut, flipped or cropped.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });

const E = await import("@/Composables/UseEditor");
const { editor, grid, applyChange, clearGrid, selectLasso, cutSelection, cropToSelection, flip, clipboard, resizeGrid } = E;

const triangle = [
  { x: 0, y: 0 },
  { x: 5, y: 0 },
  { x: 0, y: 5 },
];

describe("lasso selection editing", () => {
  beforeEach(() => {
    editor.selection = null;
    editor.selectionMask = null;
    resizeGrid(8, 8);
    clearGrid();
    applyChange((g) => g.cells.fill(1));
  });

  it("cuts only the cells inside the lasso", () => {
    selectLasso(triangle);
    cutSelection();
    expect(grid.value.get(0, 0)).toBe(false);
    expect(grid.value.get(5, 5)).toBe(true);
    expect(clipboard.value?.cells[5 * 6 + 5]).toBe(0);
  });

  it("flips the masked content and the mask together", () => {
    clearGrid();
    applyChange((g) => g.set(0, 0, true));
    selectLasso(triangle);
    flip(true);
    expect(grid.value.get(5, 0)).toBe(true);
    expect(grid.value.get(0, 0)).toBe(false);
    expect(editor.selectionMask?.[5]).toBe(1);
  });

  it("crops the canvas to the lasso bounds and clears outside cells", () => {
    selectLasso(triangle);
    expect(cropToSelection()).toBe(true);
    expect([grid.value.width, grid.value.height]).toEqual([6, 6]);
    expect(grid.value.get(0, 0)).toBe(true);
    expect(grid.value.get(5, 5)).toBe(false);
  });
});
