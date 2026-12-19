import { ReactNode, useMemo } from "react";
import * as THREE from "three";

interface HexShelfProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
  depth?: number;
  thickness?: number;
  color?: string;
  children?: ReactNode;
}

/**
 * Lightweight hollow 3D wooden hexagonal floating shelf built from 6 mitered walls.
 */
export const HexShelf = ({
  position,
  rotation = [0, 0, 0],
  radius = 0.145,
  depth = 0.095,
  thickness = 0.014,
  color = "#EFECE6",
  children,
}: HexShelfProps) => {
  const apothem = radius * 0.8660254;
  const sideLen = radius * 1.03;

  const sides = useMemo(() => {
    return Array.from({ length: 6 }, (_, k) => {
      const theta = (k * Math.PI) / 3 + Math.PI / 6;
      return {
        x: Math.cos(theta) * apothem,
        y: Math.sin(theta) * apothem,
        rotZ: theta - Math.PI / 2,
      };
    });
  }, [apothem]);

  const innerFloorY = -apothem + thickness * 0.5;

  return (
    <group position={position} rotation={rotation}>
      {sides.map((s, idx) => (
        <mesh
          key={idx}
          position={[s.x, s.y, depth / 2]}
          rotation={[0, 0, s.rotZ]}
        >
          <boxGeometry args={[sideLen, thickness, depth]} />
          <meshStandardMaterial color={color} roughness={0.55} metalness={0.04} />
        </mesh>
      ))}
      {children && <group position={[0, innerFloorY, depth * 0.48]}>{children}</group>}
    </group>
  );
};

interface SolidHexTileProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
  depth?: number;
  color?: string;
}

export const SolidHexTile = ({
  position,
  rotation = [0, 0, 0],
  radius = 0.125,
  depth = 0.018,
  color = "#1A1D24",
}: SolidHexTileProps) => {
  const geometry = useMemo(() => {
    const geo = new THREE.CylinderGeometry(radius, radius, depth, 6);
    geo.rotateX(Math.PI / 2);
    geo.rotateZ(Math.PI / 6);
    return geo;
  }, [radius, depth]);

  return (
    <mesh position={position} rotation={rotation} geometry={geometry}>
      <meshStandardMaterial color={color} roughness={0.82} metalness={0.08} />
    </mesh>
  );
};
