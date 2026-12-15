import Link from "next/link";
import Keywords from "@/components/Keywords";
import { anchor, content, fmtMonth } from "@/lib/content";
import { Rich, caption } from "@/lib/rich";

/** Highlight the name inside the owner's intro, keeping every word as written in Notion. */
function Lead({ text }: { text: string }) {
  const m = text.match(/^(.*?I['’]m\s+)([^,]+)(,.*)$/);
  if (!m) return <h1 className="lead"><Rich text={text} /></h1>;
  return <h1 className="lead">{m[1]}<span className="hl">{m[2]}</span><Rich text={m[3]} /></h1>;
}

export default function Home() {
  const p = content.profile;
  const latest = content.publications[0] ?? content.ongoing[0];
  const latestNews = [...content.news].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))[0];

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

      {latestNews && (
        <p className="latest-news">
          <span className="pill">{fmtMonth(latestNews.date)}</span>
          <Link href={`/news#${anchor(latestNews.sourceId)}`}>{latestNews.title}</Link>
        </p>
      )}
    </div>
  );
}
