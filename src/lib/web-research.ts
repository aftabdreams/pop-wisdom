/**
 * Free, keyless web research used by the coach engine.
 * Sources: Wikipedia (search + REST summaries), DuckDuckGo Instant Answer,
 * Crossref (peer-reviewed research), Hacker News Algolia (recent discussion),
 * plus optional Tavily (if TAVILY_API_KEY is set — free tier).
 * Server-only. Every call has a short timeout and fails soft.
 */
import type { MentorId, Source } from "@/types";

const UA = "PopWisdom/1.0 (https://pop-wisdom.vercel.app; coaching app)";

export interface ResearchFact {
  /** 1-based index into sources (for [n] citations) */
  n: number;
  kind: NonNullable<Source["kind"]>;
  title: string;
  text: string;
  url: string;
  meta?: string;
}

export interface Research {
  query: string;
  concepts: string[];
  sources: Source[];
  facts: ResearchFact[];
  mentorFact?: ResearchFact;
}

/* ------------------------------------------------------------------ */
/* Query understanding                                                 */
/* ------------------------------------------------------------------ */

const CONCEPTS: [RegExp, string[]][] = [
  [/procrastinat|putting (it|things) off|keep delaying|lazy/i, ["Procrastination"]],
  [/impost[eo]r|fraud|don.?t belong/i, ["Impostor syndrome"]],
  [/public speaking|presentation|stage fright|speech/i, ["Glossophobia", "Public speaking"]],
  [/interview/i, ["Job interview"]],
  [/salary|raise|negotiat/i, ["Negotiation"]],
  [/burn ?out|exhaust|tired|overwork/i, ["Occupational burnout"]],
  [/fail|setback|rejected|rejection|rebuild/i, ["Psychological resilience"]],
  [/grit|persever|long grind|give up|quit/i, ["Grit (personality trait)"]],
  [/confiden|self.?esteem|shy|insecur/i, ["Self-confidence"]],
  [/creative|creativity|writer.?s block|unblock|inspiration|idea/i, ["Creativity", "Writer's block"]],
  [/two choices|decide|decision|choose|stuck between|crossroad|should i (leave|quit|move|take|stay)/i, ["Decision-making", "Analysis paralysis"]],
  [/lead|manag|team|boss/i, ["Leadership"]],
  [/hard conversation|difficult conversation|confront|conflict|argument/i, ["Assertiveness", "Conflict resolution"]],
  [/anx|panic|worr|stress|overthink/i, ["Anxiety", "Psychological stress"]],
  [/fear|scared|afraid/i, ["Fear"]],
  [/debt|broke|budget|sav(e|ing)|money|financ|invest|rich|wealth/i, ["Personal finance"]],
  [/startup|business|entrepreneur|side hustle|company/i, ["Entrepreneurship"]],
  [/career|job|work|promot|office/i, ["Career development"]],
  [/break ?up|heartbr|ex\b|divorce/i, ["Breakup"]],
  [/lonel|alone|isolat/i, ["Loneliness"]],
  [/friend/i, ["Friendship"]],
  [/love|date|dating|partner|relationship|marri/i, ["Interpersonal relationship"]],
  [/family|parent|mother|father|sibling/i, ["Family"]],
  [/habit|routine|consisten/i, ["Habit"]],
  [/motivat|discipline|willpower|self.?control/i, ["Self-control", "Motivation"]],
  [/focus|distract|phone|attention|social media/i, ["Attention"]],
  [/sleep|insomnia/i, ["Sleep hygiene"]],
  [/fit|gym|weight|exercise|health/i, ["Physical fitness"]],
  [/study|exam|learn|school|college/i, ["Learning"]],
  [/purpose|meaning|lost|direction/i, ["Meaning of life", "Ikigai"]],
  [/charm|charisma|influence|persuad/i, ["Charisma", "Persuasion"]],
  [/strategy|compet|win|rival/i, ["Strategy"]],
];

