import { useEffect, useRef } from 'react';
import { DEFAULT_ORBIT_DEBUG, type OrbitDebugState } from './orbitDebugTypes';

interface StarfieldCanvasProps {
  theme: 'dark' | 'light';
  paused: boolean;
  orbitDebug?: OrbitDebugState;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const DEG2RAD = Math.PI / 180;

interface OrbitalElements {
  L0: number;
  rate: number;
  peri: number;
  ecc: number;
  inc: number;
  node: number;
}

const INNER_ELEMENTS: Record<'mercury' | 'venus' | 'earth' | 'mars', OrbitalElements> = {
  mercury: { L0: 252.2509, rate: 4.09233445, peri: 77.4561, ecc: 0.20563, inc: 7.005, node: 48.331 },
  venus: { L0: 181.9798, rate: 1.60213034, peri: 131.5637, ecc: 0.00677, inc: 3.395, node: 76.68 },
  earth: { L0: 100.4664, rate: 0.98564736, peri: 102.9373, ecc: 0.01671, inc: 0.0, node: 0.0 },
  mars: { L0: 355.433, rate: 0.52403295, peri: 336.0602, ecc: 0.0934, inc: 1.85, node: 49.558 },
};

function solveBodyInto(el: OrbitalElements, d: number, visualRadius: number, out: Vec3): number {
  const L = (el.L0 + el.rate * d) * DEG2RAD;
  const M = L - el.peri * DEG2RAD;
  const e = el.ecc;
  const lon = L + 2 * e * Math.sin(M) + 1.25 * e * e * Math.sin(2 * M);
  const u = lon - el.node * DEG2RAD;
  const inc = el.inc * DEG2RAD;
  const r = visualRadius * (1 - e * 0.45 * Math.cos(M));
  out.x = Math.cos(lon) * r;
  out.y = Math.sin(u) * Math.sin(inc) * r;
  out.z = Math.sin(lon) * r;
  return lon;
}

function worldZOf(p: Vec3, ax: number, ay: number): number {
  const sx = Math.sin(ax);
  const cx = Math.cos(ax);
  const z1 = p.y * sx + p.z * cx;
  const sy = Math.sin(ay);
  const cy = Math.cos(ay);
  return -p.x * sy + z1 * cy;
}

// Pass 1: Pre-baked Sakura Deep-Space Cosmos texture (1 texture2D read per pixel)
const BG_VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const BG_FRAG_SRC = `
precision mediump float;

varying vec2 vUv;

uniform sampler2D uTex;
uniform float uTexReady;
uniform vec2 uResolution;
uniform vec2 uTexSize;
uniform float uTime;
uniform vec2 uPointer;
uniform float uTheme;

void main() {
  vec2 uv = vUv;

  float viewAspect = uResolution.x / max(uResolution.y, 1.0);
  float texAspect = uTexSize.x / max(uTexSize.y, 1.0);
  vec2 scale = viewAspect > texAspect
    ? vec2(1.0, texAspect / viewAspect)
    : vec2(viewAspect / texAspect, 1.0);

  float breath = 0.935 - 0.015 * sin(uTime * 0.065);
  vec2 pan = (uPointer - 0.5) * 0.042;
  vec2 sampleUv = (uv - 0.5) * scale * breath + 0.5 + pan;
  sampleUv = clamp(sampleUv, vec2(0.002), vec2(0.998));

  vec3 fallbackDark = mix(vec3(0.020, 0.025, 0.046), vec3(0.010, 0.013, 0.026), uv.y);
  vec3 sampled = texture2D(uTex, vec2(sampleUv.x, 1.0 - sampleUv.y)).rgb;
  vec3 darkCol = mix(fallbackDark, sampled, uTexReady);

  float glowPulse = 0.96 + 0.04 * sin(uTime * 0.25 + uv.x * 2.2 - uv.y * 1.4);
  darkCol *= glowPulse;

  vec3 dayBase = mix(vec3(0.966, 0.956, 0.978), vec3(0.988, 0.983, 0.994), uv.y);
  float nebLuma = dot(darkCol, vec3(0.36, 0.44, 0.20));
  vec3 daySakura = mix(vec3(0.78, 0.86, 0.95), vec3(0.93, 0.77, 0.84), clamp(uv.x * 1.15, 0.0, 1.0));
  vec3 lightCol = mix(dayBase, daySakura, smoothstep(0.04, 0.36, nebLuma) * 0.45);

  gl_FragColor = vec4(mix(darkCol, lightCol, uTheme), 1.0);
}
`;

// Pass 2: 3D Volumetric Drifting Starfield via gl.POINTS (520 vertices)
const STAR_VERT_SRC = `
precision mediump float;

attribute vec3 aStarPos;
attribute vec3 aStarProps;

uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uPointer;
uniform float uDpr;

varying float vAlpha;
varying float vTint;
varying float vSpiky;

void main() {
  float z = fract(aStarPos.z - uTime * 0.019);
  float aspect = uResolution.x / max(uResolution.y, 1.0);

  vec2 gaze = (uPointer - 0.5) * 0.26;
  float persp = 1.0 / (z * 1.25 + 0.14);
  vec2 ndc = (aStarPos.xy - gaze * (1.0 - z * 0.55)) * persp;
  ndc.x /= max(aspect, 0.65);

  gl_Position = vec4(ndc, 0.0, 1.0);

  float fadeIn = smoothstep(1.0, 0.72, z);
  float fadeOut = smoothstep(0.0, 0.14, z);
  float twinkle = 0.74 + 0.26 * sin(uTime * (1.1 + aStarProps.y * 1.6) + aStarProps.y * 62.8);

  vAlpha = fadeIn * fadeOut * twinkle * mix(0.38, 0.95, 1.0 - z);
  vTint = aStarProps.z;
  vSpiky = step(0.88, aStarProps.x) * (1.0 - z);

  float ptSize = (1.35 + aStarProps.x * 2.45) * (0.45 + 0.95 * (1.0 - z)) * uDpr;
  gl_PointSize = clamp(ptSize, 1.2, 11.0);
}
`;

const STAR_FRAG_SRC = `
precision mediump float;

uniform float uTheme;

varying float vAlpha;
varying float vTint;
varying float vSpiky;

void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p);
  if (d > 0.5) discard;

  float core = smoothstep(0.24, 0.0, d);
  float halo = exp(-d * 7.5) * 0.42;

  float crossGlint = 0.0;
  if (vSpiky > 0.1) {
    float sx = exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 5.0);
    float sy = exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 5.0);
    crossGlint = (sx + sy) * 0.35 * vSpiky;
  }

  vec3 col = vec3(0.97, 0.96, 1.00);
  if (vTint < 0.36) col = vec3(1.00, 0.76, 0.86);
  else if (vTint < 0.66) col = vec3(0.72, 0.87, 1.00);
  else if (vTint < 0.80) col = vec3(1.00, 0.90, 0.72);

  float intensity = (core + halo + crossGlint) * vAlpha * (1.0 - uTheme * 0.88);
  if (intensity < 0.004) discard;
  gl_FragColor = vec4(col, intensity);
}
`;

// Pass 3: Dedicated lean shader for Sun + 1,150 Dyson Solar Sails (zero planet FBM register pressure!)
const SWARM_VERT_SRC = `
precision mediump float;

attribute vec4 aOrbit;   // radius, initialAngle, speed, isCore (1.0 = Sun, 0.0 = sail)
attribute vec4 aIncl;    // incX, incY, incZ, phase
attribute vec2 aVisual;  // size, tintRoll

uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uPointer;
uniform float uDpr;
uniform vec2 uViewAngles;

varying float vAlpha;
varying float vTint;
varying float vIsCore;
varying float vGlint;

vec3 rot3(vec3 p, float ax, float ay, float az) {
  float cx = cos(ax), sx = sin(ax);
  vec3 p1 = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
  float cy = cos(ay), sy = sin(ay);
  vec3 p2 = vec3(p1.x * cy + p1.z * sy, p1.y, -p1.x * sy + p1.z * cy);
  float cz = cos(az), sz = sin(az);
  return vec3(p2.x * cz - p2.y * sz, p2.x * sz + p2.y * cz, p2.z);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float isWide = smoothstep(0.85, 1.35, aspect);

  vec2 anchorUv = mix(vec2(0.75, 0.78), vec2(0.77, 0.62), isWide);
  vec2 ptr = (uPointer - 0.5);
  anchorUv -= ptr * 0.048;

  float radiusPx = min(uResolution.x, uResolution.y) * mix(0.082, 0.098, isWide);

  vIsCore = aOrbit.w;
  vTint = aVisual.y;

  if (aOrbit.w > 0.5) {
    gl_Position = vec4(anchorUv * 2.0 - 1.0, 0.0, 1.0);
    vAlpha = 0.95 + 0.05 * sin(uTime * 0.85);
    vGlint = 0.0;
    gl_PointSize = clamp(radiusPx * 0.90, 44.0, 108.0);
    return;
  }

  float viewYaw = uViewAngles.x + ptr.x * 0.24;
  float viewPitch = uViewAngles.y - ptr.y * 0.18;

  float angle = aOrbit.y + uTime * aOrbit.z;
  vec3 localPos = vec3(cos(angle) * aOrbit.x, 0.0, sin(angle) * aOrbit.x);

  vec3 tilted = rot3(localPos, aIncl.x, aIncl.y, aIncl.z);
  vec3 world = rot3(tilted, viewPitch, viewYaw + uTime * 0.042, 0.0);

  float persp = 5.0 / (5.0 - world.z);
  vec2 offsetPx = world.xy * radiusPx * persp;
  gl_Position = vec4((anchorUv * 2.0 - 1.0) + (offsetPx / uResolution) * 2.0, 0.0, 1.0);

  float depthNorm = clamp((world.z + 1.1) / 2.2, 0.0, 1.0);
  float behindOcclude = world.z < 0.0 ? smoothstep(0.07, 0.19, length(world.xy)) : 1.0;
  float specular = pow(0.5 + 0.5 * sin(angle * 2.0 + aIncl.w * 6.2831), 2.4);

  vAlpha = (0.30 + 0.65 * depthNorm) * behindOcclude * (0.78 + 0.45 * specular);
  vGlint = specular * depthNorm;

  float ptSize = (1.42 + aVisual.x * 1.7) * persp * (0.82 + 0.38 * specular) * uDpr;
  gl_PointSize = clamp(ptSize, 1.4, 7.0);
}
`;

const SWARM_FRAG_SRC = `
precision mediump float;

uniform float uTheme;

varying float vAlpha;
varying float vTint;
varying float vIsCore;
varying float vGlint;

void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p);
  if (d > 0.5) discard;

  float nightVisibility = 1.0 - uTheme * 0.92;

  if (vIsCore > 0.5) {
    float core = exp(-d * 19.0);
    float innerHalo = exp(-d * 8.2) * 0.46;
    float outerCorona = exp(-d * 3.8) * 0.16 * smoothstep(0.5, 0.12, d);

    float sx = exp(-abs(p.y) * 38.0) * exp(-abs(p.x) * 6.2);
    float sy = exp(-abs(p.x) * 38.0) * exp(-abs(p.y) * 6.2);
    float rays = (sx + sy) * 0.16;

    vec3 col = mix(vec3(0.94, 0.64, 0.76), vec3(1.00, 0.85, 0.66), smoothstep(0.36, 0.08, d));
    col = mix(col, vec3(1.00, 0.96, 0.95), smoothstep(0.11, 0.0, d));

    float a = (core * 0.95 + innerHalo + outerCorona + rays) * vAlpha * nightVisibility;
    if (a < 0.003) discard;
    gl_FragColor = vec4(col, a);
    return;
  }

  float core = smoothstep(0.36, 0.0, d);
  float glow = exp(-d * 6.2) * 0.44;

  vec3 col = mix(vec3(1.00, 0.87, 0.68), vec3(1.00, 0.74, 0.85), vTint);
  col = mix(col, vec3(1.00, 0.98, 0.99), vGlint * 0.6);

  float a = (core * 0.95 + glow) * vAlpha * nightVisibility;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
}
`;

// Pass 4: Dedicated shader for the 5 Inner Solar System planets only (5 vertices!)
// kind: 2 = Earth, 3 = Moon, 4 = Mercury, 5 = Venus, 6 = Mars
const PLANET_VERT_SRC = `
precision mediump float;

attribute vec4 aBodyPos; // local x, y, z, kind
attribute float aBodySize;

uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uDpr;
uniform vec2 uViewAngles;

varying float vAlpha;
varying float vKind;
varying vec3 vLightDir;

vec3 rotXY(vec3 p, float ax, float ay) {
  float cx = cos(ax), sx = sin(ax);
  vec3 p1 = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
  float cy = cos(ay), sy = sin(ay);
  return vec3(p1.x * cy + p1.z * sy, p1.y, -p1.x * sy + p1.z * cy);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float isWide = smoothstep(0.85, 1.35, aspect);

  vec2 anchorUv = mix(vec2(0.75, 0.78), vec2(0.77, 0.62), isWide);
  vec2 ptr = (uPointer - 0.5);
  anchorUv -= ptr * 0.048;

  float radiusPx = min(uResolution.x, uResolution.y) * mix(0.082, 0.098, isWide);
  float viewYaw = uViewAngles.x + ptr.x * 0.24;
  float viewPitch = uViewAngles.y - ptr.y * 0.18;

  vec3 world = rotXY(aBodyPos.xyz, viewPitch, viewYaw);
  float persp = 5.0 / (5.0 - world.z);
  vec2 offsetPx = world.xy * radiusPx * persp;
  gl_Position = vec4((anchorUv * 2.0 - 1.0) + (offsetPx / uResolution) * 2.0, 0.0, 1.0);

  vec3 toSun = normalize(-world);
  vLightDir = vec3(toSun.x, -toSun.y, toSun.z);
  vKind = aBodyPos.w;

  float sunOcclude = world.z < 0.0 ? smoothstep(0.10, 0.24, length(world.xy)) : 1.0;
  float depthNorm = clamp((world.z + 2.5) / 5.0, 0.0, 1.0);
  vAlpha = (0.90 + 0.10 * depthNorm) * sunOcclude;

  gl_PointSize = clamp(aBodySize * persp * uDpr, 6.0, 62.0);
}
`;

const PLANET_FRAG_SRC = `
precision mediump float;

uniform float uTheme;
uniform float uTime;
uniform float uNightDetail;

varying float vAlpha;
varying float vKind;
varying vec3 vLightDir;

float h21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.53);
  return fract(p.x * p.y);
}

float snoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x),
    mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float pfbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * snoise(p);
    p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.05 + vec2(7.3, 11.1);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p);
  if (d > 0.5) discard;

  float nightVisibility = 1.0 - uTheme * 0.92;
  vec3 lightDir = normalize(vLightDir);

  // 2.0: Earth
  if (vKind < 2.5) {
    float bodyR = 0.37;
    vec3 atmoCol = vec3(0.42, 0.78, 1.00);

    if (d > bodyR) {
      float sunSide = smoothstep(-0.2, 0.65, dot(normalize(vec3(p, 0.1)), lightDir));
      float atmo = exp(-max(d - bodyR, 0.0) * 16.0) * (0.14 + 0.36 * sunSide) * smoothstep(0.5, bodyR, d);
      float a = atmo * vAlpha * nightVisibility;
      if (a < 0.004) discard;
      gl_FragColor = vec4(atmoCol, a);
      return;
    }

    vec2 np = p / bodyR;
    float nz = sqrt(max(0.0, 1.0 - dot(np, np)));
    vec3 normal = normalize(vec3(np.x, np.y, nz));

    float lon = atan(normal.x, normal.z) + uTime * 0.06;
    float lat = asin(clamp(normal.y, -1.0, 1.0));
    vec2 sphereUv = vec2(lon * 1.15, lat * 1.45);

    float continent = pfbm(sphereUv * 1.65 + vec2(2.4, 1.1));
    float landMask = smoothstep(0.51, 0.59, continent);
    float polarIce = smoothstep(0.76, 0.90, abs(normal.y) + (continent - 0.5) * 0.14);

    float clouds = pfbm(sphereUv * 2.4 + vec2(uTime * 0.015 + 5.2, -3.1));
    float cloudMask = smoothstep(0.54, 0.78, clouds);

    vec3 oceanCol = mix(vec3(0.09, 0.34, 0.70), vec3(0.16, 0.52, 0.86), smoothstep(0.32, 0.52, continent));
    vec3 landCol = mix(vec3(0.24, 0.56, 0.38), vec3(0.62, 0.56, 0.40), smoothstep(0.58, 0.74, continent));

    vec3 surface = mix(oceanCol, landCol, landMask);
    surface = mix(surface, vec3(0.92, 0.96, 1.00), polarIce * 0.88);
    surface = mix(surface, vec3(0.95, 0.98, 1.00), cloudMask * 0.72);

    float ndl = dot(normal, lightDir);
    float day = smoothstep(-0.14, 0.26, ndl);
    float diffuse = 0.25 + 0.88 * max(ndl, 0.0);
    float fresnel = pow(1.0 - nz, 2.3);

    vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));
    float spec = pow(max(dot(normal, halfVec), 0.0), 22.0) * (1.0 - landMask) * (1.0 - cloudMask) * 0.35;
    vec3 dayCol = surface * diffuse + vec3(0.85, 0.94, 1.0) * spec + atmoCol * fresnel * (0.65 * day + 0.15);

    float cityNoise = snoise(sphereUv * 9.5 + vec2(1.3, 4.7));
    float cities = smoothstep(0.70, 0.89, cityNoise) * landMask * (1.0 - cloudMask * 0.65) * smoothstep(0.08, -0.22, ndl);
    vec3 nightBase = surface * vec3(0.45, 0.62, 0.95) * (uNightDetail * 0.72);
    vec3 nightCol = vec3(0.022, 0.036, 0.082) + nightBase + atmoCol * fresnel * 0.22 + vec3(1.00, 0.80, 0.46) * cities * 0.82;

    float edgeAA = smoothstep(bodyR, bodyR - 0.032, d);
    gl_FragColor = vec4(mix(nightCol, dayCol, day), edgeAA * vAlpha * nightVisibility);
    return;
  }

  // 3.0: Moon
  if (vKind < 3.5) {
    float bodyR = 0.39;
    if (d > bodyR) {
      float halo = exp(-max(d - bodyR, 0.0) * 16.0) * 0.22 * smoothstep(0.5, bodyR, d);
      float a = halo * vAlpha * nightVisibility;
      if (a < 0.004) discard;
      gl_FragColor = vec4(vec3(0.95, 0.92, 0.87), a);
      return;
    }

    vec2 np = p / bodyR;
    float nz = sqrt(max(0.0, 1.0 - dot(np, np)));
    vec3 normal = normalize(vec3(np.x, np.y, nz));

    float edgeWarp = (snoise(np * 5.2 + vec2(2.3, 4.1)) - 0.5) * 0.16;
    vec2 mp = np + edgeWarp;
    float imbrium  = exp(-dot(mp - vec2(-0.24, -0.26), mp - vec2(-0.24, -0.26)) * 10.5);
    float procell  = exp(-dot(mp - vec2(-0.46,  0.05), mp - vec2(-0.46,  0.05)) * 12.0);
    float serenit  = exp(-dot(mp - vec2( 0.18, -0.22), mp - vec2( 0.18, -0.22)) * 14.0);
    float tranquil = exp(-dot(mp - vec2( 0.32,  0.06), mp - vec2( 0.32,  0.06)) * 12.5);
    float crisium  = exp(-dot(mp - vec2( 0.58, -0.14), mp - vec2( 0.58, -0.14)) * 32.0);
    float mariaMask = clamp((imbrium + procell * 0.85 + serenit + tranquil + crisium * 0.9) * 0.92, 0.0, 1.0);

    float tycho = exp(-dot(np - vec2(-0.10, 0.54), np - vec2(-0.10, 0.54)) * 46.0);
    float microTex = 0.92 + 0.12 * snoise(np * 12.0 + vec2(5.1, 1.7));

    vec3 lunarAlbedo = mix(vec3(0.96, 0.93, 0.87), vec3(0.36, 0.38, 0.44), smoothstep(0.22, 0.72, mariaMask)) * microTex;
    lunarAlbedo = mix(lunarAlbedo, vec3(1.0, 0.99, 0.96), tycho * 0.55);

    float ndl = dot(normal, lightDir);
    float lit = smoothstep(-0.12, 0.22, ndl);
    vec3 dayMoon = lunarAlbedo * (0.46 + 0.66 * max(ndl, 0.0));
    vec3 earthshine = lunarAlbedo * vec3(0.76, 0.86, 1.00) * uNightDetail;

    float edgeAA = smoothstep(bodyR, bodyR - 0.05, d);
    gl_FragColor = vec4(mix(vec3(0.035, 0.04, 0.065) + earthshine, dayMoon, lit), edgeAA * vAlpha * nightVisibility);
    return;
  }

  // 4.0: Mercury
  if (vKind < 4.5) {
    float bodyR = 0.39;
    if (d > bodyR) {
      float halo = exp(-max(d - bodyR, 0.0) * 18.0) * 0.18 * smoothstep(0.5, bodyR, d);
      float a = halo * vAlpha * nightVisibility;
      if (a < 0.004) discard;
      gl_FragColor = vec4(vec3(0.84, 0.78, 0.72), a);
      return;
    }

    vec2 np = p / bodyR;
    float nz = sqrt(max(0.0, 1.0 - dot(np, np)));
    vec3 normal = normalize(vec3(np.x, np.y, nz));

    float craters = pfbm(np * 4.5 + vec2(6.2, 1.4));
    vec3 surf = mix(vec3(0.46, 0.43, 0.41), vec3(0.82, 0.77, 0.71), smoothstep(0.32, 0.72, craters));

    float ndl = dot(normal, lightDir);
    float lit = smoothstep(-0.14, 0.24, ndl);
    vec3 dayCol = surf * (0.38 + 0.78 * max(ndl, 0.0));
    vec3 nightCol = vec3(0.03, 0.03, 0.045) + surf * (uNightDetail * 0.55);

    float edgeAA = smoothstep(bodyR, bodyR - 0.05, d);
    gl_FragColor = vec4(mix(nightCol, dayCol, lit), edgeAA * vAlpha * nightVisibility);
    return;
  }

  // 5.0: Venus
  if (vKind < 5.5) {
    float bodyR = 0.36;
    vec3 atmoCol = vec3(0.99, 0.85, 0.62);

    if (d > bodyR) {
      float sunSide = smoothstep(-0.2, 0.65, dot(normalize(vec3(p, 0.1)), lightDir));
      float atmo = exp(-max(d - bodyR, 0.0) * 14.0) * (0.16 + 0.38 * sunSide) * smoothstep(0.5, bodyR, d);
      float a = atmo * vAlpha * nightVisibility;
      if (a < 0.004) discard;
      gl_FragColor = vec4(atmoCol, a);
      return;
    }

    vec2 np = p / bodyR;
    float nz = sqrt(max(0.0, 1.0 - dot(np, np)));
    vec3 normal = normalize(vec3(np.x, np.y, nz));

    float bandWarp = pfbm(vec2(np.x * 1.6 - uTime * 0.025, np.y * 3.8) + vec2(1.2, 4.5));
    float bands = 0.5 + 0.5 * sin(np.y * 10.5 + bandWarp * 3.4);
    vec3 surf = mix(vec3(0.84, 0.66, 0.42), vec3(0.99, 0.91, 0.74), bands);

    float ndl = dot(normal, lightDir);
    float day = smoothstep(-0.18, 0.28, ndl);
    float fresnel = pow(1.0 - nz, 2.2);

    vec3 dayCol = surf * (0.36 + 0.74 * max(ndl, 0.0)) + atmoCol * fresnel * 0.45;
    vec3 nightCol = vec3(0.04, 0.035, 0.045) + surf * (uNightDetail * 0.65) + atmoCol * fresnel * 0.20;

    float edgeAA = smoothstep(bodyR, bodyR - 0.035, d);
    gl_FragColor = vec4(mix(nightCol, dayCol, day), edgeAA * vAlpha * nightVisibility);
    return;
  }

  // 6.0: Mars
  float bodyR = 0.37;
  vec3 atmoCol = vec3(0.94, 0.56, 0.42);

  if (d > bodyR) {
    float sunSide = smoothstep(-0.2, 0.65, dot(normalize(vec3(p, 0.1)), lightDir));
    float atmo = exp(-max(d - bodyR, 0.0) * 16.0) * (0.10 + 0.26 * sunSide) * smoothstep(0.5, bodyR, d);
    float a = atmo * vAlpha * nightVisibility;
    if (a < 0.004) discard;
    gl_FragColor = vec4(atmoCol, a);
    return;
  }

  vec2 np = p / bodyR;
  float nz = sqrt(max(0.0, 1.0 - dot(np, np)));
  vec3 normal = normalize(vec3(np.x, np.y, nz));

  float lon = atan(normal.x, normal.z) + uTime * 0.055;
  float lat = asin(clamp(normal.y, -1.0, 1.0));
  float terrain = pfbm(vec2(lon * 1.4, lat * 1.6) + vec2(4.1, 2.7));
  float polarCap = smoothstep(0.79, 0.91, abs(normal.y) + (terrain - 0.5) * 0.1);

  vec3 surf = mix(vec3(0.46, 0.19, 0.13), vec3(0.88, 0.43, 0.27), smoothstep(0.30, 0.58, terrain));
  surf = mix(surf, vec3(0.95, 0.60, 0.38), smoothstep(0.62, 0.85, terrain));
  surf = mix(surf, vec3(0.96, 0.94, 0.93), polarCap * 0.90);

  float ndl = dot(normal, lightDir);
  float day = smoothstep(-0.14, 0.26, ndl);
  float fresnel = pow(1.0 - nz, 2.5);

  vec3 dayCol = surf * (0.30 + 0.84 * max(ndl, 0.0)) + atmoCol * fresnel * 0.38;
  vec3 nightCol = vec3(0.035, 0.022, 0.032) + surf * (uNightDetail * 0.62) + atmoCol * fresnel * 0.14;

  float edgeAA = smoothstep(bodyR, bodyR - 0.04, d);
  gl_FragColor = vec4(mix(nightCol, dayCol, day), edgeAA * vAlpha * nightVisibility);
}
`;

function createProgram(
  gl: WebGLRenderingContext,
  vsSrc: string,
  fsSrc: string
): WebGLProgram | null {
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s);
      return null;
    }
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function buildStarVertexData(count: number): Float32Array {
  let seed = 0x5a4b5552;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const data = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const base = i * 6;
    let x = (rand() - 0.5) * 3.0;
    let y = (rand() - 0.5) * 2.0;
    if (i % 3 === 0) {
      const along = (rand() - 0.5) * 2.8;
      const across = (rand() - 0.5) * 0.55;
      const a = 0.52;
      x = along * Math.cos(a) - across * Math.sin(a);
      y = along * Math.sin(a) + across * Math.cos(a) + 0.08;
    }
    data[base] = x;
    data[base + 1] = y;
    data[base + 2] = rand();
    data[base + 3] = Math.pow(rand(), 2.2);
    data[base + 4] = rand();
    data[base + 5] = rand();
  }
  return data;
}

