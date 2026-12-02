// Responsibility: free-form (lasso) selections — polygon masks and mask-aware extract / clear / flip / crop helpers.
import { Grid, type Point, type Rect } from "./Grid";
import { Clip } from "./Transforms";

/** A selection: its bounding rectangle plus an optional per-cell mask (row-major, 1 = selected) of that rectangle. */
export interface MaskedSelection {
  rect: Rect;
  mask: Uint8Array | null;
}

/** Cells on the straight line between two points (Bresenham). */
function lineCells(a: Point, b: Point): Point[] {
  const cells: Point[] = [];
  let { x, y } = a;
  const dx = Math.abs(b.x - a.x);
  const dy = -Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1;
  const sy = a.y < b.y ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    cells.push({ x, y });
    if (x === b.x && y === b.y) return cells;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

/**
 * Turns a drawn lasso path into a selection.
 * The enclosed area (even-odd rule on cell centres) and the path cells themselves are selected.
 * @returns The selection clipped to the grid, or null when it covers one cell or less.
 */
export function lassoToSelection(path: Point[], grid: Grid): MaskedSelection | null {
  if (path.length < 2) return null;
  const clamp = (p: Point): Point => ({ x: Math.min(grid.width - 1, Math.max(0, p.x)), y: Math.min(grid.height - 1, Math.max(0, p.y)) });
  const pts = path.map(clamp);
  const x0 = Math.min(...pts.map((p) => p.x));
  const x1 = Math.max(...pts.map((p) => p.x));
  const y0 = Math.min(...pts.map((p) => p.y));
  const y1 = Math.max(...pts.map((p) => p.y));
  const rect: Rect = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  if (rect.w * rect.h <= 1) return null;
  const mask = new Uint8Array(rect.w * rect.h);
  for (let y = 0; y < rect.h; y++) {
    const cy = rect.y + y + 0.5;
    for (let x = 0; x < rect.w; x++) {
      const cx = rect.x + x + 0.5;
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const a = { x: pts[i].x + 0.5, y: pts[i].y + 0.5 };
        const b = { x: pts[j].x + 0.5, y: pts[j].y + 0.5 };
        if (a.y > cy !== b.y > cy && cx < ((b.x - a.x) * (cy - a.y)) / (b.y - a.y) + a.x) inside = !inside;
      }
      if (inside) mask[y * rect.w + x] = 1;
    }
  }
  for (let i = 0; i < pts.length; i++) {
    for (const c of lineCells(pts[i], pts[(i + 1) % pts.length])) mask[(c.y - rect.y) * rect.w + (c.x - rect.x)] = 1;
  }
  return { rect, mask };
}

/** True when the cell at (x, y) inside `rect` is selected. */
export function isSelected(sel: MaskedSelection, x: number, y: number): boolean {
  return !sel.mask || sel.mask[y * sel.rect.w + x] === 1;
}

/** Copies the selected cells into a clip; unselected cells are empty. */
export function extractSelection(grid: Grid, sel: MaskedSelection): Clip {
  const clip = new Clip(sel.rect.w, sel.rect.h);
  for (let y = 0; y < sel.rect.h; y++) {
    for (let x = 0; x < sel.rect.w; x++) if (isSelected(sel, x, y) && grid.get(sel.rect.x + x, sel.rect.y + y)) clip.cells[y * sel.rect.w + x] = 1;
  }
  return clip;
}

/** Clears the selected cells. */
export function clearSelection(grid: Grid, sel: MaskedSelection): void {
  for (let y = 0; y < sel.rect.h; y++) {
    for (let x = 0; x < sel.rect.w; x++) if (isSelected(sel, x, y)) grid.set(sel.rect.x + x, sel.rect.y + y, false);
  }
}

/** Mirrors a mask inside its rectangle. */
export function flipMask(mask: Uint8Array, w: number, h: number, horizontal: boolean): Uint8Array {
  const out = new Uint8Array(mask.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = horizontal ? mask[y * w + (w - 1 - x)] : mask[(h - 1 - y) * w + x];
  return out;
}

/**
 * Builds a new grid from a selection's bounding rectangle (at least 2 × 2, kept inside the grid).
 * Cells outside a lasso mask are cleared.
 */
export function cropGrid(grid: Grid, sel: MaskedSelection): Grid {
  const w = Math.min(grid.width, Math.max(2, sel.rect.w));
  const h = Math.min(grid.height, Math.max(2, sel.rect.h));
  const x0 = Math.min(sel.rect.x, grid.width - w);
  const y0 = Math.min(sel.rect.y, grid.height - h);
  const out = new Grid(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const inRect = x0 + x >= sel.rect.x && x0 + x < sel.rect.x + sel.rect.w && y0 + y >= sel.rect.y && y0 + y < sel.rect.y + sel.rect.h;
      if (inRect && isSelected(sel, x0 + x - sel.rect.x, y0 + y - sel.rect.y) && grid.get(x0 + x, y0 + y)) out.set(x, y, true);
    }
  }
  return out;
}
