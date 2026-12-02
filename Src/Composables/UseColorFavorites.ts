// Responsibility: reactive favourite colour pairs and custom palette, persisted to localStorage.
import { ref, watch } from "vue";
import { addFavoritePair, addPaletteColor, parseFavoritePairs, parsePaletteColors, type ColorPair } from "@/Core/ColorFavorites";
import { editor } from "./UseEditor";

const PAIRS_KEY = "color-favorites";
const PALETTE_KEY = "color-palette";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function persist(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable: the lists stay in memory only
  }
}

/** Saved colour pairs, newest first. */
export const favoritePairs = ref<ColorPair[]>(parseFavoritePairs(read(PAIRS_KEY)));
/** Saved single colours, newest first. */
export const paletteColors = ref<string[]>(parsePaletteColors(read(PALETTE_KEY)));

watch(favoritePairs, (v) => persist(PAIRS_KEY, v), { deep: true });
watch(paletteColors, (v) => persist(PALETTE_KEY, v), { deep: true });

/** Saves the current primary / secondary pair as a favourite. */
export function saveCurrentPair(): void {
  favoritePairs.value = addFavoritePair(favoritePairs.value, { primary: editor.primary, secondary: editor.secondary });
}

/** Applies a saved pair to the editor. */
export function applyPair(pair: ColorPair): void {
  editor.primary = pair.primary;
  editor.secondary = pair.secondary;
}

/** Removes the saved pair at `index`. */
export function removePair(index: number): void {
  favoritePairs.value = favoritePairs.value.filter((_, i) => i !== index);
}

/** Saves a single colour in the custom palette. */
export function saveColor(color: string): void {
  paletteColors.value = addPaletteColor(paletteColors.value, color);
}

/**
 * Applies a palette colour to one of the two slots.
 * @param color #rrggbb colour.
 * @param slot Which colour to replace.
 */
export function applyColor(color: string, slot: "primary" | "secondary"): void {
  editor[slot] = color;
}

/** Removes a colour from the custom palette. */
export function removeColor(color: string): void {
  paletteColors.value = paletteColors.value.filter((c) => c !== color);
}
