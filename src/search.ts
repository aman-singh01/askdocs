// BM25 keyword search. It is the baseline that embedding search has to beat.
import type { Chunk } from "./chunk.ts";

const STOP = new Set(
  "a an and are as at be by can do does for from how i if in is it my of on or should that the this to use what when where which with".split(" "),
);

export function tokens(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((word) => !STOP.has(word))
    .map((word) => (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word));
}

export function buildIndex(chunks: Chunk[]) {
  // The heading is counted twice: it says what the passage is about.
  const docs = chunks.map((c) => tokens(`${c.heading} ${c.heading} ${c.text}`));
  const average = docs.reduce((sum, d) => sum + d.length, 0) / docs.length;
  const counts = docs.map((d) => {
    const map = new Map<string, number>();
    for (const word of d) map.set(word, (map.get(word) ?? 0) + 1);
    return map;
  });
  const seenIn = new Map<string, number>();
  for (const map of counts) for (const word of map.keys()) seenIn.set(word, (seenIn.get(word) ?? 0) + 1);

  return function search(query: string, limit = 5) {
    const words = [...new Set(tokens(query))];
    return chunks
      .map((chunk, i) => {
        let score = 0;
        for (const word of words) {
          const tf = counts[i].get(word);
          if (!tf) continue;
          const n = seenIn.get(word)!;
          const idf = Math.log(1 + (chunks.length - n + 0.5) / (n + 0.5));
          score += (idf * tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * (docs[i].length / average)));
        }
        return { chunk, score };
      })
      .filter((hit) => hit.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  };
}
