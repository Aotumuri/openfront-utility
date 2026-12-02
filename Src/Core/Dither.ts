// Responsibility: pure model of a user-editable dither pattern (a small repeating on/off mask aligned to canvas coordinates).
import { mod } from "./Grid";

/** Largest supported pattern edge length. */
export const DITHER_MAX_SIZE = 8;
/** Smallest supported pattern edge length. */
export const DITHER_MIN_SIZE = 1;

/** A repeating mask; `cells[y * width + x]` is 1 where the brush paints. */
export interface DitherPattern {
  width: number;
  height: number;
  cells: number[];
}

/** Built-in starting points for the pattern editor. */
export const DITHER_PRESETS: Record<string, DitherPattern> = {
  checker: { width: 2, height: 2, cells: [1, 0, 0, 1] },
  quarter: { width: 2, height: 2, cells: [1, 0, 0, 0] },
  threeQuarter: { width: 2, height: 2, cells: [1, 1, 1, 0] },
  hLines: { width: 1, height: 2, cells: [1, 0] },
  vLines: { width: 2, height: 1, cells: [1, 0] },
  diagonal: { width: 4, height: 4, cells: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
  bayer4: { width: 4, height: 4, cells: [1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1] },
};

/** Returns a deep copy of `pattern`. */
export function cloneDitherPattern(pattern: DitherPattern): DitherPattern {
  return { width: pattern.width, height: pattern.height, cells: [...pattern.cells] };
}

/**
 * Tells whether the pattern is on at canvas cell (x, y); the pattern repeats from the canvas origin.
 *
 * @param pattern The dither pattern.
 * @param x Canvas column (may be negative).
 * @param y Canvas row (may be negative).
 */
export function isDitherOn(pattern: DitherPattern, x: number, y: number): boolean {
  return pattern.cells[mod(y, pattern.height) * pattern.width + mod(x, pattern.width)] === 1;
}

/** Returns a copy of `pattern` with cell (x, y) flipped. */
export function toggleDitherCell(pattern: DitherPattern, x: number, y: number): DitherPattern {
  const next = cloneDitherPattern(pattern);
  const i = y * pattern.width + x;
  next.cells[i] = next.cells[i] === 1 ? 0 : 1;
  return next;
}

/** Returns a copy of `pattern` with every cell inverted. */
export function invertDitherPattern(pattern: DitherPattern): DitherPattern {
  return { ...pattern, cells: pattern.cells.map((c) => (c === 1 ? 0 : 1)) };
}

/** Returns a resized copy that keeps existing cells; new cells repeat the old pattern so the look is preserved. */
export function resizeDitherPattern(pattern: DitherPattern, width: number, height: number): DitherPattern {
  const w = Math.min(DITHER_MAX_SIZE, Math.max(DITHER_MIN_SIZE, Math.round(width)));
  const h = Math.min(DITHER_MAX_SIZE, Math.max(DITHER_MIN_SIZE, Math.round(height)));
  const cells: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells.push(pattern.cells[(y % pattern.height) * pattern.width + (x % pattern.width)]);
  return { width: w, height: h, cells };
}

/** Validates untrusted data (e.g. from localStorage); returns null when malformed. */
export function parseDitherPattern(raw: unknown): DitherPattern | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { width, height, cells } = raw as Partial<DitherPattern>;
  if (!Number.isInteger(width) || !Number.isInteger(height) || !Array.isArray(cells)) return null;
  const w = width as number;
  const h = height as number;
  if (w < DITHER_MIN_SIZE || h < DITHER_MIN_SIZE || w > DITHER_MAX_SIZE || h > DITHER_MAX_SIZE || cells.length !== w * h) return null;
  return { width: w, height: h, cells: cells.map((c) => (c === 1 ? 1 : 0)) };
}
