import { useEffect, useRef } from "react";

import { GLASS_BACKDROP_EVENT } from "../lib/liquid-glass-tuning";

const CANVAS_W = 480;
const CANVAS_H = 192;
const DRAW_EVERY_MS = 38;
const NOTIFY_EVERY_MS = 150;

type BlobSpec = {
  /** Base horizontal center (0–1). */
  cx: number;
  /** Base vertical center (0–1). */
  cy: number;
  /** Horizontal radius fraction of width. */
  rx: number;
  /** Vertical radius fraction of height. */
  ry: number;
  /** Base HSL hue (degrees). */
  hue: number;
  /** HSL saturation (%). */
  sat: number;
  /** HSL lightness (%). */
  light: number;
  /** Peak opacity (0–1). */
  alpha: number;
  /** Layer identifier ("a" rotates clockwise over 16s, "b" counter-clockwise over 22s). */
  layer: "a" | "b";
};

const BLOBS: readonly BlobSpec[] = [
  // Primary RGB wave across the top band (header + toolbar), kept whisper-soft.
  { cx: 0.14, cy: 0.28, rx: 0.34, ry: 0.64, hue: 198, sat: 86, light: 62, alpha: 0.16, layer: "a" },
  { cx: 0.5, cy: 0.24, rx: 0.36, ry: 0.62, hue: 264, sat: 82, light: 66, alpha: 0.14, layer: "a" },
  { cx: 0.86, cy: 0.3, rx: 0.34, ry: 0.64, hue: 330, sat: 84, light: 65, alpha: 0.15, layer: "a" },
  // Secondary counter-drifting accents for smooth multi-stop transitions.
  { cx: 0.32, cy: 0.44, rx: 0.34, ry: 0.56, hue: 158, sat: 76, light: 58, alpha: 0.09, layer: "b" },
  { cx: 0.7, cy: 0.42, rx: 0.34, ry: 0.56, hue: 28, sat: 86, light: 64, alpha: 0.1, layer: "b" },
];

function createFadeGradient(ctx: CanvasRenderingContext2D) {
  const fade = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  fade.addColorStop(0, "rgba(0, 0, 0, 1)");
  fade.addColorStop(0.54, "rgba(0, 0, 0, 0.94)");
  fade.addColorStop(0.8, "rgba(0, 0, 0, 0.34)");
  fade.addColorStop(1, "rgba(0, 0, 0, 0)");
  return fade;
}

function drawAura(ctx: CanvasRenderingContext2D, elapsedSec: number, fade: CanvasGradient) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // Layer A: 16s clockwise hue cycle + gentle horizontal/vertical drift.
  const phaseA = (elapsedSec / 16) * Math.PI * 2;
  const degA = (elapsedSec / 16) * 360;
  const driftAX = Math.sin(phaseA) * 0.025;
  const driftAY = (1 - Math.cos(phaseA)) * 0.012;

  // Layer B: 22s counter-clockwise hue cycle + subtle opposing drift.
  const phaseB = (elapsedSec / 22) * Math.PI * 2;
  const degB = -(elapsedSec / 22) * 360;
  const driftBX = -Math.sin(phaseB) * 0.028;
  const driftBY = Math.sin(phaseB * 0.5) * 0.01;

  ctx.globalCompositeOperation = "source-over";

  for (const b of BLOBS) {
    const isA = b.layer === "a";
    const hue = (((b.hue + (isA ? degA : degB)) % 360) + 360) % 360;
    const x = (b.cx + (isA ? driftAX : driftBX)) * CANVAS_W;
    const y = (b.cy + (isA ? driftAY : driftBY)) * CANVAS_H;
    const rx = b.rx * CANVAS_W;
    const ry = b.ry * CANVAS_H;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, `hsla(${hue.toFixed(1)}, ${b.sat}%, ${b.light}%, ${b.alpha})`);
    grad.addColorStop(0.52, `hsla(${hue.toFixed(1)}, ${b.sat}%, ${b.light}%, ${(b.alpha * 0.42).toFixed(3)})`);
    grad.addColorStop(1, `hsla(${hue.toFixed(1)}, ${b.sat}%, ${b.light}%, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }

  // Bake smooth vertical fade-out directly into canvas alpha so dom-snapshot sees it cleanly
  // without relying on CSS mask-image (which dom-snapshot ignores).
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.globalCompositeOperation = "source-over";
}

function notifyGlass(initial: boolean) {
  window.dispatchEvent(new CustomEvent(GLASS_BACKDROP_EVENT, { detail: { initial } }));
  if (initial) {
    // Ensure already-mounted GlassLayer hosts re-snapshot frame 0 even under reduced motion.
    document.querySelectorAll("[data-glass-host]").forEach((el) => {
      el.dispatchEvent(new Event("glass-measure"));
    });
  }
}

export function RgbAuraBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fade = createFadeGradient(ctx);
    let raf = 0;
    let visible = true;
    let start = performance.now();
    let lastDraw = 0;
    let lastNotify = 0;

    // Paint initial frame synchronously on mount so glass lenses can refract immediately.
    drawAura(ctx, 0, fade);
    notifyGlass(true);
    // Re-notify once on the next frame for any sibling Astro islands that hydrate slightly after.
    const initRaf = requestAnimationFrame(() => notifyGlass(true));

    const stop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const tick = (now: number) => {
      raf = 0;
      if (motion.matches || !visible || document.hidden) return;
      if (now - lastDraw >= DRAW_EVERY_MS) {
        lastDraw = now;
        const elapsedSec = (now - start) / 1000;
        drawAura(ctx, elapsedSec, fade);
        if (now - lastNotify >= NOTIFY_EVERY_MS) {
          lastNotify = now;
          notifyGlass(false);
        }
      }
      raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      if (motion.matches || !visible || document.hidden) {
        stop();
        if (motion.matches) {
          drawAura(ctx, 0, fade);
          notifyGlass(true);
        }
        return;
      }
      if (!raf) {
        raf = requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { rootMargin: "120px" },
    );
    io.observe(canvas);

    const onVisibility = () => {
      if (!document.hidden) start = performance.now() - ((performance.now() - start) % (16 * 22 * 1000));
      sync();
    };
    const onMotionChange = () => sync();

    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotionChange);
    sync();

    return () => {
      cancelAnimationFrame(initRaf);
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
      className="g-page-aura"
      aria-hidden="true"
    />
  );
}

export default RgbAuraBackdrop;
