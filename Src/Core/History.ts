// Responsibility: snapshot-based undo / redo stack for grids.
import type { Grid } from "./Grid";

/** Bounded undo/redo history of grid snapshots. */
export class History {
  private undoStack: Grid[] = [];
  private redoStack: Grid[] = [];

  /** @param limit Maximum number of undo steps retained. */
  constructor(private readonly limit = 200) {}

  /** Records the state *before* a change. Clears the redo stack. */
  record(before: Grid): void {
    this.undoStack.push(before.clone());
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    this.redoStack = [];
  }

  /** True when an undo step exists. */
  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  /** True when a redo step exists. */
  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  /** Pops the previous state, pushing `current` to the redo stack. */
  undo(current: Grid): Grid | null {
    const previous = this.undoStack.pop();
    if (!previous) return null;
    this.redoStack.push(current.clone());
    return previous;
  }

  /** Pops the next state, pushing `current` to the undo stack. */
  redo(current: Grid): Grid | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(current.clone());
    return next;
  }

  /** Forgets all history. */
  reset(): void {
    this.undoStack = [];
    this.redoStack = [];
  }
}
