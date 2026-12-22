import * as THREE from "three";

import { FINISH_MAP, type FinishId } from "./colors";
import {
  createAeraEmblemTexture,
  createBeadBlastedTitaniumMaps,
  createBumpAoTexture,
  createCameraChamberTexture,
  createCameraOpticCoreTexture,
  createConcentricBaffleNormalTexture,
  createFlashTexture,
  createLedFresnelNormalTexture,
  createMicroGrainTexture,
  createPlateauSubDeckAlphaTexture,
  createPlateauThicknessAlphaTexture,
  createRearGlassShadeTexture,
  getWallpaperTexture,
} from "./textures";

/**
 * Physical dimensions in scene units (1 unit = 100 mm).
 * Matches modern 6.3" flagship proportions (71.5 x 149.6 mm) with an ultra-thin 5.6 mm profile.
 */
export const PHONE_DIM = {
  width: 0.715,
  height: 1.496,
  depth: 0.056,
  cornerRadius: 0.132,
  bevelThickness: 0.0125,
  bevelSize: 0.011,
} as const;

/** Shared superellipse exponent for continuous-curvature corners (frame, glass, display, and camera plateau) */
const CORNER_EXP = 2.22;

/**
 * Generates a continuous-curvature (squircle-like) rounded rectangle THREE.Shape.
 * Uses exact corner offset = radius so nested elements (frame, rear glass, bezel, screen, camera bump)
 * share the exact same concentric corner center and curvature flow.
 */
function createSquircleShape(width: number, height: number, radius: number, segmentsPerCorner = 32): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw - 0.002, hh - 0.002);
  const shape = new THREE.Shape();

  const pts: Array<[number, number]> = [];
  const corners: Array<{ sx: number; sy: number; a0: number; a1: number }> = [
    { sx: 1, sy: 1, a0: 0, a1: Math.PI / 2 }, // top-right
    { sx: -1, sy: 1, a0: Math.PI / 2, a1: Math.PI }, // top-left
    { sx: -1, sy: -1, a0: Math.PI, a1: Math.PI * 1.5 }, // bottom-left
    { sx: 1, sy: -1, a0: Math.PI * 1.5, a1: Math.PI * 2 }, // bottom-right
  ];

  for (const c of corners) {
    const ox = c.sx * (hw - r);
    const oy = c.sy * (hh - r);
    for (let i = 0; i <= segmentsPerCorner; i++) {
      const t = c.a0 + ((c.a1 - c.a0) * i) / segmentsPerCorner;
      const cos = Math.cos(t);
      const sin = Math.sin(t);
      const x = ox + Math.sign(cos) * Math.pow(Math.abs(cos), 2 / CORNER_EXP) * r;
      const y = oy + Math.sign(sin) * Math.pow(Math.abs(sin), 2 / CORNER_EXP) * r;
      pts.push([x, y]);
    }
  }

  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  return shape;
}

/**
 * Creates a ShapeGeometry whose UVs are cleanly mapped to [0..1] across width x height.
 */
function createNormalizedShapeGeometry(shape: THREE.Shape, width: number, height: number): THREE.ShapeGeometry {
  const geo = new THREE.ShapeGeometry(shape, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + width / 2) / width, (y + height / 2) / height);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Builds a single machined titanium lens ring using LatheGeometry so its outer taper,
 * top micro-chamfer, and inner optical barrel step catch specular highlights cleanly.
 */
function createCameraRingGeometry(outerR: number, innerR: number, height: number): THREE.LatheGeometry {
  const wall = Math.max(0.003, outerR - innerR);
  const profile = [
    new THREE.Vector2(outerR + 0.0014, 0.0), // ultra-tight seamless root into plateau glass
    new THREE.Vector2(outerR + 0.0004, height * 0.14),
    new THREE.Vector2(outerR, height * 0.3),
    new THREE.Vector2(outerR - wall * 0.08, height * 0.86),
    new THREE.Vector2(outerR - wall * 0.24, height), // crisp outer micro-chamfer
    new THREE.Vector2(innerR + wall * 0.2, height), // sleek narrow machined top lip
    new THREE.Vector2(innerR + wall * 0.04, height * 0.9), // sharp inner micro-chamfer
    new THREE.Vector2(innerR, height * 0.12),
  ];
  const geo = new THREE.LatheGeometry(profile, 72);
  let profileLen = 0;
  for (let i = 1; i < profile.length; i++) {
    profileLen += profile[i].distanceTo(profile[i - 1]);
  }
  const circ = Math.PI * 2 * ((outerR + innerR) * 0.5);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * circ, uv.getY(i) * profileLen);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Builds the raised glossy jet-black inner glass bezel collar seated inside the metal camera ring
 * (+0.28 mm taller than the outer titanium ring, framing the flush sapphire cover glass cleanly).
 */
function createInnerBezelRingGeometry(
  outerR: number,
  innerR: number,
  baseY: number,
  topY: number,
): THREE.LatheGeometry {
  const wall = Math.max(0.002, outerR - innerR);
  const profile = [
    new THREE.Vector2(outerR, baseY),
    new THREE.Vector2(outerR, topY - 0.0008),
    new THREE.Vector2(outerR - wall * 0.16, topY),
    new THREE.Vector2(innerR + wall * 0.14, topY),
    new THREE.Vector2(innerR, topY - 0.0006),
    new THREE.Vector2(innerR, baseY),
  ];
  return new THREE.LatheGeometry(profile, 72);
}

/**
 * Builds the subtle 3D protruding polished edge & micro-chamfer of the sapphire cover glass
 * rising cleanly proud of the glossy black inner bezel collar (+0.26 mm above collar / +0.44 mm above metal ring).
 */
function createSapphireGlassEdgeGeometry(
  outerR: number,
  baseY: number,
  topY: number,
): THREE.LatheGeometry {
  const bevelY = 0.0009;
  const bevelR = 0.0014;
  const wallTopY = topY - bevelY;
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(outerR, baseY),
    new THREE.Vector2(outerR, wallTopY),
  ];
  const segs = 5;
  for (let i = 1; i <= segs; i++) {
    const a = (Math.PI * 0.5 * i) / segs;
    const r = outerR - bevelR * (1 - Math.cos(a));
    const y = wallTopY + bevelY * Math.sin(a);
    profile.push(new THREE.Vector2(r, y));
  }
  return new THREE.LatheGeometry(profile, 72);
}

/**
 * Builds a CNC-milled, smoothly flared vertical capsule camera plateau (iPhone 17 style)
 * whose top/bottom end curvature uses the exact same CORNER_EXP superellipse as the phone frame
 * so its border-radius stays strictly concentric with the device corner at every angle.
 */
