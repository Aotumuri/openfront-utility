import { describe, expect, it } from "vitest";
import { Grid } from "../Src/Core/Grid";
import { StrokeSession, type StrokeOptions } from "../Src/Core/Stroke";

const base: StrokeOptions = { tool: "pen", erase: false, penSize: 1, starSize: 3, circleSize: 3, shapeFill: false, pixelPerfect: false, penToggle: true, snap: false, clip: null, clipOverwrite: false, symmetry: "none", wrap: false };

describe("StrokeSession", () => {
  it("pen draws a continuous line and mirrors", () => {
    const g = new Grid(10, 10);
    const s = new StrokeSession(g, { ...base, symmetry: "mirrorX" }, { x: 1, y: 1 });
    s.update({ x: 4, y: 1 });
    expect(g.get(2, 1)).toBe(true);
    expect(g.get(7, 1)).toBe(true);
    expect(s.finish()).toBe(true);
  });
  it("pen toggles off when starting on a set cell", () => {
    const g = new Grid(5, 5);
    g.set(2, 2, true);
    new StrokeSession(g, base, { x: 2, y: 2 });
    expect(g.get(2, 2)).toBe(false);
  });
  it("shape preview is replaced on each update", () => {
    const g = new Grid(10, 10);
    const s = new StrokeSession(g, { ...base, tool: "rect", shapeFill: true }, { x: 1, y: 1 });
    s.update({ x: 5, y: 5 });
    s.update({ x: 2, y: 2 });
    expect(g.countSet()).toBe(4);
  });
  it("pixel-perfect pen drops L corners", () => {
    const g = new Grid(5, 5);
    const s = new StrokeSession(g, { ...base, pixelPerfect: true }, { x: 0, y: 0 });
    s.update({ x: 1, y: 0 });
    s.update({ x: 1, y: 1 });
    expect(g.get(1, 0)).toBe(false);
    expect(g.countSet()).toBe(2);
  });
  it("cancel restores the grid", () => {
    const g = new Grid(5, 5);
    const s = new StrokeSession(g, base, { x: 0, y: 0 });
    s.update({ x: 3, y: 3 });
    s.cancel();
    expect(g.countSet()).toBe(0);
  });
});
