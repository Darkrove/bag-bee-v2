"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";

import { projectLatLon, SHOP_LAT, SHOP_LON } from "@/lib/globe-math";
import { getLandDots } from "@/lib/world-land";
import { Button } from "@/components/ui/button";

/**
 * Animated globe that spins/zooms to the shop's exact coordinates.
 *
 * The pin is drawn with the same orthographic projection as every land
 * dot (lib/globe-math), so it is mathematically locked to
 * 19.21981014609564, 73.08989005356486 — when the zoom lands, the globe
 * centre IS the shop and the pin sits dead-centre; dragging rotates the
 * surface and the pin travels with it, hiding on the far side.
 *
 * Canvas + Tailwind/shadcn tokens only: colours are read from the theme
 * CSS variables, no custom stylesheet. No new dependency.
 */

interface GlobeView {
  centerLat: number;
  centerLon: number;
  /** Disc radius as a fraction of the canvas half-size. >1 = zoomed in. */
  scale: number;
}

const START_VIEW: GlobeView = { centerLat: 18, centerLon: -42, scale: 0.82 };
const SHOP_VIEW: GlobeView = {
  centerLat: SHOP_LAT,
  centerLon: SHOP_LON,
  scale: 1.45,
};
const ANIMATION_MS = 3400;

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function themeColor(variable: string, alpha: number): string {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(variable)
    .trim();
  return raw ? `hsl(${raw} / ${alpha})` : `hsl(263 33% 69% / ${alpha})`;
}

