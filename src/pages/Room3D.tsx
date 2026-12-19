import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faBed,
  faCakeCandles,
  faChair,
  faCircleQuestion,
  faClock,
  faCompass,
  faExpand,
  faEye,
  faEyeSlash,
  faHeadphones,
  faImage,
  faLanguage,
  faLightbulb,
  faMusic,
  faPalette,
  faPause,
  faPlay,
  faRightFromBracket,
  faRotateRight,
  faStop,
  faTimes,
  faVideo,
  faVolumeHigh,
  faVolumeXmark,
} from "@fortawesome/free-solid-svg-icons";
import { SEO } from "../components/SEO";
import { LandscapePrompt } from "../components/LandscapePrompt";
import { useLanguage } from "../context/LanguageContext";
import { RoomScene } from "../components/room/RoomScene";
import { LightingControls } from "../components/room/LightingControls";
import { RoomYouTubeAudio } from "../components/room/RoomYouTubeAudio";
import { WindowsDesktop3D } from "../components/room/WindowsDesktop3D";
import { getDeviceCapabilities } from "../utils/deviceCapabilities";
import {
  AboutPhotoModal,
  AchievementsModal,
  RoomInfoModal,
} from "../components/room/RoomModals";
import { ROOM_DIALOGUES, type RoomDialogueKey } from "../components/room/dialogues";
import { ROOM_PLAYLIST, type RoomMusicTrack } from "../components/room/playlist";
import { getWitaScheduleInfo } from "../components/room/schedule";
import { agungVoice } from "../components/room/voiceEngine";
import type { AvatarExpression } from "../components/room/avatarTextures";
import type { PcPowerState } from "../components/room/DeskAndChair";
import {
  DEFAULT_LIGHTING,
  SLEEP_NIGHT_LIGHTING,
  type ActiveRoomModal,
  type CharacterActivity,
  type HoverInfo,
  type RestingActivity,
  type RoomLightingState,
  type RoomViewMode,
  type ScheduleOverride,
} from "../components/room/types";

interface BoundaryProps {
  children: ReactNode;
  lang: "id" | "en";
}

interface BoundaryState {
  hasError: boolean;
}

class RoomErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  public state: BoundaryState = { hasError: false };

  public static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Room3D Canvas recovered from error:", error, info);
  }

  public render() {
    if (this.state.hasError) {
      const isEn = this.props.lang === "en";
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#05070e] p-6 text-center">
          <div className="max-w-sm rounded-2xl bg-[#0a0f1d] border border-white/15 p-6 space-y-4">
            <h2 className="text-base font-bold text-white">
              {isEn ? "3D Renderer Interrupted" : "Tampilan 3D Terhenti Sementara"}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isEn
                ? "WebGL encountered a temporary interruption. Tap reload to restore the 3D room."
                : "WebGL mengalami gangguan sementara. Klik muat ulang untuk membuka kembali kamar 3D."}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="px-4 py-2 rounded-xl bg-white text-slate-950 text-xs font-semibold inline-flex items-center gap-2"
            >
              <FontAwesomeIcon icon={faRotateRight} />
              <span>{isEn ? "Reload 3D Room" : "Muat Ulang Kamar 3D"}</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const Room3D = () => {
  const { lang, toggleLang, t } = useLanguage();
  const caps = useMemo(() => getDeviceCapabilities(), []);
  const initialActivity = useMemo(() => getWitaScheduleInfo("auto", "id").defaultActivity, []);

  const [webglLost, setWebglLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);
  const [pcFitScale, setPcFitScale] = useState(1);

  const [viewMode, setViewMode] = useState<RoomViewMode>("inside");
  const [lighting, setLighting] = useState<RoomLightingState>(() =>
    initialActivity === "sleeping" ? SLEEP_NIGHT_LIGHTING : DEFAULT_LIGHTING
  );
  const [activeModal, setActiveModal] = useState<ActiveRoomModal>("none");
  const [lightingPanelOpen, setLightingPanelOpen] = useState(false);
  const [timeMenuOpen, setTimeMenuOpen] = useState(false);
  const [musicMenuOpen, setMusicMenuOpen] = useState(false);
  const [mobileExpandedPC, setMobileExpandedPC] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);

  const [voiceMuted, setVoiceMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(false);

  // Room Music State (Offline Lofi Synth OR Live YouTube Playlist Track + True Pause/Resume!)
  const [synthLofiPlaying, setSynthLofiPlaying] = useState(false);
  const [activeTrack, setActiveTrack] = useState<RoomMusicTrack | null>(null);
  const [isMusicPaused, setIsMusicPaused] = useState(false);
  const [showVideoMiniPlayer, setShowVideoMiniPlayer] = useState(() => caps.isIOS || caps.isTouch);
  const isMusicActive = synthLofiPlaying || activeTrack !== null;
  const isMusicPlaying = isMusicActive && !isMusicPaused;

  // Realistic PC Power & Windows 11 Boot Screen state (off while Agung sleeps!)
  const [pcPowerState, setPcPowerState] = useState<PcPowerState>(
    initialActivity === "sleeping" ? "off" : "on"
  );
  const pcPowerRef = useRef<PcPowerState>(pcPowerState);
  pcPowerRef.current = pcPowerState;
  const bootTimerRef = useRef<number | null>(null);

  // Controlled Bedroom Door & 3D Earphones state
  const [doorOpen, setDoorOpen] = useState(false);
  const [doorActionSeq, setDoorActionSeq] = useState(0);
  const [wearingEarphones, setWearingEarphones] = useState(false);
  const wearingEarphonesRef = useRef(wearingEarphones);
  wearingEarphonesRef.current = wearingEarphones;
  const pendingEarphoneFetchRef = useRef(false);

  // Interactive 360° Swivel Gaming Chair state synced with AgungAvatar3D
  const [chairSpinAngle, setChairSpinAngle] = useState(0);
  const spinStepCountRef = useRef(0);
  const lastSpinAtRef = useRef(0);
  const phonePingIdxRef = useRef(0);
  const stretchTimerRef = useRef<number | null>(null);

  // Real-time WITA schedule state
  const [scheduleOverride, setScheduleOverride] = useState<ScheduleOverride>("auto");
  const [tickMinute, setTickMinute] = useState(0);

  const witaInfo = useMemo(
    () => getWitaScheduleInfo(scheduleOverride, lang),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scheduleOverride, tickMinute, lang]
  );

  // Choreographed Living Character State Machine
  const [characterActivity, setCharacterActivity] = useState<CharacterActivity>(initialActivity);
  const [targetActivity, setTargetActivity] = useState<RestingActivity>(initialActivity);
  const [disturbLevel, setDisturbLevel] = useState(0);
  const [speechKey, setSpeechKey] = useState<RoomDialogueKey | null>(null);
  const [showCharacterActions, setShowCharacterActions] = useState(false);

  const activityRef = useRef<CharacterActivity>(characterActivity);
  const targetActivityRef = useRef<RestingActivity>(targetActivity);
  const viewModeRef = useRef<RoomViewMode>(viewMode);
  const langRef = useRef(lang);
  const voiceMutedRef = useRef(voiceMuted);
  const prevScheduleDefaultRef = useRef<RestingActivity>(witaInfo.defaultActivity);
  const prevScheduleOverrideRef = useRef<ScheduleOverride>(scheduleOverride);

  activityRef.current = characterActivity;
  targetActivityRef.current = targetActivity;
  viewModeRef.current = viewMode;
  langRef.current = lang;
  voiceMutedRef.current = voiceMuted;

  const speechTimerRef = useRef<number | null>(null);
  const calmTimerRef = useRef<number | null>(null);
  const modalTimerRef = useRef<number | null>(null);

  const speechText = speechKey ? ROOM_DIALOGUES[speechKey][lang] : null;

  useEffect(() => {
    const id = window.setInterval(() => setTickMinute((m) => m + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Responsive exact 16:9 viewport scaling for Expanded Windows 11 PC across iPhone, Android, iPad & Desktop
  useEffect(() => {
    const updatePcFitScale = () => {
      const vw = window.visualViewport?.width ?? window.innerWidth;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const scaleW = Math.max(0.32, (vw - 24) / 800);
      const scaleH = Math.max(0.32, (vh - 76) / 450);
      setPcFitScale(Math.min(1, scaleW, scaleH));
    };
    updatePcFitScale();
    window.addEventListener("resize", updatePcFitScale);
    window.addEventListener("orientationchange", updatePcFitScale);
    window.visualViewport?.addEventListener("resize", updatePcFitScale);
    return () => {
      window.removeEventListener("resize", updatePcFitScale);
      window.removeEventListener("orientationchange", updatePcFitScale);
      window.visualViewport?.removeEventListener("resize", updatePcFitScale);
    };
  }, []);

  // Boot the 3D PC cleanly with an authentic 2.45s Windows 11 loading screen!
  const triggerPcBoot = useCallback(() => {
    if (pcPowerRef.current !== "off") return;
    if (bootTimerRef.current !== null) window.clearTimeout(bootTimerRef.current);
    setPcPowerState("booting");
    pcPowerRef.current = "booting";
    bootTimerRef.current = window.setTimeout(() => {
      setPcPowerState("on");
      pcPowerRef.current = "on";
      bootTimerRef.current = null;
    }, 2450);
  }, []);

  const powerOffPc = useCallback(() => {
    if (viewModeRef.current === "chair") return;
    if (bootTimerRef.current !== null) {
      window.clearTimeout(bootTimerRef.current);
      bootTimerRef.current = null;
    }
    setPcPowerState("off");
    pcPowerRef.current = "off";
  }, []);

  const speakLine = useCallback(
    (
      key: RoomDialogueKey,
      options?: {
        keepActions?: boolean;
        durationMs?: number;
        audible?: boolean;
      }
    ) => {
      const entry = ROOM_DIALOGUES[key];
      const keepActions = options?.keepActions ?? true;
      const durationMs = options?.durationMs ?? 6600;
      const audible = options?.audible ?? true;
      const activeLang = langRef.current;

      if (speechTimerRef.current !== null) window.clearTimeout(speechTimerRef.current);
      setSpeechKey(key);
      setShowCharacterActions(keepActions);

      if (audible && !voiceMutedRef.current) {
        agungVoice.speakClip(
          key,
          entry[activeLang],
          entry.mood,
          {
            onStart: () => setIsSpeaking(true),
            onEnd: () => setIsSpeaking(false),
          },
          activeLang
        );
      }

      speechTimerRef.current = window.setTimeout(() => {
        setSpeechKey(null);
        setShowCharacterActions(false);
        setIsSpeaking(false);
      }, durationMs);
    },
    []
  );

  const toggleVoiceMute = useCallback(() => {
    setVoiceMuted((prev) => {
      const next = !prev;
      agungVoice.setMuted(next);
      if (next) setIsSpeaking(false);
      return next;
    });
  }, []);

  // Trigger Agung's cinematic "My earphones are outside -> open door -> fetch earphones -> put them on" flow!
  const initiateEarphoneFetch = useCallback(() => {
    if (wearingEarphonesRef.current) return;
    const curr = activityRef.current;

    if (
      curr === "walking_to_door" ||
      curr === "opening_door" ||
      curr === "exiting_for_earphones" ||
      curr === "returning_with_earphones" ||
      curr === "closing_door"
    ) {
      return;
    }

    pendingEarphoneFetchRef.current = true;
    setDisturbLevel(0);

    if (curr === "sleeping" || curr === "lying_down") {
      setTargetActivity("coding");
      targetActivityRef.current = "coding";
      setChairSpinAngle(0);
      setCharacterActivity("waking_up");
      speakLine("earphone_outside", { keepActions: false, durationMs: 5200 });
      return;
    }

    // Awake at chair or standing -> walk straight to door, open it cinematically, grab earphones!
    if (curr === "coding" || curr === "eating" || curr === "stretching" || curr === "phone_break") {
      setTargetActivity(curr === "eating" ? "eating" : "coding");
      targetActivityRef.current = curr === "eating" ? "eating" : "coding";
      setChairSpinAngle(0);
      setCharacterActivity("walking_to_door");
      speakLine("earphone_outside", { keepActions: false, durationMs: 5200 });
    }
  }, [speakLine]);

  // Toggle Pause / Resume for both YouTube Playlist tracks & Offline Lofi Synth cleanly!
  const handleTogglePauseMusic = useCallback(() => {
    setIsMusicPaused((prev) => {
      const nextPaused = !prev;
      if (synthLofiPlaying) {
        agungVoice.setRoomLofiPaused(nextPaused);
      }
      return nextPaused;
    });
  }, [synthLofiPlaying]);

  // Select any song from the curated YouTube playlist (Face Down, Golden Brown, ADA Band, Antent, Lofi)
  const handleSelectPlaylistTrack = useCallback(
    (track: RoomMusicTrack) => {
      // Clicking the already-active track smoothly toggles Pause / Resume!
      if (activeTrack?.id === track.id) {
        handleTogglePauseMusic();
        return;
      }

      agungVoice.stopRoomLofi();
      setSynthLofiPlaying(false);
      setIsMusicPaused(false);
      setActiveTrack(track);
      setMusicMenuOpen(false);
      if (caps.isIOS || caps.isTouch) {
        setShowVideoMiniPlayer(true);
      }

      if (!wearingEarphonesRef.current) {
        initiateEarphoneFetch();
      } else {
        speakLine("lofi_on", { keepActions: false, durationMs: 4200 });
      }
    },
    [activeTrack, caps.isIOS, caps.isTouch, handleTogglePauseMusic, initiateEarphoneFetch, speakLine]
  );

  // Play built-in offline Lofi synth (or toggle pause/resume if already active)
  const handleSelectOfflineLofi = useCallback(() => {
    setActiveTrack(null);
    setMusicMenuOpen(false);
    if (synthLofiPlaying) {
      handleTogglePauseMusic();
      return;
    }
    const active = agungVoice.toggleRoomLofi();
    setSynthLofiPlaying(active);
    setIsMusicPaused(false);
    if (active) {
      if (!wearingEarphonesRef.current) {
        initiateEarphoneFetch();
      } else {
        speakLine("lofi_on", { keepActions: false, durationMs: 4200 });
      }
    }
  }, [synthLofiPlaying, handleTogglePauseMusic, initiateEarphoneFetch, speakLine]);

  // Stop all room music & take off earphones cleanly
  const handleStopMusic = useCallback(() => {
    agungVoice.stopRoomLofi();
    setSynthLofiPlaying(false);
    setActiveTrack(null);
    setIsMusicPaused(false);
    setWearingEarphones(false);
    wearingEarphonesRef.current = false;
    pendingEarphoneFetchRef.current = false;
    setMusicMenuOpen(false);
    speakLine("lofi_off", { keepActions: false, durationMs: 4000 });
  }, [speakLine]);

  // Triggered if user plays a song inside the Windows 11 YouTube monitor app!
  const handlePcMusicStarted = useCallback(
    (youtubeId: string, title: string) => {
      setIsMusicPaused(false);
      const matched = ROOM_PLAYLIST.find((tItem) => tItem.youtubeId === youtubeId);
      if (matched) {
        setActiveTrack(matched);
      } else {
        setActiveTrack({
          id: youtubeId,
          youtubeId,
          title,
          artist: "YouTube",
          thumbnail: `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`,
          tags: "",
        });
      }
      if (!wearingEarphonesRef.current) {
        pendingEarphoneFetchRef.current = true;
      }
    },
    []
  );

  // Only react when WITA default period OR user schedule override genuinely changes
  useEffect(() => {
    const desired = witaInfo.defaultActivity;
    const overrideChanged = prevScheduleOverrideRef.current !== scheduleOverride;
    const periodChanged = prevScheduleDefaultRef.current !== desired;

    prevScheduleOverrideRef.current = scheduleOverride;
    prevScheduleDefaultRef.current = desired;

    if (!overrideChanged && !periodChanged) return;

    if (stretchTimerRef.current !== null) {
      window.clearTimeout(stretchTimerRef.current);
      stretchTimerRef.current = null;
    }

    setDisturbLevel(0);
    setTargetActivity(desired);
    targetActivityRef.current = desired;

    const curr = activityRef.current;
    if (curr !== desired) {
      if (curr === "sleeping" && desired !== "sleeping") {
        setChairSpinAngle(0);
        setCharacterActivity("waking_up");
      } else if (curr !== "sleeping" && desired === "sleeping") {
        setChairSpinAngle(0);
        setWearingEarphones(false);
        wearingEarphonesRef.current = false;
        pendingEarphoneFetchRef.current = false;
        powerOffPc();
        setCharacterActivity("walking_to_switch");
      } else if (
        curr === "coding" ||
        curr === "eating" ||
        curr === "stretching" ||
        curr === "phone_break"
      ) {
        setChairSpinAngle(0);
        setCharacterActivity(desired);
        triggerPcBoot();
      }
    }

    if (witaInfo.isBirthday && overrideChanged) {
      speakLine("birthday_intro", {
        durationMs: 7200,
        audible: scheduleOverride === "birthday",
      });
    }
  }, [
    witaInfo.defaultActivity,
    witaInfo.isBirthday,
    scheduleOverride,
    speakLine,
    powerOffPc,
    triggerPcBoot,
  ]);

  useEffect(() => {
    return () => {
      agungVoice.stopSpeech();
      agungVoice.stopRoomLofi();
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
      if (calmTimerRef.current) window.clearTimeout(calmTimerRef.current);
      if (modalTimerRef.current) window.clearTimeout(modalTimerRef.current);
      if (stretchTimerRef.current) window.clearTimeout(stretchTimerRef.current);
      if (bootTimerRef.current) window.clearTimeout(bootTimerRef.current);
      document.body.style.cursor = "auto";
    };
  }, []);

  const expression: AvatarExpression = useMemo(() => {
    if (disturbLevel >= 2) return "angry";
    if (characterActivity === "sleeping") return "sleeping";
    if (characterActivity === "eating") return "eating";
    if (witaInfo.isBirthday) return "birthday";
    if (
      speechKey ||
      characterActivity === "stretching" ||
      characterActivity === "phone_break" ||
      wearingEarphones
    ) {
      return "happy";
    }
    return "neutral";
  }, [disturbLevel, characterActivity, witaInfo.isBirthday, speechKey, wearingEarphones]);

  const handleFlipWallSwitch = useCallback(() => {
    agungVoice.playSwitchClick();
    if (targetActivityRef.current === "sleeping") {
      setLighting(SLEEP_NIGHT_LIGHTING);
    } else {
      setLighting(DEFAULT_LIGHTING);
    }
  }, []);

  const handleDoorOpenForFetch = useCallback(() => {
    agungVoice.playDoorLatch(true);
    setDoorOpen(true);
    setDoorActionSeq((s) => s + 1);
  }, []);

  const handleDoorCloseAfterFetch = useCallback(() => {
    agungVoice.playDoorLatch(false);
    setDoorOpen(false);
    setDoorActionSeq((s) => s + 1);
  }, []);

  const handlePutOnEarphones = useCallback(() => {
    setWearingEarphones(true);
    wearingEarphonesRef.current = true;
    pendingEarphoneFetchRef.current = false;
  }, []);

  const handlePingPhone = useCallback(() => {
    agungVoice.playNotificationPing();
    const keys: RoomDialogueKey[] = ["phone_playstore", "phone_tiktok", "phone_github"];
    const key = keys[phonePingIdxRef.current % keys.length];
    phonePingIdxRef.current += 1;
    speakLine(key, { keepActions: true, durationMs: 5000 });
  }, [speakLine]);

  const handleCycleTime = useCallback(() => {
    const order: ScheduleOverride[] = ["morning", "day", "night", "birthday", "auto"];
    setScheduleOverride((curr) => {
      const idx = order.indexOf(curr);
      return order[(idx + 1) % order.length];
    });
  }, []);

  const handleWaterPlant = useCallback(() => {
    speakLine("plant_water", { keepActions: false, durationMs: 4200 });
  }, [speakLine]);

  const handleCyclePcRgb = useCallback(() => {
    agungVoice.playSwitchClick();
    if (pcPowerRef.current === "off") {
      triggerPcBoot();
    }
    const curr = activityRef.current;
    if (curr !== "sleeping") {
      speakLine("pc_rgb", { keepActions: false, durationMs: 3800 });
    }
  }, [speakLine, triggerPcBoot]);

  const handleDoorToggle = useCallback(
    (nextOpen: boolean) => {
      agungVoice.playDoorLatch(nextOpen);
      setDoorOpen(nextOpen);
      setDoorActionSeq((s) => s + 1);
      const curr = activityRef.current;
      if (
        curr === "coding" ||
        curr === "eating" ||
        curr === "stretching" ||
        curr === "phone_break"
      ) {
        speakLine(nextOpen ? "door_open" : "door_close", { keepActions: false, durationMs: 3600 });
      }
    },
    [speakLine]
  );

  // Interactive 360° Gaming Chair Swivel Spin (disabled while Agung is eating or sleeping!)
  const handleSpinChair = useCallback(() => {
    const curr = activityRef.current;
    if (
      curr !== "coding" &&
      curr !== "stretching" &&
      curr !== "phone_break"
    ) {
      return;
    }

    const now = Date.now();
    const fastSpin = now - lastSpinAtRef.current < 1900;
    lastSpinAtRef.current = now;
    spinStepCountRef.current = fastSpin ? spinStepCountRef.current + 1 : 1;

    setChairSpinAngle((prev) => {
      const next = prev + Math.PI / 2;
      const isBackToDesk = Math.abs(Math.cos(next)) > 0.95 && Math.cos(next) > 0;
      queueMicrotask(() => {
        if (spinStepCountRef.current >= 3) {
          setDisturbLevel(2);
          if (calmTimerRef.current !== null) window.clearTimeout(calmTimerRef.current);
          calmTimerRef.current = window.setTimeout(() => setDisturbLevel(0), 5500);
          speakLine("chair_spin_2", { keepActions: true, durationMs: 4400 });
        } else if (isBackToDesk) {
          setDisturbLevel(0);
          speakLine("chair_spin_back", { keepActions: true, durationMs: 3800 });
        } else {
          speakLine("chair_spin_1", { keepActions: true, durationMs: 4200 });
        }
      });
      return next;
    });
  }, [speakLine]);

  // CLEAN, ZERO-ERROR TRANSITION HANDLER (Full Sleep/Wake + Fetch-Earphones Choreography!)
  const handleTransitionComplete = useCallback(() => {
    const curr = activityRef.current;
    const goal = targetActivityRef.current;

    if (curr === "waking_up") {
      setCharacterActivity("walking_to_switch");
      return;
    }
    if (curr === "walking_to_switch") {
      setCharacterActivity("flipping_switch");
      return;
    }
    if (curr === "flipping_switch") {
      if (goal !== "sleeping" && pendingEarphoneFetchRef.current && !wearingEarphonesRef.current) {
        setCharacterActivity("walking_to_door");
        return;
      }
      setCharacterActivity("walking");
      if (goal !== "sleeping") {
        speakLine("switch_lights_on", { keepActions: false, durationMs: 3600 });
      } else {
        speakLine("switch_sleep_lamp", { keepActions: false, durationMs: 3600 });
      }
      return;
    }
    if (curr === "walking_to_door") {
      setCharacterActivity("opening_door");
      return;
    }
    if (curr === "opening_door") {
      setCharacterActivity("exiting_for_earphones");
      return;
    }
    if (curr === "exiting_for_earphones") {
      setCharacterActivity("returning_with_earphones");
      return;
    }
    if (curr === "returning_with_earphones") {
      setCharacterActivity("closing_door");
      return;
    }
    if (curr === "closing_door") {
      setCharacterActivity("walking");
      speakLine("earphone_back", { keepActions: false, durationMs: 4400 });
      return;
    }
    if (curr === "walking") {
      if (goal === "sleeping") {
        powerOffPc();
        setCharacterActivity("lying_down");
        return;
      }
      setChairSpinAngle(0);
      setCharacterActivity(goal);
      // Boot the sleeping PC cleanly with Windows 11 loading screen once Agung reaches his desk!
      triggerPcBoot();

      if (wearingEarphonesRef.current) {
        return;
      }
      if (goal === "coding") {
        speakLine("seated_coding", { durationMs: 5200 });
      } else if (goal === "eating") {
        speakLine("seated_eating", { durationMs: 5200 });
      } else if (goal === "stretching") {
        speakLine("cmd_stretch", { durationMs: 5200 });
      } else if (goal === "phone_break") {
        speakLine("cmd_phone", { durationMs: 5400 });
      }
      return;
    }
    if (curr === "lying_down") {
      powerOffPc();
      setCharacterActivity("sleeping");
      speakLine("good_night", { keepActions: false, durationMs: 3600 });
    }
  }, [speakLine, powerOffPc, triggerPcBoot]);

  const handleCommandActivity = useCallback(
    (next: RestingActivity) => {
      if (stretchTimerRef.current !== null) {
        window.clearTimeout(stretchTimerRef.current);
        stretchTimerRef.current = null;
      }

      setDisturbLevel(0);
      setTargetActivity(next);
      targetActivityRef.current = next;

      const curr = activityRef.current;

      if (curr === "sleeping" && next !== "sleeping") {
        setChairSpinAngle(0);
        setCharacterActivity("waking_up");
        speakLine(next === "eating" ? "cmd_wake_eat" : "cmd_wake_code", {
          keepActions: false,
          durationMs: 4400,
        });
      } else if (curr !== "sleeping" && next === "sleeping") {
        setChairSpinAngle(0);
        setWearingEarphones(false);
        wearingEarphonesRef.current = false;
        pendingEarphoneFetchRef.current = false;
        powerOffPc();
        setCharacterActivity("walking_to_switch");
        speakLine("cmd_sleep", { keepActions: false, durationMs: 3800 });
      } else {
        if (next === "coding" || next === "eating") {
          setChairSpinAngle((prev) => Math.round(prev / (Math.PI * 2)) * Math.PI * 2);
          triggerPcBoot();
        }
        setCharacterActivity(next);

        if (next === "eating") {
          speakLine("cmd_eat_now", { durationMs: 4800 });
        } else if (next === "stretching") {
          speakLine("cmd_stretch", { durationMs: 5200 });
          stretchTimerRef.current = window.setTimeout(() => {
            if (activityRef.current === "stretching") {
              setCharacterActivity("coding");
              setTargetActivity("coding");
            }
          }, 5600);
        } else if (next === "phone_break") {
          speakLine("cmd_phone", { durationMs: 5400 });
        } else {
          speakLine("cmd_code_now", { durationMs: 4800 });
        }
      }
    },
    [speakLine, powerOffPc, triggerPcBoot]
  );

  const handleDisturbAvatar = useCallback(() => {
    const curr = activityRef.current;
    if (
      curr !== "sleeping" &&
      curr !== "coding" &&
      curr !== "eating" &&
      curr !== "stretching" &&
      curr !== "phone_break"
    ) {
      return;
    }

    const nextLevel = disturbLevel + 1;
    setDisturbLevel(nextLevel);

    if (calmTimerRef.current !== null) window.clearTimeout(calmTimerRef.current);
    calmTimerRef.current = window.setTimeout(() => setDisturbLevel(0), 9500);

    if (witaInfo.isBirthday && nextLevel === 1) {
      speakLine("birthday_click");
      return;
    }

    if (curr === "sleeping") {
      if (nextLevel === 1) {
        speakLine("sleep_disturb_1");
      } else if (nextLevel === 2) {
        speakLine("sleep_disturb_2");
      } else {
        setDisturbLevel(2);
        setTargetActivity("coding");
        targetActivityRef.current = "coding";
        setCharacterActivity("waking_up");
        speakLine("sleep_disturb_3", { keepActions: false, durationMs: 4500 });
      }
    } else if (curr === "eating") {
      if (nextLevel === 1) speakLine("eat_disturb_1");
      else if (nextLevel === 2) speakLine("eat_disturb_2");
      else speakLine("eat_disturb_3");
    } else if (curr === "phone_break" && nextLevel === 1) {
      speakLine("cmd_phone");
    } else if (curr === "stretching" && nextLevel === 1) {
      speakLine("cmd_stretch");
    } else {
      if (nextLevel === 1) speakLine("code_disturb_1");
      else if (nextLevel === 2) speakLine("code_disturb_2");
      else speakLine("code_disturb_3");
    }
  }, [disturbLevel, witaInfo.isBirthday, speakLine]);

  const handleSitAndPlayPC = useCallback(() => {
    if (modalTimerRef.current) window.clearTimeout(modalTimerRef.current);
    setActiveModal("none");
    setLightingPanelOpen(false);
    setTimeMenuOpen(false);
    setMusicMenuOpen(false);
    setHoverInfo(null);
    triggerPcBoot();
    setViewMode("chair");
    // On mobile/touch devices (especially iPhone Safari), open the crisp scaled 2D Windows viewport
    // directly so typing, tapping & YouTube embeds work flawlessly without CSS3D transform glitches!
    if (caps.isTouch || caps.isMobile) {
      setMobileExpandedPC(true);
    }
  }, [caps.isMobile, caps.isTouch, triggerPcBoot]);

  const handleStandUp = useCallback(() => {
    setMobileExpandedPC(false);
    setActiveModal("none");
    setViewMode("inside");

    // If user started a song inside the PC monitor and Agung doesn't have earphones yet, fetch them now!
    if (pendingEarphoneFetchRef.current && !wearingEarphonesRef.current) {
      window.setTimeout(() => initiateEarphoneFetch(), 380);
    } else if (activityRef.current === "sleeping") {
      // Turn screen back off cleanly if Agung is still sleeping after user stands up
      window.setTimeout(() => {
        if (viewModeRef.current !== "chair" && activityRef.current === "sleeping") {
          powerOffPc();
        }
      }, 600);
    }
  }, [initiateEarphoneFetch, powerOffPc]);

  const handleInspectPhoto = useCallback(() => {
    if (modalTimerRef.current) window.clearTimeout(modalTimerRef.current);
    setLightingPanelOpen(false);
    setTimeMenuOpen(false);
    setMusicMenuOpen(false);
    setViewMode("photo");
    modalTimerRef.current = window.setTimeout(() => setActiveModal("about"), 420);
  }, []);

  const handleInspectAchievements = useCallback(() => {
    if (modalTimerRef.current) window.clearTimeout(modalTimerRef.current);
    setLightingPanelOpen(false);
    setTimeMenuOpen(false);
    setMusicMenuOpen(false);
    setViewMode("bed");
    modalTimerRef.current = window.setTimeout(() => setActiveModal("achievements"), 420);
  }, []);

  const handleSelectViewpoint = useCallback(
    (nextMode: RoomViewMode) => {
      if (modalTimerRef.current) window.clearTimeout(modalTimerRef.current);
      setActiveModal("none");
      setMobileExpandedPC(false);
      setMusicMenuOpen(false);
      if (nextMode === "chair") {
        handleSitAndPlayPC();
        return;
      }
      const wasChair = viewModeRef.current === "chair";
      setViewMode(nextMode);
      if (wasChair) {
        if (pendingEarphoneFetchRef.current && !wearingEarphonesRef.current) {
          window.setTimeout(() => initiateEarphoneFetch(), 380);
        } else if (activityRef.current === "sleeping") {
          window.setTimeout(() => {
            if (viewModeRef.current !== "chair" && activityRef.current === "sleeping") {
              powerOffPc();
            }
          }, 600);
        }
      }
    },
    [handleSitAndPlayPC, initiateEarphoneFetch, powerOffPc]
  );

  const handleToggleDeskLamp = useCallback(() => {
    agungVoice.playSwitchClick();
    setLighting((prev) => ({ ...prev, deskLampOn: !prev.deskLampOn }));
  }, []);

  const handleToggleRoomLight = useCallback(() => {
    agungVoice.playSwitchClick();
    setLighting((prev) => ({ ...prev, roomLightOn: !prev.roomLightOn }));
  }, []);

  const handleToggleNeon = useCallback(() => {
    agungVoice.playSwitchClick();
    setLighting((prev) => ({ ...prev, neonOn: !prev.neonOn }));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");

      if (e.key === "Escape") {
        if (cinemaMode) setCinemaMode(false);
        else if (mobileExpandedPC) setMobileExpandedPC(false);
        else if (activeModal !== "none") {
          setActiveModal("none");
          if (viewMode === "photo") setViewMode("inside");
        } else if (lightingPanelOpen) setLightingPanelOpen(false);
        else if (timeMenuOpen) setTimeMenuOpen(false);
        else if (musicMenuOpen) setMusicMenuOpen(false);
        else if (viewMode !== "inside") setViewMode("inside");
        return;
      }

      if (isTyping || activeModal !== "none" || mobileExpandedPC) return;

      const lower = e.key.toLowerCase();
      if (lower === "l") handleToggleDeskLamp();
      else if (lower === "n") handleToggleNeon();
      else if (lower === "c") setLightingPanelOpen((p) => !p);
      else if (lower === "m") toggleVoiceMute();
      else if (lower === "p" && isMusicActive) handleTogglePauseMusic();
      else if (lower === "h") setCinemaMode((p) => !p);
      else if (lower === "i") setActiveModal("roomInfo");
      else if (e.key === "1") handleSelectViewpoint("inside");
      else if (e.key === "2") handleSelectViewpoint("chair");
      else if (e.key === "3") handleSelectViewpoint("photo");
      else if (e.key === "4") handleSelectViewpoint("bed");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeModal,
    cinemaMode,
    lightingPanelOpen,
    timeMenuOpen,
    musicMenuOpen,
    mobileExpandedPC,
    viewMode,
    handleToggleDeskLamp,
    handleToggleNeon,
    handleTogglePauseMusic,
    isMusicActive,
    toggleVoiceMute,
    handleSelectViewpoint,
  ]);

  // Strict interior-only viewpoints (NO Dollhouse / NO outroom!)
  const viewpointItems: { id: RoomViewMode; label: string; icon: typeof faCompass }[] = useMemo(
    () => [
      { id: "inside", label: "360°", icon: faCompass },
      { id: "chair", label: t("Komputer", "PC"), icon: faChair },
      { id: "photo", label: t("Foto", "Photo"), icon: faImage },
      { id: "bed", label: t("Kasur", "Bed"), icon: faBed },
    ],
    [t]
  );

  const scheduleOptions: { id: ScheduleOverride; label: string }[] = useMemo(
    () => [
      { id: "auto", label: "Live WITA" },
      { id: "morning", label: t("Pagi · Sarapan", "Morning · Breakfast") },
      { id: "day", label: t("Siang · Bekerja", "Day · Working") },
      { id: "night", label: t("Malam · Tidur", "Night · Sleep") },
      { id: "birthday", label: t("22 Sep · Ultah", "Sep 22 · Birthday") },
    ],
    [t]
  );

  return (
    <>
      <SEO
        title={t("Jelajahi Kamar 3D | AgungDev", "Explore 3D Room | AgungDev")}
        description={t(
          "Jelajahi kamar 3D interaktif Agung Putra (AgungDev) secara 360 derajat dengan jadwal WITA, monitor Windows 11, playlist musik, dan kontrol lampu.",
          "Explore Agung Putra's interactive 360-degree 3D room featuring live Bali WITA routines, Windows 11 monitor, music playlist, and smart lighting."
        )}
        url="https://www.agungwandev.com/room"
      />

      <main
        className="fixed inset-0 h-dvh-safe w-full z-30 bg-[#05070e] overflow-hidden select-none touch-none"
        aria-label={t("Kamar 3D Interaktif AgungDev", "AgungDev Interactive 3D Room")}
      >
        {/* Accessible Screen-Reader Live Announcements for Speech & Music State */}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {speechText ? `Agung: ${speechText}` : ""}
        </div>

        {!caps.supportsWebGL || webglLost ? (
          <div className="fixed inset-0 h-dvh-safe flex items-center justify-center bg-[#05070e] safe-pad text-center z-40">
            <div className="max-w-sm rounded-2xl bg-[#0a0f1d] border border-white/15 p-6 space-y-4 shadow-2xl">
              <h2 className="text-base font-bold text-white">
                {!caps.supportsWebGL
                  ? t("WebGL Tidak Aktif di Browser Ini", "WebGL Unavailable on This Browser")
                  : t("Konteks Grafis 3D Terputus", "3D Graphics Context Interrupted")}
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {!caps.supportsWebGL
                  ? t(
                      "Browser atau perangkat Anda menonaktifkan akselerasi WebGL. Anda tetap bisa menjelajahi seluruh portofolio web AgungDev.",
                      "Your browser or device has WebGL disabled. You can still browse AgungDev's full web portfolio."
                    )
                  : t(
                      "Memori grafis perangkat sedang direset sementara. Ketuk muat ulang untuk memulihkan kamar 3D.",
                      "Device graphics memory was temporarily reset. Tap reload to restore the 3D room."
                    )}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {caps.supportsWebGL && (
                  <button
                    type="button"
                    onClick={() => {
                      setWebglLost(false);
                      setCanvasKey((k) => k + 1);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-white text-slate-950 text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <FontAwesomeIcon icon={faRotateRight} />
                    <span>{t("Muat Ulang 3D", "Reload 3D")}</span>
                  </button>
                )}
                <Link
                  to="/"
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-white/[0.08] border border-white/15 text-white text-xs font-medium inline-flex items-center gap-2"
                >
                  <FontAwesomeIcon icon={faArrowLeft} />
                  <span>{t("Kembali ke Beranda", "Back to Home")}</span>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <RoomErrorBoundary lang={lang}>
            <Canvas
              key={canvasKey}
              dpr={caps.isIOS ? [1, 1.25] : caps.isMobile ? [1, 1.35] : [1, 1.5]}
              camera={{ position: [1.08, 1.48, 1.16], fov: 54, near: 0.08, far: 30 }}
              gl={{
                antialias: !caps.isLowPowerMobile,
                stencil: false,
                alpha: false,
                failIfMajorPerformanceCaveat: false,
                powerPreference: caps.isIOS ? "default" : "high-performance",
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.05,
              }}
              onCreated={({ gl }) => {
                gl.domElement.addEventListener("webglcontextlost", (ev) => {
                  ev.preventDefault();
                  setWebglLost(true);
                });
                gl.domElement.addEventListener("webglcontextrestored", () => {
                  setWebglLost(false);
                });
              }}
            >
              <RoomScene
                lang={lang}
                viewMode={viewMode}
                lighting={lighting}
                witaTimeLabel={witaInfo.formattedTime}
                lofiPlaying={isMusicPlaying}
                pcPowerState={pcPowerState}
                hideInlineScreen={mobileExpandedPC}
                doorOpen={doorOpen}
                doorActionSeq={doorActionSeq}
                wearingEarphones={wearingEarphones}
                chairSpinAngle={chairSpinAngle}
                characterActivity={characterActivity}
                targetActivity={targetActivity}
                expression={expression}
                isBirthday={witaInfo.isBirthday}
                isSpeaking={isSpeaking}
                speechText={speechText}
                showCharacterActions={showCharacterActions}
                onDisturbAvatar={handleDisturbAvatar}
                onFlipWallSwitch={handleFlipWallSwitch}
                onDoorOpenForFetch={handleDoorOpenForFetch}
                onDoorCloseAfterFetch={handleDoorCloseAfterFetch}
                onPutOnEarphones={handlePutOnEarphones}
                onTransitionComplete={handleTransitionComplete}
                onCommandActivity={handleCommandActivity}
                onSpinChair={handleSpinChair}
                onCyclePcRgb={handleCyclePcRgb}
                onDoorToggle={handleDoorToggle}
                onMusicStarted={handlePcMusicStarted}
                onSitAndPlayPC={handleSitAndPlayPC}
                onStandUp={handleStandUp}
                onInspectPhoto={handleInspectPhoto}
                onInspectAchievements={handleInspectAchievements}
                onSelectBedView={() => handleSelectViewpoint("bed")}
                onLightingChange={setLighting}
                onToggleDeskLamp={handleToggleDeskLamp}
                onToggleRoomLight={handleToggleRoomLight}
                onToggleNeon={handleToggleNeon}
                onToggleLofi={() => {
                  setMusicMenuOpen((p) => !p);
                  setLightingPanelOpen(false);
                  setTimeMenuOpen(false);
                }}
                onPingPhone={handlePingPhone}
                onCycleTime={handleCycleTime}
                onWaterPlant={handleWaterPlant}
                onHoverChange={setHoverInfo}
              />
            </Canvas>
          </RoomErrorBoundary>
        )}

        {/* Mobile Portrait -> Landscape Rotation Prompt */}
        <LandscapePrompt contextLabelId="Kamar 3D" contextLabelEn="3D Room" />

        {/* Restore HUD Pill when in Cinema Mode */}
        {cinemaMode && (
          <button
            type="button"
            onClick={() => setCinemaMode(false)}
            className="fixed z-50 inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl bg-[#090d16]/85 hover:bg-[#111827] border border-white/15 backdrop-blur-xl text-xs font-semibold text-white shadow-xl"
            style={{
              top: "max(0.75rem, env(safe-area-inset-top))",
              right: "max(0.75rem, env(safe-area-inset-right))",
            }}
          >
            <FontAwesomeIcon icon={faEye} className="text-sky-300" aria-hidden="true" />
            <span>{t("Tampilkan Kontrol", "Show Controls")}</span>
          </button>
        )}

        {/* ==================== TOP COMPACT RESPONSIVE BAR (iPhone Notch & Safe-Area Ready) ==================== */}
        {!cinemaMode && (
          <header className="fixed safe-hud-top z-40 flex items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 relative">
              <Link
                to="/"
                aria-label={t("Kembali ke Beranda", "Back to Home")}
                className="inline-flex items-center justify-center gap-1.5 min-w-[38px] h-9 sm:h-9 px-2.5 sm:px-3 rounded-xl bg-[#090d16]/90 hover:bg-[#111827] border border-white/[0.12] backdrop-blur-xl text-xs font-semibold text-white shadow-lg transition-colors"
              >
                <FontAwesomeIcon icon={faArrowLeft} className="text-[11px] text-sky-300" aria-hidden="true" />
                <span className="hidden sm:inline">{t("Beranda", "Home")}</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setTimeMenuOpen((p) => !p);
                  setLightingPanelOpen(false);
                  setMusicMenuOpen(false);
                }}
                aria-expanded={timeMenuOpen}
                className={`inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-xl border backdrop-blur-xl text-xs font-medium shadow-lg transition-colors ${
                  witaInfo.isBirthday
                    ? "bg-amber-500/20 border-amber-400/40 text-amber-100"
                    : "bg-[#090d16]/90 hover:bg-[#111827] border-white/[0.12] text-slate-200"
                }`}
                title={t("Jadwal WITA & mode waktu", "Live WITA time & schedule")}
              >
                <FontAwesomeIcon
                  icon={witaInfo.isBirthday ? faCakeCandles : faClock}
                  className={witaInfo.isBirthday ? "text-amber-300 text-xs" : "text-sky-300 text-xs"}
                  aria-hidden="true"
                />
                <span className="font-mono text-[11px]">{witaInfo.formattedTime}</span>
                <span className="hidden md:inline text-slate-400 border-l border-white/10 pl-2">
                  {witaInfo.periodLabel}
                </span>
              </button>

              {timeMenuOpen && (
                <div className="absolute top-11 left-0 w-48 max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain rounded-xl bg-[#090d16]/95 backdrop-blur-2xl border border-white/[0.12] shadow-2xl p-1.5 space-y-0.5 z-50">
                  {scheduleOptions.map((opt) => {
                    const active = scheduleOverride === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setScheduleOverride(opt.id);
                          setTimeMenuOpen(false);
                        }}
                        className={`w-full min-h-[36px] px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                          active
                            ? "bg-white text-slate-950 font-semibold"
                            : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Controls: ID/EN + Playlist Music + Voice + Lampu + Color Tone + Cinema + Guide */}
            <div className="pointer-events-auto flex items-center gap-1.5 relative">
              <button
                type="button"
                onClick={toggleLang}
                title={t("Ganti Bahasa (Indonesia / English)", "Switch Language (Indonesian / English)")}
                aria-label={t("Ganti Bahasa", "Switch Language")}
                className="h-9 px-2.5 rounded-xl bg-[#090d16]/90 hover:bg-[#111827] border border-white/[0.12] backdrop-blur-xl text-[11px] font-mono font-semibold text-slate-200 hover:text-white shadow-lg inline-flex items-center gap-1.5 transition-colors"
              >
                <FontAwesomeIcon icon={faLanguage} className="text-sky-300 text-xs" aria-hidden="true" />
                <span>{lang.toUpperCase()}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMusicMenuOpen((p) => !p);
                  setLightingPanelOpen(false);
                  setTimeMenuOpen(false);
                }}
                aria-expanded={musicMenuOpen}
                title={t("Playlist Musik Kamar", "Room Music Playlist")}
                aria-label={t("Playlist Musik Kamar", "Room Music Playlist")}
                className={`h-9 px-2.5 rounded-xl border backdrop-blur-xl text-xs shadow-lg inline-flex items-center gap-1.5 transition-colors ${
                  isMusicPlaying
                    ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                    : isMusicActive && isMusicPaused
                    ? "bg-amber-500/20 border-amber-400/40 text-amber-200"
                    : "bg-[#090d16]/90 border-white/[0.12] text-slate-300 hover:text-white"
                }`}
              >
                <FontAwesomeIcon icon={wearingEarphones ? faHeadphones : faMusic} aria-hidden="true" />
                <span className="hidden md:inline font-medium max-w-[110px] truncate">
                  {activeTrack
                    ? activeTrack.title
                    : synthLofiPlaying
                    ? "Lofi"
                    : t("Musik", "Music")}
                </span>
              </button>

              {/* Compact Room Music Playlist Popover (Pause/Resume + Stop + Landscape-Safe Scroll) */}
              {musicMenuOpen && (
                <div className="absolute top-11 right-0 w-[min(18rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-5.5rem)] flex flex-col rounded-2xl bg-[#090d16]/95 backdrop-blur-2xl border border-white/[0.12] shadow-2xl p-2 space-y-1 z-50">
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-white/[0.07] shrink-0">
                    <span className="text-[11px] font-semibold text-white">
                      {t("Playlist Musik Kamar", "Room Music Playlist")}
                    </span>
                    {isMusicActive && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handleTogglePauseMusic}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium transition-colors ${
                            isMusicPaused
                              ? "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200"
                              : "bg-amber-500/20 hover:bg-amber-500/30 text-amber-200"
                          }`}
                          aria-label={isMusicPaused ? t("Lanjutkan musik", "Resume music") : t("Jeda musik", "Pause music")}
                        >
                          <FontAwesomeIcon icon={isMusicPaused ? faPlay : faPause} className="text-[8px]" aria-hidden="true" />
                          <span>{isMusicPaused ? t("Lanjut", "Play") : t("Jeda", "Pause")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleStopMusic}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-[10px] font-medium"
                          aria-label={t("Matikan musik", "Stop music")}
                        >
                          <FontAwesomeIcon icon={faStop} className="text-[8px]" aria-hidden="true" />
                          <span>{t("Stop", "Stop")}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="overflow-y-auto overscroll-contain space-y-0.5 pr-0.5">
                    {ROOM_PLAYLIST.map((track) => {
                      const active = activeTrack?.id === track.id;
                      const playingThis = active && !isMusicPaused;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => handleSelectPlaylistTrack(track)}
                          className={`w-full min-h-[44px] px-2.5 py-2 rounded-xl text-left flex items-center gap-2.5 transition-colors ${
                            active
                              ? isMusicPaused
                                ? "bg-amber-500/15 border border-amber-400/35 text-white"
                                : "bg-emerald-500/20 border border-emerald-400/35 text-white"
                              : "hover:bg-white/[0.07] text-slate-200 border border-transparent"
                          }`}
                        >
                          <img
                            src={track.thumbnail}
                            alt=""
                            className="w-9 h-7 rounded object-cover shrink-0 bg-slate-900"
                            loading="lazy"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-medium truncate">{track.title}</div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {active && isMusicPaused
                                ? `${track.artist} · ${t("Dijeda", "Paused")}`
                                : track.artist}
                            </div>
                          </div>
                          <FontAwesomeIcon
                            icon={playingThis ? faPause : faPlay}
                            className={`text-[10px] shrink-0 ${
                              playingThis
                                ? "text-emerald-300"
                                : active
                                ? "text-amber-300"
                                : "text-slate-500"
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={handleSelectOfflineLofi}
                      className={`w-full min-h-[42px] px-2.5 py-2 rounded-xl text-left flex items-center justify-between transition-colors ${
                        synthLofiPlaying
                          ? isMusicPaused
                            ? "bg-amber-500/15 border border-amber-400/35 text-white"
                            : "bg-emerald-500/20 border border-emerald-400/35 text-white"
                          : "hover:bg-white/[0.07] text-slate-300 border border-transparent"
                      }`}
                    >
                      <span className="text-xs font-medium">
                        {synthLofiPlaying && isMusicPaused
                          ? `${t("Lofi Ambient (Offline)", "Lofi Ambient (Offline)")} · ${t("Dijeda", "Paused")}`
                          : t("Lofi Ambient (Offline)", "Lofi Ambient (Offline)")}
                      </span>
                      <FontAwesomeIcon
                        icon={synthLofiPlaying && !isMusicPaused ? faPause : faPlay}
                        className="text-[10px] text-sky-300"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={toggleVoiceMute}
                aria-pressed={!voiceMuted}
                title={voiceMuted ? t("Aktifkan suara (M)", "Unmute voice (M)") : t("Bisukan suara (M)", "Mute voice (M)")}
                aria-label={voiceMuted ? t("Aktifkan suara", "Unmute voice") : t("Bisukan suara", "Mute voice")}
                className={`w-9 h-9 rounded-xl border backdrop-blur-xl text-xs shadow-lg flex items-center justify-center transition-colors ${
                  !voiceMuted
                    ? "bg-sky-500/15 border-sky-400/35 text-sky-300 hover:bg-sky-500/25"
                    : "bg-[#090d16]/90 border-white/[0.12] text-slate-400 hover:text-white"
                }`}
              >
                <FontAwesomeIcon icon={voiceMuted ? faVolumeXmark : faVolumeHigh} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleToggleDeskLamp}
                aria-pressed={lighting.deskLampOn}
                title={t("Lampu Belajar (L)", "Study Lamp (L)")}
                aria-label={t("Lampu Belajar", "Study Lamp")}
                className={`w-9 h-9 sm:w-auto sm:px-3 rounded-xl border backdrop-blur-xl text-xs font-semibold shadow-lg flex items-center justify-center gap-1.5 transition-colors ${
                  lighting.deskLampOn
                    ? "bg-amber-500/20 border-amber-400/40 text-amber-200"
                    : "bg-[#090d16]/90 border-white/[0.12] text-slate-300 hover:text-white"
                }`}
              >
                <FontAwesomeIcon icon={faLightbulb} className="text-xs" aria-hidden="true" />
                <span className="hidden md:inline">{t("Lampu", "Lamp")}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLightingPanelOpen((p) => !p);
                  setTimeMenuOpen(false);
                  setMusicMenuOpen(false);
                }}
                aria-expanded={lightingPanelOpen}
                aria-label={t("Color Tone Lampu & Neon", "Room & Neon Color Tone")}
                title={t("Color Tone Lampu & Neon (C)", "Room & Neon Color Tone (C)")}
                className={`inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl border backdrop-blur-xl text-xs font-semibold shadow-lg transition-colors ${
                  lightingPanelOpen
                    ? "bg-white text-slate-950 border-white"
                    : "bg-[#090d16]/90 hover:bg-[#111827] border-white/[0.12] text-white"
                }`}
              >
                <FontAwesomeIcon
                  icon={faPalette}
                  className={lightingPanelOpen ? "text-slate-900 text-xs" : "text-sky-300 text-xs"}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Color Tone</span>
                <span className="flex items-center -space-x-1" aria-hidden="true">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/40"
                    style={{ backgroundColor: lighting.roomLightOn ? lighting.roomLightColor : "#334155" }}
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/40"
                    style={{ backgroundColor: lighting.neonOn ? lighting.neonColor : "#334155" }}
                  />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLightingPanelOpen(false);
                  setTimeMenuOpen(false);
                  setMusicMenuOpen(false);
                  setCinemaMode(true);
                }}
                title={t("Mode Bersih (H)", "Hide HUD (H)")}
                aria-label={t("Mode Bersih", "Hide HUD")}
                className="hidden sm:flex w-9 h-9 rounded-xl bg-[#090d16]/90 hover:bg-[#111827] border border-white/[0.12] backdrop-blur-xl text-slate-200 hover:text-white items-center justify-center text-xs shadow-lg transition-colors"
              >
                <FontAwesomeIcon icon={faEyeSlash} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setLightingPanelOpen(false);
                  setTimeMenuOpen(false);
                  setMusicMenuOpen(false);
                  setActiveModal("roomInfo");
                }}
                title={t("Panduan (I)", "Guide (I)")}
                aria-label={t("Panduan", "Guide")}
                className="w-9 h-9 rounded-xl bg-[#090d16]/90 hover:bg-[#111827] border border-white/[0.12] backdrop-blur-xl text-slate-200 hover:text-white flex items-center justify-center text-xs shadow-lg transition-colors"
              >
                <FontAwesomeIcon icon={faCircleQuestion} aria-hidden="true" />
              </button>
            </div>
          </header>
        )}

        {/* Compact Now-Playing Dock + Cross-Browser YouTube Audio Controller (True Pause / Resume!) */}
        {isMusicActive && viewMode !== "chair" && !mobileExpandedPC && (
          <div
            className={`fixed z-40 pointer-events-auto flex flex-col items-start ${
              cinemaMode ? "opacity-0 pointer-events-none" : ""
            }`}
            style={{
              bottom: "max(4.1rem, calc(env(safe-area-inset-bottom) + 3.5rem))",
              left: "max(0.75rem, env(safe-area-inset-left))",
            }}
          >
            {activeTrack && (
              <RoomYouTubeAudio
                videoId={activeTrack.youtubeId}
                title={activeTrack.title}
                paused={isMusicPaused}
                showMiniPlayer={!cinemaMode && activeModal === "none" && showVideoMiniPlayer}
                onSyncPaused={(nextPaused) => setIsMusicPaused(nextPaused)}
              />
            )}

            {!cinemaMode && activeModal === "none" && (
              <div
                className={`inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 rounded-xl bg-[#090d16]/90 border backdrop-blur-xl shadow-xl text-xs ${
                  isMusicPaused ? "border-amber-400/35" : "border-emerald-400/35"
                }`}
              >
                <FontAwesomeIcon
                  icon={faHeadphones}
                  className={isMusicPaused ? "text-amber-300 text-[11px]" : "text-emerald-300 text-[11px]"}
                  aria-hidden="true"
                />
                <div className="min-w-0 max-w-[130px] sm:max-w-[165px]">
                  <div className="text-slate-100 font-medium truncate leading-tight">
                    {activeTrack ? activeTrack.title : "Lofi Ambient"}
                  </div>
                  {isMusicPaused && (
                    <div className="text-[9px] text-amber-300 leading-none mt-0.5">
                      {t("Dijeda", "Paused")}
                    </div>
                  )}
                </div>

                {/* Pause / Resume Button */}
                <button
                  type="button"
                  onClick={handleTogglePauseMusic}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] transition-colors ${
                    isMusicPaused
                      ? "bg-emerald-500/25 hover:bg-emerald-500/35 text-emerald-200"
                      : "bg-white/[0.1] hover:bg-amber-500/25 text-white"
                  }`}
                  title={isMusicPaused ? t("Lanjutkan musik", "Resume music") : t("Jeda musik", "Pause music")}
                  aria-label={isMusicPaused ? t("Lanjutkan musik", "Resume music") : t("Jeda musik", "Pause music")}
                >
                  <FontAwesomeIcon icon={isMusicPaused ? faPlay : faPause} aria-hidden="true" />
                </button>

                {/* Optional Mini-Player Toggle for YouTube tracks (especially helpful on iPhone Safari!) */}
                {activeTrack && (
                  <button
                    type="button"
                    onClick={() => setShowVideoMiniPlayer((v) => !v)}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] transition-colors ${
                      showVideoMiniPlayer
                        ? "bg-sky-500/25 text-sky-200"
                        : "bg-white/[0.08] hover:bg-white/[0.15] text-slate-300"
                    }`}
                    title={
                      showVideoMiniPlayer
                        ? t("Sembunyikan pemutar mini", "Hide mini player")
                        : t("Tampilkan pemutar mini", "Show mini player")
                    }
                    aria-label={
                      showVideoMiniPlayer
                        ? t("Sembunyikan pemutar mini", "Hide mini player")
                        : t("Tampilkan pemutar mini", "Show mini player")
                    }
                  >
                    <FontAwesomeIcon icon={faVideo} aria-hidden="true" />
                  </button>
                )}

                {/* Stop Music Button */}
                <button
                  type="button"
                  onClick={handleStopMusic}
                  className="w-7 h-7 rounded-lg bg-white/[0.08] hover:bg-rose-500/30 text-slate-300 hover:text-white flex items-center justify-center text-[10px] transition-colors"
                  title={t("Matikan musik", "Stop music")}
                  aria-label={t("Matikan musik", "Stop music")}
                >
                  <FontAwesomeIcon icon={faStop} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Subtle Hover Pill */}
        {hoverInfo && activeModal === "none" && viewMode !== "chair" && (
          <div
            className="fixed inset-x-0 z-40 flex justify-center px-4 pointer-events-none"
            style={{ bottom: "max(4.4rem, calc(env(safe-area-inset-bottom) + 3.8rem))" }}
          >
            <div className="px-3.5 py-1.5 rounded-xl bg-[#090d16]/90 border border-white/[0.12] backdrop-blur-xl shadow-xl text-center">
              <span className="text-xs font-semibold text-white">{hoverInfo.title}</span>
              <span className="text-[11px] text-slate-400 ml-2 hidden sm:inline">
                {hoverInfo.hint}
              </span>
            </div>
          </div>
        )}

        {/* Seated Windows Controls */}
        {viewMode === "chair" && activeModal === "none" && !mobileExpandedPC && (
          <div
            className="fixed inset-x-0 z-40 flex justify-center px-4 pointer-events-none"
            style={{ bottom: "max(4.4rem, calc(env(safe-area-inset-bottom) + 3.8rem))" }}
          >
            <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#090d16]/95 border border-white/[0.12] backdrop-blur-xl shadow-xl">
              <button
                type="button"
                onClick={() => setMobileExpandedPC(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] text-xs font-medium text-white transition-colors"
              >
                <FontAwesomeIcon icon={faExpand} className="text-[10px] text-sky-300" aria-hidden="true" />
                <span>{t("Perbesar", "Expand")}</span>
              </button>
              <button
                type="button"
                onClick={handleStandUp}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold transition-colors"
              >
                <FontAwesomeIcon icon={faRightFromBracket} className="text-[10px]" aria-hidden="true" />
                <span>{t("Berdiri", "Stand Up")}</span>
              </button>
            </div>
          </div>
        )}

        {/* Bottom Viewpoint Dock (Strict Interior Views Only + iPhone Home Bar Safe Area!) */}
        {!cinemaMode && activeModal === "none" && !mobileExpandedPC && (
          <nav
            className="fixed safe-hud-bottom z-40 flex justify-center pointer-events-none"
            aria-label={t("Sudut kamera", "Camera viewpoints")}
          >
            <div className="pointer-events-auto rounded-2xl bg-[#090d16]/90 backdrop-blur-2xl border border-white/[0.12] p-1 max-w-full overflow-x-auto no-scrollbar shadow-2xl">
              <div className="flex items-center gap-0.5 sm:gap-1">
                {viewpointItems.map((item) => {
                  const active = viewMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectViewpoint(item.id)}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-medium whitespace-nowrap transition-colors ${
                        active
                          ? "bg-white text-slate-950 font-semibold"
                          : "text-slate-300 hover:text-white hover:bg-white/[0.08]"
                      }`}
                    >
                      <FontAwesomeIcon
                        icon={item.icon}
                        className={`text-[11px] ${active ? "text-slate-950" : "text-sky-300"}`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        )}

        {/* Precision Auto-Scaled Windows 11 Viewport for Mobile, iPhone, Android, Tablet & Desktop */}
        {mobileExpandedPC && (
          <div
            className="fixed inset-0 h-dvh-safe z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center safe-pad"
            role="dialog"
            aria-modal="true"
            aria-label={t("Layar Komputer Windows 11", "Windows 11 PC Screen")}
          >
            <div
              className="flex items-center justify-between gap-2 mb-2"
              style={{ width: `${Math.round(800 * pcFitScale)}px`, maxWidth: "100%" }}
            >
              <button
                type="button"
                onClick={handleStandUp}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-white/[0.1] hover:bg-white/[0.18] text-white text-xs font-medium transition-colors"
              >
                <FontAwesomeIcon icon={faRightFromBracket} className="text-[10px]" aria-hidden="true" />
                <span>{t("Berdiri", "Stand Up")}</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileExpandedPC(false)}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-white hover:bg-slate-200 text-slate-950 text-xs font-semibold transition-colors"
              >
                <FontAwesomeIcon icon={faTimes} aria-hidden="true" />
                <span>{t("Lihat Monitor 3D", "3D Monitor View")}</span>
              </button>
            </div>
            <div
              className="relative rounded-xl border border-white/15 shadow-2xl overflow-hidden bg-[#071226]"
              style={{
                width: `${Math.round(800 * pcFitScale)}px`,
                height: `${Math.round(450 * pcFitScale)}px`,
              }}
            >
              <div
                style={{
                  width: "800px",
                  height: "450px",
                  transform: `scale(${pcFitScale})`,
                  transformOrigin: "top left",
                }}
              >
                <WindowsDesktop3D
                  lang={lang}
                  lighting={lighting}
                  isBooting={pcPowerState === "booting"}
                  onLightingChange={setLighting}
                  onStandUp={handleStandUp}
                  onMusicStarted={handlePcMusicStarted}
                />
              </div>
            </div>
          </div>
        )}

        <LightingControls
          isOpen={lightingPanelOpen && activeModal === "none"}
          lighting={lighting}
          onChange={setLighting}
          onClose={() => setLightingPanelOpen(false)}
        />

        {activeModal === "about" && (
          <AboutPhotoModal
            onClose={() => {
              setActiveModal("none");
              setViewMode("inside");
            }}
          />
        )}

        {activeModal === "achievements" && (
          <AchievementsModal onClose={() => setActiveModal("none")} />
        )}

        {activeModal === "roomInfo" && (
          <RoomInfoModal onClose={() => setActiveModal("none")} />
        )}
      </main>
    </>
  );
};