const STOP = new Set(
  "a an and are as at be been but by can could do does doing for from get got had has have how i i'm im if in into is it its just keep like me my myself need of on or so some something that the their them then there these they this to too up us very want was we were what when where which who why will with would you your about after again all also am any because before being between both did each few more most much no nor not now only other our out over own same she should than through under until while whom yourself help really feel feeling things thing make give tell know think going someone important".split(
    " "
  )
);

export function extractKeywords(message: string, max = 6): string[] {
  const words = message
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
  return Array.from(new Set(words)).slice(0, max);
}

export function detectConcepts(message: string): string[] {
  const out: string[] = [];
  for (const [re, concepts] of CONCEPTS) {
    if (re.test(message)) out.push(...concepts);
    if (out.length >= 3) break;
  }
  return Array.from(new Set(out)).slice(0, 3);
}

export function buildQuery(message: string): { query: string; concepts: string[]; keywords: string[] } {
  const concepts = detectConcepts(message);
  const keywords = extractKeywords(message);
  const query =
    concepts.length > 0
      ? `${concepts.slice(0, 2).join(" + ")} — research, facts & latest`
      : keywords.slice(0, 5).join(" ") || message.slice(0, 60);
  return { query, concepts, keywords };
}

export const MENTOR_WIKI: Record<MentorId, string> = {
  onizuka: "Great Teacher Onizuka",
  tyrion: "Tyrion Lannister",
  walter: "Walter White (Breaking Bad)",
  gandhi: "Mahatma Gandhi",
  hannibal: "Hannibal",
  casanova: "Giacomo Casanova",
  holmes: "Sherlock Holmes",
  musashi: "Miyamoto Musashi",
  yoda: "Yoda",
  cleopatra: "Cleopatra",
  odysseus: "Odysseus",
  curie: "Marie Curie",
  "bruce-lee": "Bruce Lee",
  atticus: "Atticus Finch",
};

/* ------------------------------------------------------------------ */
/* Fetch helpers                                                       */
/* ------------------------------------------------------------------ */

const cache = new Map<string, { at: number; value: unknown }>();
const TTL = 15 * 60 * 1000;

async function getJSON<T>(url: string, timeoutMs = 4500, init?: RequestInit): Promise<T | null> {
  const key = init?.body ? url + String(init.body) : url;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value as T;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      headers: { "User-Agent": UA, Accept: "application/json", ...(init?.headers ?? {}) },
      signal: ctrl.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const value = (await res.json()) as T;
    if (cache.size > 300) cache.clear();
    cache.set(key, { at: Date.now(), value });
    return value;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function firstSentences(text: string, n = 2, maxLen = 340): string {
  const clean = text.replace(/\s+/g, " ").replace(/\s*\([^)]*\)/g, (m) => (m.length > 60 ? "" : m)).trim();
  const parts = clean.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [clean];
  let out = parts.slice(0, n).join("").trim();
  if (out.length > maxLen) out = out.slice(0, maxLen).replace(/\s+\S*$/, "") + "…";
  return out;
}

interface WikiSummary {
  title: string;
  extract?: string;
  type?: string;
  content_urls?: { desktop?: { page?: string } };
}

async function wikiSummary(title: string): Promise<WikiSummary | null> {
  const s = await getJSON<WikiSummary>(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}?redirect=true`
  );
  if (!s?.extract || s.type === "disambiguation") return null;
  return s;
}

async function wikiSearch(q: string, limit = 3): Promise<string[]> {
  const r = await getJSON<{ query?: { search?: { title: string }[] } }>(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=${limit}&srsearch=${encodeURIComponent(q)}`
  );
  return r?.query?.search?.map((x) => x.title) ?? [];
}

interface Paper {
  title: string;
  journal?: string;
  year?: number;
  cites: number;
  url: string;
}

