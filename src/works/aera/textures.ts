import * as THREE from "three";

import { FINISH_MAP, type FinishId } from "./colors";

/**
 * Fine micro-sandblasted grain texture for Grade-5 titanium and etched matte glass.
 * Used as subtle roughness/bump detail so surfaces catch light realistically.
 */
export function createMicroGrainTexture(size = 256, spread = 24, repeatX = 6, repeatY = 12): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Deterministic PRNG for consistent noise across sessions
  let seed = 0x517cc1b7;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < data.length; i += 4) {
    const v = Math.round(128 + (rand() - 0.5) * spread);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

/**
 * True-Tone LED flash lens texture with delicate concentric Fresnel micro-rings.
 */
export function createFlashTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const cx = size / 2;
  const cy = size / 2;

  // Translucent crystal diffuser base (bright frosted glass with cool silver-white outer bevel)
  const base = ctx.createRadialGradient(cx * 0.86, cy * 0.84, 2, cx, cy, cx);
  base.addColorStop(0, "#ffffff");
  base.addColorStop(0.24, "#faf8f2");
  base.addColorStop(0.56, "#dde0e5");
  base.addColorStop(0.84, "#b8bcc4");
  base.addColorStop(0.95, "#d8dce2");
  base.addColorStop(1, "#aeb2ba");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric Fresnel micro-grooves + faint radial facet catch-lights
  ctx.strokeStyle = "rgba(95, 100, 110, 0.18)";
  ctx.lineWidth = 1.4;
  for (let r = 16; r < cx - 10; r += 11) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Inner optical reflector ring (gives authentic dual-tone LED lens depth)
  const innerRing = ctx.createRadialGradient(cx, cy, cx * 0.18, cx, cy, cx * 0.42);
  innerRing.addColorStop(0, "rgba(255, 255, 255, 0.96)");
  innerRing.addColorStop(0.55, "rgba(246, 241, 224, 0.85)");
  innerRing.addColorStop(0.75, "rgba(175, 180, 190, 0.35)");
  innerRing.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = innerRing;
  ctx.fillRect(0, 0, size, size);

  // Specular top-left crystal pinpoint gleam
  const spec = ctx.createRadialGradient(cx * 0.72, cy * 0.68, 1, cx * 0.72, cy * 0.68, cx * 0.24);
  spec.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  spec.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = spec;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Fine vertical brushed hairline grain for Grade-5 titanium side rails.
 */
export function createBrushedTitaniumTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  let seed = 0x9e3779b9;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Horizontal hairlines with subtle vertical variation
  const rowVals = new Float32Array(size);
  for (let y = 0; y < size; y++) {
    rowVals[y] = (rand() - 0.5) * 28;
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const v = Math.round(128 + rowVals[y] * 0.72 + (rand() - 0.5) * 10);
      data[idx] = v;
      data[idx + 1] = v;
      data[idx + 2] = v;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 10);
  tex.anisotropy = 4;
  return tex;
}

export interface BeadBlastedMaps {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  microMap: THREE.CanvasTexture;
}

/**
 * Multi-scale isotropic micro-zirconia bead-blasted titanium PBR map set.
 * Generates seamless tileable normal, roughness, and subtle micro-grain albedo textures
 * scaled for world-unit ExtrudeGeometry UVs so the 5.6 mm side rail shows authentic
 * tactile matte grain and velvety satin reflections without mirror-chrome glare.
 */
