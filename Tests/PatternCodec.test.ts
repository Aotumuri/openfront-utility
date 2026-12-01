import { describe, expect, it } from "vitest";
import { Grid } from "../Src/Core/Grid";
import { decodePattern, encodePattern } from "../Src/Core/PatternCodec";

describe("PatternCodec", () => {
  it("round-trips a random grid", () => {
    const grid = new Grid(66, 10);
    for (let i = 0; i < grid.cells.length; i++) grid.cells[i] = (i * 7) % 3 === 0 ? 1 : 0;
    const decoded = decodePattern(encodePattern(grid, 2));
    expect(decoded.scale).toBe(2);
    expect(decoded.grid.equals(grid)).toBe(true);
  });
  it("supports extreme sizes", () => {
    const grid = new Grid(129, 65);
    grid.set(128, 64, true);
    expect(decodePattern(encodePattern(grid, 7)).grid.get(128, 64)).toBe(true);
  });
  it("decodes a real cosmetics pattern", () => {
    const p = decodePattern("APl8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");
    expect(p.grid.width).toBeGreaterThan(1);
  });
  it("rejects garbage", () => {
    expect(() => decodePattern("!!")).toThrow();
  });
});
