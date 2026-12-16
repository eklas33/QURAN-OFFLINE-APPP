import { cp, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outputDirectory = resolve(projectRoot, "dist");
const webAssets = ["index.html", "manifest.json", "sw.js", "css", "js", "assets"];

await mkdir(outputDirectory, { recursive: true });
for (const asset of webAssets) {
  await cp(resolve(projectRoot, asset), resolve(outputDirectory, asset), { recursive: true, force: true });
}
