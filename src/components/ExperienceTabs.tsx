"use client";
import { useEffect, useState } from "react";
import type { TimelineItem } from "@/lib/content";
import { anchor, fmtRange } from "@/lib/content";

const TABS = [
  { key: "Research", label: "Research" },
  { key: "Teaching", label: "Teaching" },
  { key: "Education", label: "Education" },
  { key: "Service", label: "Leadership" },
];

/** One category at a time, like the project filters in the reference sites. Opens the tab a guide link points to. */
export default function ExperienceTabs({ items }: { items: TimelineItem[] }) {
  const tabs = TABS.filter((t) => items.some((i) => i.category === t.key));
  const [active, setActive] = useState(tabs[0]?.key ?? "Research");

  useEffect(() => {
    const open = () => {
      const hash = window.location.hash.slice(1);
      const hit = items.find((i) => anchor(i.sourceId) === hash);
      if (hit?.category) {
        setActive(hit.category);
        requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "center" }));
      }
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [items]);

  const shown = items.filter((i) => i.category === active);
  return (
    <>
      <div className="filters" role="tablist" aria-label="Experience categories">
        {tabs.map((t) => (
          <button key={t.key} role="tab" aria-selected={active === t.key} onClick={() => setActive(t.key)}>{t.label}</button>
        ))}
      </div>
      <div role="tabpanel">
        {shown.map((t) => (
          <article className="row" id={anchor(t.sourceId)} key={t.sourceId}>
            <div className="when">{fmtRange(t.start, t.end)}</div>
            <div>
              <h3>{t.position ?? t.title}</h3>
              <div className="sub">
                {[t.position && t.title.startsWith(`${t.position}, `) ? t.title.slice(t.position.length + 2) : "", t.organization].filter(Boolean).join(" · ")}
                {t.supervisor ? ` · ${t.supervisor}` : ""}
              </div>
              {t.summary && <p>{t.summary}</p>}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
