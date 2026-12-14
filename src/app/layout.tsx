import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { content } from "@/lib/content";
import { BriefcaseIcon, CodeIcon, MailIcon, ScholarIcon } from "@/components/Icons";

// Pretendard (SIL OFL 1.1), self-hosted so the site needs no external font service.
const sans = localFont({ src: "./fonts/PretendardVariable.woff2", variable: "--font-sans", weight: "45 920", display: "swap" });

const p = content.profile;
const name = p.name ?? "Chaewon Jeong";

export const metadata: Metadata = {
  title: name,
  description: p.intro ?? "Research website",
};

const MENU = [
  { href: "#about", label: "About" },
  { href: "#research", label: "Research" },
  { href: "#experience", label: "Experience" },
  { href: "#honors", label: "Honors" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  const L = p.links ?? {};
  return (
    <html lang="en" className={sans.variable}>
      <body>
        <div className="window">
          <div className="titlebar" aria-hidden="true">
            <span /><span /><span />
          </div>
          <div className="layout">
            <aside className="sidebar">
              <a href="#about" className="name" style={{ color: "inherit" }}>{name}</a>
              {p.photo && <img className="photo" src={p.photo} alt={`Portrait of ${name}`} width={290} height={362} />}
              <nav className="menu" aria-label="Sections">
                {MENU.map((m) => <a key={m.href} href={m.href}>{m.label}</a>)}
                {p.cv && <a href={p.cv} target="_blank" rel="noopener">CV ↗</a>}
              </nav>
              <div className="icons">
                {L.linkedin && <a href={L.linkedin} aria-label="LinkedIn" title="LinkedIn"><BriefcaseIcon /></a>}
                {L.github && <a href={L.github} aria-label="GitHub" title="GitHub"><CodeIcon /></a>}
                {L.scholar && <a href={L.scholar} aria-label="Google Scholar" title="Google Scholar"><ScholarIcon /></a>}
                {p.email && <a href={`mailto:${p.email}`} aria-label="Email" title={p.email}><MailIcon /></a>}
              </div>
              <div className="copy">© {(content.syncedAt ?? "2026").slice(0, 4)} {name}</div>
            </aside>
            <main className="content">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
