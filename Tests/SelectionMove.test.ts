// Responsibility: symmetric selection moves and the symmetry group maps they are built on.
import { describe, expect, it } from "vitest";
import { planSymmetricMove } from "@/Core/SelectionMove";
import { getSymmetryMaps } from "@/Core/Symmetry";

describe("getSymmetryMaps", () => {
  it("has the group size of each mode", () => {
    expect(getSymmetryMaps("none", 8, 8)).toHaveLength(1);
    expect(getSymmetryMaps("mirrorX", 8, 8)).toHaveLength(2);
    expect(getSymmetryMaps("mirrorXY", 8, 8)).toHaveLength(4);
    expect(getSymmetryMaps("rot4", 8, 8)).toHaveLength(4);
    expect(getSymmetryMaps("dihedral8", 8, 8)).toHaveLength(8);
    expect(getSymmetryMaps("rot4", 8, 6)).toHaveLength(1);
  });
});

describe("planSymmetricMove", () => {
  it("moves only the selection without symmetry", () => {
    expect(planSymmetricMove("none", { x: 1, y: 1, w: 2, h: 2 }, 1, 0, 8, 8)).toEqual([{ rect: { x: 1, y: 1, w: 2, h: 2 }, dx: 1, dy: 0 }]);
  });

  it("moves the mirror image the opposite way", () => {
    const steps = planSymmetricMove("mirrorX", { x: 1, y: 1, w: 2, h: 2 }, 1, 0, 8, 8);
    expect(steps).toEqual([
      { rect: { x: 1, y: 1, w: 2, h: 2 }, dx: 1, dy: 0 },
      { rect: { x: 5, y: 1, w: 2, h: 2 }, dx: -1, dy: 0 },
    ]);
  });

  it("skips counterparts that overlap the selection", () => {
    expect(planSymmetricMove("mirrorX", { x: 2, y: 0, w: 4, h: 2 }, 1, 0, 8, 8)).toHaveLength(1);
  });

  it("plans one region per group element for 4-way mirroring", () => {
    expect(planSymmetricMove("mirrorXY", { x: 0, y: 0, w: 2, h: 2 }, 1, 1, 8, 8)).toHaveLength(4);
  });
});
