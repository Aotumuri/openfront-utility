// Responsibility: lasso selection masks and the mask-aware extract / clear / flip / crop helpers.
import { describe, expect, it } from "vitest";
import { Grid } from "@/Core/Grid";
import { clearSelection, cropGrid, extractSelection, flipMask, lassoToSelection } from "@/Core/Selection";

function filled(w: number, h: number): Grid {
  const g = new Grid(w, h);
  for (let i = 0; i < w * h; i++) g.cells[i] = 1;
  return g;
}

describe("lassoToSelection", () => {
  it("selects the enclosed cells of a triangle but not the far corner", () => {
    const sel = lassoToSelection(
      [
        { x: 0, y: 0 },
        { x: 7, y: 0 },
        { x: 0, y: 7 },
      ],
      new Grid(8, 8),
    )!;
    expect(sel.rect).toEqual({ x: 0, y: 0, w: 8, h: 8 });
    expect(sel.mask![0]).toBe(1);
    expect(sel.mask![2 * 8 + 2]).toBe(1);
    expect(sel.mask![7 * 8 + 7]).toBe(0);
  });

  it("rejects a path that covers a single cell", () => {
    expect(
      lassoToSelection(
        [
          { x: 1, y: 1 },
          { x: 1, y: 1 },
        ],
        new Grid(4, 4),
      ),
    ).toBeNull();
  });

  it("clamps points outside the grid", () => {
    const sel = lassoToSelection(
      [
        { x: -5, y: 1 },
        { x: 20, y: 1 },
        { x: 20, y: 3 },
        { x: -5, y: 3 },
      ],
      new Grid(8, 8),
    )!;
    expect(sel.rect).toEqual({ x: 0, y: 1, w: 8, h: 3 });
  });
});

describe("masked selection helpers", () => {
  const sel = { rect: { x: 1, y: 1, w: 2, h: 2 }, mask: new Uint8Array([1, 0, 0, 1]) };

  it("extracts and clears only masked cells", () => {
    const g = filled(4, 4);
    expect(Array.from(extractSelection(g, sel).cells)).toEqual([1, 0, 0, 1]);
    clearSelection(g, sel);
    expect(g.get(1, 1)).toBe(false);
    expect(g.get(2, 1)).toBe(true);
    expect(g.get(2, 2)).toBe(false);
  });

  it("flips a mask horizontally and vertically", () => {
    const m = new Uint8Array([1, 0, 0, 0, 0, 1]);
    expect(Array.from(flipMask(m, 3, 2, true))).toEqual([0, 0, 1, 1, 0, 0]);
    expect(Array.from(flipMask(m, 3, 2, false))).toEqual([0, 0, 1, 1, 0, 0]);
  });

  it("crops to the bounding rectangle and clears unmasked cells", () => {
    const out = cropGrid(filled(6, 6), sel);
    expect([out.width, out.height]).toEqual([2, 2]);
    expect(Array.from(out.cells)).toEqual([1, 0, 0, 1]);
  });

  it("keeps a too-small selection at least 2x2 inside the grid", () => {
    const out = cropGrid(filled(4, 4), { rect: { x: 3, y: 3, w: 1, h: 1 }, mask: null });
    expect([out.width, out.height]).toEqual([2, 2]);
  });
});
