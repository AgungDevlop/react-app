import { useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faExpand, faMobileScreenButton, faRotate } from "@fortawesome/free-solid-svg-icons";
import { useLanguage } from "../context/LanguageContext";
import { getDeviceCapabilities } from "../utils/deviceCapabilities";

interface LandscapePromptProps {
  contextLabelId?: string;
  contextLabelEn?: string;
}

/**
 * Cross-Browser Mobile Portrait -> Landscape Advisor (iOS Safari, Chrome Android, Edge, Firefox, Samsung Internet).
 * - Uses visualViewport + matchMedia("(orientation: portrait)") for instantaneous iOS Safari rotation updates.
 * - Shows working Fullscreen + Orientation Lock on Android browsers that support it.
 * - Shows clean native iOS rotation guidance on iPhone Safari (which disallows fullscreen/orientation APIs).
 * - Always provides a WCAG-accessible 44px+ portrait continue option.
 */
export const LandscapePrompt = ({
  contextLabelId = "Kamar 3D",
  contextLabelEn = "3D Room",
}: LandscapePromptProps) => {
  const { t } = useLanguage();
  const caps = useMemo(() => getDeviceCapabilities(), []);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [lockNotice, setLockNotice] = useState<string | null>(null);

  useEffect(() => {
    const checkOrientation = () => {
      const vw = window.visualViewport?.width ?? window.innerWidth;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const portraitQuery =
        typeof window.matchMedia === "function"
          ? window.matchMedia("(orientation: portrait)").matches
          : vh > vw;
      const portraitPhone = vw < 768 && (vh > vw || portraitQuery);

      setIsPortraitMobile(portraitPhone);
      if (!portraitPhone) {
        setDismissed(false);
        setLockNotice(null);
      }
    };

    checkOrientation();
    window.addEventListener("resize", checkOrientation);
    window.addEventListener("orientationchange", checkOrientation);
    window.visualViewport?.addEventListener("resize", checkOrientation);

    const mq =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(orientation: portrait)")
        : null;
    if (mq) {
      if (typeof mq.addEventListener === "function") {
        mq.addEventListener("change", checkOrientation);
      } else if (typeof mq.addListener === "function") {
        mq.addListener(checkOrientation);
      }
    }

    return () => {
      window.removeEventListener("resize", checkOrientation);
      window.removeEventListener("orientationchange", checkOrientation);
      window.visualViewport?.removeEventListener("resize", checkOrientation);
      if (mq) {
        if (typeof mq.removeEventListener === "function") {
          mq.removeEventListener("change", checkOrientation);
        } else if (typeof mq.removeListener === "function") {
          mq.removeListener(checkOrientation);
        }
      }
    };
  }, []);

  if (!isPortraitMobile || dismissed) return null;

  const canAutoLandscape = caps.supportsFullscreen && caps.supportsOrientationLock;

  const handleTryLandscapeFullscreen = async () => {
    setLockNotice(null);
    try {
      const rootEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (!document.fullscreenElement) {
        if (typeof rootEl.requestFullscreen === "function") {
          await rootEl.requestFullscreen();
        } else if (typeof rootEl.webkitRequestFullscreen === "function") {
          await rootEl.webkitRequestFullscreen();
        }
      }
      const orient = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      };
      if (orient && typeof orient.lock === "function") {
        await orient.lock("landscape");
      }
    } catch {
      setLockNotice(
        t(
          "Putar ponsel Anda secara horizontal (pastikan rotasi layar aktif).",
          "Rotate your phone horizontally (make sure auto-rotate is enabled)."
        )
      );
    }
  };

  return (
    <div
      className="fixed inset-0 h-dvh-safe z-[80] bg-[#050812]/95 backdrop-blur-xl flex items-center justify-center safe-pad text-center overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="landscape-prompt-title"
    >
      <div className="w-full max-w-xs rounded-2xl bg-[#0a0f1d] border border-white/[0.12] p-6 space-y-5 shadow-2xl">
        {/* Animated Rotating Smartphone Graphic */}
        <div className="flex justify-center py-2" aria-hidden="true">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="w-9 h-14 rounded-xl border-2 border-sky-400/90 bg-sky-500/10 flex flex-col items-center justify-between py-1.5 animate-[rotatePhone_2.6s_ease-in-out_infinite]">
              <span className="w-3 h-0.5 rounded-full bg-sky-300/70" />
              <FontAwesomeIcon icon={faRotate} className="text-sky-300 text-xs" />
              <span className="w-2 h-2 rounded-full border border-sky-300/60" />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <h2 id="landscape-prompt-title" className="text-base font-bold text-white">
            {t("Putar Ponsel ke Mode Lanskap", "Rotate Phone to Landscape")}
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            {t(
              `Tampilan ${contextLabelId} lebih luas, lega, dan nyaman dijelajahi saat ponsel diposisikan secara horizontal.`,
              `The ${contextLabelEn} view is wider, clearer, and much smoother to explore in horizontal landscape mode.`
            )}
          </p>
        </div>

        {caps.isIOS && (
          <div className="rounded-xl bg-sky-500/10 border border-sky-400/20 px-3 py-2.5 text-[11px] text-sky-200 leading-relaxed flex items-start gap-2 text-left">
            <FontAwesomeIcon
              icon={faMobileScreenButton}
              className="text-sky-300 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>
              {t(
                "Di iPhone/Safari, cukup miringkan perangkat dan pastikan Kunci Orientasi nonaktif di Control Center.",
                "On iPhone/Safari, simply turn your device sideways and ensure Portrait Orientation Lock is off in Control Center."
              )}
            </span>
          </div>
        )}

        {lockNotice && (
          <p className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-400/25 rounded-lg px-3 py-2">
            {lockNotice}
          </p>
        )}

        <div className="space-y-2.5 pt-1">
          {canAutoLandscape && (
            <button
              type="button"
              onClick={() => void handleTryLandscapeFullscreen()}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <FontAwesomeIcon icon={faExpand} className="text-[11px]" aria-hidden="true" />
              <span>{t("Aktifkan Mode Lanskap", "Switch to Landscape")}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors ${
              canAutoLandscape
                ? "bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200"
                : "bg-white hover:bg-slate-200 text-slate-950"
            }`}
          >
            {t("Lanjutkan Mode Vertikal", "Continue in Portrait")}
          </button>
        </div>
      </div>
    </div>
  );
};