function buildDysonSwarmData(): { data: Float32Array; swarmCount: number } {
  let seed = 0xd750491b;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const shells = [
    { radius: 0.34, speed: 0.36, incX: 0.94, incY: 0.22, incZ: -0.34, count: 165 },
    { radius: 0.46, speed: -0.27, incX: 1.18, incY: -0.4, incZ: 0.3, count: 195 },
    { radius: 0.59, speed: 0.21, incX: 0.72, incY: 0.54, incZ: -0.62, count: 225 },
    { radius: 0.71, speed: -0.17, incX: 1.32, incY: 0.14, incZ: 0.68, count: 215 },
    { radius: 0.83, speed: 0.13, incX: 0.5, incY: -0.52, incZ: -0.18, count: 190 },
    { radius: 0.94, speed: -0.1, incX: 1.05, incY: 0.74, incZ: 0.16, count: 160 },
  ];

  const totalSails = shells.reduce((acc, s) => acc + s.count, 0);
  const swarmCount = totalSails + 1;
  const data = new Float32Array(swarmCount * 10);

  data[3] = 1.0;
  data[8] = 1.0;
  data[9] = 0.5;

  let idx = 1;
  for (let sIdx = 0; sIdx < shells.length; sIdx++) {
    const sh = shells[sIdx];
    for (let i = 0; i < sh.count; i++) {
      const base = idx * 10;
      data[base] = sh.radius * (0.965 + rand() * 0.07);
      data[base + 1] = (i / sh.count) * Math.PI * 2 + sIdx * 0.71 + (rand() - 0.5) * 0.08;
      data[base + 2] = sh.speed * (0.96 + rand() * 0.08);
      data[base + 3] = 0.0;
      data[base + 4] = sh.incX + (rand() - 0.5) * 0.065;
      data[base + 5] = sh.incY + (rand() - 0.5) * 0.055;
      data[base + 6] = sh.incZ + (rand() - 0.5) * 0.055;
      data[base + 7] = rand();
      data[base + 8] = Math.pow(rand(), 1.5);
      data[base + 9] = rand();
      idx++;
    }
  }

  return { data, swarmCount };
}

