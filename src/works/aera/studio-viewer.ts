import * as THREE from "three";

import type { FinishId } from "./colors";
import {
  createAeraPhone,
  createSharedPhoneTextures,
  PHONE_DIM,
  type AeraPhoneInstance,
} from "./phone-model";
import { createStudioEnvironment, type StudioTheme } from "./studio-env";
import { createContactShadowTexture } from "./textures";

export type CameraPreset = "hero" | "back" | "front" | "side" | "camera";

interface PresetPose {
  /** Whether the secondary front-facing hero twin is shown */
  pair: boolean;
  /** Orbit yaw (radians) */
  yaw: number;
  /** Orbit pitch (radians) */
  pitch: number;
  /** Camera distance from target */
  distance: number;
  /** Camera look-at target */
  target: [number, number, number];
}

const PRESETS: Record<CameraPreset, PresetPose> = {
  hero: {
    pair: true,
    yaw: 0.14,
    pitch: 0.035,
    distance: 4.35,
    target: [0, -0.09, 0],
  },
  back: {
    pair: false,
    yaw: Math.PI + 0.36,
    pitch: 0.06,
    distance: 4.15,
    target: [0, -0.09, 0],
  },
  front: {
    pair: false,
    yaw: -0.28,
    pitch: 0.05,
    distance: 4.15,
    target: [0, -0.09, 0],
  },
  side: {
    pair: false,
    yaw: Math.PI / 2 + 0.24,
    pitch: 0.04,
    distance: 4.05,
    target: [0, -0.08, 0],
  },
  camera: {
    pair: false,
    yaw: Math.PI + 0.54,
    pitch: 0.16,
    distance: 1.12,
    target: [0.15, 0.45, -0.04],
  },
};

export interface StudioViewerController {
  setFinish: (finish: FinishId) => void;
  setPreset: (preset: CameraPreset) => void;
  setTheme: (theme: StudioTheme) => void;
  setAutoSpin: (enabled: boolean) => void;
  dispose: () => void;
}