function createSculptedCapsuleBumpGeometry(
  centerDist: number,
  radius: number,
  height: number,
  flare: number,
  arcSegs = 56,
  edgeSegs = 12,
  profileSteps = 28,
): THREE.BufferGeometry {
  const halfDist = centerDist / 2;
  const rawPts: Array<{ x: number; y: number }> = [];

  // 1. Right straight side (bottom -> top)
  for (let i = 0; i < edgeSegs; i++) {
    const f = i / edgeSegs;
    rawPts.push({ x: radius, y: -halfDist + centerDist * f });
  }
  // 2. Top superellipse cap (0 -> PI, matches frame CORNER_EXP)
  for (let i = 0; i < arcSegs; i++) {
    const a = (Math.PI * i) / arcSegs;
    const c = Math.cos(a);
    const s = Math.sin(a);
    rawPts.push({
      x: Math.sign(c) * Math.pow(Math.abs(c), 2 / CORNER_EXP) * radius,
      y: halfDist + Math.sign(s) * Math.pow(Math.abs(s), 2 / CORNER_EXP) * radius,
    });
  }
  // 3. Left straight side (top -> bottom)
  for (let i = 0; i < edgeSegs; i++) {
    const f = i / edgeSegs;
    rawPts.push({ x: -radius, y: halfDist - centerDist * f });
  }
  // 4. Bottom superellipse cap (PI -> 2*PI, matches frame CORNER_EXP)
  for (let i = 0; i < arcSegs; i++) {
    const a = Math.PI + (Math.PI * i) / arcSegs;
    const c = Math.cos(a);
    const s = Math.sin(a);
    rawPts.push({
      x: Math.sign(c) * Math.pow(Math.abs(c), 2 / CORNER_EXP) * radius,
      y: -halfDist + Math.sign(s) * Math.pow(Math.abs(s), 2 / CORNER_EXP) * radius,
    });
  }

  // Compute smooth outward unit normals from centered perimeter tangents
  const perimCount = rawPts.length;
  const ringPts: Array<{ x: number; y: number; nx: number; ny: number }> = [];
  for (let i = 0; i < perimCount; i++) {
    const prev = rawPts[(i - 1 + perimCount) % perimCount];
    const next = rawPts[(i + 1) % perimCount];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    // CCW perimeter -> rotate tangent 90° CW for outward normal (ty, -tx)
    ringPts.push({ x: rawPts[i].x, y: rawPts[i].y, nx: ty / len, ny: -tx / len });
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Cubic Bezier cross-section (r(t), z(t)) tuned to real flagship sculpted glass cove:
  // ultra-gentle concave launch tangent to flat rear glass, sweeping steeply into a crisp rounded shoulder
  const r0 = flare;
  const r1 = flare * 0.24;
  const r2 = flare * 0.07;
  const r3 = 0;
  const z0 = 0;
  const z1 = 0;
  const z2 = height * 0.94;
  const z3 = height;

  for (let step = 0; step <= profileSteps; step++) {
    const t = step / profileSteps;
    const mt = 1 - t;
    const offset =
      mt * mt * mt * r0 + 3 * mt * mt * t * r1 + 3 * mt * t * t * r2 + t * t * t * r3;
    const z =
      mt * mt * mt * z0 + 3 * mt * mt * t * z1 + 3 * mt * t * t * z2 + t * t * t * z3;

    // Exact analytical derivative -> smooth G2 outward normal (dzDt, -drDt)
    const drDt =
      3 * mt * mt * (r1 - r0) + 6 * mt * t * (r2 - r1) + 3 * t * t * (r3 - r2);
    const dzDt =
      3 * mt * mt * (z1 - z0) + 6 * mt * t * (z2 - z1) + 3 * t * t * (z3 - z2);
    const nrRaw = dzDt;
    const nzRaw = -drDt;
    const nLen = Math.hypot(nrRaw, nzRaw) || 1;
    const nr = nrRaw / nLen;
    const nz = nzRaw / nLen;

    for (let i = 0; i < perimCount; i++) {
      const p = ringPts[i];
      const vx = p.x + p.nx * offset;
      const vy = p.y + p.ny * offset;
      positions.push(vx, vy, z);
      normals.push(p.nx * nr, p.ny * nr, nz);
      // Map V directly to height parameter t ∈ [0..1] so thickness alphaMap feathers seamlessly from skirt base to top deck
      uvs.push(i / perimCount, t);
    }
  }

  // Side skirt triangles (CCW facing outward/+Z)
  for (let step = 0; step < profileSteps; step++) {
    const row0 = step * perimCount;
    const row1 = (step + 1) * perimCount;
    for (let i = 0; i < perimCount; i++) {
      const iNext = (i + 1) % perimCount;
      const a = row0 + i;
      const b = row0 + iNext;
      const c = row1 + iNext;
      const d = row1 + i;
      indices.push(a, b, c, a, c, d);
    }
  }

  // Flat top plateau cap at z = height with clean upward normal (0, 0, 1)
  const capCenterIdx = positions.length / 3;
  positions.push(0, 0, height);
  normals.push(0, 0, 1);
  uvs.push(0.5, 1.0);

  const topRowStart = profileSteps * perimCount;
  for (let i = 0; i < perimCount; i++) {
    const iNext = (i + 1) % perimCount;
    indices.push(capCenterIdx, topRowStart + i, topRowStart + iNext);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds a 3D micro-beveled squircle glass plate (e.g. frosted rear backplate) whose UVs
 * map cleanly to [0..1] across width × height so planar shade textures stay distortion-free
 * while the perimeter catches a crisp glass-edge highlight beside the titanium frame seam.
 */
function createBeveledPlateGeometry(
  width: number,
  height: number,
  radius: number,
  depth: number,
  bevelSize: number,
  bevelThickness: number,
): THREE.ExtrudeGeometry {
  const innerW = width - 2 * bevelSize;
  const innerH = height - 2 * bevelSize;
  const innerR = Math.max(0.015, radius - bevelSize);
  const shape = createSquircleShape(innerW, innerH, innerR, 32);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 6,
    curveSegments: 1,
  });
  geo.center();

  // Re-project UVs cleanly to [0..1] across width × height
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + width / 2) / width, (y + height / 2) / height);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Builds the single large smooth conical optical slope ("大きな坂を一枚") for the bottom Main camera:
 * sweeps smoothly from the flat matte-black aperture mouth inward down to the large central lens seat.
 */
function createMainCameraFunnelGeometry(
  outerR: number,
  innerR: number,
  topY: number,
  bottomY: number,
): THREE.LatheGeometry {
  const steps = 18;
  const profile: THREE.Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Gentle curved entry lip transitioning into a clean wide continuous conical slope
    const r = outerR + (innerR - outerR) * t;
    const ease = t < 0.14 ? Math.pow(t / 0.14, 1.45) * 0.12 : 0.12 + ((t - 0.14) / 0.86) * 0.88;
    const y = topY + (bottomY - topY) * ease;
    profile.push(new THREE.Vector2(r, y));
  }
  return new THREE.LatheGeometry(profile, 72);
}

/**
 * Generates a true full-pill (stadium) THREE.Shape with maximum border-radius
 * (exact semicircular caps of radius = min(width, height) / 2 on both ends).
 */
