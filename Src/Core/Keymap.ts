// Responsibility: keyboard shortcut model — actions, presets (Classic / New), combo matching and overrides.

/** Every action that can be bound to a key. */
export const ACTIONS = ["tool.pen", "tool.eraser", "tool.line", "tool.rect", "tool.ellipse", "tool.circle", "tool.star", "tool.fill", "tool.shade", "tool.dither", "tool.stamp", "tool.select", "tool.pan", "edit.undo", "edit.redo", "edit.copy", "edit.cut", "edit.paste", "edit.delete", "edit.cancel", "transform.rotateCw", "transform.flipH", "transform.flipV", "transform.invert", "symmetry.cycle", "symmetry.off", "view.tile", "view.grid", "view.zoomIn", "view.zoomOut", "view.reset", "ui.help"] as const;

export type ActionId = (typeof ACTIONS)[number];
export type Keymap = Record<ActionId, string[]>;
export type KeymapPresetId = "classic" | "new";

const COMMON: Partial<Keymap> = {
  "edit.undo": ["mod+z"],
  "edit.redo": ["mod+shift+z", "mod+y"],
  "edit.copy": ["mod+c"],
  "edit.cut": ["mod+x"],
  "edit.paste": ["mod+v"],
  "edit.delete": ["delete", "backspace"],
  "edit.cancel": ["escape"],
  "view.zoomIn": ["=", "+"],
  "view.zoomOut": ["-"],
  "view.reset": ["0"],
  "ui.help": ["?"],
};

/** The pre-v2 layout (P L F H S C T) so existing users keep their muscle memory. */
const CLASSIC: Keymap = {
  ...COMMON,
  "tool.pen": ["p"],
  "tool.line": ["l"],
  "tool.fill": ["f"],
  "tool.shade": ["h"],
  "tool.dither": ["n"],
  "tool.star": ["s"],
  "tool.circle": ["c"],
  "tool.stamp": ["t"],
  "tool.eraser": ["e"],
  "tool.rect": ["r"],
  "tool.ellipse": ["o"],
  "tool.select": ["m"],
  "tool.pan": ["v"],
  "transform.rotateCw": ["q"],
  "transform.flipH": ["["],
  "transform.flipV": ["]"],
  "transform.invert": ["i"],
  "symmetry.cycle": ["x"],
  "symmetry.off": ["shift+x"],
  "view.tile": ["w"],
  "view.grid": ["g"],
} as Keymap;

/** New layout modelled on common pixel-art editors. */
const NEW: Keymap = {
  ...COMMON,
  "tool.pen": ["b"],
  "tool.eraser": ["e"],
  "tool.line": ["l"],
  "tool.rect": ["u"],
  "tool.ellipse": ["o"],
  "tool.circle": ["c"],
  "tool.star": ["y"],
  "tool.fill": ["g"],
  "tool.shade": ["d"],
  "tool.dither": ["n"],
  "tool.stamp": ["t"],
  "tool.select": ["m"],
  "tool.pan": ["h"],
  "transform.rotateCw": ["r"],
  "transform.flipH": ["shift+h"],
  "transform.flipV": ["shift+v"],
  "transform.invert": ["i"],
  "symmetry.cycle": ["x"],
  "symmetry.off": ["shift+x"],
  "view.tile": ["w"],
  "view.grid": ["'"],
} as Keymap;

/** Preset lookup. */
export const KEYMAP_PRESETS: Record<KeymapPresetId, Keymap> = { classic: CLASSIC, new: NEW };

/** Builds the effective keymap: preset plus per-action user overrides. */
export function buildKeymap(preset: KeymapPresetId, overrides: Partial<Keymap>): Keymap {
  return { ...KEYMAP_PRESETS[preset], ...overrides };
}

/** Normalises a keyboard event into a combo string such as `mod+shift+z`. */
export function eventToCombo(e: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey">): string {
  const key = e.key.toLowerCase();
  if (["control", "meta", "shift", "alt"].includes(key)) return "";
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push("mod");
  if (e.altKey) parts.push("alt");
  // Shift is implied by symbol keys such as "?" or "+", so only include it for letters/digits/specials.
  if (e.shiftKey && !/^[?+_{}|:"<>~!@#$%^&*()]$/.test(key)) parts.push("shift");
  parts.push(key === " " ? "space" : key);
  return parts.join("+");
}

/** Finds the action bound to a combo, if any. */
export function findAction(keymap: Keymap, combo: string): ActionId | null {
  if (!combo) return null;
  for (const action of ACTIONS) if (keymap[action]?.includes(combo)) return action;
  return null;
}

/** Combos that collide with another action in the same keymap. */
export function findConflicts(keymap: Keymap): string[] {
  const seen = new Map<string, ActionId>();
  const conflicts: string[] = [];
  for (const action of ACTIONS)
    for (const combo of keymap[action] ?? []) {
      if (seen.has(combo)) conflicts.push(combo);
      else seen.set(combo, action);
    }
  return conflicts;
}
