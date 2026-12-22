import * as THREE from "three";

import { FINISH_MAP, type FinishId } from "./colors";
import {
  createAeraPhone,
  createSharedPhoneTextures,
  PHONE_DIM,
  type AeraPhoneInstance,
} from "./phone-model";
import { createStudioEnvironment } from "./studio-env";

export type SnapViewId = "angled" | "front" | "back" | "left" | "right" | "top" | "bottom";

export type CloserLookFeatureId =
  | "colors"
  | "slim"
  | "camera"
  | "island"
  | "durability"
  | "controls"
  | "action";

export interface CloserLookStageOptions {
  initialFinish?: FinishId;
  onSnapViewChange?: (view: SnapViewId) => void;
  onUserDrag?: () => void;
}

export interface CloserLookStageController {
  setFinish: (finish: FinishId) => void;
  setSnapView: (view: SnapViewId) => void;
  setActiveFeature: (feature: CloserLookFeatureId | null) => void;
  dispose: () => void;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function shortestAngleDiff(from: number, to: number): number {
  let d = ((to - from + Math.PI) % (Math.PI * 2));
  if (d < 0) d += Math.PI * 2;
  return d - Math.PI;
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Generates a Retina-sharp CanvasTexture for the middle phone's split Multi-Activity Live Pill
 * (9:41 + mini album art + navigation arrow + 91 m + circular amber timer + Wi-Fi/battery).
 */
function createMiddleLivePillTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);

  const cy = h * 0.5;

  // Left clock "9:41"
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 44px -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("9:41", 104, cy + 2);

  // Left circular mini-island (Album cover thumbnail)
  const artCx = 232;
  const artR = 46;
  ctx.save();
  ctx.beginPath();
  ctx.arc(artCx, cy, artR, 0, Math.PI * 2);
  ctx.fillStyle = "#000000";
  ctx.fill();
  ctx.clip();
  // Mini luminous album art inside circle
  const ag = ctx.createLinearGradient(artCx - 34, cy - 34, artCx + 34, cy + 34);
  ag.addColorStop(0, "#1c3448");
  ag.addColorStop(0.5, "#74b6b8");
  ag.addColorStop(1, "#0f1924");
  ctx.fillStyle = ag;
  roundedRectPath(ctx, artCx - 30, cy - 30, 60, 60, 14);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.beginPath();
  ctx.arc(artCx - 4, cy - 6, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Center main elongated Live Pill (Navigation turn arrow + 91m)
  const pillX = 304;
  const pillW = 344;
  const pillH = 92;
  const pillY = cy - pillH / 2;
  ctx.fillStyle = "#000000";
  roundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.09)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Blue navigation left-turn arrow inside pill
  ctx.strokeStyle = "#4fb4ff";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(pillX + 68, cy + 16);
  ctx.lineTo(pillX + 68, cy - 4);
  ctx.quadraticCurveTo(pillX + 68, cy - 16, pillX + 54, cy - 16);
  ctx.lineTo(pillX + 36, cy - 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pillX + 47, cy - 26);
  ctx.lineTo(pillX + 34, cy - 16);
  ctx.lineTo(pillX + 47, cy - 6);
  ctx.stroke();

  // Distance readout "91 M" on right side of pill
  ctx.fillStyle = "#4fb4ff";
  ctx.font = "700 28px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("91", pillX + pillW - 32, cy - 10);
  ctx.font = "600 18px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillStyle = "rgba(79, 180, 255, 0.85)";
  ctx.fillText("M", pillX + pillW - 35, cy + 16);

