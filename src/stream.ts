import { within } from "./reliable.ts";

// Turns the model's event stream into text pieces. Workers AI sends `response`; some models send OpenAI-style deltas.
export async function* pieces(body: ReadableStream<Uint8Array>, idleMs = 15_000): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    // A stream that goes quiet is treated as failed rather than waited on for ever.
    const { done, value } = await within(reader.read(), idleMs);
    buffer += done ? "\n" : decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop()!;
    for (const line of lines) {
      const data = line.startsWith("data:") ? line.slice(5).trim() : "";
      if (!data || data === "[DONE]") continue;
      const event = JSON.parse(data) as { response?: unknown; choices?: { delta?: { content?: string } }[] };
      const text = event.response ?? event.choices?.[0]?.delta?.content;
      // A token that is a number can arrive as a number rather than a string.
      if (typeof text === "string" || typeof text === "number") yield String(text);
    }
    if (done) return;
  }
}
