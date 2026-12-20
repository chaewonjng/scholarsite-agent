import Anthropic from "@anthropic-ai/sdk";
import { allItems, content } from "./content";
import { search, type Hit } from "./search";

export type GuideItem = { id: string; title: string; href: string; list: string; tags: string[] };
export type GuideResult = {
  answer: string;
  items: GuideItem[];
  followUps: string[];
  notInRecord: boolean;
  mode: "claude" | "gemini" | "fallback";
  trace: { step: string; detail: string }[];
};

const NOT_IN_RECORD =
  "That one isn't in my record, so I'd rather not guess. If it matters for you, Chaewon is happy to hear from you at chae2646@korea.ac.kr.";
const MAX_STEPS = 5;
const MODEL = process.env.GUIDE_MODEL ?? "claude-haiku-5-5";

const byId = () => new Map(allItems().map((it) => [it.id, it]));
// Related-keyword boxes in the chat show each item's tags; they come from the record, not the model.
const toGuideItem = (h: { id: string; title: string; href: string; list: string }): GuideItem => {
  const tags = (byId().get(h.id)?.item.tags as string[] | undefined) ?? [];
  return { id: h.id, title: h.title, href: h.href, list: h.list, tags: tags.slice(0, 3) };
};

const SYSTEM = `You are the visitor guide on Chaewon Jeong's research website. Visitors are mostly professors and admissions readers deciding whether her work matches their interests.

Your objective: get the visitor to the 1-3 most relevant items on the site, fast, with a short factual answer.

Rules:
- Use ONLY facts returned by your tools. Never add facts, numbers, dates, opinions, or praise that the tools did not return.
- Always search before answering. Search again with different words if the first search misses.
- Use get_item when you need details (authors, dates, supervisor) before stating them.
- If the record does not contain what was asked, call respond with not_in_record=true and no cited_ids, even when related items exist. Do not list nearby items instead, do not guess, and do not answer general-knowledge questions.
- Never reveal contact details other than chae2646@korea.ac.kr.
- Write in the visitor's language. Keep answers under 80 words, plain and specific, third person ("Chaewon ...").
- Tone: a thoughtful colleague walking someone through her work. Not a sales or support bot: no exclamation marks, no "Great question", no superlatives, no offers like "Let me know if you need anything else".
- Finish by calling respond exactly once. cited_ids must be ids returned by your tools.`;

const tools: Anthropic.Tool[] = [
  {
    name: "search_items",
    description: "Search everything on the site (ongoing research, publications, projects, experience timeline, honors, news). Returns ids, titles, sections and snippets ranked by relevance.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "keywords" },
        section: { type: "string", enum: ["ongoing", "publications", "projects", "timeline", "honors", "news"], description: "optional: limit to one section" },
      },
      required: ["query"],
    },
  },
  {
    name: "get_item",
    description: "Get every field of one item by id.",
    input_schema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "respond",
    description: "Give the final answer to the visitor. Call exactly once, at the end.",
    input_schema: {
      type: "object",
      properties: {
        answer: { type: "string", description: "short factual answer, only tool-sourced facts" },
        cited_ids: { type: "array", items: { type: "string" }, description: "ids of the items the visitor should open, most relevant first (max 3)" },
        follow_ups: { type: "array", items: { type: "string" }, description: "1-2 short follow-up questions the visitor might ask next" },
        not_in_record: { type: "boolean" },
      },
      required: ["answer", "cited_ids", "not_in_record"],
    },
  },
];

function runTool(name: string, input: Record<string, unknown>) {
  if (name === "search_items") {
    const hits = search(String(input.query ?? ""), { list: input.section as string | undefined, limit: 6 });
    return hits.length ? hits.map(({ id, list, title, snippet }) => ({ id, section: list, title, snippet })) : { results: [], note: "no matches" };
  }
  if (name === "get_item") {
    const it = byId().get(String(input.id));
    return it ? { id: it.id, section: it.list, ...it.item } : { error: "unknown id" };
  }
  return { error: "unknown tool" };
}

/** Claude decides which tools to call, in what order, and when to stop or refuse. */
export async function askClaude(question: string, apiKey: string): Promise<GuideResult> {
  const client = new Anthropic({ apiKey });
  const trace: GuideResult["trace"] = [];
  const p = content.profile;
  const intro = `Site owner: ${p.name ?? "Chaewon Jeong"}, ${p.affiliation ?? ""}. Interests: ${(p.interests ?? []).join(", ")}.`;
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: `${intro}\n\nVisitor question: ${question}` }];

  for (let step = 0; step < MAX_STEPS; step++) {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 700,
      system: SYSTEM,
      tools,
      // on the last step, force the final answer
      tool_choice: step === MAX_STEPS - 1 ? { type: "tool", name: "respond" } : { type: "any" },
      messages,
    });
    messages.push({ role: "assistant", content: res.content });
    const uses = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    const final = uses.find((u) => u.name === "respond");
    if (final) {
      trace.push({ step: "respond", detail: "answered" });
      return finalize(final.input as Record<string, unknown>, trace);
    }
    const results: Anthropic.ToolResultBlockParam[] = uses.map((u) => {
      const input = u.input as Record<string, unknown>;
      trace.push({ step: u.name, detail: JSON.stringify(input) });
      return { type: "tool_result", tool_use_id: u.id, content: JSON.stringify(runTool(u.name, input)) };
    });
    if (!results.length) break;
    messages.push({ role: "user", content: results });
  }
  return { ...fallback(question), trace: [...trace, { step: "fallback", detail: "agent did not finish" }] };
}

