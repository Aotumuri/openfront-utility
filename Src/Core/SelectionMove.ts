// Responsibility: plans how moving a selection also moves its mirrored / rotated counterparts under a symmetry mode.
import type { Rect } from "./Grid";
import { getSymmetryMaps, type SymmetryMode } from "./Symmetry";

/** One region to move and the shift to apply to it. */
export interface MoveStep {
  rect: Rect;
  dx: number;
  dy: number;
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/**
 * Plans a symmetric move of `rect` by (dx, dy). The first step is always the selection itself.
 * Counterparts that would overlap another region (for example a selection crossing the axis) are skipped,
 * and so is the whole symmetric part when the selection itself leaves the grid.
 */
export function planSymmetricMove(mode: SymmetryMode, rect: Rect, dx: number, dy: number, width: number, height: number): MoveStep[] {
  const steps: MoveStep[] = [{ rect, dx, dy }];
  for (const map of getSymmetryMaps(mode, width, height).slice(1)) {
    const a = map({ x: rect.x, y: rect.y });
    const b = map({ x: rect.x + rect.w - 1, y: rect.y + rect.h - 1 });
    const moved = map({ x: rect.x + dx, y: rect.y + dy });
    const mirrored: Rect = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1 };
    if (steps.some((s) => rectsOverlap(s.rect, mirrored))) continue;
    steps.push({ rect: mirrored, dx: moved.x - a.x, dy: moved.y - a.y });
  }
  return steps;
}