async function crossref(q: string): Promise<Paper[]> {
  const r = await getJSON<{
    message?: {
      items?: {
        title?: string[];
        "container-title"?: string[];
        issued?: { "date-parts"?: number[][] };
        URL?: string;
        "is-referenced-by-count"?: number;
      }[];
    };
  }>(
    `https://api.crossref.org/works?rows=12&filter=type:journal-article&select=title,container-title,issued,URL,is-referenced-by-count&mailto=popwisdom@example.com&query.bibliographic=${encodeURIComponent(q)}`,
    5500
  );
  const items = r?.message?.items ?? [];
  return items
    .filter((i) => i.title?.[0] && i.URL && (i.title[0].length < 180))
    .map((i) => ({
      title: i.title![0].replace(/<[^>]+>/g, "").trim(),
      journal: i["container-title"]?.[0],
      year: i.issued?.["date-parts"]?.[0]?.[0],
      cites: i["is-referenced-by-count"] ?? 0,
      url: i.URL!,
    }))
    .sort((a, b) => b.cites - a.cites)
    .slice(0, 2);
}

interface HNHit {
  title?: string;
  url?: string;
  objectID: string;
  points?: number;
  num_comments?: number;
  created_at_i?: number;
}

async function hackerNews(q: string): Promise<HNHit[]> {
  const since = Math.floor(Date.now() / 1000) - 60 * 60 * 24 * 365 * 2;
  const r = await getJSON<{ hits?: HNHit[] }>(
    `https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=10&numericFilters=created_at_i>${since},points>20&query=${encodeURIComponent(q)}`
  );
  return (r?.hits ?? [])
    .filter((h) => h.title)
    .sort((a, b) => (b.points ?? 0) - (a.points ?? 0))
    .slice(0, 2);
}

async function duckduckgo(q: string): Promise<{ heading: string; text: string; url: string } | null> {
  const r = await getJSON<{ Heading?: string; AbstractText?: string; AbstractURL?: string; Definition?: string; DefinitionURL?: string }>(
    `https://api.duckduckgo.com/?format=json&no_html=1&skip_disambig=1&no_redirect=1&q=${encodeURIComponent(q)}`,
    3500
  );
  if (!r) return null;
  if (r.AbstractText && r.AbstractURL) return { heading: r.Heading || q, text: r.AbstractText, url: r.AbstractURL };
  if (r.Definition && r.DefinitionURL) return { heading: r.Heading || q, text: r.Definition, url: r.DefinitionURL };
  return null;
}

async function tavily(q: string): Promise<{ title: string; url: string; content: string }[]> {
  const key = process.env.TAVILY_API_KEY;
  if (!key) return [];
  const r = await getJSON<{ results?: { title: string; url: string; content: string }[] }>(
    "https://api.tavily.com/search",
    7000,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ query: q, max_results: 4, search_depth: "basic", topic: "general" }),
    }
  );
  return r?.results?.slice(0, 4) ?? [];
}

