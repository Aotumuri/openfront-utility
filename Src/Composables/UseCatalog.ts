// Responsibility: holds the loaded cosmetics.json catalogue (paste / file / URL) with best-effort persistence.
import { ref, shallowRef } from "vue";
import { parseCosmetics, type CosmeticsCatalog } from "@/Core/Cosmetics";

const STORAGE_KEY = "cosmetics-json";

/** Currently loaded catalogue, or null. */
export const catalog = shallowRef<CosmeticsCatalog | null>(null);
/** Last load error message key (i18n), or empty. */
export const catalogError = ref("");

/**
 * Parses and activates catalogue JSON.
 * @returns true on success.
 */
export function loadCatalogText(text: string, persist = true): boolean {
  try {
    catalog.value = parseCosmetics(text);
    catalogError.value = "";
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, text);
      } catch {
        /* quota exceeded: keep in memory only */
      }
    }
    return true;
  } catch {
    catalogError.value = "gallery.errorParse";
    return false;
  }
}

/** Restores the previously loaded catalogue from storage. */
export function restoreCatalog(): void {
  const text = localStorage.getItem(STORAGE_KEY);
  if (text) loadCatalogText(text, false);
}

/** Tries to download the catalogue (may be blocked by CORS / bot protection). */
export async function fetchCatalog(url: string): Promise<boolean> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(String(response.status));
    return loadCatalogText(await response.text());
  } catch {
    catalogError.value = "gallery.errorFetch";
    return false;
  }
}
