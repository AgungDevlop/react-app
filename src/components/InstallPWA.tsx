import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload, faTimes } from "@fortawesome/free-solid-svg-icons";
import { useLanguage } from "../context/LanguageContext";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const InstallPWA = () => {
  const { t } = useLanguage();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div
      className="fixed md:bottom-5 right-4 left-4 sm:left-auto z-40 animate-fade-in-up"
      style={{ bottom: "max(5.5rem, calc(env(safe-area-inset-bottom) + 4.75rem))" }}
    >
      <div className="enterprise-panel p-4 sm:max-w-xs flex items-center gap-3.5 shadow-2xl">
        <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/25 text-sky-300 flex items-center justify-center shrink-0">
          <FontAwesomeIcon icon={faDownload} aria-hidden="true" />
        </div>
        <div className="flex-grow min-w-0">
          <p className="text-white font-semibold text-sm leading-snug">
            {t("Pasang Aplikasi", "Install App")}
          </p>
          <p className="text-slate-400 text-xs mt-0.5">
            {t("Akses lebih cepat dari layar utama.", "Faster access right from your home screen.")}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleInstallClick()}
            className="min-h-[36px] px-3 py-1.5 bg-white hover:bg-slate-200 text-slate-950 font-semibold text-xs rounded-lg transition-colors"
            aria-label={t("Pasang aplikasi", "Install app")}
          >
            {t("Pasang", "Install")}
          </button>
          <button
            type="button"
            onClick={() => setIsVisible(false)}
            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
            aria-label={t("Tutup", "Close")}
          >
            <FontAwesomeIcon icon={faTimes} className="text-xs" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default InstallPWA;
