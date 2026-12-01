// Responsibility: verifies terrain colouring and territory growth on small hand-made maps.
import { describe, expect, it } from "vitest";
import { colorTerrain, findBorder, growTerritories, isLand, snapToLand } from "../Src/Core/MapTerritory";

const WATER = 0x20;
const LAND = 0x80 | 3;

describe("MapTerritory", () => {
  it("treats impassable land as not walkable", () => {
    expect(isLand(LAND)).toBe(true);
    expect(isLand(0x80 | 31)).toBe(false);
    expect(isLand(WATER)).toBe(false);
  });

  it("colours one opaque pixel per tile", () => {
    const rgba = colorTerrain(Uint8Array.of(WATER, LAND));
    expect(rgba.length).toBe(8);
    expect(rgba[3]).toBe(255);
    expect(rgba[7]).toBe(255);
  });

  it("snaps a water point to the nearest land", () => {
    const terrain = Uint8Array.of(WATER, WATER, LAND);
    expect(snapToLand(terrain, 3, 1, { x: 0, y: 0 })).toBe(2);
  });

  it("grows adjacent territories without overlap and within budget", () => {
    const terrain = new Uint8Array(10).fill(LAND);
    const owner = growTerritories(
      terrain,
      10,
      1,
      [
        { x: 0, y: 0 },
        { x: 9, y: 0 },
      ],
      4,
    );
    expect(Array.from(owner)).toEqual([1, 1, 1, 1, 0, 0, 2, 2, 2, 2]);
  });

  it("does not grow over water", () => {
    const terrain = Uint8Array.of(LAND, WATER, LAND);
    const owner = growTerritories(terrain, 3, 1, [{ x: 0, y: 0 }], 10);
    expect(Array.from(owner)).toEqual([1, 0, 0]);
  });

  it("outlines the edge of a territory", () => {
    const owner = Uint8Array.of(1, 1, 1, 1, 1, 1, 1, 1, 1);
    expect(Array.from(findBorder(owner, 3, 3, 1))).toEqual([1, 1, 1, 1, 0, 1, 1, 1, 1]);
  });
});
