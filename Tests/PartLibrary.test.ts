// Responsibility: unit tests for part serialization and brush orientation.
import { describe, expect, it } from "vitest";
import { createPart, isPart, orientClip, parseParts, partToClip, randomOrientation } from "@/Core/PartLibrary";
import { Clip } from "@/Core/Transforms";

describe("PartLibrary", () => {
  const clip = new Clip(3, 2, [1, 0, 0, 0, 1, 1]);

  it("round-trips a clip through a part", () => {
    const part = createPart("a", "Part", clip);
    expect(part.bits).toBe("100011");
    expect(Array.from(partToClip(part).cells)).toEqual(Array.from(clip.cells));
  });

  it("rejects malformed parts", () => {
    expect(isPart({ id: "a", name: "x", width: 2, height: 2, bits: "101" })).toBe(false);
    expect(isPart({ id: "a", name: "x", width: 2, height: 2, bits: "10a1" })).toBe(false);
    expect(parseParts("not json")).toEqual([]);
    expect(parseParts(JSON.stringify([createPart("a", "x", clip), { bad: true }]))).toHaveLength(1);
  });

  it("applies rotation and mirror", () => {
    const rotated = orientClip(clip, { quarterTurns: 1, mirror: false });
    expect([rotated.width, rotated.height]).toEqual([2, 3]);
    const same = orientClip(clip, { quarterTurns: 4, mirror: false });
    expect(Array.from(same.cells)).toEqual(Array.from(clip.cells));
    const mirrored = orientClip(clip, { quarterTurns: 0, mirror: true });
    expect(Array.from(mirrored.cells)).toEqual([0, 0, 1, 1, 1, 0]);
  });

  it("draws random orientations from the injected source", () => {
    expect(randomOrientation(() => 0.99)).toEqual({ quarterTurns: 3, mirror: false });
    expect(randomOrientation(() => 0)).toEqual({ quarterTurns: 0, mirror: true });
  });
});
