// Responsibility: maps shortcut actions to editor operations and installs the global keyboard handler.
import { onBeforeUnmount, onMounted } from "vue";
import { eventToCombo, findAction, type ActionId } from "@/Core/Keymap";
import { stopPlacing } from "./UseParts";
import { clipboard, copySelection, cutSelection, cycleSymmetry, deleteSelection, editor, flip, invert, flipClipboard, pasteClipboard, redo, rotateClipboard, rotateSelectionOrAll, shift, undo, type ToolId } from "./UseEditor";
import { getKeymap, settings } from "./UseSettings";

const TOOL_ACTIONS: Record<string, ToolId> = {
  "tool.pen": "pen",
  "tool.eraser": "eraser",
  "tool.line": "line",
  "tool.rect": "rect",
  "tool.ellipse": "ellipse",
  "tool.circle": "circle",
  "tool.star": "star",
  "tool.fill": "fill",
  "tool.shade": "shade",
  "tool.dither": "dither",
  "tool.stamp": "stamp",
  "tool.select": "select",
  "tool.pan": "pan",
};

/** Executes an action (used by both shortcuts and toolbar buttons). */
export function runAction(action: ActionId): void {
  const tool = TOOL_ACTIONS[action];
  if (tool) {
    editor.tool = tool;
    return;
  }
  switch (action) {
    case "edit.undo":
      return undo();
    case "edit.redo":
      return redo();
    case "edit.copy":
      if (copySelection()) pasteClipboard();
      return;
    case "edit.cut":
      return cutSelection();
    case "edit.paste":
      return pasteClipboard();
    case "edit.delete":
      return deleteSelection();
    case "edit.cancel":
      editor.selection = null;
      if (editor.tool === "stamp") stopPlacing();
      return;
    case "transform.rotateCw":
      if (editor.tool === "stamp" && clipboard.value) return rotateClipboard();
      return rotateSelectionOrAll(true);
    case "transform.flipH":
      if (editor.tool === "stamp" && clipboard.value) return flipClipboard(true);
      return flip(true);
    case "transform.flipV":
      return flip(false);
    case "transform.invert":
      return invert();
    case "symmetry.cycle":
      return cycleSymmetry();
    case "symmetry.off":
      editor.symmetry = "none";
      return;
    case "view.tile":
      editor.tileMode = !editor.tileMode;
      return;
    case "view.grid":
      editor.showGrid = !editor.showGrid;
      return;
    case "view.zoomIn":
      editor.zoom = Math.min(80, editor.zoom * 1.25);
      return;
    case "view.zoomOut":
      editor.zoom = Math.max(2, editor.zoom / 1.25);
      return;
    case "view.reset":
      editor.fitTick++;
      return;
    case "ui.help":
      settings.showHelp = !settings.showHelp;
      return;
  }
}

const ARROWS: Record<string, [number, number]> = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };

/** Installs the window keydown handler for the lifetime of the calling component. */
export function useGlobalShortcuts(): void {
  const handler = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement | null;
    if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
    if (document.querySelector("dialog[open]")) return;
    const combo = eventToCombo(e);
    const arrow = ARROWS[combo];
    if (arrow) {
      e.preventDefault();
      shift(arrow[0], arrow[1]);
      return;
    }
    const action = findAction(getKeymap(), combo);
    if (action) {
      e.preventDefault();
      runAction(action);
    }
  };
  onMounted(() => window.addEventListener("keydown", handler));
  onBeforeUnmount(() => window.removeEventListener("keydown", handler));
}
