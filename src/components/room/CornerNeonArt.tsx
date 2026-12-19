import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AppLang } from "../../context/LanguageContext";
import { createNeonWallWashTexture } from "./avatarTextures";
import type { HoverInfo } from "./types";

interface CornerNeonArtProps {
  lang: AppLang;
  neonOn: boolean;
  neonColor: string;
  neonRainbow: boolean;
  neonIntensity: number;
  onNeonClick: () => void;
  onHoverChange: (info: HoverInfo | null) => void;
}

const OFF_CORE = new THREE.Color("#454852");
const WHITE_HOT = new THREE.Color("#FFFFFF");

/**
 * Builds a smooth filleted CurvePath with rounded Bezier corners — looks like authentic hand-bent silicone LED Neon Flex!
 */
function buildRoundedNeonCurve(
  pts: [number, number, number][],
  filletRadius = 0.032
): THREE.CurvePath<THREE.Vector3> {
  const vectors = pts.map((p) => new THREE.Vector3(...p));
  const path = new THREE.CurvePath<THREE.Vector3>();
  if (vectors.length < 2) return path;

  let prevEnd = vectors[0].clone();

  for (let i = 1; i < vectors.length - 1; i++) {
    const a = vectors[i - 1];
    const b = vectors[i];
    const c = vectors[i + 1];

    const vBA = a.clone().sub(b);
    const vBC = c.clone().sub(b);
    const lenBA = vBA.length();
    const lenBC = vBC.length();
    const r = Math.min(filletRadius, lenBA * 0.42, lenBC * 0.42);

    const pStart = b.clone().add(vBA.normalize().multiplyScalar(r));
    const pEnd = b.clone().add(vBC.normalize().multiplyScalar(r));

    if (prevEnd.distanceTo(pStart) > 0.001) {
      path.add(new THREE.LineCurve3(prevEnd, pStart));
    }
    path.add(new THREE.QuadraticBezierCurve3(pStart, b, pEnd));
    prevEnd = pEnd;
  }

  const last = vectors[vectors.length - 1];
  if (prevEnd.distanceTo(last) > 0.001) {
    path.add(new THREE.LineCurve3(prevEnd, last));
  }
  return path;
}

/**
 * Redesigned studio-grade Corner LED Neon Flex Sign:
 * - Smooth filleted silicone neon bends (no jagged broken corners!)
 * - Dark acrylic backing channel for crisp architectural contrast
 * - White-hot luminous LED core + velvety Gaussian wall-wash glow planes
 */
