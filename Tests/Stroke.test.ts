import { describe, expect, it } from "vitest";
import { Grid } from "../Src/Core/Grid";
import { Clip } from "../Src/Core/Transforms";
import { StrokeSession, type StrokeOptions } from "../Src/Core/Stroke";

const base: StrokeOptions = { tool: "pen", erase: false, penSize: 1, starSize: 3, circleSize: 3, shapeFill: false, pixelPerfect: false, penToggle: true, snap: false, clip: null, clipOverwrite: false, stampSpacing: 1, randomOrient: false, symmetry: "none", wrap: false };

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
  it("stamp spacing skips cells closer than the spacing", () => {
    const g = new Grid(20, 5);
    const clip = new Clip(1, 1, [1]);
    const s = new StrokeSession(g, { ...base, tool: "stamp", clip, stampSpacing: 4 }, { x: 0, y: 2 });
    s.update({ x: 9, y: 2 });
    expect([0, 4, 8].every((x) => g.get(x, 2))).toBe(true);
    expect(g.countSet()).toBe(3);
  });
  it("random orientation still stamps every cell of the clip", () => {
    const g = new Grid(9, 9);
    const clip = new Clip(2, 1, [1, 1]);
    new StrokeSession(g, { ...base, tool: "stamp", clip, randomOrient: true }, { x: 4, y: 4 });
    expect(g.countSet()).toBe(2);
  });
  it("dither paints only where the pattern is on, aligned to canvas coordinates", () => {
    const g = new Grid(6, 2);
    const dither = { width: 2, height: 2, cells: [1, 0, 0, 1] };
    const s = new StrokeSession(g, { ...base, tool: "dither", dither, penToggle: false }, { x: 0, y: 0 });
    s.update({ x: 5, y: 0 });
    expect([0, 1, 2, 3, 4, 5].map((x) => g.get(x, 0))).toEqual([true, false, true, false, true, false]);
    expect(g.get(1, 1)).toBe(false);
  });
  it("dither respects symmetry and tile wrap", () => {
    const g = new Grid(4, 4);
    const dither = { width: 2, height: 2, cells: [1, 0, 0, 1] };
    new StrokeSession(g, { ...base, tool: "dither", dither, symmetry: "mirrorX" }, { x: 0, y: 0 });
    expect(g.get(0, 0)).toBe(true);
    expect(g.get(3, 0)).toBe(false);
    const w = new Grid(4, 4);
    new StrokeSession(w, { ...base, tool: "dither", dither, wrap: true }, { x: -1, y: -1 });
    expect(w.get(3, 3)).toBe(true);
  });
});
