import { type Context, Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { check, generate, generateStream, NOT_FOUND } from "./answer.ts";
import type { Chunk } from "./chunk.ts";
import chunks from "./chunks.json";
import { cache, retry, spent } from "./reliable.ts";
import { buildIndex } from "./search.ts";
import { pieces } from "./stream.ts";
import { type Env, fuse, vectorSearch } from "./vector.ts";

const passages = chunks as Chunk[];
const byId = new Map(passages.map((c) => [c.id, c]));
const keywordSearch = buildIndex(passages);
const DOCS = "https://github.com/EleutherAI/lm-evaluation-harness/blob/main/docs/";
const MODES = ["keyword", "vector", "hybrid"];
type Bindings = Env & { LIMIT?: RateLimit };
const app = new Hono<{ Bindings: Bindings }>();
const link = (chunk: Chunk) => DOCS + chunk.file + (chunk.anchor ? `#${chunk.anchor}` : "");

app.get("/api/health", (c) => c.json({ ok: true, passages: passages.length }));

app.get("/api/search", async (c) => {
  const q = (c.req.query("q") ?? "").trim();
  if (!q || q.length > 300) return c.json({ error: "Send a question of 1 to 300 characters as ?q=" }, 400);
  // Embedding search scored best on eval/questions.json, so it is the default.
  let mode = c.req.query("mode") ?? "vector";
  if (!MODES.includes(mode)) return c.json({ error: `mode must be one of ${MODES.join(", ")}` }, 400);

  const keyword = () => keywordSearch(q, 20).map((h) => ({ id: h.chunk.id, score: h.score }));
  let hits: { id: string; score: number }[];
  try {
    if (mode === "keyword") hits = keyword();
    else {
      const vector = await vectorSearch(c.env, q, 20);
      hits = mode === "vector" ? vector : fuse([keyword().map((h) => h.id), vector.map((h) => h.id)]);
    }
  } catch (error) {
    // Out of the daily AI allowance, or a service fault: answer with keywords and say so.
    console.error(error);
    mode = "keyword";
    hits = keyword();
  }

  const results = hits.slice(0, 5).flatMap(({ id, score }) => {
    const chunk = byId.get(id);
    if (!chunk) return [];
    return [{ id, heading: chunk.heading, url: link(chunk), text: chunk.text, score: Number(score.toFixed(4)) }];
  });
  return c.json({ mode, results });
});

// Every passage by file, so the page can show what was searched.
app.get("/api/corpus", (c) => {
  const files = new Map<string, { id: string; heading: string }[]>();
  for (const chunk of chunks as Chunk[]) {
    if (!files.has(chunk.file)) files.set(chunk.file, []);
    files.get(chunk.file)!.push({ id: chunk.id, heading: chunk.path });
  }
  return c.json([...files].map(([file, passages]) => ({ file, passages })));
});

// One passage in full, so a reader can check a citation without leaving the page.
app.get("/api/passage", (c) => {
  const chunk = byId.get(c.req.query("id") ?? "");
  return chunk ? c.json({ heading: chunk.path, url: link(chunk), text: chunk.text }) : c.json({ error: "No such passage" }, 404);
});

// The start of a passage without its Markdown marks, for the page's list of what search found.
const excerpt = (text: string) =>
  text.replace(/^#+ .*$/gm, "").replace(/```\w*/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*>|]/g, "").replace(/-{3,}/g, "").replace(/\s+/g, " ").trim().slice(0, 220);
const source = (chunk: Chunk, n: number) => ({ n, id: chunk.id, heading: chunk.path, url: link(chunk) });
const unavailable = (error: unknown) =>
  spent(error)
    ? "Today's free AI allowance is used up, so no answer can be written until 00:00 UTC."
    : "An answer could not be written just now. Try again in a moment.";

type Passage = Chunk & { score: number };
type Saved = { found: object[]; answer: string; sources: object[]; mode: string };
export const answers = cache<Saved>();

// The five passages to answer from. If embedding search is down, keywords stand in, and the reply says so.
async function retrieve(env: Env, q: string, previous: string): Promise<{ mode: string; passages: Passage[] }> {
  const query = previous ? `${previous}\n${q}` : q;
  const known = (hits: { id: string; score: number }[]) =>
    hits.flatMap((hit) => {
      const chunk = byId.get(hit.id);
      return chunk ? [{ ...chunk, score: hit.score }] : [];
    });
  try {
    return { mode: "vector", passages: known(await vectorSearch(env, query, 5)) };
  } catch (error) {
    console.error(error);
    // Keyword scores are not similarities, so none is shown for them.
    const passages = keywordSearch(query, 5).map((h) => ({ ...h.chunk, score: 0 }));
    // With search down and no keyword match, "the docs do not answer this" would be a guess.
    if (!passages.length) throw error;
    return { mode: "keyword", passages };
  }
}

const found = (passages: Passage[]) =>
  passages.map((p, i) => ({ ...source(p, i + 1), score: p.score, excerpt: excerpt(p.text) }));

function finish(reply: string, passages: Passage[], mode: string): Saved {
  const { answer, cited } = check(reply, passages.length);
  return { found: found(passages), answer, sources: cited.map((n) => source(passages[n - 1], n)), mode };
}

// Shared by both answer routes: an error reply, or the question with any saved answer to it.
async function question(c: Context<{ Bindings: Bindings }>) {
  const q = (c.req.query("q") ?? "").trim();
  const previous = (c.req.query("prev") ?? "").trim();
  if (!q || q.length > 300 || previous.length > 300) {
    return c.json({ error: "Send a question of 1 to 300 characters as ?q=" }, 400);
  }
  const key = JSON.stringify([previous.toLowerCase(), q.toLowerCase().replace(/\s+/g, " ")]);
  const saved = answers.get(key);
  // Each answer spends from a small free allowance, so one visitor cannot use it all. A saved one costs nothing.
  const who = c.req.header("cf-connecting-ip") ?? "unknown";
  if (!saved && c.env.LIMIT && !(await c.env.LIMIT.limit({ key: who })).success) {
    return c.json({ error: "Too many questions. Wait a minute and try again." }, 429);
  }
  return { q, previous, key, saved };
}

// Keyword stand-ins and refusals are not saved: the next try may do better.
const keep = (key: string, result: Saved) => {
  if (result.mode === "vector" && result.answer !== NOT_FOUND) answers.set(key, result);
};

app.get("/api/ask", async (c) => {
  const asked = await question(c);
  if (asked instanceof Response) return asked;
  const { q, previous, key, saved } = asked;
  if (saved) return c.json({ answer: saved.answer, sources: saved.sources, mode: saved.mode, saved: true });
  let passages: Passage[] = [];
  let mode = "vector";
  try {
    ({ mode, passages } = await retrieve(c.env, q, previous));
    const reply = passages.length ? await retry(() => generate(c.env.AI, q, passages, previous), 30_000) : "";
    const result = finish(reply, passages, mode);
    keep(key, result);
    return c.json({ answer: result.answer, sources: result.sources, mode });
  } catch (error) {
    console.error(error);
    // No answer, but the closest sections are still of use.
    return c.json({ error: unavailable(error), found: found(passages), mode }, 503);
  }
});

// The same answer as events: `found` with the passages search picked, `token` while it is written, then `done` with the checked answer and its sources.
app.get("/api/ask/stream", async (c) => {
  const asked = await question(c);
  if (asked instanceof Response) return asked;
  const { q, previous, key, saved } = asked;
  return streamSSE(c, async (stream) => {
    const send = (event: string, data: unknown) => stream.writeSSE({ event, data: JSON.stringify(data) });
    try {
      if (saved) {
        await send("found", saved.found);
        await send("done", { answer: saved.answer, sources: saved.sources, mode: saved.mode, saved: true });
        return;
      }
      const { mode, passages } = await retrieve(c.env, q, previous);
      await send("found", found(passages));
      let reply = "";
      let sent = 0;
      if (passages.length) {
        const body = await retry(() => generateStream(c.env.AI, q, passages, previous), 20_000);
        for await (const piece of pieces(body)) {
          reply += piece;
          // Hold text back while it could still turn out to be the NOT_FOUND marker.
          if ("NOT_FOUND".startsWith(reply.trim()) || reply.includes("NOT_FOUND")) continue;
          await send("token", reply.slice(sent));
          sent = reply.length;
        }
      }
      const result = finish(reply, passages, mode);
      keep(key, result);
      await send("done", { answer: result.answer, sources: result.sources, mode });
    } catch (error) {
      console.error(error);
      await send("failed", { error: unavailable(error) });
    }
  });
});

export default app;
