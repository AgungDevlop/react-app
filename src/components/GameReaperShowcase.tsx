import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faExternalLinkAlt } from "@fortawesome/free-solid-svg-icons";
import { useLanguage } from "../context/LanguageContext";
import { DEVELOPER_PROFILE } from "../data/projects";

type FeatureMode = "gameshub" | "toolkit" | "controls";

export const GameReaperShowcase = () => {
  const { t } = useLanguage();
  const [mode, setMode] = useState<FeatureMode>("gameshub");

  const modes: Record<
    FeatureMode,
    {
      name: string;
      focus: string;
      access: string;
      overlay: string;
      platform: string;
      description: string;
    }
  > = {
    gameshub: {
      name: "GamesHub",
      focus: t("Launcher Terpusat", "Central Launcher"),
      access: t("Tanpa Root", "No Root"),
      overlay: t("Dashboard Koleksi", "Game Library"),
      platform: "Android",
      description: t(
        "Mengumpulkan seluruh gim yang terpasang di perangkat Android ke dalam satu ruang terstruktur agar mudah dikelola dan diluncurkan.",
        "Organizes every installed Android game into one structured space for fast browsing and launching."
      ),
    },
    toolkit: {
      name: "Custom Toolkit",
      focus: t("Utilitas & Overlay", "Utility & Overlay"),
      access: "Floating Panel",
      overlay: t("Pintasan & Statistik", "Shortcuts & Stats"),
      platform: "Android",
      description: t(
        "Menyediakan utilitas pendamping dan panel overlay ringan selama sesi bermain untuk memantau perangkat serta mengakses pintasan cepat.",
        "Provides a lightweight in-game floating overlay for quick shortcuts and live device status monitoring."
      ),
    },
    controls: {
      name: "Advanced Control",
      focus: t("ADB & Kalibrasi", "ADB & Calibration"),
      access: t("Wireless ADB Opsional", "Optional Wireless ADB"),
      overlay: t("Zona Sentuhan", "Touch Zones"),
      platform: "Android",
      description: t(
        "Mendukung konfigurasi kontrol lanjutan termasuk Wireless ADB, kustomisasi zona sentuhan, serta preset respons input.",
        "Supports optional Wireless ADB integration, custom touch-zone presets, and responsive input tuning."
      ),
    },
  };

  const current = modes[mode];

  return (
    <div className="enterprise-panel overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-6 border-b lg:border-b-0 lg:border-r border-white/[0.08]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-sky-300">Agung Softworks</span>
              <span className="font-mono text-slate-400">com.gamereaper.id</span>
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white leading-snug">
                Game Reaper — Game Utility
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Android Game Space, GamesHub &amp; Gaming Toolkit
              </p>
            </div>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              {t(
                "Aplikasi ruang gim dan utilitas Android dari Agung Softworks di Google Play Store. Menyediakan GamesHub terpusat, floating toolkit, pemantauan perangkat, serta kalibrasi sentuhan dan dukungan Wireless ADB.",
                "Android Game Space and gaming utility developed by Agung Softworks on Google Play Store, featuring GamesHub, floating toolkits, device monitoring, touch calibration, and optional Wireless ADB."
              )}
            </p>

            <div className="space-y-2 pt-1">
              <div className="text-xs font-medium text-slate-400">
                {t("Modul Utama", "Core Modules")}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(modes) as FeatureMode[]).map((key) => {
                  const active = mode === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMode(key)}
                      className={`px-2.5 py-2.5 rounded-xl text-xs font-medium transition-colors border truncate ${
                        active
                          ? "bg-white text-slate-950 border-white font-semibold"
                          : "bg-white/[0.04] text-slate-300 border-white/10 hover:text-white"
                      }`}
                    >
                      {modes[key].name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.08]">
            <a
              href={DEVELOPER_PROFILE.playStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-950 hover:bg-slate-200 font-semibold text-xs sm:text-sm transition-colors w-full sm:w-auto"
            >
              <span>{t("Buka di Google Play", "View on Google Play")}</span>
              <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[10px] shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="lg:col-span-6 p-6 sm:p-8 bg-black/20 flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
            <span className="font-semibold text-white text-sm sm:text-base">{current.name}</span>
            <span className="font-mono text-xs text-slate-400">Google Play</span>
          </div>

          <div className="enterprise-grid-shell grid grid-cols-2 gap-px">
            <SpecCell label={t("Fokus Fitur", "Focus")} value={current.focus} />
            <SpecCell label={t("Model Akses", "Access")} value={current.access} />
            <SpecCell label={t("Antarmuka", "Interface")} value={current.overlay} />
            <SpecCell label="Platform" value={current.platform} />
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-white/[0.03] border border-white/[0.07] rounded-xl p-4">
            {current.description}
          </p>
        </div>
      </div>
    </div>
  );
};

const SpecCell = ({ label, value }: { label: string; value: string }) => (
  <div className="enterprise-grid-cell p-4">
    <div className="text-[11px] font-mono text-slate-400">{label}</div>
    <div className="font-semibold text-sm text-white mt-1">{value}</div>
  </div>
);
