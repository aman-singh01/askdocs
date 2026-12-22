// How often is the right section found?
//   npm run eval                      keyword search, offline
//   npm run eval -- https://host      all three modes, against a deployed Worker
import { readFileSync } from "node:fs";
import type { Chunk } from "../src/chunk.ts";
import { buildIndex } from "../src/search.ts";

const chunks = JSON.parse(readFileSync("src/chunks.json", "utf8")) as Chunk[];
const [host, file = "eval/questions.json"] = process.argv.slice(2);
const questions = JSON.parse(readFileSync(file, "utf8")) as { q: string; expect: string[] }[];
const section = new Map(chunks.map((c) => [c.id, `${c.file}#${c.anchor}`]));
const known = new Set(section.values());
for (const e of questions.flatMap((x) => x.expect)) if (!known.has(e)) throw new Error(`No such section: ${e}`);

const search = buildIndex(chunks);

async function ids(q: string, mode: string): Promise<string[]> {
  if (!host) return search(q, 5).map((h) => h.chunk.id);
  const res = await fetch(`${host}/api/search?mode=${mode}&q=${encodeURIComponent(q)}`);
  const body = (await res.json()) as { mode: string; results: { id: string }[] };
  // A silent fallback to keywords would make the numbers wrong, so stop instead.
  if (body.mode !== mode) throw new Error(`asked for ${mode}, got ${body.mode}`);
  // Every question has a nearest passage, so an empty vector answer means the index is not ready.
  if (mode === "vector" && !body.results.length) throw new Error("vector search returned nothing; try again later");
  return body.results.map((r) => r.id);
}

for (const mode of host ? ["keyword", "vector", "hybrid"] : ["keyword"]) {
  let first = 0;
  let topFive = 0;
  const missed: string[] = [];
  for (const { q, expect } of questions) {
    const rank = (await ids(q, mode)).findIndex((id) => expect.includes(section.get(id)!));
    if (rank === 0) first++;
    if (rank >= 0) topFive++;
    else missed.push(q);
  }
  const pct = (n: number) => `${n}/${questions.length} (${((100 * n) / questions.length).toFixed(0)}%)`;
  console.log(`${mode}: first ${pct(first)}, top 5 ${pct(topFive)}`);
  for (const q of missed) console.log(`    missed: ${q}`);
}
