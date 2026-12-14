import type { Metadata } from "next";
import { content } from "@/lib/content";

export const metadata: Metadata = { title: "CV" };

export default function CV() {
  const p = content.profile;
  return (
    <div className="cv-page">
      <div className="cv-head">
        <h1 className="page-title" style={{ margin: 0 }}>CV</h1>
        {p.cv && <a className="cv-link" href={p.cv} download>Download PDF</a>}
      </div>
      {p.skills && <p className="sub" style={{ margin: "6px 0 16px" }}>Skills: {p.skills}</p>}
      {p.cv ? <iframe className="cv-frame" src={p.cv} title="CV (PDF)" /> : <p className="empty">CV coming soon.</p>}
    </div>
  );
}
