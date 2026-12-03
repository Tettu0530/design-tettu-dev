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
    slug: "unfino",
    name: "Unfino",
    tagline: "Autonomous finance operations.",
    description:
      "架空の米国 B2B SaaS「Unfino」のランディングページ。例外レビュー、証憑プレビュー、月次決算チェックリストまで操作できる製品画面を組み込んでいます。",
    category: "B2B SaaS / LP",
    year: "2026",
    tone: "dark",
    tags: ["finance", "accounting", "saas", "dashboard", "interactive", "lp", "会計", "ダーク"],
    accent: "#8b93ff",
    surface: "#eaeeff",
  },
];
