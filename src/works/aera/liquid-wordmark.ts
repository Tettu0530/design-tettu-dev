/**
 * Animated Liquid Chrome Wordmark ("AERA") powered by the exact Liquid Orb
 * `glsChromeFluid` (style 12, "thinking" state) shader math.
 *
 * Uses WebGPU (WGSL) when available with an automatic bit-faithful WebGL (GLSL)
 * fallback so every browser renders identical flowing liquid chrome masked
 * cleanly inside the "AERA" glyphs, complete with glass rim sheen and live bloom.
 */

export interface LiquidWordmarkController {
  dispose: () => void;
}

const MASK_W = 1600;
const MASK_H = 586; // matches 1200 x 440 aspect ratio (1600 / 586 ≈ 2.73)

// Exact Liquid Orb `stateSeeds.thinking` parameters (style 12: Liquid Chrome)
const LIQUID_PARAMS = {
  speed: 2.0,
  zoom: 0.36,
  warp: 3.8,
  sharp: 5.2,
  shade: 0.58,
  exposure: 1.08,
  colorA: [1.0, 1.0, 1.0] as const,
  colorB: [0.7254902124404907, 0.7529411911964417, 0.7921568751335144] as const,
  colorC: [0.20392157137393951, 0.22745098173618317, 0.26274511218070984] as const,
  colorD: [0.0117647061124444, 0.01568627543747425, 0.019607843831181526] as const,
  highlightColor: [1.0, 1.0, 1.0] as const,
  sheenColor: [0.9176470637321472, 0.95686274766922, 1.0] as const,
};

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  baselineY: number,
  trackingPx: number,
  mode: "fill" | "stroke",
): void {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW =
    widths.reduce((acc, w) => acc + w, 0) + trackingPx * Math.max(0, chars.length - 1);
  let x = cx - totalW / 2;
  for (let i = 0; i < chars.length; i++) {
    if (mode === "fill") ctx.fillText(chars[i], x, baselineY);
    else ctx.strokeText(chars[i], x, baselineY);
    x += widths[i] + trackingPx;
  }
}

/**
 * Generates an RGBA mask texture for "AERA":
 * - R: crisp glyph interior fill
 * - G: thin glyph rim stroke for liquid-glass edge catchlight
 * - B: wide soft outer halo for live chrome bloom
 */
let cachedWordmarkMask: HTMLCanvasElement | null = null;

function buildWordmarkMaskCanvas(): HTMLCanvasElement {
  if (cachedWordmarkMask) return cachedWordmarkMask;
  const fillCanvas = document.createElement("canvas");
  fillCanvas.width = MASK_W;
  fillCanvas.height = MASK_H;
  const fctx = fillCanvas.getContext("2d", { willReadFrequently: true })!;

  const fontSize = Math.round(372 * (MASK_W / 1200));
  const baselineY = Math.round(358 * (MASK_H / 440));
  const tracking = fontSize * 0.04;
  const font = `800 ${fontSize}px "SF Pro Display", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif`;

  fctx.clearRect(0, 0, MASK_W, MASK_H);
  fctx.font = font;
  fctx.textAlign = "left";
  fctx.textBaseline = "alphabetic";
  fctx.fillStyle = "#ffffff";
  drawTrackedText(fctx, "AERA", MASK_W / 2, baselineY, tracking, "fill");

  const strokeCanvas = document.createElement("canvas");
  strokeCanvas.width = MASK_W;
  strokeCanvas.height = MASK_H;
  const sctx = strokeCanvas.getContext("2d", { willReadFrequently: true })!;
  sctx.clearRect(0, 0, MASK_W, MASK_H);
  sctx.font = font;
  sctx.textAlign = "left";
  sctx.textBaseline = "alphabetic";
  sctx.strokeStyle = "#ffffff";
  sctx.lineWidth = 3.2;
  sctx.lineJoin = "round";
  drawTrackedText(sctx, "AERA", MASK_W / 2, baselineY, tracking, "stroke");

  // Soft outer bloom generated via progressive multi-pass blur (works everywhere)
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = MASK_W;
  glowCanvas.height = MASK_H;
  const gctx = glowCanvas.getContext("2d", { willReadFrequently: true })!;
  gctx.clearRect(0, 0, MASK_W, MASK_H);
  gctx.filter = "blur(32px)";
  gctx.drawImage(fillCanvas, 0, 0);
  gctx.filter = "blur(14px)";
  gctx.globalAlpha = 0.55;
  gctx.drawImage(fillCanvas, 0, 0);
  gctx.filter = "none";
  gctx.globalAlpha = 1;

  // Pack fill (R), rim stroke (G), and bloom (B) into one RGBA canvas
  const out = document.createElement("canvas");
  out.width = MASK_W;
  out.height = MASK_H;
  const octx = out.getContext("2d")!;
  const fData = fctx.getImageData(0, 0, MASK_W, MASK_H).data;
  const sData = sctx.getImageData(0, 0, MASK_W, MASK_H).data;
  const gData = gctx.getImageData(0, 0, MASK_W, MASK_H).data;
  const packed = octx.createImageData(MASK_W, MASK_H);
  const dst = packed.data;

  for (let i = 0; i < dst.length; i += 4) {
    dst[i] = fData[i + 3]; // R = glyph fill alpha
    dst[i + 1] = sData[i + 3]; // G = glyph rim stroke alpha
    dst[i + 2] = gData[i + 3]; // B = soft outer bloom alpha
    dst[i + 3] = 255;
  }
  octx.putImageData(packed, 0, 0);
  // Release temporary scratch canvas backing stores immediately.
  fillCanvas.width = fillCanvas.height = 0;
  strokeCanvas.width = strokeCanvas.height = 0;
  glowCanvas.width = glowCanvas.height = 0;
  cachedWordmarkMask = out;
  return out;
}