export function createBeadBlastedTitaniumMaps(size = 512, repeat = 24): BeadBlastedMaps {
  let seed = 0x7f4a7c15;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 1. Ultra-fine powdery micro-zirconia grit (high-frequency isotropic sparkle, no coarse blobs)
  const fine = new Float32Array(size * size);
  const micro = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    // Crisp Gaussian-like fine sandblast distribution
    fine[i] = (rand() + rand() + rand()) / 3 - 0.5;
    micro[i] = rand() - 0.5;
  }

  // Single-pixel periodic box blur for subtle micro-peening continuity
  const blurWrap1 = (src: Float32Array): Float32Array => {
    const tmp = new Float32Array(size * size);
    const dst = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      const row = y * size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        tmp[row + x] = (src[row + xm] + src[row + x] + src[row + xp]) / 3;
      }
    }
    for (let y = 0; y < size; y++) {
      const ym = ((y - 1 + size) % size) * size;
      const y0 = y * size;
      const yp = ((y + 1) % size) * size;
      for (let x = 0; x < size; x++) {
        dst[y0 + x] = (tmp[ym + x] + tmp[y0 + x] + tmp[yp + x]) / 3;
      }
    }
    return dst;
  };

  const softGrit = blurWrap1(micro);
  const height = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    height[i] = fine[i] * 0.78 + softGrit[i] * 0.34;
  }

  // 2. Normal map canvas (tangent-space XYZ -> RGB)
  const normCanvas = document.createElement("canvas");
  normCanvas.width = size;
  normCanvas.height = size;
  const normCtx = normCanvas.getContext("2d")!;
  const normImg = normCtx.createImageData(size, size);

  // 3. Roughness map canvas (high powdery matte range ~0.82..0.98)
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext("2d")!;
  const roughImg = roughCtx.createImageData(size, size);

  // 4. Ultra-fine powdery micro-albedo sparkle (226..255)
  const microCanvas = document.createElement("canvas");
  microCanvas.width = size;
  microCanvas.height = size;
  const microCtx = microCanvas.getContext("2d")!;
  const microImg = microCtx.createImageData(size, size);

  const strength = 3.2;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const idx = y * size + x;
      const p = idx * 4;

      const hL = height[y * size + xm];
      const hR = height[y * size + xp];
      const hD = height[ym * size + x];
      const hU = height[yp * size + x];

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);

      normImg.data[p] = ((dx * invLen * 0.5 + 0.5) * 255 + 0.5) | 0;
      normImg.data[p + 1] = ((dy * invLen * 0.5 + 0.5) * 255 + 0.5) | 0;
      normImg.data[p + 2] = ((invLen * 0.5 + 0.5) * 255 + 0.5) | 0;
      normImg.data[p + 3] = 255;

      const hVal = height[idx];
      const rByte = Math.max(206, Math.min(254, Math.round(230 + hVal * 100)));
      roughImg.data[p] = rByte;
      roughImg.data[p + 1] = rByte;
      roughImg.data[p + 2] = rByte;
      roughImg.data[p + 3] = 255;

      const mByte = Math.max(224, Math.min(255, Math.round(244 + hVal * 68)));
      microImg.data[p] = mByte;
      microImg.data[p + 1] = mByte;
      microImg.data[p + 2] = mByte;
      microImg.data[p + 3] = 255;
    }
  }

  normCtx.putImageData(normImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  microCtx.putImageData(microImg, 0, 0);

  const configure = (canvas: HTMLCanvasElement, isSrgb: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 8;
    if (isSrgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  return {
    normalMap: configure(normCanvas, false),
    roughnessMap: configure(roughCanvas, false),
    microMap: configure(microCanvas, true),
  };
}

const wallpaperCache = new Map<FinishId, THREE.CanvasTexture>();

/**
 * High-resolution procedural sculptural frosted-glass light-wave wallpaper tailored to each Aera 1 finish.
 * Layered organic S-curve glass folds with soft drop shadows and pearlescent caustic highlights.
 */
export function getWallpaperTexture(finishId: FinishId): THREE.CanvasTexture {
  const cached = wallpaperCache.get(finishId);
  if (cached) return cached;

  const spec = FINISH_MAP[finishId];
  const wp = spec.wallpaper;
  const w = 1024;
  const h = 2144;
  const scale = 0.75;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);

  // 1. Base luminous studio backdrop gradient
  const bg = ctx.createLinearGradient(w * 0.1, 0, w * 0.9, h);
  bg.addColorStop(0, wp.baseTop);
  bg.addColorStop(0.55, wp.baseBottom);
  bg.addColorStop(1, wp.baseTop);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 2. Broad atmospheric radial glows
  const clouds: Array<[number, number, number, string]> = [
    [w * 0.18, h * 0.18, w * 1.05, wp.glowA],
    [w * 0.92, h * 0.36, w * 1.0, wp.glowB],
    [w * 0.14, h * 0.68, w * 1.05, wp.glowC],
    [w * 0.82, h * 0.86, w * 0.95, wp.glowB],
  ];
  for (const [cx, cy, r, color] of clouds) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // 3. Sculptural sweeping organic frosted-glass petals / folds
  const drawGlassPetal = (
    p0: [number, number],
    c1: [number, number],
    c2: [number, number],
    p1: [number, number],
    c3: [number, number],
    c4: [number, number],
    gradFrom: [number, number],
    gradTo: [number, number],
    stops: Array<[number, string]>,
    edgeAlpha: number,
  ) => {
    ctx.save();

    // Soft ambient occlusion shadow cast under the glass fold
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p1[0], p1[1]);
    ctx.bezierCurveTo(c3[0], c3[1], c4[0], c4[1], p0[0], p0[1]);
    ctx.closePath();

    ctx.shadowColor = wp.dark ? "rgba(0, 0, 0, 0.58)" : "rgba(52, 72, 96, 0.2)";
    ctx.shadowBlur = 72;
    ctx.shadowOffsetX = -14;
    ctx.shadowOffsetY = 26;

    const grad = ctx.createLinearGradient(gradFrom[0], gradFrom[1], gradTo[0], gradTo[1]);
    for (const [offset, color] of stops) grad.addColorStop(offset, color);
    ctx.fillStyle = grad;
    ctx.fill();

    // Remove shadow before drawing luminous caustic edge highlight along the leading curve
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p1[0], p1[1]);

    // Soft broad inner bloom
    ctx.strokeStyle = wp.ribbonEdge;
    ctx.globalAlpha = edgeAlpha * 0.45;
    ctx.lineWidth = 34;
    ctx.lineCap = "round";
    ctx.shadowColor = wp.ribbonEdge;
    ctx.shadowBlur = 38;
    ctx.stroke();

    // Crisp pearlescent rim ridge
    ctx.globalAlpha = edgeAlpha;
    ctx.lineWidth = 5;
    ctx.shadowBlur = 10;
    ctx.stroke();

    ctx.restore();
  };

  // Upper sweeping arch (mirrors the reference hero's graceful top-left to right-upper curve)
  drawGlassPetal(
    [-160, h * 0.46],
    [w * 0.24, h * 0.34],
    [w * 0.56, h * 0.14],
    [w * 0.88, -120],
    [w * 1.24, h * 0.18],
    [w * 0.62, h * 0.56],
    [-80, h * 0.36],
    [w * 0.96, h * 0.16],
    [
      [0, wp.glowA],
      [0.42, wp.glowB],
      [0.85, wp.glowC],
      [1, "rgba(255,255,255,0)"],
    ],
    wp.dark ? 0.58 : 0.78,
  );

  // Mid flowing translucent glass wave (deep S-curve across center)
  drawGlassPetal(
    [-140, h * 0.82],
    [w * 0.08, h * 0.5],
    [w * 0.58, h * 0.36],
    [w * 1.18, h * 0.22],
    [w * 1.15, h * 0.62],
    [w * 0.42, h * 0.88],
    [w * 0.04, h * 0.68],
    [w * 1.05, h * 0.32],
    [
      [0, wp.glowA],
      [0.36, wp.glowC],
      [0.72, wp.glowB],
      [1, "rgba(255,255,255,0)"],
    ],
    wp.dark ? 0.62 : 0.82,
  );

  // Lower sculptural overlapping crystal fold (anchors bottom-right cleanly)
  drawGlassPetal(
    [w * 0.06, h * 1.12],
    [w * 0.16, h * 0.72],
    [w * 0.64, h * 0.54],
    [w * 1.22, h * 0.48],
    [w * 1.22, h * 1.06],
    [w * 0.56, h * 1.16],
    [w * 0.12, h * 0.94],
    [w * 1.08, h * 0.56],
    [
      [0, wp.glowB],
      [0.34, wp.glowA],
      [0.76, wp.glowC],
      [1, "rgba(255,255,255,0)"],
    ],
    wp.dark ? 0.52 : 0.76,
  );

  // 4. Delicate pearlescent top specular sheen + subtle bezel edge vignette
  const topSheen = ctx.createRadialGradient(w * 0.38, h * 0.12, 0, w * 0.38, h * 0.12, w * 0.85);
  topSheen.addColorStop(0, wp.dark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.45)");
  topSheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = topSheen;
  ctx.fillRect(0, 0, w, h);

  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.36, w * 0.5, h * 0.5, h * 0.65);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, wp.dark ? "rgba(0,0,0,0.42)" : "rgba(42,56,74,0.14)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  wallpaperCache.set(finishId, tex);
  return tex;
}

