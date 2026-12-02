// Responsibility: part editing mode — swaps the editor document for a part and writes it back to the shared parts shelf.
import { reactive } from "vue";
import { Grid } from "@/Core/Grid";
import { gridToClip, partToClip, partToGrid, type Part } from "@/Core/PartLibrary";
import { activePartId, addPart, parts, updatePartCells } from "./UseParts";
import { captureSession, clipboard, editor, grid, restoreSession, startDocument, type EditorSession } from "./UseEditor";

/** Canvas size of a part created from scratch. */
export const NEW_PART_SIZE = 16;

/** State of the running part editing session (meaningful only while `editor.partMode`). */
export const partEdit = reactive({
  /** Id of the part being updated, or null for a part that does not exist on the shelf yet. */
  partId: null as string | null,
  /** Name the part will be saved under. */
  name: "",
});

let stashed: EditorSession | null = null;

function enter(initial: Grid, partId: string | null, name: string): void {
  if (editor.partMode || editor.scratchMode) return;
  stashed = captureSession();
  partEdit.partId = partId;
  partEdit.name = name;
  editor.partMode = true;
  editor.sideTab = "draw";
  startDocument(initial);
  editor.fitTick++;
}

/**
 * Starts editing an existing part on the full canvas.
 * @returns False when the part does not exist or a part is already being edited.
 */
export function editPart(id: string): boolean {
  const part = parts.value.find((p) => p.id === id);
  if (!part || editor.partMode || editor.scratchMode) return false;
  enter(partToGrid(part), part.id, part.name);
  return true;
}

/**
 * Starts a new, empty part.
 * @param width Canvas width in cells.
 * @param height Canvas height in cells.
 */
export function startNewPart(width = NEW_PART_SIZE, height = NEW_PART_SIZE): void {
  enter(new Grid(width, height), null, "");
}

function leave(): void {
  if (!stashed) return;
  restoreSession(stashed);
  stashed = null;
  editor.partMode = false;
  partEdit.partId = null;
  partEdit.name = "";
  editor.fitTick++;
}

/**
 * Writes the edited canvas to the shelf and leaves the mode.
 * @param asNew Save as a new part even when an existing one is being edited.
 * @returns The saved part, or null when the canvas is empty (nothing is changed then).
 */
export function finishPartEdit(asNew = false): Part | null {
  if (!editor.partMode) return null;
  const clip = gridToClip(grid.value);
  if (!clip.cells.some((c) => c)) return null;
  const existing = partEdit.partId && !asNew ? updatePartCells(partEdit.partId, clip, partEdit.name) : null;
  const saved = existing ?? addPart(clip, partEdit.name);
  leave();
  // keep the stamp brush in sync when the edited part is the active one
  if (activePartId.value === saved.id) clipboard.value = partToClip(saved);
  return saved;
}

/** Leaves the mode without saving; the previous pattern comes back untouched. */
export function cancelPartEdit(): void {
  leave();
}
