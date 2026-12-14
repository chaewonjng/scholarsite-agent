import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { content } from "@/lib/content";
import Nav from "@/components/Nav";
import Guide from "@/components/Guide";
import PhotoReveal from "@/components/PhotoReveal";
import MenuBar from "@/components/MenuBar";
import { BriefcaseIcon, CodeIcon, FileIcon, MailIcon, ScholarIcon } from "@/components/Icons";

// Pretendard (SIL OFL 1.1), self-hosted so the site needs no external font service.
const sans = localFont({ src: "./fonts/PretendardVariable.woff2", variable: "--font-sans", weight: "45 920", display: "swap" });

const p = content.profile;
const name = p.name ?? "Chaewon Jeong";
const updated = content.syncedAt
  ? new Date(content.syncedAt).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "Asia/Seoul" })
  : null;

export const metadata: Metadata = {
  title: { default: name, template: `%s · ${name}` },
  description: p.intro?.replace(/\*\*/g, "") ?? "Research website",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const L = p.links ?? {};
  return (
    <html lang="en" className={sans.variable}>
      <body>
        {/* A MacBook-style desktop: menu bar, wallpaper, and one Safari-like window. */}
        <MenuBar name={name} />
        <div className="window">
          <div className="titlebar" aria-hidden="true">
            <div className="lights"><span className="r" /><span className="y" /><span className="g" /></div>
            <div className="urlbar"><svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><rect x="1" y="5" width="8" height="6.5" rx="1.5" fill="currentColor" /><path d="M3 5V3.5a2 2 0 0 1 4 0V5" stroke="currentColor" strokeWidth="1.3" fill="none" /></svg>chaewon-jeong · research</div>
            <div className="lights-spacer" />
          </div>
          <div className="layout">
            <aside className="sidebar">
              <div className="name">{name}</div>
              {p.photo && <PhotoReveal src={p.photo} alt={`Portrait of ${name}`} />}
              <div className="links-row">
                {L.linkedin && <a className="ico" href={L.linkedin} aria-label="LinkedIn" title="LinkedIn"><BriefcaseIcon /></a>}
                {L.github && <a className="ico" href={L.github} aria-label="GitHub" title="GitHub"><CodeIcon /></a>}
                {L.scholar && <a className="ico" href={L.scholar} aria-label="Google Scholar" title="Google Scholar"><ScholarIcon /></a>}
                {p.email && <a className="ico" href={`mailto:${p.email}`} aria-label="Email" title={p.email}><MailIcon /></a>}
                {p.cv && <a className="cv-btn" href={p.cv} download aria-label="Download CV (PDF)"><FileIcon /> CV</a>}
              </div>
              <Nav />
              {updated && <div className="updated">Updated {updated}</div>}
            </aside>
            <div className="content-wrap">
              <main className="content">{children}</main>
              <Guide />
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
