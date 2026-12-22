// Embeddings come from Workers AI and are stored in Vectorize.
export const MODEL = "@cf/baai/bge-base-en-v1.5"; // 768 dimensions
// The model's authors recommend this prefix on search queries, not on passages.
const QUERY_PREFIX = "Represent this sentence for searching relevant passages: ";

export type Env = { AI: Ai; VECTORIZE: VectorizeIndex };

export async function embed(ai: Ai, texts: string[]): Promise<number[][]> {
  const out = (await ai.run(MODEL, { text: texts, pooling: "cls" })) as { data: number[][] };
  return out.data;
}

export async function vectorSearch(env: Env, query: string, limit: number) {
  const [vector] = await embed(env.AI, [QUERY_PREFIX + query]);
  const { matches } = await env.VECTORIZE.query(vector, { topK: limit });
  return matches.map((m) => ({ id: m.id, score: m.score }));
}

// Reciprocal rank fusion: merges ranked lists without comparing their unlike scores.
export function fuse(lists: string[][], k = 60): { id: string; score: number }[] {
  const scores = new Map<string, number>();
  for (const list of lists) {
    list.forEach((id, rank) => scores.set(id, (scores.get(id) ?? 0) + 1 / (k + rank + 1)));
  }
  return [...scores].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score);
}
