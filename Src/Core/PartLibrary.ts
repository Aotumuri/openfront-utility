// Responsibility: reusable small pattern parts (named clips) with serialization and brush orientation helpers.
import { Grid } from "./Grid";
import { Clip, flipClip, rotateClip } from "./Transforms";

/** A named, persistable clip kept on the parts shelf. */
export interface Part {
  id: string;
  name: string;
  width: number;
  height: number;
  /** Cells as a row-major string of "0" / "1". */
  bits: string;
}

/** Largest part edge accepted from storage, to guard against corrupt data. */
export const MAX_PART_EDGE = 129;

/** Converts a clip into a storable part. */
export function createPart(id: string, name: string, clip: Clip): Part {
  return { id, name, width: clip.width, height: clip.height, bits: Array.from(clip.cells, (c) => (c ? "1" : "0")).join("") };
}

/** Rebuilds the clip held by a part. */
export function partToClip(part: Part): Clip {
  return new Clip(
    part.width,
    part.height,
    Array.from(part.bits, (c) => (c === "1" ? 1 : 0)),
  );
}

/** Builds an editable grid holding the cells of a part. */
export function partToGrid(part: Part): Grid {
  return new Grid(
    part.width,
    part.height,
    Array.from(part.bits, (c) => (c === "1" ? 1 : 0)),
  );
}

/** Converts a whole grid into a clip (every cell, no cropping). */
export function gridToClip(grid: Grid): Clip {
  return new Clip(grid.width, grid.height, Array.from(grid.cells));
}

/** Returns true when `value` has the shape of a valid stored part. */
export function isPart(value: unknown): value is Part {
  if (typeof value !== "object" || value === null) return false;
  const p = value as Record<string, unknown>;
  if (typeof p.id !== "string" || typeof p.name !== "string" || typeof p.bits !== "string") return false;
  const { width, height } = p;
  if (!Number.isInteger(width) || !Number.isInteger(height)) return false;
  const w = width as number;
  const h = height as number;
  return w > 0 && h > 0 && w <= MAX_PART_EDGE && h <= MAX_PART_EDGE && p.bits.length === w * h && /^[01]*$/.test(p.bits);
}

/** Parses a persisted parts list, dropping invalid entries. */
export function parseParts(raw: string | null): Part[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(isPart) : [];
  } catch {
    return [];
  }
}

/** Orientation of a brush: quarter turns clockwise, then an optional horizontal mirror. */
export interface Orientation {
  quarterTurns: number;
  mirror: boolean;
}

/** Applies an orientation to a clip. */
export function orientClip(clip: Clip, o: Orientation): Clip {
  let out = clip;
  for (let i = 0; i < ((o.quarterTurns % 4) + 4) % 4; i++) out = rotateClip(out, true);
  return o.mirror ? flipClip(out, true) : out;
}

/**
 * Picks a random orientation (4 rotations x 2 mirrors).
 * @param random Source of numbers in [0, 1); injectable for tests.
 */
export function randomOrientation(random: () => number = Math.random): Orientation {
  return { quarterTurns: Math.floor(random() * 4), mirror: random() < 0.5 };
}