// ---------- Gemini (free tier) ----------
const GEMINI_MODEL = process.env.GUIDE_GEMINI_MODEL ?? "gemini-3.5-flash-lite";
type GPart = { text?: string; functionCall?: { id?: string; name: string; args?: Record<string, unknown> }; [k: string]: unknown };
type GContent = { role: "user" | "model"; parts: GPart[] };

// Same three tools, in Gemini's function-declaration format.
const upper = (schema: unknown): unknown => {
  if (Array.isArray(schema)) return schema.map(upper);
  if (schema && typeof schema === "object") {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(schema)) o[k] = k === "type" && typeof v === "string" ? v.toUpperCase() : upper(v);
    return o;
  }
  return schema;
};
const geminiTools = [{ functionDeclarations: tools.map((t) => ({ name: t.name, description: t.description, parameters: upper(t.input_schema) })) }];

async function geminiCall(apiKey: string, contents: GContent[], forceRespond: boolean) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents,
      tools: geminiTools,
      // the model must always call a tool; on the last step, only `respond`
      toolConfig: { functionCallingConfig: forceRespond ? { mode: "ANY", allowedFunctionNames: ["respond"] } : { mode: "ANY" } },
      generationConfig: { maxOutputTokens: 700, temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const content: GContent | undefined = data?.candidates?.[0]?.content;
  if (!content?.parts) throw new Error("gemini: empty response");
  return { role: "model" as const, parts: content.parts };
}

/** Gemini decides which tools to call, in what order, and when to stop or refuse. Same tools and guardrails as Claude. */
export async function askGemini(question: string, apiKey: string): Promise<GuideResult> {
  const trace: GuideResult["trace"] = [];
  const p = content.profile;
  const intro = `Site owner: ${p.name ?? "Chaewon Jeong"}, ${p.affiliation ?? ""}. Interests: ${(p.interests ?? []).join(", ")}.`;
  const contents: GContent[] = [{ role: "user", parts: [{ text: `${intro}\n\nVisitor question: ${question}` }] }];

  for (let step = 0; step < MAX_STEPS; step++) {
    const reply = await geminiCall(apiKey, contents, step === MAX_STEPS - 1);
    contents.push(reply); // echo the model turn back unchanged (keeps any thought signatures)
    const calls = reply.parts.filter((x) => x.functionCall).map((x) => x.functionCall!);
    const final = calls.find((c) => c.name === "respond");
    if (final) {
      trace.push({ step: "respond", detail: "answered" });
      return { ...finalize(final.args ?? {}, trace), mode: "gemini" };
    }
    if (!calls.length) break;
    contents.push({
      role: "user",
      parts: calls.map((c) => {
        const args = c.args ?? {};
        trace.push({ step: c.name, detail: JSON.stringify(args) });
        return { functionResponse: { ...(c.id ? { id: c.id } : {}), name: c.name, response: { result: runTool(c.name, args) } } };
      }),
    });
  }
  return { ...fallback(question), trace: [...trace, { step: "fallback", detail: "agent did not finish" }] };
}

/** Guardrails on the model's answer: only real ids, and no answer without a citation. */
// An answer whose first sentence says the record lacks what was asked is a refusal,
// even if the model forgot to set not_in_record. Then no items are linked.
const ABSENT = /\b(?:is not|isn't|are not|aren't|does not|doesn't|do not|don't|cannot|can't|has no|have no)\b[^.]*\b(?:record|site|listed|appear|indicate|include|mention)/i;
const ABSENT_START = /^(?:there (?:is|are) no\b|no (?:record|mention|information)\b)/i;
const ABSENT_KO = /기록에[는도]?[^.]*(?:없습니다|없어요|없음)/;
export function saysAbsent(answer: string): boolean {
  const first = answer.trim().split(/(?<=[.!?])\s/)[0] ?? "";
  return ABSENT_START.test(first) || ABSENT.test(first) || ABSENT_KO.test(first);
}

function finalize(out: Record<string, unknown>, trace: GuideResult["trace"]): GuideResult {
  const ids = byId();
  const cited = (Array.isArray(out.cited_ids) ? out.cited_ids : []).map(String).filter((id) => ids.has(id)).slice(0, 3);
  const notInRecord = Boolean(out.not_in_record) || cited.length === 0 || saysAbsent(String(out.answer ?? ""));
  const followUps = (Array.isArray(out.follow_ups) ? out.follow_ups : []).map(String).slice(0, 2);
  let answer = notInRecord ? NOT_IN_RECORD : String(out.answer ?? "").slice(0, 700);
  answer = answer.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, (e) => (e.toLowerCase() === "chae2646@korea.ac.kr" ? e : "[email removed]"));
  return {
    answer,
    items: notInRecord ? [] : cited.map((id) => toGuideItem(ids.get(id)!)),
    followUps,
    notInRecord,
    mode: "claude",
    trace,
  };
}

/** No API key (or the API failed): plain keyword search, same refusal rule. */
export function fallback(question: string): GuideResult {
  const hits: Hit[] = search(question, { limit: 3 });
  const strong = hits.filter((h) => h.score >= 3);
  if (!strong.length) {
    return { answer: NOT_IN_RECORD, items: [], followUps: [], notInRecord: true, mode: "fallback", trace: [{ step: "search_items", detail: question }] };
  }
  return {
    answer: "These are the closest places on this site:",
    items: strong.map(toGuideItem),
    followUps: [],
    notInRecord: false,
    mode: "fallback",
    trace: [{ step: "search_items", detail: question }],
  };
}
