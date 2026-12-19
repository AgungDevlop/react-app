import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, RoundedBox } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import type { AppLang } from "../../context/LanguageContext";
import { AcousticFoamPanel } from "./AcousticFoamPanel";
import { AgungAvatar3D } from "./AgungAvatar3D";
import { CornerNeonArt } from "./CornerNeonArt";
import { DeskAndChair, type PcPowerState } from "./DeskAndChair";
import { HexShelf, SolidHexTile } from "./HexShelf";
import { BirthdayRoomProps, BreakfastMealProp } from "./RoomDynamicProps";
import { createContactShadowTexture, createRoomTexturePack } from "./textures";
import type { AvatarExpression } from "./avatarTextures";
import type {
  CharacterActivity,
  HoverInfo,
  RestingActivity,
  RoomLightingState,
  RoomViewMode,
} from "./types";

interface RoomSceneProps {
  lang: AppLang;
  viewMode: RoomViewMode;
  lighting: RoomLightingState;
  witaTimeLabel: string;
  lofiPlaying: boolean;
  pcPowerState: PcPowerState;
  hideInlineScreen?: boolean;
  doorOpen: boolean;
  doorActionSeq: number;
  wearingEarphones: boolean;
  chairSpinAngle: number;
  characterActivity: CharacterActivity;
  targetActivity: RestingActivity;
  expression: AvatarExpression;
  isBirthday: boolean;
  isSpeaking: boolean;
  speechText: string | null;
  showCharacterActions: boolean;
  onDisturbAvatar: () => void;
  onFlipWallSwitch: () => void;
  onDoorOpenForFetch: () => void;
  onDoorCloseAfterFetch: () => void;
  onPutOnEarphones: () => void;
  onTransitionComplete: () => void;
  onCommandActivity: (next: RestingActivity) => void;
  onSpinChair: () => void;
  onCyclePcRgb: () => void;
  onDoorToggle: (isOpen: boolean) => void;
  onMusicStarted?: (youtubeId: string, title: string) => void;
  onSitAndPlayPC: () => void;
  onStandUp: () => void;
  onInspectPhoto: () => void;
  onInspectAchievements: () => void;
  onSelectBedView: () => void;
  onLightingChange: (next: RoomLightingState) => void;
  onToggleDeskLamp: () => void;
  onToggleRoomLight: () => void;
  onToggleNeon: () => void;
  onToggleLofi: () => void;
  onPingPhone: () => void;
  onCycleTime: () => void;
  onWaterPlant: () => void;
  onHoverChange: (info: HoverInfo | null) => void;
}

interface CameraPreset {
  pos: [number, number, number];
  target: [number, number, number];
  minDist: number;
  maxDist: number;
  maxPolar: number;
}

function getResponsivePresets(isMobile: boolean): Record<RoomViewMode, CameraPreset> {
  return {
    // Generous full-room free-roam preset: orbit 360°, pan anywhere, zoom from close-up to opposite corner!
    inside: {
      pos: isMobile ? [1.06, 1.5, 1.18] : [1.08, 1.48, 1.16],
      target: [-0.08, 1.18, -0.15],
      minDist: 0.28,
      maxDist: 2.85,
      maxPolar: Math.PI * 0.85,
    },
    chair: {
      pos: isMobile ? [-0.62, 1.08, -0.75] : [-0.88, 1.075, -0.76],
      target: [-1.485, 1.064, -0.78],
      minDist: 0.42,
      maxDist: 1.05,
      maxPolar: Math.PI * 0.58,
    },
    // Smooth framing for Photo wall with full unrestricted free-roam range once user moves!
    photo: {
      pos: [-0.96, 1.92, -0.68],
      target: [-1.02, 1.94, -1.42],
      minDist: 0.28,
      maxDist: 2.85,
      maxPolar: Math.PI * 0.85,
    },
    // Smooth framing for Bed & Trophy wall with full unrestricted interior exploration!
    bed: {
      pos: [-0.36, 1.44, 0.46],
      target: [0.62, 1.16, -0.52],
      minDist: 0.28,
      maxDist: 2.85,
      maxPolar: Math.PI * 0.85,
    },
  };
}

