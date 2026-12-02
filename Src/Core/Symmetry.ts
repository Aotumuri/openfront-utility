// Responsibility: symmetry engine that expands one drawn cell into all of its mirrored / rotated copies.
import { mod, type Point } from "./Grid";

/** Available symmetry modes. */
export type SymmetryMode = "none" | "mirrorX" | "mirrorY" | "mirrorXY" | "rot2" | "rot4" | "diag" | "dihedral8";

/** All modes in UI order. */
export const SYMMETRY_MODES: SymmetryMode[] = ["none", "mirrorX", "mirrorY", "mirrorXY", "rot2", "rot4", "diag", "dihedral8"];

type Transform = (p: Point, w: number, h: number) => Point;

const FLIP_X: Transform = (p, w) => ({ x: w - 1 - p.x, y: p.y });
const FLIP_Y: Transform = (p, _w, h) => ({ x: p.x, y: h - 1 - p.y });
const ROT_180: Transform = (p, w, h) => ({ x: w - 1 - p.x, y: h - 1 - p.y });
const ROT_90: Transform = (p, w) => ({ x: w - 1 - p.y, y: p.x });
const TRANSPOSE: Transform = (p) => ({ x: p.y, y: p.x });

const GENERATORS: Record<SymmetryMode, Transform[]> = {
  none: [],
  mirrorX: [FLIP_X],
  mirrorY: [FLIP_Y],
  mirrorXY: [FLIP_X, FLIP_Y],
  rot2: [ROT_180],
  rot4: [ROT_90],
  diag: [TRANSPOSE],
  dihedral8: [FLIP_X, FLIP_Y, TRANSPOSE],
};

/** Modes that need a square grid (the transform swaps x and y). */
export function needsSquare(mode: SymmetryMode): boolean {
  return mode === "rot4" || mode === "diag" || mode === "dihedral8";
}

/** True when `mode` can be used on a width x height grid. */
export function isModeAvailable(mode: SymmetryMode, width: number, height: number): boolean {
  return !needsSquare(mode) || width === height;
}

/**
 * Returns every unique cell equivalent to `p` under `mode` (including `p` itself).
 * Cells are not bounds-checked; callers decide whether to clip or wrap.
 */
export function expandSymmetry(mode: SymmetryMode, p: Point, width: number, height: number): Point[] {
  const generators = isModeAvailable(mode, width, height) ? GENERATORS[mode] : [];
  const seen = new Map<number, Point>([[p.y * width + p.x, p]]);
  const queue: Point[] = [p];
  while (queue.length) {
    const current = queue.pop()!;
    for (const generate of generators) {
      const next = generate(current, width, height);
      const key = next.y * width + next.x;
      if (!seen.has(key)) {
        seen.set(key, next);
        queue.push(next);
      }
    }
  }
  return [...seen.values()];
}

/**
 * Returns every point mapping of the symmetry group of `mode` (the identity first).
 * Modes that are unavailable for the grid size yield only the identity.
 */
export function getSymmetryMaps(mode: SymmetryMode, width: number, height: number): ((p: Point) => Point)[] {
  const identity = (p: Point): Point => ({ x: p.x, y: p.y });
  const generators = isModeAvailable(mode, width, height) ? GENERATORS[mode] : [];
  const probes: Point[] = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
  ];
  const signature = (map: (p: Point) => Point) =>
    probes
      .map((q) => map(q))
      .map((q) => `${q.x},${q.y}`)
      .join(";");
  const maps = [identity];
  const seen = new Set([signature(identity)]);
  for (let i = 0; i < maps.length; i++) {
    for (const generate of generators) {
      const composed = (p: Point): Point => generate(maps[i](p), width, height);
      const key = signature(composed);
      if (!seen.has(key)) {
        seen.add(key);
        maps.push(composed);
      }
    }
  }
  return maps;
}

/** Guide lines to draw for a mode: which axes the symmetry uses. */
export function getSymmetryAxes(mode: SymmetryMode, width: number, height: number) {
  const active = isModeAvailable(mode, width, height);
  return {
    vertical: active && (mode === "mirrorX" || mode === "mirrorXY" || mode === "dihedral8"),
    horizontal: active && (mode === "mirrorY" || mode === "mirrorXY" || mode === "dihedral8"),
    diagonal: active && (mode === "diag" || mode === "dihedral8"),
    center: active && (mode === "rot2" || mode === "rot4"),
  };
}

/** Wraps a point into the grid (toroidal). */
export function wrapPoint(p: Point, width: number, height: number): Point {
  return { x: mod(p.x, width), y: mod(p.y, height) };
}
