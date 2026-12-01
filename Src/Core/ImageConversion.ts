// Responsibility: converts raster image data into a 1-bit grid (brightness, target colour or RGB rules).
import { Grid } from "./Grid";

export type ThresholdComparator = "gte" | "lte";
export type ChannelComparator = ThresholdComparator | "ignore";
export type ImageConversionMode = "brightness" | "target-color" | "rgb-rules";

interface ChannelRule {
  comparator: ChannelComparator;
  threshold: number;
}

/** User-tunable conversion parameters. */
export interface ImageConversionSettings {
  alphaThreshold: number;
  mode: ImageConversionMode;
  brightness: { comparator: ThresholdComparator; threshold: number };
  targetColor: { hex: string; tolerance: number; matchMode: "match" | "exclude" };
  rgbRules: { combineMode: "all" | "any"; red: ChannelRule; green: ChannelRule; blue: ChannelRule };
}

/** Raw RGBA pixels. */
export interface RasterData {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** Sensible defaults. */
export function createDefaultConversionSettings(): ImageConversionSettings {
  return {
    alphaThreshold: 128,
    mode: "brightness",
    brightness: { comparator: "lte", threshold: 128 },
    targetColor: { hex: "#000000", tolerance: 80, matchMode: "match" },
    rgbRules: { combineMode: "all", red: { comparator: "lte", threshold: 128 }, green: { comparator: "lte", threshold: 128 }, blue: { comparator: "lte", threshold: 128 } },
  };
}

const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));

function hexToRgb(hex: string) {
  const cleaned = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return { r: 0, g: 0, b: 0 };
  return { r: parseInt(cleaned.slice(0, 2), 16), g: parseInt(cleaned.slice(2, 4), 16), b: parseInt(cleaned.slice(4, 6), 16) };
}

function evaluateRule(value: number, rule: ChannelRule): boolean | null {
  if (rule.comparator === "ignore") return null;
  const t = clampByte(rule.threshold);
  return rule.comparator === "gte" ? value >= t : value <= t;
}

function isActive(r: number, g: number, b: number, a: number, s: ImageConversionSettings): boolean {
  if (a < clampByte(s.alphaThreshold)) return false;
  if (s.mode === "brightness") {
    const lum = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const t = clampByte(s.brightness.threshold);
    return s.brightness.comparator === "gte" ? lum >= t : lum <= t;
  }
  if (s.mode === "target-color") {
    const t = hexToRgb(s.targetColor.hex);
    const match = Math.sqrt((r - t.r) ** 2 + (g - t.g) ** 2 + (b - t.b) ** 2) <= Math.max(0, s.targetColor.tolerance);
    return s.targetColor.matchMode === "match" ? match : !match;
  }
  const results = [evaluateRule(r, s.rgbRules.red), evaluateRule(g, s.rgbRules.green), evaluateRule(b, s.rgbRules.blue)].filter((v): v is boolean => v !== null);
  if (results.length === 0) return false;
  return s.rgbRules.combineMode === "all" ? results.every(Boolean) : results.some(Boolean);
}

/** Converts raster pixels to a grid using the given settings. */
export function convertRasterToGrid(raster: RasterData, settings: ImageConversionSettings): Grid {
  const grid = new Grid(raster.width, raster.height);
  for (let i = 0; i < raster.width * raster.height; i++) {
    const o = i * 4;
    grid.cells[i] = isActive(raster.data[o], raster.data[o + 1], raster.data[o + 2], raster.data[o + 3], settings) ? 1 : 0;
  }
  return grid;
}
