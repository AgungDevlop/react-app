import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, OrbitControls, PerspectiveCamera, Stars } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { getDeviceCapabilities } from "../utils/deviceCapabilities";

export type SpaceTargetId = "overview" | "blackhole" | "gasgiant" | "exoearth" | "asteroids";

interface CameraPreset {
  cam: [number, number, number];
  lookAt: [number, number, number];
}

// Deterministic noise utilities for high-resolution planetary texture synthesis
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 5): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return value;
}

function createSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.18, "rgba(255,255,255,0.72)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.14)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function createGasGiantMaps(lowPower = false): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = lowPower ? 512 : 1024;
  const h = lowPower ? 256 : 512;
  const cA = document.createElement("canvas");
  cA.width = w;
  cA.height = h;
  const ctxA = cA.getContext("2d")!;
  const imgA = ctxA.createImageData(w, h);

  const cB = document.createElement("canvas");
  cB.width = w;
  cB.height = h;
  const ctxB = cB.getContext("2d")!;
  const imgB = ctxB.createImageData(w, h);

  // Cassini-inspired pale champagne, taupe, slate, and deep atmospheric storm bands
  const palette = [
    [52, 50, 52],
    [130, 118, 105],
    [216, 206, 192],
    [182, 165, 144],
    [98, 104, 114],
    [200, 190, 174],
    [146, 128, 108],
    [68, 66, 64],
  ];

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const poleShade = 0.38 + 0.62 * Math.sin(v * Math.PI);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const turb = fbm(u * 12 + Math.sin(v * 22) * 0.45, v * 18, 5);
      const fine = fbm(u * 32 + 4.3, v * 36, 3);
      const coord = (v * 7.5 + turb * 0.34) * (palette.length - 1);
      const idx = Math.floor(coord) % palette.length;
      const next = (idx + 1) % palette.length;
      const f = coord - Math.floor(coord);

      // Anticyclonic storm oval
      const dx = (u - 0.56) * 3.4;
      const dy = (v - 0.61) * 7.5;
      const vortex = Math.exp(-(dx * dx + dy * dy) * 4.5);

      const c0 = palette[idx];
      const c1 = palette[next];
      const micro = 0.88 + fine * 0.24;
      const r = (c0[0] + (c1[0] - c0[0]) * f) * poleShade * micro + vortex * 40;
      const g = (c0[1] + (c1[1] - c0[1]) * f) * poleShade * micro + vortex * 25;
      const b = (c0[2] + (c1[2] - c0[2]) * f) * poleShade * micro + vortex * 14;

      const p = (y * w + x) * 4;
      imgA.data[p] = Math.min(255, r);
      imgA.data[p + 1] = Math.min(255, g);
      imgA.data[p + 2] = Math.min(255, b);
      imgA.data[p + 3] = 255;

      const height = Math.min(255, Math.floor((turb * 0.62 + fine * 0.38) * 255));
      imgB.data[p] = height;
      imgB.data[p + 1] = height;
      imgB.data[p + 2] = height;
      imgB.data[p + 3] = 255;
    }
  }
  ctxA.putImageData(imgA, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  const albedo = new THREE.CanvasTexture(cA);
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(cB);
  bump.wrapS = THREE.RepeatWrapping;
  return { albedo, bump };
}

