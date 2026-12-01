import { describe, expect, it } from "vitest";
import { KEYMAP_PRESETS, eventToCombo, findAction, findConflicts } from "../Src/Core/Keymap";

describe("Keymap", () => {
  it("presets have no conflicting combos", () => {
    expect(findConflicts(KEYMAP_PRESETS.classic)).toEqual([]);
    expect(findConflicts(KEYMAP_PRESETS.new)).toEqual([]);
  });
  it("classic keeps legacy tool keys", () => {
    const k = KEYMAP_PRESETS.classic;
    expect(findAction(k, "p")).toBe("tool.pen");
    expect(findAction(k, "h")).toBe("tool.shade");
    expect(findAction(k, "t")).toBe("tool.stamp");
  });
  it("normalises events", () => {
    expect(eventToCombo({ key: "Z", ctrlKey: true, metaKey: false, shiftKey: true, altKey: false })).toBe("mod+shift+z");
    expect(eventToCombo({ key: "?", ctrlKey: false, metaKey: false, shiftKey: true, altKey: false })).toBe("?");
  });
});
