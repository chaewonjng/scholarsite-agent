"use client";
import { useEffect, useState } from "react";

/** A thin macOS-style menu bar above the window (visual only). */
export default function MenuBar({ name }: { name: string }) {
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () =>
      setNow(new Date().toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }));
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="menubar" aria-hidden="true">
      <div className="mb-left"><b>{name}</b><span>Research</span><span>Experience</span><span>Contact</span></div>
      <div className="mb-right">{now}</div>
    </div>
  );
}
