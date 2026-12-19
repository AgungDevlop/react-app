import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { AppLang } from "../../context/LanguageContext";
import { WindowsDesktop3D } from "./WindowsDesktop3D";
import { DESK_LAMP_TONE_HEX, type HoverInfo, type RoomLightingState } from "./types";
import {
  createContactShadowTexture,
  drawMonitorBootCanvas,
  drawMonitorDesktopCanvas,
  drawMonitorOffCanvas,
  type RoomTexturePack,
} from "./textures";

export type PcPowerState = "off" | "booting" | "on";

interface DeskAndChairProps {
  lang: AppLang;
  textures: RoomTexturePack;
  lighting: RoomLightingState;
  witaTimeLabel: string;
  lofiPlaying: boolean;
  pcPowerState: PcPowerState;
  hideInlineScreen?: boolean;
  chairSpinAngle: number;
  liveChairYawRef: MutableRefObject<number>;
  isSeated: boolean;
  isCharacterAtChair: boolean;
  isEating: boolean;
  isHoldingPhone: boolean;
  onSitAndPlayPC: () => void;
  onStandUp: () => void;
  onSpinChair: () => void;
  onCyclePcRgb: () => void;
  onLightingChange: (next: RoomLightingState) => void;
  onMusicStarted?: (youtubeId: string, title: string) => void;
  onToggleDeskLamp: () => void;
  onToggleLofi: () => void;
  onPingPhone: () => void;
  onCycleTime: () => void;
  onHoverChange: (info: HoverInfo | null) => void;
}

const PC_FAN_THEMES: [string, string, string][] = [
  ["#00E5FF", "#22C55E", "#6366F1"],
  ["#F43F5E", "#FF9B26", "#FACC15"],
  ["#E879F9", "#A855F7", "#38BDF8"],
  ["#E2E8F0", "#94A3B8", "#38BDF8"],
];

