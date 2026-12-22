// Turns corpus/*.md into src/chunks.json, which is bundled with the Worker.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { chunkMarkdown } from "../src/chunk.ts";

const files = readdirSync("corpus").filter((f) => f.endsWith(".md") && f !== "LICENSE.md").sort();
const chunks = files.flatMap((f) => chunkMarkdown(f, readFileSync(`corpus/${f}`, "utf8")));
writeFileSync("src/chunks.json", JSON.stringify(chunks));
console.log(`${chunks.length} passages from ${files.length} files`);

// The page's fonts are served from the Worker itself, so no visitor's browser calls another host.
mkdirSync("public/fonts", { recursive: true });
for (const font of ["bricolage-grotesque", "source-serif-4"]) {
  copyFileSync(`node_modules/@fontsource-variable/${font}/files/${font}-latin-wght-normal.woff2`, `public/fonts/${font}.woff2`);
}
