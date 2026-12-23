import { beforeEach, describe, expect, it } from "vitest";
import { chunkMarkdown, slug } from "../src/chunk.ts";
import chunks from "../src/chunks.json";
import { check, NOT_FOUND } from "../src/answer.ts";
import app, { answers } from "../src/index.ts";
import { cache, retry, within } from "../src/reliable.ts";
import { pieces } from "../src/stream.ts";
import { fuse } from "../src/vector.ts";

beforeEach(() => answers.clear());

function chunkIds() {
  return chunks.map((c) => c.id);
}

describe("chunking", () => {
  it("does not treat a comment inside a code block as a heading", () => {
    const chunks = chunkMarkdown("a.md", "## Real\ntext\n```bash\n# not a heading\n```\n");
    expect(chunks.map((c) => c.heading)).toEqual(["Real"]);
  });
  it("numbers repeated headings the way GitHub does", () => {
    const chunks = chunkMarkdown("a.md", "## Examples\none\n## Examples\ntwo");
    expect(chunks.map((c) => c.anchor)).toEqual(["examples", "examples-1"]);
    expect(slug("`lm-eval run`")).toBe("lm-eval-run");
  });
});

describe("heading path", () => {
  it("keeps the parent headings and drops the ones left behind", () => {
    const chunks = chunkMarkdown("a.md", "# A\nx\n## B\ny\n### C\nz\n## D\nw");
    expect(chunks.map((c) => c.path)).toEqual(["A", "A > B", "A > B > C", "A > D"]);
  });
});

describe("api", () => {
  it("returns passages with a link to their section", async () => {
    const res = await app.request("/api/search?mode=keyword&q=how+do+I+run+unit+tests");
    const body = (await res.json()) as { results: { url: string }[] };
    expect(body.results[0].url).toContain("CONTRIBUTING.md#testing");
  });
  it("returns nothing for words that are not in the docs", async () => {
    const res = await app.request("/api/search?mode=keyword&q=zebra+volcano");
    expect(await res.json()).toEqual({ mode: "keyword", results: [] });
  });
  it("rejects empty and very long questions", async () => {
    expect((await app.request("/api/search")).status).toBe(400);
    expect((await app.request(`/api/search?q=${"a".repeat(301)}`)).status).toBe(400);
  });
});

const ids = chunkIds();
const env = (fail = false) => ({
  AI: { run: async () => { if (fail) throw new Error("no allowance"); return { data: [[0.1]] }; } },
  VECTORIZE: { query: async () => ({ matches: [{ id: ids[0], score: 0.9 }, { id: "gone.md#1", score: 0.8 }] }) },
});

describe("vector and hybrid search", () => {
  it("ranks a passage found by both lists first", () => {
    expect(fuse([["a", "b"], ["b", "c"]])[0].id).toBe("b");
  });
  it("skips vectors whose passage no longer exists", async () => {
    const res = await app.request("/api/search?mode=vector&q=anything", {}, env());
    const body = (await res.json()) as { results: { id: string }[] };
    expect(body.results.map((r) => r.id)).toEqual([ids[0]]);
  });
  it("falls back to keywords and says so when the AI call fails", async () => {
    const res = await app.request("/api/search?q=unit+tests", {}, env(true));
    expect(((await res.json()) as { mode: string }).mode).toBe("keyword");
  });
  it("rejects an unknown mode", async () => {
    expect((await app.request("/api/search?q=a&mode=magic")).status).toBe(400);
  });
});

const answering = (reply: string) => ({
  ...env(),
  AI: { run: async (model: string) => (model.includes("bge") ? { data: [[0.1]] } : { response: reply }) },
});

