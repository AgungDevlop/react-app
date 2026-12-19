export type RoomViewMode = "inside" | "chair" | "photo" | "bed";

export type DeskLampTone = "warm" | "neutral" | "cool";

export type CharacterActivity =
  | "sleeping"
  | "waking_up"
  | "walking_to_switch"
  | "flipping_switch"
  | "lying_down"
  | "walking"
  | "walking_to_door"
  | "opening_door"
  | "exiting_for_earphones"
  | "returning_with_earphones"
  | "closing_door"
  | "eating"
  | "coding"
  | "stretching"
  | "phone_break";

export type RestingActivity = "sleeping" | "eating" | "coding" | "stretching" | "phone_break";

export type ScheduleOverride = "auto" | "morning" | "day" | "night" | "birthday";

export interface RoomLightingState {
  roomLightOn: boolean;
  roomLightColor: string;
  roomLightIntensity: number;
  deskLampOn: boolean;
  deskLampTone: DeskLampTone;
  neonOn: boolean;
  neonColor: string;
  neonRainbow: boolean;
  neonIntensity: number;
}

export type ActiveRoomModal = "none" | "about" | "achievements" | "roomInfo";

export interface HoverInfo {
  id: string;
  title: string;
  hint: string;
}

export const DEFAULT_LIGHTING: RoomLightingState = {
  roomLightOn: true,
  roomLightColor: "#FFE2AA",
  roomLightIntensity: 1.25,
  deskLampOn: true,
  deskLampTone: "warm",
  neonOn: true,
  neonColor: "#FF9B26",
  neonRainbow: false,
  neonIntensity: 1.35,
};

export const SLEEP_NIGHT_LIGHTING: RoomLightingState = {
  roomLightOn: true,
  roomLightColor: "#FFB26B",
  roomLightIntensity: 0.28,
  deskLampOn: false,
  deskLampTone: "warm",
  neonOn: true,
  neonColor: "#FF8A2B",
  neonRainbow: false,
  neonIntensity: 0.55,
};

export const DESK_LAMP_TONE_HEX: Record<DeskLampTone, string> = {
  warm: "#FFD089",
  neutral: "#FFF0D6",
  cool: "#D4ECFF",
};

export interface RoomPresetScene {
  id: string;
  labelId: string;
  labelEn: string;
  lighting: RoomLightingState;
}

export const ROOM_SCENE_PRESETS: RoomPresetScene[] = [
  {
    id: "original",
    labelId: "Asli Kamar",
    labelEn: "Room Default",
    lighting: {
      roomLightOn: true,
      roomLightColor: "#FFE2AA",
      roomLightIntensity: 1.25,
      deskLampOn: true,
      deskLampTone: "warm",
      neonOn: true,
      neonColor: "#FF9B26",
      neonRainbow: false,
      neonIntensity: 1.35,
    },
  },
  {
    id: "gaming",
    labelId: "Malam Gaming",
    labelEn: "Gaming Night",
    lighting: {
      roomLightOn: true,
      roomLightColor: "#3B82F6",
      roomLightIntensity: 0.48,
      deskLampOn: true,
      deskLampTone: "cool",
      neonOn: true,
      neonColor: "#00E5FF",
      neonRainbow: false,
      neonIntensity: 1.75,
    },
  },
  {
    id: "cyberpunk",
    labelId: "Cyberpunk",
    labelEn: "Cyberpunk",
    lighting: {
      roomLightOn: true,
      roomLightColor: "#8B5CF6",
      roomLightIntensity: 0.52,
      deskLampOn: false,
      deskLampTone: "cool",
      neonOn: true,
      neonColor: "#FF2E93",
      neonRainbow: false,
      neonIntensity: 1.85,
    },
  },
  {
    id: "study",
    labelId: "Fokus",
    labelEn: "Focus",
    lighting: {
      roomLightOn: true,
      roomLightColor: "#F5F7FA",
      roomLightIntensity: 1.48,
      deskLampOn: true,
      deskLampTone: "neutral",
      neonOn: true,
      neonColor: "#FBBF24",
      neonRainbow: false,
      neonIntensity: 0.9,
    },
  },
  {
    id: "rgb",
    labelId: "RGB Flow",
    labelEn: "RGB Flow",
    lighting: {
      roomLightOn: true,
      roomLightColor: "#6366F1",
      roomLightIntensity: 0.55,
      deskLampOn: true,
      deskLampTone: "warm",
      neonOn: true,
      neonColor: "#00E5FF",
      neonRainbow: true,
      neonIntensity: 1.7,
    },
  },
];
