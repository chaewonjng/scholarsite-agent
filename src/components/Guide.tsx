"use client";
import { useState } from "react";

type Item = { id: string; title: string; href: string; list: string };
type Result = {
  answer: string; items: Item[]; followUps: string[]; notInRecord: boolean;
  mode: "claude" | "fallback"; trace: { step: string; detail: string }[];
};

const SECTION: Record<string, string> = {
  ongoing: "Ongoing research", publications: "Publication", projects: "Project",
  timeline: "Experience", honors: "Honor", news: "News",
};

export default function Guide({ suggestions }: { suggestions: string[] }) {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    setBusy(true); setErr(""); setAsked(text); setRes(null);
    try {
      const r = await fetch("/api/guide", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: text }) });
      const data = await r.json();
      if (!r.ok) setErr(data.error ?? "Something went wrong.");
      else setRes(data);
    } catch {
      setErr("The guide is unavailable right now. The menu above still works.");
    } finally {
      setBusy(false); setQ("");
    }
  }

  return (
    <section className="guide" aria-labelledby="guide-title">
      <h2 id="guide-title" className="guide-title">Ask about my work</h2>
      <p className="hint">Type a topic or method — the guide points you to the most relevant work on this page, and says so when something isn&apos;t in my record.</p>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <label htmlFor="guide-q" className="sr-only">Your question</label>
        <input id="guide-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={300}
          placeholder="e.g. Has she worked on interpretability?" autoComplete="off" />
        <button className="btn" disabled={busy || !q.trim()}>{busy ? "Looking…" : "Ask"}</button>
      </form>
      <div className="suggest" aria-label="Suggested questions">
        {(res?.followUps?.length ? res.followUps : suggestions).map((s) => (
          <button key={s} type="button" onClick={() => ask(s)} disabled={busy}>{s}</button>
        ))}
      </div>

      <div aria-live="polite">
        {err && <p className="answer">{err}</p>}
        {res && (
          <div className="answer">
            <div className="q">“{asked}”</div>
            <p>{res.answer}</p>
            {res.items.length > 0 && (
              <ul>
                {res.items.map((it) => (
                  <li key={it.id}><a href={it.href}>{it.title}</a> <span className="sub">· {SECTION[it.list] ?? it.list}</span></li>
                ))}
              </ul>
            )}
            <div className="meta">
              {res.mode === "claude"
                ? "Answered by an AI guide that only uses the records on this site."
                : "Keyword-search mode: showing the closest matches on this site."}
            </div>
            {res.trace.length > 0 && (
              <details>
                <summary>How the guide found this ({res.trace.length} step{res.trace.length > 1 ? "s" : ""})</summary>
                <ol>{res.trace.map((t, i) => <li key={i}><strong>{t.step}</strong> <code>{t.detail}</code></li>)}</ol>
              </details>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