function createRingTexture(lowPower = false): THREE.CanvasTexture {
  const w = lowPower ? 1024 : 2048;
  const h = lowPower ? 8 : 16;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(w, h);

  for (let x = 0; x < w; x++) {
    const t = x / w;
    // Ultra-fine multi-harmonic concentric ringlets + Cassini, Encke & Keeler gaps
    const ringlets =
      0.52 +
      0.24 * Math.sin(t * 380) +
      0.14 * Math.cos(t * 145 + 1.1) +
      0.1 * Math.sin(t * 62);
    const cassini = t > 0.555 && t < 0.62 ? 0.03 : 1.0;
    const encke = t > 0.83 && t < 0.85 ? 0.1 : 1.0;
    const keeler = t > 0.945 && t < 0.955 ? 0.14 : 1.0;
    const innerEdge = Math.min(1, t / 0.07);
    const outerEdge = Math.min(1, (1 - t) / 0.05);
    const alpha = Math.max(
      0,
      Math.min(248, Math.floor(innerEdge * outerEdge * ringlets * cassini * encke * keeler * 240))
    );

    const warmth = 1 - t * 0.45;
    const r = Math.floor(204 * warmth + 150 * (1 - warmth));
    const g = Math.floor(194 * warmth + 164 * (1 - warmth));
    const b = Math.floor(182 * warmth + 184 * (1 - warmth));

    for (let y = 0; y < h; y++) {
      const p = (y * w + x) * 4;
      img.data[p] = r;
      img.data[p + 1] = g;
      img.data[p + 2] = b;
      img.data[p + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTerrestrialMaps(lowPower = false): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  clouds: THREE.CanvasTexture;
  nightLights: THREE.CanvasTexture;
} {
  const w = lowPower ? 512 : 1024;
  const h = lowPower ? 256 : 512;

  const cA = document.createElement("canvas");
  cA.width = w;
  cA.height = h;
  const ctxA = cA.getContext("2d")!;
  const imgA = ctxA.createImageData(w, h);

  const cB = document.createElement("canvas");
  cB.width = w;
  cB.height = h;
  const ctxB = cB.getContext("2d")!;
  const imgB = ctxB.createImageData(w, h);

  const cR = document.createElement("canvas");
  cR.width = w;
  cR.height = h;
  const ctxR = cR.getContext("2d")!;
  const imgR = ctxR.createImageData(w, h);

  const cC = document.createElement("canvas");
  cC.width = w;
  cC.height = h;
  const ctxC = cC.getContext("2d")!;
  const imgC = ctxC.createImageData(w, h);

  const cN = document.createElement("canvas");
  cN.width = w;
  cN.height = h;
  const ctxN = cN.getContext("2d")!;
  const imgN = ctxN.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const elev = fbm(u * 8.5 + 2.4, v * 5.8 + 1.2, 6);
      const detail = fbm(u * 24 + 7.1, v * 18 + 3.4, 3);
      const polar = lat + (elev - 0.5) * 0.24 > 0.85;

      let r = 8;
      let g = 24;
      let b = 56;
      let rough = 60;
      let bumpVal = 20;
      let cityGlow = 0;

      if (polar) {
        r = 220;
        g = 228;
        b = 238;
        rough = 215;
        bumpVal = 148;
      } else if (elev > 0.525) {
        const land = Math.min(1, (elev - 0.525) / 0.42);
        const arid = Math.max(0, 1 - Math.abs(lat - 0.35) * 3.5) * detail;
        r = 34 + land * 72 + arid * 56;
        g = 62 + land * 46 + arid * 38;
        b = 46 + land * 28 + arid * 20;
        rough = 228;
        bumpVal = Math.min(255, Math.floor(110 + land * 145));

        // Subtle coastal urban light clusters on temperate lowlands
        if (elev < 0.62 && lat < 0.62) {
          const cluster = fbm(u * 38 + 1.7, v * 26 + 8.3, 3);
          const spark = hash2(x * 0.7, y * 0.7);
          if (cluster > 0.66 && spark > 0.72) {
            cityGlow = Math.floor((cluster - 0.66) * 650);
          }
        }
      } else {
        const shallow = Math.pow(elev / 0.525, 2.2);
        r = 6 + shallow * 16;
        g = 18 + shallow * 38;
        b = 44 + shallow * 60;
        rough = 56;
        bumpVal = 15;
      }

      const p = (y * w + x) * 4;
      imgA.data[p] = Math.min(255, r);
      imgA.data[p + 1] = Math.min(255, g);
      imgA.data[p + 2] = Math.min(255, b);
      imgA.data[p + 3] = 255;

      imgB.data[p] = bumpVal;
      imgB.data[p + 1] = bumpVal;
      imgB.data[p + 2] = bumpVal;
      imgB.data[p + 3] = 255;

      imgR.data[p] = rough;
      imgR.data[p + 1] = rough;
      imgR.data[p + 2] = rough;
      imgR.data[p + 3] = 255;

      const cloudNoise = fbm(u * 12 + Math.sin(v * 10) * 0.38, v * 8 + 4.1, 5);
      const cloudAlpha = cloudNoise > 0.5 ? Math.min(195, Math.floor((cloudNoise - 0.5) * 500)) : 0;
      imgC.data[p] = 238;
      imgC.data[p + 1] = 244;
      imgC.data[p + 2] = 252;
      imgC.data[p + 3] = cloudAlpha;

      imgN.data[p] = Math.min(255, cityGlow);
      imgN.data[p + 1] = Math.min(255, Math.floor(cityGlow * 0.76));
      imgN.data[p + 2] = Math.min(255, Math.floor(cityGlow * 0.42));
      imgN.data[p + 3] = 255;
    }
  }
  ctxA.putImageData(imgA, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  ctxR.putImageData(imgR, 0, 0);
  ctxC.putImageData(imgC, 0, 0);
  ctxN.putImageData(imgN, 0, 0);

  const albedo = new THREE.CanvasTexture(cA);
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(cB);
  bump.wrapS = THREE.RepeatWrapping;
  const roughness = new THREE.CanvasTexture(cR);
  roughness.wrapS = THREE.RepeatWrapping;
  const clouds = new THREE.CanvasTexture(cC);
  clouds.wrapS = THREE.RepeatWrapping;
  const nightLights = new THREE.CanvasTexture(cN);
  nightLights.wrapS = THREE.RepeatWrapping;
  nightLights.colorSpace = THREE.SRGBColorSpace;
  return { albedo, bump, roughness, clouds, nightLights };
}

function createMoonMaps(
  tint: [number, number, number],
  lowPower = false
): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = lowPower ? 256 : 512;
  const h = lowPower ? 128 : 256;
  const cA = document.createElement("canvas");
  cA.width = w;
  cA.height = h;
  const ctxA = cA.getContext("2d")!;
  const imgA = ctxA.createImageData(w, h);

  const cB = document.createElement("canvas");
  cB.width = w;
  cB.height = h;
  const ctxB = cB.getContext("2d")!;
  const imgB = ctxB.createImageData(w, h);

  const craters = Array.from({ length: 32 }, (_, i) => ({
    u: hash2(i, 1.3),
    v: 0.14 + hash2(i, 4.7) * 0.72,
    r: 0.02 + hash2(i, 9.1) * 0.055,
  }));

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      let val = fbm(u * 12, v * 7, 5);
      for (const c of craters) {
        const du = Math.min(Math.abs(u - c.u), 1 - Math.abs(u - c.u));
        const dv = (v - c.v) * 0.65;
        const d = Math.sqrt(du * du + dv * dv) / c.r;
        if (d < 1.2) {
          const rim = Math.exp(-Math.pow((d - 0.95) * 4.5, 2)) * 0.28;
          const bowl = d < 0.9 ? (1 - d * d) * 0.34 : 0;
          val = val + rim - bowl;
        }
      }
      const shade = Math.max(40, Math.min(220, 82 + val * 120));
      const bump = Math.max(0, Math.min(255, Math.floor(val * 255)));
      const p = (y * w + x) * 4;
      imgA.data[p] = Math.min(255, Math.floor(shade * tint[0]));
      imgA.data[p + 1] = Math.min(255, Math.floor(shade * tint[1]));
      imgA.data[p + 2] = Math.min(255, Math.floor(shade * tint[2]));
      imgA.data[p + 3] = 255;

      imgB.data[p] = bump;
      imgB.data[p + 1] = bump;
      imgB.data[p + 2] = bump;
      imgB.data[p + 3] = 255;
    }
  }
  ctxA.putImageData(imgA, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  return {
    albedo: new THREE.CanvasTexture(cA),
    bump: new THREE.CanvasTexture(cB),
  };
}