const WGSL_SHADER = /* wgsl */ `
struct Uniforms {
  size:           vec2<f32>,
  time:           f32,
  speed:          f32,
  zoom:           f32,
  warp:           f32,
  sharp:          f32,
  shade:          f32,
  exposure:       f32,
  pad0:           f32,
  pad1:           f32,
  pad2:           f32,
  colorA:         vec4<f32>,
  colorB:         vec4<f32>,
  colorC:         vec4<f32>,
  colorD:         vec4<f32>,
  highlightColor: vec4<f32>,
  sheenColor:     vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var maskTex: texture_2d<f32>;
@group(0) @binding(2) var maskSampler: sampler;

struct VOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) i: u32) -> VOut {
  var p = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -1.0),
    vec2<f32>( 3.0, -1.0),
    vec2<f32>(-1.0,  3.0),
  );
  var out: VOut;
  out.pos = vec4<f32>(p[i], 0.0, 1.0);
  let uv01 = (p[i] + vec2<f32>(1.0)) * 0.5;
  out.uv = vec2<f32>(uv01.x, 1.0 - uv01.y);
  return out;
}

fn lqRamp(v: f32, cA: vec3<f32>, cB: vec3<f32>, cC: vec3<f32>, cD: vec3<f32>) -> vec3<f32> {
  var c = mix(cA, cB, smoothstep(0.0, 0.45, v));
  c = mix(c, cC, smoothstep(0.38, 0.72, v));
  c = mix(c, cD, smoothstep(0.68, 1.0, v));
  return c;
}

fn glsFinishPresetFluid(colorIn: vec3<f32>, pShade: vec2<f32>) -> vec3<f32> {
  var color = colorIn;
  color = mix(color, u.highlightColor.rgb,
              u.shade * 0.22 * smoothstep(0.15, 1.15, dot(pShade, vec2<f32>(-0.32, 0.78))));
  color = color * (1.0 - u.shade * 0.34
                  * smoothstep(-0.1, 1.2, dot(pShade, vec2<f32>(0.45, -0.62))));
  color = color * (1.0 - u.shade * 0.16 * smoothstep(0.75, 1.18, length(pShade)));
  return clamp(color, vec3<f32>(0.0), vec3<f32>(1.0));
}

fn glsChromeFluid(p: vec2<f32>, pShade: vec2<f32>, t: f32) -> vec3<f32> {
  var q = p * (1.0 + u.zoom * 0.35);
  let amplitude = 0.028 * u.warp;
  for (var i: i32 = 1; i <= 9; i = i + 1) {
    let fi = f32(i);
    q.x = q.x + amplitude / fi * cos(fi * 2.7 * q.y + t * 0.46);
    q.y = q.y + amplitude / fi * cos(fi * 3.1 * q.x - t * 0.4);
  }
  let denominator = max(abs(sin(t * 0.24 - q.y - q.x)), 0.045);
  let flare = clamp(1.0 / denominator, 0.0, 18.0);
  let metal = smoothstep(1.15, 7.5, flare);
  let fold = 0.5 + 0.5 * cos((q.x - q.y) * (3.2 + u.sharp * 0.28) + t * 0.32);
  let value = clamp(metal * 0.74 + fold * 0.36, 0.0, 1.0);
  var color = lqRamp(value, u.colorD.rgb, u.colorC.rgb, u.colorB.rgb, u.colorA.rgb);
  color = mix(color, u.colorA.rgb, pow(metal, 5.0) * 0.62);
  return glsFinishPresetFluid(color, pShade);
}

@fragment
fn fs_main(in: VOut) -> @location(0) vec4<f32> {
  let mask = textureSample(maskTex, maskSampler, in.uv);
  let fillA = mask.r;
  let rimA = mask.g;
  let glowA = mask.b;

  if (fillA + rimA + glowA < 0.002) {
    return vec4<f32>(0.0);
  }

  let fc = vec2<f32>(in.uv.x, 1.0 - in.uv.y) * u.size;
  let uv = (2.0 * fc - u.size) / max(min(u.size.x, u.size.y), 1.0);
  // Isotropic fluid domain so liquid chrome folds flow organically across A-E-R-A
  let p = uv * 0.74;
  let pShade = vec2<f32>(in.uv.x * 2.0 - 1.0, (1.0 - in.uv.y) * 2.0 - 1.0);
  let t = u.time * u.speed;

  let raw = glsChromeFluid(p, pShade, t);
  let lum = dot(raw, vec3<f32>(0.213, 0.715, 0.072));
  let sat = clamp(vec3<f32>(lum) + (raw - vec3<f32>(lum)) * 1.22, vec3<f32>(0.0), vec3<f32>(1.0));
  let fluidCol = clamp(sat * u.exposure, vec3<f32>(0.0), vec3<f32>(1.0));

  // Soft live-tinted chrome bloom outside the letterforms
  let outerGlow = glowA * (1.0 - fillA) * 0.34;
  let bloomCol = mix(u.colorB.rgb, fluidCol, 0.55) * outerGlow;

  // Crisp optical glass rim catchlight along the letter edges
  let rimCol = mix(u.colorB.rgb, u.sheenColor.rgb, 0.68) * rimA * 0.42;

  let bodyCol = fluidCol * fillA;
  let finalRgb = clamp(bodyCol + rimCol + bloomCol, vec3<f32>(0.0), vec3<f32>(1.0));
  let finalAlpha = clamp(max(fillA, max(rimA * 0.65, outerGlow)), 0.0, 1.0);
  return vec4<f32>(finalRgb, finalAlpha);
}
`;

