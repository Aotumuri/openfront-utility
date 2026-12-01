// Responsibility: persisted user settings (language, shortcut preset/overrides, migration prompt state).
import { reactive, watch } from "vue";
import { buildKeymap, type Keymap, type KeymapPresetId } from "@/Core/Keymap";

const KEY = { locale: "locale", preset: "keymap-preset", overrides: "keymap-overrides", legacyTool: "selected-tool", legacyDensity: "tool-density" } as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const storedPreset = localStorage.getItem(KEY.preset) as KeymapPresetId | null;
const isReturningUser = localStorage.getItem(KEY.legacyTool) !== null || localStorage.getItem(KEY.legacyDensity) !== null;

/** Persisted settings. */
export const settings = reactive({
  locale: (localStorage.getItem(KEY.locale) === "ja" ? "ja" : "en") as "en" | "ja",
  keymapPreset: (storedPreset ?? (isReturningUser ? "classic" : "new")) as KeymapPresetId,
  keymapOverrides: readJson<Partial<Keymap>>(KEY.overrides, {}),
  /** Returning user who has never chosen a layout: show the migration dialog. */
  showMigration: storedPreset === null && isReturningUser,
  showHelp: false,
  showAbout: false,
});

/** Effective keymap given preset + overrides. */
export function getKeymap(): Keymap {
  return buildKeymap(settings.keymapPreset, settings.keymapOverrides);
}

/** Chooses a preset and persists it (dismissing the migration dialog). */
export function chooseKeymapPreset(preset: KeymapPresetId): void {
  settings.keymapPreset = preset;
  settings.keymapOverrides = {};
  settings.showMigration = false;
  localStorage.setItem(KEY.preset, preset);
  localStorage.setItem(KEY.overrides, "{}");
}

watch(
  () => settings.locale,
  (v) => localStorage.setItem(KEY.locale, v),
);
watch(
  () => settings.keymapOverrides,
  (v) => localStorage.setItem(KEY.overrides, JSON.stringify(v)),
  { deep: true },
);
/** Persists the selected tool under the legacy key so the "returning user" heuristic stays valid. */
export function rememberTool(tool: string): void {
  localStorage.setItem(KEY.legacyTool, tool);
}
/** Reads the persisted tool, if any. */
export function readRememberedTool(): string | null {
  return localStorage.getItem(KEY.legacyTool);
}
