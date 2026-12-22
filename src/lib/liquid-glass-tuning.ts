import { GOOEY } from "../components/liquid-glass/engine";

let tuned = false;

/**
 * Match tettu.dev's snappy Liquid Glass dropdown/popup open & close timings.
 * Safe to call repeatedly across Astro React islands.
 */
export function applyLiquidGlassTuning(): void {
  if (tuned || typeof window === "undefined") return;
  tuned = true;
  GOOEY.openSpeed = 21;
  GOOEY.closeSpeed = 34;
  GOOEY.snapSpeed = 16;
  GOOEY.itemsAt = 0.72;
  GOOEY.itemsGap = 0.035;
  GOOEY.itemsFade = 0.13;
}

/** Custom event dispatched when the live RGB aura backdrop canvas updates. */
export const GLASS_BACKDROP_EVENT = "glass-backdrop-change";
