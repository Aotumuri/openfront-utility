// Responsibility: pure helpers for the user's favourite colour pairs and custom single-colour palette.

/** A saved primary / secondary colour pair. */
export interface ColorPair {
  primary: string;
  secondary: string;
}

/** Maximum entries kept in each list. */
export const MAX_FAVORITES = 24;

const HEX = /^#[0-9a-f]{6}$/;

/** Returns `value` lower-cased when it is a #rrggbb colour, otherwise null. */
export function normalizeHex(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const lower = value.trim().toLowerCase();
  return HEX.test(lower) ? lower : null;
}

/** Adds a pair to the front of the list (newest first), dropping duplicates and keeping at most MAX_FAVORITES. */
export function addFavoritePair(list: ColorPair[], pair: ColorPair): ColorPair[] {
  const next = { primary: normalizeHex(pair.primary), secondary: normalizeHex(pair.secondary) };
  if (!next.primary || !next.secondary) return list;
  const rest = list.filter((p) => !(p.primary === next.primary && p.secondary === next.secondary));
  return [{ primary: next.primary, secondary: next.secondary }, ...rest].slice(0, MAX_FAVORITES);
}

/** Adds a single colour to the front of the palette (newest first), dropping duplicates. */
export function addPaletteColor(list: string[], color: string): string[] {
  const hex = normalizeHex(color);
  if (!hex) return list;
  return [hex, ...list.filter((c) => c !== hex)].slice(0, MAX_FAVORITES);
}

/** Parses a stored favourite-pair list, dropping invalid entries. */
export function parseFavoritePairs(raw: string | null): ColorPair[] {
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.flatMap((e) => {
      const primary = normalizeHex((e as Partial<ColorPair>)?.primary);
      const secondary = normalizeHex((e as Partial<ColorPair>)?.secondary);
      return primary && secondary ? [{ primary, secondary }] : [];
    });
  } catch {
    return [];
  }
}

/** Parses a stored colour list, dropping invalid entries. */
export function parsePaletteColors(raw: string | null): string[] {
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(data) ? data.flatMap((c) => normalizeHex(c) ?? []) : [];
  } catch {
    return [];
  }
}