describe("answers", () => {
  it("returns the cited passage as a source", async () => {
    const res = await app.request("/api/ask?q=anything", {}, answering("Run pytest [1]."));
    const body = (await res.json()) as { answer: string; sources: { id: string }[] };
    expect(body.answer).toBe("Run pytest [1].");
    expect(body.sources.map((s) => s.id)).toEqual([ids[0]]);
  });
  it("hides an answer that cites nothing or only passages that do not exist", () => {
    expect(check("Just run it.", 5).answer).toBe(NOT_FOUND);
    expect(check("Just run it [9].", 5).answer).toBe(NOT_FOUND);
    expect(check("NOT_FOUND", 5).answer).toBe(NOT_FOUND);
    expect(check("Yes [1] and [7].", 5)).toEqual({ answer: "Yes [1] and .", cited: [1] });
  });
  it("counts every number in a grouped citation", () => {
    expect(check("Both [2, 4].", 5)).toEqual({ answer: "Both [2][4].", cited: [2, 4] });
    expect(check("Scores lie in [0, 1] [3].", 5)).toEqual({ answer: "Scores lie in [0, 1] [3].", cited: [3] });
  });
  it("does not read or change brackets inside code", () => {
    const reply = "Use `x[0]` [1].\n```python\nids = [1, 2]\nfirst = ids[0]\n```";
    expect(check(reply, 5)).toEqual({ answer: reply, cited: [1] });
    expect(check("```\na[1]\n```", 5).answer).toBe(NOT_FOUND);
  });
  it("says it is unavailable when the AI call fails", async () => {
    expect((await app.request("/api/ask?q=a", {}, env(true))).status).toBe(503);
  });
  it("limits how fast one visitor can ask", async () => {
    const res = await app.request("/api/ask?q=a", {}, { ...env(), LIMIT: { limit: async () => ({ success: false }) } });
    expect(res.status).toBe(429);
  });
});

const modelStream = (...tokens: string[]) => {
  const text = tokens.map((t) => `data: ${JSON.stringify({ response: t })}\n\n`).join("") + "data: [DONE]\n\n";
  // Split in the middle of a line, as a network would.
  return new ReadableStream<Uint8Array>({
    start(controller) {
      const bytes = new TextEncoder().encode(text);
      controller.enqueue(bytes.slice(0, 11));
      controller.enqueue(bytes.slice(11));
      controller.close();
    },
  });
};
const streaming = (...tokens: string[]) => ({
  ...env(),
  AI: { run: async (model: string) => (model.includes("bge") ? { data: [[0.1]] } : modelStream(...tokens)) },
});
const read = async (bindings: object) => (await app.request("/api/ask/stream?q=a", {}, bindings)).text();

describe("corpus", () => {
  it("lists every passage once, grouped by file", async () => {
    const files = (await (await app.request("/api/corpus", {}, env())).json()) as { passages: { id: string }[] }[];
    const all = files.flatMap((f) => f.passages.map((p) => p.id));
    expect(new Set(all).size).toBe(all.length);
    expect(all).toContain(ids[0]);
  });
});

describe("streaming answers", () => {
  it("sends the text as it arrives, then the sources", async () => {
    const body = await read(streaming("Run ", "pytest ", "[1]."));
    expect(body.match(/event: token/g)).toHaveLength(3);
    expect(body.indexOf("event: found")).toBeGreaterThan(-1);
    expect(body.indexOf("event: found")).toBeLessThan(body.indexOf("event: token"));
    expect(body).toContain('"excerpt":');
    expect(body).toContain('"answer":"Run pytest [1]."');
    expect(body).toContain('"url":"https://github.com/');
  });
  it("never shows the not-found marker", async () => {
    const body = await read(streaming("NOT", "_FOUND"));
    expect(body).not.toContain("event: token");
    expect(body).not.toContain("NOT_");
    expect(body).toContain(NOT_FOUND);
  });
  it("reports a failure as an event", async () => {
    expect(await read(env(true))).toContain("event: failed");
  });
});

