import * as THREE from "three";

import { FINISHES, type FinishId } from "./colors";
import {
  createAeraPhone,
  createSharedPhoneTextures,
  type AeraPhoneInstance,
} from "./phone-model";
import { createStudioEnvironment } from "./studio-env";

export interface ScrollStageController {
  setFinish: (finish: FinishId) => void;
  setProgress: (progress: number) => void;
  replay?: () => void;
  seekIntro?: (seconds: number) => void;
  dispose: () => void;
}

export interface HeroStageOptions {
  onWordmarkReveal?: (reveal: number) => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

/**
 * Silky S-curve with zero start/end velocity, gentle early engagement,
 * and an extended cinematic deceleration tail for seamlessly overlapped 3D motions.
 */
function easeFluid(t: number): number {
  const x = clamp01(t);
  const u = 1 - Math.pow(1 - x, 1.25);
  return 0.5 - 0.5 * Math.cos(Math.PI * u);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function wrapAngleToPi(a: number): number {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

/**
 * C1-continuous Fritsch-Carlson monotone cubic Hermite spline.
 * Produces zero-overshoot, velocity-continuous camera crane trajectories
 * with zero intermediate pauses or speed kinks.
 */
function sampleMonotoneSpline(t: number, knots: readonly (readonly [number, number])[]): number {
  const n = knots.length;
  if (n === 0) return 0;
  if (t <= knots[0][0]) return knots[0][1];
  if (t >= knots[n - 1][0]) return knots[n - 1][1];

  const h: number[] = new Array(n - 1);
  const d: number[] = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    h[i] = knots[i + 1][0] - knots[i][0];
    d[i] = (knots[i + 1][1] - knots[i][1]) / Math.max(1e-6, h[i]);
  }

  const m: number[] = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) {
      m[i] = 0;
    } else {
      const w1 = 2 * h[i] + h[i - 1];
      const w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }

  let idx = 0;
  while (idx < n - 2 && t > knots[idx + 1][0]) idx++;

  const segH = h[idx];
  const u = (t - knots[idx][0]) / segH;
  const u2 = u * u;
  const u3 = u2 * u;

  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;

  return (
    h00 * knots[idx][1] +
    h10 * segH * m[idx] +
    h01 * knots[idx + 1][1] +
    h11 * segH * m[idx + 1]
  );
}

/**
 * Dark Keynote Hero WebGL Stage:
 * 8 smartphones (4 titanium finishes × 2 units) perform a seamless 4-beat keynote reveal:
 * 1. Stacked deck -> Japanese folding fan spread (扇子開き)
 * 2. Radial 360° circular ring expansion (円周上に展開)
 * 3. Hero unit zooms to center & performs a full 360° vertical spin (1台拡大＋くるっと一周)
 * 4. Rotates horizontal & rolls into razor-thin 5.6 mm true side profile (横向き→真横) across AERA
 */
export function mountKeynoteHeroStage(
  container: HTMLElement,
  _initialFinish: FinishId = "deep-slate",
  options: HeroStageOptions = {},
): ScrollStageController {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const darkEnv = createStudioEnvironment(renderer, "dark");
  scene.environment = darkEnv;

  const FOV_DEG = 25;
  const TAN_HALF_FOV = Math.tan(THREE.MathUtils.degToRad(FOV_DEG / 2));
  const camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 0.05, 80);

  // Dramatic commercial studio lighting illuminating all 8 finishes & razor-thin side rails
  const topStrip = new THREE.DirectionalLight("#ffffff", 2.3);
  topStrip.position.set(0.0, 4.6, 3.2);
  scene.add(topStrip);

  const leftPrismKey = new THREE.DirectionalLight("#d6e6ff", 2.1);
  leftPrismKey.position.set(-4.2, 2.6, 4.4);
  scene.add(leftPrismKey);

  const rightWarmRim = new THREE.DirectionalLight("#ffe8d6", 1.55);
  rightWarmRim.position.set(4.2, 2.0, 3.2);
  scene.add(rightWarmRim);