export function StarfieldCanvas({ theme, paused, orbitDebug }: StarfieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeTargetRef = useRef<number>(theme === 'dark' ? 0 : 1);
  const pausedRef = useRef<boolean>(paused);
  const debugRef = useRef<OrbitDebugState>(orbitDebug ?? DEFAULT_ORBIT_DEBUG);
  const wakeRef = useRef<((markPlanetsDirty?: boolean) => void) | null>(null);

  useEffect(() => {
    themeTargetRef.current = theme === 'dark' ? 0 : 1;
    wakeRef.current?.(false);
  }, [theme]);

  useEffect(() => {
    pausedRef.current = paused;
    wakeRef.current?.(false);
  }, [paused]);

  useEffect(() => {
    debugRef.current = orbitDebug ?? DEFAULT_ORBIT_DEBUG;
    wakeRef.current?.(true);
  }, [orbitDebug]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    const bgProg = createProgram(gl, BG_VERT_SRC, BG_FRAG_SRC);
    const starProg = createProgram(gl, STAR_VERT_SRC, STAR_FRAG_SRC);
    const swarmProg = createProgram(gl, SWARM_VERT_SRC, SWARM_FRAG_SRC);
    const planetProg = createProgram(gl, PLANET_VERT_SRC, PLANET_FRAG_SRC);
    if (!bgProg || !starProg || !swarmProg || !planetProg) return;

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const STAR_COUNT = 520;
    const starBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
    gl.bufferData(gl.ARRAY_BUFFER, buildStarVertexData(STAR_COUNT), gl.STATIC_DRAW);

    const dyson = buildDysonSwarmData();
    const swarmBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, swarmBuf);
    gl.bufferData(gl.ARRAY_BUFFER, dyson.data, gl.STATIC_DRAW);

    // Compact 5-float stride (x, y, z, kind, size) * 5 planets — zero per-frame allocations!
    const PLANET_COUNT = 5;
    const planetData = new Float32Array(PLANET_COUNT * 5);
    const planetBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, planetBuf);
    gl.bufferData(gl.ARRAY_BUFFER, planetData, gl.DYNAMIC_DRAW);

    // Pre-allocated body structs (zero GC pressure in render loop)
    const bodySlots = [
      { kind: 4.0, pos: { x: 0, y: 0, z: 0 }, size: 12, worldZ: 0 }, // Mercury
      { kind: 5.0, pos: { x: 0, y: 0, z: 0 }, size: 25, worldZ: 0 }, // Venus
      { kind: 2.0, pos: { x: 0, y: 0, z: 0 }, size: 30, worldZ: 0 }, // Earth
      { kind: 3.0, pos: { x: 0, y: 0, z: 0 }, size: 11.5, worldZ: 0 }, // Moon
      { kind: 6.0, pos: { x: 0, y: 0, z: 0 }, size: 18, worldZ: 0 }, // Mars
    ];
    const order = [0, 1, 2, 3, 4];

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([8, 10, 18, 255])
    );

    let texReady = 0.0;
    let texW = 2048;
    let texH = 1280;
    let disposed = false;

    const bgAPos = gl.getAttribLocation(bgProg, 'aPos');
    const bgUTex = gl.getUniformLocation(bgProg, 'uTex');
    const bgUTexReady = gl.getUniformLocation(bgProg, 'uTexReady');
    const bgURes = gl.getUniformLocation(bgProg, 'uResolution');
    const bgUTexSize = gl.getUniformLocation(bgProg, 'uTexSize');
    const bgUTime = gl.getUniformLocation(bgProg, 'uTime');
    const bgUPtr = gl.getUniformLocation(bgProg, 'uPointer');
    const bgUTheme = gl.getUniformLocation(bgProg, 'uTheme');

    const starAPos = gl.getAttribLocation(starProg, 'aStarPos');
    const starAProps = gl.getAttribLocation(starProg, 'aStarProps');
    const starURes = gl.getUniformLocation(starProg, 'uResolution');
    const starUTime = gl.getUniformLocation(starProg, 'uTime');
    const starUPtr = gl.getUniformLocation(starProg, 'uPointer');
    const starUDpr = gl.getUniformLocation(starProg, 'uDpr');
    const starUTheme = gl.getUniformLocation(starProg, 'uTheme');

    const swarmAOrbit = gl.getAttribLocation(swarmProg, 'aOrbit');
    const swarmAIncl = gl.getAttribLocation(swarmProg, 'aIncl');
    const swarmAVisual = gl.getAttribLocation(swarmProg, 'aVisual');
    const swarmURes = gl.getUniformLocation(swarmProg, 'uResolution');
    const swarmUTime = gl.getUniformLocation(swarmProg, 'uTime');
    const swarmUPtr = gl.getUniformLocation(swarmProg, 'uPointer');
    const swarmUDpr = gl.getUniformLocation(swarmProg, 'uDpr');
    const swarmUTheme = gl.getUniformLocation(swarmProg, 'uTheme');
    const swarmUViewAngles = gl.getUniformLocation(swarmProg, 'uViewAngles');

    const planetAPos = gl.getAttribLocation(planetProg, 'aBodyPos');
    const planetASize = gl.getAttribLocation(planetProg, 'aBodySize');
    const planetURes = gl.getUniformLocation(planetProg, 'uResolution');
    const planetUPtr = gl.getUniformLocation(planetProg, 'uPointer');
    const planetUDpr = gl.getUniformLocation(planetProg, 'uDpr');
    const planetUViewAngles = gl.getUniformLocation(planetProg, 'uViewAngles');
    const planetUTheme = gl.getUniformLocation(planetProg, 'uTheme');
    const planetUTime = gl.getUniformLocation(planetProg, 'uTime');
    const planetUNight = gl.getUniformLocation(planetProg, 'uNightDetail');

    const maxAttribLoc = Math.max(
      bgAPos,
      starAPos,
      starAProps,
      swarmAOrbit,
      swarmAIncl,
      swarmAVisual,
      planetAPos,
      planetASize,
      0
    );
    const bitOf = (loc: number) => (loc >= 0 ? 1 << loc : 0);
    const bgAttribMask = bitOf(bgAPos);
    const starAttribMask = bitOf(starAPos) | bitOf(starAProps);
    const swarmAttribMask = bitOf(swarmAOrbit) | bitOf(swarmAIncl) | bitOf(swarmAVisual);
    const planetAttribMask = bitOf(planetAPos) | bitOf(planetASize);
    let activeAttribMask = 0;

    const setAttribMask = (nextMask: number) => {
      const diff = activeAttribMask ^ nextMask;
      if (diff === 0) return;
      for (let loc = 0; loc <= maxAttribLoc; loc++) {
        const bit = 1 << loc;
        if (diff & bit) {
          if (nextMask & bit) {
            gl.enableVertexAttribArray(loc);
          } else {
            gl.disableVertexAttribArray(loc);
          }
        }
      }
      activeAttribMask = nextMask;
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    let currentTheme = themeTargetRef.current;
    let time = 6.0;
    let viewW = 1;
    let viewH = 1;
    let dpr = 1;
    let simDayOffset = 0;
    let liveDateMs = Date.now();
    let planetsDirty = true;
    let lastUploadedPx = -1;
    let lastUploadedPy = -1;

    const uploadPlanetsIfNeeded = () => {
      const pointerMoved =
        Math.abs(pointer.x - lastUploadedPx) > 0.002 || Math.abs(pointer.y - lastUploadedPy) > 0.002;
      if (!planetsDirty && !pointerMoved) return;
      planetsDirty = false;
      lastUploadedPx = pointer.x;
      lastUploadedPy = pointer.y;

      const dbg = debugRef.current;

      const yearStartMs = Date.UTC(new Date().getUTCFullYear(), 0, 1, 0, 0, 0);
      const effectiveMs = dbg.overrideTime
        ? yearStartMs + (dbg.dayOfYear + simDayOffset) * 86400000
        : liveDateMs;

      const d = (effectiveMs - Date.UTC(2000, 0, 1, 12, 0, 0)) / 86400000;
      const sc = dbg.systemScale;

      solveBodyInto(INNER_ELEMENTS.mercury, d, 1.14 * sc, bodySlots[0].pos);
      solveBodyInto(INNER_ELEMENTS.venus, d, 1.44 * sc, bodySlots[1].pos);
      const earthLon = solveBodyInto(INNER_ELEMENTS.earth, d, 1.8 * sc, bodySlots[2].pos);
      solveBodyInto(INNER_ELEMENTS.mars, d, 2.24 * sc, bodySlots[4].pos);

      const synodicMonth = 29.53058867;
      let lunarPhaseRad: number;
      if (dbg.overrideTime) {
        lunarPhaseRad = (dbg.lunarPhaseDeg + simDayOffset * (360 / synodicMonth)) * DEG2RAD;
      } else {
        const daysSinceNew = (effectiveMs - Date.UTC(2000, 0, 6, 18, 14, 0)) / 86400000;
        lunarPhaseRad =
          ((((daysSinceNew % synodicMonth) + synodicMonth) % synodicMonth) / synodicMonth) *
          Math.PI *
          2;
      }

      const moonLon = earthLon + Math.PI + lunarPhaseRad;
      const moonInc = 5.14 * DEG2RAD;
      const mr = dbg.moonRadius;
      bodySlots[3].pos.x = bodySlots[2].pos.x + Math.cos(moonLon) * mr;
      bodySlots[3].pos.y = bodySlots[2].pos.y + Math.sin(moonLon) * mr * Math.sin(moonInc);
      bodySlots[3].pos.z = bodySlots[2].pos.z + Math.sin(moonLon) * mr * Math.cos(moonInc);

      bodySlots[0].size = dbg.earthSize * 0.42;
      bodySlots[1].size = dbg.earthSize * 0.86;
      bodySlots[2].size = dbg.earthSize;
      bodySlots[3].size = dbg.moonSize;
      bodySlots[4].size = dbg.earthSize * 0.62;

      const viewYawRad = dbg.viewYawDeg * DEG2RAD + (pointer.x - 0.5) * 0.24;
      const viewPitchRad = dbg.viewPitchDeg * DEG2RAD - (pointer.y - 0.5) * 0.18;
      for (let i = 0; i < PLANET_COUNT; i++) {
        bodySlots[i].worldZ = worldZOf(bodySlots[i].pos, viewPitchRad, viewYawRad);
      }

      // Insertion sort 5 indices back-to-front (zero allocation)
      for (let i = 1; i < PLANET_COUNT; i++) {
        const idx = order[i];
        const z = bodySlots[idx].worldZ;
        let j = i - 1;
        while (j >= 0 && bodySlots[order[j]].worldZ > z) {
          order[j + 1] = order[j];
          j--;
        }
        order[j + 1] = idx;
      }

      for (let i = 0; i < PLANET_COUNT; i++) {
        const slot = bodySlots[order[i]];
        const base = i * 5;
        planetData[base] = slot.pos.x;
        planetData[base + 1] = slot.pos.y;
        planetData[base + 2] = slot.pos.z;
        planetData[base + 3] = slot.kind;
        planetData[base + 4] = slot.size;
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, planetBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, planetData);
    };

    const renderFrame = () => {
      const dbg = debugRef.current;
      uploadPlanetsIfNeeded();

      // Pass 1: Baked Sakura Cosmos dome (single texture fetch)
      gl.disable(gl.BLEND);
      gl.useProgram(bgProg);
      setAttribMask(bgAttribMask);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.vertexAttribPointer(bgAPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(bgUTex, 0);
      gl.uniform1f(bgUTexReady, texReady);
      gl.uniform2f(bgURes, viewW, viewH);
      gl.uniform2f(bgUTexSize, texW, texH);
      gl.uniform1f(bgUTime, time);
      gl.uniform2f(bgUPtr, pointer.x, pointer.y);
      gl.uniform1f(bgUTheme, currentTheme);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (currentTheme < 0.98) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

        // Pass 2: 520 3D drifting starfield points
        gl.useProgram(starProg);
        setAttribMask(starAttribMask);
        gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
        gl.vertexAttribPointer(starAPos, 3, gl.FLOAT, false, 24, 0);
        gl.vertexAttribPointer(starAProps, 3, gl.FLOAT, false, 24, 12);

        gl.uniform2f(starURes, viewW, viewH);
        gl.uniform1f(starUTime, time);
        gl.uniform2f(starUPtr, pointer.x, pointer.y);
        gl.uniform1f(starUDpr, dpr);
        gl.uniform1f(starUTheme, currentTheme);
        gl.drawArrays(gl.POINTS, 0, STAR_COUNT);

        // Pass 3: Sun + 1,150 Dyson Swarm solar sails (dedicated lean shader)
        gl.useProgram(swarmProg);
        setAttribMask(swarmAttribMask);
        gl.bindBuffer(gl.ARRAY_BUFFER, swarmBuf);
        gl.vertexAttribPointer(swarmAOrbit, 4, gl.FLOAT, false, 40, 0);
        gl.vertexAttribPointer(swarmAIncl, 4, gl.FLOAT, false, 40, 16);
        gl.vertexAttribPointer(swarmAVisual, 2, gl.FLOAT, false, 40, 32);

        gl.uniform2f(swarmURes, viewW, viewH);
        gl.uniform1f(swarmUTime, time);
        gl.uniform2f(swarmUPtr, pointer.x, pointer.y);
        gl.uniform1f(swarmUDpr, dpr);
        gl.uniform1f(swarmUTheme, currentTheme);
        gl.uniform2f(swarmUViewAngles, dbg.viewYawDeg * DEG2RAD, dbg.viewPitchDeg * DEG2RAD);
        gl.drawArrays(gl.POINTS, 0, dyson.swarmCount);

        // Pass 4: 5 depth-sorted Inner Solar System bodies (dedicated planet shader)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(planetProg);
        setAttribMask(planetAttribMask);
        gl.bindBuffer(gl.ARRAY_BUFFER, planetBuf);
        gl.vertexAttribPointer(planetAPos, 4, gl.FLOAT, false, 20, 0);
        gl.vertexAttribPointer(planetASize, 1, gl.FLOAT, false, 20, 16);

        gl.uniform2f(planetURes, viewW, viewH);
        gl.uniform2f(planetUPtr, pointer.x, pointer.y);
        gl.uniform1f(planetUDpr, dpr);
        gl.uniform2f(planetUViewAngles, dbg.viewYawDeg * DEG2RAD, dbg.viewPitchDeg * DEG2RAD);
        gl.uniform1f(planetUTheme, currentTheme);
        gl.uniform1f(planetUTime, time);
        gl.uniform1f(planetUNight, dbg.nightDetail);
        gl.drawArrays(gl.POINTS, 0, PLANET_COUNT);
      }
    };

    let rafId = 0;
    let lastTs = 0;

    const shouldKeepRunning = () => {
      if (document.hidden) return false;
      const themeSettled = Math.abs(themeTargetRef.current - currentTheme) <= 0.002;
      const pointerSettled =
        Math.abs(pointer.tx - pointer.x) <= 0.0005 && Math.abs(pointer.ty - pointer.y) <= 0.0005;
      if (debugRef.current.autoAdvance) return true;
      if (!pausedRef.current && !reducedMotion) return true;
      return !themeSettled || !pointerSettled;
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;

      // Cap high-refresh displays (120/144/165Hz) to ~60–72fps without dropping frames on 60Hz
      if (lastTs !== 0 && now - lastTs < 12.5) {
        if (shouldKeepRunning()) {
          rafId = window.requestAnimationFrame(tick);
        }
        return;
      }

      const dt = lastTs === 0 ? 0.016 : Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      const themeDiff = themeTargetRef.current - currentTheme;
      if (Math.abs(themeDiff) > 0.002) {
        currentTheme += themeDiff * Math.min(1, dt * 8.0);
      } else {
        currentTheme = themeTargetRef.current;
      }

      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3.0);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3.0);

      if (debugRef.current.autoAdvance) {
        simDayOffset += dt * 16.0;
        planetsDirty = true;
      } else if (!debugRef.current.overrideTime) {
        simDayOffset = 0;
      }

      if (!pausedRef.current && !reducedMotion) {
        time += dt;
      }

      renderFrame();

      if (shouldKeepRunning()) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const wake = (markPlanetsDirty = false) => {
      if (disposed || document.hidden) return;
      if (markPlanetsDirty) planetsDirty = true;
      if (rafId === 0) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };
    wakeRef.current = wake;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      viewW = Math.max(1, Math.floor(window.innerWidth * dpr));
      viewH = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== viewW || canvas.height !== viewH) {
        canvas.width = viewW;
        canvas.height = viewH;
      }
      gl.viewport(0, 0, viewW, viewH);
      renderFrame();
    };
    resize();

    const img = new Image();
    img.decoding = 'async';
    img.src = '/cosmos-dark.webp';
    img.onload = () => {
      if (disposed) return;
      texW = img.naturalWidth || 2048;
      texH = img.naturalHeight || 1280;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      texReady = 1.0;
      renderFrame();
    };

    const onPointerMove = (e: PointerEvent) => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      pointer.tx = e.clientX / w;
      pointer.ty = 1.0 - e.clientY / h;
      wake(false);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        liveDateMs = Date.now();
        wake(true);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
    };

    const ephemerisTimer = window.setInterval(() => {
      if (!document.hidden) {
        liveDateMs = Date.now();
        planetsDirty = true;
        if (rafId === 0) renderFrame();
      }
    }, 60000);

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    canvas.addEventListener('webglcontextlost', onContextLost);

    renderFrame();
    if (shouldKeepRunning()) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      wakeRef.current = null;
      stopLoop();
      window.clearInterval(ephemerisTimer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      gl.deleteTexture(tex);
      gl.deleteBuffer(quadBuf);
      gl.deleteBuffer(starBuf);
      gl.deleteBuffer(swarmBuf);
      gl.deleteBuffer(planetBuf);
      gl.deleteProgram(bgProg);
      gl.deleteProgram(starProg);
      gl.deleteProgram(swarmProg);
      gl.deleteProgram(planetProg);
    };
  }, []);

  return <canvas ref={canvasRef} className="starfield-canvas" aria-hidden="true" />;
}
