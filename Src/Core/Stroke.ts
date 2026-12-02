// Responsibility: one pointer gesture (press -> drag -> release) applying a drawing tool with live preview.
import { Grid, mod, type Point } from "./Grid";
import { Painter, type PainterSettings } from "./Painter";
import { getBrushCells, getCircleCells, getEllipseCells, getLineCells, getRadius, getRectCells, getStarCells, removePathCorners, snapLineEnd } from "./Shapes";
import { orientClip, randomOrientation } from "./PartLibrary";
import type { Clip } from "./Transforms";
import type { DitherPattern } from "./Dither";

/** Tools that run through a StrokeSession. */
export type StrokeTool = "pen" | "eraser" | "line" | "rect" | "ellipse" | "circle" | "star" | "fill" | "shade" | "stamp" | "dither";

/** Tool parameters captured when the gesture starts. */
export interface StrokeOptions extends PainterSettings {
  tool: StrokeTool;
  /** True when the secondary button / erase modifier is used. */
  erase: boolean;
  penSize: number;
  starSize: number;
  circleSize: number;
  shapeFill: boolean;
  pixelPerfect: boolean;
  /** Pen starts by toggling the first cell's state (legacy behaviour). */
  penToggle: boolean;
  /** Constrain lines to 45 degree steps. */
  snap: boolean;
  clip: Clip | null;
  clipOverwrite: boolean;
  /** Minimum cell distance between repeated stamps while dragging (1 = every cell). */
  stampSpacing: number;
  /** Re-roll rotation and mirror for every stamp placement. */
  randomOrient: boolean;
  /** Mask used by the dither tool; the tool paints nothing when absent. */
  dither?: DitherPattern;
}

/** Draws `clip` (centred on `at`) through the painter so symmetry and wrap apply. */
export function paintClip(painter: Painter, clip: Clip, at: Point, overwrite: boolean): void {
  const ox = at.x - Math.floor(clip.width / 2);
  const oy = at.y - Math.floor(clip.height / 2);
  for (let y = 0; y < clip.height; y++) {
    for (let x = 0; x < clip.width; x++) {
      const on = clip.cells[y * clip.width + x] === 1;
      if (on || overwrite) painter.paint({ x: ox + x, y: oy + y }, on);
    }
  }
}

/** A single drawing gesture. Create on pointer down, call `update` on move, `finish` on up. */
export class StrokeSession {
  private readonly baseline: Grid;
  private readonly painter: Painter;
  private readonly path: Point[] = [];
  private readonly value: boolean;
  private last: Point;
  private lastStamp: Point | null = null;

  constructor(
    private readonly grid: Grid,
    private readonly opts: StrokeOptions,
    private readonly start: Point,
  ) {
    this.baseline = grid.clone();
    this.painter = new Painter(grid, { symmetry: opts.symmetry, wrap: opts.wrap });
    this.last = start;
    const sx = opts.wrap ? mod(start.x, grid.width) : start.x;
    const sy = opts.wrap ? mod(start.y, grid.height) : start.y;
    if (opts.erase || opts.tool === "eraser") this.value = false;
    else if (opts.tool === "pen" && opts.penToggle) this.value = !this.baseline.get(sx, sy);
    else this.value = true;
    this.path.push(start);
    this.begin();
  }

  private begin(): void {
    const { tool } = this.opts;
    if (tool === "fill") this.painter.fillRegion(this.start, "toggle");
    else if (tool === "shade") this.painter.fillRegion(this.start, "checker");
    else this.update(this.start);
  }

  private restore(): void {
    this.grid.copyFrom(this.baseline);
  }

  private brush(p: Point): void {
    const cells = getBrushCells(p, this.opts.penSize);
    if (this.opts.tool === "dither") {
      if (this.opts.dither) this.painter.paintDithered(cells, this.value, this.opts.dither);
    } else this.painter.paintAll(cells, this.value);
  }

  /** Paints one stamp at `at`, honouring spacing and random orientation. */
  private placeStamp(clip: Clip, at: Point): void {
    const prev = this.lastStamp;
    if (prev && Math.max(Math.abs(at.x - prev.x), Math.abs(at.y - prev.y)) < this.opts.stampSpacing) return;
    this.lastStamp = at;
    paintClip(this.painter, this.opts.randomOrient ? orientClip(clip, randomOrientation()) : clip, at, this.opts.clipOverwrite);
  }

  /** Feeds the current pointer cell. */
  update(p: Point): void {
    const { tool, shapeFill } = this.opts;
    if (tool === "fill" || tool === "shade") return;
    if (tool === "pen" || tool === "eraser" || tool === "dither") {
      const segment = getLineCells(this.last.x, this.last.y, p.x, p.y);
      if (this.path.length === 1 && segment.length === 1) this.path.length = 0; // first update repeats start
      for (const c of segment.slice(this.path.length === 0 ? 0 : 1)) this.path.push(c);
      this.last = p;
      if (this.opts.pixelPerfect && tool === "pen") {
        this.restore();
        for (const c of removePathCorners(this.path)) this.brush(c);
      } else {
        for (const c of segment) this.brush(c);
      }
      return;
    }
    if (tool === "stamp") {
      if (!this.opts.clip) return;
      for (const c of getLineCells(this.last.x, this.last.y, p.x, p.y)) this.placeStamp(this.opts.clip, c);
      this.last = p;
      return;
    }
    this.restore();
    const dragged = Math.abs(p.x - this.start.x) + Math.abs(p.y - this.start.y) > 0;
    if (tool === "line") {
      const end = this.opts.snap ? snapLineEnd(this.start, p) : p;
      for (const c of getLineCells(this.start.x, this.start.y, end.x, end.y)) this.brush(c);
    } else if (tool === "rect") this.painter.paintAll(getRectCells(this.start, p, shapeFill), this.value);
    else if (tool === "ellipse") this.painter.paintAll(getEllipseCells(this.start, p, shapeFill), this.value);
    else if (tool === "circle") this.painter.paintAll(getCircleCells(this.start, dragged ? getRadius(this.start, p) : this.opts.circleSize, shapeFill), this.value);
    else if (tool === "star") this.painter.paintAll(getStarCells(this.start, dragged ? getRadius(this.start, p) : this.opts.starSize), this.value);
  }

  /** Ends the gesture; returns true when the grid changed. */
  finish(): boolean {
    return !this.grid.equals(this.baseline);
  }

  /** Aborts the gesture and restores the grid. */
  cancel(): void {
    this.restore();
  }

  /** Snapshot of the grid before the gesture (for undo history). */
  get before(): Grid {
    return this.baseline;
  }
}
