"use client";
import { useEffect, useRef, useState } from "react";

type Item = { id: string; title: string; href: string; list: string };
type Result = {
  answer: string; items: Item[]; followUps: string[]; notInRecord: boolean;
  mode: "claude" | "fallback"; trace: { step: string; detail: string }[];
};
type Msg = { from: "me" | "guide"; text: string; res?: Result };

const SECTION: Record<string, string> = {
  ongoing: "Ongoing", publications: "Publication", projects: "Project",
  timeline: "Experience", honors: "Honor", news: "News",
};
const STARTERS = ["What has she published?", "Does she have teaching experience?", "Any research in finance?"];

/** Ask a question from anywhere on the site (e.g. the keyword highlights on Home). */
export function askGuide(q: string) {
  window.dispatchEvent(new CustomEvent("guide:ask", { detail: q }));
}

/** iMessage-style guide pinned to the bottom-right of the window. */
export default function Guide() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    setOpen(true); setBusy(true); setQ("");
    setMsgs((m) => [...m, { from: "me", text }]);
    try {
      const r = await fetch("/api/guide", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: text }) });
      const data = await r.json();
      setMsgs((m) => [...m, r.ok ? { from: "guide", text: data.answer, res: data } : { from: "guide", text: data.error ?? "Something went wrong." }]);
    } catch {
      setMsgs((m) => [...m, { from: "guide", text: "The guide is unavailable right now — the menu on the left still works." }]);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const h = (e: Event) => ask((e as CustomEvent<string>).detail);
    window.addEventListener("guide:ask", h);
    return () => window.removeEventListener("guide:ask", h);
  });
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, busy]);

  const last = [...msgs].reverse().find((m) => m.res)?.res;
  const chips = last?.followUps?.length ? last.followUps : STARTERS;

  return (
    <div className={`guide ${open ? "is-open" : ""}`}>
      {open && (
        <div className="chat" role="log" aria-live="polite" aria-label="Guide conversation">
          <div className="chat-head">
            <span>Guide · answers only from this site</span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close guide">×</button>
          </div>
          <div className="chat-body">
            <div className="bubble guide-b">Hi! Ask me about Chaewon&apos;s research, experience or awards — I&apos;ll point you to the right page.</div>
            {msgs.map((m, i) => (
              <div key={i} className={`bubble ${m.from === "me" ? "me-b" : "guide-b"}`}>
                {m.text}
                {m.res && m.res.items.length > 0 && (
                  <ul>{m.res.items.map((it) => <li key={it.id}><a href={it.href}>{it.title}</a> <span>· {SECTION[it.list] ?? it.list}</span></li>)}</ul>
                )}
                {m.res && (
                  <details>
                    <summary>{m.res.mode === "claude" ? "AI guide" : "keyword search"} · how it found this</summary>
                    <ol>{m.res.trace.map((t, j) => <li key={j}><b>{t.step}</b> <code>{t.detail}</code></li>)}</ol>
                  </details>
                )}
              </div>
            ))}
            {busy && <div className="bubble guide-b typing" aria-label="Guide is typing"><i /><i /><i /></div>}
            <div ref={end} />
          </div>
          <div className="chips">
            {chips.map((s) => <button key={s} type="button" onClick={() => ask(s)} disabled={busy}>{s}</button>)}
          </div>
        </div>
      )}
      <form className="ask-bar" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <label htmlFor="guide-q" className="sr-only">Ask about my work</label>
        <input id="guide-q" value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setOpen(true)}
          maxLength={300} placeholder="Ask About My Work!" autoComplete="off" />
        <button className="send" disabled={busy || !q.trim()} aria-label="Send">↑</button>
      </form>
    </div>
  );
}
