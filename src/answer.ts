// Writes an answer from retrieved passages only, and checks that it cites them.
import type { Chunk } from "./chunk.ts";

export const ANSWER_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
export const NOT_FOUND = "The documentation passages found do not answer this.";

export function messages(question: string, passages: Chunk[], previous = "") {
  const sources = passages.map((p, i) => `[${i + 1}] ${p.file}: ${p.path}\n${p.text}`).join("\n\n");
  // A follow-up such as "and for chat models?" needs the question it follows.
  const earlier = previous ? `Earlier question, for context only: ${previous}\n\n` : "";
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
    { role: "user" as const, content: `Passages:\n\n${sources}\n\n${earlier}Question: ${question}` },
  ];
}

// Code is left alone: a list or an index there is not a citation.
const CODE = /(```[\s\S]*?(?:```|$)|`[^`\n]*`)/;

// An answer that cites nothing real cannot be checked by the reader, so it is not shown.
export function check(reply: string, count: number): { answer: string; cited: number[] } {
  const real = (n: number) => n >= 1 && n <= count;
  const found = new Set<number>();
  // Odd-numbered parts of the split are code.
  const parts = reply.trim().split(CODE).map((part, i) =>
    i % 2
      ? part
      : part
          // The model sometimes writes [2, 4]; make it [2][4] so that each one counts and can be linked.
          .replace(/\[(\d+(?:\s*,\s*\d+)+)\]/g, (m, list: string) => {
            const numbers = list.split(",").map(Number);
            return numbers.every(real) ? numbers.map((n) => `[${n}]`).join("") : m;
          })
          .replace(/\[(\d+)\]/g, (m, n) => {
            if (!real(Number(n))) return "";
            found.add(Number(n));
            return m;
          }),
  );
  const answer = parts.join("");
  if (!answer || answer.includes("NOT_FOUND") || found.size === 0) return { answer: NOT_FOUND, cited: [] };
  return { answer, cited: [...found].sort((a, b) => a - b) };
}

export async function generateStream(ai: Ai, question: string, passages: Chunk[], previous = "") {
  return (await ai.run(ANSWER_MODEL, {
    messages: messages(question, passages, previous),
    max_tokens: 400,
    temperature: 0,
    stream: true,
  })) as unknown as ReadableStream<Uint8Array>;
}

export async function generate(ai: Ai, question: string, passages: Chunk[], previous = ""): Promise<string> {
  const out = (await ai.run(ANSWER_MODEL, {
    messages: messages(question, passages, previous),
    max_tokens: 400,
    temperature: 0,
  })) as { response?: string };
  return out.response ?? "";
}