const PottedGreenPlant = ({
  lang,
  onWaterPlant,
  onHoverChange,
}: {
  lang: AppLang;
  onWaterPlant: () => void;
  onHoverChange: (info: HoverInfo | null) => void;
}) => {
  const foliageRef = useRef<THREE.Group>(null);
  const bounceRef = useRef(0);

  const leafAngles = useMemo(
    () => [
      { rotY: 0, tilt: 0.45, h: 0.11, w: 0.032 },
      { rotY: 0.9, tilt: 0.52, h: 0.125, w: 0.034 },
      { rotY: 1.8, tilt: 0.42, h: 0.115, w: 0.03 },
      { rotY: 2.7, tilt: 0.56, h: 0.12, w: 0.035 },
      { rotY: 3.6, tilt: 0.46, h: 0.105, w: 0.03 },
      { rotY: 4.5, tilt: 0.54, h: 0.13, w: 0.036 },
      { rotY: 5.4, tilt: 0.44, h: 0.11, w: 0.032 },
      { rotY: 0.45, tilt: 0.22, h: 0.13, w: 0.028 },
      { rotY: 2.25, tilt: 0.25, h: 0.135, w: 0.028 },
      { rotY: 4.1, tilt: 0.22, h: 0.125, w: 0.028 },
    ],
    []
  );

  useFrame((_, delta) => {
    if (bounceRef.current > 0.001 && foliageRef.current) {
      bounceRef.current = Math.max(0, bounceRef.current - delta * 2.4);
      const s = 1 + Math.sin(bounceRef.current * Math.PI * 3) * 0.16 * bounceRef.current;
      foliageRef.current.scale.set(s, 1 + 0.18 * bounceRef.current, s);
    } else if (foliageRef.current) {
      foliageRef.current.scale.set(1, 1, 1);
    }
  });

  return (
    <group
      onClick={(e) => {
        if (e.delta > 10) return;
        e.stopPropagation();
        bounceRef.current = 1.0;
        onWaterPlant();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onHoverChange({
          id: "potted-plant",
          title: lang === "en" ? "Potted Plant" : "Tanaman Hias",
          hint: lang === "en" ? "Click to water plant" : "Klik untuk menyiram tanaman",
        });
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
        onHoverChange(null);
      }}
    >
      <mesh position={[0, 0.036, 0]}>
        <cylinderGeometry args={[0.044, 0.032, 0.072, 14]} />
        <meshStandardMaterial color="#e8e6e0" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.068, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.008, 12]} />
        <meshStandardMaterial color="#3b2b1f" roughness={0.95} />
      </mesh>
      <group ref={foliageRef} position={[0, 0.072, 0]}>
        {leafAngles.map((leaf, i) => (
          <group key={i} rotation={[0, leaf.rotY, 0]}>
            <mesh position={[0, leaf.h * 0.48, leaf.tilt * 0.045]} rotation={[leaf.tilt, 0, 0]}>
              <coneGeometry args={[leaf.w * 0.55, leaf.h, 4]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#2E7D32" : "#3E9142"} roughness={0.62} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

const GoldTrophy = () => {
  const cupGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.034, 0.0),
      new THREE.Vector2(0.03, 0.015),
      new THREE.Vector2(0.012, 0.035),
      new THREE.Vector2(0.01, 0.088),
      new THREE.Vector2(0.024, 0.11),
      new THREE.Vector2(0.048, 0.155),
      new THREE.Vector2(0.056, 0.215),
      new THREE.Vector2(0.048, 0.215),
      new THREE.Vector2(0.04, 0.155),
      new THREE.Vector2(0.012, 0.115),
      new THREE.Vector2(0.0, 0.112),
    ];
    return new THREE.LatheGeometry(pts, 20);
  }, []);

  useEffect(() => {
    return () => cupGeometry.dispose();
  }, [cupGeometry]);

  return (
    <group>
      <mesh position={[0, 0.024, 0]}>
        <boxGeometry args={[0.084, 0.048, 0.084]} />
        <meshStandardMaterial color="#1b1c20" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.024, 0.043]}>
        <planeGeometry args={[0.056, 0.024]} />
        <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.048, 0]} geometry={cupGeometry}>
        <meshStandardMaterial color="#F5C33B" metalness={0.92} roughness={0.18} />
      </mesh>
      {[-1, 1].map((dir) => (
        <mesh key={dir} position={[dir * 0.052, 0.205, 0]} rotation={[0, 0, dir * -0.25]}>
          <torusGeometry args={[0.026, 0.0055, 8, 16, Math.PI * 1.15]} />
          <meshStandardMaterial color="#F5C33B" metalness={0.92} roughness={0.18} />
        </mesh>
      ))}
    </group>
  );
};

