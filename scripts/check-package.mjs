import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const runtimeFiles = [
  "background.js",
  "bridge.js",
  "logic.js",
  "page.js",
  "popup.js",
  "popup.html",
];

const failures = [];

if (manifest.manifest_version !== 3) failures.push("manifest_version precisa ser 3");
if (manifest.description.length > 132) failures.push("description passou de 132 caracteres");
if (!manifest.permissions?.includes("storage")) failures.push("permissão storage ausente");
if ((manifest.permissions || []).some((item) => item !== "storage")) {
  failures.push("há permissão além de storage");
}

const hosts = manifest.host_permissions || [];
const allowedHosts = new Set([
  "https://www.instagram.com/*",
  "https://instagram.com/*",
]);
if (hosts.length !== allowedHosts.size || hosts.some((host) => !allowedHosts.has(host))) {
  failures.push("host_permissions precisa ficar só no Instagram");
}

const banned = [
  /\beval\s*\(/,
  /\bnew Function\b/,
  /\bfetch\s*\(/,
  /\bXMLHttpRequest\b/,
  /https?:\/\/(?!www\.instagram\.com|instagram\.com)/,
];

for (const file of runtimeFiles) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  for (const pattern of banned) {
    if (pattern.test(source)) failures.push(`${file} contém ${pattern}`);
  }
}

if (failures.length) {
  for (const failure of failures) console.error(`FAIL - ${failure}`);
  process.exit(1);
}

console.log("ok - pacote da extensão está restrito ao Instagram e sem código remoto");