export const CornerNeonArt = ({
  lang,
  neonOn,
  neonColor,
  neonRainbow,
  neonIntensity,
  onNeonClick,
  onHoverChange,
}: CornerNeonArtProps) => {
  const westCoreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const northCoreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const westWashMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const northWashMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const lightCornerRef = useRef<THREE.PointLight>(null);

  const wallWashTex = useMemo(() => createNeonWallWashTexture(), []);

  const { westTube, westBacking, northTube, northBacking } = useMemo(() => {
    // Sleek balanced West Wall Heartbeat / Pulse Waveform
    const westPoints: [number, number, number][] = [
      [-1.724, 1.58, -0.34],
      [-1.724, 1.58, -0.72],
      [-1.724, 1.71, -0.80],
      [-1.724, 1.52, -0.87],
      [-1.724, 2.02, -0.96],
      [-1.724, 1.46, -1.06],
      [-1.724, 1.66, -1.15],
      [-1.724, 1.58, -1.24],
      [-1.724, 1.58, -1.40],
      [-1.724, 1.78, -1.50],
      [-1.724, 1.50, -1.60],
      [-1.724, 1.58, -1.70],
      [-1.724, 1.58, -1.80],
    ];

    // Refined North Wall Cat-Ears Geometric Neon Frame
    const northPoints: [number, number, number][] = [
      [-1.68, 1.46, -1.824],
      [-1.68, 1.68, -1.824],
      [-1.50, 1.96, -1.824],
      [-1.35, 1.76, -1.824],
      [-0.97, 1.76, -1.824],
      [-0.82, 1.96, -1.824],
      [-0.68, 1.68, -1.824],
      [-0.68, 1.46, -1.824],
      [-1.68, 1.46, -1.824],
    ];

    const westCurve = buildRoundedNeonCurve(westPoints, 0.026);
    const northCurve = buildRoundedNeonCurve(northPoints, 0.036);

    return {
      westTube: new THREE.TubeGeometry(westCurve, 128, 0.0072, 10, false),
      westBacking: new THREE.TubeGeometry(westCurve, 96, 0.0105, 8, false),
      northTube: new THREE.TubeGeometry(northCurve, 128, 0.0076, 10, false),
      northBacking: new THREE.TubeGeometry(northCurve, 96, 0.011, 8, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      wallWashTex.dispose();
      westTube.dispose();
      westBacking.dispose();
      northTube.dispose();
      northBacking.dispose();
    };
  }, [wallWashTex, westTube, westBacking, northTube, northBacking]);

  const baseColor = useMemo(() => new THREE.Color(), []);
  const secondaryColor = useMemo(() => new THREE.Color(), []);
  const hotCoreWest = useMemo(() => new THREE.Color(), []);
  const hotCoreNorth = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (neonRainbow) {
      const h1 = (t * 0.12) % 1;
      const h2 = (h1 + 0.09) % 1;
      baseColor.setHSL(h1, 0.94, 0.54);
      secondaryColor.setHSL(h2, 0.94, 0.58);
    } else {
      baseColor.set(neonColor);
      secondaryColor.copy(baseColor).offsetHSL(0.03, -0.02, 0.06);
    }

    // Authentic white-hot LED inner core (blended smoothly toward white!)
    hotCoreWest.copy(baseColor).lerp(WHITE_HOT, 0.44);
    hotCoreNorth.copy(secondaryColor).lerp(WHITE_HOT, 0.44);

    const pulse = neonOn ? 0.97 + Math.sin(t * 2.0) * 0.03 : 0;
    const emissivePower = neonOn ? 2.65 * neonIntensity * pulse : 0;

    if (westCoreMatRef.current) {
      westCoreMatRef.current.color.copy(neonOn ? hotCoreWest : OFF_CORE);
      westCoreMatRef.current.emissive.copy(baseColor);
      westCoreMatRef.current.emissiveIntensity = emissivePower;
    }

    if (northCoreMatRef.current) {
      northCoreMatRef.current.color.copy(neonOn ? hotCoreNorth : OFF_CORE);
      northCoreMatRef.current.emissive.copy(secondaryColor);
      northCoreMatRef.current.emissiveIntensity = emissivePower * 1.05;
    }

    const washOpacity = neonOn ? Math.min(0.48, 0.24 * neonIntensity * pulse) : 0;
    if (westWashMatRef.current) {
      westWashMatRef.current.color.copy(baseColor);
      westWashMatRef.current.opacity = washOpacity;
    }
    if (northWashMatRef.current) {
      northWashMatRef.current.color.copy(secondaryColor);
      northWashMatRef.current.opacity = washOpacity * 1.08;
    }

    if (lightCornerRef.current) {
      lightCornerRef.current.color.copy(baseColor);
      lightCornerRef.current.intensity = neonOn ? 2.4 * neonIntensity * pulse : 0;
    }
  });

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onNeonClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onHoverChange({
          id: "neon",
          title: lang === "en" ? "Wall Neon Light" : "Lampu Neon Dinding",
          hint:
            lang === "en"
              ? neonOn
                ? "Click to turn off neon"
                : "Click to turn on neon"
              : neonOn
              ? "Klik untuk mematikan lampu neon"
              : "Klik untuk menyalakan lampu neon",
        });
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
        onHoverChange(null);
      }}
    >
      {/* Sleek Dark Acrylic Backing Channels flush behind LED tubes */}
      <mesh geometry={westBacking} position={[-0.005, 0, 0]}>
        <meshStandardMaterial color="#171920" roughness={0.5} metalness={0.25} />
      </mesh>
      <mesh geometry={northBacking} position={[0, 0, -0.005]}>
        <meshStandardMaterial color="#171920" roughness={0.5} metalness={0.25} />
      </mesh>

      {/* Luminous Rounded Silicone Neon Flex Core */}
      <mesh geometry={westTube}>
        <meshStandardMaterial
          ref={westCoreMatRef}
          color={neonColor}
          emissive={neonColor}
          emissiveIntensity={2.8}
          roughness={0.18}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={northTube}>
        <meshStandardMaterial
          ref={northCoreMatRef}
          color={neonColor}
          emissive={neonColor}
          emissiveIntensity={2.9}
          roughness={0.18}
          toneMapped={false}
        />
      </mesh>

      {/* Velvety Soft Wall-Wash Ambient Glow Planes on Plaster Wall */}
      <mesh position={[-1.742, 1.68, -1.08]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.65, 0.92]} />
        <meshBasicMaterial
          ref={westWashMatRef}
          map={wallWashTex}
          color={neonColor}
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[-1.18, 1.69, -1.842]}>
        <planeGeometry args={[1.38, 0.88]} />
        <meshBasicMaterial
          ref={northWashMatRef}
          map={wallWashTex}
          color={neonColor}
          transparent
          opacity={0.3}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Clean invisible click targets */}
      <mesh position={[-1.70, 1.70, -1.08]} visible={false}>
        <boxGeometry args={[0.08, 0.65, 1.48]} />
        <meshBasicMaterial />
      </mesh>
      <mesh position={[-1.18, 1.70, -1.80]} visible={false}>
        <boxGeometry args={[1.08, 0.62, 0.08]} />
        <meshBasicMaterial />
      </mesh>

      {/* Single soft corner neon bounce light */}
      <pointLight
        ref={lightCornerRef}
        position={[-1.24, 1.72, -1.32]}
        distance={3.8}
        decay={1.9}
        intensity={2.4}
        color={neonColor}
      />
    </group>
  );
};
