import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCube,
  faExternalLinkAlt,
  faGlobe,
} from "@fortawesome/free-solid-svg-icons";
import { SEO } from "../components/SEO";
import { GameReaperShowcase } from "../components/GameReaperShowcase";
import { useApiTranslation, useLanguage } from "../context/LanguageContext";
import { DEVELOPER_PROFILE, PROJECTS, type ProjectItem } from "../data/projects";

const SecondaryProjectCard = ({ item }: { item: ProjectItem }) => {
  const { t } = useLanguage();
  const translatedSummary = useApiTranslation(item.summary);

  return (
    <article className="enterprise-panel-hover p-5 sm:p-6 flex flex-col justify-between space-y-5">
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>{item.category}</span>
          <span className="font-mono">{item.year}</span>
        </div>
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-white leading-snug">{item.name}</h3>
          <p className="font-mono text-xs text-sky-300 mt-0.5">{item.domain}</p>
        </div>
        <p className="text-sm text-slate-300/90 leading-relaxed">{translatedSummary}</p>
      </div>

      <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs">
        <Link to="/projects" className="font-medium text-slate-300 hover:text-white transition-colors">
          {t("Detail Proyek", "Project Details")}
        </Link>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-mono text-sky-300 hover:text-sky-200 transition-colors"
        >
          <span>{t("Kunjungi", "Visit")}</span>
          <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[10px]" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
};

export const Home = () => {
  const { t } = useLanguage();
  const [baliTime, setBaliTime] = useState("");

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Makassar",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date());
        setBaliTime(formatted);
      } catch {
        setBaliTime("UTC+8");
      }
    };
    updateClock();
    const timer = setInterval(updateClock, 15000);
    return () => clearInterval(timer);
  }, []);

  const secondaryProjects = PROJECTS.filter((p) => !p.featured).slice(0, 3);

  const triggerSpaceExplore = () => {
    window.dispatchEvent(new CustomEvent("agungdev:toggle-space"));
  };

  return (
    <>
      <SEO
        title={t("AgungDev — Web & Android Developer", "AgungDev — Web & Android Developer")}
        description={t(
          "Portofolio Agung Putra (AgungDev) — Web & Android Developer dari Bali. Pengembang Game Reaper (com.gamereaper.id), platform web, dan kamar 3D interaktif.",
          "Agung Putra (AgungDev) Portfolio — Web & Android Developer from Bali. Creator of Game Reaper (com.gamereaper.id), web platforms, and an interactive 3D room."
        )}
        url="https://www.agungwandev.com/"
      />

      <div className="space-y-16 md:space-y-20">
        {/* Clean Editorial Hero */}
        <section
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pt-1 md:pt-4"
          aria-label={t("Perkenalan", "Introduction")}
        >
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2.5 pr-4 pl-1.5 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.1]">
              <img
                src="/images/agung-portrait.jpg"
                alt="Agung Putra"
                width="28"
                height="28"
                className="w-7 h-7 rounded-full object-cover border border-white/20"
                loading="eager"
                decoding="async"
              />
              <span className="text-xs font-medium text-slate-200">
                Agung Putra · Bali, {baliTime || "WITA"}
              </span>
            </div>

            <div className="space-y-4">
              <h1 className="text-[2rem] sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight text-white leading-[1.08]">
                Web &amp; Android Developer.
              </h1>

              <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl">
                {t(
                  "Membangun aplikasi Android dan platform web yang ringan serta terukur — termasuk ",
                  "Building practical, responsive web platforms and Android applications — including "
                )}
                <a
                  href={DEVELOPER_PROFILE.playStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white underline decoration-sky-400/50 underline-offset-4 hover:text-sky-300 transition-colors"
                >
                  Game Reaper
                </a>
                {t(
                  " oleh Agung Softworks di Google Play Store dan ruang kamar 3D interaktif berbasis web.",
                  " by Agung Softworks on Google Play Store and an interactive 3D room built for the web."
                )}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/room"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-slate-950 hover:bg-slate-200 font-semibold text-sm transition-colors flex-1 sm:flex-none"
              >
                <FontAwesomeIcon icon={faCube} className="text-xs" aria-hidden="true" />
                <span>{t("Jelajahi Kamar", "Explore Room")}</span>
              </Link>
              <Link
                to="/projects"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-slate-100 font-semibold text-sm transition-colors flex-1 sm:flex-none"
              >
                <span>{t("Lihat Proyek", "View Projects")}</span>
                <FontAwesomeIcon icon={faArrowRight} className="text-xs" aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-slate-300 hover:text-white font-medium text-sm transition-colors w-full sm:w-auto"
              >
                <span>{t("Kontak", "Contact")}</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 sm:gap-8 pt-5 border-t border-white/[0.08] max-w-lg">
              <div>
                <div className="text-xl sm:text-2xl font-bold text-white">{PROJECTS.length}</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {t("Produk Rilis", "Shipped Apps")}
                </div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold text-white">Web &amp; APK</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {t("Fokus Utama", "Core Focus")}
                </div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold text-white">Bali</div>
                <div className="text-xs text-slate-400 mt-0.5">WITA (UTC+8)</div>
              </div>
            </div>
          </div>

          {/* Right Compact Profile & Interactive Room Card */}
          <div className="lg:col-span-5">
            <div className="enterprise-panel p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src="/images/agung-portrait.jpg"
                    alt="Agung Putra"
                    width="64"
                    height="64"
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-white/20 bg-slate-900 shrink-0"
                    loading="eager"
                    decoding="async"
                  />
                  <div className="min-w-0">
                    <div className="text-base font-bold text-white truncate">Agung Putra</div>
                    <div className="font-mono text-xs text-sky-300 truncate">
                      AgungDev · Agung Softworks
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5 truncate">
                      {t("INSTIKI · Teknologi Informasi", "INSTIKI · Information Technology")}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-sm font-semibold text-white">
                  {t("Jelajahi Kamar 3D", "Explore 3D Room")}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {t(
                    "Kunjungi versi 3D dari kamar kerja saya secara 360°. Putar kursi gaming, buka YouTube & Google di monitor Windows 11, atur color tone lampu, dan interaksi langsung dengan karakter 3D.",
                    "Visit a 360° 3D recreation of my room. Spin the gaming chair, search YouTube & Google on the Windows 11 monitor, tune room lighting, and interact directly with the 3D character."
                  )}
                </p>
              </div>

              <div className="space-y-2">
                <Link
                  to="/room"
                  className="w-full px-4 py-2.5 rounded-xl bg-white text-slate-950 hover:bg-slate-200 flex items-center justify-between text-xs font-semibold transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <FontAwesomeIcon icon={faCube} className="text-slate-800" aria-hidden="true" />
                    <span>{t("Masuk ke Kamar 3D", "Enter 3D Room")}</span>
                  </span>
                  <span className="font-mono">→</span>
                </Link>

                <button
                  type="button"
                  onClick={triggerSpaceExplore}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 flex items-center justify-between text-xs font-medium text-slate-200 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <FontAwesomeIcon icon={faGlobe} className="text-sky-300" aria-hidden="true" />
                    <span>{t("Jelajahi Latar Ruang 3D", "Explore 3D Space Background")}</span>
                  </span>
                  <span className="font-mono text-sky-300">↗</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Flagship Product Showcase (Game Reaper) */}
        <section aria-labelledby="flagship-heading" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 id="flagship-heading" className="text-2xl sm:text-3xl font-bold text-white">
                {t("Proyek Utama: Game Reaper", "Featured Project: Game Reaper")}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                {t(
                  "Aplikasi utilitas gaming Android oleh Agung Softworks di Google Play Store.",
                  "Android gaming utility by Agung Softworks on Google Play Store."
                )}
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-2 text-sm font-medium text-sky-300 hover:text-sky-200 transition-colors"
            >
              <span>{t("Semua Proyek", "All Projects")}</span>
              <FontAwesomeIcon icon={faArrowRight} className="text-xs" aria-hidden="true" />
            </Link>
          </div>

          <GameReaperShowcase />
        </section>

        {/* Shipped Platforms Grid */}
        <section aria-labelledby="other-work-heading" className="space-y-5">
          <div>
            <h2 id="other-work-heading" className="text-2xl sm:text-3xl font-bold text-white">
              {t("Platform Web & Utilitas Lainnya", "Other Web & Utility Projects")}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              {t(
                "Aplikasi web dan perangkat lunak utilitas yang telah dipublikasikan.",
                "Published web services and Android utility tools."
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {secondaryProjects.map((item) => (
              <SecondaryProjectCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* Bottom Contact CTA */}
        <section className="enterprise-panel p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {t("Ingin berdiskusi atau berkolaborasi?", "Interested in working together?")}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {t(
                `Hubungi langsung melalui halaman kontak atau email ke ${DEVELOPER_PROFILE.email}.`,
                `Reach out via the contact page or email ${DEVELOPER_PROFILE.email}.`
              )}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:flex w-full md:w-auto gap-3 shrink-0">
            <Link
              to="/skills"
              className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-sm font-medium text-slate-200 text-center transition-colors"
            >
              {t("Keahlian", "Skills")}
            </Link>
            <Link
              to="/contact"
              className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-sm font-semibold text-center transition-colors"
            >
              {t("Hubungi Saya", "Contact Me")}
            </Link>
          </div>
        </section>
      </div>
    </>
  );
};
