// Responsibility: tiny toast notification state and clipboard helper.
import { ref } from "vue";

/** Current toast message (empty when hidden). */
export const toastMessage = ref("");
let timer: number | undefined;

/** Shows a toast for two seconds. */
export function showToast(message: string): void {
  toastMessage.value = message;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => (toastMessage.value = ""), 2000);
}

/** Copies text to the clipboard (with textarea fallback). Returns success. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}