function relativeDate(unix?: number): string {
  if (!unix) return "recently";
  const days = Math.floor((Date.now() / 1000 - unix) / 86400);
  if (days < 1) return "today";
  if (days < 2) return "yesterday";
  if (days < 45) return `${days} days ago`;
  const months = Math.round(days / 30);
  if (months < 18) return `${months} months ago`;
  return `${Math.round(months / 12)} years ago`;
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export async function gatherResearch(message: string, mentorId: MentorId): Promise<Research> {
  const { query, concepts, keywords } = buildQuery(message);
  const kw = keywords.slice(0, 5).join(" ");
  const primary = concepts[0] ?? kw;
  const researchQ = concepts[0] ?? kw;

  const [conceptSummaries, searchTitles, papers, hn, ddg, tav, mentorSummary] = await Promise.all([
    Promise.all(concepts.slice(0, 2).map(wikiSummary)),
    kw && concepts.length < 2 ? wikiSearch(kw, 3) : Promise.resolve([] as string[]),
    researchQ ? crossref(researchQ) : Promise.resolve([] as Paper[]),
    primary ? hackerNews(primary) : Promise.resolve([] as HNHit[]),
    primary ? duckduckgo(primary) : Promise.resolve(null),
    tavily(message.slice(0, 300)),
    wikiSummary(MENTOR_WIKI[mentorId]),
  ]);

  const seenTitles = new Set(
    conceptSummaries.filter(Boolean).map((s) => s!.title.toLowerCase())
  );
  seenTitles.add(MENTOR_WIKI[mentorId].toLowerCase());
  const extraTitles = searchTitles.filter((t) => !seenTitles.has(t.toLowerCase())).slice(0, concepts.length ? 1 : 2);
  const extraSummaries = await Promise.all(extraTitles.map(wikiSummary));

  const sources: Source[] = [];
  const facts: ResearchFact[] = [];
  const seenUrls = new Set<string>();
  const add = (src: Source, fact: Omit<ResearchFact, "n">): ResearchFact | null => {
    if (seenUrls.has(src.url)) return null;
    seenUrls.add(src.url);
    sources.push(src);
    const f = { ...fact, n: sources.length };
    return f;
  };

  for (const t of tav) {
    const f = add(
      { title: t.title, url: t.url, kind: "web", snippet: firstSentences(t.content, 1, 160) },
      { kind: "web", title: t.title, text: firstSentences(t.content, 2), url: t.url }
    );
    if (f) facts.push(f);
  }

  for (const s of [...conceptSummaries, ...extraSummaries]) {
    if (!s) continue;
    const url = s.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(s.title)}`;
    const f = add(
      { title: `${s.title} — Wikipedia`, url, kind: "wikipedia", snippet: firstSentences(s.extract!, 1, 160) },
      { kind: "wikipedia", title: s.title, text: firstSentences(s.extract!, 2), url }
    );
    if (f) facts.push(f);
  }

  if (ddg && !Array.from(seenUrls).some((u) => u.includes(ddg.url.split("/").pop() ?? "§"))) {
    const f = add(
      { title: `${ddg.heading} — DuckDuckGo answer`, url: ddg.url, kind: "answer", snippet: firstSentences(ddg.text, 1, 160) },
      { kind: "answer", title: ddg.heading, text: firstSentences(ddg.text, 2), url: ddg.url }
    );
    if (f) facts.push(f);
  }

  for (const p of papers) {
    const meta = [p.journal, p.year].filter(Boolean).join(", ");
    const f = add(
      { title: `${p.title}${meta ? ` (${meta})` : ""}`, url: p.url, kind: "research" },
      {
        kind: "research",
        title: p.title,
        text: `Peer-reviewed study${p.journal ? ` in *${p.journal}*` : ""}${p.year ? ` (${p.year})` : ""}, cited ${p.cites.toLocaleString("en-US")} times by other researchers.`,
        url: p.url,
        meta,
      }
    );
    if (f) facts.push(f);
  }

  for (const h of hn) {
    const url = h.url || `https://news.ycombinator.com/item?id=${h.objectID}`;
    const f = add(
      { title: `${h.title} — Hacker News`, url, kind: "discussion" },
      {
        kind: "discussion",
        title: h.title!,
        text: `${h.points ?? 0} upvotes and ${h.num_comments ?? 0} comments on Hacker News, posted ${relativeDate(h.created_at_i)}.`,
        url,
      }
    );
    if (f) facts.push(f);
  }

  let mentorFact: ResearchFact | undefined;
  if (mentorSummary) {
    const url =
      mentorSummary.content_urls?.desktop?.page ??
      `https://en.wikipedia.org/wiki/${encodeURIComponent(mentorSummary.title)}`;
    const f = add(
      { title: `${mentorSummary.title} — Wikipedia`, url, kind: "wikipedia" },
      { kind: "wikipedia", title: mentorSummary.title, text: firstSentences(mentorSummary.extract!, 1, 280), url }
    );
    if (f) mentorFact = f;
  }

  return { query, concepts, sources, facts, mentorFact };
}
