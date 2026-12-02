// Responsibility: global reactive editor store (grid, tool settings, view state, history, URL hash sync).
import { computed, reactive, shallowRef, watch } from "vue";
import { Grid, type Point, type Rect } from "@/Core/Grid";
import { clearSelection, cropGrid, extractSelection, flipMask, isSelected, lassoToSelection, type MaskedSelection } from "@/Core/Selection";
import { History } from "@/Core/History";
import { LIMITS, decodePattern, encodePattern, tryDecodePattern } from "@/Core/PatternCodec";
import { Clip, clearRect, extractClip, flipClip, flipGrid, invertGrid, makeRect, rotateClip, rotateGrid, shiftGrid, stampClip } from "@/Core/Transforms";
import { planSymmetricMove } from "@/Core/SelectionMove";
import { isModeAvailable, SYMMETRY_MODES, type SymmetryMode } from "@/Core/Symmetry";
import { DITHER_PRESETS, cloneDitherPattern, parseDitherPattern, type DitherPattern } from "@/Core/Dither";
import { MAX_PART_EDGE } from "@/Core/PartLibrary";
import type { StrokeTool } from "@/Core/Stroke";

/** All tools selectable in the toolbar. */
export type ToolId = StrokeTool | "select" | "pan";

const DEFAULT_PRIMARY = "#ffffff";
const DEFAULT_SECONDARY = "#000000";

/** Reactive editor state shared by every component. */
export const editor = reactive({
  tool: "pen" as ToolId,
  penSize: 1,
  starSize: 4,
  circleSize: 5,
  shapeFill: false,
  pixelPerfect: true,
  penToggle: true,
  symmetry: "none" as SymmetryMode,
  tileMode: false,
  scale: 1,
  primary: DEFAULT_PRIMARY,
  secondary: DEFAULT_SECONDARY,
  showGrid: true,
  showGuides: true,
  zoom: 16,
  panX: 0,
  panY: 0,
  sideTab: "draw" as "draw" | "parts" | "preview" | "gallery" | "projects" | "output",
  /** Increments to ask the canvas to re-fit the view. */
  fitTick: 0,
  selection: null as Rect | null,
  /** Per-cell mask (row-major over `selection`) of a lasso selection; null for a plain rectangle. */
  selectionMask: null as Uint8Array | null,
  /** How the select tool draws a selection. */
  selectShape: "rect" as "rect" | "lasso",
  clipOverwrite: false,
  stampSpacing: 1,
  randomOrient: false,
  /** Mask painted by the dither tool (persisted). */
  ditherPattern: loadDitherPattern(),
  /** Increments whenever grid content changes so watchers/computed re-run. */
  revision: 0,
  canUndo: false,
  canRedo: false,
  /** True while a part (not a pattern) is being edited; pattern-only features are unavailable. */
  partMode: false,
  /** True while a throw-away scratch copy is edited; the main pattern is kept aside untouched. */
  scratchMode: false,
});

const DITHER_KEY = "dither-pattern";

/** Reads the saved dither pattern, falling back to a checkerboard. */
function loadDitherPattern(): DitherPattern {
  try {
    const parsed = parseDitherPattern(JSON.parse(localStorage.getItem(DITHER_KEY) ?? "null"));
    if (parsed) return parsed;
  } catch {
    // unreadable storage: use the default
  }
  return cloneDitherPattern(DITHER_PRESETS.checker);
}

/** Replaces the dither pattern and persists it. */
export function setDitherPattern(pattern: DitherPattern): void {
  editor.ditherPattern = pattern;
  try {
    localStorage.setItem(DITHER_KEY, JSON.stringify(pattern));
  } catch {
    // storage unavailable: keep the in-memory pattern only
  }
}

/** Current grid (replaced on resize / rotate; mutated in place while drawing). */
export const grid = shallowRef<Grid>(createDefaultGrid());
/** Copied/selected cells used by the stamp tool and paste. */
export const clipboard = shallowRef<Clip | null>(null);
let history = new History();

