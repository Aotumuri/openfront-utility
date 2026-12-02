// Responsibility: ask for confirmation before an action replaces editor work that would otherwise be lost.
import { shallowRef, type ShallowRef } from "vue";

/** An overwrite waiting for the user's answer. */
export interface PendingOverwrite {
  /** Runs the overwrite. */
  proceed: () => void;
  /** Runs when the user keeps the current work instead. */
  cancel?: () => void;
}

/** Confirmation gate shared by every action that replaces the current pattern. */
export interface OverwriteGuard {
  /** The overwrite awaiting confirmation, or null when none is pending. */
  pending: ShallowRef<PendingOverwrite | null>;
  /**
   * Runs `proceed` immediately when nothing would be lost; otherwise holds it until accepted or rejected.
   * @param proceed The overwrite to run.
   * @param cancel Runs instead when the user declines.
   */
  request: (proceed: () => void, cancel?: () => void) => void;
  /** Runs the pending overwrite. */
  accept: () => void;
  /** Drops the pending overwrite and runs its cancel callback. */
  reject: () => void;
}

/**
 * Creates an overwrite guard.
 * @param isDirty Returns true when the current work would be lost by an overwrite.
 */
export function createOverwriteGuard(isDirty: () => boolean): OverwriteGuard {
  const pending = shallowRef<PendingOverwrite | null>(null);

  function request(proceed: () => void, cancel?: () => void): void {
    // a newer request supersedes an unanswered one
    pending.value?.cancel?.();
    pending.value = null;
    if (isDirty()) pending.value = { proceed, cancel };
    else proceed();
  }
  function accept(): void {
    const p = pending.value;
    pending.value = null;
    p?.proceed();
  }
  function reject(): void {
    const p = pending.value;
    pending.value = null;
    p?.cancel?.();
  }

  return { pending, request, accept, reject };
}
