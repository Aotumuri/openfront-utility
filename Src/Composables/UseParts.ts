// Responsibility: reactive parts shelf (named reusable clips) persisted to localStorage.
import { ref, watch } from "vue";
import { createPart, parseParts, partToClip, type Part } from "@/Core/PartLibrary";
import { clipboard, editor, grid, useClipAsBrush } from "./UseEditor";
import { extractClip } from "@/Core/Transforms";

const STORAGE_KEY = "parts-shelf";

function load(): Part[] {
  try {
    return parseParts(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

/** Parts on the shelf, newest last. */
export const parts = ref<Part[]>(load());
/** Id of the part currently used as the stamp brush, if any. */
export const activePartId = ref<string | null>(null);

watch(
  parts,
  (list) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // storage unavailable (private mode / quota): the shelf stays in memory only
    }
  },
  { deep: true },
);

function nextId(): string {
  return `part-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Registers the current selection (or, when empty, the clipboard) as a part.
 * @param name Display name; a numbered default is used when omitted.
 * @returns The new part, or null when there was nothing to register.
 */
export function registerPart(name?: string): Part | null {
  const clip = editor.selection ? extractClip(grid.value, editor.selection) : clipboard.value;
  if (!clip) return null;
  const part = createPart(nextId(), name?.trim() || `#${parts.value.length + 1}`, clip);
  parts.value.push(part);
  return part;
}

/** Uses a part as the stamp brush. */
export function usePart(part: Part): void {
  activePartId.value = part.id;
  useClipAsBrush(partToClip(part));
}

/** Renames a part. */
export function renamePart(id: string, name: string): void {
  const part = parts.value.find((p) => p.id === id);
  if (part && name.trim()) part.name = name.trim();
}

/** Removes a part from the shelf. */
export function removePart(id: string): void {
  parts.value = parts.value.filter((p) => p.id !== id);
  if (activePartId.value === id) activePartId.value = null;
}
