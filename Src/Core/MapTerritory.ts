// Responsibility: pure helpers that turn OpenFront terrain bytes into pixels and grow territories over the land.

const LAND_BIT = 0x80;
const SHORELINE_BIT = 0x40;
const MAGNITUDE_MASK = 0x1f;
const IMPASSABLE_MAGNITUDE = 31;

/** A tile coordinate on a terrain map. */
export interface TilePoint {
  x: number;
  y: number;
}

/**
 * Tells whether a terrain byte is walkable land.
 * @param b Terrain byte as stored in OpenFront's map bin files.
 * @returns True for land that is not impassable.
 */
export function isLand(b: number): boolean {
  return (b & LAND_BIT) !== 0 && (b & MAGNITUDE_MASK) !== IMPASSABLE_MAGNITUDE;
}

/**
 * Colours every tile like OpenFront's map thumbnails, with opaque water.
 * @param terrain Row-major terrain bytes (bit7 land, bit6 shoreline, bits0-4 magnitude).
 * @returns RGBA pixels, four bytes per tile.
 */
export function colorTerrain(terrain: Uint8Array): Uint8ClampedArray<ArrayBuffer> {
  const rgba = new Uint8ClampedArray(new ArrayBuffer(terrain.length * 4));
  for (let i = 0; i < terrain.length; i++) {
    const b = terrain[i];
    const shore = (b & SHORELINE_BIT) !== 0;
    const magnitude = b & MAGNITUDE_MASK;
    let r: number, g: number, bl: number;
    if ((b & LAND_BIT) === 0) {
      const depth = Math.min(magnitude, 10);
      [r, g, bl] = shore ? [100, 143, 255] : [71 - depth, 133 - depth, 181 - depth];
    } else if (magnitude === IMPASSABLE_MAGNITUDE) {
      [r, g, bl] = [20, 20, 20];
    } else {
      const e2 = 2 * magnitude;
      if (shore) [r, g, bl] = [204, 203, 158];
      else if (e2 < 20) [r, g, bl] = [190, 220 - e2, 138];
      else if (e2 < 40) [r, g, bl] = [200 + e2, 183 + e2, 138 + e2];
      else r = g = bl = 230 + (e2 >> 2);
    }
    rgba.set([r, g, bl, 255], i * 4);
  }
  return rgba;
}

/**
 * Finds the land tile nearest to a point, searching outward ring by ring.
 * @param terrain Row-major terrain bytes.
 * @param width Map width in tiles.
 * @param height Map height in tiles.
 * @param point Starting point, which may be water.
 * @returns The nearest land tile index, or -1 when the map has no land near it.
 */
export function snapToLand(terrain: Uint8Array, width: number, height: number, point: TilePoint): number {
  const maxRadius = 40;
  for (let r = 0; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = point.x + dx;
        const y = point.y + dy;
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        if (isLand(terrain[y * width + x])) return y * width + x;
      }
    }
  }
  return -1;
}

/**
 * Grows one territory per seed over connected land, all at the same pace so neighbours touch.
 * @param terrain Row-major terrain bytes.
 * @param width Map width in tiles.
 * @param height Map height in tiles.
 * @param seeds Start points; the owner id of seed i is i + 1.
 * @param budget Maximum number of tiles per territory.
 * @returns Owner id per tile, 0 where nobody owns the tile.
 */
export function growTerritories(terrain: Uint8Array, width: number, height: number, seeds: TilePoint[], budget: number): Uint8Array {
  const owner = new Uint8Array(width * height);
  const counts = seeds.map(() => 0);
  let frontiers: number[][] = seeds.map((seed, i) => {
    const start = snapToLand(terrain, width, height, seed);
    if (start < 0 || owner[start] !== 0) return [];
    owner[start] = i + 1;
    counts[i] = 1;
    return [start];
  });
  while (frontiers.some((f) => f.length > 0)) {
    frontiers = frontiers.map((frontier, i) => {
      const next: number[] = [];
      for (const t of frontier) {
        const x = t % width;
        const y = (t - x) / width;
        for (const [nx, ny] of [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ]) {
          if (counts[i] >= budget) return next;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const n = ny * width + nx;
          if (owner[n] !== 0 || !isLand(terrain[n])) continue;
          owner[n] = i + 1;
          counts[i]++;
          next.push(n);
        }
      }
      return next;
    });
  }
  return owner;
}

/**
 * Marks the tiles of one owner that touch a different owner or the sea.
 * @param owner Owner id per tile.
 * @param width Map width in tiles.
 * @param height Map height in tiles.
 * @param id The owner id to outline.
 * @returns A mask with 1 on border tiles of `id`.
 */
export function findBorder(owner: Uint8Array, width: number, height: number, id: number): Uint8Array {
  const border = new Uint8Array(owner.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (owner[y * width + x] !== id) continue;
      const isEdge = x === 0 || y === 0 || x === width - 1 || y === height - 1 || owner[y * width + x - 1] !== id || owner[y * width + x + 1] !== id || owner[(y - 1) * width + x] !== id || owner[(y + 1) * width + x] !== id;
      if (isEdge) border[y * width + x] = 1;
    }
  }
  return border;
}
