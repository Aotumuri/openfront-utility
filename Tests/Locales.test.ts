// Responsibility: guards the i18n files — both locales stay in sync and every key used by the UI resolves.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ACTIONS } from "@/Core/Keymap";
import en from "@/Locales/En.json";
import ja from "@/Locales/Ja.json";

type Tree = { [key: string]: string | Tree };

/** Flattens a nested message tree into dotted leaf paths. */
function collectLeafPaths(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) => (typeof value === "string" ? [prefix + key] : collectLeafPaths(value, `${prefix}${key}.`)));
}

/** Lists every dotted key found anywhere in the tree (including non-leaf object keys). */
function collectKeyNames(tree: Tree): string[] {
  return Object.entries(tree).flatMap(([key, value]) => [key, ...(typeof value === "string" ? [] : collectKeyNames(value))]);
}

/** Resolves a dotted path with nested lookup, exactly like vue-i18n does. */
function resolve(tree: Tree, path: string): string | Tree | undefined {
  let node: string | Tree | undefined = tree;
  for (const part of path.split(".")) {
    if (typeof node !== "object") return undefined;
    node = node[part];
  }
  return node;
}

/** Recursively lists source files under a directory. */
function listSourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === "Locales" || name === "Data" ? [] : listSourceFiles(full);
    return /\.(vue|ts)$/.test(name) ? [full] : [];
  });
}

/** Extracts the keys of literal `t("...")` / `$t("...")` calls. */
function collectUsedKeys(): Map<string, string> {
  const used = new Map<string, string>();
  const pattern = /(?<![\w.])\$?t\(\s*(["'])([A-Za-z][\w.]*)\1\s*[,)]/g;
  for (const file of listSourceFiles("Src")) {
    for (const match of readFileSync(file, "utf8").matchAll(pattern)) used.set(match[2], file);
  }
  return used;
}

describe("Locales", () => {
  const enPaths = collectLeafPaths(en as Tree);
  const jaPaths = collectLeafPaths(ja as Tree);

  it("En and Ja define exactly the same keys", () => {
    expect(
      jaPaths.filter((p) => !enPaths.includes(p)),
      "only in Ja",
    ).toEqual([]);
    expect(
      enPaths.filter((p) => !jaPaths.includes(p)),
      "only in En",
    ).toEqual([]);
  });

  it("uses nested objects, never dotted key names", () => {
    for (const tree of [en, ja] as Tree[]) expect(collectKeyNames(tree).filter((k) => k.includes("."))).toEqual([]);
  });

  it("has no empty messages", () => {
    for (const tree of [en, ja] as Tree[]) for (const path of collectLeafPaths(tree)) expect(resolve(tree, path), path).not.toBe("");
  });

  it("has an action label for every keymap action in both locales", () => {
    for (const tree of [en, ja] as Tree[]) for (const action of ACTIONS) expect(typeof resolve(tree, `actions.${action}`), `actions.${action}`).toBe("string");
  });

  it("resolves every literal t() key used in the source in both locales", () => {
    const used = collectUsedKeys();
    expect(used.size).toBeGreaterThan(50);
    for (const [key, file] of used) {
      for (const [name, tree] of [
        ["En", en],
        ["Ja", ja],
      ] as const)
        expect(typeof resolve(tree as Tree, key), `${name}: "${key}" used in ${file}`).toBe("string");
    }
  });
});