function createAtmosphereMaterial(color: string, power = 3.6, intensity = 0.55): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(color) },
      power: { value: power },
      intensity: { value: intensity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      uniform float power;
      uniform float intensity;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vec3 viewDir = normalize(vViewPosition);
        float rim = clamp(1.0 - max(dot(vNormal, viewDir), 0.0), 0.0, 1.0);
        float alpha = pow(rim, power) * intensity;
        gl_FragColor = vec4(glowColor, alpha);
      }
    `,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

// Wide, High-Detail Ray-Bent GLSL Gargantua Black Hole (circular event horizon + wide multi-band accretion disk)
const GargantuaBlackHole = ({ position }: { position: [number, number, number] }) => {
  const meshRef = useRef<THREE.Mesh>(null!);
  const centerVec = useMemo(() => new THREE.Vector3(...position), [position]);

  const shaderMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCenter: { value: new THREE.Vector3(...position) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uCenter;
        varying vec3 vWorldPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm2(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 5; i++) {
            v += a * noise2(p);
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 ro = cameraPosition - uCenter;
          vec3 rd = normalize(vWorldPos - cameraPosition);

          // Perpendicular impact parameter guarantees a 100% circular shadow
          float impact = length(cross(ro, rd));
          if (impact > 11.2) discard;

          float proj = dot(-ro, rd);
          float halfChord = sqrt(max(0.0, 125.44 - impact * impact));
          ro += rd * max(0.0, proj - halfChord);

          // Slightly tilted wide accretion disk plane
          vec3 diskN = normalize(vec3(0.05, 0.97, 0.24));
          vec3 diskT = normalize(cross(diskN, vec3(0.0, 0.0, 1.0)));
          vec3 diskB = normalize(cross(diskN, diskT));

          vec3 pos = ro;
          vec3 vel = rd;
          vec3 prevPos = pos;
          float prevH = dot(pos, diskN);

          vec3 accColor = vec3(0.0);
          float accAlpha = 0.0;
          float minR = 100.0;
          bool captured = false;

          for (int i = 0; i < 60; i++) {
            float r2 = dot(pos, pos);
            float r = sqrt(r2);
            minR = min(minR, r);

            if (r < 0.92) {
              captured = true;
              break;
            }
            if (r > 11.4 && dot(pos, vel) > 0.0) {
              break;
            }

            // Adaptive step: ultra-fine near photon sphere, wider across outer accretion disk
            float dt = mix(0.16, 0.36, clamp((r - 1.1) / 8.0, 0.0, 1.0));

            vec3 accel = -pos * (1.42 / max(0.45, r2 * r));
            vel = normalize(vel + accel * dt);
            prevPos = pos;
            pos += vel * dt;

            float curH = dot(pos, diskN);
            if (prevH * curH <= 0.0) {
              float frac = abs(prevH) / max(0.0001, abs(prevH - curH));
              vec3 hit = mix(prevPos, pos, frac);
              float rDisk = length(hit);

              // Wide sweeping accretion disk spanning from r=1.28 to r=9.4
              if (rDisk > 1.28 && rDisk < 9.4) {
                float u = dot(hit, diskT);
                float v = dot(hit, diskB);
                float theta = atan(v, u);
                float swirl = theta + uTime * (1.05 / pow(rDisk, 0.62));

                float coarse = fbm2(vec2(rDisk * 2.2, swirl * 1.8));
                float fine = fbm2(vec2(rDisk * 5.8 + 3.2, swirl * 4.2));
                float bands = 0.5 + 0.32 * sin(rDisk * 7.5 - coarse * 4.5 + swirl * 2.0) + 0.18 * cos(rDisk * 16.5 - fine * 3.0);

                float innerFade = smoothstep(1.28, 1.65, rDisk);
                float outerFade = 1.0 - smoothstep(5.2, 9.35, rDisk);
                float radialMask = innerFade * outerFade;

                // Relativistic Doppler beaming
                vec3 flowDir = normalize(cross(diskN, hit));
                float doppler = clamp(1.0 + 0.52 * dot(flowDir, rd), 0.45, 1.65);

                float radialNorm = clamp(1.0 - (rDisk - 1.28) / 8.0, 0.0, 1.0);
                float temp = clamp(pow(radialNorm, 1.15) * 0.85 + bands * 0.25, 0.0, 1.0);

                vec3 colCore = vec3(1.0, 0.97, 0.90);
                vec3 colMid = vec3(0.96, 0.64, 0.20);
                vec3 colOuter = vec3(0.48, 0.16, 0.05);
                vec3 diskCol = temp > 0.58
                  ? mix(colMid, colCore, (temp - 0.58) / 0.42)
                  : mix(colOuter, colMid, temp / 0.58);

                float density = (0.35 + 0.65 * coarse * fine) * (0.65 + 0.35 * bands);
                float sampleA = clamp(radialMask * density * 0.82, 0.0, 0.94);

                accColor += (1.0 - accAlpha) * diskCol * doppler * sampleA * 1.22;
                accAlpha += (1.0 - accAlpha) * sampleA;
              }
            }
            prevH = curH;
          }

          // Razor-sharp glowing Einstein Photon Ring right around event horizon
          float photonRing = exp(-abs(minR - 0.98) * 32.0) * 0.92;
          float innerGlow = exp(-abs(minR - 1.06) * 10.0) * 0.24;
          vec3 ringColor = vec3(1.0, 0.92, 0.76) * photonRing + vec3(0.95, 0.65, 0.25) * innerGlow;
          accColor += (1.0 - accAlpha) * ringColor;
          accAlpha = clamp(accAlpha + photonRing * 0.8 + innerGlow * 0.4, 0.0, 1.0);

          if (captured) {
            gl_FragColor = vec4(accColor, 1.0);
          } else {
            float edgeFade = 1.0 - smoothstep(9.2, 11.2, impact);
            gl_FragColor = vec4(accColor, accAlpha * edgeFade);
          }
        }
      `,
      transparent: true,
      depthWrite: false,
    });
  }, [position]);

  useEffect(() => {
    shaderMat.uniforms.uCenter.value.copy(centerVec);
  }, [centerVec, shaderMat]);

  useEffect(() => () => shaderMat.dispose(), [shaderMat]);

  useFrame((state) => {
    shaderMat.uniforms.uTime.value = state.clock.getElapsedTime();
    if (meshRef.current) {
      meshRef.current.quaternion.copy(state.camera.quaternion);
    }
  });

  return (
    <mesh ref={meshRef} position={position} material={shaderMat}>
      <planeGeometry args={[28, 28]} />
    </mesh>
  );
};

