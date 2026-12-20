import { askClaude, askGemini, fallback } from "@/lib/guide-agent";

// Simple in-memory limits. Per serverless instance, so they are a speed bump, not a wall;
// the hard cap is the provider's own quota or spending limit.
const WINDOW_MS = 60_000;
const PER_MINUTE = 8;
const PER_DAY = 60;
const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 86_400_000);
  const lastMinute = list.filter((t) => now - t < WINDOW_MS).length;
  if (lastMinute >= PER_MINUTE || list.length >= PER_DAY) return true;
  list.push(now);
  hits.set(ip, list);
  return false;
}

export const maxDuration = 60;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limited(ip)) return Response.json({ error: "Too many questions for now. Please try again in a minute." }, { status: 429 });

  let question = "";
  try {
    question = String((await req.json()).question ?? "").trim();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  if (!question) return Response.json({ error: "Please type a question." }, { status: 400 });
  question = question.slice(0, 300);

  // Provider: Gemini if GEMINI_API_KEY is set, else Claude if ANTHROPIC_API_KEY is set, else keyword search.
  // Any API error (quota, timeout) falls back to keyword search, so the guide never breaks.
  const gemini = process.env.GEMINI_API_KEY;
  const claude = process.env.ANTHROPIC_API_KEY;
  if (!gemini && !claude) return Response.json(fallback(question));
  // One retry after a short pause (free tier limits are per minute), then keyword search.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return Response.json(gemini ? await askGemini(question, gemini) : await askClaude(question, claude!));
    } catch (e) {
      console.error(`guide agent failed (attempt ${attempt + 1}):`, e instanceof Error ? e.message : e);
      if (attempt === 0) await new Promise((r) => setTimeout(r, 2500));
    }
  }
  return Response.json(fallback(question));
}
