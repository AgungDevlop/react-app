import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { AppLang } from "../../context/LanguageContext";
import { createAvatarFaceTexture, type AvatarExpression } from "./avatarTextures";
import { createAvatarShirtTexture } from "./textures";
import { agungVoice } from "./voiceEngine";
import type { CharacterActivity, HoverInfo, RestingActivity } from "./types";

interface AgungAvatar3DProps {
  lang: AppLang;
  visible: boolean;
  activity: CharacterActivity;
  targetActivity: RestingActivity;
  expression: AvatarExpression;
  chairSpinAngle: number;
  liveChairYawRef: MutableRefObject<number>;
  lofiPlaying: boolean;
  wearingEarphones: boolean;
  isBirthday: boolean;
  isSpeaking: boolean;
  speechText: string | null;
  showActions: boolean;
  onDisturb: () => void;
  onFlipWallSwitch: () => void;
  onDoorOpenForFetch: () => void;
  onDoorCloseAfterFetch: () => void;
  onPutOnEarphones: () => void;
  onTransitionComplete: () => void;
  onCommandActivity: (next: RestingActivity) => void;
  onSpinChair: () => void;
  onSitAtPC: () => void;
  onHoverChange: (info: HoverInfo | null) => void;
}

const SKIN_HEX = "#E7A762";
const SKIN_SHADE = "#CC8844";
const HAIR_HEX = "#15151A";
const SHIRT_HEX = "#15161A";
const PANTS_HEX = "#1D202A";

const CURL_CLUSTERS: { pos: [number, number, number]; r: number }[] = [
  { pos: [0.0, 0.118, -0.008], r: 0.044 },
  { pos: [0.046, 0.11, -0.01], r: 0.038 },
  { pos: [-0.046, 0.11, -0.01], r: 0.038 },
  { pos: [0.028, 0.114, 0.04], r: 0.036 },
  { pos: [-0.028, 0.114, 0.04], r: 0.036 },
  { pos: [0.034, 0.106, -0.052], r: 0.037 },
  { pos: [-0.034, 0.106, -0.052], r: 0.037 },
  { pos: [0.0, 0.104, -0.068], r: 0.038 },
  { pos: [0.0, 0.094, 0.078], r: 0.031 },
  { pos: [0.042, 0.092, 0.074], r: 0.029 },
  { pos: [-0.042, 0.092, 0.074], r: 0.029 },
  { pos: [0.072, 0.078, 0.05], r: 0.027 },
  { pos: [-0.072, 0.078, 0.05], r: 0.027 },
  { pos: [0.022, 0.078, 0.094], r: 0.02 },
  { pos: [-0.024, 0.076, 0.092], r: 0.019 },
  { pos: [0.056, 0.076, 0.078], r: 0.021 },
  { pos: [-0.056, 0.076, 0.078], r: 0.021 },
  { pos: [0.084, 0.09, 0.008], r: 0.029 },
  { pos: [-0.084, 0.09, 0.008], r: 0.029 },
  { pos: [0.082, 0.084, -0.038], r: 0.029 },
  { pos: [-0.082, 0.084, -0.038], r: 0.029 },
  { pos: [0.046, 0.078, -0.082], r: 0.032 },
  { pos: [-0.046, 0.078, -0.082], r: 0.032 },
  { pos: [0.0, 0.068, -0.094], r: 0.032 },
];

const CHAIR_WORLD = new THREE.Vector3(-0.76, 0, -0.78);
const BEDSIDE_WORLD = new THREE.Vector3(0.16, 0, -0.68);
const SWITCH_WORLD = new THREE.Vector3(-0.5, 0, 1.38);
const DOOR_INSIDE_WORLD = new THREE.Vector3(-0.96, 0, 1.32);
const DOOR_OUTSIDE_WORLD = new THREE.Vector3(-1.08, 0, 2.34);

const _walkDelta = new THREE.Vector3();

function damp(curr: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.damp(curr, target, lambda, dt);
}