export function ShopGlobe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<GlobeView>({ ...START_VIEW });
  const rafRef = useRef<number>(0);
  const animatingRef = useRef(false);
  const visibleRef = useRef(false);
  const startedRef = useRef(false);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [landed, setLanded] = useState(false);
  const [pinVisible, setPinVisible] = useState(false);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = wrap.clientWidth;
    const height = wrap.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const { centerLat, centerLon, scale } = viewRef.current;
    const cx = width / 2;
    const cy = height / 2;
    const radius = (Math.min(width, height) / 2 - 6) * scale;

    // Ocean disc + rim
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = themeColor("--muted", 0.55);
    ctx.fill();
    ctx.strokeStyle = themeColor("--border", 1);
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Graticule
    ctx.strokeStyle = themeColor("--border", 0.7);
    ctx.lineWidth = 0.6;
    for (let lon = -180; lon < 180; lon += 20) {
      ctx.beginPath();
      let pen = false;
      for (let lat = -85; lat <= 85; lat += 3) {
        const p = projectLatLon(lat, lon, centerLat, centerLon);
        if (p.cosC <= 0) {
          pen = false;
          continue;
        }
        const sx = cx + p.x * radius;
        const sy = cy - p.y * radius;
        if (!pen) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
        pen = true;
      }
      ctx.stroke();
    }
    for (let lat = -60; lat <= 80; lat += 20) {
      ctx.beginPath();
      let pen = false;
      for (let lon = -180; lon <= 180; lon += 3) {
        const p = projectLatLon(lat, lon, centerLat, centerLon);
        if (p.cosC <= 0) {
          pen = false;
          continue;
        }
        const sx = cx + p.x * radius;
        const sy = cy - p.y * radius;
        if (!pen) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
        pen = true;
      }
      ctx.stroke();
    }

    // Land dots
    const dotRadius = Math.max(1.1, radius / 170);
    for (const dot of getLandDots()) {
      const p = projectLatLon(dot.lat, dot.lon, centerLat, centerLon);
      if (p.cosC <= 0.02) continue;
      ctx.beginPath();
      ctx.arc(
        cx + p.x * radius,
        cy - p.y * radius,
        dot.india ? dotRadius * 1.25 : dotRadius,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = dot.india
        ? themeColor("--accent-foreground", 0.95)
        : themeColor("--primary", 0.45 + p.cosC * 0.45);
      ctx.fill();
    }

    // Shop pin — same projection as the land, exact coordinates.
    const pin = projectLatLon(SHOP_LAT, SHOP_LON, centerLat, centerLon);
    const showPin = pin.cosC > 0.05;
    setPinVisible((prev) => (prev === showPin ? prev : showPin));
    if (showPin) {
      const px = cx + pin.x * radius;
      const py = cy - pin.y * radius;
      // Pulse rings
      for (const ring of [16, 26]) {
        ctx.beginPath();
        ctx.arc(px, py, ring, 0, Math.PI * 2);
        ctx.strokeStyle = themeColor("--accent-foreground", 0.35);
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      // Pin body (tip exactly on the projected coordinate)
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.bezierCurveTo(px - 9, py - 12, px - 8, py - 24, px, py - 24);
      ctx.bezierCurveTo(px + 8, py - 24, px + 9, py - 12, px, py);
      ctx.fillStyle = themeColor("--accent-foreground", 1);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py - 16, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = themeColor("--background", 1);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = themeColor("--accent-foreground", 1);
      ctx.fill();
    }
    ctx.restore();
  }, []);

  const animateToShop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced) {
      viewRef.current = { ...SHOP_VIEW };
      setLanded(true);
      draw();
      return;
    }
    animatingRef.current = true;
    setLanded(false);
    const from = { ...viewRef.current };
    // Shortest longitude path to the shop.
    let lonDelta = SHOP_VIEW.centerLon - from.centerLon;
    lonDelta = ((lonDelta + 540) % 360) - 180;
    const start = performance.now();
    const tick = (now: number) => {
      if (!visibleRef.current) {
        // Pause off-screen; resume from the same progress when back.
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const t = Math.min(1, (now - start) / ANIMATION_MS);
      const e = easeInOutCubic(t);
      viewRef.current = {
        centerLat: from.centerLat + (SHOP_VIEW.centerLat - from.centerLat) * e,
        centerLon: from.centerLon + lonDelta * e,
        scale: from.scale + (SHOP_VIEW.scale - from.scale) * e,
      };
      draw();
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        viewRef.current = { ...SHOP_VIEW };
        animatingRef.current = false;
        setLanded(true);
        draw();
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [draw]);

  const replay = useCallback(() => {
    viewRef.current = { ...START_VIEW };
    draw();
    animateToShop();
  }, [animateToShop, draw]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    draw();
    const observer = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0].isIntersecting;
        if (entries[0].isIntersecting && !startedRef.current) {
          startedRef.current = true;
          animateToShop();
        } else if (entries[0].isIntersecting) {
          draw();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(wrap);
    const resize = new ResizeObserver(() => draw());
    resize.observe(wrap);
    const themeObserver = new MutationObserver(() => draw());
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => {
      observer.disconnect();
      resize.disconnect();
      themeObserver.disconnect();
      cancelAnimationFrame(rafRef.current);
    };
  }, [animateToShop, draw]);

  const onPointerDown = (e: React.PointerEvent) => {
    dragRef.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current || animatingRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current = { x: e.clientX, y: e.clientY };
    const view = viewRef.current;
    view.centerLon -= dx * 0.35;
    view.centerLat = Math.max(-70, Math.min(80, view.centerLat + dy * 0.3));
    setLanded(false);
    draw();
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div
      ref={wrapRef}
      className="relative h-full min-h-[26rem] w-full min-w-0 touch-none select-none overflow-hidden rounded-xl border bg-card shadow-sm md:min-h-0"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block size-full cursor-grab active:cursor-grabbing"
        role="img"
        aria-label="Animated globe zooming to Famous Bag House in Dombivli East, Maharashtra"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
      <div className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-lg border bg-popover/95 px-3 py-2 text-xs font-medium text-popover-foreground shadow-sm sm:text-sm">
        📍 Famous Bag House, Dombivli East — open all days, 10 AM – 9:30 PM
      </div>
      <p className="pointer-events-none absolute bottom-3 left-3 hidden rounded-md bg-background/80 px-2 py-1 text-[11px] text-muted-foreground sm:block">
        {landed && pinVisible
          ? "19.21981° N, 73.08989° E"
          : "Zooming to 19.21981° N, 73.08989° E…"}
      </p>
      <div className="absolute bottom-3 right-3 flex items-center gap-2">
        <span className="pointer-events-none hidden rounded-md bg-background/80 px-2 py-1 text-[11px] text-muted-foreground sm:block">
          drag to spin
        </span>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="min-h-10 shrink-0 shadow-sm"
          onClick={replay}
        >
          <RotateCcw className="mr-2 size-4" aria-hidden />↻ Replay Zoom
        </Button>
      </div>
    </div>
  );
}
