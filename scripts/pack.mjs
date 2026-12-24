import { mkdir, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const zipPath = path.join(dist, "stories-em-segundo-plano.zip");

const files = [
  "manifest.json",
  "background.js",
  "bridge.js",
  "logic.js",
  "page.js",
  "popup.html",
  "popup.js",
  "popup.css",
  "icons/icon16.png",
  "icons/icon48.png",
  "icons/icon128.png",
];

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

const packed = spawnSync("zip", ["-X", zipPath, ...files], {
  cwd: root,
  stdio: "inherit",
});

if (packed.status !== 0) {
  process.exit(packed.status ?? 1);
}

console.log(zipPath);
