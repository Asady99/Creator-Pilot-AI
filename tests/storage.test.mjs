import test from "node:test";
import assert from "node:assert/strict";
import { readWorkspace, writeWorkspace, WORKSPACE_STORAGE_KEY } from "../src/storage.mjs";
import { normalizeProject } from "../src/workspace.mjs";

function memoryStorage(initial = null) {
  let value = initial;
  return {
    getItem() { return value; },
    setItem(_key, next) { value = next; },
    value() { return value; }
  };
}

test("reads an empty workspace without writing to storage", () => {
  const storage = memoryStorage();
  const result = readWorkspace(storage);
  assert.deepEqual(result, { ok: true, projects: [], empty: true });
  assert.equal(storage.value(), null);
});

test("round-trips a valid workspace using the stable storage key", () => {
  const storage = memoryStorage();
  const projects = [normalizeProject({ id: "film-1", title: "Lost city" })];
  assert.deepEqual(writeWorkspace(storage, projects), { ok: true });
  assert.equal(WORKSPACE_STORAGE_KEY, "creator-palette-workspace-v1");
  const result = readWorkspace(storage);
  assert.equal(result.ok, true);
  assert.equal(result.projects[0].title, "Lost city");
});

test("fails closed on malformed JSON and preserves the original value", () => {
  const original = "{not-json";
  const storage = memoryStorage(original);
  const result = readWorkspace(storage);
  assert.equal(result.ok, false);
  assert.equal(storage.value(), original);
});

test("fails closed on unsupported or invalid workspace schema", () => {
  const original = JSON.stringify({ schemaVersion: 99, projects: [] });
  const storage = memoryStorage(original);
  assert.equal(readWorkspace(storage).ok, false);
  assert.equal(storage.value(), original);
});

test("reports browser storage read denial without throwing", () => {
  const storage = { getItem() { throw new Error("blocked"); } };
  const result = readWorkspace(storage);
  assert.equal(result.ok, false);
  assert.match(result.error, /blocked/);
});

test("reports quota or storage write failure without throwing", () => {
  const storage = { setItem() { throw new Error("quota exceeded"); } };
  const result = writeWorkspace(storage, []);
  assert.equal(result.ok, false);
  assert.match(result.error, /quota exceeded/);
});
