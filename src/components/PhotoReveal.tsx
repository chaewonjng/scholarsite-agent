"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Color portrait with a thin scan line. Above the line the photo turns into large pixels;
 * move the pointer over the photo to drag the line, leave to let it slide back.
 * On first load the line sweeps once from bottom to top.
 */
export default function PhotoReveal({ src, alt }: { src: string; alt: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [y, setY] = useState(100); // % of height covered by pixels
  const [anim, setAnim] = useState(true);

  useEffect(() => {
    const img = new Image();
    img.src = src;
    img.onload = () => {
      const c = canvas.current;
      if (!c) return;
      const w = 16, h = 20; // mosaic size
      c.width = w; c.height = h;
      const ctx = c.getContext("2d")!;
      const r = img.width / img.height, target = w / h;
      const sw = r > target ? img.height * target : img.width;
      const sh = r > target ? img.height : img.width / target;
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h);
      requestAnimationFrame(() => setY(0)); // first sweep
    };
  }, [src]);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAnim(false);
    setY(Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)));
  };

  return (
    <div className="photo-wrap" onPointerMove={move} onPointerLeave={() => { setAnim(true); setY(0); }}>
      <img className="photo" src={src} alt={alt} width={240} height={300} />
      <canvas ref={canvas} className="photo-pixels" aria-hidden="true"
        style={{ clipPath: `inset(0 0 ${100 - y}% 0)`, transition: anim ? "clip-path 1s cubic-bezier(.6,0,.2,1)" : "none" }} />
      <div className="scanline" aria-hidden="true"
        style={{ top: `${y}%`, opacity: y > 0.5 && y < 99.5 ? 1 : 0, transition: anim ? "top 1s cubic-bezier(.6,0,.2,1), opacity .3s" : "opacity .3s" }}>
        <span />
      </div>
    </div>
  );
}