const InteractiveBedroomDoor = ({
  lang,
  isOpen,
  actionSeq,
  woodAlbedo,
  woodBump,
  onDoorToggle,
  onHoverChange,
}: {
  lang: AppLang;
  isOpen: boolean;
  actionSeq: number;
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  onDoorToggle: (nextOpen: boolean) => void;
  onHoverChange: (info: HoverInfo | null) => void;
}) => {
  const doorPivotRef = useRef<THREE.Group>(null);
  const handleLeverRef = useRef<THREE.Group>(null);
  const hallwayLightRef = useRef<THREE.PointLight>(null);
  const handleAnimRef = useRef(0);
  const prevSeqRef = useRef(actionSeq);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (prevSeqRef.current !== actionSeq) {
      prevSeqRef.current = actionSeq;
      handleAnimRef.current = 1.0; // Trigger crisp downward handle press animation!
    }

    if (handleAnimRef.current > 0.001) {
      handleAnimRef.current = Math.max(0, handleAnimRef.current - dt * 2.8);
    }

    // Realistic lever handle depresses down smoothly then springs back cleanly
    if (handleLeverRef.current) {
      const press = Math.sin(handleAnimRef.current * Math.PI);
      handleLeverRef.current.rotation.z = THREE.MathUtils.damp(
        handleLeverRef.current.rotation.z,
        press * 0.42,
        16,
        dt
      );
    }

    // Cinematic smooth door leaf swing outward (-1.26 rad = ~72°) with realistic heavy wood damping
    if (doorPivotRef.current) {
      const targetRotY = isOpen ? -1.26 : 0;
      doorPivotRef.current.rotation.y = THREE.MathUtils.damp(
        doorPivotRef.current.rotation.y,
        targetRotY,
        isOpen ? 4.2 : 5.4,
        dt
      );
    }

    // Subtle warm golden doorway spill light blooming across threshold when door opens
    if (hallwayLightRef.current) {
      const openRatio = doorPivotRef.current
        ? Math.min(1, Math.abs(doorPivotRef.current.rotation.y) / 1.1)
        : 0;
      hallwayLightRef.current.intensity = THREE.MathUtils.damp(
        hallwayLightRef.current.intensity,
        openRatio * 2.1,
        5,
        dt
      );
    }
  });

  return (
    <group position={[-1.12, 0, 1.825]}>
      {/* Enclosed Private Architectural Doorway Alcove (Prevents any outroom/void visibility!) */}
      <group position={[0, 1.06, 0.56]}>
        {/* Back private wall */}
        <mesh position={[0, 0, 0.52]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[1.16, 2.24]} />
          <meshStandardMaterial color="#0d111a" roughness={0.9} />
        </mesh>
        {/* Left & Right enclosed alcove sidewalls */}
        <mesh position={[-0.58, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.05, 2.24]} />
          <meshStandardMaterial color="#0b0f17" roughness={0.92} />
        </mesh>
        <mesh position={[0.58, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[1.05, 2.24]} />
          <meshStandardMaterial color="#0b0f17" roughness={0.92} />
        </mesh>
        {/* Enclosed alcove ceiling & floor */}
        <mesh position={[0, 1.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.16, 1.05]} />
          <meshStandardMaterial color="#0a0e16" roughness={0.95} />
        </mesh>
        <mesh position={[0, -1.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.16, 1.05]} />
          <meshStandardMaterial color="#181c26" roughness={0.85} />
        </mesh>
      </group>

      {/* Warm indirect threshold rim light blooming softly when door opens */}
      <pointLight
        ref={hallwayLightRef}
        position={[0, 1.92, 0.42]}
        color="#FFCE8A"
        intensity={0}
        distance={2.8}
        decay={2}
      />

      <mesh position={[-0.47, 1.07, 0]}>
        <boxGeometry args={[0.065, 2.14, 0.065]} />
        <meshStandardMaterial map={woodAlbedo} bumpMap={woodBump} bumpScale={0.008} roughness={0.58} />
      </mesh>
      <mesh position={[0.47, 1.07, 0]}>
        <boxGeometry args={[0.065, 2.14, 0.065]} />
        <meshStandardMaterial map={woodAlbedo} bumpMap={woodBump} bumpScale={0.008} roughness={0.58} />
      </mesh>
      <mesh position={[0, 2.115, 0]}>
        <boxGeometry args={[1.005, 0.065, 0.065]} />
        <meshStandardMaterial map={woodAlbedo} bumpMap={woodBump} bumpScale={0.008} roughness={0.58} />
      </mesh>

      <group
        ref={doorPivotRef}
        position={[-0.44, 0, 0.012]}
        onClick={(e) => {
          if (e.delta > 10) return;
          e.stopPropagation();
          onDoorToggle(!isOpen);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          onHoverChange({
            id: "bedroom-door",
            title: lang === "en" ? "Bedroom Door" : "Pintu Kamar",
            hint:
              lang === "en"
                ? isOpen
                  ? "Click to close door"
                  : "Click to open door"
                : isOpen
                ? "Klik untuk menutup pintu"
                : "Klik untuk membuka pintu",
          });
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
          onHoverChange(null);
        }}
      >
        <group position={[0.44, 0, 0]}>
          <mesh position={[0, 1.045, 0]}>
            <boxGeometry args={[0.88, 2.08, 0.036]} />
            <meshStandardMaterial
              map={woodAlbedo}
              bumpMap={woodBump}
              bumpScale={0.01}
              color="#8a5634"
              roughness={0.54}
            />
          </mesh>
          {[1.52, 0.58].map((py, idx) => (
            <mesh key={idx} position={[0, py, -0.018]}>
              <boxGeometry args={[0.62, 0.68, 0.014]} />
              <meshStandardMaterial map={woodAlbedo} color="#6c4024" roughness={0.58} />
            </mesh>
          ))}
          {/* Animated Metallic Lever Door Handle */}
          <group position={[0.34, 1.02, -0.026]}>
            <mesh>
              <boxGeometry args={[0.042, 0.16, 0.012]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
            </mesh>
            <group ref={handleLeverRef} position={[0, 0.025, 0]}>
              <mesh position={[0, 0, -0.014]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.01, 0.01, 0.025, 10]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
              </mesh>
              <mesh position={[-0.055, 0, -0.024]}>
                <boxGeometry args={[0.115, 0.018, 0.016]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.16} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camMove = new THREE.Vector3();

const RoomCameraRig = ({
  viewMode,
  focusTarget,
}: {
  viewMode: RoomViewMode;
  focusTarget: [number, number, number] | null;
}) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const isMobile = size.width < 640;
  const presets = useMemo(() => getResponsivePresets(isMobile), [isMobile]);

  const isTransitioningRef = useRef(true);
  const isTargetGlideRef = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(...presets.inside.pos));
  const desiredTarget = useRef(new THREE.Vector3(...presets.inside.target));
  const keysPressedRef = useRef<Record<string, boolean>>({});

  // Responsive FOV for comfortable wide room view on desktop & mobile landscape
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = isMobile ? (viewMode === "chair" ? 56 : 64) : 54;
      camera.updateProjectionMatrix();
    }
  }, [camera, isMobile, viewMode]);

  useEffect(() => {
    const preset = presets[viewMode];
    desiredPos.current.set(...preset.pos);
    desiredTarget.current.set(...preset.target);
    isTransitioningRef.current = true;
    isTargetGlideRef.current = false;
  }, [viewMode, presets]);

  // Smooth double-click floor glide to inspect any corner/spot freely!
  useEffect(() => {
    if (!focusTarget || viewMode === "chair") return;
    desiredTarget.current.set(
      THREE.MathUtils.clamp(focusTarget[0], -1.22, 1.22),
      THREE.MathUtils.clamp(focusTarget[1], 0.55, 2.2),
      THREE.MathUtils.clamp(focusTarget[2], -1.32, 1.32)
    );
    isTargetGlideRef.current = true;
    isTransitioningRef.current = false;
  }, [focusTarget, viewMode]);

  // Optional smooth WASD / Arrow Keys free-walk camera movement inside the room
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        keysPressedRef.current[k] = true;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (keysPressedRef.current[k]) keysPressedRef.current[k] = false;
    };
    const onBlur = () => {
      keysPressedRef.current = {};
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const dt = Math.min(delta, 0.05);

    if (isTransitioningRef.current) {
      const alpha = 1 - Math.exp(-6.0 * dt);
      camera.position.lerp(desiredPos.current, alpha);
      controls.target.lerp(desiredTarget.current, alpha);

      if (
        camera.position.distanceTo(desiredPos.current) < 0.012 &&
        controls.target.distanceTo(desiredTarget.current) < 0.012
      ) {
        camera.position.copy(desiredPos.current);
        controls.target.copy(desiredTarget.current);
        isTransitioningRef.current = false;
      }
    } else if (isTargetGlideRef.current) {
      const alpha = 1 - Math.exp(-5.5 * dt);
      controls.target.lerp(desiredTarget.current, alpha);
      if (controls.target.distanceTo(desiredTarget.current) < 0.012) {
        controls.target.copy(desiredTarget.current);
        isTargetGlideRef.current = false;
      }
    }

    // Smooth free-walk movement via WASD / Arrow Keys when not locked at monitor
    if (viewMode !== "chair") {
      const keys = keysPressedRef.current;
      const moveZ = (keys["w"] || keys["arrowup"] ? 1 : 0) - (keys["s"] || keys["arrowdown"] ? 1 : 0);
      const moveX = (keys["d"] || keys["arrowright"] ? 1 : 0) - (keys["a"] || keys["arrowleft"] ? 1 : 0);
      if (moveZ !== 0 || moveX !== 0) {
        isTransitioningRef.current = false;
        isTargetGlideRef.current = false;
        camera.getWorldDirection(_camForward);
        _camForward.y = 0;
        if (_camForward.lengthSq() > 0.0001) _camForward.normalize();
        _camRight.crossVectors(_camForward, camera.up).normalize();
        _camMove.set(0, 0, 0).addScaledVector(_camForward, moveZ).addScaledVector(_camRight, moveX);
        if (_camMove.lengthSq() > 0.0001) {
          _camMove.normalize().multiplyScalar(dt * 1.45);
          camera.position.add(_camMove);
          controls.target.add(_camMove);
        }
      }
    }

    controls.update();

    // STRICT INTERIOR-ONLY BOUNDARIES (Impossible to exit bedroom through walls or open doorway!)
    if (viewMode !== "chair") {
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -1.2, 1.2);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.48, 2.22);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -1.3, 1.3);

      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -1.52, 1.52);
      camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.36, 2.62);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -1.62, 1.62);
    }
  });

  const preset = presets[viewMode];

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      enablePan={viewMode !== "chair"}
      screenSpacePanning
      panSpeed={0.85}
      enableRotate={viewMode !== "chair"}
      rotateSpeed={isMobile ? 0.85 : 0.68}
      zoomSpeed={0.85}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
      minDistance={preset.minDist}
      maxDistance={preset.maxDist}
      minPolarAngle={0.16}
      maxPolarAngle={preset.maxPolar}
      onStart={() => {
        isTransitioningRef.current = false;
        isTargetGlideRef.current = false;
      }}
    />
  );
};

