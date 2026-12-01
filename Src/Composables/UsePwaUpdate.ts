// Responsibility: registers the service worker and exposes offline-ready / update-available state.
import { ref } from "vue";
import { registerSW } from "virtual:pwa-register";

/** True when a newer build has been downloaded and is waiting to be applied. */
export const isUpdateAvailable = ref(false);
/** True briefly after the first visit finished caching the app for offline use. */
export const isOfflineReady = ref(false);

let applyUpdate: ((reload?: boolean) => Promise<void>) | undefined;

/** Registers the service worker and re-checks for new builds periodically and on tab focus. */
export function initPwa(): void {
  applyUpdate = registerSW({
    onNeedRefresh: () => (isUpdateAvailable.value = true),
    onOfflineReady: () => (isOfflineReady.value = true),
    onRegisteredSW: (_url, registration) => {
      if (!registration) return;
      const check = (): void => void registration.update().catch(() => undefined);
      window.setInterval(check, 60 * 60 * 1000);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") check();
      });
    },
  });
}

/** Activates the waiting service worker and reloads the page. */
export async function applyPendingUpdate(): Promise<void> {
  await applyUpdate?.(true);
}

/** Dismisses the update prompt until the next visit. */
export function dismissPwaPrompt(): void {
  isUpdateAvailable.value = false;
  isOfflineReady.value = false;
}
