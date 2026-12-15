"use client";
import { useEffect, useState } from "react";

export type Card = {
  id: string; anchor: string; group: string; tag: string; meta?: string;
  title: string; sub?: string; caption?: string; cover?: { big: string; small?: string }; links?: [string, string][];
  image?: { src: string; alt: string; fit?: "top" | "center" }; abstract?: string; paper?: boolean;
};

/** A page like the reference "Projects" grid: filter tabs + two-column cards with a short caption. */
export default function CardGrid({ cards, groups }: { cards: Card[]; groups: string[] }) {
  const tabs = ["All", ...groups.filter((g) => cards.some((c) => c.group === g))];
  const [active, setActive] = useState("All");

  useEffect(() => {
    const open = () => {
      const hash = window.location.hash.slice(1);
      if (!cards.some((c) => c.anchor === hash)) return;
      setActive("All");
      requestAnimationFrame(() => {
        const el = document.getElementById(hash);
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
        el?.classList.add("flash"); // briefly highlight the item the guide pointed to
        setTimeout(() => el?.classList.remove("flash"), 2200);
      });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [cards]);

  const shown = cards.filter((c) => active === "All" || c.group === active);
  return (
    <>
      {tabs.length > 2 && (
        <div className="filters" role="tablist">
          {tabs.map((t) => <button key={t} role="tab" aria-selected={active === t} onClick={() => setActive(t)}>{t}</button>)}
        </div>
      )}
      <div className="grid">
        {shown.map((c) => (
          <article className={`card${c.paper ? " paper" : ""}`} id={c.anchor} key={c.id}>
            <div className="card-head">
              <h3>{c.title}</h3>
              <div className="tag-meta">
                <span className="tagbox"># {c.tag}</span>
                {c.meta && <span className="meta">{c.meta}</span>}
              </div>
            </div>
            {c.image ? (
              <div className="cover cover-img">
                <img src={c.image.src} alt={c.image.alt} loading="lazy" style={{ objectPosition: c.image.fit === "top" ? "50% 0" : "50% 50%" }} />
              </div>
            ) : c.cover && (
              <div className="cover" aria-hidden="true">
                <span className="cover-big">{c.cover.big}</span>
                {c.cover.small && <span className="cover-small">{c.cover.small}</span>}
              </div>
            )}
            {c.sub && <div className="sub">{c.sub}</div>}
            {c.caption && <p className="caption">{c.caption}</p>}
            {c.abstract && (
              <details className="abstract">
                <summary>Abstract</summary>
                <p>{c.abstract}</p>
              </details>
            )}
            {!!c.links?.length && <p className="links">{c.links.map(([k, v]) => <a key={k} href={v} target="_blank" rel="noopener">{k === "paper" ? "Read the paper" : k} ↗</a>)}</p>}
          </article>
        ))}
      </div>
    </>
  );
}
