// Responsibility: image conversion — hard threshold versus Floyd–Steinberg and ordered dithering of brightness.
import { describe, expect, it } from "vitest";
import { convertRasterToGrid, createDefaultConversionSettings, type RasterData } from "@/Core/ImageConversion";

function gray(width: number, height: number, value: number, alpha = 255): RasterData {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set([value, value, value, alpha], i * 4);
  return { width, height, data };
}

describe("convertRasterToGrid brightness", () => {
  it("uses a hard threshold by default", () => {
    expect(convertRasterToGrid(gray(4, 4, 100), createDefaultConversionSettings()).countSet()).toBe(16);
    expect(convertRasterToGrid(gray(4, 4, 200), createDefaultConversionSettings()).countSet()).toBe(0);
  });

  it.each(["floyd-steinberg", "ordered"] as const)("%s sets about half the cells for mid grey", (dither) => {
    const settings = { ...createDefaultConversionSettings(), dither };
    const set = convertRasterToGrid(gray(16, 16, 128), settings).countSet();
    expect(set).toBeGreaterThan(80);
    expect(set).toBeLessThan(176);
  });

  it.each(["floyd-steinberg", "ordered"] as const)("%s sets every cell for black and none for white", (dither) => {
    const settings = { ...createDefaultConversionSettings(), dither };
    expect(convertRasterToGrid(gray(8, 8, 0), settings).countSet()).toBe(64);
    expect(convertRasterToGrid(gray(8, 8, 255), settings).countSet()).toBe(0);
  });

  it("inverts the tone when lighter cells are set and skips transparent pixels", () => {
    const settings = { ...createDefaultConversionSettings(), dither: "floyd-steinberg" as const, brightness: { comparator: "gte" as const, threshold: 128 } };
    expect(convertRasterToGrid(gray(8, 8, 255), settings).countSet()).toBe(64);
    expect(convertRasterToGrid(gray(8, 8, 0, 0), settings).countSet()).toBe(0);
  });
});
