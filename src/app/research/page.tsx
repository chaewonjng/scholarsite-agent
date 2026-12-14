import type { Metadata } from "next";
import { anchor, content, type Pub } from "@/lib/content";

export const metadata: Metadata = { title: "Research" };

// Bold the site owner's name in author lists, as academic sites usually do.
function Authors({ text }: { text: string }) {
  const me = "Jeong, C.";
  const parts = text.split(me);
  return <>{parts.map((part, i) => <span key={i}>{part}{i < parts.length - 1 && <strong>{me}</strong>}</span>)}</>;
}

function PubEntry({ p, ongoing }: { p: Pub; ongoing?: boolean }) {
  const links = Object.entries(p.links ?? {});
  return (
    <article className="entry" id={anchor(p.sourceId)}>
      <h3>
        {p.title}
        {ongoing && <span className="badge">Ongoing</span>}
      </h3>
      <div className="sub">
        {p.authors && <><Authors text={p.authors} /> · </>}
        {ongoing ? p.venue : [p.venue, p.year].filter(Boolean).join(", ")}
      </div>
      {p.summary && <p>{p.summary}</p>}
      {links.length > 0 && (
        <p className="sub">{links.map(([k, v]) => <a key={k} href={v} style={{ marginRight: 12 }}>[{k}]</a>)}</p>
      )}
    </article>
  );
}

export default function Research() {
  const { ongoing, publications, projects } = content;
  return (
    <>
      <h1>Research</h1>
      {content.profile.interests?.length ? (
        <p className="sub" style={{ marginTop: 8 }}>Interests: {content.profile.interests.join(" · ")}</p>
      ) : null}

      <h2>Ongoing Research</h2>
      {ongoing.length ? ongoing.map((p) => <PubEntry key={p.sourceId} p={p} ongoing />) : <p className="empty">Nothing listed yet.</p>}

      <h2>Publications</h2>
      {publications.length ? publications.map((p) => <PubEntry key={p.sourceId} p={p} />) : <p className="empty">Nothing listed yet.</p>}

      {projects.length > 0 && (
        <>
          <h2>Projects</h2>
          {projects.map((p) => (
            <article className="entry" id={anchor(p.sourceId)} key={p.sourceId}>
              <div className="top"><h3>{p.title}</h3><span className="when">{p.period}</span></div>
              {p.role && <div className="sub">{p.role}</div>}
              {p.summary && <p>{p.summary}</p>}
            </article>
          ))}
        </>
      )}
    </>
  );
}