export const RoomScene = ({
  lang,
  viewMode,
  lighting,
  witaTimeLabel,
  lofiPlaying,
  pcPowerState,
  hideInlineScreen = false,
  doorOpen,
  doorActionSeq,
  wearingEarphones,
  chairSpinAngle,
  characterActivity,
  targetActivity,
  expression,
  isBirthday,
  isSpeaking,
  speechText,
  showCharacterActions,
  onDisturbAvatar,
  onFlipWallSwitch,
  onDoorOpenForFetch,
  onDoorCloseAfterFetch,
  onPutOnEarphones,
  onTransitionComplete,
  onCommandActivity,
  onSpinChair,
  onCyclePcRgb,
  onDoorToggle,
  onMusicStarted,
  onSitAndPlayPC,
  onStandUp,
  onInspectPhoto,
  onInspectAchievements,
  onSelectBedView,
  onLightingChange,
  onToggleDeskLamp,
  onToggleRoomLight,
  onToggleNeon,
  onToggleLofi,
  onPingPhone,
  onCycleTime,
  onWaterPlant,
  onHoverChange,
}: RoomSceneProps) => {
  const isEn = lang === "en";
  const textures = useMemo(() => createRoomTexturePack(), []);
  const bedShadowTex = useMemo(() => createContactShadowTexture(), []);
  const liveChairYawRef = useRef(0);
  const [focusTarget, setFocusTarget] = useState<[number, number, number] | null>(null);
  const [portraitTexture, setPortraitTexture] = useState<THREE.Texture | null>(null);
  const [photoHovered, setPhotoHovered] = useState(false);
  const [trophyHovered, setTrophyHovered] = useState(false);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.load("/images/agung-portrait.jpg", (tex) => {
      if (!active) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      setPortraitTexture(tex);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      textures.dispose();
      bedShadowTex.dispose();
    };
  }, [textures, bedShadowTex]);

  useEffect(() => {
    return () => {
      portraitTexture?.dispose();
    };
  }, [portraitTexture]);

  const dadoMaterials = useMemo(() => {
    const makeDadoMat = (repX: number, repY: number) => {
      const map = textures.geometricDadoAlbedo.clone();
      map.needsUpdate = true;
      map.repeat.set(repX, repY);
      const bump = textures.geometricDadoBump.clone();
      bump.needsUpdate = true;
      bump.repeat.set(repX, repY);
      return new THREE.MeshStandardMaterial({
        map,
        bumpMap: bump,
        bumpScale: 0.012,
        roughness: 0.72,
        metalness: 0.14,
      });
    };
    return {
      wide: makeDadoMat(4.6, 1.0),
      medium: makeDadoMat(3.0, 1.0),
      bedWall: makeDadoMat(5.2, 0.85),
    };
  }, [textures]);

  const flutedHorizontalMat = useMemo(() => {
    const map = textures.flutedAlbedo.clone();
    map.needsUpdate = true;
    map.rotation = Math.PI / 2;
    map.center.set(0.5, 0.5);
    map.repeat.set(1.2, 2.2);
    const bump = textures.flutedBump.clone();
    bump.needsUpdate = true;
    bump.rotation = Math.PI / 2;
    bump.center.set(0.5, 0.5);
    bump.repeat.set(1.2, 2.2);
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap: bump,
      bumpScale: 0.015,
      roughness: 0.66,
      metalness: 0.04,
    });
  }, [textures]);

  useEffect(() => {
    return () => {
      [dadoMaterials.wide, dadoMaterials.medium, dadoMaterials.bedWall, flutedHorizontalMat].forEach((m) => {
        m.map?.dispose();
        m.bumpMap?.dispose();
        m.dispose();
      });
    };
  }, [dadoMaterials, flutedHorizontalMat]);

  const roomLightPower = lighting.roomLightOn ? lighting.roomLightIntensity : 0;
  const isCharacterAtChair =
    characterActivity === "coding" ||
    characterActivity === "eating" ||
    characterActivity === "stretching" ||
    characterActivity === "phone_break";

  return (
    <>
      <color attach="background" args={["#05070e"]} />

      <RoomCameraRig viewMode={viewMode} focusTarget={focusTarget} />

      {/* ==================== HIGH-PERFORMANCE LIGHTING RIG ==================== */}
      <ambientLight
        intensity={lighting.roomLightOn ? 0.44 : 0.18}
        color={lighting.roomLightOn ? lighting.roomLightColor : "#88a4d4"}
      />

      <hemisphereLight
        args={[
          lighting.roomLightOn ? lighting.roomLightColor : "#3a4c7a",
          "#5a4832",
          lighting.roomLightOn ? 0.64 * lighting.roomLightIntensity : 0.24,
        ]}
      />

      <pointLight
        position={[0, 2.52, 0]}
        color={lighting.roomLightColor}
        intensity={roomLightPower * 6.8}
        distance={8.8}
        decay={1.6}
      />

      {/* ==================== FLOOR (Double-click anywhere to smoothly glide focus!) ==================== */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        onDoubleClick={(e) => {
          if (viewMode === "chair") return;
          e.stopPropagation();
          setFocusTarget([e.point.x, 1.15, e.point.z]);
        }}
      >
        <planeGeometry args={[3.5, 3.7]} />
        <meshStandardMaterial
          map={textures.floorTileAlbedo}
          roughnessMap={textures.floorTileRoughness}
          roughness={0.55}
          metalness={0.08}
        />
      </mesh>
      <mesh position={[0, -0.055, 0]}>
        <boxGeometry args={[3.72, 0.1, 3.92]} />
        <meshStandardMaterial color="#121622" roughness={0.85} metalness={0.15} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.03, 0.003, -0.82]}>
        <planeGeometry args={[1.56, 2.18]} />
        <meshBasicMaterial map={bedShadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>

      {/* ==================== CEILING + CROWN MOLDING + SMART LAMP (ALWAYS ENCLOSED!) ==================== */}
      <group>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 2.85, 0]}>
            <planeGeometry args={[3.5, 3.7]} />
            <meshStandardMaterial color="#EDE8DC" roughness={0.88} />
          </mesh>
          <mesh position={[0, 2.825, -1.825]}>
            <boxGeometry args={[3.5, 0.05, 0.05]} />
            <meshStandardMaterial color="#2b1e16" roughness={0.65} />
          </mesh>
          <mesh position={[0, 2.825, 1.825]}>
            <boxGeometry args={[3.5, 0.05, 0.05]} />
            <meshStandardMaterial color="#2b1e16" roughness={0.65} />
          </mesh>
          <mesh position={[-1.725, 2.825, 0]}>
            <boxGeometry args={[0.05, 0.05, 3.7]} />
            <meshStandardMaterial color="#2b1e16" roughness={0.65} />
          </mesh>
          <mesh position={[1.725, 2.825, 0]}>
            <boxGeometry args={[0.05, 0.05, 3.7]} />
            <meshStandardMaterial color="#2b1e16" roughness={0.65} />
          </mesh>

          <group
            position={[0, 2.83, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onToggleRoomLight();
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
              onHoverChange({
                id: "ceiling-lamp",
                title: isEn ? "Room Light" : "Lampu Kamar",
                hint: lighting.roomLightOn
                  ? isEn
                    ? "Click to turn off"
                    : "Klik untuk matikan"
                  : isEn
                  ? "Click to turn on"
                  : "Klik untuk nyalakan",
              });
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
              onHoverChange(null);
            }}
          >
            <mesh>
              <cylinderGeometry args={[0.26, 0.28, 0.04, 24]} />
              <meshStandardMaterial color="#e5e7eb" roughness={0.35} metalness={0.2} />
            </mesh>
            <mesh position={[0, -0.022, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.23, 24]} />
              <meshStandardMaterial
                color={lighting.roomLightOn ? lighting.roomLightColor : "#9ca3af"}
                emissive={lighting.roomLightOn ? lighting.roomLightColor : "#000000"}
                emissiveIntensity={lighting.roomLightOn ? 2.4 * lighting.roomLightIntensity : 0}
                toneMapped={false}
              />
            </mesh>
          </group>
        </group>

      {/* ==================== WEST WALL ==================== */}
      <group>
        <mesh position={[-1.75, 1.425, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[3.7, 2.85]} />
          <meshStandardMaterial
            map={textures.plasterAlbedo}
            bumpMap={textures.plasterBump}
            bumpScale={0.008}
            roughness={0.86}
          />
        </mesh>
        <mesh position={[-1.744, 0.32, 0]} rotation={[0, Math.PI / 2, 0]} material={dadoMaterials.wide}>
          <planeGeometry args={[3.7, 0.64]} />
        </mesh>
        <AcousticFoamPanel position={[-1.742, 1.02, -0.78]} rotation={[0, Math.PI / 2, 0]} width={2.12} height={0.76} />
        <mesh position={[-1.742, 1.0, 1.06]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.56, 0.76]} />
          <meshStandardMaterial map={textures.flutedAlbedo} bumpMap={textures.flutedBump} bumpScale={0.015} roughness={0.68} />
        </mesh>
      </group>

      {/* ==================== NORTH WALL ==================== */}
      <group>
        <mesh position={[0, 1.425, -1.85]}>
          <planeGeometry args={[3.5, 2.85]} />
          <meshStandardMaterial map={textures.plasterAlbedo} bumpMap={textures.plasterBump} bumpScale={0.008} roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.31, -1.844]} material={dadoMaterials.wide}>
          <planeGeometry args={[3.5, 0.62]} />
        </mesh>
        <AcousticFoamPanel position={[-1.18, 1.02, -1.842]} width={1.12} height={0.76} />

        <group position={[-0.68, 1.24, -1.812]}>
          <mesh>
            <boxGeometry args={[0.085, 0.085, 0.018]} />
            <meshStandardMaterial color="#f1efe9" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <cylinderGeometry args={[0.022, 0.022, 0.006, 14]} />
            <meshStandardMaterial color="#d8d6cf" roughness={0.5} />
          </mesh>
        </group>

        <mesh position={[-0.36, 1.06, -1.843]}>
          <planeGeometry args={[0.52, 0.94]} />
          <meshStandardMaterial map={textures.flutedAlbedo} bumpMap={textures.flutedBump} bumpScale={0.015} roughness={0.68} />
        </mesh>
        <AcousticFoamPanel position={[-0.02, 1.46, -1.842]} width={0.66} height={1.12} />
        <mesh position={[0.54, 1.06, -1.843]}>
          <planeGeometry args={[0.42, 0.96]} />
          <meshStandardMaterial map={textures.flutedAlbedo} bumpMap={textures.flutedBump} bumpScale={0.015} roughness={0.68} />
        </mesh>
        <mesh position={[1.5, 1.06, -1.843]}>
          <planeGeometry args={[0.46, 0.96]} />
          <meshStandardMaterial map={textures.flutedAlbedo} bumpMap={textures.flutedBump} bumpScale={0.015} roughness={0.68} />
        </mesh>

        {/* INTERACTIVE FRAMED PORTRAIT */}
        <group
          position={[-1.16, 2.04, -1.825]}
          onClick={(e) => {
            if (e.delta > 10) return;
            e.stopPropagation();
            onInspectPhoto();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setPhotoHovered(true);
            document.body.style.cursor = "pointer";
            onHoverChange({
              id: "agung-photo",
              title: isEn ? "Agung's Framed Photo" : "Bingkai Foto Agung",
              hint: isEn ? "Click to view profile" : "Klik untuk lihat profil",
            });
          }}
          onPointerOut={() => {
            setPhotoHovered(false);
            document.body.style.cursor = "auto";
            onHoverChange(null);
          }}
        >
          <mesh>
            <boxGeometry args={[0.42, 0.42, 0.032]} />
            <meshStandardMaterial color={photoHovered ? "#2e221e" : "#181414"} roughness={0.45} metalness={0.18} />
          </mesh>
          {photoHovered && (
            <mesh position={[0, 0, -0.004]}>
              <planeGeometry args={[0.46, 0.46]} />
              <meshBasicMaterial color="#F59E0B" transparent opacity={0.35} />
            </mesh>
          )}
          <mesh position={[0, 0, 0.017]}>
            <planeGeometry args={[0.365, 0.365]} />
            <meshStandardMaterial color="#f2efe8" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0, 0.019]}>
            <planeGeometry args={[0.325, 0.325]} />
            <meshStandardMaterial
              map={portraitTexture ?? undefined}
              color={portraitTexture ? "#ffffff" : "#8b242a"}
              roughness={0.28}
              metalness={0.05}
            />
          </mesh>
        </group>

        <SolidHexTile position={[-1.16, 1.59, -1.832]} radius={0.115} depth={0.018} color="#171a21" />

        {/* NE CORNER HONEYCOMB DISPLAY */}
        <group position={[1.02, 0, -1.838]}>
          <group position={[0, 1.94, 0.05]}>
            <mesh>
              <boxGeometry args={[0.36, 0.018, 0.11]} />
              <meshStandardMaterial color="#f1efe9" roughness={0.5} />
            </mesh>
            <mesh position={[-0.08, 0.065, 0]}>
              <boxGeometry args={[0.075, 0.11, 0.06]} />
              <meshStandardMaterial color="#181c24" roughness={0.45} metalness={0.2} />
            </mesh>
            <mesh position={[0.04, 0.05, 0]}>
              <boxGeometry args={[0.09, 0.08, 0.065]} />
              <meshStandardMaterial color="#14532d" roughness={0.55} />
            </mesh>
          </group>
          <HexShelf position={[0, 1.66, 0]} radius={0.128} depth={0.09} color="#F2EFE8">
            <mesh position={[0, 0.035, 0]}>
              <boxGeometry args={[0.06, 0.07, 0.045]} />
              <meshStandardMaterial color="#1e293b" roughness={0.45} />
            </mesh>
          </HexShelf>
          <HexShelf position={[-0.2, 1.54, 0]} radius={0.125} depth={0.09} color="#F2EFE8" />
          <HexShelf position={[0.2, 1.54, 0]} radius={0.125} depth={0.09} color="#F2EFE8">
            <mesh position={[0, 0.028, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.056, 12]} />
              <meshStandardMaterial color="#38BDF8" roughness={0.3} metalness={0.5} />
            </mesh>
          </HexShelf>
          <SolidHexTile position={[0, 1.43, 0.01]} radius={0.12} depth={0.018} color="#262932" />
          <SolidHexTile position={[-0.2, 1.31, 0.01]} radius={0.118} depth={0.018} color="#1f222a" />
          <SolidHexTile position={[0.2, 1.31, 0.01]} radius={0.118} depth={0.018} color="#1f222a" />
          <group position={[0, 0.88, 0.06]}>
            <mesh>
              <boxGeometry args={[0.42, 0.02, 0.12]} />
              <meshStandardMaterial color="#f1efe9" roughness={0.5} />
            </mesh>
            {[
              { x: -0.12, h: 0.13, col: "#e2e8f0" },
              { x: -0.085, h: 0.145, col: "#1e293b" },
              { x: -0.05, h: 0.12, col: "#0284c7" },
            ].map((b, idx) => (
              <mesh key={idx} position={[b.x, b.h / 2 + 0.01, 0]}>
                <boxGeometry args={[0.026, b.h, 0.085]} />
                <meshStandardMaterial color={b.col} roughness={0.65} />
              </mesh>
            ))}
            <mesh position={[0.1, 0.056, 0]}>
              <boxGeometry args={[0.085, 0.095, 0.065]} />
              <meshStandardMaterial color="#171920" roughness={0.45} metalness={0.3} />
            </mesh>
          </group>
        </group>
      </group>

      {/* ==================== REDESIGNED SLEEK CORNER NEON ==================== */}
      <CornerNeonArt
        lang={lang}
        neonOn={lighting.neonOn}
        neonColor={lighting.neonColor}
        neonRainbow={lighting.neonRainbow}
        neonIntensity={lighting.neonIntensity}
        onNeonClick={onToggleNeon}
        onHoverChange={onHoverChange}
      />

      {/* ==================== DESK, WINDOWS 11 MONITOR & SWIVEL GAMING CHAIR ==================== */}
      <DeskAndChair
        lang={lang}
        textures={textures}
        lighting={lighting}
        witaTimeLabel={witaTimeLabel}
        lofiPlaying={lofiPlaying}
        pcPowerState={pcPowerState}
        hideInlineScreen={hideInlineScreen}
        chairSpinAngle={chairSpinAngle}
        liveChairYawRef={liveChairYawRef}
        isSeated={viewMode === "chair"}
        isCharacterAtChair={isCharacterAtChair}
        isEating={characterActivity === "eating"}
        isHoldingPhone={characterActivity === "phone_break"}
        onSitAndPlayPC={onSitAndPlayPC}
        onStandUp={onStandUp}
        onSpinChair={onSpinChair}
        onCyclePcRgb={onCyclePcRgb}
        onLightingChange={onLightingChange}
        onMusicStarted={onMusicStarted}
        onToggleDeskLamp={onToggleDeskLamp}
        onToggleLofi={onToggleLofi}
        onPingPhone={onPingPhone}
        onCycleTime={onCycleTime}
        onHoverChange={onHoverChange}
      />

      {/* ==================== LIVING 3D AGUNG CHARACTER (FLUID, CAMERA-TRACKING & INTERACTIVE) ==================== */}
      <AgungAvatar3D
        lang={lang}
        visible={viewMode !== "chair"}
        activity={characterActivity}
        targetActivity={targetActivity}
        expression={expression}
        chairSpinAngle={chairSpinAngle}
        liveChairYawRef={liveChairYawRef}
        lofiPlaying={lofiPlaying}
        wearingEarphones={wearingEarphones}
        isBirthday={isBirthday}
        isSpeaking={isSpeaking}
        speechText={speechText}
        showActions={showCharacterActions}
        onDisturb={onDisturbAvatar}
        onFlipWallSwitch={onFlipWallSwitch}
        onDoorOpenForFetch={onDoorOpenForFetch}
        onDoorCloseAfterFetch={onDoorCloseAfterFetch}
        onPutOnEarphones={onPutOnEarphones}
        onTransitionComplete={onTransitionComplete}
        onCommandActivity={onCommandActivity}
        onSpinChair={onSpinChair}
        onSitAtPC={onSitAndPlayPC}
        onHoverChange={onHoverChange}
      />

      {/* ==================== DYNAMIC MEAL & BIRTHDAY PROPS ==================== */}
      <BreakfastMealProp visible={characterActivity === "eating"} />
      <BirthdayRoomProps visible={isBirthday} />

      {/* ==================== MINIMALIST CORNER BED ==================== */}
      <group
        position={[1.03, 0, -0.82]}
        onClick={(e) => {
          if (e.delta > 10) return;
          e.stopPropagation();
          onSelectBedView();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          onHoverChange({
            id: "bed",
            title: isEn ? "Bed Area" : "Area Kasur",
            hint: isEn ? "Click to view bed & wall display" : "Klik untuk melihat sudut kasur & galeri",
          });
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
          onHoverChange(null);
        }}
      >
        <mesh position={[0, 0.04, 0]}>
          <boxGeometry args={[1.34, 0.08, 1.96]} />
          <meshStandardMaterial color="#18191f" roughness={0.75} />
        </mesh>
        <RoundedBox args={[1.38, 0.27, 2.0]} radius={0.05} smoothness={2} position={[0, 0.21, 0]}>
          <meshStandardMaterial
            map={textures.bedFabricAlbedo}
            bumpMap={textures.bedFabricBump}
            bumpScale={0.012}
            roughness={0.92}
            metalness={0.02}
          />
        </RoundedBox>
        <group position={[0.16, 0.385, -0.58]} rotation={[0.04, -0.06, 0]}>
          <RoundedBox args={[0.64, 0.13, 0.38]} radius={0.052} smoothness={2}>
            <meshStandardMaterial
              map={textures.bedFabricAlbedo}
              bumpMap={textures.bedFabricBump}
              bumpScale={0.01}
              color="#524f56"
              roughness={0.92}
            />
          </RoundedBox>
        </group>
        <group position={[-0.36, 0.38, -0.68]} rotation={[0.12, 0.15, 0]}>
          <RoundedBox args={[0.42, 0.12, 0.32]} radius={0.045} smoothness={2}>
            <meshStandardMaterial color="#35343c" roughness={0.92} />
          </RoundedBox>
        </group>
      </group>

      {/* ==================== EAST WALL ==================== */}
      <group>
        <mesh position={[1.75, 1.425, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[3.7, 2.85]} />
          <meshStandardMaterial map={textures.plasterAlbedo} bumpMap={textures.plasterBump} bumpScale={0.008} roughness={0.86} />
        </mesh>
        <mesh position={[1.744, 0.26, 0]} rotation={[0, -Math.PI / 2, 0]} material={dadoMaterials.bedWall}>
          <planeGeometry args={[3.7, 0.52]} />
        </mesh>
        <AcousticFoamPanel position={[1.742, 1.0, -0.22]} rotation={[0, -Math.PI / 2, 0]} width={2.48} height={0.98} />
        <mesh position={[1.742, 1.0, -1.64]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.38, 0.98]} />
          <meshStandardMaterial map={textures.flutedAlbedo} bumpMap={textures.flutedBump} bumpScale={0.015} roughness={0.68} />
        </mesh>
        <mesh position={[1.742, 1.0, 1.42]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.82, 0.98]} />
          <meshStandardMaterial map={textures.flutedAlbedo} bumpMap={textures.flutedBump} bumpScale={0.015} roughness={0.68} />
        </mesh>

        <group
          onClick={(e) => {
            if (e.delta > 10) return;
            e.stopPropagation();
            onInspectAchievements();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setTrophyHovered(true);
            document.body.style.cursor = "pointer";
            onHoverChange({
              id: "achievements",
              title: isEn ? "Trophy & Education" : "Piala & Pendidikan",
              hint: isEn ? "Click to view education & projects" : "Klik untuk melihat pendidikan & proyek",
            });
          }}
          onPointerOut={() => {
            setTrophyHovered(false);
            document.body.style.cursor = "auto";
            onHoverChange(null);
          }}
        >
          <HexShelf position={[1.738, 1.9, -1.24]} rotation={[0, -Math.PI / 2, 0]} radius={0.135} depth={0.095} color="#F2EFE8">
            <mesh position={[0, 0.04, 0]}>
              <boxGeometry args={[0.06, 0.08, 0.04]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
            </mesh>
          </HexShelf>
          <group position={[1.725, 2.02, -0.78]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh>
              <boxGeometry args={[0.42, 0.285, 0.026]} />
              <meshStandardMaterial color={trophyHovered ? "#3b2218" : "#221614"} roughness={0.42} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0, 0.0145]}>
              <planeGeometry args={[0.385, 0.25]} />
              <meshStandardMaterial map={textures.certificateAlbedo} roughness={0.35} />
            </mesh>
          </group>
          <HexShelf position={[1.738, 1.96, -0.26]} rotation={[0, -Math.PI / 2, 0]} radius={0.152} depth={0.105} color="#F2EFE8">
            <PottedGreenPlant lang={lang} onWaterPlant={onWaterPlant} onHoverChange={onHoverChange} />
          </HexShelf>
          <group position={[1.702, 1.66, -0.26]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh>
              <boxGeometry args={[0.34, 0.018, 0.095]} />
              <meshStandardMaterial color="#f1efe9" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.024, 0]}>
              <boxGeometry args={[0.24, 0.032, 0.065]} />
              <meshStandardMaterial color="#1f2937" roughness={0.6} />
            </mesh>
          </group>
          <group position={[1.68, 1.8, 0.26]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh>
              <boxGeometry args={[0.46, 0.02, 0.14]} />
              <meshStandardMaterial color={trophyHovered ? "#ffffff" : "#f1efe9"} roughness={0.45} />
            </mesh>
            <mesh position={[-0.13, 0.08, 0]}>
              <boxGeometry args={[0.09, 0.14, 0.055]} />
              <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.3} />
            </mesh>
            <group position={[0.07, 0.01, 0]}>
              <GoldTrophy />
            </group>
          </group>
          <HexShelf position={[1.738, 1.9, 0.72]} rotation={[0, -Math.PI / 2, 0]} radius={0.14} depth={0.095} color="#F2EFE8">
            <mesh position={[0, 0.06, 0]}>
              <boxGeometry args={[0.072, 0.12, 0.036]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.35} />
            </mesh>
          </HexShelf>
        </group>
      </group>

      {/* ==================== SOUTH WALL WITH DOORWAY CUTOUT (ALWAYS ENCLOSED!) ==================== */}
      <group>
        {/* Right section of South Wall (x = -0.68..+1.75, full height 0..2.85) */}
        <mesh position={[0.535, 1.425, 1.85]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[2.43, 2.85]} />
          <meshStandardMaterial map={textures.plasterAlbedo} bumpMap={textures.plasterBump} bumpScale={0.008} roughness={0.86} />
        </mesh>
        {/* Left strip beside door (x = -1.75..-1.56, full height 0..2.85) */}
        <mesh position={[-1.655, 1.425, 1.85]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.19, 2.85]} />
          <meshStandardMaterial map={textures.plasterAlbedo} bumpMap={textures.plasterBump} bumpScale={0.008} roughness={0.86} />
        </mesh>
        {/* Header lintel above door (x = -1.56..-0.68, y = 2.11..2.85) */}
        <mesh position={[-1.12, 2.48, 1.85]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.88, 0.74]} />
          <meshStandardMaterial map={textures.plasterAlbedo} bumpMap={textures.plasterBump} bumpScale={0.008} roughness={0.86} />
        </mesh>
        <mesh position={[0.665, 0.3, 1.844]} rotation={[0, Math.PI, 0]} material={dadoMaterials.medium}>
          <planeGeometry args={[2.17, 0.6]} />
        </mesh>
        <mesh position={[1.1, 0.88, 1.843]} rotation={[0, Math.PI, 0]} material={flutedHorizontalMat}>
          <planeGeometry args={[1.3, 0.58]} />
        </mesh>
        <mesh position={[0.015, 0.88, 1.843]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.87, 0.58]} />
          <meshStandardMaterial map={textures.flutedAlbedo} bumpMap={textures.flutedBump} bumpScale={0.015} roughness={0.68} />
        </mesh>
        <AcousticFoamPanel position={[0.665, 1.42, 1.842]} rotation={[0, Math.PI, 0]} width={2.14} height={0.48} />

        <group
          position={[-0.52, 1.24, 1.83]}
          onClick={(e) => {
            if (e.delta > 10) return;
            e.stopPropagation();
            onToggleRoomLight();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
            onHoverChange({
              id: "wall-switch",
              title: isEn ? "Light Switch" : "Sakelar Lampu",
              hint: lighting.roomLightOn
                ? isEn
                  ? "Click to turn off room light"
                  : "Klik untuk matikan lampu kamar"
                : isEn
                ? "Click to turn on room light"
                : "Klik untuk nyalakan lampu kamar",
            });
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
            onHoverChange(null);
          }}
        >
          <mesh>
            <boxGeometry args={[0.088, 0.088, 0.016]} />
            <meshStandardMaterial color="#f1efe9" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0, -0.011]} rotation={[lighting.roomLightOn ? 0.14 : -0.14, 0, 0]}>
            <boxGeometry args={[0.036, 0.052, 0.01]} />
            <meshStandardMaterial color="#e5e2db" roughness={0.35} />
          </mesh>
        </group>

        <InteractiveBedroomDoor
          lang={lang}
          isOpen={doorOpen}
          actionSeq={doorActionSeq}
          woodAlbedo={textures.woodAlbedo}
          woodBump={textures.woodBump}
          onDoorToggle={onDoorToggle}
          onHoverChange={onHoverChange}
        />
      </group>
    </>
  );
};
