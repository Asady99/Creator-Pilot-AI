import { copyFile, mkdir, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, "dist");
const publicFiles = [
  "index.html",
  "styles.css",
  "app.js",
  "brand-emblem.svg",
  "manifest.webmanifest",
  "sw.js",
  "src/workspace.mjs",
  "src/storage.mjs"
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of publicFiles) {
  const destination = resolve(output, file);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(resolve(root, file), destination);
}
console.log("Prepared allowlisted Creator Palette Pages output: " + publicFiles.length + " files.");
