import { allItems, type FlatItem, type Content, content } from "./content";

// Small synonym map so visitors' wording reaches the record's wording.
const SYNONYMS: Record<string, string[]> = {
  interpretability: ["interpretability", "mechanistic", "logit", "lens", "activation", "patching", "hidden", "layer"],
  mechanistic: ["interpretability", "mechanistic", "activation", "patching"],
  reasoning: ["reasoning", "deliberative", "heuristic", "crt", "system", "intuitive", "bias", "cognitive"],
  bias: ["bias", "cognitive", "heuristic", "intuitive", "crt"],
  cognitive: ["cognitive", "bias", "heuristic", "crt", "intuitive"],
  safety: ["safety", "interpretability", "moral", "reasoning"],
  ethics: ["moral", "morality", "ethics", "justice"],
  moral: ["moral", "morality", "justice", "distributive"],
  language: ["linguistic", "language", "languages", "cross"],
  multilingual: ["linguistic", "cross", "language"],
  finance: ["finance", "financial", "cryptocurrency", "volatility", "stablecoin", "econometric"],
  crypto: ["cryptocurrency", "stablecoin", "blockchain", "digital", "currency"],
  teaching: ["teaching", "teaching assistant", "tutor", "lecture", "mentoring", "mentored"],
  ta: ["teaching", "assistant", "tutor"],
  award: ["award", "prize", "scholarship", "honors", "dean"],
  awards: ["award", "prize", "scholarship", "dean"],
  paper: ["paper", "publication", "published", "electronics", "manuscript"],
  papers: ["paper", "publication", "published", "electronics", "manuscript"],
  publication: ["publication", "published", "paper", "electronics"],
  llm: ["llm", "llms", "language", "model", "models"],
  llms: ["llm", "llms", "language", "model"],
  python: ["python", "programming", "scripts", "pipelines"],
  education: ["education", "b.s", "gpa", "coursework", "university"],
  gpa: ["gpa", "coursework", "education"],
  experience: ["research", "intern", "researcher", "assistant"],
  lab: ["lab", "laboratory", "research"],
};
const STOP = new Set("a an the of in on for to and or is are do does did you your have has any with about what which who how me tell show i she her it this that work works there been".split(" "));

export const tokenize = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9가-힣.+ ]+/g, " ").split(/\s+/).filter((t) => t.length > 1 && !STOP.has(t));

export type Hit = { id: string; list: FlatItem["list"]; title: string; href: string; score: number; snippet: string };

export function search(query: string, opts: { list?: string; limit?: number; c?: Content } = {}): Hit[] {
  const q = tokenize(query);
  const expanded = new Set(q.flatMap((t) => [t, ...(SYNONYMS[t] ?? [])]));
  const items = allItems(opts.c ?? content).filter((it) => !opts.list || it.list === opts.list);
  const hits = items.map((it) => {
    const title = it.title.toLowerCase();
    const text = it.text.toLowerCase();
    let score = 0;
    for (const t of expanded) {
      const w = q.includes(t) ? 2 : 1; // exact query words count more than synonyms
      if (title.includes(t)) score += 3 * w;
      else if (text.includes(t)) score += 1 * w;
    }
    return { id: it.id, list: it.list, title: it.title, href: it.href, score, snippet: it.text.slice(0, 220) };
  });
  return hits.filter((h) => h.score > 0).sort((a, b) => b.score - a.score).slice(0, opts.limit ?? 5);
}
