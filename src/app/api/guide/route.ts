import { askClaude, fallback } from "@/lib/guide-agent";

// Simple in-memory limits. Per serverless instance, so they are a speed bump, not a wall;
// the hard cap is the spending limit set on the Anthropic account.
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

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return Response.json(fallback(question));
  try {
    return Response.json(await askClaude(question, key));
  } catch (e) {
    console.error("guide agent failed, using fallback:", e instanceof Error ? e.message : e);
    return Response.json(fallback(question));
  }
}
