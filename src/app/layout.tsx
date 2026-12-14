import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { content } from "@/lib/content";
import Nav from "@/components/Nav";
import { BriefcaseIcon, CodeIcon, MailIcon, ScholarIcon } from "@/components/Icons";

// Pretendard (SIL OFL 1.1), self-hosted so the site needs no external font service.
const sans = localFont({ src: "./fonts/PretendardVariable.woff2", variable: "--font-sans", weight: "45 920", display: "swap" });

const p = content.profile;
const name = p.name ?? "Chaewon Jeong";

export const metadata: Metadata = {
  title: { default: name, template: `%s · ${name}` },
  description: p.intro ?? "Research website",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const L = p.links ?? {};
  return (
    <html lang="en" className={sans.variable}>
      <body>
        {/* A landscape "browser window": sidebar on the left, one section at a time on the right. */}
        <div className="window">
          <div className="titlebar" aria-hidden="true"><span /><span /><span /></div>
          <div className="layout">
            <aside className="sidebar">
              <div className="name">{name}</div>
              {p.photo && <img className="photo" src={p.photo} alt={`Portrait of ${name}`} width={240} height={300} />}
              <Nav />
              <div className="icons">
                {L.linkedin && <a href={L.linkedin} aria-label="LinkedIn" title="LinkedIn"><BriefcaseIcon /></a>}
                {L.github && <a href={L.github} aria-label="GitHub" title="GitHub"><CodeIcon /></a>}
                {L.scholar && <a href={L.scholar} aria-label="Google Scholar" title="Google Scholar"><ScholarIcon /></a>}
                {p.email && <a href={`mailto:${p.email}`} aria-label="Email" title={p.email}><MailIcon /></a>}
              </div>
            </aside>
            <main className="content">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
