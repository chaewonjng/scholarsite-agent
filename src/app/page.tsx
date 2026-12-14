import Guide from "@/components/Guide";
import { BriefcaseIcon, CodeIcon, FileIcon, MailIcon, ScholarIcon } from "@/components/Icons";
import { anchor, content, fmtMonth } from "@/lib/content";

const SUGGESTIONS = [
  "Has she worked on LLM interpretability?",
  "What has she published?",
  "Does she have teaching experience?",
  "Any research in finance?",
];

export default function Home() {
  const p = content.profile;
  const L = p.links ?? {};
  return (
    <>
      <section className="hero">
        {p.photo && <img className="avatar" src={p.photo} alt={`Photo of ${p.name}`} width={150} height={150} />}
        <div>
          <h1>{p.name ?? "Chaewon Jeong"}</h1>
          {p.affiliation && <div className="role">{p.affiliation}</div>}
          <div className="icons">
            {p.email && <a className="icon-link" href={`mailto:${p.email}`} aria-label="Email" title={p.email}><MailIcon /></a>}
            {L.scholar && <a className="icon-link" href={L.scholar} aria-label="Google Scholar" title="Google Scholar"><ScholarIcon /></a>}
            {L.github && <a className="icon-link" href={L.github} aria-label="GitHub" title="GitHub"><CodeIcon /></a>}
            {L.linkedin && <a className="icon-link" href={L.linkedin} aria-label="LinkedIn" title="LinkedIn"><BriefcaseIcon /></a>}
            {p.cv && <a className="icon-link cv" href={p.cv} aria-label="CV (PDF)"><FileIcon /> CV</a>}
          </div>
        </div>
      </section>

      {p.intro && <p className="intro">{p.intro}</p>}

      <Guide suggestions={SUGGESTIONS} />

      {p.bio && (
        <>
          <h2>About</h2>
          <p>{p.bio}</p>
        </>
      )}
      {!!p.interests?.length && (
        <ul className="chips" aria-label="Research interests">
          {p.interests.map((i) => <li key={i} className="chip">{i}</li>)}
        </ul>
      )}

      <h2>News</h2>
      {content.news.length ? (
        <ul className="news">
          {[...content.news].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")).map((n) => (
            <li key={n.sourceId} id={anchor(n.sourceId)} className="entry">
              <span className="when">{fmtMonth(n.date)}</span>
              <span>{n.title}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">No news yet.</p>
      )}
    </>
  );
}