function createPillShape(width: number, height: number): THREE.Shape {
  const shape = new THREE.Shape();
  if (height >= width) {
    const r = width / 2;
    const halfSpan = Math.max(0, height / 2 - r);
    shape.absarc(0, halfSpan, r, 0, Math.PI, false);
    shape.absarc(0, -halfSpan, r, Math.PI, Math.PI * 2, false);
  } else {
    const r = height / 2;
    const halfSpan = Math.max(0, width / 2 - r);
    shape.absarc(halfSpan, 0, r, -Math.PI / 2, Math.PI / 2, false);
    shape.absarc(-halfSpan, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  }
  shape.closePath();
  return shape;
}

/**
 * Generates a crisp 5-point pentalobe star shape for bottom-rail security screws.
 */
function createStarShape(outerR: number, innerR: number, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * Builds a solid wrap-around polymer antenna break band that completely wraps
 * across the flat outer titanium rail AND both front/back elliptical bevels
 * all the way to the front bezel & rear glass seams.
 * Local coordinates:
 * - x = 0 at outer titanium rail surface, extending inward to -bevelSize
 * - y in [-bandWidth/2, +bandWidth/2] along the rail length
 * - z in [-depth/2, +depth/2] spanning full phone thickness (back -> front)
 * Orient with rotation.z: 0 (+X right rail), PI (-X left rail), +PI/2 (+Y top rail).
 */
function createWrappedAntennaBandGeometry(
  bandWidth: number,
  depth: number,
  bevelThickness: number,
  bevelSize: number,
  bevelSegments = 16,
  outwardEps = 0.00028,
): THREE.BufferGeometry {
  const halfCoreZ = depth / 2 - bevelThickness;
  const halfW = bandWidth / 2;

  // Build ordered outer profile points (px, pz, nx, nz) from rear glass seam (-Z)
  // around rear elliptical bevel -> flat outer rail -> front elliptical bevel -> front bezel seam (+Z)
  const profile: Array<{ x: number; z: number; nx: number; nz: number }> = [];

  // Slight inward tuck at rear seam so no titanium hairline leaks between band & rear glass
  profile.push({
    x: -bevelSize - 0.0004,
    z: -depth / 2 - outwardEps,
    nx: 0,
    nz: -1,
  });

  // 1. Rear elliptical bevel: theta from PI/2 (back face) down to 0 (outer rail)
  for (let i = 0; i <= bevelSegments; i++) {
    const theta = ((bevelSegments - i) / bevelSegments) * (Math.PI / 2);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const px = -bevelSize + bevelSize * cosT;
    const pz = -(halfCoreZ + bevelThickness * sinT);
    const nxRaw = bevelThickness * cosT;
    const nzRaw = -bevelSize * sinT;
    const nLen = Math.hypot(nxRaw, nzRaw) || 1;
    const nx = nxRaw / nLen;
    const nz = nzRaw / nLen;
    profile.push({ x: px + nx * outwardEps, z: pz + nz * outwardEps, nx, nz });
  }

  // 2. Front elliptical bevel: theta from 0 (outer rail) up to PI/2 (front face)
  for (let i = 0; i <= bevelSegments; i++) {
    const theta = (i / bevelSegments) * (Math.PI / 2);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const px = -bevelSize + bevelSize * cosT;
    const pz = halfCoreZ + bevelThickness * sinT;
    const nxRaw = bevelThickness * cosT;
    const nzRaw = bevelSize * sinT;
    const nLen = Math.hypot(nxRaw, nzRaw) || 1;
    const nx = nxRaw / nLen;
    const nz = nzRaw / nLen;
    profile.push({ x: px + nx * outwardEps, z: pz + nz * outwardEps, nx, nz });
  }

  // Slight inward tuck at front bezel seam
  profile.push({
    x: -bevelSize - 0.0004,
    z: depth / 2 + outwardEps,
    nx: 0,
    nz: 1,
  });

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  // Helper to push a quad with explicit outward normal
  const pushQuad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
    n: [number, number, number],
  ) => {
    const base = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    normals.push(...n, ...n, ...n, ...n);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  // A. Smooth outer wrapped surface ribbon
  const baseOuter = positions.length / 3;
  for (const p of profile) {
    positions.push(p.x, -halfW, p.z);
    normals.push(p.nx, 0, p.nz);
    positions.push(p.x, halfW, p.z);
    normals.push(p.nx, 0, p.nz);
  }
  for (let i = 0; i < profile.length - 1; i++) {
    const i0 = baseOuter + i * 2;
    const i1 = i0 + 1;
    const i2 = i0 + 2;
    const i3 = i0 + 3;
    // Outward winding along (nx, 0, nz): profile advances +Z, y goes -halfW -> +halfW
    // Cross(dZ, dY) = (-1, 0, 0) so reverse to (i0, i1, i3, i2) -> Cross(dY, dZ) = (+1, 0, 0) = +nx!
    indices.push(i0, i1, i3, i0, i3, i2);
  }

  // B. Crisp recessed side walls at y = +halfW and y = -halfW tucked slightly into frame
  const tuck = 0.0012;
  for (let i = 0; i < profile.length - 1; i++) {
    const p0 = profile[i];
    const p1 = profile[i + 1];
    const in0x = p0.x - p0.nx * tuck;
    const in0z = p0.z - p0.nz * tuck;
    const in1x = p1.x - p1.nx * tuck;
    const in1z = p1.z - p1.nz * tuck;

    // Top side wall (+Y normal)
    pushQuad(
      [p0.x, halfW, p0.z],
      [in0x, halfW, in0z],
      [in1x, halfW, in1z],
      [p1.x, halfW, p1.z],
      [0, 1, 0],
    );
    // Bottom side wall (-Y normal)
    pushQuad(
      [p0.x, -halfW, p0.z],
      [p1.x, -halfW, p1.z],
      [in1x, -halfW, in1z],
      [in0x, -halfW, in0z],
      [0, -1, 0],
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds a precision CNC-cut side button assembly:
 * - recessed dark perimeter clearance slot ("ボタンのふち" shadow groove)
 * - subtle machined titanium cutout rim lip around the opening
 * - true full-pill (maximum borderRadius) 8-segment beveled matte titanium button
 */
interface SideButtonGeometries {
  rimGeo: THREE.ExtrudeGeometry;
  slotGeo: THREE.ExtrudeGeometry;
  btnGeo: THREE.ExtrudeGeometry;
}

function createSideButtonGeometries(
  length: number,
  thickness: number,
  protrusion: number,
  track: <T extends { dispose: () => void }>(item: T) => T,
): SideButtonGeometries {
  const rimShape = createPillShape(thickness + 0.0076, length + 0.0078);
  const rimGeo = track(
    new THREE.ExtrudeGeometry(rimShape, {
      depth: 0.0002,
      bevelEnabled: true,
      bevelThickness: 0.00035,
      bevelSize: 0.0005,
      bevelSegments: 3,
      curveSegments: 24,
    }),
  );
  rimGeo.center();

  const slotShape = createPillShape(thickness + 0.0044, length + 0.0046);
  const slotGeo = track(
    new THREE.ExtrudeGeometry(slotShape, {
      depth: 0.0004,
      bevelEnabled: true,
      bevelThickness: 0.00035,
      bevelSize: 0.00035,
      bevelSegments: 3,
      curveSegments: 24,
    }),
  );
  slotGeo.center();

  const btnShape = createPillShape(thickness, length);
  const btnGeo = track(
    new THREE.ExtrudeGeometry(btnShape, {
      depth: protrusion,
      bevelEnabled: true,
      bevelThickness: 0.0017,
      bevelSize: 0.0014,
      bevelSegments: 8,
      curveSegments: 24,
    }),
  );
  btnGeo.center();

  return { rimGeo, slotGeo, btnGeo };
}

function createSideButtonAssembly(
  geos: SideButtonGeometries,
  protrusion: number,
  buttonMat: THREE.Material,
  slotMat: THREE.Material,
  rimMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();

  const rimMesh = new THREE.Mesh(geos.rimGeo, rimMat);
  rimMesh.position.z = 0.00005;
  group.add(rimMesh);

  const slotMesh = new THREE.Mesh(geos.slotGeo, slotMat);
  slotMesh.position.z = 0.00035;
  group.add(slotMesh);

  const btnMesh = new THREE.Mesh(geos.btnGeo, buttonMat);
  btnMesh.position.z = protrusion * 0.42;
  group.add(btnMesh);

  return group;
}

const FLASH_BEZEL_TINT = new THREE.Color("#cfd2d7");

export interface SharedPhoneGeometries {
  frameGeo: THREE.ExtrudeGeometry;
  gasketGeo: THREE.ShapeGeometry;
  backGeo: THREE.ExtrudeGeometry;
  emblemGeo: THREE.PlaneGeometry;
  bumpAoGeo: THREE.PlaneGeometry;
  subDeckGeo: THREE.PlaneGeometry;
  plateauGeo: THREE.BufferGeometry;
  sharedRingGeo: THREE.LatheGeometry;
  sharedInnerBezelGeo: THREE.LatheGeometry;
  sharedBarrelWallGeo: THREE.CylinderGeometry;
  sharedChamberGeo: THREE.CircleGeometry;
  topBaffleOuterGeo: THREE.RingGeometry;
  topBaffleStep1Geo: THREE.CylinderGeometry;
  topBaffleMidGeo: THREE.RingGeometry;
  topBaffleStep2Geo: THREE.CylinderGeometry;
  topApertureRimGeo: THREE.RingGeometry;
  topCoreOpticGeo: THREE.CircleGeometry;
  topInnerOpticGeo: THREE.SphereGeometry;
  topOpticGeo: THREE.SphereGeometry;
  mainFlatMaskGeo: THREE.RingGeometry;
  mainFunnelGeo: THREE.LatheGeometry;
  mainLensRimGeo: THREE.RingGeometry;
  mainCoreOpticGeo: THREE.CircleGeometry;
  mainInnerOpticGeo: THREE.SphereGeometry;
  mainOpticGeo: THREE.SphereGeometry;
  sharedRearMaskGeo: THREE.RingGeometry;
  sharedSapphireEdgeGeo: THREE.LatheGeometry;
  sharedSapphireGeo: THREE.SphereGeometry;
  dotGeo: THREE.CircleGeometry;
  flashSocketGeo: THREE.CircleGeometry;
  flashLedDieGeo: THREE.CircleGeometry;
  flashRimGeo: THREE.RingGeometry;
  flashDiscGeo: THREE.CircleGeometry;
  bezelGeo: THREE.ShapeGeometry;
  screenGeo: THREE.ShapeGeometry;
  islandGeo: THREE.ShapeGeometry;
  irSensorGeo: THREE.CircleGeometry;
  frontCamRimGeo: THREE.RingGeometry;
  frontCamOpticGeo: THREE.CircleGeometry;
  earGeo: THREE.PlaneGeometry;
  coverGlassGeo: THREE.ShapeGeometry;
  actionBtnGeos: SideButtonGeometries;
  volBtnGeos: SideButtonGeometries;
  powerBtnGeos: SideButtonGeometries;
  wrappedBandGeo: THREE.BufferGeometry;
  usbBezelGeo: THREE.ShapeGeometry;
  usbOuterGeo: THREE.ShapeGeometry;
  usbTongueGeo: THREE.ShapeGeometry;
  screwBoreGeo: THREE.CircleGeometry;
  screwHeadGeo: THREE.CircleGeometry;
  screwStarGeo: THREE.ShapeGeometry;
  holeGeo: THREE.CircleGeometry;
  sapphireCrownCenterZ: number;
  dispose: () => void;
}

export function createSharedPhoneGeometries(): SharedPhoneGeometries {
  const { width: W, height: H, depth: D, cornerRadius: R, bevelThickness: BT, bevelSize: BS } = PHONE_DIM;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // 1. Titanium middle frame
  const coreW = W - 2 * BS;
  const coreH = H - 2 * BS;
  const coreR = Math.max(0.02, R - BS);
  const frameShape = createSquircleShape(coreW, coreH, coreR, 30);
  const frameGeo = track(
    new THREE.ExtrudeGeometry(frameShape, {
      depth: D - 2 * BT,
      bevelEnabled: true,
      bevelThickness: BT,
      bevelSize: BS,
      bevelSegments: 16,
      curveSegments: 1,
    }),
  );
  frameGeo.center();

  // 2. Rear gasket, beveled backplate, emblem
  const gasketW = W - 2 * BS;
  const gasketH = H - 2 * BS;
  const gasketR = R - BS;
  const gasketShape = createSquircleShape(gasketW, gasketH, gasketR, 32);
  const gasketGeo = track(createNormalizedShapeGeometry(gasketShape, gasketW, gasketH));

  const backGap = 0.002;
  const backW = W - 2 * (BS + backGap);
  const backH = H - 2 * (BS + backGap);
  const backR = R - (BS + backGap);
  const backGeo = track(createBeveledPlateGeometry(backW, backH, backR, 0.0004, 0.0012, 0.0009));

  const emblemGeo = track(new THREE.PlaneGeometry(0.165, 0.165));

  // 3. Sculpted vertical capsule camera system
  const camYs = [H / 2 - R, H / 2 - R - 0.188];
  const lensDist = camYs[0] - camYs[1];
  const pillRadius = 0.0915;
  const plateauHeight = 0.0175;
  const plateauFlare = 0.0205;
  const bumpOuterR = pillRadius + plateauFlare;

  const bumpAoW = bumpOuterR * 2.42;
  const bumpAoH = (lensDist + bumpOuterR * 2) * 1.2;
  const bumpAoGeo = track(new THREE.PlaneGeometry(bumpAoW, bumpAoH));

  const subDeckW = bumpOuterR * 2.16;
  const subDeckH = (lensDist + bumpOuterR * 2) * 1.08;
  const subDeckGeo = track(new THREE.PlaneGeometry(subDeckW, subDeckH));

  const plateauGeo = track(
    createSculptedCapsuleBumpGeometry(lensDist, pillRadius, plateauHeight, plateauFlare),
  );

  const outerRingR = 0.088;
  const innerRingR = 0.0804;
  const innerBezelR = 0.073;
  const ringHeight = 0.0115;
  const innerBezelHeight = ringHeight + 0.0018;
  const sapphireTopY = ringHeight + 0.0044;

  const sharedRingGeo = track(createCameraRingGeometry(outerRingR, innerRingR, ringHeight));
  const sharedInnerBezelGeo = track(
    createInnerBezelRingGeometry(innerRingR + 0.0003, innerBezelR, ringHeight * 0.45, innerBezelHeight),
  );
  const sharedBarrelWallGeo = track(
    new THREE.CylinderGeometry(innerBezelR * 0.996, innerBezelR * 0.94, ringHeight * 0.95, 72, 1, true),
  );
  const sharedChamberGeo = track(new THREE.CircleGeometry(innerBezelR * 0.992, 72));

  // Top camera (Ultra Wide)
  const topBaffleOuterGeo = track(new THREE.RingGeometry(0.0475, innerBezelR * 0.995, 72));
  const topBaffleStep1Geo = track(new THREE.CylinderGeometry(0.0475, 0.0475, 0.0024, 72, 1, true));
  const topBaffleMidGeo = track(new THREE.RingGeometry(0.0332, 0.0479, 72));
  const topBaffleStep2Geo = track(new THREE.CylinderGeometry(0.0332, 0.0332, 0.002, 72, 1, true));
  const topApertureRimGeo = track(new THREE.RingGeometry(0.0268, 0.029, 72));
  const topCoreOpticGeo = track(new THREE.CircleGeometry(0.0275, 64));
  const topInnerOpticGeo = track(
    new THREE.SphereGeometry(0.035, 48, 22, 0, Math.PI * 2, 0, Math.PI * 0.155),
  );
  const topOpticGeo = track(
    new THREE.SphereGeometry(0.068, 52, 26, 0, Math.PI * 2, 0, Math.PI * 0.132),
  );

  // Bottom camera (Main Wide)
  const mainFlatMaskGeo = track(new THREE.RingGeometry(0.0512, innerBezelR * 0.996, 72));
  const mainFunnelGeo = track(createMainCameraFunnelGeometry(0.0516, 0.0326, 0.0108, 0.0044));
  const mainLensRimGeo = track(new THREE.RingGeometry(0.0322, 0.0342, 72));
  const mainCoreOpticGeo = track(new THREE.CircleGeometry(0.0336, 64));
  const mainInnerOpticGeo = track(
    new THREE.SphereGeometry(0.046, 48, 22, 0, Math.PI * 2, 0, Math.PI * 0.175),
  );
  const mainOpticGeo = track(
    new THREE.SphereGeometry(0.074, 56, 28, 0, Math.PI * 2, 0, Math.PI * 0.148),
  );

  const sharedRearMaskGeo = track(new THREE.RingGeometry(0.06, innerBezelR + 0.0002, 72));
  const sharedSapphireEdgeGeo = track(
    createSapphireGlassEdgeGeometry(innerBezelR + 0.0002, innerBezelHeight - 0.0004, sapphireTopY),
  );
  const sapphireFaceR = innerBezelR - 0.0011;
  const sapphireCrownSphereR = 0.52;
  const sapphireCrownTheta = Math.asin(sapphireFaceR / sapphireCrownSphereR);
  const sharedSapphireGeo = track(
    new THREE.SphereGeometry(sapphireCrownSphereR, 72, 24, 0, Math.PI * 2, 0, sapphireCrownTheta),
  );
  const sapphireCrownCenterZ = -sapphireTopY + sapphireCrownSphereR * Math.cos(sapphireCrownTheta);

  const dotGeo = track(new THREE.CircleGeometry(0.0066, 28));
  const flashSocketGeo = track(new THREE.CircleGeometry(0.022, 48));
  const flashLedDieGeo = track(new THREE.CircleGeometry(0.0192, 40));
  const flashRimGeo = track(new THREE.RingGeometry(0.0218, 0.0242, 48));
  const flashDiscGeo = track(new THREE.CircleGeometry(0.0221, 48));

  // 4. Front display stack
  const frontGap = 0.001;
  const bezelW = W - 2 * (BS + frontGap);
  const bezelH = H - 2 * (BS + frontGap);
  const bezelR = R - (BS + frontGap);
  const bezelShape = createSquircleShape(bezelW, bezelH, bezelR, 28);
  const bezelGeo = track(createNormalizedShapeGeometry(bezelShape, bezelW, bezelH));

  const screenInset = 2 * (BS + frontGap) + 0.02;
  const screenW = W - screenInset;
  const screenH = H - screenInset;
  const screenR = R - screenInset * 0.5;
  const screenShape = createSquircleShape(screenW, screenH, screenR, 28);
  const screenGeo = track(createNormalizedShapeGeometry(screenShape, screenW, screenH));

  const islandW = 0.212;
  const islandH = 0.058;
  const islandR = islandH / 2;
  const islandHalfSpan = islandW / 2 - islandR;
  const islandShape = new THREE.Shape();
  islandShape.absarc(islandHalfSpan, 0, islandR, -Math.PI / 2, Math.PI / 2, false);
  islandShape.absarc(-islandHalfSpan, 0, islandR, Math.PI / 2, (Math.PI * 3) / 2, false);
  islandShape.closePath();
  const islandGeo = track(new THREE.ShapeGeometry(islandShape, 24));

  const irSensorGeo = track(new THREE.CircleGeometry(0.0105, 24));
  const frontCamRimGeo = track(new THREE.RingGeometry(0.0112, 0.0148, 32));
  const frontCamOpticGeo = track(new THREE.CircleGeometry(0.0114, 32));
  const earGeo = track(new THREE.PlaneGeometry(0.105, 0.0048));
  // Front cover glass shares exact same geometry shape/UVs as bezelGeo
  const coverGlassGeo = bezelGeo;

  // 5. Side buttons (volUp and volDown share identical 0.108 length geometry)
  const btnDepth = D * 0.32;
  const btnProtrusion = 0.0055;
  const actionBtnGeos = createSideButtonGeometries(0.052, btnDepth, btnProtrusion, track);
  const volBtnGeos = createSideButtonGeometries(0.108, btnDepth, btnProtrusion, track);
  const powerBtnGeos = createSideButtonGeometries(0.192, btnDepth, btnProtrusion, track);

  // 6. Antenna bands
  const bandThick = 0.0125;
  const wrappedBandGeo = track(createWrappedAntennaBandGeometry(bandThick, D, BT, BS, 16, 0.00028));

  // 7. Bottom edge ports, screws & speaker holes
  const usbBezelGeo = track(new THREE.ShapeGeometry(createPillShape(0.094, 0.029), 28));
  const usbOuterGeo = track(new THREE.ShapeGeometry(createPillShape(0.086, 0.0235), 28));
  const usbTongueGeo = track(new THREE.ShapeGeometry(createPillShape(0.056, 0.0066), 20));
  const screwBoreGeo = track(new THREE.CircleGeometry(0.0114, 32));
  const screwHeadGeo = track(new THREE.CircleGeometry(0.0102, 32));
  const screwStarGeo = track(new THREE.ShapeGeometry(createStarShape(0.0066, 0.0031, 5)));
  const holeGeo = track(new THREE.CircleGeometry(0.0062, 16));

  return {
    frameGeo,
    gasketGeo,
    backGeo,
    emblemGeo,
    bumpAoGeo,
    subDeckGeo,
    plateauGeo,
    sharedRingGeo,
    sharedInnerBezelGeo,
    sharedBarrelWallGeo,
    sharedChamberGeo,
    topBaffleOuterGeo,
    topBaffleStep1Geo,
    topBaffleMidGeo,
    topBaffleStep2Geo,
    topApertureRimGeo,
    topCoreOpticGeo,
    topInnerOpticGeo,
    topOpticGeo,
    mainFlatMaskGeo,
    mainFunnelGeo,
    mainLensRimGeo,
    mainCoreOpticGeo,
    mainInnerOpticGeo,
    mainOpticGeo,
    sharedRearMaskGeo,
    sharedSapphireEdgeGeo,
    sharedSapphireGeo,
    dotGeo,
    flashSocketGeo,
    flashLedDieGeo,
    flashRimGeo,
    flashDiscGeo,
    bezelGeo,
    screenGeo,
    islandGeo,
    irSensorGeo,
    frontCamRimGeo,
    frontCamOpticGeo,
    earGeo,
    coverGlassGeo,
    actionBtnGeos,
    volBtnGeos,
    powerBtnGeos,
    wrappedBandGeo,
    usbBezelGeo,
    usbOuterGeo,
    usbTongueGeo,
    screwBoreGeo,
    screwHeadGeo,
    screwStarGeo,
    holeGeo,
    sapphireCrownCenterZ,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export interface AeraPhoneInstance {
  group: THREE.Group;
  setFinish: (finishId: FinishId) => void;
  setWallpaperIntensity: (intensity: number) => void;
  dispose: () => void;
}

export interface SharedPhoneTextures {
  beadBlasted: ReturnType<typeof createBeadBlastedTitaniumMaps>;
  glassGrain: THREE.CanvasTexture;
  rearGlassShadeTex: THREE.CanvasTexture;
  bumpAoTex: THREE.CanvasTexture;
  plateauThicknessAlphaTex: THREE.CanvasTexture;
  plateauSubDeckAlphaTex: THREE.CanvasTexture;
  emblemTex: THREE.CanvasTexture;
  flashTex: THREE.CanvasTexture;
  cameraChamberTex: THREE.CanvasTexture;
  opticCoreWideTex: THREE.CanvasTexture;
  opticCoreUltraTex: THREE.CanvasTexture;
  baffleNormalTex: THREE.CanvasTexture;
  ledNormalTex: THREE.CanvasTexture;
  geometries: SharedPhoneGeometries;
  dispose: () => void;
}

export function createSharedPhoneTextures(): SharedPhoneTextures {
  const beadBlasted = createBeadBlastedTitaniumMaps(512, 24);
  const glassGrain = createMicroGrainTexture(256, 10, 8, 16);
  const rearGlassShadeTex = createRearGlassShadeTexture(256, 512);
  const bumpAoTex = createBumpAoTexture(256, 384);
  const plateauThicknessAlphaTex = createPlateauThicknessAlphaTexture(256);
  const plateauSubDeckAlphaTex = createPlateauSubDeckAlphaTexture(256, 448);
  const emblemTex = createAeraEmblemTexture(512);
  const flashTex = createFlashTexture(256);
  const cameraChamberTex = createCameraChamberTexture(512);
  const opticCoreWideTex = createCameraOpticCoreTexture("wide", 512);
  const opticCoreUltraTex = createCameraOpticCoreTexture("ultrawide", 512);
  const baffleNormalTex = createConcentricBaffleNormalTexture(512, 28);
  const ledNormalTex = createLedFresnelNormalTexture(256);
  const geometries = createSharedPhoneGeometries();

  return {
    beadBlasted,
    glassGrain,
    rearGlassShadeTex,
    bumpAoTex,
    plateauThicknessAlphaTex,
    plateauSubDeckAlphaTex,
    emblemTex,
    flashTex,
    cameraChamberTex,
    opticCoreWideTex,
    opticCoreUltraTex,
    baffleNormalTex,
    ledNormalTex,
    geometries,
    dispose: () => {
      beadBlasted.normalMap.dispose();
      beadBlasted.roughnessMap.dispose();
      beadBlasted.microMap.dispose();
      glassGrain.dispose();
      rearGlassShadeTex.dispose();
      bumpAoTex.dispose();
      plateauThicknessAlphaTex.dispose();
      plateauSubDeckAlphaTex.dispose();
      emblemTex.dispose();
      flashTex.dispose();
      cameraChamberTex.dispose();
      opticCoreWideTex.dispose();
      opticCoreUltraTex.dispose();
      baffleNormalTex.dispose();
      ledNormalTex.dispose();
      geometries.dispose();
    },
  };
}

export function createAeraPhone(
  initialFinish: FinishId = "raw-titanium",
  sharedTextures?: SharedPhoneTextures,
): AeraPhoneInstance {
  const { width: W, height: H, depth: D, cornerRadius: R, bevelSize: BS } = PHONE_DIM;
  const root = new THREE.Group();
  root.name = "Aera1";

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Use shared procedural textures & geometries when provided (e.g. 8-phone hero choreography), else create & track locally
  const ownedTextures = sharedTextures ? null : createSharedPhoneTextures();
  if (ownedTextures) disposables.push(ownedTextures);
  const tex = sharedTextures ?? ownedTextures!;
  const {
    beadBlasted,
    glassGrain,
    rearGlassShadeTex,
    bumpAoTex,
    plateauThicknessAlphaTex,
    plateauSubDeckAlphaTex,
    emblemTex,
    flashTex,
    cameraChamberTex,
    opticCoreWideTex,
    opticCoreUltraTex,
    baffleNormalTex,
    ledNormalTex,
    geometries: geo,
  } = tex;

  // ---------- PBR Materials ----------
  const frameMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#beb9b0",
      map: beadBlasted.microMap,
      metalness: 0.8,
      roughness: 0.55,
      roughnessMap: beadBlasted.roughnessMap,
      normalMap: beadBlasted.normalMap,
      normalScale: new THREE.Vector2(0.58, 0.58),
      clearcoat: 0.0,
      envMapIntensity: 1.22,
    }),
  );

  const buttonMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#beb9b0",
      map: beadBlasted.microMap,
      metalness: 0.82,
      roughness: 0.5,
      roughnessMap: beadBlasted.roughnessMap,
      normalMap: beadBlasted.normalMap,
      normalScale: new THREE.Vector2(0.42, 0.42),
      clearcoat: 0.0,
      envMapIntensity: 1.24,
    }),
  );

  // Subtle machined titanium bevel lip framing each CNC side button cutout
  const buttonRimMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#beb9b0",
      map: beadBlasted.microMap,
      metalness: 0.84,
      roughness: 0.42,
      roughnessMap: beadBlasted.roughnessMap,
      normalMap: beadBlasted.normalMap,
      normalScale: new THREE.Vector2(0.24, 0.24),
      clearcoat: 0.0,
      envMapIntensity: 1.28,
    }),
  );

  // Crisp dark recessed clearance groove directly around every side button
  const buttonSlotMat = track(
    new THREE.MeshStandardMaterial({
      color: "#0f1014",
      metalness: 0.18,
      roughness: 0.9,
      envMapIntensity: 0.22,
    }),
  );

  const antennaMat = track(
    new THREE.MeshStandardMaterial({
      color: "#9e9990",
      metalness: 0.14,
      roughness: 0.58,
      envMapIntensity: 0.72,
    }),
  );

  // Deep recessed shadow gap channel separating the titanium frame from the beveled rear glass plate
  const backGasketMat = track(
    new THREE.MeshStandardMaterial({
      color: "#111217",
      metalness: 0.14,
      roughness: 0.9,
      envMapIntensity: 0.25,
    }),
  );

  const backGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#bab5ac",
      map: rearGlassShadeTex,
      metalness: 0.0,
      roughness: 0.92,
      roughnessMap: glassGrain,
      bumpMap: glassGrain,
      bumpScale: 0.00008,
      clearcoat: 0.0,
      reflectivity: 0.04,
      specularIntensity: 0.08,
      ior: 1.2,
      envMapIntensity: 0.16,
    }),
  );

  const emblemMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#8a857c",
      alphaMap: emblemTex,
      transparent: true,
      opacity: 0.82,
      metalness: 0.12,
      roughness: 0.18,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
      depthWrite: false,
      envMapIntensity: 1.15,
    }),
  );

  const bumpAoMat = track(
    new THREE.MeshBasicMaterial({
      map: bumpAoTex,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
  );

  // Recessed dark internal camera bay underlay seated beneath the raised translucent glass plateau
  const plateauSubDeckMat = track(
    new THREE.MeshStandardMaterial({
      color: "#5e5a53",
      alphaMap: plateauSubDeckAlphaTex,
      transparent: true,
      opacity: 0.34,
      metalness: 0.0,
      roughness: 0.96,
      envMapIntensity: 0.04,
      depthWrite: false,
    }),
  );

  // Sculpted semi-translucent darkened smoked glass camera plateau:
  // feathers seamlessly from opacity 0 at the matte rear glass base into deep translucent tinted glass
  const cameraPlateauMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#8a867e",
      alphaMap: plateauThicknessAlphaTex,
      transparent: true,
      opacity: 0.62,
      metalness: 0.0,
      roughness: 0.36,
      clearcoat: 0.42,
      clearcoatRoughness: 0.24,
      reflectivity: 0.45,
      specularIntensity: 0.48,
      ior: 1.52,
      depthWrite: false,
      envMapIntensity: 0.5,
    }),
  );

  const cameraRingMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#a9a49b",
      map: beadBlasted.microMap,
      metalness: 0.84,
      roughness: 0.4,
      roughnessMap: beadBlasted.roughnessMap,
      normalMap: beadBlasted.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      clearcoat: 0.0,
      envMapIntensity: 1.2,
    }),
  );

  const barrelWallMat = track(
    new THREE.MeshStandardMaterial({
      color: "#010102",
      metalness: 0.02,
      roughness: 0.98,
      envMapIntensity: 0.03,
      side: THREE.DoubleSide,
    }),
  );

  const cameraChamberMat = track(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: cameraChamberTex,
      metalness: 0.02,
      roughness: 0.92,
      envMapIntensity: 0.04,
    }),
  );

  // Raised glossy jet-black inner glass collar seated inside the metal camera ring
  const lensInnerBezelMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#030406",
      metalness: 0.04,
      roughness: 0.06,
      clearcoat: 0.85,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.1,
    }),
  );

  // Matte-black ceramic frit mask bonded to the underside periphery of the sapphire cover glass
  const rearMirrorMaskMat = track(
    new THREE.MeshStandardMaterial({
      color: "#010102",
      metalness: 0.01,
      roughness: 0.82,
      envMapIntensity: 0.02,
    }),
  );

  // Deep light-absorbing AR-coated internal camera baffles (low reflection so surface sapphire glass dominates)
  const baffleOuterMat = track(
    new THREE.MeshStandardMaterial({
      color: "#040508",
      metalness: 0.03,
      roughness: 0.94,
      normalMap: baffleNormalTex,
      normalScale: new THREE.Vector2(0.36, 0.36),
      envMapIntensity: 0.07,
    }),
  );

  const baffleMidMat = track(
    new THREE.MeshStandardMaterial({
      color: "#07080d",
      metalness: 0.05,
      roughness: 0.88,
      normalMap: baffleNormalTex,
      normalScale: new THREE.Vector2(0.32, 0.32),
      envMapIntensity: 0.09,
    }),
  );

  const baffleStepWallMat = track(
    new THREE.MeshStandardMaterial({
      color: "#0a0c12",
      metalness: 0.08,
      roughness: 0.84,
      envMapIntensity: 0.1,
      side: THREE.DoubleSide,
    }),
  );

  // Bottom Main camera: wide pitch-black flat outer mask + single large smooth dark matte conical slope
  const mainFlatMaskMat = track(
    new THREE.MeshStandardMaterial({
      color: "#030406",
      metalness: 0.02,
      roughness: 0.95,
      envMapIntensity: 0.03,
    }),
  );

  const mainSlopeMat = track(
    new THREE.MeshStandardMaterial({
      color: "#0e1016",
      metalness: 0.05,
      roughness: 0.8,
      envMapIntensity: 0.14,
      side: THREE.DoubleSide,
    }),
  );

  const apertureStealthRimMat = track(
    new THREE.MeshStandardMaterial({
      color: "#11141e",
      metalness: 0.2,
      roughness: 0.74,
      envMapIntensity: 0.12,
    }),
  );

  const apertureRingMat = track(
    new THREE.MeshStandardMaterial({
      color: "#1b1e25",
      metalness: 0.85,
      roughness: 0.28,
      envMapIntensity: 0.9,
    }),
  );

  const createOpticCoreMaterial = (tex: THREE.Texture) =>
    track(
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        map: tex,
        emissive: new THREE.Color("#ffffff"),
        emissiveMap: tex,
        emissiveIntensity: 0.28,
        metalness: 0.02,
        roughness: 0.24,
        clearcoat: 0.1,
        clearcoatRoughness: 0.18,
        iridescence: 0.4,
        iridescenceIOR: 1.36,
        iridescenceThicknessRange: [260, 580],
        envMapIntensity: 0.12,
      }),
    );

  const opticCoreWideMat = createOpticCoreMaterial(opticCoreWideTex);
  const opticCoreUltraMat = createOpticCoreMaterial(opticCoreUltraTex);

  // Subtle AR-coated inner convex glass meniscus domes (kept quiet beneath the crisp reflective outer sapphire crystal)
  const opticalElementMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#020612",
      metalness: 0.01,
      roughness: 0.12,
      transparent: true,
      opacity: 0.06,
      clearcoat: 0.12,
      clearcoatRoughness: 0.14,
      iridescence: 0.4,
      iridescenceIOR: 1.35,
      iridescenceThicknessRange: [300, 620],
      depthWrite: false,
      envMapIntensity: 0.12,
    }),
  );

  const nestedInnerLensMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#020510",
      metalness: 0.01,
      roughness: 0.11,
      transparent: true,
      opacity: 0.07,
      clearcoat: 0.14,
      clearcoatRoughness: 0.13,
      iridescence: 0.38,
      iridescenceIOR: 1.38,
      iridescenceThicknessRange: [240, 540],
      depthWrite: false,
      envMapIntensity: 0.14,
    }),
  );

  const innerOpticMat = opticCoreWideMat;

  const pupilMat = track(
    new THREE.MeshBasicMaterial({
      color: "#000000",
    }),
  );

  // Outer protruding sapphire crystal cover glass: premultipliedAlpha preserves full-strength crisp Fresnel glass reflections
  // across the entire outer crystal surface while keeping deep internal camera parts cleanly visible underneath
  const sapphireCoverMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#05070c",
      metalness: 0.16,
      roughness: 0.006,
      transparent: true,
      opacity: 0.24,
      premultipliedAlpha: true,
      clearcoat: 1.0,
      clearcoatRoughness: 0.004,
      specularIntensity: 1.0,
      reflectivity: 1.0,
      ior: 1.9,
      iridescence: 0.16,
      iridescenceIOR: 1.35,
      iridescenceThicknessRange: [180, 420],
      depthWrite: false,
      envMapIntensity: 4.5,
    }),
  );

  // Polished 3D micro-beveled sapphire cover glass perimeter edge catching crisp studio rim highlights
  const sapphireEdgeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#111620",
      metalness: 0.14,
      roughness: 0.01,
      transparent: true,
      opacity: 0.84,
      premultipliedAlpha: true,
      clearcoat: 1.0,
      clearcoatRoughness: 0.006,
      specularIntensity: 1.0,
      reflectivity: 1.0,
      ior: 1.9,
      envMapIntensity: 3.6,
    }),
  );

  const bezelMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#050608",
      metalness: 0.04,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.2,
    }),
  );

  const screenMat = track(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: getWallpaperTexture(initialFinish),
      emissive: new THREE.Color("#ffffff"),
      emissiveMap: getWallpaperTexture(initialFinish),
      emissiveIntensity: 0.82,
      roughness: 0.14,
      metalness: 0.02,
      envMapIntensity: 0.35,
    }),
  );

  const coverGlassSheenMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      metalness: 0.02,
      roughness: 0.035,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.085,
      depthWrite: false,
      envMapIntensity: 1.45,
    }),
  );

  const cavityMat = track(
    new THREE.MeshStandardMaterial({
      color: "#08090b",
      metalness: 0.2,
      roughness: 0.85,
    }),
  );

  const flashBezelMat = track(
    new THREE.MeshStandardMaterial({
      color: "#adb0b5",
      metalness: 0.85,
      roughness: 0.24,
      envMapIntensity: 1.45,
    }),
  );

  // Recessed warm yellow-white True-Tone LED phosphor die behind the frosted Fresnel lens
  const flashLedDieMat = track(
    new THREE.MeshStandardMaterial({
      color: "#fff094",
      emissive: new THREE.Color("#ffe985"),
      emissiveIntensity: 0.14,
      roughness: 0.45,
      metalness: 0.04,
      envMapIntensity: 0.25,
    }),
  );

  // Translucent frosted Fresnel cover glass with dual-zone concentric micro-ribs
  const flashGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      map: flashTex,
      normalMap: ledNormalTex,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.34,
      metalness: 0.02,
      transparent: true,
      opacity: 0.8,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12,
      depthWrite: false,
      envMapIntensity: 1.35,
    }),
  );

  // ---------- 1. Grade-5 Titanium Middle Frame (5.6mm ultra-thin) ----------
  const frameMesh = new THREE.Mesh(geo.frameGeo, frameMat);
  frameMesh.name = "TitaniumFrame";
  root.add(frameMesh);

  // ---------- 2. Rear Silk-Matte Etched Glass (-Z face) + Precision Hairline Frame Seam ----------
  const gasketMesh = new THREE.Mesh(geo.gasketGeo, backGasketMat);
  gasketMesh.rotation.y = Math.PI;
  gasketMesh.position.z = -D / 2 - 0.0001;
  root.add(gasketMesh);

  const backMesh = new THREE.Mesh(geo.backGeo, backGlassMat);
  backMesh.rotation.y = Math.PI; // face -Z
  backMesh.position.z = -D / 2 - 0.0004; // outer flat rear surface sits cleanly at z = -D/2 - 0.0015
  backMesh.name = "RearGlass";
  root.add(backMesh);

  const backFaceZ = -D / 2 - 0.0015;

  // Tone-on-tone glossy etched fictional Aera monogram centered on the frosted rear glass
  const emblemMesh = new THREE.Mesh(geo.emblemGeo, emblemMat);
  emblemMesh.rotation.y = Math.PI;
  emblemMesh.position.set(0, 0.04, backFaceZ - 0.00018);
  emblemMesh.name = "AeraRearEmblem";
  root.add(emblemMesh);

  // ---------- 3. Sculpted Vertical Capsule Camera System (rear top-left => +X, +Y) ----------
  const cameraGroup = new THREE.Group();
  cameraGroup.name = "SculptedCapsuleCamera";
  // Top lens & top capsule arc share the EXACT same concentric center (W/2 - R, H/2 - R) as the phone corner!
  const camX = W / 2 - R;
  const camYs = [H / 2 - R, H / 2 - R - 0.188]; // idx 0 = Top (Ultra Wide), idx 1 = Bottom (Main Wide)
  const pillCenterY = (camYs[0] + camYs[1]) / 2;

  const pillRadius = 0.0915;
  const plateauHeight = 0.0175;
  const plateauFlare = 0.0205;

  const bumpAoMesh = new THREE.Mesh(geo.bumpAoGeo, bumpAoMat);
  bumpAoMesh.rotation.y = Math.PI;
  bumpAoMesh.position.set(camX, pillCenterY - 0.004, backFaceZ - 0.00008);
  cameraGroup.add(bumpAoMesh);

  const plateauSubDeckMesh = new THREE.Mesh(geo.subDeckGeo, plateauSubDeckMat);
  plateauSubDeckMesh.rotation.y = Math.PI;
  plateauSubDeckMesh.position.set(camX, pillCenterY, backFaceZ - 0.00011);
  plateauSubDeckMesh.renderOrder = 0;
  cameraGroup.add(plateauSubDeckMesh);

  const plateauMesh = new THREE.Mesh(geo.plateauGeo, cameraPlateauMat);
  plateauMesh.rotation.y = Math.PI; // face -Z
  plateauMesh.position.set(camX, pillCenterY, backFaceZ - 0.00014);
  plateauMesh.renderOrder = 1;
  plateauMesh.name = "CameraCapsulePlateau";
  cameraGroup.add(plateauMesh);

  const ringHeight = 0.0115;
  const lensBaseZ = backFaceZ - 0.0001 - plateauHeight + 0.0004;

  camYs.forEach((cy, idx) => {
    const lens = new THREE.Group();
    lens.position.set(camX, cy, lensBaseZ);

    // 1. Machined bead-blasted titanium outer ring (Lathe axis +Y -> rotate toward -Z)
    const ring = new THREE.Mesh(geo.sharedRingGeo, cameraRingMat);
    ring.rotation.x = -Math.PI / 2;
    lens.add(ring);

    // 2. Raised glossy jet-black inner glass bezel collar
    const innerBezel = new THREE.Mesh(geo.sharedInnerBezelGeo, lensInnerBezelMat);
    innerBezel.rotation.x = -Math.PI / 2;
    lens.add(innerBezel);

    // 3. Open-ended pitch-black light-absorbing inner barrel wall
    const barrelWall = new THREE.Mesh(geo.sharedBarrelWallGeo, barrelWallMat);
    barrelWall.rotation.x = Math.PI / 2;
    barrelWall.position.z = -ringHeight * 0.5;
    lens.add(barrelWall);

    // 4. Deep velvety pitch-black optical chamber floor
    const chamber = new THREE.Mesh(geo.sharedChamberGeo, cameraChamberMat);
    chamber.rotation.y = Math.PI;
    chamber.position.z = -0.0036;
    lens.add(chamber);

    if (idx === 0) {
      // TOP CAMERA (Ultra Wide): multi-stepped concentric-grooved optical baffle + compact central optic
      const baffleOuter = new THREE.Mesh(geo.topBaffleOuterGeo, baffleOuterMat);
      baffleOuter.rotation.y = Math.PI;
      baffleOuter.position.z = -0.0086;
      lens.add(baffleOuter);

      const baffleStep1 = new THREE.Mesh(geo.topBaffleStep1Geo, baffleStepWallMat);
      baffleStep1.rotation.x = Math.PI / 2;
      baffleStep1.position.z = -0.0074;
      lens.add(baffleStep1);

      const baffleMid = new THREE.Mesh(geo.topBaffleMidGeo, baffleMidMat);
      baffleMid.rotation.y = Math.PI;
      baffleMid.position.z = -0.0062;
      lens.add(baffleMid);

      const baffleStep2 = new THREE.Mesh(geo.topBaffleStep2Geo, baffleStepWallMat);
      baffleStep2.rotation.x = Math.PI / 2;
      baffleStep2.position.z = -0.0052;
      lens.add(baffleStep2);

      const apertureRim = new THREE.Mesh(geo.topApertureRimGeo, apertureStealthRimMat);
      apertureRim.rotation.y = Math.PI;
      apertureRim.position.z = -0.005;
      lens.add(apertureRim);

      const coreOptic = new THREE.Mesh(geo.topCoreOpticGeo, opticCoreUltraMat);
      coreOptic.rotation.y = Math.PI;
      coreOptic.position.z = -0.0047;
      lens.add(coreOptic);

      const innerOptic = new THREE.Mesh(geo.topInnerOpticGeo, nestedInnerLensMat);
      innerOptic.rotation.x = -Math.PI / 2;
      innerOptic.position.z = 0.0264;
      innerOptic.renderOrder = 2;
      lens.add(innerOptic);

      const optic = new THREE.Mesh(geo.topOpticGeo, opticalElementMat);
      optic.rotation.x = -Math.PI / 2;
      optic.position.z = 0.0574;
      optic.renderOrder = 3;
      lens.add(optic);
    } else {
      // BOTTOM CAMERA (Main Wide): wide smooth pitch-black outer flat mask -> ONE large continuous smooth conical slope -> LARGE central convex lens
      const flatMask = new THREE.Mesh(geo.mainFlatMaskGeo, mainFlatMaskMat);
      flatMask.rotation.y = Math.PI;
      flatMask.position.z = -0.0108;
      lens.add(flatMask);

      const funnelSlope = new THREE.Mesh(geo.mainFunnelGeo, mainSlopeMat);
      funnelSlope.rotation.x = -Math.PI / 2; // Lathe +Y -> -Z (outer lip at -0.0108 sweeping smoothly down to -0.0044)
      lens.add(funnelSlope);

      const lensRim = new THREE.Mesh(geo.mainLensRimGeo, apertureStealthRimMat);
      lensRim.rotation.y = Math.PI;
      lensRim.position.z = -0.0046;
      lens.add(lensRim);

      const coreOptic = new THREE.Mesh(geo.mainCoreOpticGeo, opticCoreWideMat);
      coreOptic.rotation.y = Math.PI;
      coreOptic.position.z = -0.0045;
      lens.add(coreOptic);

      const innerOptic = new THREE.Mesh(geo.mainInnerOpticGeo, nestedInnerLensMat);
      innerOptic.rotation.x = -Math.PI / 2;
      innerOptic.position.z = 0.0348; // rim at z ~ -0.0045, apex at z ~ -0.0112
      innerOptic.renderOrder = 2;
      lens.add(innerOptic);

      const optic = new THREE.Mesh(geo.mainOpticGeo, opticalElementMat);
      optic.rotation.x = -Math.PI / 2;
      optic.position.z = 0.0618; // rim at z ~ -0.0045, apex at z ~ -0.0122
      optic.renderOrder = 3;
      lens.add(optic);
    }

    // 10. Rear matte-black ceramic aperture mask ring bonded right beneath the sapphire cover periphery
    const rearMask = new THREE.Mesh(geo.sharedRearMaskGeo, rearMirrorMaskMat);
    rearMask.rotation.y = Math.PI;
    rearMask.position.z = -(ringHeight + 0.0014);
    lens.add(rearMask);

    // 11. Subtle protruding 3D micro-beveled sapphire cover glass rising slightly proud of the black inner bezel
    const sapphireEdge = new THREE.Mesh(geo.sharedSapphireEdgeGeo, sapphireEdgeMat);
    sapphireEdge.rotation.x = -Math.PI / 2;
    sapphireEdge.renderOrder = 4;
    lens.add(sapphireEdge);

    const cover = new THREE.Mesh(geo.sharedSapphireGeo, sapphireCoverMat);
    cover.rotation.x = -Math.PI / 2;
    cover.position.z = geo.sapphireCrownCenterZ;
    cover.renderOrder = 5;
    lens.add(cover);

    cameraGroup.add(lens);
  });

  // Acoustic / rear mic micro-dot nestled inside the right edge of the sculpted matte capsule plateau
  const dotMesh = new THREE.Mesh(geo.dotGeo, cavityMat);
  dotMesh.rotation.y = Math.PI;
  dotMesh.position.set(camX - pillRadius * 0.72, pillCenterY, backFaceZ - 0.0001 - plateauHeight - 0.0003);
  cameraGroup.add(dotMesh);

  // 2-Layer True-Tone LED Flash: recessed warm phosphor die behind translucent frosted Fresnel normal-mapped cover glass
  const flashX = camX - pillRadius - plateauFlare - 0.042;
  const flashY = pillCenterY + 0.004;

  const flashSocket = new THREE.Mesh(geo.flashSocketGeo, cavityMat);
  flashSocket.rotation.y = Math.PI;
  flashSocket.position.set(flashX, flashY, backFaceZ - 0.00012);
  cameraGroup.add(flashSocket);

  const flashLedDie = new THREE.Mesh(geo.flashLedDieGeo, flashLedDieMat);
  flashLedDie.rotation.y = Math.PI;
  flashLedDie.position.set(flashX, flashY, backFaceZ - 0.00022);
  cameraGroup.add(flashLedDie);

  const flashRim = new THREE.Mesh(geo.flashRimGeo, flashBezelMat);
  flashRim.rotation.y = Math.PI;
  flashRim.position.set(flashX, flashY, backFaceZ - 0.0004);
  cameraGroup.add(flashRim);

  const flashDisc = new THREE.Mesh(geo.flashDiscGeo, flashGlassMat);
  flashDisc.rotation.y = Math.PI;
  flashDisc.position.set(flashX, flashY, backFaceZ - 0.0009);
  flashDisc.renderOrder = 2;
  cameraGroup.add(flashDisc);

  root.add(cameraGroup);

  // ---------- 4. Front Display Stack (+Z face) ----------
  const frontGap = 0.001;
  const bezelMesh = new THREE.Mesh(geo.bezelGeo, bezelMat);
  bezelMesh.position.z = D / 2 + 0.00025;
  bezelMesh.name = "FrontBezel";
  root.add(bezelMesh);

  const screenMesh = new THREE.Mesh(geo.screenGeo, screenMat);
  screenMesh.position.z = D / 2 + 0.0006;
  screenMesh.name = "OledDisplay";
  root.add(screenMesh);

  // 4c. Dynamic Island pill cutout housing the front optical camera & subtle depth sensor window
  const islandW = 0.212;
  const islandH = 0.058;
  const islandHalfSpan = islandW / 2 - islandH / 2;
  const islandY = H / 2 - 0.072;

  const islandMesh = new THREE.Mesh(geo.islandGeo, pupilMat);
  islandMesh.position.set(0, islandY, D / 2 + 0.00092);
  islandMesh.name = "DynamicIsland";
  root.add(islandMesh);

  const irSensor = new THREE.Mesh(geo.irSensorGeo, baffleStepWallMat);
  irSensor.position.set(-islandHalfSpan * 0.56, islandY, D / 2 + 0.00098);
  root.add(irSensor);

  const frontCamX = islandHalfSpan;
  const frontCamRim = new THREE.Mesh(geo.frontCamRimGeo, apertureStealthRimMat);
  frontCamRim.position.set(frontCamX, islandY, D / 2 + 0.00098);
  root.add(frontCamRim);

  const frontCamOptic = new THREE.Mesh(geo.frontCamOpticGeo, innerOpticMat);
  frontCamOptic.position.set(frontCamX, islandY, D / 2 + 0.00103);
  root.add(frontCamOptic);

  // 4d. Micro top earpiece speaker slit at frame-glass seam
  const earMesh = new THREE.Mesh(geo.earGeo, cavityMat);
  earMesh.position.set(0, H / 2 - (BS + frontGap + 0.0024), D / 2 + 0.0009);
  root.add(earMesh);

  // 4e. Front sapphire-grade glossy cover glass sheen layer
  const coverGlassMesh = new THREE.Mesh(geo.coverGlassGeo, coverGlassSheenMat);
  coverGlassMesh.position.z = D / 2 + 0.0012;
  coverGlassMesh.name = "FrontCoverGlass";
  root.add(coverGlassMesh);

  // ---------- 5. Precision CNC Side Buttons with Recessed Cutout Slots & Rims ----------
  const btnProtrusion = 0.0055;

  const actionBtn = createSideButtonAssembly(
    geo.actionBtnGeos,
    btnProtrusion,
    buttonMat,
    buttonSlotMat,
    buttonRimMat,
  );
  actionBtn.rotation.y = -Math.PI / 2;
  actionBtn.position.set(-W / 2, H / 2 - 0.335, 0);
  root.add(actionBtn);

  const volUpBtn = createSideButtonAssembly(
    geo.volBtnGeos,
    btnProtrusion,
    buttonMat,
    buttonSlotMat,
    buttonRimMat,
  );
  volUpBtn.rotation.y = -Math.PI / 2;
  volUpBtn.position.set(-W / 2, H / 2 - 0.455, 0);
  root.add(volUpBtn);

  const volDownBtn = createSideButtonAssembly(
    geo.volBtnGeos,
    btnProtrusion,
    buttonMat,
    buttonSlotMat,
    buttonRimMat,
  );
  volDownBtn.rotation.y = -Math.PI / 2;
  volDownBtn.position.set(-W / 2, H / 2 - 0.59, 0);
  root.add(volDownBtn);

  const powerBtn = createSideButtonAssembly(
    geo.powerBtnGeos,
    btnProtrusion,
    buttonMat,
    buttonSlotMat,
    buttonRimMat,
  );
  powerBtn.rotation.y = Math.PI / 2;
  powerBtn.position.set(W / 2, H / 2 - 0.545, 0);
  root.add(powerBtn);

  // ---------- 6. Full Wrap-Around Polymer Antenna Bands (completely wrapping titanium rail + bevels) ----------
  const antennaBands: Array<{ x: number; y: number; rotZ: number }> = [
    { x: -W / 2, y: H / 2 - 0.165, rotZ: Math.PI },
    { x: W / 2, y: H / 2 - 0.165, rotZ: 0 },
    { x: -W / 2, y: -H / 2 + 0.165, rotZ: Math.PI },
    { x: W / 2, y: -H / 2 + 0.165, rotZ: 0 },
    { x: W / 2 - 0.2, y: H / 2, rotZ: Math.PI / 2 },
  ];
  for (const ab of antennaBands) {
    const band = new THREE.Mesh(geo.wrappedBandGeo, antennaMat);
    band.rotation.z = ab.rotZ;
    band.position.set(ab.x, ab.y, 0);
    root.add(band);
  }

  // ---------- 7. Bottom Edge: True Full-Pill USB-C Port, 2 Pentalobe Star Screws & Speaker Grilles ----------
  const usbBezel = new THREE.Mesh(geo.usbBezelGeo, buttonRimMat);
  usbBezel.rotation.x = Math.PI / 2;
  usbBezel.position.set(0, -H / 2 - 0.00018, 0);
  root.add(usbBezel);

  const usbOuter = new THREE.Mesh(geo.usbOuterGeo, cavityMat);
  usbOuter.rotation.x = Math.PI / 2;
  usbOuter.position.set(0, -H / 2 - 0.00032, 0);
  root.add(usbOuter);

  const usbTongue = new THREE.Mesh(geo.usbTongueGeo, apertureRingMat);
  usbTongue.rotation.x = Math.PI / 2;
  usbTongue.position.set(0, -H / 2 - 0.00044, 0);
  root.add(usbTongue);

  const screwXs = [-0.084, 0.084];
  for (const sx of screwXs) {
    const bore = new THREE.Mesh(geo.screwBoreGeo, buttonSlotMat);
    bore.rotation.x = Math.PI / 2;
    bore.position.set(sx, -H / 2 - 0.00022, 0);
    root.add(bore);

    const head = new THREE.Mesh(geo.screwHeadGeo, buttonRimMat);
    head.rotation.x = Math.PI / 2;
    head.position.set(sx, -H / 2 - 0.00034, 0);
    root.add(head);

    const star = new THREE.Mesh(geo.screwStarGeo, cavityMat);
    star.rotation.x = Math.PI / 2;
    star.position.set(sx, -H / 2 - 0.00046, 0);
    root.add(star);
  }

  const holeXs = [-0.215, -0.19, -0.165, -0.14, 0.14, 0.165, 0.19, 0.215];
  for (const hx of holeXs) {
    const hole = new THREE.Mesh(geo.holeGeo, cavityMat);
    hole.rotation.x = Math.PI / 2;
    hole.position.set(hx, -H / 2 - 0.0003, 0);
    root.add(hole);
  }

  // ---------- Finish Switcher ----------
  const setFinish = (finishId: FinishId) => {
    const f = FINISH_MAP[finishId];
    frameMat.color.set(f.frame);
    frameMat.metalness = f.frameMetalness;
    frameMat.roughness = f.frameRoughness;

    buttonMat.color.set(f.frame);
    buttonMat.metalness = Math.min(0.88, f.frameMetalness + 0.02);
    buttonMat.roughness = Math.max(0.36, f.frameRoughness - 0.05);

    buttonRimMat.color.set(f.frame);
    buttonRimMat.metalness = Math.min(0.9, f.frameMetalness + 0.04);
    buttonRimMat.roughness = Math.max(0.32, f.frameRoughness - 0.12);

    // Keep recessed button cutout slots & frame-to-backplate hairline gap natural across all finishes
    buttonSlotMat.color.set(f.frame).multiplyScalar(0.2);
    backGasketMat.color.set(f.frame).multiplyScalar(0.32);

    antennaMat.color.set(f.antenna);

    backGlassMat.color.set(f.backGlass);
    backGlassMat.roughness = f.backRoughness;
    backGlassMat.metalness = f.backMetalness;

    // Semi-translucent darkened smoked glass camera plateau over recessed dark internal sub-deck
    cameraPlateauMat.color.set(f.cameraPlateau);
    cameraPlateauMat.opacity = f.plateauOpacity;
    plateauSubDeckMat.color.set(f.plateauSubDeck);
    plateauSubDeckMat.opacity = f.wallpaper.dark ? 0.66 : 0.34;

    emblemMat.color.set(f.emblem);
    emblemMat.opacity = f.wallpaper.dark ? 0.8 : 0.68;
    bumpAoMat.opacity = f.wallpaper.dark ? 0.14 : 0.1;

    cameraRingMat.color.set(f.cameraRing);
    cameraRingMat.metalness = f.cameraRingMetalness;
    cameraRingMat.roughness = Math.max(0.38, f.cameraRingRoughness + 0.06);

    flashBezelMat.color.set(f.frame).lerp(FLASH_BEZEL_TINT, f.wallpaper.dark ? 0.22 : 0.42);

    const wp = getWallpaperTexture(finishId);
    screenMat.map = wp;
    screenMat.emissiveMap = wp;
    screenMat.emissiveIntensity = f.wallpaper.dark ? 0.92 : 0.78;
    screenMat.needsUpdate = true;
  };

  setFinish(initialFinish);

  return {
    group: root,
    setFinish,
    setWallpaperIntensity: (intensity: number) => {
      screenMat.emissiveIntensity = intensity;
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