function createDefaultGrid(): Grid {
  return new Grid(66, 10);
}

/** Marks the grid as changed and refreshes undo/redo flags. */
export function touch(): void {
  editor.revision++;
  editor.canUndo = history.canUndo;
  editor.canRedo = history.canRedo;
}

/** Runs `fn` on the grid and records an undo step when something changed. */
export function applyChange(fn: (g: Grid) => void): void {
  const before = grid.value.clone();
  fn(grid.value);
  if (!before.equals(grid.value)) history.record(before);
  touch();
}

/** Replaces the whole grid (resize, rotate…), recording history. */
export function replaceGrid(next: Grid, record = true): void {
  if (record) history.record(grid.value);
  grid.value = next;
  if (editor.selection) editor.selection = null;
  touch();
}

/** Records a finished stroke whose "before" snapshot was captured by the session. */
export function recordStroke(before: Grid): void {
  history.record(before);
  touch();
}

/** Undoes the last change. */
export function undo(): void {
  const prev = history.undo(grid.value);
  if (prev) {
    grid.value = prev;
    editor.selection = null;
    touch();
  }
}

/** Redoes the last undone change. */
export function redo(): void {
  const next = history.redo(grid.value);
  if (next) {
    grid.value = next;
    editor.selection = null;
    touch();
  }
}

/** Everything a part-editing session replaces and later gives back. */
export interface EditorSession {
  grid: Grid;
  history: History;
  clipboard: Clip | null;
  scale: number;
  selection: Rect | null;
}

/** Captures the current document state so another document can be edited meanwhile. */
export function captureSession(): EditorSession {
  return { grid: grid.value, history: history, clipboard: clipboard.value, scale: editor.scale, selection: editor.selection };
}

/** Puts a captured document state back, including its undo history. */
export function restoreSession(session: EditorSession): void {
  grid.value = session.grid;
  history = session.history;
  clipboard.value = session.clipboard;
  editor.scale = session.scale;
  editor.selection = session.selection;
  touch();
}

/** Starts a fresh document (own undo history) holding `next`. */
export function startDocument(next: Grid): void {
  history = new History();
  grid.value = next;
  editor.selection = null;
  touch();
}

/** Largest canvas edges allowed in the current mode (parts may be larger than a pattern's height limit). */
export function getSizeLimits(): { maxWidth: number; maxHeight: number } {
  return editor.partMode ? { maxWidth: MAX_PART_EDGE, maxHeight: MAX_PART_EDGE } : { maxWidth: LIMITS.maxWidth, maxHeight: LIMITS.maxHeight };
}

/** Resizes the grid, clamped to the limits of the current mode. */
export function resizeGrid(width: number, height: number): void {
  const limits = getSizeLimits();
  const w = Math.min(limits.maxWidth, Math.max(LIMITS.minSize, Math.round(width) || LIMITS.minSize));
  const h = Math.min(limits.maxHeight, Math.max(LIMITS.minSize, Math.round(height) || LIMITS.minSize));
  if (w === grid.value.width && h === grid.value.height) return;
  replaceGrid(grid.value.resized(w, h));
}

/** Clears the canvas. */
export function clearGrid(): void {
  applyChange((g) => g.clear());
}

/** Rotates the whole grid 90 degrees (if the result stays within limits). */
export function rotateAll(clockwise = true): void {
  const rotated = rotateGrid(grid.value, clockwise);
  const limits = getSizeLimits();
  if (rotated.width <= limits.maxWidth && rotated.height <= limits.maxHeight) replaceGrid(rotated);
}

/** The active selection with its lasso mask (when the mask still fits), or null without a selection. */
export function getSelection(): MaskedSelection | null {
  const rect = editor.selection;
  if (!rect) return null;
  const mask = editor.selectionMask && editor.selectionMask.length === rect.w * rect.h ? editor.selectionMask : null;
  return { rect, mask };
}

