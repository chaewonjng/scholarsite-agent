import type { Metadata } from "next";
import { anchor, content, type Pub } from "@/lib/content";

export const metadata: Metadata = { title: "Research" };

// Bold the site owner's name in author lists.
function Authors({ text }: { text: string }) {
  const me = "Jeong, C.";
  const parts = text.split(me);
  return <>{parts.map((part, i) => <span key={i}>{part}{i < parts.length - 1 && <strong>{me}</strong>}</span>)}</>;
}

function PubCard({ p, label }: { p: Pub; label: string }) {
  const links = Object.entries(p.links ?? {});
  return (
    <article className="card" id={anchor(p.sourceId)}>
      <div className="card-head">
        <span className="tagbox"># {label}</span>
        <span className="year">{p.year}</span>
      </div>
      <h3>{p.title}</h3>
      {p.authors && <div className="authors"><Authors text={p.authors} /> · {p.venue}</div>}
      {p.summary && <p>{p.summary}</p>}
      {links.length > 0 && <p>{links.map(([k, v]) => <a key={k} href={v} style={{ marginRight: 14 }}>{k} ↗</a>)}</p>}
    </article>
  );
}

export default function Research() {
  const items = [
    ...content.ongoing.map((x) => ({ x, label: "Ongoing" })),
    ...content.publications.map((x) => ({ x, label: "Publication" })),
  ];
  return (
    <>
      <h1 className="page-title">Research</h1>
      {items.length ? (
        <div className="cards">{items.map(({ x, label }) => <PubCard key={x.sourceId} p={x} label={label} />)}</div>
      ) : <p className="empty">Nothing listed yet.</p>}
      {content.projects.length > 0 && (
        <>
          <h2 className="group-title" style={{ marginTop: 36 }}>Projects</h2>
          <div className="cards">
            {content.projects.map((pr) => (
              <article className="card" id={anchor(pr.sourceId)} key={pr.sourceId}>
                <div className="card-head"><span className="tagbox"># Project</span><span className="year">{pr.period}</span></div>
                <h3>{pr.title}</h3>
                {pr.role && <div className="authors">{pr.role}</div>}
                {pr.summary && <p>{pr.summary}</p>}
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}