/**
 * Soft elliptical ground shadow texture placed beneath the device in the studio scene.
 */
export function createContactShadowTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx);
  grad.addColorStop(0, "rgba(18, 22, 30, 0.38)");
  grad.addColorStop(0.24, "rgba(18, 22, 30, 0.20)");
  grad.addColorStop(0.56, "rgba(18, 22, 30, 0.06)");
  grad.addColorStop(1, "rgba(18, 22, 30, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Neutral luminance modulation map for color-infused frosted rear glass.
 * Multiplied with each finish's albedo to create authentic velvety tonal modeling,
 * micro-frost diffusion, and delicate frosted edge light-piping along the outer perimeter.
 */
export function createRearGlassShadeTexture(w = 256, h = 512): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // 1. Subtle velvety studio tonal modeling (keeps luminance unified with camera plateau glass)
  const bg = ctx.createLinearGradient(w * 0.22, 0, w * 0.8, h);
  bg.addColorStop(0, "#fafafa");
  bg.addColorStop(0.5, "#f3f3f3");
  bg.addColorStop(1, "#eaeaea");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 2. Soft overhead diffused softbox bloom across frosted rear glass
  const bloom = ctx.createRadialGradient(w * 0.48, h * 0.34, w * 0.08, w * 0.48, h * 0.36, h * 0.62);
  bloom.addColorStop(0, "rgba(255, 255, 255, 0.1)");
  bloom.addColorStop(0.6, "rgba(255, 255, 255, 0.02)");
  bloom.addColorStop(1, "rgba(0, 0, 0, 0.03)");
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Ultra-subtle diffused ambient occlusion shadow placed beneath the sculpted single-piece glass camera island
 * so the raised cove blends organically into the frosted backplate without a harsh dark outline.
 */
export function createBumpAoTexture(w = 256, h = 384): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const cx = w / 2;
  const pillW = w * 0.72;
  const pillH = h * 0.79;
  const rx = pillW / 2;
  const topY = h / 2 - (pillH / 2 - rx);
  const botY = h / 2 + (pillH / 2 - rx);

  const drawPill = (expand: number) => {
    const r = rx + expand;
    ctx.beginPath();
    ctx.arc(cx, topY, r, Math.PI, 0, false);
    ctx.arc(cx, botY, r, 0, Math.PI, false);
    ctx.closePath();
  };

  // Broad, ultra-gentle studio bounce shadow grounding the sculpted glass hill
  ctx.save();
  ctx.filter = "blur(22px)";
  drawPill(10);
  ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Optical-thickness alpha ramp (mapped to plateau geometry V ∈ [0..1]) so the sculpted
 * semi-translucent smoked glass camera plateau feathers seamlessly from opacity 0 at the
 * flared rear-glass base up to full translucent depth across the shoulder and flat deck.
 */
export function createPlateauThicknessAlphaTexture(h = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 8;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(8, h);
  const data = img.data;

  for (let y = 0; y < h; y++) {
    // CanvasTexture flipY=true: y=h-1 maps to v=0 (skirt outer edge), y=0 maps to v=1 (top deck)
    const v = 1 - y / (h - 1);
    // Smooth Beer-Lambert optical absorption curve: feather cleanly at skirt base, deepen swiftly into thick glass
    const s = Math.min(1, v / 0.56);
    const smooth = s * s * (3 - 2 * s);
    const a = Math.round(Math.min(1, smooth * 0.92 + Math.min(1, v) * 0.08) * 255);
    for (let x = 0; x < 8; x++) {
      const p = (y * 8 + x) * 4;
      data[p] = a;
      data[p + 1] = a;
      data[p + 2] = a;
      data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Soft radially feathered vertical-capsule alpha mask for the recessed dark internal camera bay
 * seated directly beneath the raised semi-translucent sculpted glass plateau (gives true 3D depth parallax).
 */
export function createPlateauSubDeckAlphaTexture(w = 256, h = 448): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const r = w * 0.37;
  const topY = h * 0.295;
  const botY = h * 0.705;

  const drawPill = (expand: number) => {
    const rr = r + expand;
    ctx.beginPath();
    ctx.arc(cx, topY, rr, Math.PI, 0, false);
    ctx.arc(cx, botY, rr, 0, Math.PI, false);
    ctx.closePath();
  };

  // Broad feathered translucent smoked-glass outer skirt shadow
  ctx.save();
  ctx.filter = "blur(18px)";
  drawPill(8);
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.fill();
  ctx.restore();

  // Deeper solid core right underneath the raised flat camera deck
  ctx.save();
  ctx.filter = "blur(9px)";
  drawPill(-2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Fictional Aera geometric monogram emblem (alpha mask) for tone-on-tone glossy center etching
 * on the frosted rear glass — completely original minimal "A" air-arc architecture.
 */
export function createAeraEmblemTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = "#ffffff";

  // Minimal precision sculpted "A" monolith with sleek aerodynamic horizon arc
  const s = size;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(s * 0.5, s * 0.16);
  ctx.bezierCurveTo(s * 0.532, s * 0.16, s * 0.556, s * 0.184, s * 0.574, s * 0.228);
  ctx.lineTo(s * 0.804, s * 0.785);
  ctx.bezierCurveTo(s * 0.82, s * 0.824, s * 0.794, s * 0.846, s * 0.752, s * 0.846);
  ctx.lineTo(s * 0.692, s * 0.846);
  ctx.bezierCurveTo(s * 0.666, s * 0.846, s * 0.648, s * 0.828, s * 0.636, s * 0.798);
  ctx.lineTo(s * 0.5, s * 0.452);
  ctx.lineTo(s * 0.364, s * 0.798);
  ctx.bezierCurveTo(s * 0.352, s * 0.828, s * 0.334, s * 0.846, s * 0.308, s * 0.846);
  ctx.lineTo(s * 0.248, s * 0.846);
  ctx.bezierCurveTo(s * 0.206, s * 0.846, s * 0.18, s * 0.824, s * 0.196, s * 0.785);
  ctx.lineTo(s * 0.426, s * 0.228);
  ctx.bezierCurveTo(s * 0.444, s * 0.184, s * 0.468, s * 0.16, s * 0.5, s * 0.16);
  ctx.closePath();
  ctx.fill();

  // Delicate floating air-horizon arc inside the A's lower negative space
  ctx.beginPath();
  ctx.moveTo(s * 0.398, s * 0.728);
  ctx.quadraticCurveTo(s * 0.5, s * 0.668, s * 0.602, s * 0.728);
  ctx.quadraticCurveTo(s * 0.5, s * 0.752, s * 0.398, s * 0.728);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

/**
 * Deep obsidian optical chamber texture for the camera interior well.
 * Eliminates harsh geometric baffle seams in favor of a velvety pitch-black outer mask
 * and a soft, smoothly recessed dark-charcoal inner optical cone.
 */
export function createCameraChamberTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2;

  // 1. Pitch-black velvety anti-reflective outer surround (covers 100% of aperture)
  const outer = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r);
  outer.addColorStop(0, "#020204");
  outer.addColorStop(0.58, "#050507");
  outer.addColorStop(0.88, "#070709");
  outer.addColorStop(1, "#020203");
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, size, size);

  // 2. Soft recessed inner optical bevel cone (r = 0.28..0.64)
  // Shadowed jet-black at top-left, whispering dark blue-slate sheen at bottom-right
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.64, 0, Math.PI * 2);
  ctx.clip();

  const cone = ctx.createRadialGradient(cx + r * 0.22, cy + r * 0.24, r * 0.04, cx, cy, r * 0.68);
  cone.addColorStop(0, "#1c1e28");
  cone.addColorStop(0.45, "#0d0e14");
  cone.addColorStop(0.78, "#040406");
  cone.addColorStop(1, "#020203");
  ctx.fillStyle = cone;
  ctx.fillRect(0, 0, size, size);

  // Softly feather the outer boundary of the inner cone into pitch black
  const coneFeather = ctx.createRadialGradient(cx, cy, r * 0.52, cx, cy, r * 0.65);
  coneFeather.addColorStop(0, "rgba(0, 0, 0, 0)");
  coneFeather.addColorStop(1, "rgba(3, 3, 5, 0.96)");
  ctx.fillStyle = coneFeather;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  // 3. Deep black socket cradling the central multi-coated glass element
  const socket = ctx.createRadialGradient(cx, cy, r * 0.16, cx, cy, r * 0.4);
  socket.addColorStop(0, "#000000");
  socket.addColorStop(0.68, "#020204");
  socket.addColorStop(1, "rgba(2, 2, 4, 0)");
  ctx.fillStyle = socket;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Multi-layer dielectric AR (anti-reflective) coated optical core lens texture.
 * Renders a bottomless obsidian-indigo core with soft sapphire-violet, emerald-cyan,
 * and warm magenta-rose thin-film iridescent blooms just like flagship multi-element smartphone optics.
 */
export function createCameraOpticCoreTexture(
  variant: "wide" | "ultrawide" = "wide",
  size = 512,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2;

  const isWide = variant === "wide";

  // 1. Deep bottomless obsidian-indigo lens glass body
  const base = ctx.createRadialGradient(cx * 0.92, cy * 0.9, r * 0.04, cx, cy, r);
  base.addColorStop(0, "#050914");
  base.addColorStop(0.45, "#03060d");
  base.addColorStop(0.8, "#060b16");
  base.addColorStop(0.94, "#010204");
  base.addColorStop(1, "#000000");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  // 2. Subtle deep sapphire-violet AR coating sweep (upper-left arc)
  const blueGlow = ctx.createRadialGradient(
    cx - r * 0.28,
    cy - r * 0.26,
    r * 0.02,
    cx - r * 0.22,
    cy - r * 0.2,
    r * 0.62,
  );
  blueGlow.addColorStop(0, isWide ? "rgba(116, 140, 238, 0.56)" : "rgba(104, 152, 244, 0.52)");
  blueGlow.addColorStop(0.32, isWide ? "rgba(66, 94, 198, 0.34)" : "rgba(56, 110, 206, 0.32)");
  blueGlow.addColorStop(0.7, "rgba(26, 46, 118, 0.12)");
  blueGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = blueGlow;
  ctx.fillRect(0, 0, size, size);

  // 3. Delicate emerald-teal thin-film interference band (mid-left / inner glass reflection)
  const tealGlow = ctx.createRadialGradient(
    cx - r * 0.16,
    cy + r * 0.18,
    r * 0.02,
    cx - r * 0.08,
    cy + r * 0.12,
    r * 0.56,
  );
  tealGlow.addColorStop(0, "rgba(38, 146, 148, 0.26)");
  tealGlow.addColorStop(0.5, "rgba(22, 92, 112, 0.14)");
  tealGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = tealGlow;
  ctx.fillRect(0, 0, size, size);

  // 4. Warm rose-magenta / violet-amber AR bloom (lower-right internal element reflection)
  const roseGlow = ctx.createRadialGradient(
    cx + r * 0.32,
    cy + r * 0.3,
    r * 0.02,
    cx + r * 0.26,
    cy + r * 0.26,
    r * 0.52,
  );
  roseGlow.addColorStop(0, isWide ? "rgba(196, 146, 152, 0.26)" : "rgba(204, 134, 170, 0.30)");
  roseGlow.addColorStop(0.35, isWide ? "rgba(148, 78, 132, 0.18)" : "rgba(156, 76, 142, 0.22)");
  roseGlow.addColorStop(0.72, "rgba(82, 42, 114, 0.08)");
  roseGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = roseGlow;
  ctx.fillRect(0, 0, size, size);

  // 5. Whisper-soft concentric rainbow-tinted optical edge ring (replaces hard white geometric rim)
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.84, 0, Math.PI * 2);
  const rimGrad = ctx.createLinearGradient(0, 0, size, size);
  rimGrad.addColorStop(0, "rgba(110, 142, 224, 0.18)");
  rimGrad.addColorStop(0.45, "rgba(52, 138, 152, 0.10)");
  rimGrad.addColorStop(0.78, "rgba(174, 102, 156, 0.18)");
  rimGrad.addColorStop(1, "rgba(196, 162, 158, 0.14)");
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 8;
  ctx.filter = "blur(6px)";
  ctx.stroke();
  ctx.filter = "none";

  // 6. Very subtle internal AR element ghosts (kept subdued so outer sapphire crystal reflection dominates)
  const dotA = ctx.createRadialGradient(
    cx - r * 0.32,
    cy - r * 0.3,
    1,
    cx - r * 0.32,
    cy - r * 0.3,
    r * 0.15,
  );
  dotA.addColorStop(0, "rgba(182, 198, 245, 0.26)");
  dotA.addColorStop(0.4, "rgba(118, 140, 224, 0.12)");
  dotA.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = dotA;
  ctx.fillRect(0, 0, size, size);

  const dotB = ctx.createRadialGradient(
    cx + r * 0.28,
    cy + r * 0.3,
    1,
    cx + r * 0.28,
    cy + r * 0.3,
    r * 0.13,
  );
  dotB.addColorStop(0, "rgba(218, 178, 190, 0.18)");
  dotB.addColorStop(0.45, "rgba(154, 98, 142, 0.08)");
  dotB.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = dotB;
  ctx.fillRect(0, 0, size, size);

  ctx.restore();

  // 7. Smooth dark feathered edge vignette so the optic melts organically into the pitch-black socket
  const edgeFade = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
  edgeFade.addColorStop(0, "rgba(0, 0, 0, 0)");
  edgeFade.addColorStop(0.85, "rgba(0, 0, 0, 0.78)");
  edgeFade.addColorStop(1, "rgba(0, 0, 0, 1)");
  ctx.fillStyle = edgeFade;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Tangent-space normal map of micro-machined concentric V-grooves for camera optical baffle rings.
 * Produces authentic circular anisotropic catch-lights on deep matte-black camera barrels.
 */
export function createConcentricBaffleNormalTexture(size = 512, rings = 28): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5 - half) / half;
      const dy = (y + 0.5 - half) / half;
      const r = Math.hypot(dx, dy);
      const idx = (y * size + x) * 4;

      if (r < 0.04 || r > 0.995) {
        data[idx] = 128;
        data[idx + 1] = 128;
        data[idx + 2] = 255;
        data[idx + 3] = 255;
        continue;
      }

      // Sinusoidal concentric micro-groove slope along radial direction
      const phase = r * rings * Math.PI * 2;
      const slope = Math.cos(phase) * 0.58;
      const ux = dx / r;
      const uy = dy / r;
      const nx = ux * slope;
      const ny = -uy * slope; // canvas Y+ is downward -> tangent Y+ is upward
      const nz = Math.sqrt(Math.max(0.01, 1 - nx * nx - ny * ny));

      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

/**
 * Tangent-space normal map for a dual-zone True-Tone LED flash Fresnel lens cover
 * (outer concentric Fresnel ribs + distinct inner central micro-ring bullseye).
 */
export function createLedFresnelNormalTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5 - half) / half;
      const dy = (y + 0.5 - half) / half;
      const r = Math.hypot(dx, dy);
      const idx = (y * size + x) * 4;

      if (r < 0.03 || r > 0.99) {
        data[idx] = 128;
        data[idx + 1] = 128;
        data[idx + 2] = 255;
        data[idx + 3] = 255;
        continue;
      }

      // Two optical Fresnel zones: tighter inner bullseye (r < 0.34) + broader outer concentric ribs
      const isInner = r < 0.34;
      const freq = isInner ? 15 : 22;
      const amp = isInner ? 0.62 : 0.52;
      // Subtle seam bevel between inner bullseye and outer diffuser zone
      const zoneEdge = Math.exp(-Math.pow((r - 0.34) / 0.018, 2)) * 0.45;
      const slope = Math.cos(r * freq * Math.PI * 2) * amp + zoneEdge;

      const ux = dx / r;
      const uy = dy / r;
      const nx = Math.max(-0.92, Math.min(0.92, ux * slope));
      const ny = Math.max(-0.92, Math.min(0.92, -uy * slope));
      const nz = Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny));

      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}


