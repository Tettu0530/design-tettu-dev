import { useEffect, useState } from "react";

import { applyLiquidGlassTuning } from "../lib/liquid-glass-tuning";
import { SITE } from "../works";
import { GlassLayer, type GlassOptics } from "./liquid-glass/glass-layer";

applyLiquidGlassTuning();

export interface SiteHeaderProps {
  isHome?: boolean;
}

const PILL_BASE =
  "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full gap-2 font-semibold whitespace-nowrap select-none outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 [&_svg]:shrink-0 border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900";

const HEADER_OPTICS: GlassOptics = {
  saturation: 1.55,
  dispersion: 0.2,
};

export function SiteHeader({ isHome = false }: SiteHeaderProps) {
  const [overAura, setOverAura] = useState(isHome);

  useEffect(() => {
    applyLiquidGlassTuning();
    if (!isHome) return;
    const sync = () => setOverAura(window.scrollY < 560);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, [isHome]);

  const live = isHome && overAura;
  const tint = isHome ? 0.34 : 0.6;
  const optics = isHome ? HEADER_OPTICS : undefined;

  return (
    <header className="g-header" data-glass-skip="">
      <nav className="g-nav" aria-label="サイトナビゲーション">
        <a
          data-glass-host=""
          href={isHome ? "#top" : "/"}
          className={`${PILL_BASE} g-brand-btn h-11 px-4 text-[13.5px] font-bold tracking-[-0.02em]`}
        >
          <GlassLayer material="clear" tint={tint} live={live} pull={false} optics={optics} />
          <span className="g-prism-dot" aria-hidden="true" />
          <span>{SITE.name}</span>
        </a>

        <div className="g-end">
          <a
            data-glass-host=""
            href={SITE.mainUrl}
            rel="noopener noreferrer"
            className={`${PILL_BASE} h-11 px-4 text-[13.5px] font-semibold tracking-[-0.015em]`}
          >
            <GlassLayer material="clear" tint={tint} live={live} pull={false} optics={optics} />
            <span>tettu.dev</span>
            <svg
              width="13"
              height="13"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 11 11 5M6 5h5v5" />
            </svg>
          </a>
        </div>
      </nav>
    </header>
  );
}

export default SiteHeader;
