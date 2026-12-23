// Is each answer supported by the passages it cites? A second model judges that, and judgemeter tests the judge.
//   node eval/faithfulness.ts collect https://host   saves the answers and writes the sheet a person labels
//   node eval/faithfulness.ts judge                  asks the judge (needs a Cloudflare sign-in; safe to re-run)
//   node eval/faithfulness.ts score [labels.csv]     compares the verdicts with each other and with a set of labels
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Chunk } from "../src/chunk.ts";

const JUDGE_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";
const RUNS = 3;
const DIR = "eval/faithfulness";

type Item = { id: string; q: string; answer: string; passages: { n: number; id: string }[] };
type Verdicts = Record<string, { runs: string[]; control?: string }>;

const chunks = new Map((JSON.parse(readFileSync("src/chunks.json", "utf8")) as Chunk[]).map((c) => [c.id, c]));
const read = <T>(name: string) => JSON.parse(readFileSync(`${DIR}/${name}`, "utf8")) as T;
const write = (name: string, data: unknown) => writeFileSync(`${DIR}/${name}`, JSON.stringify(data, null, 1) + "\n");
const text = (passages: Item["passages"]) =>
  passages.map((p) => `[${p.n}] ${chunks.get(p.id)!.path}\n${chunks.get(p.id)!.text}`).join("\n\n");

async function collect(host: string) {
  // Replacing the answers would leave existing labels and verdicts pointing at different text.
  if (existsSync(`${DIR}/items.json`)) throw new Error(`${DIR}/items.json exists. Delete the folder to start again.`);
  mkdirSync(DIR, { recursive: true });
  const questions = JSON.parse(readFileSync("eval/questions.json", "utf8")) as { q: string }[];
  const items: Item[] = [];
  for (const { q } of questions) {
    await new Promise((done) => setTimeout(done, 6500)); // stay under the rate limit
    const res = await fetch(`${host}/api/ask?q=${encodeURIComponent(q)}`);
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    const { answer, sources } = (await res.json()) as { answer: string; sources: { n: number; id: string }[] };
    // A refusal makes no claim, so there is nothing to check.
    if (sources.length) items.push({ id: `q${items.length + 1}`, q, answer, passages: sources.map(({ n, id }) => ({ n, id })) });
  }
  write("items.json", items);
  writeFileSync(`${DIR}/labels.csv`, "id,human\n" + items.map((i) => `${i.id},\n`).join(""));
  const sheet = items.map((i) => `## ${i.id}. ${i.q}\n\n**Answer**\n\n${i.answer}\n\n**Cited passages**\n\n~~~~text\n${text(i.passages)}\n~~~~\n`);
  writeFileSync(
    `${DIR}/to-label.md`,
    "# Label these answers\n\nFor each one, write `supported` or `unsupported` after its id in `labels.csv`.\n" +
      "`supported` means every claim in the answer is stated in the cited passages. Label before you look at the judge's verdicts.\n\n" +
      sheet.join("\n"),
  );
  console.log(`saved ${items.length} answers`);
}

async function judge() {
  const { getPlatformProxy } = await import("wrangler");
  const { env, dispose } = await getPlatformProxy<{ AI: Ai }>();
  const items = read<Item[]>("items.json");
  const verdicts: Verdicts = existsSync(`${DIR}/verdicts.json`) ? read("verdicts.json") : {};

  async function ask(answer: string, passages: string): Promise<string> {
    const out = (await env.AI.run(JUDGE_MODEL, {
      messages: [
        {
          role: "system",
          content:
            "You check an answer against source passages. It is supported only if every claim and every code line " +
            "in it is stated in the passages. Anything added from elsewhere makes it unsupported. " +
            "Reply with one word: supported or unsupported.",
        },
        { role: "user", content: `Passages:\n\n${passages}\n\nAnswer:\n\n${answer}` },
      ],
      max_tokens: 10,
      temperature: 0,
    })) as { response?: unknown };
    const reply = String(out.response ?? "").toLowerCase();
    if (reply.includes("unsupported")) return "unsupported";
    if (reply.includes("supported")) return "supported";
    // Kept as its own verdict: a judge that does not answer is a finding about the judge.
    return "unclear";
  }

  try {
    for (const [index, item] of items.entries()) {
      const v = (verdicts[item.id] ??= { runs: [] });
      while (v.runs.length < RUNS) v.runs.push(await ask(item.answer, text(item.passages)));
      // Control: the same answer against another question's passages, which it should fail.
      const cites = new Set(item.passages.map((p) => p.id));
      const other = items.slice(index + 1).concat(items).find((o) => o.passages.every((p) => !cites.has(p.id)))!;
      v.control ??= await ask(item.answer, text(other.passages));
      console.log(`${item.id}: ${v.runs.join(" ")} | wrong passages: ${v.control}`);
      write("verdicts.json", verdicts);
    }
  } finally {
    write("verdicts.json", verdicts);
    await dispose();
  }
}

function score(labels = `${DIR}/labels.csv`) {
  const items = read<Item[]>("items.json");
  const verdicts = read<Verdicts>("verdicts.json");
  const done = items.filter((i) => verdicts[i.id]?.runs.length === RUNS && verdicts[i.id].control);
  const count = (f: (v: Verdicts[string]) => boolean) => `${done.filter((i) => f(verdicts[i.id])).length}/${done.length}`;
  console.log(`judged ${done.length} of ${items.length} answers`);
  console.log(`called supported (first run): ${count((v) => v.runs[0] === "supported")}`);
  console.log(`same verdict in all ${RUNS} runs: ${count((v) => new Set(v.runs).size === 1)}`);
  console.log(`no verdict given (first run): ${count((v) => v.runs[0] === "unclear")}`);
  console.log(`rejected with the wrong passages: ${count((v) => v.control === "unsupported")}`);

  const human = new Map(
    readFileSync(labels, "utf8").trim().split(/\r?\n/).slice(1).map((line) => {
      const [id, label = ""] = line.split(",");
      return [id, label.trim().toLowerCase()];
    }),
  );
  const labelled = done.filter((i) => human.get(i.id));
  const wrong = labelled.find((i) => !["supported", "unsupported"].includes(human.get(i.id)!));
  if (wrong) throw new Error(`${labels}: ${wrong.id} must be supported or unsupported`);
  if (!labelled.length) return console.log("no labels yet: fill in labels.csv to measure agreement");
  writeFileSync(`${DIR}/agreement.csv`, "id,judge,reference\n" + labelled.map((i) => `${i.id},${verdicts[i.id].runs[0]},${human.get(i.id)}\n`).join(""));
  execFileSync("python", ["-m", "judgemeter", "agreement", `${DIR}/agreement.csv`, "--judge", "judge", "--human", "reference"], { stdio: "inherit" });
}

const [command, host] = process.argv.slice(2);
if (command === "collect" && host) await collect(host);
else if (command === "judge") await judge();
else if (command === "score") score(host);
else throw new Error("Use: collect <host>, judge or score");
