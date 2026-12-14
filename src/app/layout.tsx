import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import Nav from "@/components/Nav";
import { content } from "@/lib/content";

const name = content.profile.name ?? "Chaewon Jeong";

export const metadata: Metadata = {
  title: { default: name, template: `%s · ${name}` },
  description: content.profile.intro ?? "Research website",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="wrap">
            <Link href="/" className="brand">{name}</Link>
            <Nav />
          </div>
        </header>
        <main>
          <div className="wrap">{children}</div>
        </main>
        <footer className="site-footer">
          <div className="wrap">
            Kept up to date by a maintainer agent from my Notion records
            {content.syncedAt ? ` · last synced ${content.syncedAt.slice(0, 10)}` : ""}.
          </div>
        </footer>
      </body>
    </html>
  );
}
