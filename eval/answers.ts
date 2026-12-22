// Scores /api/ask on a deployed Worker: npm run eval:answers -- https://host
// It waits between questions to stay under the rate limit, and saves every answer to eval/answers.json
// so that a person can read them. These counts do not show whether an answer's text is correct.
import { readFileSync, writeFileSync } from "node:fs";
import type { Chunk } from "../src/chunk.ts";

// A second argument names another question file, for example eval/heldout.json.
const [host, file = "eval/questions.json"] = process.argv.slice(2);
const out = file.replace("questions", "answers").replace("heldout", "heldout-answers");
if (!host) throw new Error("Pass the Worker's address");
const chunks = JSON.parse(readFileSync("src/chunks.json", "utf8")) as Chunk[];
const section = new Map(chunks.map((c) => [c.id, `${c.file}#${c.anchor}`]));
const answerable = JSON.parse(readFileSync(file, "utf8")) as { q: string; expect: string[] }[];
const unanswerable = file.endsWith("questions.json") ? (JSON.parse(readFileSync("eval/unanswerable.json", "utf8")) as string[]) : [];

type Reply = { answer: string; sources: { id: string }[] };
async function ask(q: string): Promise<Reply> {
  await new Promise((done) => setTimeout(done, 6500));
  const res = await fetch(`${host}/api/ask?q=${encodeURIComponent(q)}`);
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return (await res.json()) as Reply;
}

const saved: unknown[] = [];
let answered = 0;
let citedExpected = 0;
for (const { q, expect } of answerable) {
  const reply = await ask(q);
  const cited = reply.sources.map((s) => section.get(s.id)!);
  if (reply.sources.length) answered++;
  if (cited.some((c) => expect.includes(c))) citedExpected++;
  saved.push({ q, expect, cited, answer: reply.answer });
}
let refused = 0;
for (const q of unanswerable) {
  const reply = await ask(q);
  if (!reply.sources.length) refused++;
  saved.push({ q, expect: [], cited: reply.sources.map((s) => section.get(s.id)), answer: reply.answer });
}
writeFileSync(out, JSON.stringify(saved, null, 1) + "\n");
console.log(`answerable questions answered: ${answered}/${answerable.length}`);
console.log(`cited the expected section: ${citedExpected}/${answerable.length}`);
console.log(`unanswerable questions refused: ${refused}/${unanswerable.length}`);
