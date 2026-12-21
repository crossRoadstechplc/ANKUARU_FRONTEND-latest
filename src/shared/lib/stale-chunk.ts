/**
 * After a new deploy, a tab opened before it still runs the old build, whose
 * code-split files (e.g. admin.messages-<hash>.js) no longer exist. Loading one
 * fails with "error loading dynamically imported module". Reloading once picks
 * up the new build; a short guard stops a reload loop if the file is really gone.
 */

const RELOADED_AT = "ank-stale-chunk-reload";
const GUARD_MS = 10_000;

/** Whether `error` is a failed load of a code-split file. */
export function isStaleChunkError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /dynamically imported module|importing a module script failed|module script failed|unable to preload css/i.test(
    message,
  );
}

/** Reloads the page unless it already did so in the last few seconds; true when it reloads. */
export function reloadForNewDeploy(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOADED_AT) ?? 0);
    if (Date.now() - last < GUARD_MS) return false;
    sessionStorage.setItem(RELOADED_AT, String(Date.now()));
  } catch {
    // Storage blocked: reload anyway; the browser's own cache stops a tight loop.
  }
  window.location.reload();
  return true;
}

let installed = false;

/** Reloads on Vite's preload error, so a stale tab moves to the new deploy by itself. */
export function installStaleChunkReload() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("vite:preloadError", (event) => {
    if (reloadForNewDeploy()) event.preventDefault();
  });
}