/** Copies the active selection's cells (lasso-aware) into a clip, or null without a selection. */
export function getSelectionClip(): Clip | null {
  const sel = getSelection();
  return sel ? extractSelection(grid.value, sel) : null;
}

/** Flips the grid or the active selection. */
export function flip(horizontal: boolean): void {
  const sel = getSelection();
  if (!sel) return replaceGrid(flipGrid(grid.value, horizontal));
  applyChange((g) => {
    const flipped = flipClip(extractSelection(g, sel), horizontal);
    clearSelection(g, sel);
    stampClip(g, flipped, sel.rect.x, sel.rect.y, false);
  });
  if (sel.mask) editor.selectionMask = flipMask(sel.mask, sel.rect.w, sel.rect.h, horizontal);
}

/** Rotates the active selection (square-ish areas rotate in place) or the whole grid. */
export function rotateSelectionOrAll(clockwise = true): void {
  const sel = getSelection();
  if (!sel) return rotateAll(clockwise);
  const rect = sel.rect;
  applyChange((g) => {
    const rotated = rotateClip(extractSelection(g, sel), clockwise);
    clearSelection(g, sel);
    stampClip(g, rotated, rect.x + Math.floor((rect.w - rotated.width) / 2), rect.y + Math.floor((rect.h - rotated.height) / 2), false);
  });
  editor.selection = null;
  editor.selectionMask = null;
}

/** Inverts the grid or the active selection. */
export function invert(): void {
  const sel = getSelection();
  if (!sel) return replaceGrid(invertGrid(grid.value));
  applyChange((g) => {
    for (let y = 0; y < sel.rect.h; y++) for (let x = 0; x < sel.rect.w; x++) if (isSelected(sel, x, y)) g.set(sel.rect.x + x, sel.rect.y + y, !g.get(sel.rect.x + x, sel.rect.y + y));
  });
}

/** Shifts the grid (wrap-around) or moves the selection contents (with mirrored counterparts under symmetry). */
export function shift(dx: number, dy: number): void {
  const sel = getSelection();
  if (!sel) return replaceGrid(shiftGrid(grid.value, dx, dy));
  const rect = sel.rect;
  // a lasso moves alone: its counterparts' shapes are unknown
  const steps = sel.mask ? [{ rect, dx, dy }] : planSymmetricMove(editor.symmetry, rect, dx, dy, grid.value.width, grid.value.height);
  applyChange((g) => {
    // extract and clear everything first so counterparts cannot overwrite each other's source cells
    const clips = steps.map((s, i) => (i === 0 ? extractSelection(g, sel) : extractClip(g, s.rect)));
    steps.forEach((s, i) => (i === 0 ? clearSelection(g, sel) : clearRect(g, s.rect)));
    steps.forEach((s, i) => stampClip(g, clips[i], s.rect.x + s.dx, s.rect.y + s.dy, editor.clipOverwrite && !sel.mask));
  });
  editor.selection = makeRect(rect.x + dx, rect.y + dy, rect.x + dx + rect.w - 1, rect.y + dy + rect.h - 1, grid.value);
}

/** Copies the selection to the clipboard. */
export function copySelection(): boolean {
  const clip = getSelectionClip();
  if (!clip) return false;
  clipboard.value = clip;
  return true;
}

/** Cuts the selection. */
export function cutSelection(): void {
  const sel = getSelection();
  if (!sel || !copySelection()) return;
  applyChange((g) => clearSelection(g, sel));
}

/** Clears the selection contents. */
export function deleteSelection(): void {
  const sel = getSelection();
  if (sel) applyChange((g) => clearSelection(g, sel));
}

/** Crops the canvas to the active selection's bounds (cells outside a lasso are cleared). */
export function cropToSelection(): boolean {
  const sel = getSelection();
  if (!sel) return false;
  replaceGrid(cropGrid(grid.value, sel));
  editor.selectionMask = null;
  return true;
}

