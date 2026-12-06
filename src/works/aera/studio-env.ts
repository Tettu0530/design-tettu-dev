import * as THREE from "three";

export type StudioTheme = "light" | "dark";

function createGradientScrimTexture(stops: Array<[number, string]>): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, size, size);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a dedicated commercial photography lightbox PMREM environment map.
 * Gradient scrim softboxes, vertical titanium strip lights, and oblique negative-fill flags
 * give Grade-5 titanium rails, etched matte glass, and machined camera rings authentic studio contrast.
 */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer, theme: StudioTheme): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);

  const envScene = new THREE.Scene();
  const isLight = theme === "light";

  // Surrounding cyclorama dome (pure neutral architectural gray so Obsidian reads neutral graphite, not blue)
  const domeGeo = new THREE.SphereGeometry(28, 24, 16);
  const domeMat = new THREE.MeshBasicMaterial({
    color: isLight ? "#cfcfcf" : "#101115",
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const scrimTex = createGradientScrimTexture(
    isLight
      ? [
          [0, "#ffffff"],
          [0.45, "#f2f2f2"],
          [0.82, "#b8b9bc"],
          [1, "#7a7b7e"],
        ]
      : [
          [0, "#ffffff"],
          [0.32, "#d8dce4"],
          [0.72, "#3f434c"],
          [1, "#0b0c10"],
        ],
  );

  // Single unit quad shared across all lightbox panels (scaled per panel)
  const unitPlaneGeo = new THREE.PlaneGeometry(1, 1);
  const disposables: Array<{ dispose: () => void }> = [domeGeo, domeMat, scrimTex, unitPlaneGeo];

  const addPanel = (
    w: number,
    h: number,
    color: string,
    intensity: number,
    pos: [number, number, number],
    lookAt: [number, number, number] = [0, 0, 0],
    useScrim = false,
  ) => {
    const c = new THREE.Color(color).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({
      color: c,
      map: useScrim ? scrimTex : null,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(unitPlaneGeo, mat);
    mesh.scale.set(w, h, 1);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
    disposables.push(mat);
  };

  // 1. Large overhead diffused scrim softbox (casts smooth top-to-bottom light falloff)
  addPanel(18, 14, "#ffffff", isLight ? 2.6 : 2.6, [0, 12, 1.5], [0, 0, 0], true);

  // 2. Hero diagonal rear scrim (gives flat matte rear glass & Obsidian a silky neutral velvet sheen)
  addPanel(14, 16, "#fcfcfc", isLight ? 2.3 : 2.35, [-5.5, 5.5, -10.5], [0, 0, 0], true);

  // 3. Hero diagonal front scrim (illuminates OLED cover glass & front titanium chamfer)
  addPanel(13, 15, "#fffcf8", isLight ? 2.0 : 2.1, [5.5, 5.0, 10.5], [0, 0, 0], true);

  // 4. Tall vertical strip lights flanking the titanium side rails (razor-sharp metallic highlights)
  addPanel(2.4, 18, "#ffffff", isLight ? 3.3 : 4.2, [-10.5, 1.5, 2.5]);
  addPanel(2.4, 18, "#fafafa", isLight ? 3.0 : 3.9, [10.5, 2.0, -3.5]);
  addPanel(2.0, 14, "#ffffff", isLight ? 2.9 : 4.0, [-8.5, 4.0, -8.0]);

  // 5. Crisp angled studio key strips positioned to cast sharp diagonal softbox reflections across
  // the outer sapphire camera crystal cover glass (while the dead-matte rear panel stays non-reflective)
  const addTiltedPanel = (
    w: number,
    h: number,
    color: string,
    intensity: number,
    pos: [number, number, number],
    rollRad: number,
  ) => {
    const c = new THREE.Color(color).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({
      color: c,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(unitPlaneGeo, mat);
    mesh.scale.set(w, h, 1);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    mesh.rotateZ(rollRad);
    envScene.add(mesh);
    disposables.push(mat);
  };

  // Rear inspection (-Z) upper-diagonal sapphire glass reflection strip (cuts cleanly across the upper lens face)
  addTiltedPanel(4.2, 2.1, "#ffffff", isLight ? 4.8 : 5.6, [5.6, 0.55, -10.4], -0.48);
  // Hero pair (+Z) upper-diagonal sapphire glass reflection strip for the foreground rear-facing unit
  addTiltedPanel(4.4, 2.2, "#ffffff", isLight ? 4.4 : 5.2, [7.2, 1.35, 9.1], 0.44);

  // 6. Oblique negative-fill dark flags (creates authentic dark-bright-dark contrast on titanium & crisp glass reflection cutoff)
  addPanel(4.5, 16, "#18191c", isLight ? 0.22 : 0.04, [-8.0, -1.5, 8.2]);
  addPanel(4.2, 14, "#16171a", isLight ? 0.18 : 0.03, [8.6, -2.4, -8.2]);
  addPanel(16, 4.8, "#16171a", isLight ? 0.26 : 0.04, [1.5, -5.2, -10.0]);

  // 7. Soft floor bounce card
  addPanel(22, 22, isLight ? "#e6e6e6" : "#1d1f24", isLight ? 0.96 : 0.48, [0, -11, 0]);

  const rt = pmrem.fromScene(envScene, 0.014);

  for (const d of disposables) d.dispose();
  pmrem.dispose();

  return rt.texture;
}
