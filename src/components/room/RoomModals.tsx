import { useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCheck,
  faCopy,
  faExternalLinkAlt,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import { useLanguage } from "../../context/LanguageContext";
import { DEVELOPER_PROFILE, PROJECTS } from "../../data/projects";

interface ModalBaseProps {
  onClose: () => void;
}

export const AboutPhotoModal = ({ onClose }: ModalBaseProps) => {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER_PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${DEVELOPER_PROFILE.email}`;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-about-title"
    >
      <div
        className="w-full sm:max-w-lg max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-t-2xl sm:rounded-2xl bg-[#090d16] border border-white/[0.1] shadow-2xl animate-fade-in-up"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <img
                src="/images/agung-portrait.jpg"
                alt="Agung Putra"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-white/15 shrink-0"
              />
              <div className="min-w-0">
                <h2 id="modal-about-title" className="text-xl font-bold text-white truncate">
                  Agung Putra
                </h2>
                <p className="text-xs font-mono text-sky-300 truncate">
                  AgungDev · Agung Softworks
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {t("Bali, Indonesia · INSTIKI Teknologi Informasi", "Bali, Indonesia · INSTIKI Information Technology")}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white flex items-center justify-center text-xs shrink-0 transition-colors"
              aria-label={t("Tutup profil", "Close profile")}
            >
              <FontAwesomeIcon icon={faTimes} aria-hidden="true" />
            </button>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            {t(
              "Fullstack Web & Android Developer dari Bali. Saat ini aktif mengembangkan ",
              "Fullstack Web & Android Developer based in Bali. Currently building "
            )}
            <a
              href={DEVELOPER_PROFILE.playStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white underline decoration-sky-400/50 underline-offset-4 hover:text-sky-300"
            >
              Game Reaper
            </a>
            {t(
              " di Google Play Store bersama sejumlah platform web dan aplikasi utilitas.",
              " on Google Play Store alongside modern web platforms and utility applications."
            )}
          </p>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] py-2.5 px-2">
              <div className="text-base font-bold text-white font-mono">{PROJECTS.length}</div>
              <div className="text-[11px] text-slate-400">{t("Produk Rilis", "Shipped Apps")}</div>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] py-2.5 px-2">
              <div className="text-base font-bold text-white font-mono">22 Sep</div>
              <div className="text-[11px] text-slate-400">{t("Ulang Tahun", "Birthday")}</div>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] py-2.5 px-2">
              <div className="text-base font-bold text-sky-300 font-mono">Web / APK</div>
              <div className="text-[11px] text-slate-400">{t("Fokus Utama", "Core Focus")}</div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <a
                href={DEVELOPER_PROFILE.playStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-slate-200 transition-colors"
              >
                <span>Game Reaper</span>
                <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[9px]" />
              </a>
              <a
                href={DEVELOPER_PROFILE.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-slate-200 transition-colors"
              >
                <span>TikTok</span>
                <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[9px]" />
              </a>
              <a
                href={DEVELOPER_PROFILE.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-slate-200 transition-colors"
              >
                <span>Instagram</span>
                <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[9px]" />
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-slate-200 transition-colors"
              >
                <FontAwesomeIcon
                  icon={copied ? faCheck : faCopy}
                  className={copied ? "text-emerald-400 text-[10px]" : "text-[10px]"}
                />
                <span>{copied ? t("Tersalin", "Copied") : "Email"}</span>
              </button>
            </div>

            <Link
              to="/projects"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold transition-colors"
            >
              <span>{t("Proyek", "Projects")}</span>
              <FontAwesomeIcon icon={faArrowRight} className="text-[10px]" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AchievementsModal = ({ onClose }: ModalBaseProps) => {
  const { t } = useLanguage();

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-ach-title"
    >
      <div
        className="w-full sm:max-w-lg max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-t-2xl sm:rounded-2xl bg-[#090d16] border border-white/[0.1] shadow-2xl animate-fade-in-up"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 id="modal-ach-title" className="text-lg font-bold text-white">
                {t("Pendidikan & Karya", "Education & Work")}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">INSTIKI Bali · Agung Softworks</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white flex items-center justify-center text-xs"
              aria-label={t("Tutup", "Close")}
            >
              <FontAwesomeIcon icon={faTimes} aria-hidden="true" />
            </button>
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-4">
            <div className="text-sm font-semibold text-white">
              Institut Bisnis dan Teknologi Indonesia (INSTIKI)
            </div>
            <div className="text-xs text-sky-300 mt-0.5">
              {t("Program Studi Teknologi Informasi", "Information Technology Major")}
            </div>
          </div>

          <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-white/[0.02] overflow-hidden">
            {PROJECTS.slice(0, 4).map((proj) => (
              <div
                key={proj.id}
                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{proj.name}</div>
                  <div className="text-[11px] font-mono text-slate-400 truncate">{proj.domain}</div>
                </div>
                <a
                  href={proj.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[11px] text-slate-200 shrink-0"
                >
                  {t("Buka ↗", "Open ↗")}
                </a>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Link
              to="/education"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-slate-200"
            >
              {t("Pendidikan", "Education")}
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold"
            >
              {t("Tutup", "Close")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const RoomInfoModal = ({ onClose }: ModalBaseProps) => {
  const { t } = useLanguage();

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-room-info-title"
    >
      <div
        className="w-full sm:max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-t-2xl sm:rounded-2xl bg-[#090d16] border border-white/[0.1] shadow-2xl p-5 sm:p-6 space-y-4 animate-fade-in-up"
        style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="modal-room-info-title" className="text-base font-bold text-white">
            {t("Panduan Kamar 3D", "3D Room Guide")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 flex items-center justify-center text-xs"
            aria-label={t("Tutup panduan", "Close guide")}
          >
            <FontAwesomeIcon icon={faTimes} aria-hidden="true" />
          </button>
        </div>

        <ul className="space-y-2 text-xs text-slate-300">
          <li className="flex justify-between gap-3 py-1.5 border-b border-white/[0.06]">
            <span className="text-white font-medium">{t("Karakter Agung", "Agung Character")}</span>
            <span className="text-right text-slate-400">
              {t("Klik untuk bicara, peregangan, main HP, atau tidur", "Click to talk, stretch, browse phone, or sleep")}
            </span>
          </li>
          <li className="flex justify-between gap-3 py-1.5 border-b border-white/[0.06]">
            <span className="text-white font-medium">{t("Kursi Gaming", "Gaming Chair")}</span>
            <span className="text-right text-slate-400">
              {t("Klik kursi untuk memutar 360° bersama Agung", "Click chair to spin 360° with Agung")}
            </span>
          </li>
          <li className="flex justify-between gap-3 py-1.5 border-b border-white/[0.06]">
            <span className="text-white font-medium">{t("Monitor PC", "PC Monitor")}</span>
            <span className="text-right text-slate-400">
              {t("Cari video YouTube, Google & aplikasi Windows", "Search YouTube videos, Google & Windows apps")}
            </span>
          </li>
          <li className="flex justify-between gap-3 py-1.5 border-b border-white/[0.06]">
            <span className="text-white font-medium">{t("Lampu & Neon", "Lights & Neon")}</span>
            <span className="text-right text-slate-400">
              {t("Klik lampu/sakelar atau buka Color Tone (C / L)", "Click lamps/switch or open Color Tone (C / L)")}
            </span>
          </li>
          <li className="flex justify-between gap-3 py-1.5 border-b border-white/[0.06]">
            <span className="text-white font-medium">{t("Speaker, HP & Jam", "Speakers, Phone & Clock")}</span>
            <span className="text-right text-slate-400">
              {t("Putar Lofi, cek notif HP, atau ubah waktu WITA", "Play Lofi, ping phone, or switch WITA time")}
            </span>
          </li>
          <li className="flex justify-between gap-3 py-1.5">
            <span className="text-white font-medium">{t("Navigasi Bebas", "Free Camera")}</span>
            <span className="text-right text-slate-400">
              {t(
                "Geser putar 360° · Klik kanan / 2 jari pindah sudut · WASD / klik ganda lantai",
                "Drag to orbit 360° · Right-drag / 2-finger pan · WASD / double-click floor"
              )}
            </span>
          </li>
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold transition-colors"
        >
          {t("Mengerti", "Got it")}
        </button>
      </div>
    </div>
  );
};