const RingedGasGiant = ({
  position,
  lowPower,
}: {
  position: [number, number, number];
  lowPower: boolean;
}) => {
  const planetRef = useRef<THREE.Mesh>(null!);
  const moon1Ref = useRef<THREE.Group>(null!);
  const moon2Ref = useRef<THREE.Group>(null!);

  const { gasMaps, ringTex, moon1Maps, moon2Maps, ringGeo, atmoMat } = useMemo(() => {
    const gMaps = createGasGiantMaps(lowPower);
    const rTex = createRingTexture(lowPower);
    const m1 = createMoonMaps([1.0, 0.98, 0.94], lowPower);
    const m2 = createMoonMaps([0.92, 0.96, 1.04], lowPower);
    const atmo = createAtmosphereMaterial("#cbd5e1", 3.8, 0.42);

    const innerR = 1.65;
    const outerR = 3.45;
    const geo = new THREE.RingGeometry(innerR, outerR, lowPower ? 96 : 160, 1);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const v3 = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i);
      const r = v3.length();
      uv.setXY(i, (r - innerR) / (outerR - innerR), 0.5);
    }
    uv.needsUpdate = true;

    return {
      gasMaps: gMaps,
      ringTex: rTex,
      moon1Maps: m1,
      moon2Maps: m2,
      ringGeo: geo,
      atmoMat: atmo,
    };
  }, [lowPower]);

  useEffect(() => {
    return () => {
      gasMaps.albedo.dispose();
      gasMaps.bump.dispose();
      ringTex.dispose();
      moon1Maps.albedo.dispose();
      moon1Maps.bump.dispose();
      moon2Maps.albedo.dispose();
      moon2Maps.bump.dispose();
      ringGeo.dispose();
      atmoMat.dispose();
    };
  }, [atmoMat, gasMaps, moon1Maps, moon2Maps, ringGeo, ringTex]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (planetRef.current) planetRef.current.rotation.y = t * 0.04;
    if (moon1Ref.current) moon1Ref.current.rotation.y = t * 0.16;
    if (moon2Ref.current) moon2Ref.current.rotation.y = -t * 0.11;
  });

  return (
    <Float speed={0.5} rotationIntensity={0.015} floatIntensity={0.14}>
      <group position={position} rotation={[0.36, 0.25, -0.22]}>
        <mesh ref={planetRef}>
          <sphereGeometry args={[1.28, 64, 64]} />
          <meshStandardMaterial
            map={gasMaps.albedo}
            bumpMap={gasMaps.bump}
            bumpScale={0.018}
            roughness={0.82}
            metalness={0.04}
          />
        </mesh>

        <mesh scale={1.022} material={atmoMat}>
          <sphereGeometry args={[1.28, 48, 48]} />
        </mesh>

        <mesh geometry={ringGeo} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial
            map={ringTex}
            transparent
            opacity={0.9}
            side={THREE.DoubleSide}
            roughness={0.86}
            depthWrite={false}
          />
        </mesh>

        {/* Cratered Inner Moon */}
        <group ref={moon1Ref} rotation={[0.1, 0, 0.04]}>
          <mesh position={[4.1, 0.15, 0]}>
            <sphereGeometry args={[0.2, 40, 40]} />
            <meshStandardMaterial
              map={moon1Maps.albedo}
              bumpMap={moon1Maps.bump}
              bumpScale={0.045}
              roughness={0.94}
            />
          </mesh>
        </group>

        {/* Distant Icy Outer Moon */}
        <group ref={moon2Ref} rotation={[-0.18, 0.6, 0.1]}>
          <mesh position={[5.1, -0.22, 0]}>
            <sphereGeometry args={[0.13, 32, 32]} />
            <meshStandardMaterial
              map={moon2Maps.albedo}
              bumpMap={moon2Maps.bump}
              bumpScale={0.035}
              roughness={0.88}
            />
          </mesh>
        </group>
      </group>
    </Float>
  );
};

