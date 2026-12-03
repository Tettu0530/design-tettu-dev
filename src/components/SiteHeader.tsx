import { SITE } from "../works";
import { GlassButton } from "./liquid-glass/glass-button";
import { GlassButtonGroup, GlassButtonGroupItem } from "./liquid-glass/glass-button-group";

export interface SiteHeaderProps {
  showTabs?: boolean;
}

export function SiteHeader({ showTabs = false }: SiteHeaderProps) {
  return (
    <header className="g-header" data-glass-skip="">
      <nav className="g-nav" aria-label="サイトナビゲーション">
        <GlassButton asChild size="md" pull={false} className="g-brand-btn h-11 px-4 text-[13.5px] font-bold tracking-[-0.02em]">
          <a href={showTabs ? "#top" : "/"}>
            <span className="g-prism-dot" aria-hidden="true" />
            <span>{SITE.name}</span>
          </a>
        </GlassButton>

        {showTabs && (
          <GlassButtonGroup
            material="clear"
            size="md"
            aria-label="ページ内ナビゲーション"
            className="g-tabs-group h-11 px-1.5"
          >
            <GlassButtonGroupItem asChild className="h-9 px-3.5 text-[13.5px] font-medium">
              <a href="#works">作品</a>
            </GlassButtonGroupItem>
            <GlassButtonGroupItem asChild className="h-9 px-3.5 text-[13.5px] font-medium">
              <a href="#about">このサイトについて</a>
            </GlassButtonGroupItem>
          </GlassButtonGroup>
        )}

        <div className="g-end">
          <GlassButton
            asChild
            size="md"
            pull={false}
            className="h-11 px-4 text-[13.5px] font-semibold tracking-[-0.015em]"
          >
            <a href={SITE.mainUrl} rel="noopener noreferrer">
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
          </GlassButton>
        </div>
      </nav>
    </header>
  );
}

export default SiteHeader;
