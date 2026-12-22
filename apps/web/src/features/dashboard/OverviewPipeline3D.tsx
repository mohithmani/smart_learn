import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface PipelineNodeMeta {
  id: string;
  step: number;
  label: string;
  color: string;
}

interface OverviewPipeline3DProps {
  nodes: PipelineNodeMeta[];
  activeIndex: number;
  lowBandwidthMode?: boolean;
  onSelectNode?: (index: number) => void;
}

type PlanetKind = 'mercury' | 'earth' | 'saturn' | 'mars' | 'jupiter' | 'neptune';

/** Deterministic 2D hash & smooth value noise for photorealistic planetary surfaces. */
function hash2(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/** Multi-octave fractal Brownian motion wrapped horizontally for seamless sphere mapping. */
function fbmSeamless(u: number, v: number, scale: number, seed: number, octaves = 5): number {
  let value = 0;
  let amp = 0.5;
  let freq = scale;
  // Tile seamlessly along u by sampling on a 2D circle in noise space
  const angle = u * Math.PI * 2;
  const nx = Math.cos(angle) * 0.5 + 0.5;
  const nz = Math.sin(angle) * 0.5 + 0.5;

  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise((nx + nz * 0.7) * freq, v * freq, seed + i * 13);
    freq *= 2.05;
    amp *= 0.5;
  }
  return value;
}

