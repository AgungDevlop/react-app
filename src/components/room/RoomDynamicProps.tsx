import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * 3D Morning Breakfast Prop on the Desk:
 * White ceramic plate with steamed white rice (nasi putih), 2 halved boiled eggs (telur rebus), and water glass.
 */
export const BreakfastMealProp = ({ visible }: { visible: boolean }) => {
  // Organic clustered rice grains mound
  const ricePuffs = useMemo(
    () => [
      { pos: [-0.015, 0.022, 0.01], r: 0.036 },
      { pos: [-0.035, 0.019, -0.012], r: 0.028 },
      { pos: [-0.01, 0.018, -0.022], r: 0.029 },
      { pos: [-0.038, 0.017, 0.018], r: 0.025 },
      { pos: [-0.002, 0.028, 0.002], r: 0.026 },
      { pos: [-0.024, 0.029, -0.004], r: 0.024 },
      { pos: [-0.018, 0.019, 0.032], r: 0.022 },
    ],
    []
  );

  if (!visible) return null;

  return (
    <group position={[-1.13, 0.764, -0.78]}>
      {/* Glossy White Ceramic Plate */}
      <mesh position={[0, 0.006, 0]}>
        <cylinderGeometry args={[0.115, 0.088, 0.012, 24]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.18} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.0125, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.072, 0.112, 24]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.22} />
      </mesh>

      {/* Steamed White Rice Mound (Nasi Putih) */}
      {ricePuffs.map((p, idx) => (
        <mesh key={idx} position={p.pos as [number, number, number]} scale={[1.15, 0.72, 1.15]}>
          <sphereGeometry args={[p.r, 12, 10]} />
          <meshStandardMaterial color="#FCFBF7" roughness={0.86} />
        </mesh>
      ))}

      {/* Two Halved Boiled Eggs (Telur Rebus: White + Rich Golden Yolk!) */}
      {[
        { pos: [0.045, 0.018, -0.026] as [number, number, number], rotY: 0.35 },
        { pos: [0.048, 0.018, 0.032] as [number, number, number], rotY: -0.4 },
      ].map((egg, idx) => (
        <group key={idx} position={egg.pos} rotation={[0, egg.rotY, 0]}>
          {/* Smooth oval egg white half */}
          <mesh scale={[1.28, 0.52, 0.92]}>
            <sphereGeometry args={[0.024, 14, 12]} />
            <meshStandardMaterial color="#FAF8F2" roughness={0.32} />
          </mesh>
          {/* Bright golden-orange boiled egg yolk dome */}
          <mesh position={[0.003, 0.009, 0]} scale={[1.05, 0.65, 1.0]}>
            <sphereGeometry args={[0.0125, 12, 10]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.55} />
          </mesh>
        </group>
      ))}

      {/* Subtle pinch of crispy shallots / soy accent */}
      <mesh position={[-0.018, 0.041, 0.004]}>
        <cylinderGeometry args={[0.014, 0.018, 0.004, 10]} />
        <meshStandardMaterial color="#92400E" roughness={0.75} />
      </mesh>

      {/* Clear Drinking Water Glass beside plate */}
      <group position={[0.02, 0.052, 0.165]}>
        <mesh>
          <cylinderGeometry args={[0.032, 0.026, 0.102, 18]} />
          <meshStandardMaterial
            color="#DBEAFE"
            transparent
            opacity={0.42}
            roughness={0.08}
            metalness={0.12}
          />
        </mesh>
        {/* Water level inside glass */}
        <mesh position={[0, -0.012, 0]}>
          <cylinderGeometry args={[0.028, 0.024, 0.072, 16]} />
          <meshStandardMaterial
            color="#93C5FD"
            transparent
            opacity={0.48}
            roughness={0.1}
          />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Festive 22 September Birthday Props:
 * 3D Cake with glowing flickering candles on the desk + tasteful North-wall birthday banner.
 */
export const BirthdayRoomProps = ({ visible }: { visible: boolean }) => {
  const flame1Ref = useRef<THREE.Mesh>(null);
  const flame2Ref = useRef<THREE.Mesh>(null);
  const flame3Ref = useRef<THREE.Mesh>(null);

  const bannerTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 500, 84);
    ctx.fillStyle = "#FDE68A";
    ctx.font = "700 28px Geist, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HAPPY BIRTHDAY AGUNG · 22 SEP", 256, 48);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useFrame(({ clock }) => {
    if (!visible) return;
    const t = clock.getElapsedTime();
    [flame1Ref, flame2Ref, flame3Ref].forEach((ref, i) => {
      if (!ref.current) return;
      const flicker = 0.88 + Math.sin(t * 14 + i * 2.1) * 0.16;
      ref.current.scale.set(1, flicker, 1);
    });
  });

  if (!visible) return null;

  return (
    <group>
      {/* 3D Birthday Cake placed cleanly on the front-right corner of the desk */}
      <group position={[-1.14, 0.764, -0.18]}>
        {/* Cake Plate */}
        <mesh position={[0, 0.005, 0]}>
          <cylinderGeometry args={[0.105, 0.09, 0.01, 20]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.25} />
        </mesh>
        {/* Bottom Chocolate Cake Tier */}
        <mesh position={[0, 0.044, 0]}>
          <cylinderGeometry args={[0.082, 0.084, 0.068, 22]} />
          <meshStandardMaterial color="#451A03" roughness={0.72} />
        </mesh>
        {/* Cream Frosting Top Cap */}
        <mesh position={[0, 0.082, 0]}>
          <cylinderGeometry args={[0.084, 0.082, 0.016, 22]} />
          <meshStandardMaterial color="#FEF3C7" roughness={0.45} />
        </mesh>
        {/* 3 Birthday Candles with Flickering Flames */}
        {[
          { x: -0.028, z: 0.01, col: "#38BDF8", ref: flame1Ref },
          { x: 0.0, z: -0.022, col: "#FB7185", ref: flame2Ref },
          { x: 0.028, z: 0.012, col: "#FBBF24", ref: flame3Ref },
        ].map((c, idx) => (
          <group key={idx} position={[c.x, 0.09, c.z]}>
            <mesh position={[0, 0.025, 0]}>
              <cylinderGeometry args={[0.0055, 0.0055, 0.05, 10]} />
              <meshStandardMaterial color={c.col} roughness={0.4} />
            </mesh>
            <mesh ref={c.ref} position={[0, 0.058, 0]}>
              <coneGeometry args={[0.008, 0.022, 8]} />
              <meshBasicMaterial color="#FDE047" />
            </mesh>
          </group>
        ))}
      </group>

      {/* Clean Framed Wall Birthday Banner on upper North wall */}
      <mesh position={[0.05, 2.38, -1.835]}>
        <planeGeometry args={[1.15, 0.21]} />
        <meshStandardMaterial map={bannerTexture} roughness={0.4} />
      </mesh>
    </group>
  );
};
