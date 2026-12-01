import { describe, expect, it } from "vitest";
import { Grid } from "../Src/Core/Grid";
import { expandSymmetry } from "../Src/Core/Symmetry";
import { Painter } from "../Src/Core/Painter";
import { getLineCells, removePathCorners, getCircleCells, getEllipseCells } from "../Src/Core/Shapes";

describe("Symmetry", () => {
  it("mirrorX makes two cells", () => {
    expect(expandSymmetry("mirrorX", { x: 1, y: 2 }, 10, 10)).toHaveLength(2);
  });
  it("centre cell of an odd grid has a single copy", () => {
    expect(expandSymmetry("dihedral8", { x: 2, y: 2 }, 5, 5)).toHaveLength(1);
  });
  it("dihedral8 gives 8 copies and rot4 gives 4", () => {
    expect(expandSymmetry("dihedral8", { x: 1, y: 2 }, 10, 10)).toHaveLength(8);
    expect(expandSymmetry("rot4", { x: 1, y: 2 }, 10, 10)).toHaveLength(4);
  });
  it("square-only modes degrade on non-square grids", () => {
    expect(expandSymmetry("rot4", { x: 1, y: 2 }, 10, 6)).toHaveLength(1);
  });
  it("painter honours symmetry and wrap", () => {
    const grid = new Grid(8, 4);
    const painter = new Painter(grid, { symmetry: "mirrorX", wrap: true });
    painter.paint({ x: -1, y: 0 }, true);
    expect(grid.get(7, 0)).toBe(true);
    expect(grid.get(0, 0)).toBe(true);
  });
  it("fill toggles the whole region", () => {
    const grid = new Grid(4, 4);
    new Painter(grid, { symmetry: "none", wrap: false }).fillRegion({ x: 0, y: 0 }, "toggle");
    expect(grid.countSet()).toBe(16);
  });
});

describe("Shapes", () => {
  it("line includes both endpoints", () => {
    const cells = getLineCells(0, 0, 5, 2);
    expect(cells[0]).toEqual({ x: 0, y: 0 });
    expect(cells[cells.length - 1]).toEqual({ x: 5, y: 2 });
  });
  it("pixel-perfect removes L corners", () => {
    const path = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ];
    expect(removePathCorners(path)).toHaveLength(2);
  });
  it("filled circle is larger than its outline", () => {
    expect(getCircleCells({ x: 5, y: 5 }, 4, true).length).toBeGreaterThan(getCircleCells({ x: 5, y: 5 }, 4, false).length);
  });
  it("ellipse covers its bounding box extremes", () => {
    const cells = getEllipseCells({ x: 0, y: 0 }, { x: 9, y: 5 }, false);
    expect(cells.some((c) => c.x === 0)).toBe(true);
    expect(cells.some((c) => c.y === 5)).toBe(true);
  });
});