  // Right circular timer pill (amber progress ring)
  const timerCx = 714;
  const timerR = 46;
  ctx.beginPath();
  ctx.arc(timerCx, cy, timerR, 0, Math.PI * 2);
  ctx.fillStyle = "#000000";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 168, 38, 0.25)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(timerCx, cy, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#ffa826";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(timerCx, cy, 24, -Math.PI / 2, Math.PI * 0.95);
  ctx.stroke();

  // Status bar right: Wi-Fi + Battery
  const wifiX = 832;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(wifiX, cy + 14, 10 + i * 9, -Math.PI * 0.78, -Math.PI * 0.22);
    ctx.stroke();
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(wifiX, cy + 16, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Battery icon
  const batX = 878;
  const batY = cy - 14;
  roundedRectPath(ctx, batX, batY, 56, 28, 7);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  roundedRectPath(ctx, batX + 59, cy - 6, 5, 12, 2.5);
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draws the morphing Dynamic Island / Live Pill on the front phone:
 * smoothly interpolates from compact pill (progress=0) -> full expanded Now Playing player card (progress=1).
 */
function paintExpandedIslandCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  elapsed: number,
): void {
  ctx.clearRect(0, 0, w, h);
  if (progress <= 0.005) return;

  const p = clamp(progress, 0, 1);
  // Morph bounding box from compact pill at top-center into full expanded card
  const startW = w * 0.34;
  const startH = h * 0.175;
  const endW = w * 0.94;
  const endH = h * 0.91;

  const curW = lerp(startW, endW, p);
  const curH = lerp(startH, endH, p);
  const x = (w - curW) / 2;
  const y = h * 0.04;
  const rad = lerp(startH / 2, 118, p);

  ctx.save();
  // Pure OLED black card with ultra-crisp outer edge & soft drop glow
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 24 * p;
  ctx.shadowOffsetY = 10 * p;
  ctx.fillStyle = "#020203";
  roundedRectPath(ctx, x, y, curW, curH, rad);
  ctx.fill();
  ctx.shadowColor = "transparent";

  ctx.strokeStyle = `rgba(255, 255, 255, ${0.1 * p})`;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Fade in Live Activity contents once the pill opens past 32%
  const contentAlpha = clamp((p - 0.32) / 0.58, 0, 1);
  if (contentAlpha > 0.01) {
    ctx.globalAlpha = contentAlpha;
    ctx.clip();

    // Subtle front camera lens glint at top-center inside expanded island
    const camG = ctx.createRadialGradient(w * 0.54, y + 48, 2, w * 0.54, y + 48, 24);
    camG.addColorStop(0, "rgba(72, 118, 198, 0.55)");
    camG.addColorStop(0.55, "rgba(24, 38, 66, 0.35)");
    camG.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = camG;
    ctx.beginPath();
    ctx.arc(w * 0.54, y + 48, 24, 0, Math.PI * 2);
    ctx.fill();

    // Album artwork card (left)
    const artX = x + 64;
    const artY = y + 74;
    const artS = 148;
    ctx.save();
    roundedRectPath(ctx, artX, artY, artS, artS, 28);
    ctx.clip();
    const bgGrad = ctx.createLinearGradient(artX, artY, artX + artS, artY + artS);
    bgGrad.addColorStop(0, "#12212e");
    bgGrad.addColorStop(0.45, "#599fa6");
    bgGrad.addColorStop(0.8, "#b7e4dc");
    bgGrad.addColorStop(1, "#1c2c38");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(artX, artY, artS, artS);
    // Abstract luminous portrait silhouette inside album art
    const glow = ctx.createRadialGradient(artX + 78, artY + 62, 10, artX + 78, artY + 62, 74);
    glow.addColorStop(0, "rgba(240, 255, 252, 0.92)");
    glow.addColorStop(0.55, "rgba(122, 196, 206, 0.48)");
    glow.addColorStop(1, "rgba(10, 22, 32, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(artX, artY, artS, artS);
    ctx.restore();

    // Track title + artist
    const textX = artX + artS + 34;
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 42px -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("the bridge", textX, artY + 48);

    ctx.fillStyle = "rgba(245, 245, 247, 0.62)";
    ctx.font = "400 36px -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif";
    ctx.fillText("Aera Acoustic Lab", textX, artY + 102);

    // Animated cyan equalizer waveform bars (top right)
    const waveX = x + curW - 156;
    const waveCy = artY + 56;
    const barCount = 6;
    for (let i = 0; i < barCount; i++) {
      const amp = 14 + Math.abs(Math.sin(elapsed * 4.2 + i * 1.15)) * 34;
      const bx = waveX + i * 16;
      ctx.fillStyle = i % 2 === 0 ? "#8fd9e6" : "#58a8c4";
      roundedRectPath(ctx, bx, waveCy - amp / 2, 8, amp, 4);
      ctx.fill();
    }

    // Progress scrubber bar
    const barY = y + 292;
    const barLeft = x + 162;
    const barRight = x + curW - 166;
    const barW = barRight - barLeft;
    const playFrac = 0.66;

    ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
    ctx.font = "500 28px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("2:38", x + 64, barY + 2);
    ctx.textAlign = "right";
    ctx.fillText("-1:16", x + curW - 64, barY + 2);

    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    roundedRectPath(ctx, barLeft, barY - 6, barW, 12, 6);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    roundedRectPath(ctx, barLeft, barY - 6, barW * playFrac, 12, 6);
    ctx.fill();

    // Playback transport controls row (Star, Prev, Pause, Next, AirPlay)
    const ctrlY = y + 402;
    const ctrlSpan = curW - 190;
    const c0 = x + 95;
    const cxList = [
      c0,
      c0 + ctrlSpan * 0.26,
      c0 + ctrlSpan * 0.5,
      c0 + ctrlSpan * 0.74,
      c0 + ctrlSpan,
    ];

    // 1. Star outline
    ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
    ctx.lineWidth = 4.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 28 : 12;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cxList[0] + Math.cos(a) * r;
      const py = ctrlY + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    // 2. Rewind / Prev double triangle
    ctx.fillStyle = "#ffffff";
    for (const dx of [-24, 8]) {
      ctx.beginPath();
      ctx.moveTo(cxList[1] + dx, ctrlY);
      ctx.lineTo(cxList[1] + dx + 32, ctrlY - 22);
      ctx.lineTo(cxList[1] + dx + 32, ctrlY + 22);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Pause bars (center hero button)
    roundedRectPath(ctx, cxList[2] - 26, ctrlY - 32, 18, 64, 5);
    ctx.fill();
    roundedRectPath(ctx, cxList[2] + 8, ctrlY - 32, 18, 64, 5);
    ctx.fill();

    // 4. Forward / Next double triangle
    for (const dx of [-8, 24]) {
      ctx.beginPath();
      ctx.moveTo(cxList[3] + dx, ctrlY);
      ctx.lineTo(cxList[3] + dx - 32, ctrlY - 22);
      ctx.lineTo(cxList[3] + dx - 32, ctrlY + 22);
      ctx.closePath();
      ctx.fill();
    }

    // 5. AirPlay concentric arcs + base triangle
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 4;
    for (const r of [11, 21, 31]) {
      ctx.beginPath();
      ctx.arc(cxList[4], ctrlY + 2, r, Math.PI * 0.82, Math.PI * 2.18);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.beginPath();
    ctx.moveTo(cxList[4], ctrlY + 6);
    ctx.lineTo(cxList[4] - 13, ctrlY + 28);
    ctx.lineTo(cxList[4] + 13, ctrlY + 28);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Interactive "Closer Look" 3D Stage (Apple iPhone Pro Design Tour style):
 * - 7-viewpoint snapping orbit (左・右・上・下・背面・前面・今見ている画面に対して斜めからの視点)
 * - Per-feature choreographed camera & lighting transitions
 * - Dynamic Island feature animation: main phone's Live Pill morphs open into a full Live Activity player
 *   while 2 extra phones slide smoothly upward from behind in a staggered 3-phone cascade!
 */
export function mountCloserLookStage(
  container: HTMLElement,
  options: CloserLookStageOptions = {},
): CloserLookStageController {
  const initialFinish = options.initialFinish ?? "deep-slate";

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.touchAction = "pan-y";
  renderer.domElement.style.cursor = "grab";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#000000");
  const darkEnv = createStudioEnvironment(renderer, "dark");
  scene.environment = darkEnv;
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(25, 16 / 9, 0.04, 40);

  // Sculpted commercial studio lighting
  const keyLight = new THREE.DirectionalLight("#ffffff", 2.4);
  keyLight.position.set(2.8, 3.8, 4.2);
  scene.add(keyLight);

  const leftRim = new THREE.DirectionalLight("#d8e8ff", 1.9);
  leftRim.position.set(-4.2, 2.2, 2.4);
  scene.add(leftRim);

  const backRim = new THREE.DirectionalLight("#ffe9d8", 1.6);
  backRim.position.set(3.2, 2.8, -3.8);
  scene.add(backRim);

  const topStrip = new THREE.DirectionalLight("#ffffff", 1.15);
  topStrip.position.set(0.0, 5.2, 0.8);
  scene.add(topStrip);

  const bottomFill = new THREE.DirectionalLight("#dce6f4", 0.35);
  bottomFill.position.set(0.6, -5.0, 1.8);
  scene.add(bottomFill);

  const hemi = new THREE.HemisphereLight("#c8d6ea", "#141822", 0.32);
  scene.add(hemi);

  const sharedTextures = createSharedPhoneTextures();

  // Main phone + 2 background cascade phones for the Dynamic Island reveal
  const mainPhone: AeraPhoneInstance = createAeraPhone(initialFinish, sharedTextures);
  scene.add(mainPhone.group);

  const midPhone: AeraPhoneInstance = createAeraPhone(initialFinish, sharedTextures);
  midPhone.group.visible = false;
  scene.add(midPhone.group);

  const backPhone: AeraPhoneInstance = createAeraPhone(initialFinish, sharedTextures);
  backPhone.group.visible = false;
  scene.add(backPhone.group);

  // Animated Dynamic Island expansion overlay mounted directly on mainPhone's front OLED face
  const expandedCanvas = document.createElement("canvas");
  expandedCanvas.width = 1024;
  expandedCanvas.height = 520;
  const expandedCtx = expandedCanvas.getContext("2d")!;
  const expandedTex = new THREE.CanvasTexture(expandedCanvas);
  expandedTex.colorSpace = THREE.SRGBColorSpace;
  expandedTex.anisotropy = 8;

  const screenZ = PHONE_DIM.depth / 2 + 0.00112;
  const expandedPlaneW = 0.62;
  const expandedPlaneH = 0.315;
  const expandedGeo = new THREE.PlaneGeometry(expandedPlaneW, expandedPlaneH);
  const expandedMat = new THREE.MeshBasicMaterial({
    map: expandedTex,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const expandedMesh = new THREE.Mesh(expandedGeo, expandedMat);
  expandedMesh.position.set(0, PHONE_DIM.height / 2 - 0.032 - expandedPlaneH / 2, screenZ);
  expandedMesh.visible = false;
  expandedMesh.renderOrder = 6;
  mainPhone.group.add(expandedMesh);

  // Middle phone's split Multi-Activity Live Pill overlay
  const midPillTex = createMiddleLivePillTexture();
  const midPillGeo = new THREE.PlaneGeometry(0.64, 0.16);
  const midPillMat = new THREE.MeshBasicMaterial({
    map: midPillTex,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const midPillMesh = new THREE.Mesh(midPillGeo, midPillMat);
  midPillMesh.position.set(0, PHONE_DIM.height / 2 - 0.072, screenZ);
  midPillMesh.renderOrder = 6;
  midPhone.group.add(midPillMesh);

  // ---- 7-Viewpoint Snapping State ----
  type AnchorSide = "front" | "back" | "left" | "right";
  let anchorSide: AnchorSide = "front";
  let currentSnapView: SnapViewId = "angled";
  let activeFeature: CloserLookFeatureId | null = null;

  const anchorYawFor = (side: AnchorSide): number => {
    switch (side) {
      case "front":
        return 0;
      case "right":
        return Math.PI / 2;
      case "back":
        return Math.PI;
      case "left":
        return -Math.PI / 2;
    }
  };

  // Diagonal 3/4 viewpoint relative to whichever cardinal face the user is viewing
  const angledPoseFor = (side: AnchorSide, preferredSign = 1): { yaw: number; pitch: number } => {
    const s = preferredSign >= 0 ? 1 : -1;
    switch (side) {
      case "front":
        return { yaw: 0.44 * s, pitch: 0.06 }; // Default +0.44 matches Reference Image 1 (front + right titanium rail)
      case "back":
        return { yaw: Math.PI + 0.48 * s, pitch: 0.07 };
      case "right":
        return { yaw: Math.PI / 2 - 0.44 * s, pitch: 0.07 };
      case "left":
        return { yaw: -Math.PI / 2 + 0.44 * s, pitch: 0.07 };
    }
  };

  const snapPoseFor = (view: SnapViewId, preferredSign = 1): { yaw: number; pitch: number } => {
    switch (view) {
      case "front":
        return { yaw: 0, pitch: 0 };
      case "back":
        return { yaw: Math.PI, pitch: 0 };
      case "left":
        return { yaw: -Math.PI / 2, pitch: 0 };
      case "right":
        return { yaw: Math.PI / 2, pitch: 0 };
      case "top":
        return { yaw: anchorYawFor(anchorSide), pitch: 1.34 };
      case "bottom":
        return { yaw: anchorYawFor(anchorSide), pitch: -1.34 };
      case "angled":
        return angledPoseFor(anchorSide, preferredSign);
    }
  };

  interface CameraPoseGoal {
    yaw: number;
    pitch: number;
    dist: number;
    tx: number;
    ty: number;
    tz: number;
  }

  let viewportW = 1120;
  let viewportH = 700;

  const baseSnapDist = () => (viewportW < 640 ? 4.35 : viewportW < 960 ? 4.1 : 3.98);

  const featurePoseFor = (feature: CloserLookFeatureId): CameraPoseGoal => {
    const mobilePad = viewportW < 900 ? 0.45 : 0;
    switch (feature) {
      case "colors":
        return { yaw: Math.PI + 0.48, pitch: 0.06, dist: 3.72 + mobilePad, tx: 0, ty: 0.02, tz: 0 };
      case "slim":
        return { yaw: Math.PI / 2 - 0.14, pitch: 0.04, dist: 3.4 + mobilePad, tx: 0, ty: 0.0, tz: 0 };
      case "camera":
        return { yaw: Math.PI + 0.36, pitch: 0.12, dist: 1.92 + mobilePad * 0.45, tx: 0.16, ty: 0.42, tz: 0.02 };
      case "island":
        return { yaw: 0, pitch: 0.015, dist: 2.18 + mobilePad * 0.55, tx: 0, ty: 0.58, tz: 0.0 };
      case "durability":
        return { yaw: 0.58, pitch: 0.22, dist: 3.48 + mobilePad, tx: 0, ty: 0.02, tz: 0 };
      case "controls":
        return { yaw: Math.PI / 2 + 0.24, pitch: 0.05, dist: 1.72 + mobilePad * 0.4, tx: 0.26, ty: 0.22, tz: 0 };
      case "action":
        return { yaw: -Math.PI / 2 - 0.24, pitch: 0.05, dist: 1.68 + mobilePad * 0.4, tx: -0.26, ty: 0.34, tz: 0 };
    }
  };

  const initialPose = snapPoseFor("angled", 1);
  let goalYaw = initialPose.yaw;
  let goalPitch = initialPose.pitch;
  let goalDist = baseSnapDist();
  let goalTx = 0;
  let goalTy = 0;
  let goalTz = 0;

  let curYaw = goalYaw;
  let curPitch = goalPitch;
  let curDist = goalDist;
  let curTx = goalTx;
  let curTy = goalTy;
  let curTz = goalTz;

  let islandGoal = 0;
  let islandCur = 0;
  let lastPaintedIsland = -1;

  const applySnapTarget = (view: SnapViewId, notify = true, preferredSign = 1) => {
    if (view === "front" || view === "back" || view === "left" || view === "right") {
      anchorSide = view;
    }
    currentSnapView = view;
    const pose = snapPoseFor(view, preferredSign);
    goalYaw = curYaw + shortestAngleDiff(curYaw, pose.yaw);
    goalPitch = pose.pitch;
    goalDist = view === "top" || view === "bottom" ? baseSnapDist() * 0.88 : baseSnapDist();
    goalTx = 0;
    goalTy = 0;
    goalTz = 0;
    if (notify) options.onSnapViewChange?.(view);
  };

  // ---- Tactile Pointer Drag with 7-Viewpoint Snapping ----
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let velYaw = 0;
  let velPitch = 0;
  let hasMovedEnough = false;

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    dragging = true;
    hasMovedEnough = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    velYaw = 0;
    velPitch = 0;
    renderer.domElement.setPointerCapture(e.pointerId);
    renderer.domElement.style.cursor = "grabbing";
    wake();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;

    if (!hasMovedEnough && Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 6) {
      hasMovedEnough = true;
      // If user drags during a non-color feature zoom (e.g. Dynamic Island), smoothly release back into 7-viewpoint snap mode
      if (activeFeature && activeFeature !== "colors") {
        activeFeature = null;
        islandGoal = 0;
        goalTx = 0;
        goalTy = 0;
        goalTz = 0;
        goalDist = baseSnapDist();
        options.onUserDrag?.();
      }
    }

    const dYaw = -dx * 0.0082;
    const dPitch = dy * 0.0072;
    goalYaw += dYaw;
    goalPitch = clamp(goalPitch + dPitch, -1.42, 1.42);
    velYaw = lerp(velYaw, dYaw, 0.45);
    velPitch = lerp(velPitch, dPitch, 0.45);
    wake();
  };

  const finishDragAndSnap = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    renderer.domElement.style.cursor = "grab";
    try {
      renderer.domElement.releasePointerCapture(e.pointerId);
    } catch {}

    if (!hasMovedEnough) {
      wake();
      return;
    }

    // Project slight flick momentum forward to choose the most intuitive of the 7 snapped viewpoints
    const projYaw = goalYaw + clamp(velYaw * 7.5, -0.55, 0.55);
    const projPitch = clamp(goalPitch + clamp(velPitch * 6.0, -0.45, 0.45), -1.42, 1.42);

    // Update anchorSide to whichever cardinal face is closest horizontally when near equator
    const cardinalCandidates: Array<{ side: AnchorSide; yaw: number }> = [
      { side: "front", yaw: 0 },
      { side: "right", yaw: Math.PI / 2 },
      { side: "back", yaw: Math.PI },
      { side: "left", yaw: -Math.PI / 2 },
    ];

    let nearestCardinal: AnchorSide = anchorSide;
    let nearestCardDist = Infinity;
    for (const c of cardinalCandidates) {
      const d = Math.abs(shortestAngleDiff(projYaw, c.yaw));
      if (d < nearestCardDist) {
        nearestCardDist = d;
        nearestCardinal = c.side;
      }
    }

    // Determine diagonal sign matching the user's current side of the face
    const cardYaw = anchorYawFor(nearestCardinal);
    const offsetFromCard = shortestAngleDiff(cardYaw, projYaw);
    const diagSign = offsetFromCard >= 0 ? 1 : -1;

    // Evaluate all 7 snap viewpoints: 左・右・上・下・背面・前面・今見ている画面に対して斜めからの視点
    const candidates: Array<{ id: SnapViewId; yaw: number; pitch: number; sign: number }> = [
      { id: "front", yaw: 0, pitch: 0, sign: 1 },
      { id: "right", yaw: Math.PI / 2, pitch: 0, sign: 1 },
      { id: "back", yaw: Math.PI, pitch: 0, sign: 1 },
      { id: "left", yaw: -Math.PI / 2, pitch: 0, sign: 1 },
      { id: "top", yaw: cardYaw, pitch: 1.34, sign: 1 },
      { id: "bottom", yaw: cardYaw, pitch: -1.34, sign: 1 },
      {
        id: "angled",
        yaw: cardYaw + 0.46 * diagSign,
        pitch: 0.06,
        sign: diagSign,
      },
    ];

    let best = candidates[0];
    let bestScore = Infinity;
    for (const cand of candidates) {
      const dy = Math.abs(shortestAngleDiff(projYaw, cand.yaw));
      const dp = Math.abs(projPitch - cand.pitch);
      // Slight elevation weight so top/bottom require deliberate vertical drag
      const score = Math.hypot(dy, dp * 1.05);
      if (score < bestScore) {
        bestScore = score;
        best = cand;
      }
    }

    if (best.id === "angled") {
      anchorSide = nearestCardinal;
      currentSnapView = "angled";
      goalYaw = curYaw + shortestAngleDiff(curYaw, best.yaw);
      goalPitch = best.pitch;
      goalDist = baseSnapDist();
      goalTx = 0;
      goalTy = 0;
      goalTz = 0;
      options.onSnapViewChange?.("angled");
    } else {
      applySnapTarget(best.id, true, best.sign);
    }
    wake();
  };

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerup", finishDragAndSnap);
  renderer.domElement.addEventListener("pointercancel", finishDragAndSnap);

  const resize = () => {
    const rect = container.getBoundingClientRect();
    viewportW = Math.max(1, Math.floor(rect.width));
    viewportH = Math.max(1, Math.floor(rect.height));
    camera.aspect = viewportW / viewportH;
    // Offset phone cleanly into the right ~64% on desktop so left pills & expanded cards never collide
    if (viewportW >= 900) {
      camera.setViewOffset(viewportW, viewportH, -Math.round(viewportW * 0.172), 0, viewportW, viewportH);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
    renderer.setSize(viewportW, viewportH, false);

    if (activeFeature) {
      const fp = featurePoseFor(activeFeature);
      goalDist = fp.dist;
    } else {
      goalDist = currentSnapView === "top" || currentSnapView === "bottom" ? baseSnapDist() * 0.88 : baseSnapDist();
    }
    wake();
  };

  let visible = true;
  let disposed = false;
  let rafId = 0;
  let dirty = true;
  let lastNow = performance.now();
  const startNow = lastNow;
  let lastIslandPaintMs = -Infinity;

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const lookTarget = new THREE.Vector3();

  const renderLoop = (now: number) => {
    rafId = 0;
    if (disposed || !visible || document.hidden) return;

    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    const elapsed = (now - startNow) / 1000;

    // Crisp magnetic snap spring when released; responsive tracking while dragging
    const camDamp = 1 - Math.exp(-dt * (dragging ? 18 : 9.5));
    const islandDamp = 1 - Math.exp(-dt * 7.2);

    const step = (cur: number, goal: number, k: number): number => {
      if (!dragging && Math.abs(goal - cur) <= 1e-4) return goal;
      return lerp(cur, goal, k);
    };

    curYaw = step(curYaw, goalYaw, camDamp);
    curPitch = step(curPitch, goalPitch, camDamp);
    curDist = step(curDist, goalDist, camDamp);
    curTx = step(curTx, goalTx, camDamp);
    curTy = step(curTy, goalTy, camDamp);
    curTz = step(curTz, goalTz, camDamp);
    islandCur = step(islandCur, islandGoal, islandDamp);

    // Gently ramp bottom fill light when inspecting the underside (USB-C + pentalobe screws)
    const underAmt = clamp((-curPitch - 0.2) / 1.0, 0, 1);
    bottomFill.intensity = lerp(0.32, 1.95, underAmt);

    // Subtle animated specular sweep during Durability / Slim / Camera feature spotlights
    const continuousSpotlight =
      activeFeature === "durability" || activeFeature === "slim" || activeFeature === "camera";
    if (continuousSpotlight) {
      const sweep = Math.sin(elapsed * 1.15) * 1.4;
      leftRim.position.set(-4.2 + sweep * 0.7, 2.2 + Math.cos(elapsed * 1.15) * 0.6, 2.4);
      scene.environmentRotation.y = Math.sin(elapsed * 0.7) * 0.35;
    } else {
      leftRim.position.set(-4.2, 2.2, 2.4);
      scene.environmentRotation.y =
        Math.abs(scene.environmentRotation.y) <= 1e-4 ? 0 : lerp(scene.environmentRotation.y, 0, camDamp);
    }

    // Dynamic Island feature animation:
    // Main phone's Live Pill expands into full player card while 2 phones slide upward out from behind
    const islandActive = islandCur > 0.006;
    expandedMesh.visible = islandActive;
    midPhone.group.visible = islandActive;
    backPhone.group.visible = islandActive;

    if (islandActive) {
      // Smooth staggered slide-out of the 2 background phones (matching Reference Image 2 cascade)
      const pMid = clamp(islandCur * 1.12, 0, 1);
      const pBack = clamp((islandCur - 0.1) / 0.9, 0, 1);
      const eMid = 1 - Math.pow(1 - pMid, 3);
      const eBack = 1 - Math.pow(1 - pBack, 3);

      midPhone.group.position.set(0, eMid * 0.168, -0.095);
      midPhone.group.scale.setScalar(lerp(0.955, 0.968, eMid));

      backPhone.group.position.set(0, eBack * 0.326, -0.192);
      backPhone.group.scale.setScalar(lerp(0.915, 0.935, eBack));

      // Repaint morphing Live Activity canvas smoothly (60fps while morphing, 30fps equalizer while open)
      const morphChanged = Math.abs(islandCur - lastPaintedIsland) > 0.002;
      const waveTick = islandCur > 0.92 && now - lastIslandPaintMs >= 33;
      if (morphChanged || waveTick) {
        lastPaintedIsland = islandCur;
        lastIslandPaintMs = now;
        paintExpandedIslandCanvas(expandedCtx, expandedCanvas.width, expandedCanvas.height, islandCur, elapsed);
        expandedTex.needsUpdate = true;
      }
    }

    const cosP = Math.cos(curPitch);
    lookTarget.set(curTx, curTy, curTz);
    camera.position.set(
      lookTarget.x + Math.sin(curYaw) * cosP * curDist,
      lookTarget.y + Math.sin(curPitch) * curDist,
      lookTarget.z + Math.cos(curYaw) * cosP * curDist,
    );
    camera.lookAt(lookTarget);

    renderer.render(scene, camera);
    dirty = false;

    const springsMoving =
      curYaw !== goalYaw ||
      curPitch !== goalPitch ||
      curDist !== goalDist ||
      curTx !== goalTx ||
      curTy !== goalTy ||
      curTz !== goalTz ||
      islandCur !== islandGoal ||
      (!continuousSpotlight && scene.environmentRotation.y !== 0);

    const islandWaveActive = islandActive && islandCur > 0.92;
    if (dragging || continuousSpotlight || islandWaveActive || springsMoving || dirty) {
      rafId = requestAnimationFrame(renderLoop);
    }
  };

  function wake() {
    dirty = true;
    if (!disposed && visible && !document.hidden && !rafId) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(renderLoop);
    }
  }

  resize();

  const ro = new ResizeObserver(resize);
  ro.observe(container);

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible && !document.hidden) wake();
      else stopLoop();
    },
    { rootMargin: "40px 0px" },
  );
  io.observe(container);

  const onVisibilityChange = () => {
    if (visible && !document.hidden) wake();
    else stopLoop();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  renderLoop(performance.now());

  return {
    setFinish: (finish) => {
      if (!FINISH_MAP[finish]) return;
      mainPhone.setFinish(finish);
      midPhone.setFinish(finish);
      backPhone.setFinish(finish);
      wake();
    },
    setSnapView: (view) => {
      activeFeature = null;
      islandGoal = 0;
      applySnapTarget(view, true, 1);
      wake();
    },
    setActiveFeature: (feature) => {
      if (feature === activeFeature) return;
      activeFeature = feature;
      if (!feature) {
        islandGoal = 0;
        if (!dragging) applySnapTarget(currentSnapView, false, 1);
        wake();
        return;
      }
      const fp = featurePoseFor(feature);
      goalYaw = curYaw + shortestAngleDiff(curYaw, fp.yaw);
      goalPitch = fp.pitch;
      goalDist = fp.dist;
      goalTx = fp.tx;
      goalTy = fp.ty;
      goalTz = fp.tz;
      islandGoal = feature === "island" ? 1 : 0;
      wake();
    },
    dispose: () => {
      disposed = true;
      stopLoop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", finishDragAndSnap);
      renderer.domElement.removeEventListener("pointercancel", finishDragAndSnap);
      expandedGeo.dispose();
      expandedMat.dispose();
      expandedTex.dispose();
      midPillGeo.dispose();
      midPillMat.dispose();
      midPillTex.dispose();
      mainPhone.dispose();
      midPhone.dispose();
      backPhone.dispose();
      sharedTextures.dispose();
      darkEnv.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
