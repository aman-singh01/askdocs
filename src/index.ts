import { type Context, Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { check, generate, generateStream } from "./answer.ts";
import type { Chunk } from "./chunk.ts";
import chunks from "./chunks.json";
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

// Shared by both answer routes: returns an error reply, or the question.
async function question(c: Context<{ Bindings: Bindings }>): Promise<Response | string> {
  const q = (c.req.query("q") ?? "").trim();
  if (!q || q.length > 300) return c.json({ error: "Send a question of 1 to 300 characters as ?q=" }, 400);
  // Each answer spends from a small free allowance, so one visitor cannot use it all.
  const who = c.req.header("cf-connecting-ip") ?? "unknown";
  if (c.env.LIMIT && !(await c.env.LIMIT.limit({ key: who })).success) {
    return c.json({ error: "Too many questions. Wait a minute and try again." }, 429);
  }
  return q;
}

const retrieve = async (env: Env, q: string) =>
  (await vectorSearch(env, q, 5)).flatMap((m) => {
    const chunk = byId.get(m.id);
    return chunk ? [{ ...chunk, score: m.score }] : [];
  });
// The start of a passage without its Markdown marks, for the page's list of what search found.
const excerpt = (text: string) =>
  text.replace(/^#+ .*$/gm, "").replace(/```\w*/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*>|]/g, "").replace(/-{3,}/g, "").replace(/\s+/g, " ").trim().slice(0, 220);
const source = (chunk: Chunk, n: number) => ({ n, id: chunk.id, heading: chunk.path, url: link(chunk) });
const UNAVAILABLE = "Answers are unavailable right now. /api/search still works.";

app.get("/api/ask", async (c) => {
  const q = await question(c);
  if (typeof q !== "string") return q;
  try {
    const passages = await retrieve(c.env, q);
    const { answer, cited } = check(passages.length ? await generate(c.env.AI, q, passages) : "", passages.length);
    return c.json({ answer, sources: cited.map((n) => source(passages[n - 1], n)) });
  } catch (error) {
    console.error(error);
    return c.json({ error: UNAVAILABLE }, 503);
  }
});

// The same answer as events: `found` with the passages search picked, `token` while it is written, then `done` with the checked answer and its sources.
app.get("/api/ask/stream", async (c) => {
  const q = await question(c);
  if (typeof q !== "string") return q;
  return streamSSE(c, async (stream) => {
    const send = (event: string, data: unknown) => stream.writeSSE({ event, data: JSON.stringify(data) });
    try {
      const passages = await retrieve(c.env, q);
      await send("found", passages.map((p, i) => ({ ...source(p, i + 1), score: p.score, excerpt: excerpt(p.text) })));
      let reply = "";
      let sent = 0;
      if (passages.length) {
        for await (const piece of pieces(await generateStream(c.env.AI, q, passages))) {
          reply += piece;
          // Hold text back while it could still turn out to be the NOT_FOUND marker.
          if ("NOT_FOUND".startsWith(reply.trim()) || reply.includes("NOT_FOUND")) continue;
          await send("token", reply.slice(sent));
          sent = reply.length;
        }
      }
      const { answer, cited } = check(reply, passages.length);
      await send("done", { answer, sources: cited.map((n) => source(passages[n - 1], n)) });
    } catch (error) {
      console.error(error);
      await send("failed", { error: UNAVAILABLE });
    }
  });
});

export default app;
