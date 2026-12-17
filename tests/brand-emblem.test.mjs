import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const svg = await readFile(new URL("../brand-emblem.svg", import.meta.url), "utf8");

test("master emblem keeps the shared Forgotten identity and safe SVG structure", () => {
  assert.match(svg, /^<svg\b/);
  assert.match(svg, /viewBox="0 0 128 128"/);
  assert.match(svg, /aria-label="Forgotten master emblem"/);
  assert.match(svg, /<title>Forgotten master emblem<\/title>/);
  assert.doesNotMatch(svg, /Forgotten Store|Creator Palette|Orbit Quant|Forgotten Nexus/i);
  assert.doesNotMatch(svg, /<script\b|<foreignObject\b|\bhref\s*=/i);
});
