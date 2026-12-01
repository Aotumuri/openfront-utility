// Responsibility: typed parsing of OpenFront's cosmetics.json (patterns + colour palettes).
import { tryDecodePattern } from "./PatternCodec";

/** A named two-colour palette. */
export interface PaletteEntry {
  name: string;
  primaryColor: string;
  secondaryColor: string;
}

/** A reference from a pattern to a palette. */
export interface PatternPaletteRef {
  name: string;
  isArchived: boolean;
}

/** One pattern from the shop catalogue. */
export interface CosmeticPattern {
  id: string;
  name: string;
  pattern: string;
  description: string;
  artist: string;
  rarity: string;
  priceHard: number | null;
  colorPalettes: PatternPaletteRef[];
}

/** Parsed catalogue. */
export interface CosmeticsCatalog {
  patterns: CosmeticPattern[];
  palettes: Record<string, PaletteEntry>;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/**
 * Parses cosmetics.json text.
 * Patterns whose Base64 cannot be decoded are skipped.
 * @throws Error when the JSON is invalid or has no `patterns` object.
 */
export function parseCosmetics(text: string): CosmeticsCatalog {
  const root: unknown = JSON.parse(text);
  if (!isRecord(root) || !isRecord(root.patterns)) throw new Error("No patterns object");
  const palettes: Record<string, PaletteEntry> = {};
  if (isRecord(root.colorPalettes)) {
    for (const [key, value] of Object.entries(root.colorPalettes)) {
      if (isRecord(value) && typeof value.primaryColor === "string" && typeof value.secondaryColor === "string") palettes[key] = { name: String(value.name ?? key), primaryColor: value.primaryColor, secondaryColor: value.secondaryColor };
    }
  }
  const patterns: CosmeticPattern[] = [];
  for (const [id, value] of Object.entries(root.patterns)) {
    if (!isRecord(value) || typeof value.pattern !== "string" || !tryDecodePattern(value.pattern)) continue;
    const refs = Array.isArray(value.colorPalettes) ? value.colorPalettes.filter(isRecord).map((p) => ({ name: String(p.name), isArchived: p.isArchived === true })) : [];
    patterns.push({
      id,
      name: String(value.name ?? id),
      pattern: value.pattern,
      description: typeof value.description === "string" ? value.description : "",
      artist: typeof value.artist === "string" ? value.artist : "",
      rarity: typeof value.rarity === "string" ? value.rarity : "common",
      priceHard: typeof value.priceHard === "number" ? value.priceHard : null,
      colorPalettes: refs,
    });
  }
  return { patterns, palettes };
}

/** Palettes of a pattern that exist in the catalogue, non-archived first. */
export function getPatternPalettes(pattern: CosmeticPattern, catalog: CosmeticsCatalog): PaletteEntry[] {
  return [...pattern.colorPalettes]
    .sort((a, b) => Number(a.isArchived) - Number(b.isArchived))
    .map((ref) => catalog.palettes[ref.name])
    .filter((p): p is PaletteEntry => Boolean(p));
}
