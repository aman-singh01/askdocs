// Writes an answer from retrieved passages only, and checks that it cites them.
import type { Chunk } from "./chunk.ts";

export const ANSWER_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
export const NOT_FOUND = "The documentation passages found do not answer this.";

export function messages(question: string, passages: Chunk[]) {
  const sources = passages.map((p, i) => `[${i + 1}] ${p.file}: ${p.path}\n${p.text}`).join("\n\n");
  return [
    {
      role: "system" as const,
      content:
        "You answer questions about the lm-evaluation-harness using only the numbered passages. " +
        "Cite the passages you used like [1] after the sentence they support. Be brief: at most 180 words. " +
        "A code example counts as an answer: show how it does what was asked. When a passage gives a list " +
        "or checklist, cover all of its items. Passages that are only about a similar topic do not answer " +
        "the question. Never use outside knowledge. If the passages do not contain the answer, reply with " +
        "exactly: NOT_FOUND",
    },
    { role: "user" as const, content: `Passages:\n\n${sources}\n\nQuestion: ${question}` },
  ];
}

// An answer that cites nothing real cannot be checked by the reader, so it is not shown.
export function check(reply: string, count: number): { answer: string; cited: number[] } {
  const text = reply.trim();
  const cited = [...new Set([...text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])))]
    .filter((n) => n >= 1 && n <= count)
    .sort((a, b) => a - b);
  if (!text || text.includes("NOT_FOUND") || cited.length === 0) return { answer: NOT_FOUND, cited: [] };
  return { answer: text.replace(/\[(\d+)\]/g, (m, n) => (cited.includes(Number(n)) ? m : "")), cited };
}

export async function generateStream(ai: Ai, question: string, passages: Chunk[]) {
  return (await ai.run(ANSWER_MODEL, {
    messages: messages(question, passages),
    max_tokens: 400,
    temperature: 0,
    stream: true,
  })) as unknown as ReadableStream<Uint8Array>;
}

export async function generate(ai: Ai, question: string, passages: Chunk[]): Promise<string> {
  const out = (await ai.run(ANSWER_MODEL, {
    messages: messages(question, passages),
    max_tokens: 400,
    temperature: 0,
  })) as { response?: string };
  return out.response ?? "";
}
