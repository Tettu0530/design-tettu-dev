/** Every work in the gallery. Add an entry here and the top page lists it. */
export interface Work {
  /** URL segment: https://design.tettu.dev/<slug>/ */
  slug: string;
  name: string;
  description: string;
}

export const works: Work[] = [
  {
    slug: "unfino",
    name: "Unfino",
    description: "Autonomous finance operations. B2B SaaS landing page.",
  },
];
