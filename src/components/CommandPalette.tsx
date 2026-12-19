import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCheck,
  faCopy,
  faExternalLinkAlt,
  faGlobe,
  faLanguage,
  faSearch,
} from "@fortawesome/free-solid-svg-icons";
import { useLanguage } from "../context/LanguageContext";
import { DEVELOPER_PROFILE, PROJECTS } from "../data/projects";

interface CommandItem {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  action: () => void;
  external?: boolean;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  exploreMode: boolean;
  onToggleExploreMode: () => void;
}

export const CommandPalette = ({
  isOpen,
  onClose,
  exploreMode,
  onToggleExploreMode,
}: CommandPaletteProps) => {
  const { lang, toggleLang, t } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const items: CommandItem[] = useMemo(
    () => [
      {
        id: "nav-home",
        group: t("Halaman", "Pages"),
        title: t("Beranda", "Home"),
        subtitle: t("Ringkasan profil dan sorotan Game Reaper", "Profile overview and Game Reaper highlight"),
        action: () => {
          navigate("/");
          onClose();
        },
      },
      {
        id: "nav-room",
        group: t("Halaman", "Pages"),
        title: t("Jelajahi Kamar 3D", "Explore 3D Room"),
        subtitle: t("Ruang 3D 360°, komputer Windows 11, kursi putar & kontrol lampu", "360° 3D room, Windows 11 monitor, swivel chair & lighting"),
        action: () => {
          navigate("/room");
          onClose();
        },
      },
      {
        id: "nav-projects",
        group: t("Halaman", "Pages"),
        title: t("Proyek & Studi Kasus", "Projects & Case Studies"),
        subtitle: "Game Reaper, Sub For Unlock, Viplay, Neon Magisk",
        action: () => {
          navigate("/projects");
          onClose();
        },
      },
      {
        id: "nav-skills",
        group: t("Halaman", "Pages"),
        title: t("Keahlian & Teknologi", "Skills & Tech Stack"),
        subtitle: t("Daftar teknologi dan bukti implementasi", "Technologies mapped to shipped products"),
        action: () => {
          navigate("/skills");
          onClose();
        },
      },
      {
        id: "nav-education",
        group: t("Halaman", "Pages"),
        title: t("Pendidikan", "Education"),
        subtitle: t("INSTIKI & riwayat akademik", "INSTIKI & academic history"),
        action: () => {
          navigate("/education");
          onClose();
        },
      },
      {
        id: "nav-testimonials",
        group: t("Halaman", "Pages"),
        title: t("Testimoni", "Testimonials"),
        subtitle: t("Ulasan kerja sama proyek", "Client & collaborator feedback"),
        action: () => {
          navigate("/testimonials");
          onClose();
        },
      },
      {
        id: "nav-hobbies",
        group: t("Halaman", "Pages"),
        title: t("Hobi & Minat", "Hobbies & Interests"),
        subtitle: t("Aktivitas di luar pemrograman", "Activities outside programming"),
        action: () => {
          navigate("/hobbies");
          onClose();
        },
      },
      {
        id: "nav-contact",
        group: t("Halaman", "Pages"),
        title: t("Kontak", "Contact"),
        subtitle: t("Hubungi langsung & form ringkasan proyek", "Direct contact & project brief form"),
        action: () => {
          navigate("/contact");
          onClose();
        },
      },
      ...PROJECTS.map((project) => ({
        id: `proj-${project.id}`,
        group: t("Proyek", "Projects"),
        title: project.name,
        subtitle: project.domain,
        external: true,
        action: () => {
          window.open(project.url, "_blank", "noopener,noreferrer");
          onClose();
        },
      })),
      {
        id: "act-lang",
        group: t("Aksi", "Actions"),
        title: lang === "id" ? "Switch to English (EN)" : "Ganti ke Bahasa Indonesia (ID)",
        subtitle: t("Terjemahkan situs & kamar 3D secara langsung", "Translate website & 3D room smoothly"),
        action: () => {
          toggleLang();
          onClose();
        },
      },
      {
        id: "act-space-view",
        group: t("Aksi", "Actions"),
        title: exploreMode
          ? t("Kembali ke Portofolio", "Back to Portfolio")
          : t("Jelajahi Ruang 3D", "Explore 3D Space"),
        subtitle: t("Tampilan latar belakang luar angkasa 3D", "Interactive 3D space scene"),
        action: () => {
          onToggleExploreMode();
          onClose();
        },
      },
      {
        id: "act-copy-email",
        group: t("Aksi", "Actions"),
        title: copiedEmail
          ? t("Email tersalin!", "Email copied!")
          : `${t("Salin", "Copy")} ${DEVELOPER_PROFILE.email}`,
        subtitle: t("Alamat email resmi AgungDev", "Official AgungDev email"),
        action: async () => {
          try {
            await navigator.clipboard.writeText(DEVELOPER_PROFILE.email);
            setCopiedEmail(true);
            setTimeout(() => setCopiedEmail(false), 1800);
          } catch {
            window.location.href = `mailto:${DEVELOPER_PROFILE.email}`;
          }
        },
      },
      {
        id: "act-tiktok",
        group: t("Aksi", "Actions"),
        title: `TikTok (${DEVELOPER_PROFILE.tiktokHandle})`,
        subtitle: t("Konten coding, Game Reaper & eksperimen 3D", "Coding, Game Reaper & 3D updates"),
        external: true,
        action: () => {
          window.open(DEVELOPER_PROFILE.tiktokUrl, "_blank", "noopener,noreferrer");
          onClose();
        },
      },
    ],
    [copiedEmail, exploreMode, lang, navigate, onClose, onToggleExploreMode, t, toggleLang]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].action();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, filtered, isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-start justify-center pt-[10vh] sm:pt-[14vh] px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t("Pencarian cepat", "Quick search")}
    >
      <div
        className="w-full max-w-xl bg-[#070b15] border border-white/15 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.08]">
          <FontAwesomeIcon icon={faSearch} className="text-slate-400 text-sm" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(
              "Cari halaman, proyek (mis. Game Reaper), atau aksi...",
              "Search pages, projects (e.g. Game Reaper), or actions..."
            )}
            className="w-full bg-transparent text-base sm:text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="min-h-[32px] px-2.5 py-1 rounded bg-white/[0.06] text-[11px] font-mono text-slate-300 hover:text-white"
          >
            {t("Tutup", "Close")}
          </button>
        </div>

        <div className="max-h-[55dvh] overflow-y-auto overscroll-contain p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              {t(`Tidak ditemukan hasil untuk "${query}".`, `No results found for "${query}".`)}
            </div>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.action}
                  className={`w-full flex items-center justify-between gap-4 px-3.5 py-2.5 rounded-xl text-left transition-colors ${
                    selected ? "bg-white/[0.09] text-white" : "text-slate-300 hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-xs text-slate-400 shrink-0">
                      <FontAwesomeIcon
                        icon={
                          item.id === "act-copy-email" && copiedEmail
                            ? faCheck
                            : item.id === "act-space-view"
                            ? faGlobe
                            : item.id === "act-lang"
                            ? faLanguage
                            : faArrowRight
                        }
                        className={item.id === "act-copy-email" && copiedEmail ? "text-emerald-400" : ""}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{item.title}</div>
                      <div className="text-xs text-slate-500 truncate">{item.subtitle}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-slate-500 hidden sm:inline">{item.group}</span>
                    <FontAwesomeIcon
                      icon={
                        item.id === "act-copy-email"
                          ? faCopy
                          : item.external
                          ? faExternalLinkAlt
                          : faArrowRight
                      }
                      className="text-[11px] text-slate-500"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
