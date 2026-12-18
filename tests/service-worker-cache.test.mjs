import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../sw.js", import.meta.url), "utf8");

test("service worker caches only the explicit static asset allowlist", () => {
  const match = source.match(/const STATIC_ASSETS=new Set\(\[([\s\S]*?)\]\);/);
  assert.ok(match, "an explicit static asset allowlist must exist");
  for (const asset of [
    '"/"',
    '"/index.html"',
    '"/app.js"',
    '"/styles.css"',
    '"/brand-emblem.svg"',
    '"/src/storage.mjs"',
    '"/src/workspace.mjs"',
    '"/manifest.webmanifest"',
    '"/templates/weekly-content-calendar.csv"',
    '"/templates/monthly-documentary-calendar.csv"',
    '"/templates/README.md"'
  ]) assert.ok(match[1].includes(asset), `missing approved static asset: ${asset}`);
  assert.match(source, /url\.origin!==self\.location\.origin\|\|!STATIC_ASSETS\.has\(url\.pathname\)/);
});

test("service worker never intercepts non-GET requests", () => {
  assert.match(source, /if\(req\.method!=="GET"\)return;/);
});

test("service worker cache version changes when the static shell policy changes", () => {
  assert.match(source, /const CACHE="forgotten-pwa-v2"/);
});
