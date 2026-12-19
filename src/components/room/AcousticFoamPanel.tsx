import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

interface AcousticFoamPanelProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  width: number;
  height: number;
  cellSize?: number;
  pyramidDepth?: number;
}

const SHARED_FOAM_MATERIAL = new THREE.MeshStandardMaterial({
  color: "#1b1d22",
  roughness: 0.92,
  metalness: 0.04,
});

/**
 * High-performance 3D pyramid acoustic foam panel rendered in a single InstancedMesh draw call.
 * Uses optimized pyramid density and shared material without expensive shadow-map casting for silky 60 FPS.
 */
export const AcousticFoamPanel = ({
  position,
  rotation = [0, 0, 0],
  width,
  height,
  cellSize = 0.088,
  pyramidDepth = 0.036,
}: AcousticFoamPanelProps) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const { cols, rows, count } = useMemo(() => {
    const c = Math.max(1, Math.floor(width / cellSize));
    const r = Math.max(1, Math.floor(height / cellSize));
    return { cols: c, rows: r, count: c * r };
  }, [width, height, cellSize]);

  const pyramidGeometry = useMemo(() => {
    const actualCellW = width / cols;
    const actualCellH = height / rows;
    const avgCell = (actualCellW + actualCellH) * 0.5;
    const radius = (avgCell / Math.SQRT2) * 1.03;
    const geo = new THREE.ConeGeometry(radius, pyramidDepth, 4, 1);
    geo.rotateY(Math.PI / 4);
    geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, [width, height, cols, rows, pyramidDepth]);

  useLayoutEffect(() => {
    const instanced = meshRef.current;
    if (!instanced) return;

    const dummy = new THREE.Object3D();
    const stepX = width / cols;
    const stepY = height / rows;
    const startX = -width / 2 + stepX / 2;
    const startY = -height / 2 + stepY / 2;
    const avgStep = (stepX + stepY) * 0.5;

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        dummy.position.set(startX + c * stepX, startY + r * stepY, 0.01 + pyramidDepth / 2);
        dummy.scale.set(stepX / avgStep, stepY / avgStep, 1);
        dummy.updateMatrix();
        instanced.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
    instanced.instanceMatrix.needsUpdate = true;
    instanced.computeBoundingSphere();
  }, [cols, rows, width, height, pyramidDepth]);

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0.005]} material={SHARED_FOAM_MATERIAL}>
        <boxGeometry args={[width, height, 0.012]} />
      </mesh>
      <instancedMesh
        ref={meshRef}
        args={[pyramidGeometry, SHARED_FOAM_MATERIAL, count]}
      />
    </group>
  );
};
