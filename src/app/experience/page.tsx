import type { Metadata } from "next";
import ExperienceTabs from "@/components/ExperienceTabs";
import { content } from "@/lib/content";

export const metadata: Metadata = { title: "Experience" };

export default function Experience() {
  return (
    <>
      <h1 className="page-title">Experience</h1>
      {content.timeline.length ? <ExperienceTabs items={content.timeline} /> : <p className="empty">Nothing listed yet.</p>}
    </>
  );
}
