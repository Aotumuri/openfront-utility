// Responsibility: single entry point for writing cells, applying symmetry and tile-wrap rules.
import type { Grid, Point } from "./Grid";
import { expandSymmetry, wrapPoint, type SymmetryMode } from "./Symmetry";
import { getRegionCells } from "./Shapes";
import { isDitherOn, type DitherPattern } from "./Dither";

/** Settings that influence how a drawn cell is propagated. */
export interface PainterSettings {
  symmetry: SymmetryMode;
  /** When true, cells beyond an edge reappear on the opposite edge. */
  wrap: boolean;
}

/** Writes cells to a grid honouring symmetry and wrapping. All tools paint through this class. */
export class Painter {
  constructor(
    readonly grid: Grid,
    readonly settings: PainterSettings,
  ) {}

  /** Returns every grid cell that painting `p` would touch. */
  resolve(p: Point): Point[] {
    const { width, height } = this.grid;
    const base = this.settings.wrap ? wrapPoint(p, width, height) : p;
    return expandSymmetry(this.settings.symmetry, base, width, height).filter((q) => this.grid.isInside(q.x, q.y));
  }

  /**
   * Splits the cells painting `p` would touch into the cell under the cursor and its mirrored / wrapped copies.
   * @returns `own` is the cell at `p` itself (after wrapping) or null when it falls outside the grid; `copies` are the rest.
   */
  splitTargets(p: Point): { own: Point | null; copies: Point[] } {
    const base = this.settings.wrap ? wrapPoint(p, this.grid.width, this.grid.height) : p;
    const all = this.resolve(p);
    const isOwn = (q: Point) => q.x === base.x && q.y === base.y;
    return { own: all.find(isOwn) ?? null, copies: all.filter((q) => !isOwn(q)) };
  }

  /** Paints one cell (and its symmetric copies). */
  paint(p: Point, value: boolean): void {
    for (const q of this.resolve(p)) this.grid.set(q.x, q.y, value);
  }

  /** Paints many cells. */
  paintAll(points: Point[], value: boolean): void {
    for (const p of points) this.paint(p, value);
  }

  /** Paints many cells, but only where `pattern` is on at the final (post-symmetry, post-wrap) canvas cell. */
  paintDithered(points: Point[], value: boolean, pattern: DitherPattern): void {
    for (const p of points) {
      for (const q of this.resolve(p)) if (isDitherOn(pattern, q.x, q.y)) this.grid.set(q.x, q.y, value);
    }
  }

  /** Toggle-fills the connected region under `p` (and under each symmetric copy). */
  fillRegion(p: Point, mode: "toggle" | "checker"): void {
    const regions: Point[][] = [];
    const handled = new Set<number>();
    for (const seed of this.resolve(p)) {
      if (handled.has(seed.y * this.grid.width + seed.x)) continue;
      const region = getRegionCells(this.grid, seed.x, seed.y, this.settings.wrap);
      for (const c of region) handled.add(c.y * this.grid.width + c.x);
      regions.push(region);
    }
    for (const region of regions) {
      if (region.length === 0) continue;
      const original = this.grid.get(region[0].x, region[0].y);
      for (const c of region) this.grid.set(c.x, c.y, mode === "toggle" ? !original : (c.x + c.y) % 2 === 0);
    }
  }
}
