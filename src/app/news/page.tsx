import type { Metadata } from "next";
import { anchor, content, fmtMonth } from "@/lib/content";

export const metadata: Metadata = { title: "News" };

export default function News() {
  const news = [...content.news].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  return (
    <>
      <h1 className="page-title">News</h1>
      {news.length ? (
        <ul className="news">
          {news.map((n) => (
            <li key={n.sourceId} id={anchor(n.sourceId)}>
              <span className="pill">{fmtMonth(n.date)}</span>
              <div>
                <div>{n.links?.link ? <a href={n.links.link}>{n.title}</a> : n.title}</div>
                {n.summary && <div className="sub">{n.summary}</div>}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="empty">No news yet.</p>}
    </>
  );
}