export const DeskAndChair = ({
  lang,
  textures,
  lighting,
  witaTimeLabel,
  lofiPlaying,
  pcPowerState,
  hideInlineScreen = false,
  chairSpinAngle,
  liveChairYawRef,
  isSeated,
  isCharacterAtChair,
  isEating,
  isHoldingPhone,
  onSitAndPlayPC,
  onStandUp,
  onSpinChair,
  onCyclePcRgb,
  onLightingChange,
  onMusicStarted,
  onToggleDeskLamp,
  onToggleLofi,
  onPingPhone,
  onCycleTime,
  onHoverChange,
}: DeskAndChairProps) => {
  const isEn = lang === "en";
  const bootStartTimeRef = useRef<number | null>(null);
  const bootLastDrawRef = useRef(0);
  const fanSpeedScaleRef = useRef(pcPowerState === "off" ? 0 : 1);
  const chairUpperRef = useRef<THREE.Group>(null);
  const fan1Ref = useRef<THREE.Group>(null);
  const fan2Ref = useRef<THREE.Group>(null);
  const fan3Ref = useRef<THREE.Group>(null);
  const lampSpotRef = useRef<THREE.SpotLight>(null);
  const wooferLeftRef = useRef<THREE.Mesh>(null);
  const wooferRightRef = useRef<THREE.Mesh>(null);

  const lampTargetObj = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(-1.19, 0.76, -0.58);
    return obj;
  }, []);

  const [chairHovered, setChairHovered] = useState(false);
  const [monitorHovered, setMonitorHovered] = useState(false);
  const [lampHovered, setLampHovered] = useState(false);
  const [fanThemeIdx, setFanThemeIdx] = useState(0);
  const [phoneGlow, setPhoneGlow] = useState(false);

  const contactShadowTex = useMemo(() => createContactShadowTexture(), []);

  // Crisp glowing LED Digital Desk Clock texture showing live WITA time (visible in video frames 00:00-00:01)
  const { clockCanvas, clockTexture } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 96;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { clockCanvas: canvas, clockTexture: tex };
  }, []);

  useEffect(() => {
    const ctx = clockCanvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#080b12";
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = "#38BDF8";
    ctx.font = "700 44px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(witaTimeLabel.replace(" WITA", ""), 128, 44);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 13px monospace";
    ctx.fillText("BALI · WITA", 128, 76);
    clockTexture.needsUpdate = true;
  }, [clockCanvas, clockTexture, witaTimeLabel]);

  // Resting Windows 11 monitor preview texture (updates cleanly every 30s)
  const { screenCanvas, screenTexture } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 432;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { screenCanvas: canvas, screenTexture: tex };
  }, []);

  useEffect(() => {
    if (pcPowerState === "off") {
      bootStartTimeRef.current = null;
      drawMonitorOffCanvas(screenCanvas);
      screenTexture.needsUpdate = true;
      return;
    }

    if (pcPowerState === "booting") {
      bootStartTimeRef.current = performance.now();
      drawMonitorBootCanvas(screenCanvas, 0.05, 0);
      screenTexture.needsUpdate = true;
      return;
    }

    bootStartTimeRef.current = null;
    const redraw = () => {
      let timeStr = "22:15";
      try {
        timeStr = new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Makassar",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date());
      } catch {
        timeStr = "22:15";
      }
      drawMonitorDesktopCanvas(screenCanvas, lighting.neonOn ? lighting.neonColor : "#38BDF8", timeStr);
      screenTexture.needsUpdate = true;
    };
    redraw();
    const timer = window.setInterval(redraw, 30000);
    return () => window.clearInterval(timer);
  }, [screenCanvas, screenTexture, lighting.neonColor, lighting.neonOn, pcPowerState]);

  useEffect(() => {
    return () => {
      screenTexture.dispose();
      clockTexture.dispose();
      contactShadowTex.dispose();
    };
  }, [screenTexture, clockTexture, contactShadowTex]);

  const lampStemGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(-0.02, 0.16, -0.01),
      new THREE.Vector3(-0.01, 0.34, -0.04),
      new THREE.Vector3(0.06, 0.43, -0.10),
      new THREE.Vector3(0.11, 0.41, -0.14),
    ]);
    return new THREE.TubeGeometry(curve, 22, 0.0085, 8, false);
  }, []);

  useEffect(() => {
    return () => {
      lampStemGeometry.dispose();
    };
  }, [lampStemGeometry]);

  useEffect(() => {
    if (lampSpotRef.current) {
      lampSpotRef.current.target = lampTargetObj;
    }
  }, [lampTargetObj]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    // Smoothly ramp PC cooling fans down to 0 when PC sleeps, spin up smoothly on boot!
    const targetFanSpeed = pcPowerState === "off" ? 0 : pcPowerState === "booting" ? 1.25 : 1;
    fanSpeedScaleRef.current = THREE.MathUtils.damp(fanSpeedScaleRef.current, targetFanSpeed, 2.8, dt);
    const fs = fanSpeedScaleRef.current;

    if (fan1Ref.current) fan1Ref.current.rotation.z -= dt * 5.6 * fs;
    if (fan2Ref.current) fan2Ref.current.rotation.z -= dt * 5.2 * fs;
    if (fan3Ref.current) fan3Ref.current.rotation.z -= dt * 5.9 * fs;

    // Live 30 FPS animated Windows 11 Boot Loading Screen directly on the 3D monitor mesh!
    if (pcPowerState === "booting" && t - bootLastDrawRef.current > 0.033) {
      bootLastDrawRef.current = t;
      const startMs = bootStartTimeRef.current ?? performance.now();
      const elapsedSec = (performance.now() - startMs) / 1000;
      const progress = Math.min(1, elapsedSec / 2.35);
      drawMonitorBootCanvas(screenCanvas, progress, elapsedSec);
      screenTexture.needsUpdate = true;
    }

    // Gentle acoustic bass pulse on studio speaker cones while music is playing!
    const beatScale = lofiPlaying ? 1.0 + Math.abs(Math.sin(t * 5.8)) * 0.14 : 1.0;
    if (wooferLeftRef.current) wooferLeftRef.current.scale.setScalar(beatScale);
    if (wooferRightRef.current) wooferRightRef.current.scale.setScalar(beatScale);

    if (chairUpperRef.current) {
      if (isSeated) {
        chairUpperRef.current.rotation.y = THREE.MathUtils.damp(
          chairUpperRef.current.rotation.y,
          0.0,
          7.2,
          dt
        );
      } else if (isCharacterAtChair) {
        // Exact 1:1 lockstep with AgungAvatar3D's live swivel yaw (both camera-tracking & manual spins!)
        chairUpperRef.current.rotation.y = liveChairYawRef.current;
      } else {
        const targetRot = chairSpinAngle + (chairHovered ? -0.06 : -0.18);
        chairUpperRef.current.rotation.y = THREE.MathUtils.damp(
          chairUpperRef.current.rotation.y,
          targetRot,
          6.5,
          dt
        );
        liveChairYawRef.current = chairUpperRef.current.rotation.y;
      }
    }
  });

  const lampHex = DESK_LAMP_TONE_HEX[lighting.deskLampTone];
  const activeFanColors = PC_FAN_THEMES[fanThemeIdx];

  return (
    <group>
      <primitive object={lampTargetObj} />

      {/* Soft zero-cost ground AO contact shadows */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.33, 0.003, -0.76]}>
        <planeGeometry args={[0.92, 1.72]} />
        <meshBasicMaterial map={contactShadowTex} transparent opacity={0.5} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.76, 0.003, -0.78]}>
        <planeGeometry args={[0.76, 0.76]} />
        <meshBasicMaterial map={contactShadowTex} transparent opacity={0.52} depthWrite={false} />
      </mesh>

      {/* ==================== GAMING DESK ==================== */}
      <group position={[-1.33, 0, -0.76]}>
        <RoundedBox args={[0.72, 0.036, 1.58]} radius={0.007} smoothness={2} position={[0, 0.742, 0]}>
          <meshStandardMaterial color="#252830" roughness={0.62} metalness={0.14} />
        </RoundedBox>

        <mesh position={[0.355, 0.742, 0]}>
          <boxGeometry args={[0.012, 0.034, 1.56]} />
          <meshStandardMaterial color="#181b22" roughness={0.5} metalness={0.35} />
        </mesh>

        {/* Subtle rear desk bias glow */}
        <mesh position={[-0.35, 0.715, 0]}>
          <boxGeometry args={[0.012, 0.012, 1.46]} />
          <meshStandardMaterial
            color={lighting.neonOn ? lighting.neonColor : "#20242d"}
            emissive={lighting.neonOn ? lighting.neonColor : "#000000"}
            emissiveIntensity={lighting.neonOn ? 1.2 : 0}
            toneMapped={false}
          />
        </mesh>

        {[-0.71, 0.71].map((zOff, i) => (
          <group key={i} position={[0, 0, zOff]}>
            <mesh position={[-0.28, 0.365, 0]}>
              <boxGeometry args={[0.04, 0.73, 0.04]} />
              <meshStandardMaterial color="#15181e" roughness={0.45} metalness={0.65} />
            </mesh>
            <mesh position={[0.28, 0.365, 0]}>
              <boxGeometry args={[0.04, 0.73, 0.04]} />
              <meshStandardMaterial color="#15181e" roughness={0.45} metalness={0.65} />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <boxGeometry args={[0.64, 0.038, 0.044]} />
              <meshStandardMaterial color="#13161b" roughness={0.45} metalness={0.65} />
            </mesh>
            <mesh position={[0, 0.708, 0]}>
              <boxGeometry args={[0.6, 0.032, 0.036]} />
              <meshStandardMaterial color="#15181e" roughness={0.45} metalness={0.65} />
            </mesh>
          </group>
        ))}

        <mesh position={[-0.28, 0.24, 0]}>
          <boxGeometry args={[0.03, 0.03, 1.4]} />
          <meshStandardMaterial color="#15181e" roughness={0.48} metalness={0.65} />
        </mesh>

        {/* Full-size desk mat */}
        <mesh position={[0.08, 0.762, 0.04]}>
          <boxGeometry args={[0.42, 0.005, 0.96]} />
          <meshStandardMaterial map={textures.deskMatAlbedo} roughness={0.88} metalness={0.04} />
        </mesh>

        {/* Mechanical RGB Keyboard (neatly pushed slightly back when breakfast plate is out!) */}
        <group position={[isEating ? 0.01 : 0.14, 0.768, 0.02]} rotation={[0, -0.04, 0]}>
          <mesh>
            <boxGeometry args={[0.135, 0.018, 0.34]} />
            <meshStandardMaterial color="#161922" roughness={0.5} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
            <planeGeometry args={[0.325, 0.122]} />
            <meshStandardMaterial
              map={textures.keyboardAlbedo}
              emissiveMap={textures.keyboardAlbedo}
              emissive="#ffffff"
              emissiveIntensity={0.65}
              roughness={0.55}
            />
          </mesh>
        </group>

        {/* Wireless Gaming Mouse */}
        <group position={[0.14, 0.775, -0.26]} rotation={[0, 0.08, 0]}>
          <RoundedBox args={[0.11, 0.026, 0.062]} radius={0.01} smoothness={2}>
            <meshStandardMaterial color="#191d26" roughness={0.42} metalness={0.25} />
          </RoundedBox>
          <mesh position={[-0.026, 0.012, 0]}>
            <boxGeometry args={[0.018, 0.006, 0.007]} />
            <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.5} toneMapped={false} />
          </mesh>
        </group>

        {/* Interactive Compact Studio Speakers (Click to Toggle Room Chill Lofi Beats!) */}
        {[
          { zPos: -0.36, rotY: 0.18, ref: wooferLeftRef },
          { zPos: 0.36, rotY: -0.18, ref: wooferRightRef },
        ].map((spk, i) => (
          <group
            key={i}
            position={[-0.17, 0.835, spk.zPos]}
            rotation={[0, spk.rotY, 0]}
            onClick={(e) => {
              if (e.delta > 10) return;
              e.stopPropagation();
              onToggleLofi();
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
              onHoverChange({
                id: "lofi-speaker",
                title: lofiPlaying
                  ? isEn
                    ? "Lofi Speakers (Playing ♪)"
                    : "Speaker Lofi (Sedang Diputar ♪)"
                  : isEn
                  ? "Desk Lofi Speakers"
                  : "Speaker Lofi Meja",
                hint: lofiPlaying
                  ? isEn
                    ? "Click to stop Lofi beats"
                    : "Klik untuk matikan musik Lofi"
                  : isEn
                  ? "Click to play relaxing Lofi beats"
                  : "Klik untuk putar musik Lofi santai",
              });
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
              onHoverChange(null);
            }}
          >
            <mesh>
              <boxGeometry args={[0.1, 0.15, 0.095]} />
              <meshStandardMaterial color="#171a21" roughness={0.6} metalness={0.2} />
            </mesh>
            <mesh ref={spk.ref} position={[0.052, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.028, 0.028, 0.006, 16]} />
              <meshStandardMaterial
                color={lofiPlaying ? "#38BDF8" : "#2a3140"}
                emissive={lofiPlaying ? "#0284c7" : "#000000"}
                emissiveIntensity={lofiPlaying ? 1.1 : 0}
                roughness={0.35}
                metalness={0.7}
              />
            </mesh>
            <mesh position={[0.052, 0.038, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.013, 0.013, 0.006, 12]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#0284c7"
                emissiveIntensity={lofiPlaying ? 1.4 : 0.35}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}

        {/* Interactive Glowing LED Digital Desk Clock (shows Live WITA time, click to cycle day/night!) */}
        <group
          position={[-0.1, 0.788, 0.22]}
          rotation={[0, -0.22, 0]}
          onClick={(e) => {
            if (e.delta > 10) return;
            e.stopPropagation();
            onCycleTime();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
            onHoverChange({
              id: "desk-clock",
              title: isEn ? `Digital Clock (${witaTimeLabel})` : `Jam Digital (${witaTimeLabel})`,
              hint: isEn
                ? "Click to cycle time (Morning / Day / Night / Birthday)"
                : "Klik untuk ganti waktu (Pagi / Siang / Malam / Ultah)",
            });
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
            onHoverChange(null);
          }}
        >
          <mesh>
            <boxGeometry args={[0.036, 0.052, 0.128]} />
            <meshStandardMaterial color="#11141c" roughness={0.38} metalness={0.45} />
          </mesh>
          <mesh position={[0.019, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.118, 0.044]} />
            <meshStandardMaterial
              map={clockTexture}
              emissiveMap={clockTexture}
              emissive="#ffffff"
              emissiveIntensity={1.15}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Interactive Smartphone on Front-Right Corner of Desk (Hides when Agung picks it up!) */}
        {!isHoldingPhone && (
        <group
          position={[0.2, 0.766, 0.56]}
          rotation={[0, 0.24, 0]}
          onClick={(e) => {
            if (e.delta > 10) return;
            e.stopPropagation();
            setPhoneGlow(true);
            window.setTimeout(() => setPhoneGlow(false), 1400);
            onPingPhone();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
            onHoverChange({
              id: "desk-phone",
              title: isEn ? "Agung's Phone" : "HP Agung",
              hint: isEn ? "Click to check notifications" : "Klik untuk cek notifikasi terbaru",
            });
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
            onHoverChange(null);
          }}
        >
          <mesh>
            <boxGeometry args={[0.15, 0.009, 0.075]} />
            <meshStandardMaterial color="#111319" roughness={0.25} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.0052, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.14, 0.066]} />
            <meshStandardMaterial
              color={phoneGlow ? "#38BDF8" : "#0a1020"}
              emissive={phoneGlow ? "#38BDF8" : "#1e3a5f"}
              emissiveIntensity={phoneGlow ? 1.8 : 0.32}
              roughness={0.14}
              toneMapped={false}
            />
          </mesh>
        </group>
        )}

        {/* ==================== 27" MONITOR WITH IN-WORLD WINDOWS 11 ==================== */}
        <group
          position={[-0.18, 0.76, -0.02]}
          rotation={[0, 0.04, 0]}
          onClick={(e) => {
            if (isSeated || e.delta > 10) return;
            e.stopPropagation();
            onSitAndPlayPC();
          }}
          onPointerOver={(e) => {
            if (isSeated) return;
            e.stopPropagation();
            setMonitorHovered(true);
            document.body.style.cursor = "pointer";
            onHoverChange({
              id: "monitor",
              title: isEn ? "Windows 11 Monitor" : "Monitor Windows 11",
              hint: isEn
                ? "Click to use YouTube, Google & apps directly on screen"
                : "Klik untuk membuka YouTube, Google & aplikasi di layar",
            });
          }}
          onPointerOut={() => {
            setMonitorHovered(false);
            document.body.style.cursor = "auto";
            onHoverChange(null);
          }}
        >
          <mesh position={[0.02, 0.008, 0]}>
            <boxGeometry args={[0.16, 0.014, 0.24]} />
            <meshStandardMaterial color="#1f232c" roughness={0.38} metalness={0.78} />
          </mesh>
          <mesh position={[-0.04, 0.16, 0]} rotation={[0, 0, -0.1]}>
            <boxGeometry args={[0.026, 0.3, 0.045]} />
            <meshStandardMaterial color="#232732" roughness={0.4} metalness={0.75} />
          </mesh>

          <group position={[0.01, 0.3, 0]}>
            <mesh>
              <boxGeometry args={[0.026, 0.384, 0.654]} />
              <meshStandardMaterial
                color={monitorHovered ? "#252f44" : "#14171f"}
                roughness={0.42}
                metalness={0.45}
              />
            </mesh>

            <mesh position={[0.0145, 0.004, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.625, 0.352]} />
              <meshStandardMaterial
                map={screenTexture}
                emissiveMap={screenTexture}
                emissive="#ffffff"
                emissiveIntensity={
                  pcPowerState === "off"
                    ? 0.05
                    : pcPowerState === "booting"
                    ? 0.85
                    : monitorHovered
                    ? 1.12
                    : 0.94
                }
                roughness={pcPowerState === "off" ? 0.08 : 0.14}
                metalness={pcPowerState === "off" ? 0.18 : 0.08}
                toneMapped={false}
              />
            </mesh>

            {isSeated && !hideInlineScreen && (
              <Html
                transform
                position={[0.017, 0.004, 0]}
                rotation={[0, Math.PI / 2, 0]}
                distanceFactor={0.312}
                zIndexRange={[20, 0]}
              >
                <WindowsDesktop3D
                  lang={lang}
                  lighting={lighting}
                  isBooting={pcPowerState === "booting"}
                  onLightingChange={onLightingChange}
                  onStandUp={onStandUp}
                  onMusicStarted={onMusicStarted}
                />
              </Html>
            )}

            <mesh position={[0.015, -0.18, 0.26]}>
              <sphereGeometry args={[0.0035, 6, 6]} />
              <meshBasicMaterial color={pcPowerState === "off" ? "#F59E0B" : "#22C55E"} />
            </mesh>

            <mesh position={[-0.015, 0.02, 0]}>
              <boxGeometry args={[0.005, 0.14, 0.36]} />
              <meshStandardMaterial
                color={
                  pcPowerState === "off"
                    ? "#141822"
                    : lighting.neonOn
                    ? lighting.neonColor
                    : "#38BDF8"
                }
                emissive={
                  pcPowerState === "off"
                    ? "#000000"
                    : lighting.neonOn
                    ? lighting.neonColor
                    : "#38BDF8"
                }
                emissiveIntensity={pcPowerState === "off" ? 0 : 1.4}
                toneMapped={false}
              />
            </mesh>
          </group>
        </group>

        {/* ==================== INTERACTIVE RGB PC TOWER ==================== */}
        <group
          position={[-0.1, 0.76, -0.58]}
          rotation={[0, 0.28, 0]}
          onClick={(e) => {
            if (e.delta > 10) return;
            e.stopPropagation();
            setFanThemeIdx((prev) => (prev + 1) % PC_FAN_THEMES.length);
            onCyclePcRgb();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
            onHoverChange({
              id: "pc-tower",
              title: isEn ? "RGB Gaming PC" : "PC Gaming RGB",
              hint: isEn ? "Click to switch RGB fan colors" : "Klik untuk ganti warna kipas RGB",
            });
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
            onHoverChange(null);
          }}
        >
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[0.21, 0.4, 0.38]} />
            <meshStandardMaterial color="#14171e" roughness={0.48} metalness={0.55} />
          </mesh>
          <mesh position={[0, 0.2, 0.192]}>
            <planeGeometry args={[0.19, 0.37]} />
            <meshStandardMaterial color="#0b101b" roughness={0.12} metalness={0.25} transparent opacity={0.45} />
          </mesh>

          {[
            { y: 0.31, color: activeFanColors[0], ref: fan1Ref },
            { y: 0.2, color: activeFanColors[1], ref: fan2Ref },
            { y: 0.09, color: activeFanColors[2], ref: fan3Ref },
          ].map((fan, idx) => (
            <group key={idx} position={[0, fan.y, 0.186]}>
              <mesh>
                <torusGeometry args={[0.044, 0.0055, 8, 20]} />
                <meshStandardMaterial
                  color={pcPowerState === "off" ? "#1e2330" : fan.color}
                  emissive={pcPowerState === "off" ? "#000000" : fan.color}
                  emissiveIntensity={pcPowerState === "off" ? 0 : 2.0}
                  toneMapped={false}
                />
              </mesh>
              <group ref={fan.ref}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.012, 0.012, 0.008, 10]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
                </mesh>
                {[0, 1, 2, 3].map((b) => (
                  <mesh key={b} rotation={[0, 0, (b * Math.PI) / 2]}>
                    <boxGeometry args={[0.072, 0.008, 0.004]} />
                    <meshStandardMaterial color="#334155" roughness={0.5} />
                  </mesh>
                ))}
              </group>
            </group>
          ))}

          <mesh position={[0.106, 0.18, 0.02]}>
            <boxGeometry args={[0.005, 0.014, 0.22]} />
            <meshStandardMaterial
              color={pcPowerState === "off" ? "#1e2330" : activeFanColors[0]}
              emissive={pcPowerState === "off" ? "#000000" : activeFanColors[0]}
              emissiveIntensity={pcPowerState === "off" ? 0 : 1.8}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* ==================== INTERACTIVE WHITE STUDY LAMP ==================== */}
        <group
          position={[-0.08, 0.76, 0.48]}
          onClick={(e) => {
            if (e.delta > 10) return;
            e.stopPropagation();
            onToggleDeskLamp();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setLampHovered(true);
            document.body.style.cursor = "pointer";
            onHoverChange({
              id: "desk-lamp",
              title: isEn ? "Study Lamp" : "Lampu Belajar",
              hint: lighting.deskLampOn
                ? isEn
                  ? "Click to turn off (L)"
                  : "Klik untuk matikan (L)"
                : isEn
                ? "Click to turn on (L)"
                : "Klik untuk nyalakan (L)",
            });
          }}
          onPointerOut={() => {
            setLampHovered(false);
            document.body.style.cursor = "auto";
            onHoverChange(null);
          }}
        >
          <mesh position={[0, 0.014, 0]}>
            <cylinderGeometry args={[0.068, 0.076, 0.028, 20]} />
            <meshStandardMaterial color={lampHovered ? "#ffffff" : "#f1efe9"} roughness={0.34} metalness={0.08} />
          </mesh>
          <mesh position={[0.04, 0.029, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.003, 12]} />
            <meshStandardMaterial
              color={lighting.deskLampOn ? "#22C55E" : "#EF4444"}
              emissive={lighting.deskLampOn ? "#22C55E" : "#EF4444"}
              emissiveIntensity={1.8}
              toneMapped={false}
            />
          </mesh>
          <mesh geometry={lampStemGeometry}>
            <meshStandardMaterial color="#e8e5de" roughness={0.32} metalness={0.22} />
          </mesh>
          <group position={[0.12, 0.4, -0.15]} rotation={[0.45, 0, -0.55]}>
            <mesh>
              <cylinderGeometry args={[0.042, 0.068, 0.036, 20]} />
              <meshStandardMaterial color="#f5f3ee" roughness={0.3} metalness={0.1} />
            </mesh>
            <mesh position={[0, -0.019, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.062, 18]} />
              <meshStandardMaterial
                color={lighting.deskLampOn ? lampHex : "#94a3b8"}
                emissive={lighting.deskLampOn ? lampHex : "#000000"}
                emissiveIntensity={lighting.deskLampOn ? 3.2 : 0}
                toneMapped={false}
              />
            </mesh>
            {lighting.deskLampOn && (
              <mesh position={[0, -0.2, 0]}>
                <coneGeometry args={[0.24, 0.38, 18, 1, true]} />
                <meshBasicMaterial
                  color={lampHex}
                  transparent
                  opacity={0.08}
                  side={THREE.DoubleSide}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            )}
          </group>

          <spotLight
            ref={lampSpotRef}
            position={[0.13, 0.37, -0.16]}
            angle={0.82}
            penumbra={0.72}
            intensity={lighting.deskLampOn ? 4.4 : 0}
            distance={2.6}
            decay={1.8}
            color={lampHex}
          />
        </group>
      </group>

      {/* ==================== INTERACTIVE SWIVEL GAMING CHAIR ==================== */}
      <group
        position={[-0.76, 0, -0.78]}
        onClick={(e) => {
          if (isSeated || isEating || e.delta > 10) return;
          e.stopPropagation();
          onSpinChair();
        }}
        onPointerOver={(e) => {
          if (isSeated) return;
          e.stopPropagation();
          setChairHovered(true);
          document.body.style.cursor = isEating ? "default" : "pointer";
          onHoverChange({
            id: "gaming-chair",
            title: isEn ? "Gaming Chair" : "Kursi Gaming",
            hint: isEating
              ? isEn
                ? "Agung is having breakfast"
                : "Agung sedang sarapan di meja"
              : isCharacterAtChair
              ? isEn
                ? "Click to turn chair · Click monitor to use PC"
                : "Klik untuk memutar kursi · Klik monitor untuk pakai PC"
              : isEn
              ? "Click to swivel chair · Click monitor to use PC"
              : "Klik untuk memutar kursi · Klik monitor untuk pakai PC",
          });
        }}
        onPointerOut={() => {
          setChairHovered(false);
          document.body.style.cursor = "auto";
          onHoverChange(null);
        }}
      >
        <group position={[0, 0.055, 0]}>
          <mesh>
            <cylinderGeometry args={[0.048, 0.052, 0.042, 14]} />
            <meshStandardMaterial color="#15171d" roughness={0.42} metalness={0.6} />
          </mesh>
          {[0, 1, 2, 3, 4].map((spoke) => {
            const angle = (spoke * Math.PI * 2) / 5;
            return (
              <group key={spoke} rotation={[0, angle, 0]}>
                <mesh position={[0.155, -0.008, 0]} rotation={[0, 0, -0.08]}>
                  <boxGeometry args={[0.29, 0.026, 0.036]} />
                  <meshStandardMaterial color="#16181f" roughness={0.45} metalness={0.55} />
                </mesh>
                <mesh position={[0.25, 0.002, 0]}>
                  <boxGeometry args={[0.06, 0.006, 0.024]} />
                  <meshStandardMaterial color="#B91C1C" roughness={0.45} />
                </mesh>
                <mesh position={[0.29, -0.032, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.023, 0.023, 0.028, 12]} />
                  <meshStandardMaterial color="#111216" roughness={0.7} />
                </mesh>
              </group>
            );
          })}
        </group>

        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.026, 0.028, 0.34, 12]} />
          <meshStandardMaterial color="#1e222b" roughness={0.3} metalness={0.82} />
        </mesh>

        <group ref={chairUpperRef} position={[0, 0.42, 0]}>
          <mesh position={[0, -0.015, 0]}>
            <boxGeometry args={[0.22, 0.045, 0.22]} />
            <meshStandardMaterial color="#13151b" roughness={0.5} metalness={0.6} />
          </mesh>
          <RoundedBox args={[0.48, 0.085, 0.46]} radius={0.024} smoothness={2} position={[-0.02, 0.045, 0]}>
            <meshStandardMaterial color={chairHovered ? "#252932" : "#181a20"} roughness={0.62} metalness={0.08} />
          </RoundedBox>
          {[-0.225, 0.225].map((zSide, idx) => (
            <RoundedBox
              key={idx}
              args={[0.45, 0.08, 0.075]}
              radius={0.02}
              smoothness={2}
              position={[-0.01, 0.075, zSide]}
              rotation={[idx === 0 ? 0.22 : -0.22, 0, 0]}
            >
              <meshStandardMaterial color="#B91C1C" roughness={0.55} metalness={0.08} />
            </RoundedBox>
          ))}
          {[-0.275, 0.275].map((zArm, idx) => (
            <group key={idx} position={[0.02, 0.02, zArm]}>
              <mesh position={[0.03, 0.11, 0]}>
                <boxGeometry args={[0.035, 0.22, 0.032]} />
                <meshStandardMaterial color="#15171d" roughness={0.48} metalness={0.5} />
              </mesh>
              <RoundedBox args={[0.26, 0.032, 0.072]} radius={0.008} smoothness={2} position={[-0.02, 0.23, 0]}>
                <meshStandardMaterial color="#1d2028" roughness={0.65} metalness={0.1} />
              </RoundedBox>
            </group>
          ))}

          <group position={[0.21, 0.09, 0]} rotation={[0, 0, -0.14]}>
            <RoundedBox args={[0.085, 0.78, 0.36]} radius={0.024} smoothness={2} position={[0, 0.38, 0]}>
              <meshStandardMaterial color={chairHovered ? "#242830" : "#17191f"} roughness={0.62} metalness={0.08} />
            </RoundedBox>
            {[-0.205, 0.205].map((zWing, idx) => (
              <RoundedBox
                key={idx}
                args={[0.088, 0.72, 0.095]}
                radius={0.022}
                smoothness={2}
                position={[-0.028, 0.36, zWing]}
                rotation={[0, idx === 0 ? 0.32 : -0.32, 0]}
              >
                <meshStandardMaterial color="#B91C1C" roughness={0.55} metalness={0.08} />
              </RoundedBox>
            ))}
            {[-0.075, 0.075].map((zSlot, idx) => (
              <mesh key={idx} position={[-0.044, 0.62, zSlot]}>
                <boxGeometry args={[0.012, 0.075, 0.055]} />
                <meshStandardMaterial color="#991B1B" roughness={0.45} metalness={0.2} />
              </mesh>
            ))}
            <group position={[-0.068, 0.16, 0]}>
              <RoundedBox args={[0.075, 0.16, 0.28]} radius={0.024} smoothness={2}>
                <meshStandardMaterial color="#1a1d24" roughness={0.72} />
              </RoundedBox>
              <mesh position={[-0.036, 0, 0]}>
                <boxGeometry args={[0.008, 0.032, 0.24]} />
                <meshStandardMaterial color="#DC2626" roughness={0.55} />
              </mesh>
            </group>
            <group position={[-0.064, 0.69, 0]}>
              <RoundedBox args={[0.072, 0.13, 0.23]} radius={0.024} smoothness={2}>
                <meshStandardMaterial color="#1a1d24" roughness={0.72} />
              </RoundedBox>
              <mesh position={[-0.034, 0, 0]}>
                <boxGeometry args={[0.008, 0.025, 0.18]} />
                <meshStandardMaterial color="#DC2626" roughness={0.55} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
