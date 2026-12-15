import type { Metadata } from "next";
import CardGrid, { type Card } from "@/components/CardGrid";
import { anchor, content } from "@/lib/content";
import { caption } from "@/lib/rich";

export const metadata: Metadata = { title: "Research" };

export default function Research() {
  const pubs: Card[] = [
    ...content.ongoing.map((p) => ({ p, group: "Ongoing" })),
    ...content.publications.map((p) => ({ p, group: "Publications" })),
  ].map(({ p, group }) => ({
    id: p.sourceId,
    anchor: anchor(p.sourceId),
    group,
    tag: group === "Ongoing" ? "Ongoing" : "Paper",
    meta: p.year ? String(p.year) : undefined,
    title: p.title,
    cover: { big: group === "Ongoing" ? "In preparation" : (p.venue ?? "Paper"), small: p.authors },
    sub: group === "Ongoing" ? p.venue : [p.venue, p.role].filter(Boolean).join(" · "),
    caption: caption(p.summary),
    abstract: p.abstract,
    paper: true,
    image: p.thumbnail
      ? { src: p.thumbnail, alt: group === "Ongoing" ? `Poster: ${p.title}` : `Title card: ${p.title}`, fit: group === "Ongoing" ? ("top" as const) : ("center" as const) }
      : undefined,
    links: Object.entries(p.links ?? {}),
  }));
  const projects: Card[] = content.projects.map((p) => ({
    id: p.sourceId, anchor: anchor(p.sourceId), group: "Projects", tag: "Project", meta: p.period,
    title: p.title, sub: p.role, caption: caption(p.summary), links: Object.entries(p.links ?? {}),
  }));
  return (
    <>
      <h1 className="page-title">Research</h1>
      <CardGrid cards={[...pubs, ...projects]} groups={["Publications", "Ongoing", "Projects"]} />
    </>
  );
}
