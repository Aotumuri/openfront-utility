// Responsibility: converts raster image data into a 1-bit grid (brightness, target colour or RGB rules).
import { Grid } from "./Grid";

export type ThresholdComparator = "gte" | "lte";
export type ChannelComparator = ThresholdComparator | "ignore";
/** How brightness is reduced to two tones: a hard threshold, Floyd–Steinberg error diffusion or a 4×4 ordered (Bayer) matrix. */
export type DitherMethod = "none" | "floyd-steinberg" | "ordered";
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
  /** Applied in brightness mode only. */
  dither: DitherMethod;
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
    dither: "none",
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

const BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Dithered brightness conversion: darker (or lighter, per comparator) areas get proportionally more set cells. */
function convertDithered(raster: RasterData, s: ImageConversionSettings): Grid {
  const { width, height, data } = raster;
  const grid = new Grid(width, height);
  const darkOn = s.brightness.comparator === "lte";
  const limit = darkOn ? clampByte(s.brightness.threshold) : 255 - clampByte(s.brightness.threshold);
  // tone 0 = the tone that sets a cell
  const tone = new Float32Array(width * height);
  const opaque = new Uint8Array(width * height);
  for (let i = 0; i < tone.length; i++) {
    const o = i * 4;
    const lum = 0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2];
    tone[i] = darkOn ? lum : 255 - lum;
    opaque[i] = data[o + 3] >= clampByte(s.alphaThreshold) ? 1 : 0;
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (!opaque[i]) continue;
      if (s.dither === "ordered") {
        grid.cells[i] = tone[i] + ((BAYER_4[(y % 4) * 4 + (x % 4)] + 0.5) / 16 - 0.5) * 255 <= limit ? 1 : 0;
        continue;
      }
      const old = tone[i];
      const on = old <= limit;
      grid.cells[i] = on ? 1 : 0;
      const err = old - (on ? 0 : 255);
      const spread = (dx: number, dy: number, w: number): void => {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < width && ny < height) tone[ny * width + nx] += err * w;
      };
      spread(1, 0, 7 / 16);
      spread(-1, 1, 3 / 16);
      spread(0, 1, 5 / 16);
      spread(1, 1, 1 / 16);
    }
  }
  return grid;
}

/** Converts raster pixels to a grid using the given settings. */
export function convertRasterToGrid(raster: RasterData, settings: ImageConversionSettings): Grid {
  if (settings.mode === "brightness" && settings.dither !== "none") return convertDithered(raster, settings);
  const grid = new Grid(raster.width, raster.height);
  for (let i = 0; i < raster.width * raster.height; i++) {
    const o = i * 4;
    grid.cells[i] = isActive(raster.data[o], raster.data[o + 1], raster.data[o + 2], raster.data[o + 3], settings) ? 1 : 0;
  }
  return grid;
}