const TerrestrialPlanet = ({
  position,
  lowPower,
}: {
  position: [number, number, number];
  lowPower: boolean;
}) => {
  const earthRef = useRef<THREE.Mesh>(null!);
  const cloudRef = useRef<THREE.Mesh>(null!);
  const moonRef = useRef<THREE.Group>(null!);

  const { maps, moonMaps, atmoMat } = useMemo(() => {
    return {
      maps: createTerrestrialMaps(lowPower),
      moonMaps: createMoonMaps([0.96, 0.96, 0.98], lowPower),
      atmoMat: createAtmosphereMaterial("#60a5fa", 3.5, 0.58),
    };
  }, [lowPower]);

  useEffect(() => {
    return () => {
      maps.albedo.dispose();
      maps.bump.dispose();
      maps.roughness.dispose();
      maps.clouds.dispose();
      maps.nightLights.dispose();
      moonMaps.albedo.dispose();
      moonMaps.bump.dispose();
      atmoMat.dispose();
    };
  }, [atmoMat, maps, moonMaps]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (earthRef.current) earthRef.current.rotation.y = t * 0.035;
    if (cloudRef.current) cloudRef.current.rotation.y = t * 0.05;
    if (moonRef.current) moonRef.current.rotation.y = t * 0.14;
  });

  return (
    <Float speed={0.55} rotationIntensity={0.02} floatIntensity={0.16}>
      <group position={position} rotation={[0.22, -0.35, 0.15]}>
        <mesh ref={earthRef}>
          <sphereGeometry args={[1.05, 64, 64]} />
          <meshStandardMaterial
            map={maps.albedo}
            bumpMap={maps.bump}
            bumpScale={0.045}
            roughnessMap={maps.roughness}
            roughness={1}
            metalness={0.08}
            emissiveMap={maps.nightLights}
            emissive="#fbbf24"
            emissiveIntensity={0.65}
          />
        </mesh>

        <mesh ref={cloudRef} scale={1.016}>
          <sphereGeometry args={[1.05, 48, 48]} />
          <meshStandardMaterial
            map={maps.clouds}
            transparent
            opacity={0.75}
            depthWrite={false}
            roughness={0.92}
          />
        </mesh>

        <mesh scale={1.035} material={atmoMat}>
          <sphereGeometry args={[1.05, 48, 48]} />
        </mesh>

        {/* Orbiting Natural Moon */}
        <group ref={moonRef} rotation={[0.14, 0, -0.06]}>
          <mesh position={[2.45, 0.1, 0]}>
            <sphereGeometry args={[0.22, 36, 36]} />
            <meshStandardMaterial
              map={moonMaps.albedo}
              bumpMap={moonMaps.bump}
              bumpScale={0.04}
              roughness={0.94}
            />
          </mesh>
        </group>
      </group>
    </Float>
  );
};

