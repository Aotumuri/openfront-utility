// Responsibility: unit tests for tile fill layouts.
import { describe, expect, it } from "vitest";
import { Grid } from "@/Core/Grid";
import { fillWithTiles } from "@/Core/TileFill";
import { Clip } from "@/Core/Transforms";

const a = new Clip(2, 1, [1, 0]);

describe("fillWithTiles", () => {
  it("repeats the part", () => {
    const g = new Grid(4, 2);
    fillWithTiles(g, a, null, "repeat");
    expect(Array.from(g.cells)).toEqual([1, 0, 1, 0, 1, 0, 1, 0]);
  });
  it("mirrors alternate tiles", () => {
    const g = new Grid(4, 1);
    fillWithTiles(g, a, null, "mirror");
    expect(Array.from(g.cells)).toEqual([1, 0, 0, 1]);
  });
  it("alternates a and b in a checkerboard", () => {
    const g = new Grid(4, 2);
    fillWithTiles(g, a, new Clip(2, 1, [1, 1]), "checker");
    expect(Array.from(g.cells)).toEqual([1, 0, 1, 1, 1, 1, 1, 0]);
  });
  it("crops tiles that overflow the grid", () => {
    const g = new Grid(3, 1);
    fillWithTiles(g, a, null, "repeat");
    expect(Array.from(g.cells)).toEqual([1, 0, 1]);
  });
});