const GLSL_VERT = /* glsl */ `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
  vec2 uv01 = (aPos + vec2(1.0)) * 0.5;
  vUv = vec2(uv01.x, 1.0 - uv01.y);
}
`;

const GLSL_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform vec2 uSize;
uniform float uTime;
uniform float uSpeed;
uniform float uZoom;
uniform float uWarp;
uniform float uSharp;
uniform float uShade;
uniform float uExposure;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform vec3 uColorD;
uniform vec3 uHighlightColor;
uniform vec3 uSheenColor;
uniform sampler2D uMaskTex;

vec3 lqRamp(float v, vec3 cA, vec3 cB, vec3 cC, vec3 cD) {
  vec3 c = mix(cA, cB, smoothstep(0.0, 0.45, v));
  c = mix(c, cC, smoothstep(0.38, 0.72, v));
  c = mix(c, cD, smoothstep(0.68, 1.0, v));
  return c;
}

vec3 glsFinishPresetFluid(vec3 colorIn, vec2 pShade) {
  vec3 color = colorIn;
  color = mix(color, uHighlightColor,
              uShade * 0.22 * smoothstep(0.15, 1.15, dot(pShade, vec2(-0.32, 0.78))));
  color *= (1.0 - uShade * 0.34 * smoothstep(-0.1, 1.2, dot(pShade, vec2(0.45, -0.62))));
  color *= (1.0 - uShade * 0.16 * smoothstep(0.75, 1.18, length(pShade)));
  return clamp(color, 0.0, 1.0);
}

