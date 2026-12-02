# OpenFront Pattern Editor

A browser-based pattern editor for [OpenFront.io](https://openfront.io) cosmetics. Draw 1-bit tile patterns with symmetry tools, check seamless tiling, preview them on a simulated map, browse the official pattern catalogue and export the Base64 code.

[日本語版 README](README.ja.md)

## Features

- **Symmetry drawing** — left-right, up-down, 4-way, rotational (×2 / ×4), diagonal and 8-way; guides are drawn on the canvas and every tool respects them.
- **Tile mode** — shows neighbouring tiles and wraps strokes across the edges for seamless patterns.
- **Tools** — pen (pixel-perfect), eraser, line (Shift = 45° snap), rectangle, ellipse, circle, star, fill, shade, dither (custom editable dither brush aligned to canvas coordinates), stamp, parts shelf (save selections as reusable parts shared by every project, or create / edit parts in a dedicated part editing mode with the full editor; rotate / mirror / random orientation / spacing; follows symmetry; tile-fill the canvas with repeat / mirror / A-B layouts), selection (rectangle or lasso; copy / cut / paste / mirror brush / crop; moves mirrored counterparts under symmetry), scratch canvas for test drawing, move view. Right-click or Alt erases.
- **Transforms** — rotate, flip, invert, wrap-around shift (arrow keys), resize, scale.
- **Colours** — swap primary / secondary, favourite colour pairs and a custom palette.
- **Preview** — in-game scale (1× / 2× / 4×), repeating tiles, territory map on real OpenFront terrain (with team-colour simulation) and 3×3 seam check.
- **Gallery** — load `cosmetics.json` and open any pattern with its palettes.
- **Projects** — save the current pattern as a named project, add versions as you go, and restore any earlier version with a thumbnail preview; back up or move projects as a JSON file.
- **Import / export** — Base64 code, share link, Discord text, dev-console snippet, PNG, image → pattern conversion (threshold, Floyd–Steinberg or ordered dithering) with a step-by-step guide for testing in the OpenFront dev build.
- **Mobile friendly** — pointer-event drawing, two-finger pan, pinch zoom; on phones the header is compact, the tools form a 5-column touch grid, the tab bar sticks to the top while the page scrolls, and the canvas is re-fitted automatically when the layout changes.
- **Shortcuts** — new layout plus the classic layout (P L F H S C T …); returning users get a one-time prompt; every key can be rebound.
- **Environment badge** — the header shows whether this copy is the online site, a local build or the dev server (also prefixed in the tab title), with the build commit and time in its tooltip and an "Offline" marker when the connection drops.
- **Offline mode** — after the first visit the app works without a connection; new versions are detected automatically and applied when you press **Update**.
- **English / 日本語** UI.

## Credits

Many ideas in this editor — the in-game preview, the dev-console test snippet, favourite colours and palettes, the scratch canvas, the cursor preview of mirrored / wrapped targets, symmetric selection moves, lasso select / crop and dithered image import — were inspired by **brayflex**'s OpenFront pattern editor: <https://brayflex.github.io/openfront-utility/>. Thank you!

Map terrain in the preview comes from [OpenFront](https://github.com/openfrontio/OpenFrontIO/tree/main/resources/maps) (© OpenFront Inc. and contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)); refresh it with `node Scripts/FetchMaps.mjs`.

## Setup (from `git clone`)

```sh
git clone https://github.com/Aotumuri/openfront-utility.git
cd openfront-utility
pnpm install
pnpm dev
```

## Running again later

```sh
cd openfront-utility
pnpm dev        # http://localhost:5173
```

## Important commands

| Command       | Purpose                                                             |
| ------------- | ------------------------------------------------------------------- |
| `pnpm dev`    | Start the dev server                                                |
| `pnpm build`  | Type-check and build to `dist/` (relative base, GitHub Pages ready) |
| `pnpm test`   | Run unit tests (Vitest)                                             |
| `pnpm lint`   | ESLint                                                              |
| `pnpm format` | Prettier                                                            |

## Loading the pattern gallery

`https://api.openfront.io/cosmetics.json` is protected by bot detection, so downloads from the page can fail. Open the URL in your browser, copy the JSON, then paste it (or choose the saved file) in the **Gallery** tab.

## Documentation

See [`Docs/Architecture.md`](Docs/Architecture.md).
