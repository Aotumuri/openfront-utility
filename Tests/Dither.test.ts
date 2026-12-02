import { describe, expect, it } from "vitest";
import { DITHER_PRESETS, invertDitherPattern, isDitherOn, parseDitherPattern, resizeDitherPattern, toggleDitherCell } from "../Src/Core/Dither";

describe("Dither", () => {
  it("repeats from the origin, including negative coordinates", () => {
    const p = DITHER_PRESETS.checker;
    expect(isDitherOn(p, 0, 0)).toBe(true);
    expect(isDitherOn(p, 1, 0)).toBe(false);
    expect(isDitherOn(p, -1, -1)).toBe(true);
    expect(isDitherOn(p, 3, 2)).toBe(false);
  });
  it("toggles and inverts without mutating the source", () => {
    const p = DITHER_PRESETS.quarter;
    expect(toggleDitherCell(p, 1, 0).cells).toEqual([1, 1, 0, 0]);
    expect(invertDitherPattern(p).cells).toEqual([0, 1, 1, 1]);
    expect(p.cells).toEqual([1, 0, 0, 0]);
  });
  it("resizes keeping the repeated look and clamps the size", () => {
    expect(resizeDitherPattern(DITHER_PRESETS.checker, 4, 2).cells).toEqual([1, 0, 1, 0, 0, 1, 0, 1]);
    expect(resizeDitherPattern(DITHER_PRESETS.checker, 99, 0)).toMatchObject({ width: 8, height: 1 });
  });
  it("rejects malformed stored data", () => {
    expect(parseDitherPattern({ width: 2, height: 2, cells: [1, 0] })).toBeNull();
    expect(parseDitherPattern(null)).toBeNull();
    expect(parseDitherPattern({ width: 2, height: 1, cells: [1, 5] })?.cells).toEqual([1, 0]);
  });
});
