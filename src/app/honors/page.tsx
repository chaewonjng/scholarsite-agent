import type { Metadata } from "next";
import CardGrid, { type Card } from "@/components/CardGrid";
import { anchor, content } from "@/lib/content";
import { caption } from "@/lib/rich";

export const metadata: Metadata = { title: "Honors" };

export default function Honors() {
  const cards: Card[] = content.honors.map((h) => ({
    id: h.sourceId,
    anchor: anchor(h.sourceId),
    group: h.type === "Scholarship" ? "Scholarships" : "Awards",
    tag: h.type === "Scholarship" ? "Scholarship" : "Award",
    meta: h.year,
    title: h.title,
    sub: h.issuer,
    caption: h.summary ? caption(h.summary) : undefined,
    image: h.thumbnail ? { src: h.thumbnail, alt: `Poster for ${h.title}`, fit: "top" as const } : undefined,
  }));
  return (
    <>
      <h1 className="page-title">Honors &amp; Awards</h1>
      <CardGrid cards={cards} groups={["Awards", "Scholarships"]} />
    </>
  );
}
