// Responsibility: Painter.splitTargets separates the cursor cell from its mirrored and wrapped copies.
import { describe, expect, it } from "vitest";
import { Grid } from "@/Core/Grid";
import { Painter } from "@/Core/Painter";

describe("Painter.splitTargets", () => {
  it("returns only the cell itself without symmetry", () => {
    const painter = new Painter(new Grid(8, 8), { symmetry: "none", wrap: false });
    expect(painter.splitTargets({ x: 2, y: 3 })).toEqual({ own: { x: 2, y: 3 }, copies: [] });
  });

  it("lists the mirror image as a copy", () => {
    const painter = new Painter(new Grid(8, 8), { symmetry: "mirrorX", wrap: false });
    const { own, copies } = painter.splitTargets({ x: 1, y: 2 });
    expect(own).toEqual({ x: 1, y: 2 });
    expect(copies).toEqual([{ x: 6, y: 2 }]);
  });

  it("has no own cell when the cursor is outside and wrap is off", () => {
    const painter = new Painter(new Grid(8, 8), { symmetry: "none", wrap: false });
    expect(painter.splitTargets({ x: -1, y: 0 })).toEqual({ own: null, copies: [] });
  });

  it("maps an out-of-bounds cursor to the opposite edge when wrapping", () => {
    const painter = new Painter(new Grid(8, 8), { symmetry: "none", wrap: true });
    expect(painter.splitTargets({ x: -1, y: 0 })).toEqual({ own: { x: 7, y: 0 }, copies: [] });
  });
});
