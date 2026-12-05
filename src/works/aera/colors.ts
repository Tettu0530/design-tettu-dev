export type FinishId = "raw-titanium" | "warm-sand" | "deep-slate" | "obsidian";

export interface FinishSpec {
  id: FinishId;
  nameEn: string;
  nameJa: string;
  swatch: string;
  /** Grade-5 titanium side frame color */
  frame: string;
  /** Frame metalness & roughness */
  frameMetalness: number;
  frameRoughness: number;
  /** Subtle chamfer edge tint (slightly brighter on metallic finishes) */
  chamfer: string;
  /** Antenna injection-molded band color */
  antenna: string;
  /** Rear silk-matte etched glass color */
  backGlass: string;
  backRoughness: number;
  backMetalness: number;
  /** Sculpted semi-translucent darkened smoked glass camera plateau color */
  cameraPlateau: string;
  /** Deeper recessed internal camera bay underlay visible softly through the translucent plateau glass */
  plateauSubDeck: string;
  /** Semi-translucent glass opacity for the sculpted camera plateau */
  plateauOpacity: number;
  /** Tone-on-tone glossy etched brand emblem on center of rear glass */
  emblem: string;
  /** Camera machined titanium ring color */
  cameraRing: string;
  cameraRingMetalness: number;
  cameraRingRoughness: number;
  /** Wallpaper palette (background + luminous layered glass ribbons) */
  wallpaper: {
    baseTop: string;
    baseBottom: string;
    glowA: string;
    glowB: string;
    glowC: string;
    ribbonEdge: string;
    dark: boolean;
  };
}

export const FINISHES: readonly FinishSpec[] = [
  {
    id: "raw-titanium",
    nameEn: "Raw Titanium",
    nameJa: "ロウチタニウム",
    swatch: "#beb9b0",
    frame: "#beb9b0",
    frameMetalness: 0.78,
    frameRoughness: 0.56,
    chamfer: "#ded9d0",
    antenna: "#9e9990",
    backGlass: "#bab5ac",
    backRoughness: 0.92,
    backMetalness: 0.0,
    cameraPlateau: "#8a867e",
    plateauSubDeck: "#5e5a53",
    plateauOpacity: 0.62,
    emblem: "#969188",
    cameraRing: "#b0aba2",
    cameraRingMetalness: 0.84,
    cameraRingRoughness: 0.36,
    wallpaper: {
      baseTop: "#e6ecf2",
      baseBottom: "#ced8e3",
      glowA: "rgba(255, 255, 255, 0.95)",
      glowB: "rgba(164, 194, 222, 0.72)",
      glowC: "rgba(216, 212, 206, 0.62)",
      ribbonEdge: "rgba(255, 255, 255, 0.98)",
      dark: false,
    },
  },
  {
    id: "warm-sand",
    nameEn: "Warm Sand",
    nameJa: "ウォームサンド",
    swatch: "#d2c3ae",
    frame: "#d1c1aa",
    frameMetalness: 0.78,
    frameRoughness: 0.56,
    chamfer: "#eae0cf",
    antenna: "#b3a48e",
    backGlass: "#cec0aa",
    backRoughness: 0.92,
    backMetalness: 0.0,
    cameraPlateau: "#9b8d79",
    plateauSubDeck: "#6d604f",
    plateauOpacity: 0.62,
    emblem: "#a89983",
    cameraRing: "#c2b39d",
    cameraRingMetalness: 0.84,
    cameraRingRoughness: 0.36,
    wallpaper: {
      baseTop: "#f3ece1",
      baseBottom: "#dccbb5",
      glowA: "rgba(255, 252, 246, 0.95)",
      glowB: "rgba(214, 178, 138, 0.68)",
      glowC: "rgba(238, 220, 196, 0.68)",
      ribbonEdge: "rgba(255, 253, 248, 0.96)",
      dark: false,
    },
  },
  {
    id: "deep-slate",
    nameEn: "Deep Slate",
    nameJa: "ディープスレート",
    swatch: "#526070",
    frame: "#5f6e80",
    frameMetalness: 0.78,
    frameRoughness: 0.56,
    chamfer: "#7c8ca0",
    antenna: "#434f5e",
    backGlass: "#526070",
    backRoughness: 0.92,
    backMetalness: 0.0,
    cameraPlateau: "#212b38",
    plateauSubDeck: "#101722",
    plateauOpacity: 0.74,
    emblem: "#3b4755",
    cameraRing: "#556475",
    cameraRingMetalness: 0.82,
    cameraRingRoughness: 0.38,
    wallpaper: {
      baseTop: "#111a26",
      baseBottom: "#223347",
      glowA: "rgba(180, 212, 240, 0.62)",
      glowB: "rgba(88, 134, 180, 0.66)",
      glowC: "rgba(224, 238, 252, 0.42)",
      ribbonEdge: "rgba(232, 244, 255, 0.85)",
      dark: true,
    },
  },
  {
    id: "obsidian",
    nameEn: "Obsidian",
    nameJa: "オブシディアン",
    swatch: "#353638",
    frame: "#4c4e53",
    frameMetalness: 0.79,
    frameRoughness: 0.54,
    chamfer: "#76787d",
    antenna: "#323438",
    backGlass: "#484a4f",
    backRoughness: 0.92,
    backMetalness: 0.0,
    cameraPlateau: "#14161c",
    plateauSubDeck: "#08090d",
    plateauOpacity: 0.78,
    emblem: "#34363a",
    cameraRing: "#47494e",
    cameraRingMetalness: 0.82,
    cameraRingRoughness: 0.38,
    wallpaper: {
      baseTop: "#0a0c10",
      baseBottom: "#1b2029",
      glowA: "rgba(205, 216, 234, 0.48)",
      glowB: "rgba(118, 134, 158, 0.44)",
      glowC: "rgba(244, 247, 252, 0.3)",
      ribbonEdge: "rgba(242, 246, 252, 0.78)",
      dark: true,
    },
  },
];

export const FINISH_MAP: Record<FinishId, FinishSpec> = Object.fromEntries(
  FINISHES.map((f) => [f.id, f]),
) as Record<FinishId, FinishSpec>;