const DeepAsteroidBelt = ({
  position,
  lowPower,
}: {
  position: [number, number, number];
  lowPower: boolean;
}) => {
  const instancedRef = useRef<THREE.InstancedMesh>(null!);
  const count = lowPower ? 120 : 260;

  const rockData = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.25;
      const radius = 14.5 + Math.random() * 9.5;
      const yOffset = (Math.random() - 0.5) * 1.4;
      const scale = 0.03 + Math.random() * 0.075;
      const rotSpeed = (Math.random() - 0.5) * 0.35;
      return { angle, radius, yOffset, scale, rotSpeed };
    });
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    if (!instancedRef.current) return;
    const t = state.clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const d = rockData[i];
      const a = d.angle + t * 0.012;
      dummy.position.set(Math.cos(a) * d.radius, d.yOffset, Math.sin(a) * d.radius);
      dummy.rotation.set(t * d.rotSpeed, t * d.rotSpeed * 0.7, 0);
      dummy.scale.setScalar(d.scale);
      dummy.updateMatrix();
      instancedRef.current.setMatrixAt(i, dummy.matrix);
    }
    instancedRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={position} rotation={[0.26, 0.08, -0.15]}>
      <instancedMesh ref={instancedRef} args={[undefined, undefined, count]}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#64748b" roughness={0.94} metalness={0.08} />
      </instancedMesh>
    </group>
  );
};

