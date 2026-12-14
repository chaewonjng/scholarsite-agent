import type { Metadata } from "next";
import { content } from "@/lib/content";

export const metadata: Metadata = { title: "CV" };

export default function CV() {
  const cv = content.profile.cv;
  return (
    <>
      <h1>CV</h1>
      {cv ? (
        <>
          <p style={{ marginTop: 12 }}>
            <a className="btn" href={cv} download style={{ color: "#fff" }}>Download CV (PDF)</a>
          </p>
          <iframe className="cv-frame" src={cv} title="CV (PDF)" />
        </>
      ) : (
        <p className="empty" style={{ marginTop: 12 }}>The CV will be posted here soon.</p>
      )}
    </>
  );
}