/** Selects the area enclosed by a lasso path. */
export function selectLasso(path: Point[]): void {
  const sel = lassoToSelection(path, grid.value);
  editor.selection = sel ? sel.rect : null;
  editor.selectionMask = sel ? sel.mask : null;
}

/** Activates the stamp tool with the clipboard as brush. */
export function pasteClipboard(): void {
  if (clipboard.value) editor.tool = "stamp";
}

/** Flips the clipboard brush (mirror paste). */
export function flipClipboard(horizontal: boolean): void {
  if (clipboard.value) clipboard.value = flipClip(clipboard.value, horizontal);
}

/** Rotates the clipboard brush by 90 degrees clockwise. */
export function rotateClipboard(): void {
  if (clipboard.value) clipboard.value = rotateClip(clipboard.value, true);
}

/** Uses `clip` as the stamp brush and activates the stamp tool. */
export function useClipAsBrush(clip: Clip): void {
  clipboard.value = clip;
  editor.tool = "stamp";
}

/** Cycles through the symmetry modes available for the current grid. */
export function cycleSymmetry(): void {
  const available = SYMMETRY_MODES.filter((m) => isModeAvailable(m, grid.value.width, grid.value.height));
  editor.symmetry = available[(available.indexOf(editor.symmetry) + 1) % available.length] ?? "none";
}

/** Current pattern as an OpenFront Base64 string. */
export const code = computed(() => {
  void editor.revision;
  if (editor.partMode) return "";
  return encodePattern(grid.value, editor.scale);
});

/** Loads a pattern string (and optional palette) into the editor. */
export function loadCode(text: string, palette?: { primary: string; secondary: string }): boolean {
  const data = tryDecodePattern(text);
  if (!data) return false;
  history.reset();
  grid.value = data.grid;
  editor.scale = data.scale;
  editor.selection = null;
  if (palette) {
    editor.primary = palette.primary;
    editor.secondary = palette.secondary;
  }
  touch();
  return true;
}

/** Returns true when the URL hash holds a decodable pattern code. */
export function isLoadableHash(hash: string): boolean {
  const codePart = hash.replace(/^#/, "").split("?")[0];
  return codePart !== "" && tryDecodePattern(codePart) !== null;
}

/** Applies URL hash `#<code>?primary=&secondary=&preview=1` (legacy-compatible). Returns true when something was loaded. */
export function loadFromHash(hash: string): boolean {
  const raw = hash.replace(/^#/, "");
  if (!raw) return false;
  const [codePart, query = ""] = raw.split("?");
  const params = new URLSearchParams(query);
  const colour = (v: string | null) => (v && /^#?[0-9a-f]{6}$/i.test(v) ? (v.startsWith("#") ? v : `#${v}`) : null);
  const primary = colour(params.get("primary") ?? params.get("p"));
  const secondary = colour(params.get("secondary") ?? params.get("s"));
  if (params.get("preview") === "1") editor.sideTab = "preview";
  try {
    decodePattern(codePart);
  } catch {
    return false;
  }
  return loadCode(codePart, primary && secondary ? { primary, secondary } : undefined);
}

/** Builds the shareable link for the current pattern. */
export function buildShareLink(preview = false): string {
  const params = new URLSearchParams({ primary: editor.primary, secondary: editor.secondary });
  if (preview) params.set("preview", "1");
  return `${location.origin}${location.pathname}#${code.value}?${params.toString()}`;
}

/** Keeps the URL hash in sync with the pattern (debounced). */
export function startHashSync(): void {
  let timer: number | undefined;
  watch([code, () => editor.primary, () => editor.secondary], () => {
    window.clearTimeout(timer);
    if (editor.partMode || editor.scratchMode) return;
    timer = window.setTimeout(() => replaceUrl(buildShareLink().slice(location.origin.length)), 250);
  });
}

function replaceUrl(url: string): void {
  window.history.replaceState(null, "", url);
}