  const edgeKick = new THREE.DirectionalLight("#e2eeff", 1.45);
  edgeKick.position.set(0.4, -2.8, 3.8);
  scene.add(edgeKick);

  const fillLight = new THREE.HemisphereLight("#c2d0e6", "#090b10", 0.34);
  scene.add(fillLight);

  // Outer rig for resting breathing & pointer/scroll response
  const rig = new THREE.Group();
  scene.add(rig);

  // 4 finishes × 2 units = 8 smartphones sharing ONE procedural texture pool
  const sharedTextures = createSharedPhoneTextures();
  const finishOrder: FinishId[] = [
    FINISHES[0].id, // raw-titanium
    FINISHES[1].id, // warm-sand
    FINISHES[3].id, // obsidian
    FINISHES[2].id, // deep-slate
    FINISHES[0].id, // raw-titanium
    FINISHES[1].id, // warm-sand
    FINISHES[3].id, // obsidian
    FINISHES[2].id, // deep-slate (HERO_IDX = 7, orbits cleanly to 12 o'clock for pickup)
  ];
  const HERO_IDX = 7;

  interface PhoneActor {
    instance: AeraPhoneInstance;
    holder: THREE.Group;
    slot: number; // -3.5 .. +3.5
    fanAngle: number;
    circleAngle: number;
    stackZ: number;
  }

  const actors: PhoneActor[] = finishOrder.map((fId, i) => {
    const holder = new THREE.Group();
    const instance = createAeraPhone(fId, sharedTextures);
    holder.add(instance.group);
    rig.add(holder);

    const slot = i - 3.5; // -3.5, -2.5, -1.5, -0.5, +0.5, +1.5, +2.5, +3.5
    return {
      instance,
      holder,
      slot,
      // Symmetric 86° folding fan spread (monotonically ordered to open into the 360° circle without crossing)
      fanAngle: -slot * 0.215,
      // Exact 8-unit 360° radial ring (45° spacing)
      circleAngle: -slot * (Math.PI / 4),
      // 9.8mm Z-pitch > 8.9mm total phone+camera thickness so stacked & fanning units never clip
      stackZ: (3.5 - i) * 0.098,
    };
  });

  // Pre-allocated math objects for zero-GC 60fps quaternion choreography
  const AXIS_X = new THREE.Vector3(1, 0, 0);
  const AXIS_Y = new THREE.Vector3(0, 1, 0);
  const AXIS_Z = new THREE.Vector3(0, 0, 1);

  const qRear = new THREE.Quaternion().setFromAxisAngle(AXIS_Y, Math.PI);
  const qSpin = new THREE.Quaternion();
  const qPitch = new THREE.Quaternion();
  const qRollZ = new THREE.Quaternion();
  const qHorizRoll = new THREE.Quaternion();
  const qSidePitch = new THREE.Quaternion();
  const qScrollTilt = new THREE.Quaternion();
  const eScrollTilt = new THREE.Euler(0, 0, 0, "YXZ");
  const qTmp = new THREE.Quaternion();

  const TOTAL_INTRO_S = 7.6;
  // Clockwise ~1.56 full revolutions (-562.5°) so HERO_IDX=7 (-7π/8) arrives cleanly at 12 o'clock (-4π ≡ 0)
  const TARGET_ORBIT = -(Math.PI * 3 + Math.PI / 8);
  // All 7 non-hero units keep sweeping clockwise past their orbit angles to converge together at 6 o'clock (-5π)
  const BOTTOM_COLLECT_ANGLE = -Math.PI * 5;

  let scrollGoal = 0;
  let scrollCur = 0;
  let visible = true;
  let disposed = false;
  let rafId = 0;
  let viewportW = 1440;
  let viewportAspect = 16 / 9;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let animTime = reducedMotion ? TOTAL_INTRO_S : 0;
  let manualSeek = false;
  let lastWordmarkReveal = -1;
  let heroNeedsRender = true;
  let lastNow = performance.now();

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  let ensureLoop = () => {};

