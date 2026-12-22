// Embeds every passage with Workers AI and writes vectors.ndjson for `wrangler vectorize upsert`.
import { readFileSync, writeFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import type { Chunk } from "../src/chunk.ts";
import { embed, type Env } from "../src/vector.ts";

const chunks = JSON.parse(readFileSync("src/chunks.json", "utf8")) as Chunk[];
const { env, dispose } = await getPlatformProxy<Env>();
const lines: string[] = [];
for (let i = 0; i < chunks.length; i += 50) {
  const batch = chunks.slice(i, i + 50);
  const vectors = await embed(env.AI, batch.map((c) => `${c.file.replace(".md", "")}: ${c.path}\n${c.text}`));
  batch.forEach((c, j) => lines.push(JSON.stringify({ id: c.id, values: vectors[j] })));
  console.log(`embedded ${lines.length}/${chunks.length}`);
}
writeFileSync("vectors.ndjson", lines.join("\n") + "\n");
await dispose();
