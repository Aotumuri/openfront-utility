// Responsibility: dither brush alignment — the pattern is anchored to the canvas, also under symmetry, wrap and tile.
import { describe, expect, it } from "vitest";
import { Grid } from "../Src/Core/Grid";
import { DITHER_PRESETS, isDitherOn } from "../Src/Core/Dither";
import { StrokeSession, type StrokeOptions } from "../Src/Core/Stroke";

const base: StrokeOptions = { tool: "dither", erase: false, penSize: 1, starSize: 3, circleSize: 3, shapeFill: false, pixelPerfect: false, penToggle: true, snap: false, clip: null, clipOverwrite: false, stampSpacing: 1, randomOrient: false, symmetry: "none", wrap: false, dither: DITHER_PRESETS.checker };

/** Paints a horizontal stroke along row `y` and returns the grid. */
function drawRow(opts: Partial<StrokeOptions>, y: number, size = 8): Grid {
  const g = new Grid(size, size);
  const s = new StrokeSession(g, { ...base, ...opts }, { x: 0, y });
  s.update({ x: size - 1, y });
  return g;
}

describe("Dither brush alignment", () => {
  it("paints only where the pattern is on, anchored to the canvas", () => {
    const g = drawRow({}, 0);
    for (let x = 0; x < 8; x++) expect(g.get(x, 0), `x=${x}`).toBe(isDitherOn(DITHER_PRESETS.checker, x, 0));
  });

  it("adjacent strokes interlock into one continuous pattern", () => {
    const g = new Grid(8, 8);
    for (const y of [0, 1]) new StrokeSession(g, base, { x: 0, y }).update({ x: 7, y });
    for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) expect(g.get(x, y)).toBe((x + y) % 2 === 0);
  });

  it("aligns mirrored copies to the canvas pattern, not the source stroke", () => {
    const g = drawRow({ symmetry: "mirrorX" }, 0);
    for (let x = 0; x < 8; x++) if (g.get(x, 0)) expect(isDitherOn(DITHER_PRESETS.checker, x, 0)).toBe(true);
    expect(g.countSet()).toBeGreaterThan(0);
  });

  it("aligns wrapped cells after wrapping", () => {
    const g = new Grid(8, 8);
    new StrokeSession(g, { ...base, wrap: true, penSize: 3 }, { x: 0, y: 0 });
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (g.get(x, y)) expect(isDitherOn(DITHER_PRESETS.checker, x, y)).toBe(true);
    expect(g.get(7, 7)).toBe(true);
  });

  it("erases only where the pattern is on and leaves the rest", () => {
    const g = new Grid(4, 1);
    for (let x = 0; x < 4; x++) g.set(x, 0, true);
    new StrokeSession(g, { ...base, erase: true }, { x: 0, y: 0 }).update({ x: 3, y: 0 });
    expect([0, 1, 2, 3].map((x) => g.get(x, 0))).toEqual([false, true, false, true]);
  });

  it("paints nothing without a pattern", () => {
    expect(drawRow({ dither: undefined }, 0).countSet()).toBe(0);
  });
});
