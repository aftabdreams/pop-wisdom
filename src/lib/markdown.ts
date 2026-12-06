/**
 * Tiny markdown parser built for read-aloud alignment.
 * Produces blocks of inline segments plus a `spoken` string. Every visible text
 * segment knows its exact offset inside `spoken`, so speech `charIndex` maps
 * straight back to the word on screen. Citation markers like [1] are rendered
 * but never spoken.
 */

export type Inline =
  | { type: "text"; text: string; start: number; bold?: boolean; italic?: boolean; href?: string }
  | { type: "cite"; n: number };

export type BlockType = "h2" | "h3" | "p" | "li" | "oli" | "quote";

export interface Block {
  type: BlockType;
  num?: number;
  inlines: Inline[];
}

export interface ParsedDoc {
  blocks: Block[];
  spoken: string;
  /** sorted start offsets of every spoken word */
  wordStarts: number[];
}

const INLINE_RE =
  /(\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\s\n][^*\n]*\*|_[^_\s\n][^_\n]*_|(?:\[\d{1,2}\])+|\[[^\]\n]+\]\(https?:[^)\s]+\))/g;

function parseInline(src: string, startAt: number): { inlines: Inline[]; text: string } {
  const inlines: Inline[] = [];
  let text = "";
  const pushText = (t: string, extra: Partial<Extract<Inline, { type: "text" }>> = {}) => {
    if (!t) return;
    inlines.push({ type: "text", text: t, start: startAt + text.length, ...extra });
    text += t;
  };
  let last = 0;
  for (const m of Array.from(src.matchAll(INLINE_RE))) {
    const i = m.index ?? 0;
    pushText(src.slice(last, i));
    const tok = m[0];
    if (/^(\[\d{1,2}\])+$/.test(tok)) {
      for (const c of Array.from(tok.matchAll(/\[(\d{1,2})\]/g))) inlines.push({ type: "cite", n: Number(c[1]) });
    } else if (tok.startsWith("**") || tok.startsWith("__")) {
      pushText(tok.slice(2, -2), { bold: true });
    } else if (tok.startsWith("[")) {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (lm) pushText(lm[1], { href: lm[2] });
      else pushText(tok);
    } else {
      pushText(tok.slice(1, -1), { italic: true });
    }
    last = i + tok.length;
  }
  pushText(src.slice(last));
  return { inlines, text };
}

export function parseMarkdown(md: string): ParsedDoc {
  const blocks: Block[] = [];
  let spoken = "";
  const lines = md.replace(/\r/g, "").split("\n");
  let para: string[] = [];

  const addBlock = (type: BlockType, raw: string, num?: number) => {
    const cleaned = raw.replace(/\s+/g, " ").trim();
    if (!cleaned) return;
    const { inlines, text } = parseInline(cleaned, spoken.length);
    blocks.push({ type, inlines, num });
    spoken += text;
    // make TTS pause between blocks (headings / bullets) without shifting offsets
    spoken += /[.!?:;…"”)]$/.test(text.trim()) ? "\n" : ".\n";
  };
  const flush = () => {
    if (para.length) addBlock("p", para.join(" "));
    para = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line.trim()) {
      flush();
      continue;
    }
    if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) {
      flush();
      continue;
    }
    let m: RegExpMatchArray | null;
    if ((m = line.match(/^\s*(#{1,6})\s+(.*)$/))) {
      flush();
      addBlock(m[1].length <= 2 ? "h2" : "h3", m[2].replace(/#+\s*$/, ""));
    } else if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) {
      flush();
      addBlock("li", m[1]);
    } else if ((m = line.match(/^\s*(\d{1,2})[.)]\s+(.*)$/))) {
      flush();
      addBlock("oli", m[2], Number(m[1]));
    } else if ((m = line.match(/^\s*>\s?(.*)$/))) {
      flush();
      addBlock("quote", m[1]);
    } else {
      para.push(line.trim());
    }
  }
  flush();

  const wordStarts: number[] = [];
  for (const b of blocks)
    for (const inl of b.inlines)
      if (inl.type === "text")
        for (const w of Array.from(inl.text.matchAll(/\S+/g))) wordStarts.push(inl.start + (w.index ?? 0));
  return { blocks, spoken, wordStarts };
}

/** Largest word start <= charIndex (or -1). */
export function activeWordStart(wordStarts: number[], charIndex: number): number {
  if (charIndex < 0 || !wordStarts.length) return -1;
  let lo = 0;
  let hi = wordStarts.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (wordStarts[mid] <= charIndex) {
      ans = wordStarts[mid];
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return ans;
}
