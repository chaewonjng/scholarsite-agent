import type { Metadata } from "next";
import CardGrid, { type Card } from "@/components/CardGrid";
import { anchor, content, fmtRange } from "@/lib/content";
import { caption } from "@/lib/rich";

export const metadata: Metadata = { title: "Experience" };

const LABEL: Record<string, string> = { Research: "Research", Teaching: "Teaching", Education: "Education", Service: "Leadership" };

export default function Experience() {
  const cards: Card[] = content.timeline.map((t) => {
    const place = t.position && t.title.startsWith(`${t.position}, `) ? t.title.slice(t.position.length + 2) : "";
    return {
      id: t.sourceId,
      anchor: anchor(t.sourceId),
      group: LABEL[t.category ?? ""] ?? "Other",
      tag: LABEL[t.category ?? ""] ?? "Other",
      meta: fmtRange(t.start, t.end),
      title: t.position ?? t.title,
      sub: [place, t.organization, t.supervisor].filter(Boolean).join(" · "),
      caption: caption(t.summary, 170),
    };
  });
  return (
    <>
      <h1 className="page-title">Experience</h1>
      <CardGrid cards={cards} groups={["Research", "Teaching", "Education", "Leadership"]} />
    </>
  );
}