export function mountAeraStudioViewer(
  container: HTMLElement,
  opts: {
    initialFinish?: FinishId;
    initialPreset?: CameraPreset;
    initialTheme?: StudioTheme;
    enableWheelZoom?: boolean;
  } = {},
): StudioViewerController {
  const initialFinish = opts.initialFinish ?? "raw-titanium";
  const initialPreset = opts.initialPreset ?? "hero";
  const enableWheelZoom = opts.enableWheelZoom ?? true;
  let theme: StudioTheme = opts.initialTheme ?? "light";

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  let lightEnv: THREE.Texture | null = null;
  let darkEnv: THREE.Texture | null = null;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);

  // Studio directional lights complementing the gradient-scrim PMREM environment
  const keyLight = new THREE.DirectionalLight("#ffffff", 1.15);
  keyLight.position.set(2.8, 4.4, 3.8);
  scene.add(keyLight);

  const backKeyLight = new THREE.DirectionalLight("#f4f8ff", 1.25);
  backKeyLight.position.set(-2.6, 3.6, -4.2);
  scene.add(backKeyLight);

  const rimLight = new THREE.DirectionalLight("#e4f0ff", 1.2);
  rimLight.position.set(3.4, 1.8, -3.4);
  scene.add(rimLight);

  const fillLight = new THREE.HemisphereLight("#ffffff", "#b8c0cc", 0.42);
  scene.add(fillLight);

  // ---------- Device Rig ----------
  // Primary device (used alone in single views, or rear-facing foreground phone in hero pair)
  const rig = new THREE.Group();
  scene.add(rig);

  const sharedTextures = createSharedPhoneTextures();
  const primaryPhone: AeraPhoneInstance = createAeraPhone(initialFinish, sharedTextures);
  const secondaryPhone: AeraPhoneInstance = createAeraPhone(initialFinish, sharedTextures);
  rig.add(primaryPhone.group);
  rig.add(secondaryPhone.group);

  // Soft studio contact shadow underneath the rig
  const shadowTex = createContactShadowTexture(512);
  const shadowGeo = new THREE.PlaneGeometry(1.75, 1.15);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, -PHONE_DIM.height / 2 - 0.028, 0);
  scene.add(shadowMesh);

  // Layout state between hero-pair and single-phone inspection
  let pairGoal = PRESETS[initialPreset].pair ? 1 : 0;
  let pairBlend = pairGoal;

  const applyTheme = (nextTheme: StudioTheme) => {
    theme = nextTheme;
    const isLight = theme === "light";
    if (isLight) {
      lightEnv ??= createStudioEnvironment(renderer, "light");
      scene.environment = lightEnv;
    } else {
      darkEnv ??= createStudioEnvironment(renderer, "dark");
      scene.environment = darkEnv;
    }
    keyLight.intensity = isLight ? 1.05 : 1.35;
    backKeyLight.intensity = isLight ? 1.15 : 1.75;
    rimLight.intensity = isLight ? 1.05 : 2.3;
    fillLight.intensity = isLight ? 0.4 : 0.24;
    renderer.toneMappingExposure = isLight ? 1.02 : 1.18;
    shadowMat.opacity = isLight ? 0.68 : 0.24;
  };
  applyTheme(theme);

  // ---------- Orbit & Preset State ----------
  const pose = PRESETS[initialPreset];
  let targetYaw = pose.yaw;
  let targetPitch = pose.pitch;
  let targetDist = pose.distance;
  const targetLook = new THREE.Vector3(...pose.target);

  let currentYaw = targetYaw;
  let currentPitch = targetPitch;
  let currentDist = targetDist;
  const currentLook = targetLook.clone();

  let autoSpin = false;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = true;
  let disposed = false;
  let raf = 0;
  let lastTime = performance.now();
  const startTime = lastTime;

  const stopLoop = () => {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  let wake = () => {};

  const onPointerDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    autoSpin = false;
    renderer.domElement.setPointerCapture(e.pointerId);
    renderer.domElement.style.cursor = "grabbing";
    wake();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    targetYaw -= dx * 0.0082;
    targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.0065, -0.95, 0.95);
    wake();
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    if (renderer.domElement.hasPointerCapture(e.pointerId)) {
      renderer.domElement.releasePointerCapture(e.pointerId);
    }
    renderer.domElement.style.cursor = "grab";
    wake();
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    targetDist = THREE.MathUtils.clamp(targetDist * (1 + e.deltaY * 0.0009), 0.78, 5.8);
    wake();
  };

  renderer.domElement.style.cursor = "grab";
  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("pointercancel", onPointerUp);
  if (enableWheelZoom) {
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
  }

  // ---------- Resize Handling ----------
  const resize = () => {
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    wake();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible && !document.hidden) wake();
      else stopLoop();
    },
    { rootMargin: "200px 0px" },
  );
  io.observe(container);

  const onVisibilityChange = () => {
    if (visible && !document.hidden) wake();
    else stopLoop();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  // ---------- Render Loop ----------
  const animate = (now: number) => {
    raf = 0;
    if (disposed || !visible || document.hidden) return;
    const dt = Math.min((now - lastTime) / 1000, 0.12);
    lastTime = now;
    const elapsed = (now - startTime) / 1000;

    if (autoSpin && !dragging && !reducedMotion) {
      targetYaw += dt * 0.42;
    }

    const k = reducedMotion ? 1 : 1 - Math.exp(-10.5 * dt);
    const kPair = reducedMotion ? 1 : 1 - Math.exp(-15 * dt);
    currentYaw = THREE.MathUtils.lerp(currentYaw, targetYaw, k);
    currentPitch = THREE.MathUtils.lerp(currentPitch, targetPitch, k);
    currentDist = THREE.MathUtils.lerp(currentDist, targetDist, k);
    currentLook.lerp(targetLook, k);
    pairBlend = THREE.MathUtils.lerp(pairBlend, pairGoal, kPair);

    // Subtle floating breath when idle
    const floatY = reducedMotion ? 0 : Math.sin(elapsed * 1.35) * 0.008;
    rig.position.y = floatY;

    // Interpolate Primary & Secondary phone poses between hero pair & single inspection
    // In Hero Pair:
    //   Primary sits front-left angled to showcase the flat dual-ring rear & 5.6mm titanium rail
    //   Secondary sits slightly behind & right showing the edge-to-edge luminous OLED display
    primaryPhone.group.position.set(
      THREE.MathUtils.lerp(0, -0.24, pairBlend),
      0,
      THREE.MathUtils.lerp(0, 0.14, pairBlend),
    );
    primaryPhone.group.rotation.set(
      0,
      THREE.MathUtils.lerp(0, Math.PI + 0.42, pairBlend),
      THREE.MathUtils.lerp(0, 0.012, pairBlend),
    );

    const showTwin = pairGoal === 1;
    secondaryPhone.group.visible = showTwin;
    if (showTwin) {
      secondaryPhone.group.position.set(
        THREE.MathUtils.lerp(0.08, 0.26, pairBlend),
        THREE.MathUtils.lerp(0, -0.015, pairBlend),
        THREE.MathUtils.lerp(-0.22, -0.14, pairBlend),
      );
      secondaryPhone.group.rotation.set(
        0,
        THREE.MathUtils.lerp(-0.1, -0.24, pairBlend),
        THREE.MathUtils.lerp(0, -0.008, pairBlend),
      );
      const s = THREE.MathUtils.lerp(0.92, 1, pairBlend);
      secondaryPhone.group.scale.setScalar(s);
    }

    // Scale contact shadow width nicely between pair & single mode
    shadowMesh.scale.set(THREE.MathUtils.lerp(0.62, 1.15, pairBlend), 1, 1);

    // Position camera spherically around currentLook
    const cosPitch = Math.cos(currentPitch);
    camera.position.set(
      currentLook.x + currentDist * cosPitch * Math.sin(currentYaw),
      currentLook.y + currentDist * Math.sin(currentPitch),
      currentLook.z + currentDist * cosPitch * Math.cos(currentYaw),
    );
    camera.lookAt(currentLook);

    renderer.render(scene, camera);

    if (!reducedMotion || dragging) {
      raf = requestAnimationFrame(animate);
    }
  };

  wake = () => {
    if (!disposed && visible && !document.hidden && !raf) {
      lastTime = performance.now();
      raf = requestAnimationFrame(animate);
    }
  };

  wake();

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onMotion = () => {
    reducedMotion = motionQuery.matches;
    wake();
  };
  motionQuery.addEventListener("change", onMotion);

  return {
    setFinish: (finish: FinishId) => {
      primaryPhone.setFinish(finish);
      secondaryPhone.setFinish(finish);
      wake();
    },
    setPreset: (preset: CameraPreset) => {
      const next = PRESETS[preset];
      pairGoal = next.pair ? 1 : 0;
      targetYaw = next.yaw;
      targetPitch = next.pitch;
      targetDist = next.distance;
      targetLook.set(...next.target);
      wake();
    },
    setTheme: (nextTheme: StudioTheme) => {
      applyTheme(nextTheme);
      wake();
    },
    setAutoSpin: (enabled: boolean) => {
      autoSpin = enabled;
      wake();
    },
    dispose: () => {
      disposed = true;
      stopLoop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      motionQuery.removeEventListener("change", onMotion);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      primaryPhone.dispose();
      secondaryPhone.dispose();
      sharedTextures.dispose();
      lightEnv?.dispose();
      darkEnv?.dispose();
      shadowTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
