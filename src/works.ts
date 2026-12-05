import type { ImageMetadata } from "astro";
import aeraThumb from "./works/aera/thumbnail.png";
import unfinoThumb from "./works/unfino/thumbnail.png";

/** Every work in the gallery. Add an entry here and the gallery + work dock list it automatically. */
export interface Work {
  /** URL segment: https://design.tettu.dev/<slug>/ */
  slug: string;
  name: string;
  /** Short subtitle displayed alongside the title. */
  tagline: string;
  description: string;
  category: string;
  year: string;
  tone: "dark" | "light";
  /** Keywords used for gallery search (not rendered as pill clutter). */
  tags: string[];
  /** Accent color of the work itself. */
  accent: string;
  /** Soft pastel frame tint used on the light gallery page. */
  surface: string;
  /** Captured preview screenshot of the work (16:10 recommended). */
  thumbnail: ImageMetadata;
}

export const SITE = {
  name: "design.tettu.dev",
  url: "https://design.tettu.dev",
  mainUrl: "https://tettu.dev",
  githubUrl: "https://github.com/tettu0530",
  xUrl: "https://x.com/tettu0530",
  description: "架空のプロダクトやブランドを題材に、UI とビジュアルを突き詰める tettu0530 のデザインギャラリー。",
} as const;

export const works: Work[] = [
  {
    slug: "aera",
    name: "Aera 1",
    tagline: "Beyond thin. Forged in titanium.",
    description:
      "厚さ5.6 mm、グレード5チタニウムの架空フラッグシップスマートフォン「Aera 1」のプロダクト紹介ページです。\nThree.jsによるリアルタイムプロシージャル3Dモデルと、GSAP ScrollTriggerによるピン留めスクロール演出、360°カラー切替、多層光学カメラ図解を組み込んでいます。",
    category: "Hardware / LP",
    year: "2026",
    tone: "dark",
    tags: ["smartphone", "hardware", "3d", "webgl", "threejs", "gsap", "apple", "lp", "チタン", "ダーク"],
    accent: "#0071e3",
    surface: "#e6e8ee",
    thumbnail: aeraThumb,
  },
  {
    slug: "unfino",
    name: "Unfino",
    tagline: "Autonomous finance operations.",
    description:
      "存在しない米国のB2B SaaS、Unfino(アンフィノ、アンフィーノ)のランディングページです\n例外レビューや証憑プレビュー、月次決算チェックリストなどが操作できるインタラクティブなダッシュボードモックを載せてます。\n...という設定です。",
    category: "B2B SaaS / LP",
    year: "2026",
    tone: "dark",
    tags: ["finance", "accounting", "saas", "dashboard", "interactive", "lp", "会計", "ダーク"],
    accent: "#8b93ff",
    surface: "#eaeeff",
    thumbnail: unfinoThumb,
  },
];