const DeepGalacticDust = ({
  position,
  rotation,
  colors,
  size,
  speed,
  opacity = 0.25,
  sprite,
  lowPower = false,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  colors: [string, string];
  size: number;
  speed: number;
  opacity?: number;
  sprite: THREE.CanvasTexture;
  lowPower?: boolean;
}) => {
  const ref = useRef<THREE.Points>(null!);
  const count = lowPower ? 950 : 2400;

  const { positions, outputColors } = useMemo(() => {
    const branches = 2;
    const spin = 1.35;
    const randomness = 0.7;
    const randomnessPower = 2.4;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const colorInside = new THREE.Color(colors[0]);
    const colorOutside = new THREE.Color(colors[1]);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const radius = Math.random() * size;
      const spinAngle = radius * spin;
      const branchAngle = ((i % branches) / branches) * Math.PI * 2;
      const rx = Math.pow(Math.random(), randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * randomness * radius;
      const ry = Math.pow(Math.random(), randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * randomness * radius;
      const rz = Math.pow(Math.random(), randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * randomness * radius;

      pos[i3] = Math.cos(branchAngle + spinAngle) * radius + rx;
      pos[i3 + 1] = ry * (radius * 0.22);
      pos[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + rz;

      const mixed = colorInside.clone().lerp(colorOutside, radius / size);
      col[i3] = mixed.r;
      col[i3 + 1] = mixed.g;
      col[i3 + 2] = mixed.b;
    }
    return { positions: pos, outputColors: col };
  }, [colors, count, size]);

  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = state.clock.getElapsedTime() * speed;
  });

  return (
    <group position={position} rotation={rotation}>
      <points ref={ref}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={count} array={outputColors} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          size={0.18}
          map={sprite}
          vertexColors
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={opacity}
          sizeAttenuation
        />
      </points>
    </group>
  );
};

// Vast astronomical spacing between objects
const getLayoutPositions = (isMobile: boolean) => ({
  blackhole: (isMobile ? [4.0, 4.4, -20.5] : [9.2, 2.8, -19.5]) as [number, number, number],
  gasgiant: (isMobile ? [-5.5, -5.0, -17.0] : [-12.2, -3.4, -15.5]) as [number, number, number],
  exoearth: (isMobile ? [4.8, -8.2, -25.0] : [11.5, -6.2, -25.5]) as [number, number, number],
  asteroids: [0, -1.2, -19.0] as [number, number, number],
});

const CameraController = ({
  exploreMode,
  isMobile,
  targetId,
}: {
  exploreMode: boolean;
  isMobile: boolean;
  targetId: SpaceTargetId;
}) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null!);
  const scrollRatio = useRef(0);
  const animatingTarget = useRef(false);
  const desiredCam = useRef(new THREE.Vector3());
  const desiredLook = useRef(new THREE.Vector3());

  const presets: Record<SpaceTargetId, CameraPreset> = useMemo(() => {
    const pos = getLayoutPositions(isMobile);
    return {
      overview: {
        cam: [0, 1.0, isMobile ? 16.0 : 12.2],
        lookAt: [0, -0.6, -18.5],
      },
      blackhole: {
        cam: [pos.blackhole[0] + 0.5, pos.blackhole[1] + 2.6, pos.blackhole[2] + (isMobile ? 15.5 : 12.5)],
        lookAt: pos.blackhole,
      },
      gasgiant: {
        cam: [pos.gasgiant[0] + 2.4, pos.gasgiant[1] + 1.5, pos.gasgiant[2] + (isMobile ? 7.6 : 5.8)],
        lookAt: pos.gasgiant,
      },
      exoearth: {
        cam: [pos.exoearth[0] - 1.6, pos.exoearth[1] + 0.9, pos.exoearth[2] + (isMobile ? 5.2 : 4.0)],
        lookAt: pos.exoearth,
      },
      asteroids: {
        cam: [0, 9.5, 4.5],
        lookAt: pos.asteroids,
      },
    };
  }, [isMobile]);

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollRatio.current = Math.min(1, window.scrollY / maxScroll);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!exploreMode) return;
    const preset = presets[targetId];
    desiredCam.current.set(...preset.cam);
    desiredLook.current.set(...preset.lookAt);
    animatingTarget.current = true;
  }, [exploreMode, presets, targetId]);

  useFrame((state) => {
    if (!exploreMode) {
      const t = state.clock.getElapsedTime();
      const targetX = Math.sin(t * 0.06) * 0.35 + state.pointer.x * 0.3;
      const targetY = Math.cos(t * 0.05) * 0.2 - scrollRatio.current * 1.4 + state.pointer.y * 0.22;
      const targetZ = (isMobile ? 14.2 : 11.4) - scrollRatio.current * 1.2;

      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.025);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.025);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.025);
      camera.lookAt(0, -scrollRatio.current * 0.5, -18.5);
      return;
    }

    if (animatingTarget.current && controlsRef.current) {
      camera.position.lerp(desiredCam.current, 0.055);
      controlsRef.current.target.lerp(desiredLook.current, 0.055);
      controlsRef.current.update();

      if (
        camera.position.distanceTo(desiredCam.current) < 0.1 &&
        controlsRef.current.target.distanceTo(desiredLook.current) < 0.1
      ) {
        animatingTarget.current = false;
      }
    }
  });

  if (!exploreMode) return null;

  return (
    <OrbitControls
      ref={controlsRef}
      enableZoom
      enablePan
      enableDamping
      dampingFactor={0.055}
      minDistance={2.2}
      maxDistance={46}
      onStart={() => {
        animatingTarget.current = false;
      }}
    />
  );
};

class SpaceErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  public state = { failed: false };
  public static getDerivedStateFromError() {
    return { failed: true };
  }
  public render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

