/**
 * After a new deploy, a tab opened on the previous version can fail to load its old JS chunks.
 * Reloading once picks up the new version. Guarded so it never loops.
 */
const KEY = "eter-chunk-reload";

export function isStaleDeployError(error: { name?: string; message?: string }) {
  return error?.name === "ChunkLoadError" || /Loading chunk|Failed to load chunk|dynamically imported module|Importing a module script failed|ChunkLoadError|Failed to find Server Action/i.test(error?.message ?? "");
}

/** Returns true when a reload was triggered. */
export function reloadOnceForStaleDeploy(error: { name?: string; message?: string }) {
  if (!isStaleDeployError(error)) return false;
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 30_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
