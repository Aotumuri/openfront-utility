# Architecture

[日本語](Architecture.ja.md)

The app is a Vue 3 + Vite + TypeScript single-page application. All drawing logic lives in UI-independent modules under `Src/Core` (unit tested with Vitest); Vue components only translate pointer / keyboard events into calls.

## Layers

```mermaid
flowchart TD
  subgraph UI["Src/Components (Vue SFC)"]
    App --> ToolPanel
    App --> CanvasStage
    App --> DrawPanel
    App --> PartsPanel
    App --> PreviewPanel
    App --> GalleryPanel
    App --> ProjectsPanel
    App --> OutputPanel
    App --> Dialogs["Shortcut / Migration / About / ImageImport"]
  end
  subgraph State["Src/Composables"]
    UseEditor["UseEditor (store, history, URL hash)"]
    UseSettings["UseSettings (locale, keymap)"]
    UseActions["UseActions (shortcut → action)"]
    UseParts["UseParts (parts shelf, localStorage)"]
    UsePartEditor["UsePartEditor (part editing mode)"]
    UseProjects["UseProjects (projects & versions, localStorage)"]
    UseCatalog["UseCatalog (cosmetics.json)"]
  end
  subgraph Core["Src/Core (pure TS)"]
    Grid
    PatternCodec
    Stroke["StrokeSession"]
    Painter
    Symmetry
    Shapes
    Transforms
    PartLibrary
    ProjectLibrary
    TileFill
    History
    Keymap
    Cosmetics
    ImageConversion
    ToolSettings
  end
  UI --> State --> Core
  Stroke --> Painter --> Symmetry
  Stroke --> Shapes
  Stroke --> PartLibrary
  UseParts --> TileFill
  UseProjects --> ProjectLibrary
```

## Drawing pipeline

The `dither` tool paints like the pen but through `Painter.paintDithered`, which keeps only cells where the user-defined `DitherPattern` (`Core/Dither.ts`, edited in `DitherEditor.vue`, persisted in `localStorage` as `dither-pattern`) is on, evaluated on the final post-symmetry/wrap canvas cell.

Every tool writes cells through `Painter`, which applies tile-wrap and symmetry in one place. A gesture is a `StrokeSession`: it snapshots the grid on pointer-down, re-renders the tool's result on every move (live preview, no separate overlay) and records one undo step on pointer-up.

The Draw tab shows only the settings the active tool reads (e.g. pixel-perfect for the pen, fill for rect/ellipse/circle, overwrite for stamp/select, brush size for pen/eraser/line). `Core/ToolSettings.ts` holds that tool-to-setting map so it stays in sync with `StrokeSession` and is unit tested.

### Parts shelf and stamping

`UseParts` keeps named `Part`s (a `Clip` serialized as a 0/1 string by `PartLibrary`) in `localStorage` (`parts-shelf`). Using a part sets it as the clipboard brush and activates the stamp tool. The stamp honours symmetry and tile mode through `Painter`, and `StrokeSession` adds drag spacing (`stampSpacing`) and per-placement random rotation/mirror (`randomOrient`, via `orientClip`). `fillCanvasWithParts` fills the whole canvas through `TileFill` (`repeat`, alternately `mirror`ed, or an A/B `checker` using the part marked B) as one undo step.

Pressing "Place on canvas" on a shelf part arms the stamp tool; `StampHintBar` over the canvas explains how to place it (click / drag), offers rotate, mirror and done, and Esc (`edit.cancel`) calls `stopPlacing`. An empty shelf shows a three-step guide.

### Part editing mode

`UsePartEditor` swaps the editor document for a part: `captureSession` stashes the pattern grid, undo history, clipboard and scale, `startDocument` loads the part (or an empty canvas) with a fresh history, and `editor.partMode` hides the pattern-only tabs, disables the share-code and URL sync, and raises the height limit to the part limit. `finishPartEdit` writes the canvas back to the shared shelf (updating the part in place, or adding a new one) and `restoreSession` brings the pattern back untouched. Parts live in the shelf, not in a project, so they are available from every project. Patterns already stamped with a part are not changed by later edits to it.

```mermaid
sequenceDiagram
  participant U as User
  participant C as CanvasStage
  participant S as StrokeSession
  participant P as Painter
  participant Y as Symmetry
  participant E as UseEditor
  U->>C: pointerdown
  C->>S: new StrokeSession(grid, options, cell)
  loop pointermove
    C->>S: update(cell)
    S->>P: paint(cell, value)
    P->>Y: expandSymmetry(mode, cell)
    Y-->>P: mirrored / rotated cells
    P-->>S: grid mutated
  end
  U->>C: pointerup
  C->>E: recordStroke(before)
```

### Projects and versions

