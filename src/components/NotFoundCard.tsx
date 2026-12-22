import { SITE } from "../works-meta";
import { GlassCard } from "./liquid-glass/glass-card";

export function NotFoundCard() {
  return (
    <GlassCard
      tint={0.62}
      blur={8}
      className="g-404-card"
      aria-labelledby="err-title"
    >
      <h1 className="g-404-code" id="err-title">
        404
      </h1>
      <p>お探しのページは見つかりませんでした。</p>
      <div className="g-404-actions">
        <a className="w-cta" href="/">
          作品ギャラリーへ戻る
        </a>
        <a className="g-btn g-btn-sub" href={SITE.mainUrl} rel="noopener noreferrer">
          tettu.dev ↗
        </a>
      </div>
    </GlassCard>
  );
}

export default NotFoundCard;
