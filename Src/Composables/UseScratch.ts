// Responsibility: scratch canvas — a throw-away copy of the pattern for test drawing while the main pattern stays untouched.
import { captureSession, editor, grid, replaceGrid, restoreSession, startDocument, type EditorSession } from "./UseEditor";

let stashed: EditorSession | null = null;

/**
 * Starts a scratch session on a copy of the current pattern.
 * @returns False when a scratch or part session is already running.
 */
export function startScratch(): boolean {
  if (editor.scratchMode || editor.partMode) return false;
  stashed = captureSession();
  editor.scratchMode = true;
  startDocument(grid.value.clone());
  return true;
}

function leave(): EditorSession | null {
  const session = stashed;
  if (!session) return null;
  stashed = null;
  editor.scratchMode = false;
  restoreSession(session);
  return session;
}

/** Leaves the scratch canvas and drops everything drawn on it. */
export function discardScratch(): void {
  leave();
}

/** Leaves the scratch canvas and replaces the main pattern with it (as one undo step). */
export function adoptScratch(): void {
  if (!stashed) return;
  const scratch = grid.value.clone();
  leave();
  replaceGrid(scratch);
}