vec3 glsChromeFluid(vec2 p, vec2 pShade, float t) {
  vec2 q = p * (1.0 + uZoom * 0.35);
  float amplitude = 0.028 * uWarp;
  for (int i = 1; i <= 9; i++) {
    float fi = float(i);
    q.x += (amplitude / fi) * cos(fi * 2.7 * q.y + t * 0.46);
    q.y += (amplitude / fi) * cos(fi * 3.1 * q.x - t * 0.4);
  }
  float denominator = max(abs(sin(t * 0.24 - q.y - q.x)), 0.045);
  float flare = clamp(1.0 / denominator, 0.0, 18.0);
  float metal = smoothstep(1.15, 7.5, flare);
  float fold = 0.5 + 0.5 * cos((q.x - q.y) * (3.2 + uSharp * 0.28) + t * 0.32);
  float value = clamp(metal * 0.74 + fold * 0.36, 0.0, 1.0);
  vec3 color = lqRamp(value, uColorD, uColorC, uColorB, uColorA);
  color = mix(color, uColorA, pow(metal, 5.0) * 0.62);
  return glsFinishPresetFluid(color, pShade);
}

void main() {
  vec4 mask = texture2D(uMaskTex, vUv);
  float fillA = mask.r;
  float rimA = mask.g;
  float glowA = mask.b;

  if (fillA + rimA + glowA < 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec2 fc = vec2(vUv.x, 1.0 - vUv.y) * uSize;
  vec2 uv = (2.0 * fc - uSize) / max(min(uSize.x, uSize.y), 1.0);
  vec2 p = uv * 0.74;
  vec2 pShade = vec2(vUv.x * 2.0 - 1.0, (1.0 - vUv.y) * 2.0 - 1.0);
  float t = uTime * uSpeed;

  vec3 raw = glsChromeFluid(p, pShade, t);
  float lum = dot(raw, vec3(0.213, 0.715, 0.072));
  vec3 sat = clamp(vec3(lum) + (raw - vec3(lum)) * 1.22, 0.0, 1.0);
  vec3 fluidCol = clamp(sat * uExposure, 0.0, 1.0);

  float outerGlow = glowA * (1.0 - fillA) * 0.34;
  vec3 bloomCol = mix(uColorB, fluidCol, 0.55) * outerGlow;
  vec3 rimCol = mix(uColorB, uSheenColor, 0.68) * rimA * 0.42;

  vec3 bodyCol = fluidCol * fillA;
  vec3 finalRgb = clamp(bodyCol + rimCol + bloomCol, 0.0, 1.0);
  float finalAlpha = clamp(max(fillA, max(rimA * 0.65, outerGlow)), 0.0, 1.0);
  gl_FragColor = vec4(finalRgb, finalAlpha);
}
`;

export function mountLiquidWordmark(container: HTMLElement): LiquidWordmarkController {
  const canvas = document.createElement("canvas");
  canvas.className = "aera-wordmark-canvas";
  canvas.setAttribute("aria-hidden", "true");
  container.appendChild(canvas);

  const maskCanvas = buildWordmarkMaskCanvas();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let disposed = false;
  let visible = true;
  let rafId = 0;
  let cleanupBackend: (() => void) | null = null;
  let drawFrame: ((now: number) => void) | null = null;

  let cssW = Math.max(1, container.clientWidth);
  let cssH = Math.max(1, container.clientHeight);

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const tick = (now: number) => {
    rafId = 0;
    if (disposed || !visible || document.hidden || !drawFrame) return;
    drawFrame(now);
    if (!reducedMotion) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const syncLoop = () => {
    if (disposed || !drawFrame) return;
    if (!visible || document.hidden) {
      stopLoop();
      return;
    }
    if (reducedMotion) {
      drawFrame(performance.now());
      return;
    }
    if (!rafId) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const ro = new ResizeObserver((entries) => {
    const cr = entries[0]?.contentRect;
    if (cr) {
      cssW = Math.max(1, cr.width);
      cssH = Math.max(1, cr.height);
    } else {
      cssW = Math.max(1, container.clientWidth);
      cssH = Math.max(1, container.clientHeight);
    }
    if (visible && !document.hidden && drawFrame && reducedMotion) {
      drawFrame(performance.now());
    }
  });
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

  let activeCanvas = canvas;

  const startWebGL = () => {
    if (disposed) return;
    let gl = activeCanvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    if (!gl) {
      const replacement = document.createElement("canvas");
      replacement.className = "aera-wordmark-canvas";
      replacement.setAttribute("aria-hidden", "true");
      activeCanvas.replaceWith(replacement);
      activeCanvas = replacement;
      gl = activeCanvas.getContext("webgl", {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        powerPreference: "high-performance",
      });
    }
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, GLSL_VERT);
    const fs = compile(gl.FRAGMENT_SHADER, GLSL_FRAG);
    if (!vs || !fs) return;

    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskCanvas);

    const uSize = gl.getUniformLocation(prog, "uSize");
    const uTime = gl.getUniformLocation(prog, "uTime");
    gl.uniform1f(gl.getUniformLocation(prog, "uSpeed"), LIQUID_PARAMS.speed);
    gl.uniform1f(gl.getUniformLocation(prog, "uZoom"), LIQUID_PARAMS.zoom);
    gl.uniform1f(gl.getUniformLocation(prog, "uWarp"), LIQUID_PARAMS.warp);
    gl.uniform1f(gl.getUniformLocation(prog, "uSharp"), LIQUID_PARAMS.sharp);
    gl.uniform1f(gl.getUniformLocation(prog, "uShade"), LIQUID_PARAMS.shade);
    gl.uniform1f(gl.getUniformLocation(prog, "uExposure"), LIQUID_PARAMS.exposure);
    gl.uniform3fv(gl.getUniformLocation(prog, "uColorA"), LIQUID_PARAMS.colorA);
    gl.uniform3fv(gl.getUniformLocation(prog, "uColorB"), LIQUID_PARAMS.colorB);
    gl.uniform3fv(gl.getUniformLocation(prog, "uColorC"), LIQUID_PARAMS.colorC);
    gl.uniform3fv(gl.getUniformLocation(prog, "uColorD"), LIQUID_PARAMS.colorD);
    gl.uniform3fv(gl.getUniformLocation(prog, "uHighlightColor"), LIQUID_PARAMS.highlightColor);
    gl.uniform3fv(gl.getUniformLocation(prog, "uSheenColor"), LIQUID_PARAMS.sheenColor);
    gl.uniform1i(gl.getUniformLocation(prog, "uMaskTex"), 0);

    gl.clearColor(0, 0, 0, 0);

    const startTime = performance.now();
    drawFrame = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(cssW * dpr));
      const h = Math.max(1, Math.floor(cssH * dpr));
      if (activeCanvas.width !== w || activeCanvas.height !== h) {
        activeCanvas.width = w;
        activeCanvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uSize, w, h);
      gl.uniform1f(uTime, reducedMotion ? 4.2 : (now - startTime) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    cleanupBackend = () => {
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };

    if (visible && !document.hidden) {
      drawFrame(performance.now());
      syncLoop();
    }
  };

  const startWebGPU = async (): Promise<boolean> => {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown>; getPreferredCanvasFormat: () => string } }).gpu;
    if (!gpu) return false;
    try {
      const adapter = (await gpu.requestAdapter()) as { requestDevice: () => Promise<unknown> } | null;
      if (!adapter || disposed) return false;
      const device = (await adapter.requestDevice()) as {
        createShaderModule: (d: { code: string }) => { getCompilationInfo: () => Promise<{ messages: Array<{ type: string }> }> };
        createRenderPipeline: (d: unknown) => { getBindGroupLayout: (i: number) => unknown };
        createBuffer: (d: { size: number; usage: number }) => { destroy: () => void };
        createTexture: (d: unknown) => { createView: () => unknown; destroy: () => void };
        createSampler: (d: unknown) => unknown;
        createBindGroup: (d: unknown) => unknown;
        createCommandEncoder: () => {
          beginRenderPass: (d: unknown) => {
            setPipeline: (p: unknown) => void;
            setBindGroup: (i: number, g: unknown) => void;
            draw: (n: number) => void;
            end: () => void;
          };
          finish: () => unknown;
        };
        queue: {
          writeBuffer: (b: unknown, o: number, data: Float32Array) => void;
          copyExternalImageToTexture: (src: unknown, dst: unknown, size: [number, number]) => void;
          submit: (cmds: unknown[]) => void;
        };
        destroy: () => void;
      };
      if (disposed) {
        device.destroy();
        return true;
      }

      const context = canvas.getContext("webgpu") as unknown as {
        configure: (d: unknown) => void;
        getCurrentTexture: () => { createView: () => unknown };
      } | null;
      if (!context) {
        device.destroy();
        return false;
      }

      const format = gpu.getPreferredCanvasFormat();
      context.configure({ device, format, alphaMode: "premultiplied" });

      const shader = device.createShaderModule({ code: WGSL_SHADER });
      const info = await shader.getCompilationInfo();
      if (info.messages.some((m) => m.type === "error")) {
        device.destroy();
        return false;
      }

      const pipeline = device.createRenderPipeline({
        layout: "auto",
        vertex: { module: shader, entryPoint: "vs_main" },
        fragment: {
          module: shader,
          entryPoint: "fs_main",
          targets: [
            {
              format,
              blend: {
                color: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
                alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
              },
            },
          ],
        },
        primitive: { topology: "triangle-list" },
      });

      const uniformData = new Float32Array(36);
      uniformData[3] = LIQUID_PARAMS.speed;
      uniformData[4] = LIQUID_PARAMS.zoom;
      uniformData[5] = LIQUID_PARAMS.warp;
      uniformData[6] = LIQUID_PARAMS.sharp;
      uniformData[7] = LIQUID_PARAMS.shade;
      uniformData[8] = LIQUID_PARAMS.exposure;
      uniformData.set([...LIQUID_PARAMS.colorA, 1], 12);
      uniformData.set([...LIQUID_PARAMS.colorB, 1], 16);
      uniformData.set([...LIQUID_PARAMS.colorC, 1], 20);
      uniformData.set([...LIQUID_PARAMS.colorD, 1], 24);
      uniformData.set([...LIQUID_PARAMS.highlightColor, 1], 28);
      uniformData.set([...LIQUID_PARAMS.sheenColor, 1], 32);

      // GPUBufferUsage.UNIFORM (0x40) | COPY_DST (0x08) = 0x48
      const uniformBuffer = device.createBuffer({ size: uniformData.byteLength, usage: 0x48 });

      // GPUTextureUsage.TEXTURE_BINDING (0x04) | COPY_DST (0x02) | RENDER_ATTACHMENT (0x10) = 0x16
      const maskTexture = device.createTexture({
        size: [MASK_W, MASK_H, 1],
        format: "rgba8unorm",
        usage: 0x16,
      });
      device.queue.copyExternalImageToTexture(
        { source: maskCanvas },
        { texture: maskTexture },
        [MASK_W, MASK_H],
      );

      const sampler = device.createSampler({
        addressModeU: "clamp-to-edge",
        addressModeV: "clamp-to-edge",
        magFilter: "linear",
        minFilter: "linear",
      });

      const bindGroup = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniformBuffer } },
          { binding: 1, resource: maskTexture.createView() },
          { binding: 2, resource: sampler },
        ],
      });

      const startTime = performance.now();
      drawFrame = (now: number) => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.floor(cssW * dpr));
        const h = Math.max(1, Math.floor(cssH * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }

        uniformData[0] = w;
        uniformData[1] = h;
        uniformData[2] = reducedMotion ? 4.2 : (now - startTime) / 1000;
        device.queue.writeBuffer(uniformBuffer, 0, uniformData);

        const encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: context.getCurrentTexture().createView(),
              clearValue: { r: 0, g: 0, b: 0, a: 0 },
              loadOp: "clear",
              storeOp: "store",
            },
          ],
        });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, bindGroup);
        pass.draw(3);
        pass.end();
        device.queue.submit([encoder.finish()]);
      };

      cleanupBackend = () => {
        uniformBuffer.destroy();
        maskTexture.destroy();
        device.destroy();
      };

      if (visible && !document.hidden) {
        drawFrame(performance.now());
        syncLoop();
      }
      return true;
    } catch {
      return false;
    }
  };

  void startWebGPU().then((ok) => {
    if (!ok && !disposed) startWebGL();
  });

  return {
    dispose: () => {
      disposed = true;
      stopLoop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      cleanupBackend?.();
      activeCanvas.remove();
    },
  };
}
