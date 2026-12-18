import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("workspace export keeps its object URL alive long enough for the browser download", async () => {
  const source = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(source, /function downloadWorkspaceBackup\(\)/);
  assert.match(source, /a\.click\(\);a\.remove\(\);setTimeout\(\(\)=>URL\.revokeObjectURL\(url\),60_000\)/);
});

test("replacing an imported workspace downloads a backup before persisting replacement data", async () => {
  const source = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const confirmAt = source.indexOf("A backup of the current workspace will be downloaded first.");
  const backupAt = source.indexOf("downloadWorkspaceBackup();if(persist(data.projects))");
  assert.ok(confirmAt >= 0, "import confirmation must explain the backup");
  assert.ok(backupAt > confirmAt, "backup must be triggered after confirmation and before replacement persistence");
});
