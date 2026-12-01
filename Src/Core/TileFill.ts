// Responsibility: pure fill of a whole grid with a repeated part (plain, alternately mirrored, or A/B checkerboard).
import type { Grid } from "./Grid";
import { Clip, flipClip } from "./Transforms";

/** How neighbouring tiles relate to each other. */
export type TileLayout = "repeat" | "mirror" | "checker";

/**
 * Fills `grid` with copies of `a` laid out edge to edge from the top-left corner.
 * @param grid Target grid, mutated in place.
 * @param a Primary part.
 * @param b Secondary part for "checker"; when null, a horizontally mirrored `a` is used.
 * @param layout "repeat" copies `a`; "mirror" flips every other tile in x and y; "checker" alternates `a` and `b`.
 */
export function fillWithTiles(grid: Grid, a: Clip, b: Clip | null, layout: TileLayout): void {
  const second = b ?? flipClip(a, true);
  const variants = layout === "mirror" ? [a, flipClip(a, true), flipClip(a, false), flipClip(flipClip(a, true), false)] : [a];
  const cols = Math.ceil(grid.width / a.width);
  const rows = Math.ceil(grid.height / a.height);
  for (let ty = 0; ty < rows; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      let tile = a;
      if (layout === "mirror") tile = variants[(tx % 2) + 2 * (ty % 2)];
      else if (layout === "checker" && (tx + ty) % 2 === 1) tile = second;
      for (let y = 0; y < tile.height; y++) {
        for (let x = 0; x < tile.width; x++) {
          const gx = tx * a.width + x;
          const gy = ty * a.height + y;
          if (gx < grid.width && gy < grid.height) grid.set(gx, gy, tile.cells[y * tile.width + x] === 1);
        }
      }
    }
  }
}
