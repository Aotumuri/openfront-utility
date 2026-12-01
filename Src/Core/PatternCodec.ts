// Responsibility: OpenFront pattern Base64 (URL-safe) encoding and decoding.
import { Grid } from "./Grid";

/** Largest tile width / height / scale representable in the header. */
export const LIMITS = { minSize: 2, maxWidth: 129, maxHeight: 65, maxScale: 7 } as const;

/** A decoded pattern: its tile grid and pixel-scale exponent (display scale = 2^scale). */
export interface PatternData {
  grid: Grid;
  scale: number;
}

/**
 * Encodes a grid into the OpenFront pattern string.
 * @param grid Tile grid (2..129 x 2..65).
 * @param scale Scale exponent 0..7.
 */
export function encodePattern(grid: Grid, scale: number): string {
  const { width, height } = grid;
  const wBin = width - LIMITS.minSize;
  const hBin = height - LIMITS.minSize;
  if (scale < 0 || scale > LIMITS.maxScale) throw new Error(`Invalid scale: ${scale}`);
  if (wBin < 0 || wBin > 0x7f) throw new Error(`Invalid width: ${width}`);
  if (hBin < 0 || hBin > 0x3f) throw new Error(`Invalid height: ${height}`);
  const dataBytes = Math.ceil((width * height) / 8);
  const bytes = new Uint8Array(3 + dataBytes);
  bytes[0] = 0;
  bytes[1] = (scale & 0x7) | ((wBin & 0x1f) << 3);
  bytes[2] = ((wBin & 0x60) >> 5) | ((hBin & 0x3f) << 2);
  for (let i = 0; i < width * height; i++) if (grid.cells[i]) bytes[3 + (i >> 3)] |= 1 << (i & 7);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Decodes an OpenFront pattern string.
 * @throws Error when the string is malformed.
 */
export function decodePattern(text: string): PatternData {
  const cleaned = text.trim().replace(/-/g, "+").replace(/_/g, "/");
  let binary: string;
  try {
    binary = atob(cleaned + "=".repeat((4 - (cleaned.length % 4)) % 4));
  } catch {
    throw new Error("Invalid Base64");
  }
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  if (bytes.length < 3) throw new Error("Pattern too short");
  if (bytes[0] !== 0) throw new Error(`Unsupported version: ${bytes[0]}`);
  const scale = bytes[1] & 0x7;
  const width = ((bytes[1] >> 3) | ((bytes[2] & 0x3) << 5)) + LIMITS.minSize;
  const height = (bytes[2] >> 2) + LIMITS.minSize;
  if (bytes.length < 3 + Math.ceil((width * height) / 8)) throw new Error("Pattern data truncated");
  const grid = new Grid(width, height);
  for (let i = 0; i < width * height; i++) grid.cells[i] = (bytes[3 + (i >> 3)] >> (i & 7)) & 1;
  return { grid, scale };
}

/** Tries to decode and returns null on failure. */
export function tryDecodePattern(text: string): PatternData | null {
  try {
    return decodePattern(text);
  } catch {
    return null;
  }
}
