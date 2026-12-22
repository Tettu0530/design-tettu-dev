import { applyLiquidGlassTuning } from "../lib/liquid-glass-tuning";
import { SITE, worksMeta as works } from "../works-meta";
import {
  GlassPopover,
  GlassPopoverContent,
  GlassPopoverTrigger,
} from "./liquid-glass/glass-popover";

applyLiquidGlassTuning();

export interface MetaDockProps {
  currentSlug?: string;
  tone?: "dark" | "light";
}

export function MetaDock({ currentSlug, tone = "dark" }: MetaDockProps) {
  applyLiquidGlassTuning();
  const isDark = tone === "dark";

  return (
    <aside
      className={`dtd-dock${isDark ? " dark" : ""}`}
      data-tone={tone}
      data-glass-skip=""
      aria-label="design.tettu.dev navigation"
    >
      <GlassPopover from="top">
        <GlassPopoverTrigger className="dtd-trigger !h-10 !px-3.5 !text-[12.5px] !font-semibold !tracking-[-0.015em]">
          <span className="dtd-prism" aria-hidden="true" />
          <span>{SITE.name}</span>
          <svg
            className="opacity-65"
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m4.5 9.5 3.5-3.5 3.5 3.5" />
          </svg>
        </GlassPopoverTrigger>

        <GlassPopoverContent
          over="edge"
          side="top"
          align="end"
          className={`dtd-popover !w-[296px] !p-3.5${isDark ? " dark" : ""}`}
        >
          <div className="dtd-panel-head">
            <a className="dtd-site" href="/">
              {SITE.name}
            </a>
            <span className="dtd-count">{works.length} work{works.length === 1 ? "" : "s"}</span>
          </div>

          <div className="dtd-section-label">Works</div>
          <ul className="dtd-list">
            {works.map((w) => {
              const isCurrent = w.slug === currentSlug;
              return (
                <li key={w.slug}>
                  <a
                    className={`dtd-work${isCurrent ? " is-current" : ""}`}
                    href={`/${w.slug}/`}
                    aria-current={isCurrent ? "page" : undefined}
                    data-glass-pick=""
                  >
                    <span
                      className="dtd-work-dot"
                      style={{ background: w.accent }}
                      aria-hidden="true"
                    />
                    <span className="dtd-work-meta">
                      <span className="dtd-work-name">{w.name}</span>
                      <span className="dtd-work-cat">{w.category}</span>
                    </span>
                    <span className="dtd-work-year">{w.year}</span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="dtd-foot">
            <a className="dtd-link" href="/" data-glass-pick="">
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" />
                <rect x="9" y="2.5" width="4.5" height="4.5" rx="1" />
                <rect x="2.5" y="9" width="4.5" height="4.5" rx="1" />
                <rect x="9" y="9" width="4.5" height="4.5" rx="1" />
              </svg>
              <span>作品ギャラリー</span>
            </a>
            <a className="dtd-link" href={SITE.mainUrl} rel="noopener noreferrer" data-glass-pick="">
              <span>tettu.dev</span>
              <svg
                width="13"
                height="13"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 11 11 5M6 5h5v5" />
              </svg>
            </a>
          </div>
        </GlassPopoverContent>
      </GlassPopover>
    </aside>
  );
}

export default MetaDock;
