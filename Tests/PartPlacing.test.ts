// Responsibility: placing a shelf part — choosing it arms the stamp tool, Esc (edit.cancel) releases it.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });

const { clipboard, editor } = await import("@/Composables/UseEditor");
const { activePartId, addPart, parts, stopPlacing, usePart } = await import("@/Composables/UseParts");
const { runAction } = await import("@/Composables/UseActions");
const { Clip } = await import("@/Core/Transforms");

describe("placing a part", () => {
  beforeEach(() => {
    parts.value = [];
    activePartId.value = null;
    clipboard.value = null;
    editor.tool = "pen";
  });

  it("arms the stamp tool with the part as brush", () => {
    const part = addPart(new Clip(2, 2, [1, 0, 0, 1]));
    usePart(part);
    expect(editor.tool).toBe("stamp");
    expect(activePartId.value).toBe(part.id);
    expect(clipboard.value?.width).toBe(2);
  });

  it("stopPlacing releases the part and returns to the pen", () => {
    usePart(addPart(new Clip(2, 2, [1, 0, 0, 1])));
    stopPlacing();
    expect(editor.tool).toBe("pen");
    expect(activePartId.value).toBeNull();
  });

  it("Esc stops placing even though a brush is still held", () => {
    usePart(addPart(new Clip(2, 2, [1, 0, 0, 1])));
    runAction("edit.cancel");
    expect(editor.tool).toBe("pen");
    expect(activePartId.value).toBeNull();
  });
});