/** Creates a soft radial glow texture for stars, galaxy core, and solar corona. */
function createGlowTexture(innerColor: string, midColor: string, outerColor: string): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, midColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/** Generates photorealistic planetary color, bump, and optional roughness maps using fBm noise. */
function createRealisticPlanetMaps(
  kind: PlanetKind,
  seed: number,
): { map: THREE.Texture | null; bumpMap: THREE.Texture | null; roughnessMap: THREE.Texture | null } {
  if (typeof document === 'undefined') return { map: null, bumpMap: null, roughnessMap: null };
  const w = 512;
  const h = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const colorCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bumpCtx = bumpCanvas.getContext('2d');

  const roughCanvas = kind === 'earth' ? document.createElement('canvas') : null;
  if (roughCanvas) {
    roughCanvas.width = w;
    roughCanvas.height = h;
  }
  const roughCtx = roughCanvas ? roughCanvas.getContext('2d') : null;

  if (!colorCtx || !bumpCtx) return { map: null, bumpMap: null, roughnessMap: null };

  const cImg = colorCtx.createImageData(w, h);
  const bImg = bumpCtx.createImageData(w, h);
  const rImg = roughCtx ? roughCtx.createImageData(w, h) : null;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = Math.abs(v - 0.5) * 2; // 0 at equator, 1 at poles

    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n = fbmSeamless(u, v, 5, seed, 5);
      const detail = fbmSeamless(u, v, 14, seed + 99, 3);
      let r = 128;
      let g = 128;
      let b = 128;
      let bump = n;

      if (kind === 'mercury') {
        const crater = detail < 0.34 ? -0.18 : detail > 0.72 ? 0.14 : 0;
        const shade = Math.max(0.25, Math.min(1, 0.45 + n * 0.45 + crater));
        r = Math.floor(156 * shade);
        g = Math.floor(148 * shade);
        b = Math.floor(140 * shade);
        bump = Math.max(0, Math.min(1, n + crater));
      } else if (kind === 'earth') {
        const elevation = n * 0.8 + detail * 0.2;
        if (lat > 0.87 - n * 0.08) {
          // Polar ice caps
          r = 242;
          g = 248;
          b = 255;
          bump = 0.65;
        } else if (elevation < 0.51) {
          // Deep to shallow ocean
          const depth = elevation / 0.51;
          r = Math.floor(10 + depth * 22);
          g = Math.floor(42 + depth * 72);
          b = Math.floor(108 + depth * 95);
          bump = 0.15;
        } else {
          // Lush green land -> desert/mountain peaks
          const land = (elevation - 0.51) / 0.49;
          if (land < 0.55) {
            r = Math.floor(42 + land * 85);
            g = Math.floor(110 + land * 55);
            b = Math.floor(46 + land * 30);
          } else {
            r = Math.floor(138 + land * 60);
            g = Math.floor(124 + land * 48);
            b = Math.floor(92 + land * 40);
          }
          bump = 0.45 + land * 0.55;
        }
      } else if (kind === 'mars') {
        if (lat > 0.9 - n * 0.05) {
          r = 238;
          g = 232;
          b = 228;
          bump = 0.6;
        } else {
          const rust = n * 0.75 + detail * 0.25;
          r = Math.floor(148 + rust * 88);
          g = Math.floor(62 + rust * 54);
          b = Math.floor(38 + rust * 28);
          bump = rust;
        }
      } else if (kind === 'jupiter') {
        const swirl = Math.sin((v * 16 + n * 2.2) * Math.PI);
        const band = (swirl + 1) * 0.5;
        // Great Red Spot
        const dx = u - 0.35;
        const dy = (v - 0.62) * 2.2;
        const spotDist = Math.sqrt(dx * dx + dy * dy);
        if (spotDist < 0.095) {
          const spotFactor = 1 - spotDist / 0.095;
          r = Math.floor(195 + spotFactor * 42);
          g = Math.floor(82 + spotFactor * 22);
          b = Math.floor(54 + spotFactor * 12);
        } else {
          r = Math.floor(172 + band * 68 + detail * 14);
          g = Math.floor(132 + band * 76 + detail * 12);
          b = Math.floor(98 + band * 70 + detail * 10);
        }
        bump = 0.3 + band * 0.35;
      } else if (kind === 'saturn') {
        const band = (Math.sin((v * 18 + n * 1.1) * Math.PI) + 1) * 0.5;
        r = Math.floor(196 + band * 44 + detail * 10);
        g = Math.floor(172 + band * 42 + detail * 10);
        b = Math.floor(124 + band * 38 + detail * 10);
        bump = 0.3 + band * 0.25;
      } else {
        // Neptune ice giant
        const band = (Math.sin((v * 12 + n * 1.5) * Math.PI) + 1) * 0.5;
        const streak = detail > 0.78 ? 0.28 : 0;
        r = Math.min(255, Math.floor(28 + band * 36 + streak * 160));
        g = Math.min(255, Math.floor(78 + band * 68 + streak * 140));
        b = Math.min(255, Math.floor(175 + band * 65 + streak * 70));
        bump = 0.3 + band * 0.25;
      }

      const idx = (y * w + x) * 4;
      cImg.data[idx] = r;
      cImg.data[idx + 1] = g;
      cImg.data[idx + 2] = b;
      cImg.data[idx + 3] = 255;

      const bv = Math.floor(Math.max(0, Math.min(255, bump * 255)));
      bImg.data[idx] = bv;
      bImg.data[idx + 1] = bv;
      bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;

      if (rImg) {
        // Oceans (bump < 0.2) are glossy/specular (low roughness ~50), land/ice are matte (~225)
        const rv = bump < 0.2 ? 48 : 228;
        rImg.data[idx] = rv;
        rImg.data[idx + 1] = rv;
        rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;
      }
    }
  }

  colorCtx.putImageData(cImg, 0, 0);
  bumpCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.needsUpdate = true;

  let roughnessMap: THREE.Texture | null = null;
  if (roughCtx && rImg && roughCanvas) {
    roughCtx.putImageData(rImg, 0, 0);
    roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.needsUpdate = true;
  }

  return { map, bumpMap, roughnessMap };
}

