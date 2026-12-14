import type { Metadata } from "next";
import { anchor, content } from "@/lib/content";

export const metadata: Metadata = { title: "Honors" };

export default function Honors() {
  const groups = [
    { title: "Awards", items: content.honors.filter((h) => h.type !== "Scholarship") },
    { title: "Scholarships", items: content.honors.filter((h) => h.type === "Scholarship") },
  ].filter((g) => g.items.length);
  return (
    <>
      <h1 className="page-title">Honors &amp; Awards</h1>
      {groups.length ? (
        <div className="two-col">
          {groups.map((g) => (
            <section key={g.title}>
              <h2 className="group-title">{g.title}</h2>
              {g.items.map((h) => (
                <article className="honor" id={anchor(h.sourceId)} key={h.sourceId}>
                  <div className="card-head" style={{ marginBottom: 2 }}>
                    <h3>{h.title}</h3>
                    <span className="year">{h.year}</span>
                  </div>
                  <div className="sub">{h.issuer}</div>
                  {h.summary && <p>{h.summary}</p>}
                </article>
              ))}
            </section>
          ))}
        </div>
      ) : <p className="empty">Nothing listed yet.</p>}
    </>
  );
}
