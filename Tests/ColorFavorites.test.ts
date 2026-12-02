// Responsibility: favourite colour pairs and custom palette — dedupe, ordering, limits and parsing.
import { describe, expect, it } from "vitest";
import { MAX_FAVORITES, addFavoritePair, addPaletteColor, normalizeHex, parseFavoritePairs, parsePaletteColors } from "@/Core/ColorFavorites";

describe("ColorFavorites", () => {
  it("normalizes only #rrggbb colours", () => {
    expect(normalizeHex(" #AABBCC ")).toBe("#aabbcc");
    expect(normalizeHex("#abc")).toBeNull();
    expect(normalizeHex(5)).toBeNull();
  });

  it("puts a re-added pair at the front without duplicating it", () => {
    let list = addFavoritePair([], { primary: "#111111", secondary: "#222222" });
    list = addFavoritePair(list, { primary: "#333333", secondary: "#444444" });
    list = addFavoritePair(list, { primary: "#111111", secondary: "#222222" });
    expect(list.map((p) => p.primary)).toEqual(["#111111", "#333333"]);
  });

  it("ignores invalid colours and caps the list", () => {
    expect(addFavoritePair([], { primary: "red", secondary: "#000000" })).toEqual([]);
    let colors: string[] = [];
    for (let i = 0; i < MAX_FAVORITES + 5; i++) colors = addPaletteColor(colors, `#${i.toString(16).padStart(6, "0")}`);
    expect(colors).toHaveLength(MAX_FAVORITES);
    expect(colors[0]).toBe(`#${(MAX_FAVORITES + 4).toString(16).padStart(6, "0")}`);
  });

  it("parses stored lists defensively", () => {
    expect(parseFavoritePairs("nope")).toEqual([]);
    expect(parseFavoritePairs(JSON.stringify([{ primary: "#FFFFFF", secondary: "#000000" }, { primary: "x" }]))).toEqual([{ primary: "#ffffff", secondary: "#000000" }]);
    expect(parsePaletteColors(JSON.stringify(["#ABCDEF", 3, "bad"]))).toEqual(["#abcdef"]);
  });
});
