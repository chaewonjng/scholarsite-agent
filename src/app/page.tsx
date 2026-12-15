import Link from "next/link";
import Keywords from "@/components/Keywords";
import { MegaphoneIcon } from "@/components/Icons";
import { anchor, content, fmtMonth, type Pub } from "@/lib/content";
import { Rich, caption } from "@/lib/rich";

/** Highlight the name inside the owner's intro, keeping every word as written in Notion. */
function Lead({ text }: { text: string }) {
  const m = text.match(/^(.*?I['’]m\s+)([^,]+)(,.*)$/);
  if (!m) return <h1 className="lead"><Rich text={text} /></h1>;
  return <h1 className="lead">{m[1]}<span className="hl">{m[2]}</span><Rich text={m[3]} /></h1>;
}

function Authors({ text }: { text: string }) {
  const me = "Jeong, C.";
  const parts = text.split(me);
  return <>{parts.map((part, i) => <span key={i}>{part}{i < parts.length - 1 && <strong>{me}</strong>}</span>)}</>;
}

function PubRow({ p, ongoing }: { p: Pub; ongoing?: boolean }) {
  return (
    <li className="pub-row">
      <Link href={`/research#${anchor(p.sourceId)}`} className="pub-thumb" aria-hidden="true" tabIndex={-1}>
        {p.thumbnail ? <img src={p.thumbnail} alt="" loading="lazy" style={{ objectPosition: ongoing ? "50% 0" : "50% 50%" }} /> : <span>{p.venue}</span>}
      </Link>
      <div>
        <div className="pub-venue">{ongoing ? "In preparation" : p.venue} {p.year}</div>
        <Link href={`/research#${anchor(p.sourceId)}`} className="pub-title">{p.title}</Link>
        {p.authors && <div className="pub-authors"><Authors text={p.authors} /></div>}
        {p.links?.paper && <a className="pub-link" href={p.links.paper} target="_blank" rel="noopener">Paper ↗</a>}
      </div>
    </li>
  );
}

export default function Home() {
  const p = content.profile;
  const latest = content.publications[0] ?? content.ongoing[0];
  const news = [...content.news].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));

  return (
    <div className="home">
      {p.intro && <Lead text={p.intro} />}
      {p.bio && <p className="bio"><Rich text={p.bio} /></p>}
      {!!p.interests?.length && <Keywords words={p.interests.slice(0, 3)} />}

      {latest && (
        <Link className="bookmark" href={`/research#${anchor(latest.sourceId)}`}>
          <div className="bm-text">
            <div className="bm-label">{content.publications[0] ? "Latest publication" : "Current research"}</div>
            <div className="bm-title">{latest.title}</div>
            <div className="bm-desc">{caption(latest.summary)}</div>
            <div className="bm-meta">{[latest.venue, latest.year].filter(Boolean).join(" · ")}</div>
          </div>
          <div className="bm-thumb" aria-hidden="true">
            {latest.thumbnail ? <img src={latest.thumbnail} alt="" /> : <><span>{latest.venue?.split(" ")[0]}</span><small>{latest.year}</small></>}
          </div>
        </Link>
      )}

      {news.length > 0 && (
        <section className="news-box" aria-labelledby="news-h">
          <h2 id="news-h" className="news-head"><MegaphoneIcon /> News</h2>
          <ul>
            {news.map((n) => (
              <li key={n.sourceId}>
                <span className="news-date">{fmtMonth(n.date)}</span>
                <span className="news-text">
                  {n.links?.link ? <a href={n.links.link} target="_blank" rel="noopener">{n.title}</a> : n.title}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(content.publications.length > 0 || content.ongoing.length > 0) && (
        <section className="home-pubs" aria-labelledby="pubs-h">
          <h2 id="pubs-h" className="section-label">Publications</h2>
          <ul className="pub-list">
            {content.publications.map((x) => <PubRow key={x.sourceId} p={x} />)}
            {content.ongoing.map((x) => <PubRow key={x.sourceId} p={x} ongoing />)}
          </ul>
        </section>
      )}
    </div>
  );
}
