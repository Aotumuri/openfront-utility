// Responsibility: whole-grid and clip transforms (shift, rotate, flip, invert, copy/paste primitives).
import { Grid, mod, type Rect } from "./Grid";

/** A rectangular chunk of cells used for selection, copy and stamp. */
export class Clip {
  readonly cells: Uint8Array;

  constructor(
    readonly width: number,
    readonly height: number,
    cells?: ArrayLike<number>,
  ) {
    this.cells = new Uint8Array(width * height);
    if (cells) for (let i = 0; i < this.cells.length; i++) this.cells[i] = cells[i] ? 1 : 0;
  }

  /** Reads a clip cell. */
  get(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height && this.cells[y * this.width + x] === 1;
  }
}

/** Builds a clamped rectangle spanning two corner cells (inclusive). */
export function makeRect(ax: number, ay: number, bx: number, by: number, grid: Grid): Rect {
  const x0 = Math.max(0, Math.min(ax, bx));
  const y0 = Math.max(0, Math.min(ay, by));
  const x1 = Math.min(grid.width - 1, Math.max(ax, bx));
  const y1 = Math.min(grid.height - 1, Math.max(ay, by));
  return { x: x0, y: y0, w: Math.max(0, x1 - x0 + 1), h: Math.max(0, y1 - y0 + 1) };
}

/** Copies a rectangle into a clip. */
export function extractClip(grid: Grid, rect: Rect): Clip {
  const clip = new Clip(rect.w, rect.h);
  for (let y = 0; y < rect.h; y++) for (let x = 0; x < rect.w; x++) clip.cells[y * rect.w + x] = grid.get(rect.x + x, rect.y + y) ? 1 : 0;
  return clip;
}

/** Clears a rectangle. */
export function clearRect(grid: Grid, rect: Rect): void {
  for (let y = 0; y < rect.h; y++) for (let x = 0; x < rect.w; x++) grid.set(rect.x + x, rect.y + y, false);
}

/**
 * Stamps a clip onto the grid with its top-left at (x, y).
 * @param overwrite When true empty clip cells erase; otherwise they are transparent.
 * @param wrap When true cells wrap around the grid edges.
 */
export function stampClip(grid: Grid, clip: Clip, x: number, y: number, overwrite: boolean, wrap = false): void {
  for (let cy = 0; cy < clip.height; cy++) {
    for (let cx = 0; cx < clip.width; cx++) {
      const on = clip.cells[cy * clip.width + cx] === 1;
      if (!on && !overwrite) continue;
      const tx = x + cx;
      const ty = y + cy;
      if (wrap) grid.set(mod(tx, grid.width), mod(ty, grid.height), on);
      else grid.set(tx, ty, on);
    }
  }
}

/** Rotates a clip by 90 degrees. */
export function rotateClip(clip: Clip, clockwise: boolean): Clip {
  const out = new Clip(clip.height, clip.width);
  for (let y = 0; y < clip.height; y++) {
    for (let x = 0; x < clip.width; x++) {
      const nx = clockwise ? clip.height - 1 - y : y;
      const ny = clockwise ? x : clip.width - 1 - x;
      out.cells[ny * out.width + nx] = clip.cells[y * clip.width + x];
    }
  }
  return out;
}

/** Flips a clip horizontally or vertically. */
export function flipClip(clip: Clip, horizontal: boolean): Clip {
  const out = new Clip(clip.width, clip.height);
  for (let y = 0; y < clip.height; y++) for (let x = 0; x < clip.width; x++) out.cells[(horizontal ? y : clip.height - 1 - y) * clip.width + (horizontal ? clip.width - 1 - x : x)] = clip.cells[y * clip.width + x];
  return out;
}

/** Returns a new grid shifted by (dx, dy) with wrap-around. */
export function shiftGrid(grid: Grid, dx: number, dy: number): Grid {
  const out = new Grid(grid.width, grid.height);
  for (let y = 0; y < grid.height; y++) for (let x = 0; x < grid.width; x++) out.cells[mod(y + dy, grid.height) * grid.width + mod(x + dx, grid.width)] = grid.cells[y * grid.width + x];
  return out;
}

/** Returns a new grid rotated 90 degrees (dimensions swap). */
export function rotateGrid(grid: Grid, clockwise: boolean): Grid {
  const rotated = rotateClip(new Clip(grid.width, grid.height, grid.cells), clockwise);
  return new Grid(rotated.width, rotated.height, rotated.cells);
}

/** Returns a new grid flipped horizontally or vertically. */
export function flipGrid(grid: Grid, horizontal: boolean): Grid {
  const flipped = flipClip(new Clip(grid.width, grid.height, grid.cells), horizontal);
  return new Grid(flipped.width, flipped.height, flipped.cells);
}

/** Returns a new grid with every cell inverted. */
export function invertGrid(grid: Grid): Grid {
  const out = new Grid(grid.width, grid.height);
  for (let i = 0; i < out.cells.length; i++) out.cells[i] = grid.cells[i] ? 0 : 1;
  return out;
}