  const resize = () => {
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    viewportW = w;
    viewportAspect = w / h;
    camera.aspect = viewportAspect;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    heroNeedsRender = true;
    ensureLoop();
  };
  resize();

  const ro = new ResizeObserver(resize);
  ro.observe(container);

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible && !document.hidden) ensureLoop();
      else stopLoop();
    },
    { rootMargin: "40px 0px" },
  );
  io.observe(container);

  const onVisibilityChange = () => {
    if (visible && !document.hidden) ensureLoop();
    else stopLoop();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  const distForRadius = (radius: number): number => {
    const dV = radius / TAN_HALF_FOV;
    const dH = radius / (TAN_HALF_FOV * Math.max(0.55, viewportAspect));
    return Math.max(dV, dH);
  };

  const applyPose = (atTime: number) => {
    // Seamless overlapping C2 choreography:
    // Stack -> Fan -> 360° Ring (camera zooms into upper 1/3–1/4 crest during clockwise orbit) ->
    // 12-o'clock Hero Pickup while the other 7 units preserve clockwise rotation & fold shut at 6 o'clock ->
    // Unified helical vertical spin -> diagonal bank -> low-angle horizontal showcase across AERA
    const pEnter = easeOutCubic(atTime / 0.5);
    const pFan = smootherstep(0.04, 1.3, atTime); // 0.04 -> 1.30s: 扇子開き
    const pCircle = smootherstep(0.7, 2.1, atTime); // 0.70 -> 2.10s: 円周上に展開
    const pOrbit = smootherstep(1.3, 3.9, atTime); // 1.30 -> 3.90s: 上1/3〜1/4に寄りながら時計回りで約1.56回転

    // Non-hero 7 units: preserve clockwise angular momentum and sweep clockwise into 6 o'clock bottom collection
    const pConv = clamp01((atTime - 3.15) / 1.75); // 3.15 -> 4.90s
    const pCwFold = Math.pow(pConv, 1.85); // 速度0から滑らかに合流し後半加速して時計回りに収束
    const pRadiusFold = Math.pow(pConv, 1.55);
    const pDrop = Math.pow(pConv, 2.85);

    // Hero unit: deeply overlapped fluid S-curves so pickup -> 360° spin -> horizontal bank -> low-angle tilt
    // reads as ONE continuous sculptural motion rather than separate sequential steps
    const pIsolate = easeFluid((atTime - 3.2) / 1.85); // 3.20 -> 5.05s: 12時位置から中央へ取り上げ
    const pSpin = easeFluid((atTime - 3.45) / 2.85); // 3.45 -> 6.30s: 取り上げと同時に縦360°スピン
    const pHoriz = easeFluid((atTime - 4.3) / 2.75); // 4.30 -> 7.05s: スピン中盤から滑らかに横向きへバンク
    const pSide = easeFluid((atTime - 4.7) / 2.9); // 4.70 -> 7.60s: バンクと連動してローアングル側面姿勢へ着地
    const pRest = smootherstep(7.1, 7.7, atTime);

    // Reveal the glowing chrome AERA wordmark harmoniously with the horizontal bank-in
    const wordmarkReveal = lerp(0.06, 1.0, smootherstep(5.35, 7.25, atTime));
    if (options.onWordmarkReveal && Math.abs(wordmarkReveal - lastWordmarkReveal) > 0.002) {
      lastWordmarkReveal = wordmarkReveal;
      options.onWordmarkReveal(wordmarkReveal);
    }

    const pivotY = lerp(-0.96, 0.0, pCircle);
    const baseRadius = lerp(0.96, 1.72, pCircle);
    const ringOrbit = pOrbit * TARGET_ORBIT;
    const enterScale = lerp(0.94, 1.0, pEnter);

    // Subtle 3/4 showcase tilt during stack & fan, flattening cleanly into the circular wheel
    const deckTiltX = lerp(0.14, 0.06, pFan) * (1 - pCircle);
    const deckTiltY = lerp(-0.22, -0.06, pFan) * (1 - pCircle);

    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      const isHero = i === HERO_IDX;

      // Unbroken centrifugal sweep from stacked deck -> bottom-pivoted fan -> clockwise 360° ring
      const angleFan = a.fanAngle * pFan;
      const angleCircle = lerp(angleFan, a.circleAngle, pCircle) + ringOrbit;
      const radialX = -Math.sin(angleCircle) * baseRadius;
      const radialY = pivotY + Math.cos(angleCircle) * baseRadius;
      const radialZ = a.stackZ * (1 - pCircle);

      if (!isHero) {
        if (pConv >= 0.995) {
          a.holder.visible = false;
          continue;
        }
        a.holder.visible = true;

        if (pConv <= 0) {
          a.holder.position.set(radialX, radialY, radialZ);
          a.holder.scale.setScalar(enterScale);
          qRollZ.setFromAxisAngle(AXIS_Z, angleCircle);
          qPitch.setFromAxisAngle(AXIS_X, deckTiltX);
          a.holder.quaternion.copy(qPitch).multiply(qRollZ).multiply(qRear);
          if (deckTiltY !== 0) {
            qTmp.setFromAxisAngle(AXIS_Y, deckTiltY);
            a.holder.quaternion.premultiply(qTmp);
          }
        } else {
          // Strict clockwise-only collection into 6 o'clock (-5π):
          // deltaToBottom < 0 for every i ∈ [0..6], so no phone ever reverses direction or crosses a neighbor.
          const deltaToBottom = BOTTOM_COLLECT_ANGLE - (a.circleAngle + TARGET_ORBIT);
          const convAngle = a.circleAngle + ringOrbit + deltaToBottom * pCwFold;
          const convRadius = lerp(baseRadius, 0.82, pRadiusFold);
          const convPivotY = lerp(pivotY, -0.35, pCwFold) - pDrop * 2.35;

          const x = -Math.sin(convAngle) * convRadius;
          const y = convPivotY + Math.cos(convAngle) * convRadius;
          // Step slightly back behind the lifted hero and restore 9.8mm Z-layering as units gather at 6 o'clock
          const z =
            radialZ -
            0.26 * smoothstep(0.0, 0.35, pConv) +
            (3 - i) * 0.098 * smoothstep(0.15, 0.65, pConv) -
            pDrop * 1.45;
          const s = enterScale * Math.max(0.001, 1 - smootherstep(0.74, 1.0, pConv));

          a.holder.position.set(x, y, z);
          a.holder.scale.setScalar(s);

          qRollZ.setFromAxisAngle(AXIS_Z, convAngle);
          qPitch.setFromAxisAngle(AXIS_X, pDrop * 0.2);
          a.holder.quaternion.copy(qPitch).multiply(qRollZ).multiply(qRear);
        }
      } else {
        a.holder.visible = true;

        // Hero glides out of its 12-o'clock orbital crest smoothly into center stage (slightly low-centered on AERA)
        const restY = -0.052;
        const hx = lerp(radialX, 0, pIsolate);
        const hy = lerp(radialY, restY, pIsolate);
        const liftZ = Math.pow(Math.sin(pIsolate * Math.PI), 2) * 0.24;
        const hz = lerp(radialZ, 0, pIsolate) + liftZ;

        // Architectural stillness at rest (no pointer tracking, no idle bob; subtle scroll response only)
        a.holder.position.set(hx, hy + scrollCur * 0.14 * pRest, hz);
        a.holder.scale.setScalar(enterScale);

        // 1. Shortest-arc alignment from 12-o'clock radial angle -> upright center
        const uprightZ = lerp(wrapAngleToPi(angleCircle), 0, pIsolate);
        qRollZ.setFromAxisAngle(AXIS_Z, uprightZ);

        // 2. Full 360° vertical spin (blends seamlessly into helical horizontal bank)
        qSpin.setFromAxisAngle(AXIS_Y, Math.PI + pSpin * Math.PI * 2);
        const spinPitch = Math.pow(Math.sin(pSpin * Math.PI), 2) * 0.11 * (1 - pHoriz) + deckTiltX * (1 - pIsolate);
        qPitch.setFromAxisAngle(AXIS_X, spinPitch);

        a.holder.quaternion.copy(qRollZ).multiply(qPitch).multiply(qSpin);
        if (deckTiltY * (1 - pIsolate) !== 0) {
          qTmp.setFromAxisAngle(AXIS_Y, deckTiltY * (1 - pIsolate));
          a.holder.quaternion.premultiply(qTmp);
        }

        // 3. Helical 90° bank to horizontal (cameras -> LEFT -X) overlapping deeply with the 360° spin
        if (pHoriz > 0) {
          qHorizRoll.setFromAxisAngle(AXIS_Z, pHoriz * (Math.PI / 2));
          a.holder.quaternion.premultiply(qHorizRoll);
        }

        // 4. Low-angle heroic side-top perspective matching the reference framing:
        // ~12.6° elevation above edge-on highlights the 5.6 mm CNC titanium rail + power button in foreground
        // while keeping the sculpted dual-camera plateau & matte rear glass gracefully foreshortened on top.
        if (pSide > 0) {
          const targetSideAngle = -(Math.PI / 2 - 0.22);
          const scrollTilt = scrollCur * 0.36 * pRest;
          qSidePitch.setFromAxisAngle(AXIS_X, pSide * targetSideAngle + scrollTilt);
          a.holder.quaternion.premultiply(qSidePitch);

          if (pRest > 0 && scrollCur > 0.0005) {
            eScrollTilt.set(0, -scrollCur * 0.12 * pRest, scrollCur * 0.04 * pRest, "YXZ");
            qScrollTilt.setFromEuler(eScrollTilt);
            a.holder.quaternion.premultiply(qScrollTilt);
          }
        }
      }
    }

    // Continuous C1 monotone cubic crane trajectory:
    // Stack -> Fan -> Zoom into top 1/3–1/4 crest of spinning circle ->
    // Glide smoothly back to center with Hero during helical spin & bank -> Low-angle hero pose across AERA
    const distStack = distForRadius(1.06);
    const distFan = distForRadius(1.44);
    const distTopArc = Math.max(
      0.86 / TAN_HALF_FOV,
      0.92 / (TAN_HALF_FOV * Math.max(0.55, viewportAspect)),
    );
    const distTopPeak = Math.max(
      0.78 / TAN_HALF_FOV,
      0.86 / (TAN_HALF_FOV * Math.max(0.55, viewportAspect)),
    );
    const distHeroSpin = distForRadius(1.02);
    // Hold the resting phone at a constant share of the viewport width, whatever the stage's height
    const distFinal = Math.max(2.74, (viewportW < 560 ? 4.7 : 5.6) / viewportAspect);

    const camDist =
      sampleMonotoneSpline(atTime, [
        [0.0, distStack],
        [0.95, distFan],
        [2.1, distTopArc],
        [3.3, distTopPeak],
        [4.85, distHeroSpin],
        [6.25, lerp(distHeroSpin, distFinal, 0.54)],
        [TOTAL_INTRO_S, distFinal],
      ]) -
      scrollCur * 0.2 * pRest;

    const lookY = sampleMonotoneSpline(atTime, [
      [0.0, 0.0],
      [0.95, 0.12],
      [2.1, 1.62],
      [3.3, 1.72],
      [4.85, 0.08],
      [6.25, 0.0],
      [TOTAL_INTRO_S, 0.0],
    ]);

    const camY = lookY + sampleMonotoneSpline(atTime, [
      [0.0, 0.04],
      [0.95, 0.06],
      [2.1, 0.02],
      [3.3, 0.02],
      [4.85, 0.04],
      [TOTAL_INTRO_S, 0.03],
    ]);

    camera.position.set(0, camY, camDist);
    camera.lookAt(0, lookY, 0);
  };

  const renderLoop = (now: number) => {
    rafId = 0;
    if (disposed || !visible || document.hidden) return;

    const rawDt = Math.max(0, (now - lastNow) / 1000);
    const dt = Math.min(0.05, rawDt);
    lastNow = now;
    const damp = 1 - Math.exp(-dt * 8.5);

    const introAnimating = !manualSeek && animTime < TOTAL_INTRO_S + 0.6;
    if (introAnimating) {
      // Track true real-time cadence (only clamping large tab-background pauses > 0.35s)
      animTime += Math.min(0.35, rawDt);
    }

    const scrollDelta = Math.abs(scrollGoal - scrollCur);
    if (scrollDelta > 1e-4) {
      scrollCur = lerp(scrollCur, scrollGoal, damp);
      heroNeedsRender = true;
    } else if (scrollDelta > 0) {
      scrollCur = scrollGoal;
      heroNeedsRender = true;
    }

    if (introAnimating || heroNeedsRender) {
      heroNeedsRender = false;
      applyPose(animTime);
      renderer.render(scene, camera);
    }

    if (introAnimating || Math.abs(scrollGoal - scrollCur) > 1e-4) {
      rafId = requestAnimationFrame(renderLoop);
    }
  };

  ensureLoop = () => {
    if (disposed || !visible || document.hidden || rafId) return;
    const introAnimating = !manualSeek && animTime < TOTAL_INTRO_S + 0.6;
    if (introAnimating || heroNeedsRender || Math.abs(scrollGoal - scrollCur) > 1e-4) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(renderLoop);
    }
  };

  applyPose(animTime);
  renderLoop(performance.now());

  return {
    setFinish: () => {
      // Hero showcases all 4 finishes × 2 units simultaneously and spotlights the flagship Deep Slate hero
    },
    setProgress: (progress) => {
      scrollGoal = clamp01(progress);
      heroNeedsRender = true;
      ensureLoop();
    },
    replay: () => {
      manualSeek = false;
      animTime = 0;
      lastWordmarkReveal = -1;
      heroNeedsRender = true;
      ensureLoop();
    },
    seekIntro: (seconds: number) => {
      manualSeek = true;
      animTime = Math.max(0, seconds);
      heroNeedsRender = false;
      stopLoop();
      applyPose(animTime);
      renderer.render(scene, camera);
    },
    dispose: () => {
      disposed = true;
      stopLoop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      for (const a of actors) a.instance.dispose();
      sharedTextures.dispose();
      darkEnv.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

export interface OrbitLightStageController {
  dispose: () => void;
}

/**
 * Highlights Slide 1 — Live 360° Orbiting Light Camera Macro Stage:
 * Extreme close-up of the Aera 1 Obsidian 6-layer optical lens & curved titanium corner,
 * with directional key + grazing specular rim lights + synchronized IBL sweeping 360° around the lens.
 */
export function mountCameraMacroOrbitLightStage(container: HTMLElement): OrbitLightStageController {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#000000");
  const darkEnv = createStudioEnvironment(renderer, "dark");
  scene.environment = darkEnv;
  scene.environmentIntensity = 0.4;

  const camera = new THREE.PerspectiveCamera(22, 16 / 9, 0.02, 20);

  const rig = new THREE.Group();
  rig.rotation.order = "YXZ";
  rig.rotation.y = 0.14;
  rig.rotation.x = 0.05;
  rig.rotation.z = -0.075;
  scene.add(rig);

  const phone = createAeraPhone("obsidian");
  phone.group.rotation.y = Math.PI;
  rig.add(phone.group);

  // World-space center of the upper camera lens after rig rotation
  const lensLocal = new THREE.Vector3(-0.2255, 0.616, 0.032);
  rig.updateMatrixWorld(true);
  const lensWorld = lensLocal.clone().applyMatrix4(rig.matrixWorld);

  // Frame the curved titanium corner on the upper-left and giant circular lens below center,
  // leaving clean dark space along the top third for the highlight caption
  const lookTarget = new THREE.Vector3(lensWorld.x + 0.015, lensWorld.y + 0.042, lensWorld.z);

  // 1. Primary 360° orbiting studio strip key light
  const orbitKey = new THREE.DirectionalLight("#ffffff", 4.6);
  orbitKey.target.position.copy(lensWorld);
  scene.add(orbitKey);
  scene.add(orbitKey.target);

  // 2. Tight-radius orbiting specular rim light chasing around the anodized ring & sapphire dome
  const orbitSpec = new THREE.PointLight("#e6f0ff", 4.4, 3.8, 1.55);
  scene.add(orbitSpec);

  // 3. Subtle opposing warm-silver counter rim light so the shadowed side stays sculpted
  const counterRim = new THREE.PointLight("#ffead6", 1.25, 3.2, 1.7);
  scene.add(counterRim);

  // Low ambient base so the orbiting light paints dramatic chiaroscuro sweeps
  const hemi = new THREE.HemisphereLight("#c2d0e4", "#050608", 0.14);
  scene.add(hemi);

  let visible = true;
  let disposed = false;
  let rafId = 0;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ORBIT_PERIOD_S = 6.5;
  const startNow = performance.now();

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const updateLights = (angle: number) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // Primary studio key sweeps a clean 360° circle around the camera lens
    orbitKey.position.set(
      lensWorld.x + cos * 2.5,
      lensWorld.y + sin * 2.5,
      lensWorld.z + 1.15 + Math.sin(angle * 2) * 0.18,
    );

    // Tight grazing specular highlight races around the metallic bezel & concentric baffles
    orbitSpec.position.set(
      lensWorld.x + cos * 0.72,
      lensWorld.y + sin * 0.72,
      lensWorld.z + 0.36,
    );

    // Subtle opposing warm rim light
    counterRim.position.set(
      lensWorld.x - cos * 0.88,
      lensWorld.y - sin * 0.88,
      lensWorld.z + 0.32,
    );

    // Rotate dark studio environment reflection in lockstep with the orbiting lights
    scene.environmentRotation.z = angle;
  };

  const renderLoop = (now: number) => {
    rafId = 0;
    if (disposed || !visible || document.hidden) return;

    const elapsed = reducedMotion ? 1.1 : (now - startNow) / 1000;
    const angle = (elapsed / ORBIT_PERIOD_S) * Math.PI * 2 + 0.85;
    updateLights(angle);
    renderer.render(scene, camera);

    if (!reducedMotion) {
      rafId = requestAnimationFrame(renderLoop);
    }
  };

  const syncLoop = () => {
    if (disposed) return;
    if (!visible || document.hidden) {
      stopLoop();
      return;
    }
    if (!reducedMotion && !rafId) {
      rafId = requestAnimationFrame(renderLoop);
    }
  };

  const resize = () => {
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    const aspect = w / h;
    camera.aspect = aspect;
    // Adapt camera distance smoothly for narrow viewports so the lens ring stays heroically framed
    const dist = aspect < 1.25 ? 0.96 : 0.78;
    camera.position.set(lookTarget.x - 0.03, lookTarget.y + 0.015, lookTarget.z + dist);
    camera.lookAt(lookTarget);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (reducedMotion) {
      renderer.render(scene, camera);
    }
  };
  resize();

  const ro = new ResizeObserver(resize);
  ro.observe(container);

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      syncLoop();
    },
    { rootMargin: "40px 0px" },
  );
  io.observe(container);

  const onVisibilityChange = () => {
    syncLoop();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  updateLights(0.85);
  renderer.render(scene, camera);
  syncLoop();

  return {
    dispose: () => {
      disposed = true;
      stopLoop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      phone.dispose();
      darkEnv.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}


