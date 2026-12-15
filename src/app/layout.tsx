import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { content } from "@/lib/content";
import Nav from "@/components/Nav";
import Guide from "@/components/Guide";
import PhotoReveal from "@/components/PhotoReveal";
import MenuBar from "@/components/MenuBar";
import { FileIcon, MailIcon, ScholarIcon } from "@/components/Icons";

// Pretendard (SIL OFL 1.1), self-hosted so the site needs no external font service.
const sans = localFont({ src: "./fonts/PretendardVariable.woff2", variable: "--font-sans", weight: "45 920", display: "swap" });
// Plus Jakarta Sans (SIL OFL 1.1) for the intro line: clean and professional with a slightly friendly roundness.
const display = localFont({ src: "./fonts/PlusJakartaSans-Variable.woff2", variable: "--font-display", weight: "200 800", display: "swap" });
// Source Serif 4 (SIL OFL 1.1) for paper titles, the way journals set them.
const serif = localFont({ src: "./fonts/SourceSerif4-Variable.woff2", variable: "--font-serif", weight: "200 900", display: "swap" });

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
    <html lang="en" className={`${sans.variable} ${display.variable} ${serif.variable}`}>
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
                {[
                  { key: "linkedin", label: "LinkedIn", href: L.linkedin, icon: <img className="brand" src="/icons/linkedin.png" alt="" width={15} height={15} /> },
                  { key: "github", label: "GitHub", href: L.github, icon: <img className="brand" src="/icons/github.png" alt="" width={15} height={15} /> },
                  { key: "scholar", label: "Google Scholar", href: L.scholar, icon: <ScholarIcon /> },
                  { key: "mail", label: "Email", href: p.email ? `mailto:${p.email}` : undefined, icon: <MailIcon /> },
                ].map((x) =>
                  x.href ? (
                    <a key={x.key} className="ico" href={x.href} aria-label={x.label} title={x.label}>{x.icon}</a>
                  ) : (
                    <span key={x.key} className="ico off" title={`${x.label} — coming soon`} aria-hidden="true">{x.icon}</span>
                  ),
                )}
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
