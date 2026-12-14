import Guide from "@/components/Guide";
import { anchor, content, fmtMonth, fmtRange, type Pub } from "@/lib/content";

const SUGGESTIONS = [
  "Has she worked on LLM interpretability?",
  "What has she published?",
  "Does she have teaching experience?",
  "Any research in finance?",
];

const GROUPS = [
  { key: "Education", title: "Education" },
  { key: "Research", title: "Research Experience" },
  { key: "Teaching", title: "Teaching" },
  { key: "Service", title: "Service & Leadership" },
];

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

/** Highlight the name inside the owner's intro sentence, without changing any of the owner's words. */
function Lead({ text }: { text: string }) {
  const m = text.match(/^(.*?I['’]m\s+)([^,]+)(,.*)$/);
  if (!m) return <p className="lead">{text}</p>;
  return <p className="lead">{m[1]}<span className="hl">{m[2]}</span>{m[3]}</p>;
}

export default function Home() {
  const p = content.profile;
  const news = [...content.news].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const research = [
    ...content.ongoing.map((x) => ({ x, label: "Ongoing" })),
    ...content.publications.map((x) => ({ x, label: "Publication" })),
  ];

  return (
    <>
      <section id="about" style={{ scrollMarginTop: 24 }}>
        <h1 className="sr-only">{p.name ?? "Chaewon Jeong"}</h1>
        {p.intro ? <Lead text={p.intro} /> : null}
        {p.bio && <p className="bio">{p.bio}</p>}
        {!!p.interests?.length && (
          <ul className="tags" aria-label="Research interests">
            {p.interests.map((i) => <li key={i}>{i}</li>)}
          </ul>
        )}
      </section>

      <Guide suggestions={SUGGESTIONS} />

      {news.length > 0 && (
        <section className="section" id="news">
          <h2 className="section-title">News</h2>
          <ul className="news">
            {news.map((n) => (
              <li key={n.sourceId} id={anchor(n.sourceId)}>
                <span className="pill">{fmtMonth(n.date)}</span>
                <span>{n.title}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="section" id="research">
        <h2 className="section-title">Research</h2>
        {research.length ? (
          <div className="cards">{research.map(({ x, label }) => <PubCard key={x.sourceId} p={x} label={label} />)}</div>
        ) : (
          <p className="empty">Nothing listed yet.</p>
        )}
        {content.projects.length > 0 && (
          <div className="cards" style={{ marginTop: 28 }}>
            {content.projects.map((pr) => (
              <article className="card" id={anchor(pr.sourceId)} key={pr.sourceId}>
                <div className="card-head"><span className="tagbox"># Project</span><span className="year">{pr.period}</span></div>
                <h3>{pr.title}</h3>
                {pr.role && <div className="authors">{pr.role}</div>}
                {pr.summary && <p>{pr.summary}</p>}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section" id="experience">
        <h2 className="section-title">Experience</h2>
        {GROUPS.map((g) => {
          const items = content.timeline.filter((t) => t.category === g.key);
          if (!items.length) return null;
          return (
            <div key={g.key}>
              <h3 className="group-title">{g.title}</h3>
              {items.map((t) => (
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
          );
        })}
        {content.timeline.length === 0 && <p className="empty">Nothing listed yet.</p>}
      </section>

      {content.honors.length > 0 && (
        <section className="section" id="honors">
          <h2 className="section-title">Honors &amp; Awards</h2>
          {content.honors.map((h) => (
            <article className="row" id={anchor(h.sourceId)} key={h.sourceId}>
              <div className="when">{h.year}</div>
              <div>
                <h3>{h.title}</h3>
                <div className="sub">{h.issuer}</div>
                {h.summary && <p>{h.summary}</p>}
              </div>
            </article>
          ))}
        </section>
      )}

      <section className="section" id="cv">
        <h2 className="section-title">CV &amp; Skills</h2>
        {p.skills && <p className="bio" style={{ marginTop: 0, marginBottom: 20 }}>{p.skills}</p>}
        {p.cv ? <a className="cv-link" href={p.cv} target="_blank" rel="noopener">Download CV (PDF) ↗</a> : <p className="empty">CV coming soon.</p>}
      </section>

      <p className="footnote">
        Kept up to date by a maintainer agent from my Notion records{content.syncedAt ? ` · last synced ${content.syncedAt.slice(0, 10)}` : ""}.
      </p>
    </>
  );
}
