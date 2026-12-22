import { Fragment, useEffect, useRef } from "react";
import gsap from "gsap";

import { FINISHES, type FinishId } from "./colors";
import type { Lang } from "./copy";

/**
 * Display line whose Japanese breaks only between phrases.
 * In copy.ts "|" marks an allowed break and "\n" forces one.
 */
export function Phrases({ text }: { text: string }) {
  return text.split("\n").map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line.split("|").map((part, j) => (
        <span key={j} className="aera-phrase">
          {part}
        </span>
      ))}
    </Fragment>
  ));
}

/** Aera 1 lying on its back, in millimetres, above three 500-yen coins (26.5 mm wide, 1.81 mm each). */
export function ProfileDrawing({ finish }: { finish: FinishId }) {
  const spec = FINISHES.find((f) => f.id === finish)!;
  return (
    <svg className="aera-profile" viewBox="0 -4 149.6 21" aria-hidden="true">
      <defs>
        <linearGradient id="aera-rail" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={spec.chamfer} />
          <stop offset="0.12" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.2" stopColor={spec.frame} />
          <stop offset="0.8" stopColor={spec.frame} />
          <stop offset="0.9" stopColor={spec.chamfer} />
          <stop offset="1" stopColor={spec.antenna} />
        </linearGradient>
      </defs>
      {/* camera plateau and the two lenses */}
      <path d="M5 0.1C7 0.1 7-1.500 9-1.500H41C43-1.500 43 0.100 45 0.100Z" fill={spec.cameraPlateau} />
      <rect x="10.500" y="-3" width="13" height="1.700" rx="0.400" fill={spec.cameraRing} />
      <rect x="26.500" y="-3" width="13" height="1.700" rx="0.400" fill={spec.cameraRing} />
      {/* body */}
      <rect width="149.600" height="5.600" rx="1.500" fill="url(#aera-rail)" />
      <rect x="17" width="0.900" height="5.600" fill={spec.antenna} />
      <rect x="131.700" width="0.900" height="5.600" fill={spec.antenna} />
      <rect x="45" y="1.900" width="17" height="1.800" rx="0.900" fill={spec.antenna} />
      <rect x="45.300" y="2.050" width="16.400" height="1.300" rx="0.650" fill={spec.chamfer} />
      {/* three coins */}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(0 ${11.4 + i * 1.81})`}>
          <rect width="26.500" height="1.810" rx="0.250" fill="#c9a24b" />
          <rect y="0.200" width="26.500" height="0.350" fill="#f0d592" />
          <rect y="1.560" width="26.500" height="0.250" fill="#8a6a24" />
        </g>
      ))}
    </svg>
  );
}

const BLADES = 9;

/** Nine-blade iris. The opening is drawn at the real ratio between f-stops. */
export function Iris({ stop }: { stop: number }) {
  const holeRef = useRef<SVGPolygonElement>(null);
  const edgesRef = useRef<SVGPathElement>(null);
  const stateRef = useRef({ stop: 1.6 });

  useEffect(() => {
    const draw = () => {
      const r = 78 * (1.6 / stateRef.current.stop);
      const turn = stateRef.current.stop * 0.32;
      const pts = Array.from({ length: BLADES }, (_, i) => {
        const a = (i / BLADES) * Math.PI * 2 + turn;
        return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r] as const;
      });
      holeRef.current?.setAttribute("points", pts.map((p) => p.map((n) => n.toFixed(2)).join()).join(" "));
      // Each blade edge runs along one side of the opening and on to the barrel.
      const edges = pts.map(([x1, y1], i) => {
        const [x2, y2] = pts[(i + 1) % BLADES];
        const len = Math.hypot(x2 - x1, y2 - y1);
        const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
        const [px, py] = [x2 - 100, y2 - 100];
        const b = px * ux + py * uy;
        const t = -b + Math.sqrt(b * b - (px * px + py * py) + 94 * 94);
        return `M${x1.toFixed(2)} ${y1.toFixed(2)}L${(x2 + ux * t).toFixed(2)} ${(y2 + uy * t).toFixed(2)}`;
      });
      edgesRef.current?.setAttribute("d", edges.join(""));
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tween = gsap.to(stateRef.current, {
      stop,
      duration: reduced ? 0 : 0.6,
      ease: "power3.out",
      onUpdate: draw,
    });
    draw();
    return () => {
      tween.kill();
    };
  }, [stop]);

  return (
    <svg className="aera-iris" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id="aera-blade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#48484c" />
          <stop offset="1" stopColor="#161618" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="98" fill="#86868b" />
      <circle cx="100" cy="100" r="94" fill="url(#aera-blade)" />
      <path ref={edgesRef} fill="none" stroke="#86868b" strokeWidth="0.800" />
      <polygon ref={holeRef} fill="#f5f5f7" />
    </svg>
  );
}

/** 168 hours of playback as 168 lines, and the charge that pays for them at the same scale. */
export function WeekStrip({ lang, chargeLabel, scaleNote }: { lang: Lang; chargeLabel: string; scaleNote: string }) {
  return (
    <div className="aera-week">
      <div className="aera-week-days" aria-hidden="true">
        {Array.from({ length: 7 }, (_, d) => (
          <div key={d} className="aera-week-day">
            <div className="aera-week-hours">
              {Array.from({ length: 24 }, (_, h) => (
                <i key={h} />
              ))}
            </div>
            <span>{lang === "ja" ? `${d + 1}日目` : `Day ${d + 1}`}</span>
          </div>
        ))}
      </div>
      <div className="aera-week-charge">
        <i aria-hidden="true" />
        <p>
          <strong>{chargeLabel}</strong>
          {scaleNote}
        </p>
      </div>
    </div>
  );
}