export const SpaceUniverse = ({
  exploreMode,
  targetId = "overview",
}: {
  exploreMode: boolean;
  targetId?: SpaceTargetId;
}) => {
  const caps = useMemo(() => getDeviceCapabilities(), []);
  const [isMobile, setIsMobile] = useState(caps.isMobile);
  const [contextLost, setContextLost] = useState(false);
  const lowPower = caps.isLowPowerMobile || isMobile;

  const spriteTex = useMemo(() => createSpriteTexture(), []);

  useEffect(() => () => spriteTex.dispose(), [spriteTex]);

  useEffect(() => {
    const checkViewport = () => setIsMobile(window.innerWidth < 768);
    checkViewport();
    window.addEventListener("resize", checkViewport);
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  const layout = useMemo(() => getLayoutPositions(isMobile), [isMobile]);

  if (!caps.supportsWebGL || contextLost) {
    return (
      <div
        className="fixed inset-0 w-full h-dvh-safe z-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 75% 22%, rgba(56, 189, 248, 0.14) 0%, rgba(15, 23, 42, 0.5) 40%, #03050a 85%)",
        }}
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      className={`fixed inset-0 w-full h-dvh-safe bg-[#03050a] ${
        exploreMode ? "z-30 pointer-events-auto cursor-grab active:cursor-grabbing touch-none" : "z-0 pointer-events-none"
      }`}
    >
      <SpaceErrorBoundary>
        <Canvas
          dpr={caps.isIOS ? [1, 1.2] : lowPower ? [1, 1.25] : [1, 1.5]}
          gl={{
            antialias: !caps.isLowPowerMobile,
            stencil: false,
            alpha: false,
            failIfMajorPerformanceCaveat: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
            powerPreference: caps.isIOS ? "default" : "high-performance",
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (ev) => {
              ev.preventDefault();
              setContextLost(true);
            });
            gl.domElement.addEventListener("webglcontextrestored", () => {
              setContextLost(false);
            });
          }}
        >
          <PerspectiveCamera makeDefault position={[0, 0.4, isMobile ? 14.2 : 11.4]} fov={isMobile ? 56 : 46} />
          <color attach="background" args={["#03050a"]} />

          {/* Astronomical Sunlight + Cool Galactic Rim Fill */}
          <ambientLight intensity={0.14} />
          <directionalLight position={[18, 12, 12]} intensity={3.0} color="#fff7ed" />
          <directionalLight position={[-15, -6, -12]} intensity={0.35} color="#7dd3fc" />

          <Stars
            radius={320}
            depth={160}
            count={lowPower ? 1400 : 3600}
            factor={3.2}
            saturation={0.22}
            fade
            speed={caps.prefersReducedMotion ? 0 : 0.12}
          />

          {/* Wide Sweeping GLSL Ray-Bent Gargantua Black Hole */}
          <GargantuaBlackHole position={layout.blackhole} />

          {/* Distant Ringed Gas Giant + 2 Bump-Mapped Moons */}
          <RingedGasGiant position={layout.gasgiant} lowPower={lowPower} />

          {/* Distant Terrestrial Exo-Earth + Specular Oceans, Clouds & Subtle Night Lights */}
          <TerrestrialPlanet position={layout.exoearth} lowPower={lowPower} />

          {/* Wide Orbital Asteroid Belt */}
          <DeepAsteroidBelt position={layout.asteroids} lowPower={lowPower} />

          {/* Deep Milky Way Galactic Dust Clouds */}
          <Float speed={caps.prefersReducedMotion ? 0 : 0.45} rotationIntensity={0.04} floatIntensity={0.18}>
            <DeepGalacticDust
              position={[-18, 9, -42]}
              rotation={[-0.35, 0.25, -0.2]}
              colors={["#94a3b8", "#0f172a"]}
              size={14}
              speed={caps.prefersReducedMotion ? 0 : -0.008}
              opacity={0.26}
              sprite={spriteTex}
              lowPower={lowPower}
            />
            <DeepGalacticDust
              position={[19, -10, -46]}
              rotation={[0.45, -0.2, 0.25]}
              colors={["#7dd3fc", "#0c1524"]}
              size={15}
              speed={caps.prefersReducedMotion ? 0 : 0.01}
              opacity={0.22}
              sprite={spriteTex}
              lowPower={lowPower}
            />
          </Float>

          <fog attach="fog" args={["#03050a", 38, 125]} />

          <CameraController exploreMode={exploreMode} isMobile={isMobile} targetId={targetId} />
        </Canvas>
      </SpaceErrorBoundary>

      {!exploreMode && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(3, 5, 10, 0.06) 0%, rgba(3, 5, 10, 0.56) 100%)",
          }}
        />
      )}
    </div>
  );
};
