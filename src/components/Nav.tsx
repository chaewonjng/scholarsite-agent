"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "About" },
  { href: "/news", label: "News" },
  { href: "/research", label: "Research" },
  { href: "/experience", label: "Experience" },
  { href: "/honors", label: "Honors" },
  { href: "/cv", label: "CV" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="menu" aria-label="Sections">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
