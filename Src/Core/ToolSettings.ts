// Responsibility: decides which tool-specific settings are relevant to (and shown for) each toolbar tool.
import type { StrokeTool } from "./Stroke";

/** A setting in the Draw tab whose visibility depends on the active tool. */
export type ToolSetting = "pixelPerfect" | "penToggle" | "shapeFill" | "clipOverwrite" | "penSize" | "circleSize" | "starSize";

/** Every toolbar tool id (mirrors `ToolId` in UseEditor without depending on the UI layer). */
export type ToolSettingsTool = StrokeTool | "select" | "pan";

/** Tools that read each setting, derived from how StrokeSession and selection moves consume them. */
const SETTING_TOOLS: Record<ToolSetting, readonly ToolSettingsTool[]> = {
  pixelPerfect: ["pen"],
  penToggle: ["pen"],
  shapeFill: ["rect", "ellipse", "circle"],
  clipOverwrite: ["stamp", "select"],
  penSize: ["pen", "eraser", "line", "dither"],
  circleSize: ["circle"],
  starSize: ["star"],
};

/** Settings grouped under the "Sizes" heading of the Draw tab. */
export const SIZE_SETTINGS: readonly ToolSetting[] = ["penSize", "circleSize", "starSize"];

/**
 * Tells whether `setting` affects `tool`.
 *
 * @param setting - The tool-specific setting.
 * @param tool - The active toolbar tool.
 * @returns True when the setting should be shown for the tool.
 */
export function isSettingRelevant(setting: ToolSetting, tool: ToolSettingsTool): boolean {
  return SETTING_TOOLS[setting].includes(tool);
}

/**
 * Tells whether any of `settings` affects `tool`.
 *
 * @param settings - The settings of one Draw tab group.
 * @param tool - The active toolbar tool.
 * @returns True when at least one setting should be shown, i.e. the group is worth rendering.
 */
export function hasRelevantSetting(settings: readonly ToolSetting[], tool: ToolSettingsTool): boolean {
  return settings.some((s) => isSettingRelevant(s, tool));
}
