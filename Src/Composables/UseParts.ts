// Responsibility: reactive parts shelf (named reusable clips) persisted to localStorage.
import { ref, watch } from "vue";
import { createPart, parseParts, partToClip, type Part } from "@/Core/PartLibrary";
import { applyChange, clipboard, editor, grid, useClipAsBrush } from "./UseEditor";
import { extractClip, type Clip } from "@/Core/Transforms";
import { fillWithTiles, type TileLayout } from "@/Core/TileFill";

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

/** Id of the part used as tile B in checker layouts, if any. */
export const secondPartId = ref<string | null>(null);
/** Layout used by the tile fill. */
export const tileLayout = ref<TileLayout>("repeat");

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
  return clip ? addPart(clip, name) : null;
}

/** Adds a clip to the shelf as a new part and returns it. */
export function addPart(clip: Clip, name?: string): Part {
  const part = createPart(nextId(), name?.trim() || `#${parts.value.length + 1}`, clip);
  parts.value.push(part);
  return part;
}

/** Replaces the cells (and size) of an existing part, keeping its id and shelf position. */
export function updatePartCells(id: string, clip: Clip, name?: string): Part | null {
  const index = parts.value.findIndex((p) => p.id === id);
  if (index < 0) return null;
  const next = createPart(id, name?.trim() || parts.value[index].name, clip);
  parts.value[index] = next;
  return next;
}

/** Uses a part as the stamp brush. */
export function usePart(part: Part): void {
  activePartId.value = part.id;
  useClipAsBrush(partToClip(part));
}

/** Stops stamping: the active part is released and the pen is selected again. */
export function stopPlacing(): void {
  activePartId.value = null;
  if (editor.tool === "stamp") editor.tool = "pen";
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
  if (secondPartId.value === id) secondPartId.value = null;
}

/** Toggles a part as tile B for the checker layout. */
export function toggleSecondPart(id: string): void {
  secondPartId.value = secondPartId.value === id ? null : id;
}

/**
 * Fills the whole canvas with the active part (tile A) using the chosen layout.
 * @returns False when no part is active.
 */
export function fillCanvasWithParts(): boolean {
  const a = parts.value.find((p) => p.id === activePartId.value);
  if (!a) return false;
  const bPart = parts.value.find((p) => p.id === secondPartId.value);
  applyChange((g) => fillWithTiles(g, partToClip(a), bPart ? partToClip(bPart) : null, tileLayout.value));
  return true;
}