`UseProjects` keeps `Project`s in `localStorage` (`projects`). A project is a name plus a non-empty, oldest-first list of `Version` snapshots `{ id, name, code, primary, secondary, createdAt }`; `code` is the same Base64 pattern string as the URL hash, so thumbnails reuse `PatternThumb` and no image is stored. `ProjectLibrary` holds the pure operations (create, add / rename / delete version, validate, parse, merge) and drops entries whose code or colours are invalid. The last remaining version of a project cannot be deleted. `loadCode` replaces the canvas and resets undo history, so every action that calls it from outside the editor (restoring a version, opening a gallery pattern, loading a code in the Output tab, editing the URL hash) goes through the shared `overwriteGuard` (`UseOverwriteGuard`, created in `UseProjects`). It asks for confirmation via the global `OverwriteDialog` when `hasUnsavedChanges` is true, i.e. the canvas has drawn cells and the current pattern and colours match no saved version. Declining a URL-hash load puts the URL back to the current pattern. Symmetry, tile mode and view state are not saved. Projects can be exported to / imported from a JSON file (imports skip ids that already exist).

## Data format

`PatternCodec` reads/writes OpenFront's pattern string: URL-safe Base64 of `[version=0][scale:3 | (w-2) low 5][(w-2) high 2 | (h-2):6]` followed by the row-major bitmap (LSB first). Width is 2–129, height 2–65, scale 0–7.

URL hash format (compatible with the previous version): `#<code>?primary=#rrggbb&secondary=#rrggbb[&preview=1]`.

## Shortcuts

`Keymap.ts` defines actions and two presets (`classic` = the pre-v2 layout, `new`). `UseSettings` stores the preset and per-action overrides. Users with legacy `localStorage` keys (`selected-tool`, `tool-density`) and no stored preset see `MigrationDialog` once.

## Preview

`PreviewPanel` renders the tile at `2^scale × zoom` pixels per cell on a canvas: repeated tiles, a territory map on real OpenFront terrain (the player's territory filled with a canvas pattern), or a 3×3 seam check. The preview idea is credited to <https://brayflex.github.io/openfront-utility/> in the About dialog, the preview panel and the READMEs.

### Map preview data

`Scripts/FetchMaps.mjs` downloads `map16x.bin` (1/4 width and height, one byte per tile: bit7 land, bit6 shoreline, bits0-4 magnitude) and nation spawn points of selected maps from <https://github.com/openfrontio/OpenFrontIO/tree/main/resources/maps> into `Src/Data/Maps/`. The data is © OpenFront Inc. and contributors, licensed CC BY-SA 4.0 (attribution: "OpenFront"); the preview panel, About dialog and READMEs credit it. `Core/MapTerritory.ts` colours terrain like OpenFront thumbnails and grows territories by round-robin BFS from spawn points; `Composables/UseGameMaps.ts` caches the resulting canvas layers per map and territory size. The territory size is selectable: small and large grow limited territories (with rivals) shown in a window around the player; "whole map" owns every land tile and fits the entire map to the canvas.

## Deployment

`pnpm build` outputs a static site to `dist/` (relative `base`). `.github/workflows/pages-deploy.yml` builds with pnpm and publishes to the `gh-pages` branch (`main` → root, `dev` → `/dev`).

## Offline mode

`vite-plugin-pwa` (Workbox `generateSW`, `registerType: "prompt"`) precaches the whole `dist/` output on the first visit, including the hashed map `.bin` files. Staleness is handled in three layers:

- Hashed assets are served cache-first; their file names change with their content, so they can never be outdated.
- The entry document (navigation requests) is served network-first with a 3 s timeout and falls back to the cache offline, so online visits always get the newest build.
- `Src/Composables/UsePwaUpdate.ts` registers the service worker, re-checks for a new build hourly and whenever the tab becomes visible, and `Src/Components/UpdateBanner.vue` asks the user to press **Update** once the new build is downloaded. The page is never reloaded automatically, so unsaved editing is not lost.

```mermaid
sequenceDiagram
  participant Page
  participant SW as Service worker
  participant Net as Network
  Page->>SW: register (first visit) → precache dist/
  Page->>Net: later visit: fetch index.html (network-first)
  Net-->>SW: new sw.js detected → install + precache
  SW-->>Page: needRefresh → UpdateBanner
  Page->>SW: Update pressed → skipWaiting → reload
```

### Editing aids added from the brayflex-inspired feature set

- `UseScratch` swaps the document for a throw-away copy (same `captureSession` / `startDocument` mechanism as part editing); `editor.scratchMode` hides the pattern-only tabs and pauses URL sync. Adopting the scratch replaces the main grid as one undo step.
- `Core/Selection` implements lasso selections (`MaskedSelection` = bounding rect + optional mask) with mask-aware extract / clear / flip / crop; `UseEditor` selection operations all go through it.
- `Core/SelectionMove` plans symmetric moves from `getSymmetryMaps` (the full symmetry group of a mode), moving mirrored counterparts together with the selection.
- `Painter.splitTargets` separates the cursor cell from mirrored / wrapped copies for the brush preview.
- `Core/ColorFavorites` + `UseColorFavorites` keep favourite colour pairs and a custom palette in localStorage.
- `Core/DevSnippet` builds the dev-console snippet; `Core/ImageConversion` offers `none` / `floyd-steinberg` / `ordered` dithering for brightness conversion.
- `Core/BuildEnvironment` classifies the running copy (`dev` from `import.meta.env.DEV`, `local` for a production build on localhost / LAN / file, otherwise `online`); `EnvironmentBadge` shows it in the header with the build commit and time injected through Vite `define` (`__BUILD_COMMIT__`, `__BUILD_TIME__`).
