import { useMemo } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faLightbulb,
  faPowerOff,
  faSun,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import { useLanguage } from "../../context/LanguageContext";
import {
  ROOM_SCENE_PRESETS,
  type DeskLampTone,
  type RoomLightingState,
} from "./types";

interface LightingControlsProps {
  isOpen: boolean;
  lighting: RoomLightingState;
  onChange: (next: RoomLightingState) => void;
  onClose: () => void;
}

const ROOM_COLOR_TONES = [
  { name: "Warm", hex: "#FFE2AA" },
  { name: "Daylight", hex: "#F5F7FA" },
  { name: "Sunset", hex: "#FF9E57" },
  { name: "Ocean", hex: "#38BDF8" },
  { name: "Violet", hex: "#A855F7" },
  { name: "Rose", hex: "#FB7185" },
  { name: "Mint", hex: "#34D399" },
];

const NEON_COLOR_TONES = [
  { name: "Amber", hex: "#FF9B26" },
  { name: "Cyan", hex: "#00E5FF" },
  { name: "Pink", hex: "#FF2E93" },
  { name: "Green", hex: "#22C55E" },
  { name: "Purple", hex: "#A855F7" },
  { name: "Red", hex: "#FF3B30" },
  { name: "Ice", hex: "#E0F2FE" },
];

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) =>
    lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) =>
    Math.round(255 * x)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`.toUpperCase();
}

function hexToHue(hex: string): number {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return 38;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return Math.round((h * 60 + 360) % 360);
}

export const LightingControls = ({
  isOpen,
  lighting,
  onChange,
  onClose,
}: LightingControlsProps) => {
  const { lang, t } = useLanguage();
  const roomHue = useMemo(() => hexToHue(lighting.roomLightColor), [lighting.roomLightColor]);
  const neonHue = useMemo(() => hexToHue(lighting.neonColor), [lighting.neonColor]);

  if (!isOpen) return null;

  const update = (patch: Partial<RoomLightingState>) => {
    onChange({ ...lighting, ...patch });
  };

  const deskTones: { id: DeskLampTone; label: string; dot: string }[] = [
    { id: "warm", label: "Warm", dot: "#FFD089" },
    { id: "neutral", label: t("Netral", "Neutral"), dot: "#FFF0D6" },
    { id: "cool", label: "Cool", dot: "#D4ECFF" },
  ];

  return (
    <aside
      className="fixed inset-x-2 bottom-2 sm:inset-x-auto sm:bottom-auto sm:top-16 sm:right-5 z-50 sm:w-[320px] max-h-[calc(100dvh-4.75rem)] sm:max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain rounded-2xl bg-[#090d16]/95 backdrop-blur-2xl border border-white/[0.12] shadow-2xl p-4 space-y-3.5 animate-fade-in-up"
      style={{
        paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
      }}
      aria-label={t("Kontrol Color Tone Lampu", "Room Lighting Controls")}
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
        <h2 className="text-sm font-bold text-white">{t("Color Tone & Lampu", "Color Tone & Lights")}</h2>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white flex items-center justify-center text-xs"
          aria-label={t("Tutup panel lampu", "Close lighting panel")}
        >
          <FontAwesomeIcon icon={faTimes} aria-hidden="true" />
        </button>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-1.5">
        {ROOM_SCENE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onChange({ ...preset.lighting })}
            className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.09] text-[11px] font-medium text-slate-200 transition-colors"
          >
            {lang === "en" ? preset.labelEn : preset.labelId}
          </button>
        ))}
      </div>

      {/* 1. Desk Lamp */}
      <section className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
            <FontAwesomeIcon
              icon={faLightbulb}
              className={lighting.deskLampOn ? "text-amber-300 text-xs" : "text-slate-500 text-xs"}
            />
            {t("Lampu Belajar", "Study Lamp")}
          </span>
          <button
            type="button"
            onClick={() => update({ deskLampOn: !lighting.deskLampOn })}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
              lighting.deskLampOn
                ? "bg-amber-400/20 text-amber-200 border-amber-400/40"
                : "bg-white/[0.05] text-slate-400 border-white/10"
            }`}
          >
            <FontAwesomeIcon icon={faPowerOff} className="text-[9px]" />
            <span>{lighting.deskLampOn ? "ON" : "OFF"}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {deskTones.map((tone) => (
            <button
              key={tone.id}
              type="button"
              onClick={() => update({ deskLampTone: tone.id, deskLampOn: true })}
              className={`px-2 py-1.5 rounded-lg border text-[10px] font-medium flex items-center justify-center gap-1.5 ${
                lighting.deskLampTone === tone.id
                  ? "bg-white/[0.12] border-white/25 text-white"
                  : "bg-white/[0.02] border-white/[0.07] text-slate-400"
              }`}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tone.dot }} />
              <span>{tone.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 2. Room Light */}
      <section className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
            <FontAwesomeIcon
              icon={faSun}
              className="text-xs"
              style={{ color: lighting.roomLightOn ? lighting.roomLightColor : "#64748b" }}
            />
            {t("Lampu Kamar", "Room Light")}
          </span>
          <div className="flex items-center gap-1.5">
            <label className="w-6 h-6 rounded-md overflow-hidden border border-white/20 cursor-pointer relative">
              <input
                type="color"
                value={lighting.roomLightColor}
                onChange={(e) => update({ roomLightColor: e.target.value, roomLightOn: true })}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                aria-label={t("Pilih warna lampu kamar", "Pick room light color")}
              />
              <span className="block w-full h-full" style={{ backgroundColor: lighting.roomLightColor }} />
            </label>
            <button
              type="button"
              onClick={() => update({ roomLightOn: !lighting.roomLightOn })}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                lighting.roomLightOn
                  ? "bg-sky-400/20 text-sky-200 border-sky-400/40"
                  : "bg-white/[0.05] text-slate-400 border-white/10"
              }`}
            >
              <FontAwesomeIcon icon={faPowerOff} className="text-[9px]" />
              <span>{lighting.roomLightOn ? "ON" : "OFF"}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          {ROOM_COLOR_TONES.map((swatch) => (
            <button
              key={swatch.name}
              type="button"
              onClick={() => update({ roomLightColor: swatch.hex, roomLightOn: true })}
              title={swatch.name}
              className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                lighting.roomLightColor.toLowerCase() === swatch.hex.toLowerCase()
                  ? "border-white scale-110"
                  : "border-white/20"
              }`}
              style={{ backgroundColor: swatch.hex }}
              aria-label={swatch.name}
            />
          ))}
        </div>

        <input
          type="range"
          min={0}
          max={360}
          value={roomHue}
          onChange={(e) =>
            update({ roomLightColor: hslToHex(Number(e.target.value), 82, 74), roomLightOn: true })
          }
          className="w-full h-2 rounded-full appearance-none cursor-pointer"
          style={{
            background:
              "linear-gradient(to right, #ff7b7b, #ffd57b, #9cff7b, #7bffff, #7b9cff, #e37bff, #ff7b7b)",
          }}
          aria-label={t("Color tone lampu kamar", "Room light hue")}
        />

        <div className="flex items-center gap-2 text-[10px] text-slate-400">
          <span className="shrink-0">{t("Terang", "Level")}</span>
          <input
            type="range"
            min={0.25}
            max={1.85}
            step={0.05}
            value={lighting.roomLightIntensity}
            onChange={(e) => update({ roomLightIntensity: Number(e.target.value), roomLightOn: true })}
            className="flex-1 accent-sky-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
            aria-label={t("Kecerahan lampu kamar", "Room light brightness")}
          />
          <span className="font-mono text-slate-300 w-9 text-right">
            {Math.round(lighting.roomLightIntensity * 100)}%
          </span>
        </div>
      </section>

      {/* 3. Neon Light */}
      <section className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
            <FontAwesomeIcon
              icon={faBolt}
              className="text-xs"
              style={{ color: lighting.neonOn ? lighting.neonColor : "#64748b" }}
            />
            {t("Lampu Neon", "Neon Light")}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => update({ neonRainbow: !lighting.neonRainbow, neonOn: true })}
              className={`px-2 py-0.5 rounded-full font-mono text-[10px] border ${
                lighting.neonRainbow
                  ? "bg-white/20 border-cyan-300/60 text-white"
                  : "bg-white/[0.05] border-white/10 text-slate-300"
              }`}
            >
              RGB
            </button>
            <button
              type="button"
              onClick={() => update({ neonOn: !lighting.neonOn })}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                lighting.neonOn
                  ? "bg-orange-400/20 text-orange-200 border-orange-400/40"
                  : "bg-white/[0.05] text-slate-400 border-white/10"
              }`}
            >
              <FontAwesomeIcon icon={faPowerOff} className="text-[9px]" />
              <span>{lighting.neonOn ? "ON" : "OFF"}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          {NEON_COLOR_TONES.map((swatch) => (
            <button
              key={swatch.name}
              type="button"
              onClick={() => update({ neonColor: swatch.hex, neonRainbow: false, neonOn: true })}
              title={swatch.name}
              className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                !lighting.neonRainbow &&
                lighting.neonColor.toLowerCase() === swatch.hex.toLowerCase()
                  ? "border-white scale-110"
                  : "border-white/20"
              }`}
              style={{ backgroundColor: swatch.hex }}
              aria-label={swatch.name}
            />
          ))}
        </div>

        <input
          type="range"
          min={0}
          max={360}
          value={neonHue}
          onChange={(e) =>
            update({
              neonColor: hslToHex(Number(e.target.value), 96, 56),
              neonRainbow: false,
              neonOn: true,
            })
          }
          className="w-full h-2 rounded-full appearance-none cursor-pointer"
          style={{
            background:
              "linear-gradient(to right, #ff2e2e, #ffae00, #22ff55, #00e5ff, #3b6eff, #d946ef, #ff2e2e)",
          }}
          aria-label={t("Color tone lampu neon", "Neon light hue")}
        />
      </section>
    </aside>
  );
};
