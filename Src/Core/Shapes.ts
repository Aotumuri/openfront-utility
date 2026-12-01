// Responsibility: pure cell generators for drawing primitives (line, rect, ellipse, circle, star, flood regions).
import { mod, type Point } from "./Grid";
import type { Grid } from "./Grid";

/** Bresenham line between two cells (inclusive). */
export function getLineCells(x0: number, y0: number, x1: number, y1: number): Point[] {
  const cells: Point[] = [];
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    cells.push({ x: x0, y: y0 });
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
  return cells;
}

/** Snaps the end of a line to the nearest of 8 directions (45 degree steps). */
export function snapLineEnd(start: Point, end: Point): Point {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax > 2 * ay) return { x: end.x, y: start.y };
  if (ay > 2 * ax) return { x: start.x, y: end.y };
  const d = Math.round((ax + ay) / 2);
  return { x: start.x + Math.sign(dx) * d, y: start.y + Math.sign(dy) * d };
}

/** Rectangle spanning two corners; outline or filled. */
export function getRectCells(a: Point, b: Point, fill: boolean): Point[] {
  const x0 = Math.min(a.x, b.x);
  const x1 = Math.max(a.x, b.x);
  const y0 = Math.min(a.y, b.y);
  const y1 = Math.max(a.y, b.y);
  const cells: Point[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (fill || x === x0 || x === x1 || y === y0 || y === y1) cells.push({ x, y });
  return cells;
}

/** Ellipse inscribed in the bounding box of two corners; outline or filled. */
export function getEllipseCells(a: Point, b: Point, fill: boolean): Point[] {
  const x0 = Math.min(a.x, b.x);
  const x1 = Math.max(a.x, b.x);
  const y0 = Math.min(a.y, b.y);
  const y1 = Math.max(a.y, b.y);
  const rx = (x1 - x0 + 1) / 2;
  const ry = (y1 - y0 + 1) / 2;
  const cx = x0 + rx;
  const cy = y0 + ry;
  const inside = (x: number, y: number) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
  const cells: Point[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!inside(x, y)) continue;
      if (fill || !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) cells.push({ x, y });
    }
  }
  return cells;
}

/** Radius (rounded) between a centre cell and a drag end cell. */
export function getRadius(center: Point, end: Point): number {
  return Math.max(0, Math.round(Math.hypot(end.x - center.x, end.y - center.y)));
}

/** Circle by midpoint algorithm (outline) or disc (fill). */
export function getCircleCells(center: Point, radius: number, fill: boolean): Point[] {
  const seen = new Set<string>();
  const cells: Point[] = [];
  const add = (x: number, y: number) => {
    const key = `${x},${y}`;
    if (!seen.has(key)) {
      seen.add(key);
      cells.push({ x, y });
    }
  };
  if (fill) {
    for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) if (x * x + y * y <= radius * radius) add(center.x + x, center.y + y);
    return cells;
  }
  let x = radius;
  let y = 0;
  let error = 1 - radius;
  while (x >= y) {
    for (const [px, py] of [
      [x, y],
      [y, x],
      [-y, x],
      [-x, y],
      [-x, -y],
      [-y, -x],
      [y, -x],
      [x, -y],
    ])
      add(center.x + px, center.y + py);
    y += 1;
    if (error < 0) error += 2 * y + 1;
    else {
      x -= 1;
      error += 2 * (y - x) + 1;
    }
  }
  return cells;
}

/** Filled five-point star centred on a cell. */
export function getStarCells(center: Point, radius: number): Point[] {
  const outer = Math.max(1, radius) + 0.5;
  const inner = outer * 0.45;
  const verts = Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (Math.PI * i) / 5;
    const d = i % 2 === 0 ? outer : inner;
    return { x: center.x + 0.5 + d * Math.cos(angle), y: center.y + 0.5 + d * Math.sin(angle) };
  });
  const inPolygon = (px: number, py: number) => {
    let inside = false;
    for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
      const a = verts[i];
      const b = verts[j];
      if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  };
  const cells: Point[] = [];
  for (let y = Math.floor(center.y - outer); y <= Math.ceil(center.y + outer); y++) for (let x = Math.floor(center.x - outer); x <= Math.ceil(center.x + outer); x++) if (inPolygon(x + 0.5, y + 0.5)) cells.push({ x, y });
  return cells;
}

/** Square brush of odd or even `size` centred on a cell. */
export function getBrushCells(center: Point, size: number): Point[] {
  const lo = -Math.floor((size - 1) / 2);
  const hi = Math.floor(size / 2);
  const cells: Point[] = [];
  for (let dy = lo; dy <= hi; dy++) for (let dx = lo; dx <= hi; dx++) cells.push({ x: center.x + dx, y: center.y + dy });
  return cells;
}

/**
 * Removes the "L" corner cells from a freehand path so single-pixel strokes stay one cell thick.
 * A cell is dropped when its neighbours in the path are diagonal to each other.
 */
export function removePathCorners(path: Point[]): Point[] {
  if (path.length < 3) return path;
  const out: Point[] = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const prev = out[out.length - 1];
    const next = path[i + 1];
    const cur = path[i];
    const isCorner = Math.abs(next.x - prev.x) === 1 && Math.abs(next.y - prev.y) === 1 && (cur.x === prev.x || cur.y === prev.y);
    if (!isCorner) out.push(cur);
  }
  out.push(path[path.length - 1]);
  return out;
}

/**
 * Flood-fills the 4-connected region of equal value around (sx, sy).
 * @param wrap Treat the grid as toroidal.
 * @returns cells of the region.
 */
export function getRegionCells(grid: Grid, sx: number, sy: number, wrap: boolean): Point[] {
  const { width, height } = grid;
  if (!wrap && !grid.isInside(sx, sy)) return [];
  const startX = mod(sx, width);
  const startY = mod(sy, height);
  const target = grid.get(startX, startY);
  const visited = new Uint8Array(width * height);
  const stack: Point[] = [{ x: startX, y: startY }];
  const cells: Point[] = [];
  while (stack.length) {
    const { x, y } = stack.pop()!;
    let px = x;
    let py = y;
    if (wrap) {
      px = mod(x, width);
      py = mod(y, height);
    } else if (!grid.isInside(x, y)) continue;
    const index = py * width + px;
    if (visited[index] || grid.get(px, py) !== target) continue;
    visited[index] = 1;
    cells.push({ x: px, y: py });
    stack.push({ x: px + 1, y: py }, { x: px - 1, y: py }, { x: px, y: py + 1 }, { x: px, y: py - 1 });
  }
  return cells;
}
