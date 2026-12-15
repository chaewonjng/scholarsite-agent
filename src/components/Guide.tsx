"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Item = { id: string; title: string; href: string; list: string; tags?: string[] };
type Result = {
  answer: string; items: Item[]; followUps: string[]; notInRecord: boolean;
  mode: "claude" | "gemini" | "fallback"; trace: { step: string; detail: string }[];
};
type Msg = { from: "me" | "guide"; text: string; res?: Result };

const SECTION: Record<string, string> = {
  ongoing: "Ongoing research", publications: "Publication", projects: "Project",
  timeline: "Experience", honors: "Honor", news: "News",
};
const STARTERS = [
  { label: "interpretability", q: "Has she worked on LLM interpretability?" },
  { label: "publications", q: "What has she published?" },
  { label: "teaching", q: "Does she have teaching experience?" },
  { label: "finance", q: "Any research in finance?" },
  { label: "awards", q: "Has she received any research awards?" },
];

/** Ask a question from anywhere on the site (e.g. the keyword highlights on Home). */
export function askGuide(q: string) {
  window.dispatchEvent(new CustomEvent("guide:ask", { detail: q }));
}

/** iMessage-style guide pinned to the bottom-right of the window. */
export default function Guide() {
  const router = useRouter();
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
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, busy, open]);

  const go = (href: string) => {
    setOpen(false); // fold the chat so the item is visible; the conversation is kept
    const [path, hash] = href.split("#");
    if (window.location.pathname === path && hash) window.location.hash = hash; // same page: fires hashchange
    else router.push(href);
  };

  return (
    <div className={`guide ${open ? "is-open" : ""}`}>
      {open && (
        <div className="chat" role="log" aria-live="polite" aria-label="Guide conversation">
          <div className="chat-head">
            <div className="chat-who"><span className="avatar-dot" aria-hidden="true" /><div><b>A short guide to my work</b><small>it only knows what is on this site</small></div></div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close guide">×</button>
          </div>
          <div className="chat-body">
            <div className="bubble guide-b">
              Hi — glad you stopped by.
            </div>
            <div className="bubble guide-b">
              Tell me what you&apos;re curious about, and I&apos;ll show you where it lives on this site. Or begin with a thread:
              <div className="topic-row">
                {STARTERS.map((s) => <button key={s.label} type="button" className="topic" onClick={() => ask(s.q)} disabled={busy}>{s.label}</button>)}
              </div>
            </div>
            {msgs.map((m, i) => (
              <div key={i} className={`msg msg-${m.from}`}>
                <div className={`bubble ${m.from === "me" ? "me-b" : "guide-b"}`}>{m.text}</div>
                {m.res && m.res.items.length > 0 && <div className="rel-label">where to look</div>}
                {m.res && m.res.items.length > 0 && (
                  <div className="related" aria-label="Related on this site">
                    {m.res.items.map((it) => (
                      <button key={it.id} type="button" className="rel-box" onClick={() => go(it.href)}>
                        <span className="rel-tags">
                          {(it.tags?.length ? it.tags : [SECTION[it.list] ?? it.list]).map((t) => <em key={t}>{t}</em>)}
                        </span>
                        <span className="rel-title">{it.title}</span>
                        <span className="rel-sec">{SECTION[it.list] ?? it.list} →</span>
                      </button>
                    ))}
                  </div>
                )}
                {m.res && m.res.followUps.length > 0 && (
                  <div className="topic-row">{m.res.followUps.map((f) => <button key={f} type="button" className="topic" onClick={() => ask(f)} disabled={busy}>{f}</button>)}</div>
                )}
                {m.res && (
                  <details className="how">
                    <summary>{m.res.mode !== "fallback" ? "AI guide" : "keyword search"} · how it found this</summary>
                    <ol>{m.res.trace.map((t, j) => <li key={j}><b>{t.step}</b> <code>{t.detail}</code></li>)}</ol>
                  </details>
                )}
              </div>
            ))}
            {busy && <div className="bubble guide-b typing" aria-label="Guide is typing"><i /><i /><i /></div>}
            <div ref={end} />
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