function normalizeAngle(rad: number): number {
  let a = (rad + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

function dampAngle(curr: number, target: number, lambda: number, dt: number): number {
  const diff = normalizeAngle(target - curr);
  return curr + diff * (1 - Math.exp(-lambda * dt));
}

function smootherstep(x: number): number {
  const k = THREE.MathUtils.clamp(x, 0, 1);
  return k * k * k * (k * (k * 6 - 15) + 10);
}

function isSeatedActivity(act: CharacterActivity): boolean {
  return act === "coding" || act === "eating" || act === "stretching" || act === "phone_break";
}

/**
 * Cinema-Grade Fluid 3D Character of Agung Putra:
 * - Anatomically grounded 4-stage wake-up & lying-down choreography (zero floating, natural weight shifts)
 * - Live Camera-Tracking Chair + Body + Head Eye-Contact whenever Agung speaks while seated!
 * - Shared 60 FPS `liveChairYawRef` keeping Gaming Chair & Agung 100% locked together during spins & camera turns
 * - Organic burst/pause coding + mouse motion, breakfast eating, ergonomic stretch, phone break & Lofi groove
 * - Real-time Web Audio AnalyserNode lip-sync driven by studio neural male voice (`id-ID-ArdiNeural` / `en-US-AndrewNeural`)
 */
export const AgungAvatar3D = ({
  lang,
  visible,
  activity,
  targetActivity,
  expression,
  chairSpinAngle,
  liveChairYawRef,
  lofiPlaying,
  wearingEarphones,
  isBirthday,
  isSpeaking,
  speechText,
  showActions,
  onDisturb,
  onFlipWallSwitch,
  onDoorOpenForFetch,
  onDoorCloseAfterFetch,
  onPutOnEarphones,
  onTransitionComplete,
  onCommandActivity,
  onSpinChair,
  onSitAtPC,
  onHoverChange,
}: AgungAvatar3DProps) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRigRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftShinRef = useRef<THREE.Group>(null);
  const rightShinRef = useRef<THREE.Group>(null);

  const blanketGroupRef = useRef<THREE.Group>(null);
  const bubbleGroupRef = useRef<THREE.Group>(null);
  const headMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const [hovered, setHovered] = useState(false);

  const prevActivityRef = useRef<CharacterActivity | null>(null);
  const prevManualSpinRef = useRef(chairSpinAngle);
  const manualSpinHoldUntilRef = useRef(0);
  const initializedPoseRef = useRef(false);
  const walkPosRef = useRef(
    new THREE.Vector3(
      activity === "sleeping" ? 1.12 : CHAIR_WORLD.x,
      0,
      activity === "sleeping" ? -0.16 : CHAIR_WORLD.z
    )
  );
  const walkPhaseRef = useRef(0);
  const walkElapsedRef = useRef(0);
  const transitionElapsedRef = useRef(0);
  const transitionFiredRef = useRef(false);
  const switchClickedRef = useRef(false);
  const doorActionFiredRef = useRef(false);
  const outsidePauseElapsedRef = useRef(0);
  const blanketOpenRef = useRef(activity === "sleeping" ? 0 : 1);

  const faceTextures = useMemo(
    () => ({
      neutral: createAvatarFaceTexture("neutral"),
      happy: createAvatarFaceTexture("happy"),
      sleeping: createAvatarFaceTexture("sleeping"),
      eating: createAvatarFaceTexture("eating"),
      angry: createAvatarFaceTexture("angry"),
      birthday: createAvatarFaceTexture("birthday"),
      talk_mid: createAvatarFaceTexture("talk_mid"),
      talk_open: createAvatarFaceTexture("talk_open"),
      angry_talk: createAvatarFaceTexture("angry_talk"),
    }),
    []
  );

  const shirtTex = useMemo(() => createAvatarShirtTexture(), []);

  const torsoGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.115, 0.01),
      new THREE.Vector2(0.122, 0.06),
      new THREE.Vector2(0.114, 0.16),
      new THREE.Vector2(0.132, 0.28),
      new THREE.Vector2(0.146, 0.37),
      new THREE.Vector2(0.124, 0.415),
      new THREE.Vector2(0.056, 0.43),
      new THREE.Vector2(0.0, 0.43),
    ];
    return new THREE.LatheGeometry(pts, 20);
  }, []);

  const chestPrintGeo = useMemo(
    () => new THREE.CylinderGeometry(0.141, 0.121, 0.22, 16, 1, true, -0.72, 1.44),
    []
  );

  const silverChainGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.055, 0.415, 0.01),
      new THREE.Vector3(-0.048, 0.368, 0.088),
      new THREE.Vector3(0.0, 0.322, 0.106),
      new THREE.Vector3(0.048, 0.368, 0.088),
      new THREE.Vector3(0.055, 0.415, 0.01),
    ]);
    return new THREE.TubeGeometry(curve, 20, 0.0042, 8, false);
  }, []);

  const { duvetShellGeo, duvetCuffGeo } = useMemo(() => {
    const shell = new THREE.CylinderGeometry(
      0.56,
      0.58,
      1.18,
      20,
      1,
      true,
      -Math.PI * 0.42,
      Math.PI * 0.84
    );
    shell.rotateX(Math.PI / 2);

    const cuff = new THREE.CylinderGeometry(
      0.572,
      0.572,
      0.16,
      20,
      1,
      true,
      -Math.PI * 0.42,
      Math.PI * 0.84
    );
    cuff.rotateX(Math.PI / 2);

    return { duvetShellGeo: shell, duvetCuffGeo: cuff };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(faceTextures).forEach((t) => t.dispose());
      shirtTex.dispose();
      torsoGeometry.dispose();
      chestPrintGeo.dispose();
      silverChainGeo.dispose();
      duvetShellGeo.dispose();
      duvetCuffGeo.dispose();
    };
  }, [
    faceTextures,
    shirtTex,
    torsoGeometry,
    chestPrintGeo,
    silverChainGeo,
    duvetShellGeo,
    duvetCuffGeo,
  ]);

  useFrame(({ camera, clock }, delta) => {
    if (!rootRef.current || !bodyRigRef.current) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    // Detect when user explicitly clicked to spin the gaming chair (briefly prioritize manual spin!)
    if (prevManualSpinRef.current !== chairSpinAngle) {
      prevManualSpinRef.current = chairSpinAngle;
      manualSpinHoldUntilRef.current = t + 1.35;
    }

    // =========================================================================
    // 0. SYNCHRONOUS INITIAL POSE & ACTIVITY TRANSITION INIT
    // =========================================================================
    if (!initializedPoseRef.current) {
      initializedPoseRef.current = true;
      if (activity === "sleeping") {
        rootRef.current.position.set(1.12, 0.43, -0.16);
        rootRef.current.rotation.set(-Math.PI / 2, 0.08, 0.22);
        bodyRigRef.current.position.y = 0.72;
        blanketOpenRef.current = 0;
        if (bubbleGroupRef.current) bubbleGroupRef.current.position.set(1.12, 0.92, -1.3);
      } else {
        rootRef.current.position.set(CHAIR_WORLD.x, 0, CHAIR_WORLD.z);
        rootRef.current.rotation.set(0, -Math.PI / 2 + chairSpinAngle, 0);
        liveChairYawRef.current = chairSpinAngle;
        bodyRigRef.current.position.y = 0.565;
        blanketOpenRef.current = 1;
        if (bubbleGroupRef.current) {
          bubbleGroupRef.current.position.set(CHAIR_WORLD.x, 1.56, CHAIR_WORLD.z);
        }
      }
    }

    if (prevActivityRef.current !== activity) {
      const prevAct = prevActivityRef.current;
      prevActivityRef.current = activity;
      transitionElapsedRef.current = 0;
      transitionFiredRef.current = false;
      switchClickedRef.current = false;
      doorActionFiredRef.current = false;
      outsidePauseElapsedRef.current = 0;
      walkElapsedRef.current = 0;

      if (
        activity === "walking_to_switch" ||
        activity === "walking" ||
        activity === "walking_to_door" ||
        activity === "exiting_for_earphones" ||
        activity === "returning_with_earphones"
      ) {
        const cx = rootRef.current.position.x;
        const cz = rootRef.current.position.z;
        const validPos = Math.abs(cx) < 1.65 && cz > -1.7 && cz < 2.65;
        if (validPos && prevAct !== null) {
          walkPosRef.current.set(cx, 0, cz);
        } else if (activity === "walking_to_switch" || activity === "walking_to_door") {
          walkPosRef.current.copy(targetActivity === "sleeping" ? CHAIR_WORLD : BEDSIDE_WORLD);
        } else if (activity === "exiting_for_earphones") {
          walkPosRef.current.copy(DOOR_INSIDE_WORLD);
        } else if (activity === "returning_with_earphones") {
          walkPosRef.current.copy(DOOR_OUTSIDE_WORLD);
        } else {
          walkPosRef.current.copy(SWITCH_WORLD);
        }
        rootRef.current.rotation.y = normalizeAngle(rootRef.current.rotation.y);
      } else if (isSeatedActivity(activity) && prevAct !== null && !isSeatedActivity(prevAct)) {
        liveChairYawRef.current = chairSpinAngle;
      }
    }

    // =========================================================================
    // 1. ANIMATED QUILTED DUVET BLANKET
    // =========================================================================
    let desiredBlanketOpen = 1;
    if (activity === "sleeping") {
      desiredBlanketOpen = 0;
    } else if (activity === "waking_up") {
      desiredBlanketOpen = smootherstep((transitionElapsedRef.current - 0.12) / 0.85);
    } else if (activity === "lying_down") {
      desiredBlanketOpen = 1 - smootherstep((transitionElapsedRef.current - 1.5) / 0.95);
    }

    blanketOpenRef.current = damp(blanketOpenRef.current, desiredBlanketOpen, 5.2, dt);
    const bOpen = blanketOpenRef.current;

    if (blanketGroupRef.current) {
      const breath = activity === "sleeping" ? Math.sin(t * 1.35) * 0.014 : 0;
      blanketGroupRef.current.position.set(
        1.06,
        0.345 + (1 - bOpen) * 0.025,
        THREE.MathUtils.lerp(-0.56, -0.14, bOpen)
      );
      blanketGroupRef.current.scale.set(
        1.12,
        THREE.MathUtils.lerp(0.38, 0.24, bOpen) + breath,
        THREE.MathUtils.lerp(1.0, 0.42, bOpen)
      );
    }

    // =========================================================================
    // 2. TARGET POSE BY ACTIVITY (ANATOMICALLY GROUNDED + CAMERA EYE-CONTACT!)
    // =========================================================================
    let rootX = CHAIR_WORLD.x;
    let rootY = 0;
    let rootZ = CHAIR_WORLD.z;
    let rootRotX = 0;
    let rootRotY = -Math.PI / 2;
    let rootRotZ = 0;
    let hipY = 0.565;
    let lockYawDirect = false;

    let torsoRotX = 0.07;
    let torsoRotY = 0;
    let torsoRotZ = 0;
    let headRotX = 0;
    let headRotY = 0;
    let headRotZ = 0;

    let lArmX = 0;
    let lArmZ = 0.1;
    let rArmX = 0;
    let rArmZ = -0.1;
    let lForeX = -0.2;
    let lForeZ = 0;
    let rForeX = -0.2;
    let rForeZ = 0;

    let lLegX = 0;
    let lLegZ = 0;
    let rLegX = 0;
    let rLegZ = 0;
    let lShinX = 0;
    let rShinX = 0;

    const breathCycle = Math.sin(t * 1.75);
    const isVibingMusic = lofiPlaying || wearingEarphones;
    const lofiGroove = isVibingMusic && isSeatedActivity(activity) ? Math.sin(t * 4.2) : 0;

    if (activity === "sleeping") {
      rootX = 1.12;
      rootY = 0.43;
      rootZ = -0.16;
      rootRotX = -Math.PI / 2;
      rootRotY = 0.08;
      rootRotZ = isSpeaking ? 0.14 : 0.22;
      hipY = 0.72;

      torsoRotX = 0.03 + breathCycle * 0.008;
      torsoRotZ = breathCycle * 0.012;

      if (isSpeaking) {
        const wave = Math.sin(t * 4.2) * 0.14;
        headRotX = -0.24 + Math.sin(t * 6.5) * 0.025;
        headRotY = -0.36;
        headRotZ = 0.1;

        rArmX = -2.0;
        rArmZ = -0.24;
        rForeX = -1.1;

        lArmX = -0.78 + wave * 0.55;
        lArmZ = 0.26 + wave * 0.4;
        lForeX = -0.92 + wave;
      } else {
        headRotX = -0.14;
        headRotY = -0.26 + Math.sin(t * 0.4) * 0.035;
        headRotZ = 0.15;

        rArmX = -2.05;
        rArmZ = -0.25;
        rForeX = -1.15;

        lArmX = -0.35;
        lArmZ = 0.24;
        lForeX = -0.68;
      }

      lLegX = -0.42;
      lShinX = 0.68;
      rLegX = -0.22;
      rShinX = 0.36;
    } else if (activity === "waking_up") {
      // GROUNDED 4-STAGE CINEMATIC WAKE-UP (2.90s — pelvis stays solidly ON mattress y=0.43, zero floating!)
      transitionElapsedRef.current += dt;
      const p = THREE.MathUtils.clamp(transitionElapsedRef.current / 2.9, 0, 1);

      if (p < 0.26) {
        // Stage 1: Roll softly onto back on mattress, lift chin, sweep blanket back with left arm
        const k = smootherstep(p / 0.26);
        rootX = THREE.MathUtils.lerp(1.12, 1.0, k);
        rootY = THREE.MathUtils.lerp(0.43, 0.42, k);
        rootZ = THREE.MathUtils.lerp(-0.16, -0.34, k);
        rootRotX = THREE.MathUtils.lerp(-Math.PI / 2, -1.2, k);
        rootRotY = THREE.MathUtils.lerp(0.08, -0.48, k);
        rootRotZ = THREE.MathUtils.lerp(0.22, 0.04, k);
        hipY = THREE.MathUtils.lerp(0.72, 0.64, k);

        torsoRotX = THREE.MathUtils.lerp(0.03, 0.24, k);
        headRotX = THREE.MathUtils.lerp(-0.14, 0.2, k);
        headRotY = THREE.MathUtils.lerp(-0.26, -0.1, k);

        lArmX = THREE.MathUtils.lerp(-0.35, -1.2, Math.sin(k * Math.PI * 0.85));
        lArmZ = 0.24;
        lForeX = THREE.MathUtils.lerp(-0.68, -0.4, k);

        rArmX = THREE.MathUtils.lerp(-2.05, -0.42, k);
        rArmZ = -0.22;
        rForeX = THREE.MathUtils.lerp(-1.15, -0.65, k);

        lLegX = THREE.MathUtils.lerp(-0.42, -0.78, k);
        rLegX = THREE.MathUtils.lerp(-0.22, -0.68, k);
        lShinX = THREE.MathUtils.lerp(0.68, 0.96, k);
        rShinX = THREE.MathUtils.lerp(0.36, 0.88, k);
      } else if (p < 0.56) {
        // Stage 2: Smooth pivot & sit solidly ON mattress edge (world pelvis y = 0 + 0.43 = 0.43!)
        const k = smootherstep((p - 0.26) / 0.3);
        rootX = THREE.MathUtils.lerp(1.0, 0.44, k);
        rootY = THREE.MathUtils.lerp(0.42, 0.0, k);
        rootZ = THREE.MathUtils.lerp(-0.34, -0.68, k);
        rootRotX = THREE.MathUtils.lerp(-1.2, 0.0, k);
        rootRotY = THREE.MathUtils.lerp(-0.48, -Math.PI / 2, k);
        rootRotZ = THREE.MathUtils.lerp(0.04, 0.0, k);
        hipY = THREE.MathUtils.lerp(0.64, 0.43, k);

        torsoRotX = THREE.MathUtils.lerp(0.24, 0.14, k);
        headRotX = THREE.MathUtils.lerp(0.2, 0.06, k);
        headRotY = THREE.MathUtils.lerp(-0.1, 0.05, k);

        // Brace hands softly on bed edge as feet swing over
        rArmX = THREE.MathUtils.lerp(-0.42, 0.14, k);
        rArmZ = -0.2;
        rForeX = THREE.MathUtils.lerp(-0.65, -0.24, k);
        lArmX = THREE.MathUtils.lerp(-0.85, -0.22, k);
        lArmZ = 0.18;
        lForeX = THREE.MathUtils.lerp(-0.4, -0.65, k);

        lLegX = THREE.MathUtils.lerp(-0.78, -1.42, k);
        rLegX = THREE.MathUtils.lerp(-0.68, -1.36, k);
        lShinX = THREE.MathUtils.lerp(0.96, 1.44, k);
        rShinX = THREE.MathUtils.lerp(0.88, 1.38, k);
      } else if (p < 0.77) {
        // Stage 3: Plant sneakers firmly on tiles & lean torso forward (natural human stand-up weight shift!)
        const k = smootherstep((p - 0.56) / 0.21);
        const lean = Math.sin(k * Math.PI);
        rootX = THREE.MathUtils.lerp(0.44, 0.28, k);
        rootY = 0;
        rootZ = -0.68;
        rootRotX = 0;
        rootRotY = -Math.PI / 2;
        hipY = THREE.MathUtils.lerp(0.43, 0.54, k);

        torsoRotX = 0.14 + lean * 0.26;
        headRotX = -0.08 * lean;

        lArmX = -0.22 - lean * 0.34;
        rArmX = 0.14 - lean * 0.46;
        lArmZ = 0.14;
        rArmZ = -0.14;
        lForeX = -0.42;
        rForeX = -0.38;

        lLegX = THREE.MathUtils.lerp(-1.42, -0.84, k);
        rLegX = THREE.MathUtils.lerp(-1.36, -0.76, k);
        lShinX = THREE.MathUtils.lerp(1.44, 0.94, k);
        rShinX = THREE.MathUtils.lerp(1.38, 0.86, k);
      } else {
        // Stage 4: Smooth knee extension up to standing height at BEDSIDE_WORLD & graceful chest settle
        const k = smootherstep((p - 0.77) / 0.23);
        rootX = THREE.MathUtils.lerp(0.28, BEDSIDE_WORLD.x, k);
        rootY = 0;
        rootZ = BEDSIDE_WORLD.z;
        rootRotX = 0;
        rootRotY = -Math.PI / 2;
        hipY = THREE.MathUtils.lerp(0.54, 0.72, k);

        torsoRotX = THREE.MathUtils.lerp(0.16, 0.04, k);
        headRotX = THREE.MathUtils.lerp(-0.04, 0.0, k);
        lArmX = THREE.MathUtils.lerp(-0.34, -0.04, k);
        rArmX = THREE.MathUtils.lerp(-0.26, -0.04, k);
        lForeX = THREE.MathUtils.lerp(-0.42, -0.2, k);
        rForeX = THREE.MathUtils.lerp(-0.38, -0.2, k);

        lLegX = THREE.MathUtils.lerp(-0.84, 0, k);
        rLegX = THREE.MathUtils.lerp(-0.76, 0, k);
        lShinX = THREE.MathUtils.lerp(0.94, 0.06, k);
        rShinX = THREE.MathUtils.lerp(0.86, 0.06, k);
      }

      if (p >= 1 && !transitionFiredRef.current) {
        transitionFiredRef.current = true;
        queueMicrotask(onTransitionComplete);
      }
    } else if (activity === "lying_down") {
      // GROUNDED 4-STAGE LYING DOWN (2.65s — zero floating, natural sit-down -> swing legs -> pull duvet!)
      transitionElapsedRef.current += dt;
      const p = THREE.MathUtils.clamp(transitionElapsedRef.current / 2.65, 0, 1);

      if (p < 0.34) {
        // Stage 1: Forward-lean controlled sit onto mattress edge (rootY = 0, hipY = 0.43)
        const k = smootherstep(p / 0.34);
        const lean = Math.sin(k * Math.PI);
        rootX = THREE.MathUtils.lerp(BEDSIDE_WORLD.x, 0.44, k);
        rootY = 0;
        rootZ = -0.68;
        rootRotX = 0;
        rootRotY = -Math.PI / 2;
        hipY = THREE.MathUtils.lerp(0.72, 0.43, k);

        torsoRotX = 0.05 + lean * 0.25;
        lLegX = -1.4 * k;
        rLegX = -1.34 * k;
        lShinX = 1.42 * k;
        rShinX = 1.36 * k;
        lArmX = -0.28 * k;
        rArmX = 0.14 * k;
        lForeX = -0.4;
        rForeX = -0.32;
      } else if (p < 0.68) {
        // Stage 2: Swing legs smoothly onto mattress & recline torso softly
        const k = smootherstep((p - 0.34) / 0.34);
        rootX = THREE.MathUtils.lerp(0.44, 1.02, k);
        rootY = THREE.MathUtils.lerp(0.0, 0.42, k);
        rootZ = THREE.MathUtils.lerp(-0.68, -0.24, k);
        rootRotX = THREE.MathUtils.lerp(0.0, -1.28, k);
        rootRotY = THREE.MathUtils.lerp(-Math.PI / 2, -0.2, k);
        rootRotZ = THREE.MathUtils.lerp(0.0, 0.12, k);
        hipY = THREE.MathUtils.lerp(0.43, 0.7, k);

        torsoRotX = THREE.MathUtils.lerp(0.14, 0.06, k);
        lLegX = THREE.MathUtils.lerp(-1.4, -0.56, k);
        rLegX = THREE.MathUtils.lerp(-1.34, -0.36, k);
        lShinX = THREE.MathUtils.lerp(1.42, 0.8, k);
        rShinX = THREE.MathUtils.lerp(1.36, 0.52, k);
        lArmX = THREE.MathUtils.lerp(-0.28, -0.95, k);
        rArmX = THREE.MathUtils.lerp(0.14, -1.4, k);
        lForeX = -0.58;
        rForeX = -0.9;
      } else {
        // Stage 3: Roll cozy onto side, tuck pillow arm, pull duvet up
        const k = smootherstep((p - 0.68) / 0.32);
        rootX = THREE.MathUtils.lerp(1.02, 1.12, k);
        rootY = THREE.MathUtils.lerp(0.42, 0.43, k);
        rootZ = THREE.MathUtils.lerp(-0.24, -0.16, k);
        rootRotX = THREE.MathUtils.lerp(-1.28, -Math.PI / 2, k);
        rootRotY = THREE.MathUtils.lerp(-0.2, 0.08, k);
        rootRotZ = THREE.MathUtils.lerp(0.12, 0.22, k);
        hipY = THREE.MathUtils.lerp(0.7, 0.72, k);

        torsoRotX = 0.03;
        headRotX = THREE.MathUtils.lerp(0.04, -0.14, k);
        headRotY = THREE.MathUtils.lerp(-0.08, -0.26, k);
        headRotZ = 0.15 * k;

        lArmX = THREE.MathUtils.lerp(-0.95, -0.35, k);
        lArmZ = 0.24;
        lForeX = -0.68;
        rArmX = THREE.MathUtils.lerp(-1.4, -2.05, k);
        rArmZ = -0.25;
        rForeX = -1.15;

        lLegX = THREE.MathUtils.lerp(-0.56, -0.42, k);
        rLegX = THREE.MathUtils.lerp(-0.36, -0.22, k);
        lShinX = THREE.MathUtils.lerp(0.8, 0.68, k);
        rShinX = THREE.MathUtils.lerp(0.52, 0.36, k);
      }

      if (p >= 1 && !transitionFiredRef.current) {
        transitionFiredRef.current = true;
        queueMicrotask(onTransitionComplete);
      }
    } else if (
      activity === "walking_to_switch" ||
      activity === "walking" ||
      activity === "walking_to_door" ||
      activity === "exiting_for_earphones" ||
      activity === "returning_with_earphones"
    ) {
      walkElapsedRef.current += dt;
      const dest =
        activity === "walking_to_switch"
          ? SWITCH_WORLD
          : activity === "walking_to_door" || activity === "returning_with_earphones"
          ? DOOR_INSIDE_WORLD
          : activity === "exiting_for_earphones"
          ? DOOR_OUTSIDE_WORLD
          : targetActivity === "sleeping"
          ? BEDSIDE_WORLD
          : CHAIR_WORLD;

      _walkDelta.copy(dest).sub(walkPosRef.current);
      _walkDelta.y = 0;
      const dist = _walkDelta.length();

      const accel = THREE.MathUtils.clamp(walkElapsedRef.current / 0.3, 0.3, 1.0);
      const decel = THREE.MathUtils.clamp(dist / 0.4, 0.28, 1.0);
      const gaitScale = accel * decel;

      if (dist < 0.055) {
        walkPosRef.current.copy(dest);
        if (activity === "exiting_for_earphones") {
          // Pause briefly outside doorway while grabbing earphones!
          outsidePauseElapsedRef.current += dt;
          if (outsidePauseElapsedRef.current >= 0.7 && !doorActionFiredRef.current) {
            doorActionFiredRef.current = true;
            queueMicrotask(onPutOnEarphones);
          }
          if (outsidePauseElapsedRef.current >= 0.95 && !transitionFiredRef.current) {
            transitionFiredRef.current = true;
            queueMicrotask(onTransitionComplete);
          }
        } else if (!transitionFiredRef.current) {
          transitionFiredRef.current = true;
          queueMicrotask(onTransitionComplete);
        }
      } else {
        const speed = 0.98 * gaitScale;
        const step = Math.min(dist, dt * speed);
        _walkDelta.multiplyScalar(1 / dist);
        walkPosRef.current.addScaledVector(_walkDelta, step);
        walkPhaseRef.current += dt * (7.6 * (0.45 + 0.55 * gaitScale));
      }

      const wp = walkPhaseRef.current;
      const activeStride = dist < 0.055 ? 0 : gaitScale;
      const s = Math.sin(wp) * activeStride;
      const armLag = Math.sin(wp - 0.38) * activeStride;

      const yaw =
        dist > 0.06
          ? Math.atan2(dest.x - walkPosRef.current.x, dest.z - walkPosRef.current.z)
          : activity === "walking_to_switch" ||
            activity === "walking_to_door" ||
            activity === "exiting_for_earphones"
          ? 0
          : activity === "returning_with_earphones"
          ? Math.PI
          : -Math.PI / 2;

      rootX = walkPosRef.current.x;
      rootY = Math.abs(Math.sin(wp)) * 0.025 * activeStride;
      rootZ = walkPosRef.current.z;
      rootRotY = yaw;
      hipY = 0.72;

      torsoRotX = 0.05 * activeStride;
      torsoRotY = -s * 0.095;
      torsoRotZ = Math.cos(wp) * 0.03 * activeStride;
      headRotY = s * 0.055;

      lLegX = s * 0.52;
      rLegX = -s * 0.52;
      lShinX = 0.06 + Math.max(0, -Math.cos(wp)) * 0.6 * activeStride;
      rShinX = 0.06 + Math.max(0, Math.cos(wp)) * 0.6 * activeStride;

      lArmX = -armLag * 0.44;
      rArmX = armLag * 0.44;
      lArmZ = 0.095;
      rArmZ = -0.095;
      lForeX = -0.26 - Math.max(0, armLag) * 0.22;
      rForeX = -0.26 - Math.max(0, -armLag) * 0.22;
    } else if (activity === "opening_door") {
      // CINEMATIC DOOR OPEN: Reach to silver lever -> press down -> push door smoothly outward!
      transitionElapsedRef.current += dt;
      const p = THREE.MathUtils.clamp(transitionElapsedRef.current / 1.2, 0, 1);

      rootX = DOOR_INSIDE_WORLD.x;
      rootY = 0;
      rootZ = DOOR_INSIDE_WORLD.z + smootherstep((p - 0.55) / 0.45) * 0.08;
      rootRotY = 0.14 * Math.sin(p * Math.PI); // Slight body lean toward silver handle on right
      hipY = 0.72;

      const reach = p < 0.35 ? smootherstep(p / 0.35) : p < 0.75 ? 1 : 1 - smootherstep((p - 0.75) / 0.25);
      const pressDip = p >= 0.28 && p <= 0.52 ? Math.sin(((p - 0.28) / 0.24) * Math.PI) : 0;
      const pushOut = p >= 0.45 ? smootherstep((p - 0.45) / 0.45) : 0;

      torsoRotX = 0.08 * reach + 0.06 * pushOut;
      torsoRotY = -0.18 * reach + 0.12 * pushOut;
      headRotX = 0.06 * reach;

      // Right hand reaches cleanly to lever handle, presses downward, then pushes door outward!
      rArmX = -1.16 * reach + 0.18 * pressDip - 0.22 * pushOut;
      rArmZ = -0.1 + 0.12 * reach;
      rForeX = -0.45 * reach + 0.25 * pushOut;
      rForeZ = 0.12 * reach;
      lArmX = -0.08;
      lForeX = -0.24;

      if (p >= 0.36 && !doorActionFiredRef.current) {
        doorActionFiredRef.current = true;
        queueMicrotask(onDoorOpenForFetch);
      }
      if (p >= 1 && !transitionFiredRef.current) {
        transitionFiredRef.current = true;
        queueMicrotask(onTransitionComplete);
      }
    } else if (activity === "closing_door") {
      // CINEMATIC DOOR CLOSE: Turn smoothly back toward doorway -> reach & pull door shut!
      transitionElapsedRef.current += dt;
      const p = THREE.MathUtils.clamp(transitionElapsedRef.current / 1.05, 0, 1);
      const reach = Math.sin(smootherstep(p) * Math.PI);

      rootX = DOOR_INSIDE_WORLD.x;
      rootY = 0;
      rootZ = DOOR_INSIDE_WORLD.z;
      rootRotY = 0.05; // Facing doorway (+Z)
      hipY = 0.72;

      torsoRotX = 0.08 * reach;
      torsoRotY = -0.14 * reach;
      headRotX = 0.04 * reach;

      rArmX = -1.25 * reach;
      rArmZ = -0.08;
      rForeX = -0.42 * reach;
      lArmX = -0.1;
      lForeX = -0.24;

      if (p >= 0.38 && !doorActionFiredRef.current) {
        doorActionFiredRef.current = true;
        queueMicrotask(onDoorCloseAfterFetch);
      }
      if (p >= 1 && !transitionFiredRef.current) {
        transitionFiredRef.current = true;
        queueMicrotask(onTransitionComplete);
      }
    } else if (activity === "flipping_switch") {
      transitionElapsedRef.current += dt;
      const p = THREE.MathUtils.clamp(transitionElapsedRef.current / 0.85, 0, 1);
      const reach = Math.sin(smootherstep(p) * Math.PI);

      rootX = SWITCH_WORLD.x;
      rootY = 0;
      rootZ = SWITCH_WORLD.z;
      rootRotY = 0;
      hipY = 0.72;

      torsoRotX = 0.07 * reach;
      torsoRotY = -0.14 * reach;
      headRotX = -0.11 * reach;

      rArmX = -1.48 * reach;
      rForeX = -0.32 * reach;
      rArmZ = -0.06;
      lArmX = -0.08;
      lForeX = -0.22;

      if (p >= 0.48 && !switchClickedRef.current) {
        switchClickedRef.current = true;
        queueMicrotask(onFlipWallSwitch);
      }
      if (p >= 1 && !transitionFiredRef.current) {
        transitionFiredRef.current = true;
        queueMicrotask(onTransitionComplete);
      }
    } else {
      // =======================================================================
      // SEATED AT GAMING CHAIR WITH LIVE CAMERA-TRACKING CHAIR + EYE-CONTACT!!
      // =======================================================================
      lockYawDirect = true;

      // Exact live 3D angle from Agung's chair/head toward the user's current camera orbit!
      const toCamX = camera.position.x - CHAIR_WORLD.x;
      const toCamZ = camera.position.z - CHAIR_WORLD.z;
      const camHorizDist = Math.hypot(toCamX, toCamZ);
      const camWorldYaw = Math.atan2(toCamX, toCamZ);
      const headWorldY = 1.18;
      const camPitch = THREE.MathUtils.clamp(
        -Math.atan2(camera.position.y - headWorldY, Math.max(0.35, camHorizDist)),
        -0.32,
        0.26
      );

      // Should Agung & his gaming chair swivel toward the camera?
      // NEVER swivel the chair while Agung is eating his meal (stays neatly facing his plate & desk)!
      const isEngagingCamera = Boolean(isSpeaking || speechText);
      const isMealLocked = activity === "eating";
      const manualSpinActive = t < manualSpinHoldUntilRef.current && !isMealLocked;

      const prevChairYaw = liveChairYawRef.current;
      if (isMealLocked) {
        // Always stay neatly aligned facing the desk & breakfast plate while eating!
        liveChairYawRef.current = dampAngle(liveChairYawRef.current, 0, 6.5, dt);
      } else if (isEngagingCamera && !manualSpinActive) {
        // Ergonomic conversational chair turn toward camera (clamped so knees never twist into desk frame!)
        const desiredChairYaw = THREE.MathUtils.clamp(
          normalizeAngle(camWorldYaw + Math.PI / 2),
          -1.35,
          1.55
        );
        liveChairYawRef.current = dampAngle(liveChairYawRef.current, desiredChairYaw, 4.6, dt);
      } else {
        liveChairYawRef.current = damp(liveChairYawRef.current, chairSpinAngle, 6.8, dt);
      }

      const activeChairYaw = liveChairYawRef.current;
      const spinVelocity = (activeChairYaw - prevChairYaw) / Math.max(dt, 0.001);

      const bodyWorldYaw = -Math.PI / 2 + activeChairYaw;
      const yawToCamera = normalizeAngle(camWorldYaw - bodyWorldYaw);
      const facingDesk = Math.cos(activeChairYaw) > 0.82 && (!isEngagingCamera || isMealLocked);

      rootX = CHAIR_WORLD.x;
      rootY = 0;
      rootZ = CHAIR_WORLD.z;
      rootRotY = bodyWorldYaw;
      hipY = 0.565;

      // Natural relaxed human seated legs: subtle V-spread & asymmetrical knee stance (zero stiff parallel mannequin legs!)
      const spinLift = THREE.MathUtils.clamp(Math.abs(spinVelocity) * 0.06, 0, 0.24);
      const subtleFootTap = isVibingMusic ? Math.sin(t * 4.2) * 0.035 : Math.sin(t * 0.45) * 0.015;
      const seatedShift = Math.sin(t * 0.28); // Slow organic weight-shift cycle every ~22s

      lLegX = -1.45 + spinLift * 0.3 + subtleFootTap * 0.3;
      rLegX = -1.52 + spinLift * 0.3;
      lLegZ = 0.085;
      rLegZ = -0.095;
      lShinX = 1.56 - spinLift * 0.35 - subtleFootTap;
      rShinX = 1.32 - spinLift * 0.35 + subtleFootTap * 0.4;

      // Natural subtle inertial banking + organic weight shift
      torsoRotZ = THREE.MathUtils.clamp(-spinVelocity * 0.025, -0.09, 0.09) + seatedShift * 0.02;

      if (activity === "stretching" && !isEngagingCamera) {
        const stretchWave = 0.5 + 0.5 * Math.sin(t * 1.3);
        torsoRotX = -0.14 - stretchWave * 0.05;
        torsoRotZ += Math.sin(t * 0.85) * 0.065;
        headRotX = -0.16 - stretchWave * 0.05;
        headRotY = Math.sin(t * 0.65) * 0.12;

        lArmX = -2.52 - stretchWave * 0.16;
        rArmX = -2.52 - stretchWave * 0.16;
        lArmZ = 0.3 + stretchWave * 0.08;
        rArmZ = -0.3 - stretchWave * 0.08;
        lForeX = -0.4;
        lForeZ = -0.18;
        rForeX = -0.4;
        rForeZ = 0.18;
      } else if (activity === "phone_break" && !isEngagingCamera) {
        // Relaxed back against ergonomic gaming chair lumbar pillow while browsing phone
        torsoRotX = -0.07 + breathCycle * 0.008;
        torsoRotY = 0.06;
        headRotX = 0.21 + lofiGroove * 0.04;
        headRotY = 0.08 + Math.sin(t * 0.8) * 0.045;

        lArmX = -0.62;
        lArmZ = 0.08;
        lForeX = -1.36;
        lForeZ = -0.26;

        const scrollFlick = Math.sin(t * 2.5) * 0.05;
        rArmX = -0.6;
        rArmZ = -0.08;
        rForeX = -1.38 + scrollFlick;
        rForeZ = 0.28;
      } else if (isMealLocked && isEngagingCamera) {
        // Dignified mealtime reply: stays neatly seated facing his breakfast plate, pauses spoon,
        // and turns head + slight upper shoulders politely toward the camera!
        const chestTurn = THREE.MathUtils.clamp(yawToCamera * 0.22, -0.22, 0.22);
        const headTurn = THREE.MathUtils.clamp(yawToCamera - chestTurn, -0.78, 0.78);
        torsoRotX = 0.06 + breathCycle * 0.008;
        torsoRotY = chestTurn;
        headRotY = headTurn;
        headRotX = camPitch * 0.85 + (isSpeaking ? Math.sin(t * 5.0) * 0.024 : 0);
        headRotZ = Math.sin(t * 1.4) * 0.02;

        lArmX = -0.42;
        lArmZ = 0.16;
        lForeX = -1.16;
        lForeZ = -0.22;
        rArmX = -0.44;
        rArmZ = -0.16;
        rForeX = -1.14;
        rForeZ = 0.22;
      } else if (isEngagingCamera) {
        // CONFIDENT, RELAXED STUDIO PRESENTER POSTURE FACING CAMERA:
        // Leans comfortably against gaming chair backrest, one arm grounded on armrest,
        // lead speaking arm gestures calmly & naturally with inward forearm angle!
        const chestTurn = THREE.MathUtils.clamp(yawToCamera * 0.34, -0.32, 0.32);
        const headTurn = THREE.MathUtils.clamp(yawToCamera - chestTurn, -0.65, 0.65);
        const liveLevel = agungVoice.getLiveVoiceLevel();
        const voiceEnergy = isSpeaking ? Math.max(0.24, liveLevel) : 0.06;
        const angryShake = expression === "angry" && isSpeaking ? Math.sin(t * 12) * 0.045 : 0;

        torsoRotX = -0.065 + breathCycle * 0.01;
        torsoRotY = chestTurn;
        headRotY = headTurn + angryShake;
        headRotX = camPitch + (isSpeaking ? Math.sin(t * 4.8) * 0.03 * voiceEnergy : 0);
        headRotZ = Math.sin(t * 1.2) * 0.025;

        if (isSpeaking) {
          // Right arm rests relaxed on chair armrest; left hand makes calm, expressive presenter gestures!
          const g1 = Math.sin(t * 3.4) * 0.13 + Math.sin(t * 5.6) * 0.06;
          const g2 = Math.cos(t * 2.8) * 0.06;

          lArmX = -0.46 + g1 * voiceEnergy;
          lArmZ = 0.24 + Math.abs(g1) * 0.15 * voiceEnergy;
          lForeX = -1.26 + g1 * 0.55 * voiceEnergy;
          lForeZ = -0.22 + g1 * 0.25 * voiceEnergy;

          rArmX = -0.2 + g2 * voiceEnergy;
          rArmZ = -0.22;
          rForeX = -1.12 + g2 * 0.35 * voiceEnergy;
          rForeZ = 0.14;
        } else {
          // Calm, poised resting posture with forearms comfortably on gaming chair armrests
          lArmX = -0.18;
          lArmZ = 0.22;
          lForeX = -1.14;
          lForeZ = -0.14;
          rArmX = -0.22;
          rArmZ = -0.22;
          rForeX = -1.1;
          rForeZ = 0.14;
        }
      } else if (activity === "eating" && facingDesk) {
        const cycle = (t * 1.3) % (Math.PI * 2);
        const lift = Math.max(0, Math.sin(cycle));
        const smoothLift = smootherstep(lift);
        const chew = lift < 0.15 ? Math.sin(t * 10.5) * 0.025 : 0;

        torsoRotX = 0.09 - smoothLift * 0.055;
        headRotX = 0.13 - smoothLift * 0.11 + chew + lofiGroove * 0.04;
        headRotY = hovered ? THREE.MathUtils.clamp(yawToCamera, -0.5, 0.5) : Math.sin(t * 0.75) * 0.045;

        lArmX = -0.42;
        lArmZ = 0.18;
        lForeX = -1.16;
        lForeZ = -0.24;

        rArmX = THREE.MathUtils.lerp(-0.44, -0.94, smoothLift);
        rArmZ = THREE.MathUtils.lerp(-0.18, 0.12, smoothLift);
        rForeX = THREE.MathUtils.lerp(-1.14, -1.9, smoothLift);
        rForeZ = THREE.MathUtils.lerp(0.24, 0.32, smoothLift);
      } else if (!facingDesk) {
        // Chair turned away from desk: relaxed executive recline on gaming chair armrests
        torsoRotX = -0.075 + breathCycle * 0.01;
        headRotX = camPitch * 0.45 + lofiGroove * 0.05;
        headRotY = hovered
          ? THREE.MathUtils.clamp(yawToCamera, -0.62, 0.62)
          : Math.sin(t * 0.75) * 0.15;
        headRotZ = lofiGroove * 0.03;

        lArmX = -0.18;
        lArmZ = 0.22;
        lForeX = -1.14;
        lForeZ = -0.14;
        rArmX = -0.22;
        rArmZ = -0.22;
        rForeX = -1.1;
        rForeZ = 0.14;
      } else {
        // SEATED CODING AT DESK — RELAXED ERGONOMIC POSTURE + NATURAL FOREARM TRIANGULATION!
        const burstGate = Math.sin(t * 0.72) > -0.35 ? 1 : 0.16;
        const mouseCycle = Math.sin(t * 0.4);
        const onMouse = mouseCycle > 0.58;

        const typeL = (Math.sin(t * 10.0) * 0.038 + Math.sin(t * 15.2) * 0.02) * burstGate;
        const typeR = onMouse
          ? Math.sin(t * 2.0) * 0.016
          : (Math.cos(t * 9.4) * 0.038 + Math.sin(t * 13.5) * 0.02) * burstGate;

        // Subtle natural lean-in when focused typing vs slightly relaxed upright when reading monitor!
        torsoRotX = (onMouse ? 0.02 : 0.065) + seatedShift * 0.022 + breathCycle * 0.008;
        torsoRotY = onMouse ? -0.04 : 0.02;
        torsoRotZ += lofiGroove * 0.018;

        // Elbows relaxed slightly wide, forearms angled naturally inward onto keyboard & wireless mouse!
        lArmX = -0.44 + typeL * 0.22;
        lArmZ = 0.17 + breathCycle * 0.008;
        lForeX = -1.2 + typeL;
        lForeZ = -0.22;

        rArmX = -0.43 + typeR * 0.2;
        rArmZ = onMouse ? -0.24 + Math.sin(t * 1.8) * 0.025 : -0.18 - breathCycle * 0.008;
        rForeX = -1.19 + typeR;
        rForeZ = onMouse ? 0.06 : 0.22;

        // Natural gaze scan across monitor & subtle glance toward camera on hover
        headRotY = hovered
          ? THREE.MathUtils.clamp(yawToCamera, -0.58, 0.58)
          : Math.sin(t * 0.55) * 0.09 + Math.sin(t * 1.15) * 0.025;
        headRotX = hovered
          ? camPitch * 0.65
          : (burstGate > 0.5 ? 0.05 : 0.01) + lofiGroove * 0.045;
        headRotZ = lofiGroove * 0.022 + Math.sin(t * 0.7) * 0.018;
      }
    }

    // =========================================================================
    // 3. APPLY SMOOTH SPRING DAMPING TO EVERY JOINT
    // =========================================================================
    const isWalkingNow =
      activity === "walking" ||
      activity === "walking_to_switch" ||
      activity === "walking_to_door" ||
      activity === "exiting_for_earphones" ||
      activity === "returning_with_earphones";
    const poseSpeed = isWalkingNow ? 13 : 8.2;

    rootRef.current.position.x = damp(rootRef.current.position.x, rootX, poseSpeed, dt);
    rootRef.current.position.y = damp(rootRef.current.position.y, rootY, poseSpeed, dt);
    rootRef.current.position.z = damp(rootRef.current.position.z, rootZ, poseSpeed, dt);
    rootRef.current.rotation.x = damp(rootRef.current.rotation.x, rootRotX, poseSpeed, dt);
    rootRef.current.rotation.y = lockYawDirect
      ? rootRotY
      : dampAngle(rootRef.current.rotation.y, rootRotY, poseSpeed, dt);
    rootRef.current.rotation.z = damp(rootRef.current.rotation.z, rootRotZ, poseSpeed, dt);

    bodyRigRef.current.position.y = damp(bodyRigRef.current.position.y, hipY, poseSpeed, dt);

    if (torsoRef.current) {
      torsoRef.current.rotation.x = damp(torsoRef.current.rotation.x, torsoRotX, 7.5, dt);
      torsoRef.current.rotation.y = damp(torsoRef.current.rotation.y, torsoRotY, 7.5, dt);
      torsoRef.current.rotation.z = damp(torsoRef.current.rotation.z, torsoRotZ, 7.5, dt);
      torsoRef.current.position.y = 0.02 + breathCycle * 0.004;
    }
    if (headRef.current) {
      headRef.current.rotation.x = damp(headRef.current.rotation.x, headRotX, 9.5, dt);
      headRef.current.rotation.y = damp(headRef.current.rotation.y, headRotY, 9.5, dt);
      headRef.current.rotation.z = damp(headRef.current.rotation.z, headRotZ, 9.5, dt);
    }

    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = damp(leftArmRef.current.rotation.x, lArmX, 10, dt);
      leftArmRef.current.rotation.z = damp(leftArmRef.current.rotation.z, lArmZ, 10, dt);
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = damp(rightArmRef.current.rotation.x, rArmX, 10, dt);
      rightArmRef.current.rotation.z = damp(rightArmRef.current.rotation.z, rArmZ, 10, dt);
    }
    if (leftForearmRef.current) {
      leftForearmRef.current.rotation.x = damp(leftForearmRef.current.rotation.x, lForeX, 11, dt);
      leftForearmRef.current.rotation.z = damp(leftForearmRef.current.rotation.z, lForeZ, 10, dt);
    }
    if (rightForearmRef.current) {
      rightForearmRef.current.rotation.x = damp(rightForearmRef.current.rotation.x, rForeX, 11, dt);
      rightForearmRef.current.rotation.z = damp(rightForearmRef.current.rotation.z, rForeZ, 10, dt);
    }
    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = damp(leftLegRef.current.rotation.x, lLegX, 9.5, dt);
      leftLegRef.current.rotation.z = damp(leftLegRef.current.rotation.z, lLegZ, 9.5, dt);
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = damp(rightLegRef.current.rotation.x, rLegX, 9.5, dt);
      rightLegRef.current.rotation.z = damp(rightLegRef.current.rotation.z, rLegZ, 9.5, dt);
    }
    if (leftShinRef.current) {
      leftShinRef.current.rotation.x = damp(leftShinRef.current.rotation.x, lShinX, 9.5, dt);
    }
    if (rightShinRef.current) {
      rightShinRef.current.rotation.x = damp(rightShinRef.current.rotation.x, rShinX, 9.5, dt);
    }

    // =========================================================================
    // 4. REAL-TIME AUDIO WAVEFORM LIP-SYNC
    // =========================================================================
    if (headMatRef.current) {
      let desiredTex = faceTextures[expression];
      if (isSpeaking) {
        const liveLevel = agungVoice.getLiveVoiceLevel();
        if (liveLevel > 0.01) {
          if (expression === "angry") {
            desiredTex = liveLevel > 0.16 ? faceTextures.angry_talk : faceTextures.angry;
          } else if (liveLevel > 0.24) {
            desiredTex = faceTextures.talk_open;
          } else if (liveLevel > 0.09) {
            desiredTex = faceTextures.talk_mid;
          } else {
            desiredTex = faceTextures.happy;
          }
        } else {
          const syllablePhase = Math.floor(t * 9.5) % 4;
          if (expression === "angry") {
            desiredTex =
              syllablePhase === 1 || syllablePhase === 3 ? faceTextures.angry_talk : faceTextures.angry;
          } else if (syllablePhase === 1) {
            desiredTex = faceTextures.talk_open;
          } else if (syllablePhase === 2 || syllablePhase === 3) {
            desiredTex = faceTextures.talk_mid;
          } else {
            desiredTex = faceTextures.happy;
          }
        }
      }
      if (headMatRef.current.map !== desiredTex) {
        headMatRef.current.map = desiredTex;
        headMatRef.current.needsUpdate = true;
      }
    }

    // Smooth speech bubble tracking above Agung's head
    if (bubbleGroupRef.current) {
      const isStanding =
        activity === "walking" ||
        activity === "walking_to_switch" ||
        activity === "flipping_switch" ||
        activity === "walking_to_door" ||
        activity === "opening_door" ||
        activity === "exiting_for_earphones" ||
        activity === "returning_with_earphones" ||
        activity === "closing_door";
      const bx = activity === "sleeping" ? 1.12 : rootRef.current.position.x;
      const by = activity === "sleeping" ? 0.92 : isStanding ? 1.78 : 1.56;
      const bz = activity === "sleeping" ? -1.3 : rootRef.current.position.z;
      bubbleGroupRef.current.position.x = damp(bubbleGroupRef.current.position.x, bx, 8, dt);
      bubbleGroupRef.current.position.y = damp(bubbleGroupRef.current.position.y, by, 8, dt);
      bubbleGroupRef.current.position.z = damp(bubbleGroupRef.current.position.z, bz, 8, dt);
    }
  });

  const activeFaceTex = faceTextures[expression];
  const isEn = lang === "en";

  const hoverTitle = useMemo(() => {
    if (activity === "sleeping") return isEn ? "Agung (Sleeping)" : "Agung (Sedang Tidur)";
    if (activity === "eating") return isEn ? "Agung (Breakfast)" : "Agung (Sedang Sarapan)";
    if (activity === "stretching") return isEn ? "Agung (Stretching)" : "Agung (Peregangan)";
    if (activity === "phone_break") return isEn ? "Agung (Checking Phone)" : "Agung (Cek HP)";
    if (
      activity === "walking_to_door" ||
      activity === "opening_door" ||
      activity === "exiting_for_earphones" ||
      activity === "returning_with_earphones" ||
      activity === "closing_door"
    ) {
      return isEn ? "Agung (Fetching Earphones)" : "Agung (Mengambil Earphone)";
    }
    if (
      activity === "walking" ||
      activity === "walking_to_switch" ||
      activity === "waking_up" ||
      activity === "lying_down" ||
      activity === "flipping_switch"
    ) {
      return "Agung";
    }
    return isEn ? "Agung (Working)" : "Agung (Sedang Bekerja)";
  }, [activity, isEn]);

  const canShowActions =
    showActions &&
    (activity === "sleeping" ||
      activity === "coding" ||
      activity === "eating" ||
      activity === "stretching" ||
      activity === "phone_break");

  return (
    <group>
      {/* ==================== ALWAYS-PRESENT ANIMATED QUILTED DUVET BLANKET ==================== */}
      <group
        ref={blanketGroupRef}
        position={[1.06, 0.36, -0.56]}
        scale={[1.12, 0.38, 1.0]}
        onClick={(e) => {
          if (activity === "sleeping" && e.delta <= 10) {
            e.stopPropagation();
            onDisturb();
          }
        }}
      >
        <mesh geometry={duvetShellGeo}>
          <meshStandardMaterial
            color="#263043"
            roughness={0.93}
            metalness={0.02}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh geometry={duvetCuffGeo} position={[0, 0.008, -0.52]}>
          <meshStandardMaterial color="#E2E8F0" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* ==================== ALWAYS-MOUNTED FLUID 3D AGUNG CHARACTER ==================== */}
      <group
        ref={rootRef}
        visible={visible}
        position={[-0.76, 0, -0.78]}
        rotation={[0, -Math.PI / 2, 0]}
        onClick={(e) => {
          if (!visible || e.delta > 10) return;
          e.stopPropagation();
          onDisturb();
        }}
        onPointerOver={(e) => {
          if (!visible) return;
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
          onHoverChange({
            id: "agung-character",
            title: hoverTitle,
            hint:
              activity === "sleeping"
                ? isEn
                  ? "Click to wake or interact with Agung"
                  : "Klik untuk membangunkan atau berinteraksi"
                : isEn
                ? "Click to speak or interact with Agung"
                : "Klik untuk berbicara atau berinteraksi",
          });
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
          onHoverChange(null);
        }}
      >
        <group ref={bodyRigRef} position={[0, 0.565, 0]}>
          <mesh position={[0, 0, 0]} scale={[1.18, 0.78, 0.86]}>
            <sphereGeometry args={[0.108, 16, 12]} />
            <meshStandardMaterial color={PANTS_HEX} roughness={0.86} />
          </mesh>

          <group ref={torsoRef} position={[0, 0.02, 0]}>
            <mesh geometry={torsoGeometry} scale={[1.06, 1.0, 0.76]}>
              <meshStandardMaterial color={SHIRT_HEX} roughness={0.85} />
            </mesh>
            <mesh geometry={chestPrintGeo} position={[0, 0.215, 0.008]} scale={[1.06, 1.0, 0.78]}>
              <meshStandardMaterial map={shirtTex} roughness={0.82} />
            </mesh>
            <mesh geometry={silverChainGeo}>
              <meshStandardMaterial color="#E2E8F0" metalness={0.94} roughness={0.15} />
            </mesh>

            <mesh position={[0, 0.455, 0.005]}>
              <cylinderGeometry args={[0.044, 0.052, 0.088, 16]} />
              <meshStandardMaterial color={SKIN_SHADE} roughness={0.68} />
            </mesh>

            <group ref={headRef} position={[0, 0.585, 0.01]}>
              <mesh rotation={[0, -Math.PI / 2, 0]} scale={[0.92, 1.05, 0.94]}>
                <sphereGeometry args={[0.118, 30, 24]} />
                <meshStandardMaterial
                  ref={headMatRef}
                  map={activeFaceTex}
                  roughness={0.58}
                  metalness={0.02}
                />
              </mesh>

              {[-0.104, 0.104].map((xEar, idx) => (
                <group key={idx} position={[xEar, -0.006, -0.004]}>
                  <mesh scale={[0.42, 0.9, 0.58]}>
                    <sphereGeometry args={[0.027, 12, 10]} />
                    <meshStandardMaterial color={SKIN_SHADE} roughness={0.68} />
                  </mesh>

                  {/* Sleek 3D Wireless Stem Earphones worn whenever Agung listens to music! */}
                  {wearingEarphones && (
                    <group position={[xEar > 0 ? 0.011 : -0.011, -0.004, 0.009]}>
                      {/* Glossy pearl-white earbud housing */}
                      <mesh>
                        <sphereGeometry args={[0.0115, 12, 10]} />
                        <meshStandardMaterial color="#F8FAFC" roughness={0.18} metalness={0.22} />
                      </mesh>
                      {/* Sculpted downward wireless stem */}
                      <mesh position={[0, -0.016, 0.004]} rotation={[0.22, 0, xEar > 0 ? -0.14 : 0.14]}>
                        <cylinderGeometry args={[0.0036, 0.0028, 0.028, 10]} />
                        <meshStandardMaterial color="#F1F5F9" roughness={0.2} metalness={0.35} />
                      </mesh>
                      {/* Metallic tip accent */}
                      <mesh position={[0, -0.029, 0.007]}>
                        <sphereGeometry args={[0.0032, 8, 8]} />
                        <meshStandardMaterial color="#38BDF8" emissive="#0284c7" emissiveIntensity={1.1} toneMapped={false} />
                      </mesh>
                    </group>
                  )}
                </group>
              ))}

              {CURL_CLUSTERS.map((curl, idx) => (
                <mesh key={idx} position={curl.pos}>
                  <sphereGeometry args={[curl.r, 12, 10]} />
                  <meshStandardMaterial color={HAIR_HEX} roughness={0.8} metalness={0.06} />
                </mesh>
              ))}

              {isBirthday && (
                <group position={[0, 0.195, -0.01]} rotation={[-0.12, 0, 0.08]}>
                  <mesh>
                    <coneGeometry args={[0.065, 0.145, 18]} />
                    <meshStandardMaterial color="#DC2626" roughness={0.45} />
                  </mesh>
                  <mesh position={[0, -0.068, 0]}>
                    <torusGeometry args={[0.064, 0.009, 8, 20]} />
                    <meshStandardMaterial color="#FACC15" roughness={0.35} />
                  </mesh>
                  <mesh position={[0, 0.078, 0]}>
                    <sphereGeometry args={[0.017, 10, 10]} />
                    <meshStandardMaterial color="#FEF08A" roughness={0.7} />
                  </mesh>
                </group>
              )}
            </group>

            {/* LEFT ARM (+X) WITH WHITE WATCH & HELD SMARTPHONE DURING PHONE BREAK */}
            <group ref={leftArmRef} position={[0.16, 0.375, 0]}>
              <mesh position={[0.008, -0.035, 0]}>
                <capsuleGeometry args={[0.047, 0.082, 8, 12]} />
                <meshStandardMaterial color={SHIRT_HEX} roughness={0.85} />
              </mesh>
              <mesh position={[0.01, -0.135, 0]}>
                <capsuleGeometry args={[0.035, 0.125, 8, 12]} />
                <meshStandardMaterial color={SKIN_HEX} roughness={0.65} />
              </mesh>
              <group ref={leftForearmRef} position={[0.01, -0.215, 0]}>
                <mesh position={[0, -0.105, 0]}>
                  <capsuleGeometry args={[0.03, 0.165, 8, 12]} />
                  <meshStandardMaterial color={SKIN_HEX} roughness={0.65} />
                </mesh>
                <mesh position={[0, -0.175, 0]}>
                  <cylinderGeometry args={[0.034, 0.034, 0.022, 16]} />
                  <meshStandardMaterial color="#F8FAFC" roughness={0.24} metalness={0.12} />
                </mesh>
                <mesh position={[0.031, -0.175, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.016, 0.016, 0.008, 14]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.18} metalness={0.25} />
                </mesh>
                <mesh position={[0, -0.228, 0.01]} scale={[0.92, 1.15, 0.65]}>
                  <sphereGeometry args={[0.033, 12, 10]} />
                  <meshStandardMaterial color={SKIN_SHADE} roughness={0.66} />
                </mesh>

                {activity === "phone_break" && !speechText && (
                  <group position={[-0.035, -0.245, 0.035]} rotation={[0.45, 0.25, -0.15]}>
                    <mesh>
                      <boxGeometry args={[0.068, 0.135, 0.009]} />
                      <meshStandardMaterial color="#111319" roughness={0.25} metalness={0.75} />
                    </mesh>
                    <mesh position={[0, 0, -0.0055]} rotation={[0, Math.PI, 0]}>
                      <planeGeometry args={[0.06, 0.125]} />
                      <meshStandardMaterial
                        color="#38BDF8"
                        emissive="#0284c7"
                        emissiveIntensity={1.2}
                        toneMapped={false}
                      />
                    </mesh>
                  </group>
                )}
              </group>
            </group>

            {/* RIGHT ARM (-X) + SPOON WHEN EATING */}
            <group ref={rightArmRef} position={[-0.16, 0.375, 0]}>
              <mesh position={[-0.008, -0.035, 0]}>
                <capsuleGeometry args={[0.047, 0.082, 8, 12]} />
                <meshStandardMaterial color={SHIRT_HEX} roughness={0.85} />
              </mesh>
              <mesh position={[-0.01, -0.135, 0]}>
                <capsuleGeometry args={[0.035, 0.125, 8, 12]} />
                <meshStandardMaterial color={SKIN_HEX} roughness={0.65} />
              </mesh>
              <group ref={rightForearmRef} position={[-0.01, -0.215, 0]}>
                <mesh position={[0, -0.105, 0]}>
                  <capsuleGeometry args={[0.03, 0.165, 8, 12]} />
                  <meshStandardMaterial color={SKIN_HEX} roughness={0.65} />
                </mesh>
                <mesh position={[0, -0.228, 0.01]} scale={[0.92, 1.15, 0.65]}>
                  <sphereGeometry args={[0.033, 12, 10]} />
                  <meshStandardMaterial color={SKIN_SHADE} roughness={0.66} />
                </mesh>

                {activity === "eating" && !speechText && (
                  <group position={[0.01, -0.23, 0.055]} rotation={[0.45, 0, 0.22]}>
                    <mesh>
                      <cylinderGeometry args={[0.003, 0.004, 0.11, 8]} />
                      <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.18} />
                    </mesh>
                    <mesh position={[0, 0.062, 0.004]} scale={[1.0, 1.4, 0.45]}>
                      <sphereGeometry args={[0.013, 10, 8]} />
                      <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.16} />
                    </mesh>
                    <mesh position={[0, 0.064, 0.008]} scale={[0.9, 1.0, 0.7]}>
                      <sphereGeometry args={[0.011, 8, 8]} />
                      <meshStandardMaterial color="#FCFBF7" roughness={0.85} />
                    </mesh>
                  </group>
                )}
              </group>
            </group>
          </group>

          {/* ARTICULATED LEGS & ROUNDED SNEAKERS */}
          {[
            { x: 0.072, legRef: leftLegRef, shinRef: leftShinRef },
            { x: -0.072, legRef: rightLegRef, shinRef: rightShinRef },
          ].map((leg, idx) => (
            <group key={idx} ref={leg.legRef} position={[leg.x, -0.02, 0]}>
              <mesh position={[0, -0.165, 0]}>
                <capsuleGeometry args={[0.054, 0.24, 8, 12]} />
                <meshStandardMaterial color={PANTS_HEX} roughness={0.86} />
              </mesh>
              <group ref={leg.shinRef} position={[0, -0.33, 0]}>
                <mesh position={[0, -0.17, 0]}>
                  <capsuleGeometry args={[0.044, 0.27, 8, 12]} />
                  <meshStandardMaterial color={PANTS_HEX} roughness={0.86} />
                </mesh>
                <group position={[0, -0.355, 0.036]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.0, 1.15, 0.75]}>
                    <capsuleGeometry args={[0.042, 0.088, 8, 12]} />
                    <meshStandardMaterial color="#181B22" roughness={0.58} />
                  </mesh>
                  <mesh position={[0, -0.026, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.04, 1.18, 0.34]}>
                    <capsuleGeometry args={[0.043, 0.09, 6, 10]} />
                    <meshStandardMaterial color="#F1F5F9" roughness={0.45} />
                  </mesh>
                </group>
              </group>
            </group>
          ))}
        </group>
      </group>

      {/* ==================== CRISP RETINA SPEECH BUBBLE ==================== */}
      <group ref={bubbleGroupRef} position={[-0.76, 1.56, -0.78]}>
        {visible && (speechText || activity === "sleeping") && (
          <Html center zIndexRange={[16, 0]}>
            <div className="flex flex-col items-center pointer-events-auto select-none">
              {speechText ? (
                <div className="flex flex-col items-center">
                  <div
                    className={`w-[244px] sm:w-[276px] rounded-2xl px-3.5 py-2.5 border backdrop-blur-2xl shadow-[0_18px_40px_-10px_rgba(0,0,0,0.85)] transition-all ${
                      expression === "angry"
                        ? "bg-[#1a0b10]/95 border-rose-500/45 text-rose-50"
                        : isBirthday
                        ? "bg-[#1a1308]/95 border-amber-400/45 text-amber-50"
                        : "bg-[#0a0e19]/95 border-white/[0.15] text-slate-100"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5">
                        <img
                          src="/images/agung-portrait.jpg"
                          alt=""
                          className="w-4 h-4 rounded-full object-cover border border-white/25"
                        />
                        <span className="text-[10px] font-semibold tracking-wide text-slate-300">
                          AgungDev
                        </span>
                      </div>
                      {isSpeaking && (
                        <span
                          className="flex items-end gap-[2px] h-2.5"
                          aria-label={isEn ? "Speaking" : "Sedang berbicara"}
                        >
                          <span className="w-[2px] h-1.5 bg-sky-400 rounded-full animate-pulse" />
                          <span className="w-[2px] h-2.5 bg-sky-300 rounded-full animate-pulse" />
                          <span className="w-[2px] h-2 bg-sky-400 rounded-full animate-pulse" />
                        </span>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed font-medium text-white">{speechText}</p>
                  </div>

                  <svg width="16" height="8" viewBox="0 0 16 8" className="-mt-[1px]" aria-hidden="true">
                    <path
                      d="M1 0 L8 7 L15 0 Z"
                      fill={
                        expression === "angry"
                          ? "#1a0b10"
                          : isBirthday
                          ? "#1a1308"
                          : "#0a0e19"
                      }
                    />
                  </svg>
                </div>
              ) : (
                activity === "sleeping" && (
                  <button
                    type="button"
                    onClick={onDisturb}
                    className="px-3 py-1 rounded-full bg-[#0a0e19]/90 hover:bg-[#131b2e] border border-white/15 backdrop-blur-xl text-[11px] font-mono text-sky-300 shadow-xl transition-colors cursor-pointer"
                  >
                    Zzz...
                  </button>
                )
              )}

              {canShowActions && (
                <div className="flex flex-wrap justify-center gap-1.5 mt-1.5 max-w-[278px]">
                  {activity !== "coding" && (
                    <button
                      type="button"
                      onClick={() => onCommandActivity("coding")}
                      className="px-2.5 py-1 rounded-full bg-white text-slate-950 hover:bg-slate-200 text-[11px] font-semibold shadow-lg transition-colors cursor-pointer"
                    >
                      {activity === "sleeping"
                        ? isEn
                          ? "Wake Up"
                          : "Bangunkan"
                        : isEn
                        ? "Work"
                        : "Bekerja"}
                    </button>
                  )}
                  {activity !== "eating" && (
                    <button
                      type="button"
                      onClick={() => onCommandActivity("eating")}
                      className="px-2.5 py-1 rounded-full bg-[#0d1322]/95 hover:bg-[#182238] border border-white/15 text-[11px] font-medium text-slate-100 shadow-lg transition-colors cursor-pointer"
                    >
                      {isEn ? "Eat" : "Sarapan"}
                    </button>
                  )}
                  {activity !== "sleeping" && activity !== "stretching" && (
                    <button
                      type="button"
                      onClick={() => onCommandActivity("stretching")}
                      className="px-2.5 py-1 rounded-full bg-[#0d1322]/95 hover:bg-[#182238] border border-white/15 text-[11px] font-medium text-slate-100 shadow-lg transition-colors cursor-pointer"
                    >
                      {isEn ? "Stretch" : "Peregangan"}
                    </button>
                  )}
                  {activity !== "sleeping" && activity !== "phone_break" && (
                    <button
                      type="button"
                      onClick={() => onCommandActivity("phone_break")}
                      className="px-2.5 py-1 rounded-full bg-[#0d1322]/95 hover:bg-[#182238] border border-white/15 text-[11px] font-medium text-slate-100 shadow-lg transition-colors cursor-pointer"
                    >
                      {isEn ? "Phone" : "Cek HP"}
                    </button>
                  )}
                  {activity !== "sleeping" && activity !== "eating" && (
                    <button
                      type="button"
                      onClick={onSpinChair}
                      className="px-2.5 py-1 rounded-full bg-[#0d1322]/95 hover:bg-[#182238] border border-white/15 text-[11px] font-medium text-slate-100 shadow-lg transition-colors cursor-pointer"
                    >
                      {isEn ? "Spin Chair" : "Putar Kursi"}
                    </button>
                  )}
                  {activity !== "sleeping" && (
                    <button
                      type="button"
                      onClick={() => onCommandActivity("sleeping")}
                      className="px-2.5 py-1 rounded-full bg-[#0d1322]/95 hover:bg-[#182238] border border-white/15 text-[11px] font-medium text-slate-100 shadow-lg transition-colors cursor-pointer"
                    >
                      {isEn ? "Sleep" : "Tidur"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onSitAtPC}
                    className="px-2.5 py-1 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 text-[11px] font-semibold shadow-lg transition-colors cursor-pointer"
                  >
                    {isEn ? "Use PC" : "Pakai PC"}
                  </button>
                </div>
              )}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
};
