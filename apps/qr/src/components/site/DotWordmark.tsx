"use client";
import { useEffect, useRef } from "react";

/**
 * The brand name drawn as QR-style dots. The word is rasterised once onto a grid; each lit cell
 * becomes a dot. Dots fade in left to right when the footer scrolls into view, and dots near the
 * cursor brighten to lime and swell. Static (no animation) for reduced motion and touch screens.
 */
export function DotWordmark({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = matchMedia("(pointer: coarse)").matches;
    let dots: { x: number; y: number; d: number }[] = [];
    let cell = 10, w = 0, h = 0, raf = 0, start = Infinity, drawn = false;
    const mouse = { x: -1e4, y: -1e4, active: false };
    const LIME = [200, 240, 49];

    const layout = async () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = canvas.clientWidth;
      cell = Math.max(6, Math.round(w / 120));
      // Rasterise the word on an offscreen canvas, one pixel per grid cell.
      const cols = Math.floor(w / cell);
      try { await document.fonts.load('700 100px "Instrument Sans Variable"'); } catch {}
      const off = document.createElement("canvas");
      const octx = off.getContext("2d")!;
      let size = 40;
      const setFont = (s: number) => { octx.font = `700 ${s}px "Instrument Sans Variable", system-ui, sans-serif`; (octx as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = "condensed"; };
      setFont(size);
      size = Math.floor((size * cols * 0.98) / octx.measureText(text).width);
      setFont(size);
      const rows = Math.ceil(size * 0.82);
      off.width = cols; off.height = rows;
      setFont(size);
      octx.textBaseline = "alphabetic";
      octx.fillText(text, (cols - octx.measureText(text).width) / 2, Math.round(size * 0.76));
      const px = octx.getImageData(0, 0, cols, rows).data;
      dots = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (px[(y * cols + x) * 4 + 3] > 110) dots.push({ x: (x + 0.5) * cell, y: (y + 0.5) * cell, d: x / cols });
      h = rows * cell;
      canvas.style.height = `${h}px`;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      const t = reduce || touch ? 1 : Math.min(1, (now - start) / 1400);
      const R = cell * 0.36;
      for (const p of dots) {
        // reveal sweeps left to right
        const reveal = Math.max(0, Math.min(1, (t * 1.35 - p.d) / 0.35));
        if (reveal <= 0) continue;
        const dist = Math.hypot(p.x - mouse.x, p.y - mouse.y);
        const near = mouse.active ? Math.max(0, 1 - dist / (cell * 14)) : 0;
        const k = near * near;
        const r = R * (0.75 + 0.25 * reveal) * (1 + k * 0.7);
        const c = LIME.map((v) => Math.round(255 + (v - 255) * k));
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${(0.12 + 0.78 * k) * reveal})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      }
      return t < 1;
    };

    const loop = (now: number) => {
      const more = draw(now);
      raf = more || mouse.active ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !drawn) { drawn = true; start = performance.now(); kick(); }
    }, { threshold: 0.2 });
    io.observe(canvas);

    const onMove = (e: PointerEvent) => {
      if (reduce || touch || e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.active = true; kick();
    };
    const onLeave = () => { mouse.active = false; mouse.x = mouse.y = -1e4; kick(); };
    const host = canvas.parentElement!;
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    const ro = new ResizeObserver(() => { layout(); });
    ro.observe(canvas);

    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); host.removeEventListener("pointermove", onMove); host.removeEventListener("pointerleave", onLeave); };
  }, [text]);

  return <canvas ref={ref} role="img" aria-label={text} className={`block w-full ${className}`} />;
}
