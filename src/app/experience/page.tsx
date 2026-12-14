import type { Metadata } from "next";
import { anchor, content, fmtRange } from "@/lib/content";

export const metadata: Metadata = { title: "Experience" };

const GROUPS = [
  { key: "Education", title: "Education" },
  { key: "Research", title: "Research Experience" },
  { key: "Teaching", title: "Teaching" },
  { key: "Service", title: "Service & Leadership" },
];

export default function Experience() {
  return (
    <>
      <h1>Experience</h1>
      {GROUPS.map((g) => {
        const items = content.timeline.filter((t) => t.category === g.key);
        if (!items.length) return null;
        return (
          <section key={g.key}>
            <h2>{g.title}</h2>
            {items.map((t) => (
              <article className="entry" id={anchor(t.sourceId)} key={t.sourceId}>
                <div className="top">
                  <h3>{t.position ?? t.title}</h3>
                  <span className="when">{fmtRange(t.start, t.end)}</span>
                </div>
                <div className="sub">
                  {[t.position && t.title.startsWith(`${t.position}, `) ? t.title.slice(t.position.length + 2) : "", t.organization].filter(Boolean).join(" · ")}
                  {t.supervisor ? ` · Supervisor: ${t.supervisor}` : ""}
                </div>
                {t.summary && <p>{t.summary}</p>}
              </article>
            ))}
          </section>
        );
      })}

      {content.honors.length > 0 && (
        <section>
          <h2>Honors &amp; Awards</h2>
          {content.honors.map((h) => (
            <article className="entry" id={anchor(h.sourceId)} key={h.sourceId}>
              <div className="top"><h3>{h.title}</h3><span className="when">{h.year}</span></div>
              <div className="sub">{h.issuer}</div>
              {h.summary && <p>{h.summary}</p>}
            </article>
          ))}
        </section>
      )}

      {content.profile.skills && (
        <section>
          <h2>Skills</h2>
          <p>{content.profile.skills}</p>
        </section>
      )}
    </>
  );
}
