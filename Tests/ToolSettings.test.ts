import { describe, expect, it } from "vitest";
import { hasRelevantSetting, isSettingRelevant, SIZE_SETTINGS } from "../Src/Core/ToolSettings";

describe("ToolSettings", () => {
  it("pen shows pen-only aids and pen size", () => {
    expect(isSettingRelevant("pixelPerfect", "pen")).toBe(true);
    expect(isSettingRelevant("penToggle", "pen")).toBe(true);
    expect(isSettingRelevant("penSize", "pen")).toBe(true);
    expect(isSettingRelevant("shapeFill", "pen")).toBe(false);
    expect(isSettingRelevant("circleSize", "pen")).toBe(false);
  });
  it("eraser and line share the brush size but not pen aids", () => {
    for (const tool of ["eraser", "line"] as const) {
      expect(isSettingRelevant("penSize", tool)).toBe(true);
      expect(isSettingRelevant("pixelPerfect", tool)).toBe(false);
    }
  });
  it("fill applies to rect, ellipse and circle but not star", () => {
    expect(isSettingRelevant("shapeFill", "rect")).toBe(true);
    expect(isSettingRelevant("shapeFill", "ellipse")).toBe(true);
    expect(isSettingRelevant("shapeFill", "circle")).toBe(true);
    expect(isSettingRelevant("shapeFill", "star")).toBe(false);
  });
  it("overwrite applies to stamp and selection moves", () => {
    expect(isSettingRelevant("clipOverwrite", "stamp")).toBe(true);
    expect(isSettingRelevant("clipOverwrite", "select")).toBe(true);
    expect(isSettingRelevant("clipOverwrite", "pen")).toBe(false);
  });
  it("size group is hidden for tools without a size", () => {
    expect(hasRelevantSetting(SIZE_SETTINGS, "star")).toBe(true);
    expect(hasRelevantSetting(SIZE_SETTINGS, "fill")).toBe(false);
    expect(hasRelevantSetting(SIZE_SETTINGS, "pan")).toBe(false);
  });
});
