// Responsibility: randomly oriented stamps stay fully symmetric under every symmetry mode.
import { describe, expect, it } from "vitest";
import { Grid } from "../Src/Core/Grid";
import { StrokeSession, type StrokeOptions } from "../Src/Core/Stroke";
import { Clip } from "../Src/Core/Transforms";
import { getSymmetryMaps, type SymmetryMode } from "../Src/Core/Symmetry";

const clip = new Clip(3, 3, [1, 1, 0, 0, 1, 0, 0, 0, 0]);
const base: StrokeOptions = { tool: "stamp", erase: false, penSize: 1, starSize: 3, circleSize: 3, shapeFill: false, pixelPerfect: false, penToggle: true, snap: false, clip, clipOverwrite: false, stampSpacing: 1, randomOrient: true, symmetry: "none", wrap: false };

describe("random-orientation stamps", () => {
  it.each(["mirrorX", "mirrorY", "mirrorXY", "rot2", "rot4", "diag", "dihedral8"] as SymmetryMode[])("are invariant under %s", (symmetry) => {
    const g = new Grid(12, 12);
    for (const at of [
      { x: 3, y: 4 },
      { x: 8, y: 2 },
    ])
      new StrokeSession(g, { ...base, symmetry }, at).finish();
    expect(g.countSet()).toBeGreaterThan(0);
    for (const map of getSymmetryMaps(symmetry, 12, 12)) {
      for (let y = 0; y < 12; y++) {
        for (let x = 0; x < 12; x++) {
          const q = map({ x, y });
          expect(g.get(q.x, q.y), `${symmetry} (${x},${y})`).toBe(g.get(x, y));
        }
      }
    }
  });
});
