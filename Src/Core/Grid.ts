// Responsibility: 1-bit pattern grid model (the single source of truth for the editor canvas).

/** A cell coordinate. May lie outside the grid when tile-wrap drawing is enabled. */
export interface Point {
  x: number;
  y: number;
}

/** Axis-aligned rectangle in cell coordinates. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Fixed-size 1-bit grid stored row-major in a Uint8Array (1 = secondary colour). */
export class Grid {
  /** Cell storage, `width * height` entries of 0 or 1. */
  readonly cells: Uint8Array;

  /**
   * Creates a grid.
   * @param width Number of columns.
   * @param height Number of rows.
   * @param cells Optional initial cell data (copied).
   */
  constructor(
    readonly width: number,
    readonly height: number,
    cells?: ArrayLike<number>,
  ) {
    this.cells = new Uint8Array(width * height);
    if (cells) for (let i = 0; i < this.cells.length; i++) this.cells[i] = cells[i] ? 1 : 0;
  }

  /** Builds a grid from an array of rows. */
  static fromRows(rows: number[][]): Grid {
    const height = rows.length;
    const width = rows[0]?.length ?? 0;
    const grid = new Grid(width, height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) grid.cells[y * width + x] = rows[y][x] ? 1 : 0;
    return grid;
  }

  /** Returns true when (x, y) lies inside the grid. */
  isInside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  /** Reads a cell; out-of-range reads return false. */
  get(x: number, y: number): boolean {
    return this.isInside(x, y) && this.cells[y * this.width + x] === 1;
  }

  /** Writes a cell; out-of-range writes are ignored. */
  set(x: number, y: number, value: boolean): void {
    if (this.isInside(x, y)) this.cells[y * this.width + x] = value ? 1 : 0;
  }

  /** Reads a cell with toroidal wrapping (patterns tile in-game). */
  getWrapped(x: number, y: number): boolean {
    return this.cells[mod(y, this.height) * this.width + mod(x, this.width)] === 1;
  }

  /** Returns an independent copy. */
  clone(): Grid {
    return new Grid(this.width, this.height, this.cells);
  }

  /** Overwrites this grid's cells from another grid of identical size. */
  copyFrom(other: Grid): void {
    if (other.width === this.width && other.height === this.height) this.cells.set(other.cells);
  }

  /** Returns a resized copy that keeps the top-left content. */
  resized(width: number, height: number): Grid {
    const next = new Grid(width, height);
    for (let y = 0; y < Math.min(height, this.height); y++) for (let x = 0; x < Math.min(width, this.width); x++) next.cells[y * width + x] = this.cells[y * this.width + x];
    return next;
  }

  /** Clears every cell. */
  clear(): void {
    this.cells.fill(0);
  }

  /** Counts set cells. */
  countSet(): number {
    let total = 0;
    for (const c of this.cells) total += c;
    return total;
  }

  /** Structural equality. */
  equals(other: Grid): boolean {
    return this.width === other.width && this.height === other.height && this.cells.every((c, i) => c === other.cells[i]);
  }

  /** Converts to an array of rows. */
  toRows(): number[][] {
    return Array.from({ length: this.height }, (_, y) => Array.from(this.cells.subarray(y * this.width, (y + 1) * this.width)));
  }
}

/** Positive modulo. */
export function mod(value: number, size: number): number {
  return ((value % size) + size) % size;
}