describe("reliability", () => {
  const counting = (reply: (model: string, calls: number) => unknown) => {
    const calls: string[] = [];
    const bindings = {
      ...env(),
      AI: {
        run: async (model: string) => {
          calls.push(model);
          return reply(model, calls.filter((m) => m === model).length);
        },
      },
    };
    return { calls, bindings };
  };
  const ok = (model: string) => (model.includes("bge") ? { data: [[0.1]] } : { response: "Run pytest [1]." });
  const get = async (path: string, bindings: object) => (await app.request(path, {}, bindings)).json() as Promise<Record<string, never>>;

  it("tries a failed model call once more", async () => {
    const { bindings } = counting((model, n) => {
      if (n === 1) throw new Error("passing fault");
      return ok(model);
    });
    expect(await get("/api/ask?q=a", bindings)).toMatchObject({ answer: "Run pytest [1].", mode: "vector" });
  });
  it("answers a repeated question without calling a model again or using the limit", async () => {
    const { calls, bindings } = counting(ok);
    await get("/api/ask?q=How+do+I", bindings);
    const limited = { ...bindings, LIMIT: { limit: async () => ({ success: false }) } };
    expect(await get("/api/ask?q=how++do+i", limited)).toMatchObject({ saved: true, answer: "Run pytest [1]." });
    expect(calls).toHaveLength(2);
    expect(await read(limited)).toContain("Too many questions");
  });
  it("does not save a refusal", async () => {
    const { calls, bindings } = counting((model) => (model.includes("bge") ? { data: [[0.1]] } : { response: "NOT_FOUND" }));
    await get("/api/ask?q=a", bindings);
    await get("/api/ask?q=a", bindings);
    expect(calls).toHaveLength(4);
  });
  it("answers from keyword matches when embedding search is down", async () => {
    const { bindings } = counting((model) => {
      if (model.includes("bge")) throw new Error("down");
      return ok(model);
    });
    expect(await get("/api/ask?q=unit+tests", bindings)).toMatchObject({ mode: "keyword", answer: "Run pytest [1]." });
  });
  it("still returns the closest sections when no answer can be written", async () => {
    const { bindings } = counting((model) => {
      if (!model.includes("bge")) throw new Error("down");
      return ok(model);
    });
    const res = await app.request("/api/ask?q=a", {}, bindings);
    expect(res.status).toBe(503);
    expect(((await res.json()) as { found: unknown[] }).found).toHaveLength(1);
  });
  it("sends the earlier question to search and to the model for a follow-up", async () => {
    const seen: string[] = [];
    const bindings = {
      ...env(),
      AI: {
        run: async (model: string, input: unknown) => {
          seen.push(JSON.stringify(input));
          return ok(model);
        },
      },
    };
    await get("/api/ask?q=and+for+chat%3F&prev=system+messages", bindings);
    expect(seen[0]).toContain("system messages\\nand for chat?");
    expect(seen[1]).toContain("Earlier question, for context only: system messages");
    expect((await app.request(`/api/ask?q=a&prev=${"a".repeat(301)}`, {}, bindings)).status).toBe(400);
  });
  it("says the allowance is used up, without trying again", async () => {
    const { calls, bindings } = counting((model) => {
      if (!model.includes("bge")) throw new Error("4006: you have used up your daily free allocation");
      return ok(model);
    });
    expect((await get("/api/ask?q=a", bindings)).error).toContain("allowance is used up");
    expect(calls).toHaveLength(2);
  });
  it("gives up on a call or a stream that goes quiet", async () => {
    await expect(within(new Promise(() => {}), 5)).rejects.toThrow("No reply");
    await expect(retry(() => new Promise(() => {}), 5)).rejects.toThrow("No reply");
    const quiet = new ReadableStream<Uint8Array>({ start() {} });
    await expect(pieces(quiet, 5).next()).rejects.toThrow("No reply");
  });
  it("drops the oldest and the expired from the cache", () => {
    const two = cache<number>(2);
    two.set("a", 1);
    two.set("b", 2);
    two.get("a");
    two.set("c", 3);
    expect([two.get("a"), two.get("b"), two.get("c")]).toEqual([1, undefined, 3]);
    const stale = cache<number>(2, -1);
    stale.set("a", 1);
    expect(stale.get("a")).toBeUndefined();
  });
  it("returns one passage in full", async () => {
    expect((await get(`/api/passage?id=${encodeURIComponent(ids[0])}`, env())).text).toBeTruthy();
    expect((await app.request("/api/passage?id=nope")).status).toBe(404);
  });
});
