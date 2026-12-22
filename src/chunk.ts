// Splits a Markdown file into passages, one per heading, so an answer can cite the exact section.
// `path` is the headings above and including this one: it tells search and the model what a passage is about.
export type Chunk = { id: string; file: string; heading: string; anchor: string; path: string; text: string };

export function slug(heading: string): string {
  return heading.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-");
}

export function chunkMarkdown(file: string, markdown: string, maxChars = 2000): Chunk[] {
  const chunks: Chunk[] = [];
  const used = new Map<string, number>();
  let heading = file.replace(/\.md$/, "");
  let anchor = "";
  let lines: string[] = [];
  let fence = false;
  const trail: string[] = [];
  let path = heading;

  const push = (text: string) =>
    chunks.push({ id: `${file}#${chunks.length}`, file, heading, anchor, path, text });

  const flush = () => {
    let part = "";
    for (const paragraph of lines.join("\n").split(/\n{2,}/)) {
      if (part && part.length + paragraph.length > maxChars) {
        push(part.trim());
        part = "";
      }
      part += paragraph + "\n\n";
    }
    if (part.trim()) push(part.trim());
    lines = [];
  };

  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const match = fence ? null : /^(#{1,4})\s+(.*)$/.exec(line);
    if (match) {
      flush();
      heading = match[2].replace(/[`*]/g, "").trim();
      trail.length = match[1].length - 1;
      trail[match[1].length - 1] = heading;
      path = trail.filter(Boolean).join(" > ");
      const base = slug(match[2]);
      const count = used.get(base) ?? 0;
      used.set(base, count + 1);
      anchor = count ? `${base}-${count}` : base;
    } else {
      lines.push(line);
    }
  }
  flush();
  return chunks;
}