/** Creates a translucent cloud sphere texture for Earth. */
function createCloudTexture(seed: number): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n = fbmSeamless(u, v, 6, seed, 4);
      const alpha = n > 0.54 ? Math.min(230, Math.floor(((n - 0.54) / 0.46) * 255)) : 0;
      const idx = (y * w + x) * 4;
      img.data[idx] = 255;
      img.data[idx + 1] = 255;
      img.data[idx + 2] = 255;
      img.data[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a realistic multi-band Saturn ring texture with Cassini division. */
function createSaturnRingTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  for (let x = 0; x < 256; x++) {
    const t = x / 255;
    // Fade inner/outer edges + Cassini gap around t=0.62..0.67
    const edgeFade = Math.sin(t * Math.PI);
    const cassiniGap = t > 0.61 && t < 0.67 ? 0.12 : 1.0;
    const band = 0.65 + 0.35 * Math.sin(t * 48);
    const alpha = Math.max(0, Math.min(1, edgeFade * cassiniGap * band * 0.92));

    ctx.fillStyle = `rgba(${Math.floor(224 - t * 30)}, ${Math.floor(200 - t * 32)}, ${Math.floor(158 - t * 28)}, ${alpha.toFixed(2)})`;
    ctx.fillRect(x, 0, 1, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const REAL_PLANETS: Array<{
  kind: PlanetKind;
  size: number;
  orbit: number;
  speed: number;
  glow: string;
  hasMoon: boolean;
  hasRing: boolean;
  tilt: number;
}> = [
  { kind: 'mercury', size: 0.22, orbit: 1.65, speed: 0.52, glow: '#cbd5e1', hasMoon: false, hasRing: false, tilt: 0.03 },
  { kind: 'earth', size: 0.33, orbit: 2.40, speed: 0.38, glow: '#38bdf8', hasMoon: true, hasRing: false, tilt: 0.41 },
  { kind: 'mars', size: 0.26, orbit: 3.15, speed: 0.29, glow: '#fb923c', hasMoon: false, hasRing: false, tilt: 0.44 },
  { kind: 'jupiter', size: 0.48, orbit: 4.05, speed: 0.20, glow: '#fdba74', hasMoon: true, hasRing: false, tilt: 0.05 },
  { kind: 'saturn', size: 0.41, orbit: 5.05, speed: 0.14, glow: '#fde68a', hasMoon: false, hasRing: true, tilt: 0.47 },
  { kind: 'neptune', size: 0.35, orbit: 5.95, speed: 0.10, glow: '#60a5fa', hasMoon: false, hasRing: false, tilt: 0.49 },
];

export function OverviewPipeline3D({
  nodes,
  activeIndex,
  lowBandwidthMode = false,
  onSelectNode,
}: OverviewPipeline3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeIndexRef = useRef(activeIndex);
  const onSelectRef = useRef(onSelectNode);
  const [webglReady, setWebglReady] = useState(true);

  activeIndexRef.current = activeIndex;
  onSelectRef.current = onSelectNode;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || lowBandwidthMode) {
      setWebglReady(false);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglReady(false);
      return;
    }

    setWebglReady(true);
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 340;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 160);
    camera.position.set(0, 4.2, 9.8);
    camera.lookAt(0, 0, 0);

    // Realistic Solar PointLight (creates genuine day/night terminators on planets!) + soft fill
    const ambient = new THREE.AmbientLight(0x3b4d7a, 0.28);
    const sunLight = new THREE.PointLight(0xfff4d6, 3.8, 50, 0.9);
    sunLight.position.set(0, 0, 0);
    scene.add(ambient, sunLight);

    const disposables: Array<{ dispose: () => void }> = [];

    // 1. Deep-Space Multi-Layer Twinkling Starfield
    const starCount = 1800;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const starPalette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#bae6fd'),
      new THREE.Color('#ddd6fe'),
      new THREE.Color('#fef08a'),
      new THREE.Color('#93c5fd'),
    ];
    for (let i = 0; i < starCount; i++) {
      const r = 14 + Math.random() * 44;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi) - 6;
      const col = starPalette[i % starPalette.length]!;
      starColors[i * 3] = col.r;
      starColors[i * 3 + 1] = col.g;
      starColors[i * 3 + 2] = col.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starGlowTex = createGlowTexture('rgba(255,255,255,1)', 'rgba(224,242,254,0.65)', 'rgba(0,0,0,0)');
    if (starGlowTex) disposables.push(starGlowTex);
    const starMat = new THREE.PointsMaterial({
      size: 0.22,
      map: starGlowTex ?? undefined,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);
    disposables.push(starGeo, starMat);

    // 2. Andromeda-Style Spiral Galaxy Backdrop
    const galaxyGroup = new THREE.Group();
    galaxyGroup.position.set(0.6, -1.6, -13);
    galaxyGroup.rotation.set(1.12, -0.18, -0.42);
    scene.add(galaxyGroup);

    const galaxyCount = 4600;
    const galPos = new Float32Array(galaxyCount * 3);
    const galCol = new Float32Array(galaxyCount * 3);
    const coreColor = new THREE.Color('#fff7ed');
    const innerViolet = new THREE.Color('#d946ef');
    const midBlue = new THREE.Color('#3b82f6');
    const outerSapphire = new THREE.Color('#1d4ed8');
    const branches = 2;
    const galaxyRadius = 15.5;

    for (let i = 0; i < galaxyCount; i++) {
      const dist = Math.pow(Math.random(), 1.8) * galaxyRadius;
      const spinAngle = dist * 0.62;
      const branchAngle = ((i % branches) / branches) * Math.PI * 2;
      const spread = 0.35 + dist * 0.16;
      const rx = (Math.random() - 0.5) * spread + (Math.random() - 0.5) * spread;
      const rz = (Math.random() - 0.5) * spread + (Math.random() - 0.5) * spread;
      const ry = (Math.random() - 0.5) * (0.35 + (1 - dist / galaxyRadius) * 0.55);

      galPos[i * 3] = Math.cos(branchAngle + spinAngle) * dist + rx;
      galPos[i * 3 + 1] = ry;
      galPos[i * 3 + 2] = Math.sin(branchAngle + spinAngle) * dist + rz;

      const t = dist / galaxyRadius;
      let mixed: THREE.Color;
      if (t < 0.18) {
        mixed = coreColor.clone().lerp(innerViolet, t / 0.18);
      } else if (t < 0.55) {
        mixed = innerViolet.clone().lerp(midBlue, (t - 0.18) / 0.37);
      } else {
        mixed = midBlue.clone().lerp(outerSapphire, (t - 0.55) / 0.45);
      }
      galCol[i * 3] = mixed.r;
      galCol[i * 3 + 1] = mixed.g;
      galCol[i * 3 + 2] = mixed.b;
    }

    const galGeo = new THREE.BufferGeometry();
    galGeo.setAttribute('position', new THREE.BufferAttribute(galPos, 3));
    galGeo.setAttribute('color', new THREE.BufferAttribute(galCol, 3));
    const galMat = new THREE.PointsMaterial({
      size: 0.28,
      map: starGlowTex ?? undefined,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const galaxyPoints = new THREE.Points(galGeo, galMat);
    galaxyGroup.add(galaxyPoints);
    disposables.push(galGeo, galMat);

    const coreGlowTex = createGlowTexture(
      'rgba(255,250,240,1)',
      'rgba(217,70,239,0.55)',
      'rgba(37,99,235,0)',
    );
    const armGlowTex = createGlowTexture(
      'rgba(59,130,246,0.5)',
      'rgba(37,99,235,0.22)',
      'rgba(15,23,42,0)',
    );
    if (coreGlowTex) {
      disposables.push(coreGlowTex);
      const coreSpriteMat = new THREE.SpriteMaterial({
        map: coreGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreSprite = new THREE.Sprite(coreSpriteMat);
      coreSprite.scale.set(9.0, 4.2, 1);
      galaxyGroup.add(coreSprite);

      const companion = new THREE.Sprite(coreSpriteMat);
      companion.position.set(2.4, -2.5, 1.2);
      companion.scale.set(2.4, 1.4, 1);
      galaxyGroup.add(companion);
      disposables.push(coreSpriteMat);
    }
    if (armGlowTex) {
      disposables.push(armGlowTex);
      const armSpriteMat = new THREE.SpriteMaterial({
        map: armGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const leftArmGlow = new THREE.Sprite(armSpriteMat);
      leftArmGlow.position.set(-4.5, 0, -1.2);
      leftArmGlow.scale.set(12, 5.5, 1);
      const rightArmGlow = new THREE.Sprite(armSpriteMat);
      rightArmGlow.position.set(4.5, 0, 1.2);
      rightArmGlow.scale.set(12, 5.5, 1);
      galaxyGroup.add(leftArmGlow, rightArmGlow);
      disposables.push(armSpriteMat);
    }

    // 3. Photorealistic 3D Solar System
    const solarGroup = new THREE.Group();
    solarGroup.rotation.x = 0.22;
    scene.add(solarGroup);

    // Animated GLSL Boiling Solar Plasma + Limb-Darkening Shader
    const sunGeo = new THREE.SphereGeometry(0.86, 64, 64);
    const sunUniforms = { uTime: { value: 0 } };
    const sunMat = new THREE.ShaderMaterial({
      uniforms: sunUniforms,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPos;
        varying vec3 vViewDir;
        void main() {
          vPos = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vPos;
        varying vec3 vViewDir;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float noise3(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }
        float fbm3(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 5; i++) {
            v += a * noise3(p);
            p = p * 2.04 + vec3(0.13, -0.17, 0.21);
            a *= 0.5;
          }
          return v;
        }
        void main() {
          vec3 p = normalize(vPos) * 4.5 + vec3(uTime * 0.18, -uTime * 0.12, uTime * 0.14);
          float q = fbm3(p);
          float r = fbm3(p + vec3(q * 2.2) + vec3(uTime * 0.1));
          float plasma = clamp(r * 1.15, 0.0, 1.0);

          float ndotv = max(dot(normalize(vNormal), normalize(vViewDir)), 0.0);
          float limb = pow(ndotv, 0.55);

          vec3 darkSpot = vec3(0.62, 0.12, 0.02);
          vec3 fieryOrange = vec3(0.98, 0.44, 0.06);
          vec3 brightGold = vec3(1.0, 0.84, 0.26);
          vec3 whiteHot = vec3(1.0, 0.98, 0.85);

          vec3 col = mix(darkSpot, fieryOrange, smoothstep(0.18, 0.48, plasma));
          col = mix(col, brightGold, smoothstep(0.45, 0.72, plasma));
          col = mix(col, whiteHot, smoothstep(0.72, 0.95, plasma));
          col *= (0.45 + 0.75 * limb);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    solarGroup.add(sunMesh);
    disposables.push(sunGeo, sunMat);

    // 3D Fresnel Solar Corona Shell
    const sunShellGeo = new THREE.SphereGeometry(1.12, 48, 48);
    const sunShellMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = pow(0.65 - dot(vNormal, vViewDir), 3.0);
          gl_FragColor = vec4(1.0, 0.58, 0.12, clamp(rim * 1.1, 0.0, 0.85));
        }
      `,
    });
    const sunShell = new THREE.Mesh(sunShellGeo, sunShellMat);
    solarGroup.add(sunShell);
    disposables.push(sunShellGeo, sunShellMat);

    const sunCoronaTex = createGlowTexture('rgba(254,249,195,0.95)', 'rgba(251,146,60,0.48)', 'rgba(249,115,22,0)');
    if (sunCoronaTex) {
      disposables.push(sunCoronaTex);
      const coronaMat = new THREE.SpriteMaterial({
        map: sunCoronaTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coronaSprite = new THREE.Sprite(coronaMat);
      coronaSprite.scale.set(4.0, 4.0, 1);
      solarGroup.add(coronaSprite);
      disposables.push(coronaMat);
    }

    // Asteroid Belt between Mars & Jupiter
    const asteroidCount = 240;
    const astPos = new Float32Array(asteroidCount * 3);
    for (let i = 0; i < asteroidCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rad = 3.55 + (Math.random() - 0.5) * 0.26;
      astPos[i * 3] = Math.cos(angle) * rad;
      astPos[i * 3 + 1] = (Math.random() - 0.5) * 0.14;
      astPos[i * 3 + 2] = Math.sin(angle) * rad;
    }
    const astGeo = new THREE.BufferGeometry();
    astGeo.setAttribute('position', new THREE.BufferAttribute(astPos, 3));
    const astMat = new THREE.PointsMaterial({
      color: 0x94a3b8,
      size: 0.055,
      transparent: true,
      opacity: 0.78,
    });
    const asteroidBelt = new THREE.Points(astGeo, astMat);
    solarGroup.add(asteroidBelt);
    disposables.push(astGeo, astMat);

    const saturnRingTex = createSaturnRingTexture();
    if (saturnRingTex) disposables.push(saturnRingTex);
    const earthCloudTex = createCloudTexture(77);
    if (earthCloudTex) disposables.push(earthCloudTex);

    const planetMeshes: THREE.Mesh[] = [];
    const planetPivots: Array<{
      pivot: THREE.Group;
      mesh: THREE.Mesh;
      cloudMesh?: THREE.Mesh;
      halo: THREE.Mesh;
      moonPivot?: THREE.Group;
      speed: number;
      startAngle: number;
    }> = [];

    const moonGeomShared = new THREE.SphereGeometry(0.07, 20, 20);
    const selectionHaloGeom = new THREE.TorusGeometry(0.58, 0.022, 12, 48);
    disposables.push(moonGeomShared, selectionHaloGeom);

    nodes.forEach((node, idx) => {
      const cfg = REAL_PLANETS[idx % REAL_PLANETS.length]!;
      const orbitRadius = cfg.orbit;

      // Subtle elliptical orbit path
      const trackGeo = new THREE.TorusGeometry(orbitRadius, 0.01, 8, 120);
      const trackMat = new THREE.MeshBasicMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.24,
      });
      const trackMesh = new THREE.Mesh(trackGeo, trackMat);
      trackMesh.rotation.x = Math.PI / 2;
      solarGroup.add(trackMesh);
      disposables.push(trackGeo, trackMat);

      const pivot = new THREE.Group();
      const startAngle = (idx / Math.max(1, nodes.length)) * Math.PI * 2 + 0.4;
      pivot.rotation.y = startAngle;
      solarGroup.add(pivot);

      const { map, bumpMap, roughnessMap } = createRealisticPlanetMaps(cfg.kind, idx * 31 + 7);
      if (map) disposables.push(map);
      if (bumpMap) disposables.push(bumpMap);
      if (roughnessMap) disposables.push(roughnessMap);

      const planetGeo = new THREE.SphereGeometry(cfg.size, 48, 48);
      const planetMat = new THREE.MeshStandardMaterial({
        map: map ?? undefined,
        bumpMap: bumpMap ?? undefined,
        roughnessMap: roughnessMap ?? undefined,
        bumpScale: cfg.kind === 'mercury' || cfg.kind === 'mars' ? 0.045 : 0.025,
        roughness: cfg.kind === 'earth' ? 0.92 : 0.78,
        metalness: cfg.kind === 'earth' ? 0.14 : 0.04,
      });
      const planetMesh = new THREE.Mesh(planetGeo, planetMat);
      planetMesh.position.set(orbitRadius, 0, 0);
      planetMesh.rotation.z = cfg.tilt;
      planetMesh.userData = { index: idx };
      pivot.add(planetMesh);
      planetMeshes.push(planetMesh);
      disposables.push(planetGeo, planetMat);

      // Earth Cloud Layer + Rayleigh Blue Atmospheric Rim Shader
      let cloudMesh: THREE.Mesh | undefined;
      if (cfg.kind === 'earth') {
        if (earthCloudTex) {
          const cloudGeo = new THREE.SphereGeometry(cfg.size * 1.025, 48, 48);
          const cloudMat = new THREE.MeshStandardMaterial({
            map: earthCloudTex,
            transparent: true,
            opacity: 0.9,
            depthWrite: false,
            roughness: 0.95,
          });
          cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
          planetMesh.add(cloudMesh);
          disposables.push(cloudGeo, cloudMat);
        }

        const atmoGeo = new THREE.SphereGeometry(cfg.size * 1.09, 48, 48);
        const atmoMat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.BackSide,
          vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
              vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
              vNormal = normalize(normalMatrix * normal);
              vViewDir = normalize(-mvPos.xyz);
              gl_Position = projectionMatrix * mvPos;
            }
          `,
          fragmentShader: `
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
              float intensity = pow(0.68 - dot(vNormal, vViewDir), 3.2);
              gl_FragColor = vec4(0.28, 0.72, 1.0, clamp(intensity * 1.15, 0.0, 0.85));
            }
          `,
        });
        const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
        planetMesh.add(atmoMesh);
        disposables.push(atmoGeo, atmoMat);
      }

      // Subtle atmospheric rim glow
      const auraTex = createGlowTexture('rgba(255,255,255,0.18)', `${cfg.glow}38`, 'rgba(0,0,0,0)');
      if (auraTex) {
        disposables.push(auraTex);
        const auraMat = new THREE.SpriteMaterial({
          map: auraTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const auraSprite = new THREE.Sprite(auraMat);
        auraSprite.scale.set(cfg.size * 2.75, cfg.size * 2.75, 1);
        planetMesh.add(auraSprite);
        disposables.push(auraMat);
      }

      // Selection Halo Ring around active planet
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.0,
      });
      const halo = new THREE.Mesh(selectionHaloGeom, haloMat);
      halo.position.copy(planetMesh.position);
      halo.rotation.x = Math.PI / 2.2;
      pivot.add(halo);
      disposables.push(haloMat);

      // Realistic Saturn Ring with UV radial mapping & Cassini gap
      if (cfg.hasRing) {
        const innerR = cfg.size * 1.35;
        const outerR = cfg.size * 2.35;
        const rGeo = new THREE.RingGeometry(innerR, outerR, 64);
        // Remap UVs radially so 1D ring texture maps from innerR (0) to outerR (1)
        const posAttr = rGeo.attributes.position!;
        const uvAttr = rGeo.attributes.uv!;
        const v3 = new THREE.Vector3();
        for (let i = 0; i < posAttr.count; i++) {
          v3.fromBufferAttribute(posAttr, i);
          const dist = v3.length();
          const radialT = (dist - innerR) / (outerR - innerR);
          uvAttr.setXY(i, radialT, 0.5);
        }
        const rMat = new THREE.MeshStandardMaterial({
          map: saturnRingTex ?? undefined,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92,
          roughness: 0.7,
        });
        const pRing = new THREE.Mesh(rGeo, rMat);
        pRing.rotation.x = Math.PI / 2;
        planetMesh.add(pRing);
        disposables.push(rGeo, rMat);
      }

      // Orbiting Moon
      let moonPivot: THREE.Group | undefined;
      if (cfg.hasMoon) {
        moonPivot = new THREE.Group();
        planetMesh.add(moonPivot);
        const moonMat = new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          roughness: 0.9,
        });
        const moonMesh = new THREE.Mesh(moonGeomShared, moonMat);
        moonMesh.position.set(cfg.size + 0.28, 0.04, 0);
        moonPivot.add(moonMesh);
        disposables.push(moonMat);
      }

      planetPivots.push({
        pivot,
        mesh: planetMesh,
        cloudMesh,
        halo,
        moonPivot,
        speed: cfg.speed,
        startAngle,
      });
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let targetRotX = 0.22;
    let targetRotY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer!.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      targetRotY = nx * 0.32;
      targetRotX = 0.22 - ny * 0.18;
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer!.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(planetMeshes, false);
      const firstHit = hits[0];
      if (firstHit) {
        const idx = firstHit.object.userData.index as number;
        onSelectRef.current?.(idx);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointermove', handlePointerMove);
    domEl.addEventListener('click', handleClick);

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      galaxyPoints.rotation.y = elapsed * 0.035;
      starField.rotation.y = elapsed * 0.01;

      solarGroup.rotation.y += (targetRotY - solarGroup.rotation.y) * 0.05;
      solarGroup.rotation.x += (targetRotX - solarGroup.rotation.x) * 0.05;

      sunUniforms.uTime.value = elapsed;
      sunMesh.rotation.y = elapsed * 0.12;
      const sunPulse = 1 + Math.sin(elapsed * 2.0) * 0.015;
      sunMesh.scale.set(sunPulse, sunPulse, sunPulse);
      asteroidBelt.rotation.y = elapsed * 0.07;

      const active = activeIndexRef.current;
      planetPivots.forEach((entry, idx) => {
        entry.pivot.rotation.y = entry.startAngle + elapsed * entry.speed;
        entry.mesh.rotation.y = elapsed * 0.65;
        if (entry.cloudMesh) {
          entry.cloudMesh.rotation.y = elapsed * 0.2;
        }
        if (entry.moonPivot) {
          entry.moonPivot.rotation.y = elapsed * 1.6;
        }

        const isActive = idx === active;
        const targetScale = isActive ? 1.24 + Math.sin(elapsed * 3.5) * 0.04 : 1.0;
        entry.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);

        const haloMat = entry.halo.material as THREE.MeshBasicMaterial;
        haloMat.opacity = isActive ? 0.85 : 0;
        entry.halo.rotation.z = elapsed * 1.2;
      });

      renderer!.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      domEl.removeEventListener('pointermove', handlePointerMove);
      domEl.removeEventListener('click', handleClick);
      disposables.forEach((d) => d.dispose());
      renderer?.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [nodes, lowBandwidthMode]);

  return (
    <div className="relative h-[300px] w-full overflow-hidden rounded-2xl border-2 border-[#0E3B94] bg-[radial-gradient(ellipse_at_center,_#12163a_0%,_#06091e_55%,_#02030d_100%)] shadow-[4px_5px_0px_rgba(14,59,148,0.2)] sm:h-[340px]">
      <div
        ref={containerRef}
        className="h-full w-full cursor-pointer"
        aria-label="Interactive 3D Focusly Solar System and Galaxy"
      />
      {!webglReady && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-slate-200">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {nodes.map((node, idx) => (
              <button
                key={node.id}
                type="button"
                onClick={() => onSelectNode?.(idx)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  idx === activeIndex
                    ? 'bg-white text-slate-900 shadow'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {node.step}. {node.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400">
            {lowBandwidthMode
              ? 'Low-bandwidth mode active — showing lightweight solar pipeline view.'
              : 'Interactive 3D Solar System'}
          </p>
        </div>
      )}
      <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-medium text-sky-100/90">
        <span>3D Solar System &amp; Galaxy • Move cursor to tilt • Click any planet</span>
        <span>
          Stage {activeIndex + 1} / {nodes.length}
        </span>
      </div>
    </div>
  );
}
