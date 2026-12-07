import { exportWorkspace, validateWorkspace } from "./workspace.mjs";

export const WORKSPACE_STORAGE_KEY = "creator-palette-workspace-v1";

function message(error, fallback) {
  return error && typeof error.message === "string" ? error.message : fallback;
}

// Never convert unreadable existing data into an empty workspace that can be
// silently saved over the original browser value.
export function readWorkspace(storage, key = WORKSPACE_STORAGE_KEY) {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return { ok: true, projects: [], empty: true };
    const parsed = validateWorkspace(JSON.parse(raw));
    return { ok: true, projects: parsed.projects, empty: false };
  } catch (error) {
    return { ok: false, projects: [], empty: false, error: message(error, "Workspace storage could not be read") };
  }
}

export function writeWorkspace(storage, projects, key = WORKSPACE_STORAGE_KEY) {
  try {
    storage.setItem(key, JSON.stringify(exportWorkspace(projects)));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error, "Workspace could not be saved") };
  }
}
