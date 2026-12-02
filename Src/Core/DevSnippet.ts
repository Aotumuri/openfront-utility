// Responsibility: builds the browser-console snippet that makes OpenFront's dev build use a pattern (localStorage dev-* keys).

/** localStorage keys read by the OpenFront dev build for a locally supplied pattern. */
export const DEV_STORAGE_KEYS = { pattern: "dev-pattern", primary: "dev-primary", secondary: "dev-secondary" } as const;

/**
 * Returns console code that stores the pattern and its colours for the dev build.
 * @param code Base64 pattern string.
 * @param primary Primary colour as #rrggbb.
 * @param secondary Secondary colour as #rrggbb.
 */
export function buildDevSnippet(code: string, primary: string, secondary: string): string {
  const set = (key: string, value: string) => `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(value)});`;
  return [set(DEV_STORAGE_KEYS.pattern, code), set(DEV_STORAGE_KEYS.primary, primary), set(DEV_STORAGE_KEYS.secondary, secondary)].join("\n");
}
