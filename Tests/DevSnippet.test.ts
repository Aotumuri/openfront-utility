// Responsibility: dev-console snippet — keys, escaping and one statement per line.
import { describe, expect, it } from "vitest";
import { buildDevSnippet } from "@/Core/DevSnippet";

describe("buildDevSnippet", () => {
  it("sets pattern and both colours", () => {
    expect(buildDevSnippet("AAA", "#ffffff", "#000000").split("\n")).toEqual(['localStorage.setItem("dev-pattern", "AAA");', 'localStorage.setItem("dev-primary", "#ffffff");', 'localStorage.setItem("dev-secondary", "#000000");']);
  });

  it("escapes quotes so the snippet cannot break out of the string", () => {
    expect(buildDevSnippet('a"b', "#fff", "#000")).toContain('"a\\"b"');
  });
});
