import { useState, useEffect, useMemo, Suspense, lazy } from "react";
import { Link, useLocation, Outlet } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faCode,
  faCommentDots,
  faCube,
  faEnvelope,
  faGamepad,
  faGraduationCap,
  faHouse,
  faLanguage,
  faLayerGroup,
  faSearch,
  faShieldHalved,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import InstallPWA from "../components/InstallPWA";
import { CommandPalette } from "../components/CommandPalette";
import { LandscapePrompt } from "../components/LandscapePrompt";
import type { SpaceTargetId } from "../components/SpaceUniverse";
import { useLanguage } from "../context/LanguageContext";
import { DEVELOPER_PROFILE } from "../data/projects";

// Lazy-load 3D Space background after initial paint for ultra-fast LCP & PageSpeed!
const SpaceUniverse = lazy(() =>
  import("../components/SpaceUniverse").then((m) => ({ default: m.SpaceUniverse }))
);

const Layout = () => {
  const { lang, toggleLang, t } = useLanguage();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [exploreMode, setExploreMode] = useState(false);
  const [spaceTarget, setSpaceTarget] = useState<SpaceTargetId>("overview");
  const [hideSpaceHud, setHideSpaceHud] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mountSpace3D, setMountSpace3D] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(() => setMountSpace3D(true), { timeout: 600 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setMountSpace3D(true), 180);
    return () => window.clearTimeout(timer);
  }, []);

  const spaceTargets: { id: SpaceTargetId; label: string }[] = useMemo(
    () => [
      { id: "overview", label: t("Sistem Penuh", "Overview") },
      { id: "blackhole", label: "Black Hole" },
      { id: "gasgiant", label: t("Planet Bercincin", "Ringed Planet") },
      { id: "exoearth", label: "Exo-Earth" },
      { id: "asteroids", label: t("Sabuk Asteroid", "Asteroid Belt") },
    ],
    [t]
  );

  const navItems = useMemo(
    () => [
      { to: "/", label: t("Beranda", "Home"), icon: faHouse },
      { to: "/room", label: t("Jelajahi Kamar", "Explore Room"), icon: faCube },
      { to: "/projects", label: t("Proyek", "Projects"), icon: faLayerGroup },
      { to: "/skills", label: t("Keahlian", "Skills"), icon: faCode },
      { to: "/education", label: t("Pendidikan", "Education"), icon: faGraduationCap },
      { to: "/testimonials", label: t("Testimoni", "Testimonials"), icon: faCommentDots },
      { to: "/contact", label: t("Kontak", "Contact"), icon: faEnvelope },
    ],
    [t]
  );

  const mobileDockItems = useMemo(
    () => [
      { to: "/", label: t("Beranda", "Home"), icon: faHouse },
      { to: "/room", label: t("Kamar", "Room"), icon: faCube },
      { to: "/projects", label: t("Proyek", "Projects"), icon: faLayerGroup },
      { to: "/contact", label: t("Kontak", "Contact"), icon: faEnvelope },
    ],
    [t]
  );

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleExploreEvent = () => {
      setExploreMode((prev) => !prev);
      setSpaceTarget("overview");
      setHideSpaceHud(false);
    };
    window.addEventListener("agungdev:toggle-space", handleExploreEvent);
    return () => window.removeEventListener("agungdev:toggle-space", handleExploreEvent);
  }, []);

  useEffect(() => {
    setIsMenuOpen(false);
    setExploreMode(false);
    setSpaceTarget("overview");
    window.scrollTo(0, 0);
  }, [location]);

  useEffect(() => {
    document.body.style.overflow = isMenuOpen || isCommandOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isCommandOpen, isMenuOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        if (isMenuOpen) setIsMenuOpen(false);
        if (exploreMode) setExploreMode(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [exploreMode, isMenuOpen]);

  const currentYear = new Date().getFullYear();
  const isRoomPage = location.pathname === "/room";

  if (isRoomPage) {
    return (
      <div className="min-h-dvh-safe bg-[#05070e] text-slate-200 font-sans relative">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="min-h-dvh-safe flex flex-col bg-[#03050a] text-slate-200 font-sans selection:bg-sky-500/30 selection:text-white overflow-x-hidden relative">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only fixed top-4 left-4 z-50 bg-white text-slate-950 font-semibold px-5 py-2.5 rounded-lg"
      >
        {t("Langsung ke konten utama", "Skip to main content")}
      </a>

      {/* Deferred Interactive 3D Space Scene (zero blocking on FCP/LCP) */}
      {(mountSpace3D || exploreMode) && (
        <Suspense fallback={null}>
          <SpaceUniverse exploreMode={exploreMode} targetId={spaceTarget} />
        </Suspense>
      )}

      {/* Explore Space Mode Floating Controls + Mobile Landscape Advisor */}
      {exploreMode && (
        <>
          <LandscapePrompt contextLabelId="Ruang 3D" contextLabelEn="3D Space" />

          <div className="fixed safe-hud-top z-50 flex justify-center pointer-events-none">
            <div className="pointer-events-auto enterprise-panel px-3.5 py-2 flex items-center gap-2.5 shadow-2xl">
              {!hideSpaceHud && (
                <span className="text-xs sm:text-sm text-slate-200 hidden sm:inline">
                  {t(
                    "Jelajah 3D — Geser untuk putar, cubit/gulir untuk zoom",
                    "3D View — Drag to orbit, pinch/scroll to zoom"
                  )}
                </span>
              )}
              <button
                type="button"
                onClick={() => setHideSpaceHud((prev) => !prev)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 text-xs font-medium transition-colors"
              >
                {hideSpaceHud ? t("Tampilkan Panel", "Show Panel") : t("Sembunyikan", "Hide")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setExploreMode(false);
                  setHideSpaceHud(false);
                  setSpaceTarget("overview");
                }}
                className="px-3.5 py-1.5 rounded-lg bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold transition-colors"
              >
                {t("Kembali", "Back")}
              </button>
            </div>
          </div>

          {!hideSpaceHud && (
            <div className="fixed safe-hud-bottom z-50 flex justify-center pointer-events-none">
              <div className="pointer-events-auto enterprise-panel p-1.5 max-w-full overflow-x-auto no-scrollbar shadow-2xl">
                <div className="flex items-center gap-1">
                  {spaceTargets.map((target) => {
                    const active = spaceTarget === target.id;
                    return (
                      <button
                        key={target.id}
                        type="button"
                        onClick={() => setSpaceTarget(target.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                          active
                            ? "bg-white text-slate-950 font-semibold"
                            : "text-slate-300 hover:text-white hover:bg-white/[0.06]"
                        }`}
                      >
                        {target.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Clean Minimal Header */}
      {!exploreMode && (
        <header
          className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
            scrolled
              ? "bg-[#040711]/90 backdrop-blur-xl border-b border-white/[0.08]"
              : "bg-[#040711]/45 backdrop-blur-sm border-b border-white/[0.05]"
          }`}
          style={{ paddingTop: "env(safe-area-inset-top)" }}
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
            <Link
              to="/"
              className="flex items-center gap-2.5 group shrink-0"
              aria-label={t("AgungDev Beranda", "AgungDev Home")}
            >
              <img
                src="/images/agung-portrait.jpg"
                alt="AgungDev"
                width="30"
                height="30"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover border border-white/20"
              />
              <span className="text-base sm:text-lg font-bold tracking-tight text-white group-hover:text-sky-300 transition-colors">
                AgungDev
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-1" aria-label={t("Navigasi Utama", "Main Navigation")}>
              {navItems.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                      active
                        ? "bg-white/[0.1] text-white"
                        : "text-slate-300 hover:text-white hover:bg-white/[0.05]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-mono font-semibold text-slate-200 hover:text-white transition-colors"
                title={t("Ganti Bahasa (Indonesia / English)", "Switch Language (Indonesian / English)")}
                aria-label={t("Ganti Bahasa", "Switch Language")}
              >
                <FontAwesomeIcon icon={faLanguage} className="text-sky-300 text-xs" aria-hidden="true" />
                <span>{lang.toUpperCase()}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCommandOpen(true)}
                className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                aria-label={t("Buka pencarian cepat", "Open quick search")}
              >
                <FontAwesomeIcon icon={faSearch} className="text-[11px]" aria-hidden="true" />
                <span className="hidden md:inline">{t("Cari", "Search")}</span>
                <kbd className="hidden lg:inline-block px-1.5 py-0.5 rounded bg-white/[0.07] text-[10px] font-mono text-slate-300">
                  Ctrl K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="hidden sm:flex lg:hidden w-9 h-9 rounded-lg bg-white/[0.05] border border-white/10 text-slate-200 items-center justify-center"
                aria-label={isMenuOpen ? t("Tutup menu", "Close menu") : t("Buka menu", "Open menu")}
                aria-expanded={isMenuOpen}
                aria-controls="mobile-menu"
              >
                <FontAwesomeIcon icon={isMenuOpen ? faTimes : faBars} className="text-sm" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Fullscreen Mobile Menu Drawer */}
      <div
        id="mobile-menu"
        className={`fixed inset-0 z-50 bg-[#03050a]/95 backdrop-blur-2xl transition-all duration-300 flex flex-col justify-center px-5 ${
          isMenuOpen ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={t("Menu navigasi", "Navigation menu")}
      >
        <div className="max-w-sm w-full mx-auto space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-slate-400">
              {t("Navigasi", "Navigation")}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLang}
                className="px-3 py-1.5 rounded-lg bg-white/[0.08] text-xs font-mono font-semibold text-sky-300"
              >
                {lang === "id" ? "ID → EN" : "EN → ID"}
              </button>
              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.08] text-xs font-medium text-slate-200"
              >
                {t("Tutup", "Close")}
              </button>
            </div>
          </div>
          <div className="enterprise-grid-shell grid grid-cols-2 gap-px">
            {[
              ...navItems,
              { to: "/hobbies", label: t("Hobi & Minat", "Hobbies"), icon: faGamepad },
              { to: "/privacy", label: t("Privasi", "Privacy"), icon: faShieldHalved },
            ].map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setIsMenuOpen(false)}
                  className={`enterprise-grid-cell p-4 flex flex-col justify-between gap-3 transition-colors ${
                    active ? "bg-white text-slate-950" : "hover:bg-white/[0.06] text-slate-200"
                  }`}
                >
                  <FontAwesomeIcon
                    icon={item.icon}
                    className={`text-base ${active ? "text-slate-950" : "text-sky-300"}`}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      {!exploreMode && (
        <>
          <main
            id="main-content"
            role="main"
            className="relative z-10 flex-grow container mx-auto max-w-6xl px-4 sm:px-6 pt-24 md:pt-28 pb-24 md:pb-20"
          >
            <div className="animate-fade-in-up">
              <Outlet />
            </div>
          </main>

          <footer className="relative z-10 border-t border-white/[0.08] bg-[#040711]/85 backdrop-blur-md mt-auto pb-20 md:pb-0">
            <div className="container mx-auto max-w-6xl px-4 sm:px-6 py-10">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/[0.07]">
                <div className="md:col-span-5 space-y-2.5">
                  <div className="font-bold text-white text-base">AgungDev</div>
                  <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
                    {t(
                      "Web & Android Developer dari Bali. Pengembang ",
                      "Web & Android Developer based in Bali. Creator of "
                    )}
                    <a
                      href={DEVELOPER_PROFILE.playStoreUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-200 underline decoration-white/25 hover:text-sky-300"
                    >
                      Game Reaper
                    </a>
                    {t(" (Agung Softworks) dan sejumlah platform web.", " (Agung Softworks) and web applications.")}
                  </p>
                </div>

                <div className="md:col-span-4 grid grid-cols-2 gap-4 text-sm">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {t("Halaman", "Pages")}
                    </p>
                    <ul className="space-y-1.5 text-slate-400">
                      <li>
                        <Link to="/room" className="hover:text-white transition-colors">
                          {t("Jelajahi Kamar", "Explore Room")}
                        </Link>
                      </li>
                      <li>
                        <Link to="/projects" className="hover:text-white transition-colors">
                          {t("Proyek", "Projects")}
                        </Link>
                      </li>
                      <li>
                        <Link to="/skills" className="hover:text-white transition-colors">
                          {t("Keahlian", "Skills")}
                        </Link>
                      </li>
                      <li>
                        <Link to="/education" className="hover:text-white transition-colors">
                          {t("Pendidikan", "Education")}
                        </Link>
                      </li>
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {t("Lainnya", "More")}
                    </p>
                    <ul className="space-y-1.5 text-slate-400">
                      <li>
                        <Link to="/testimonials" className="hover:text-white transition-colors">
                          {t("Testimoni", "Testimonials")}
                        </Link>
                      </li>
                      <li>
                        <Link to="/hobbies" className="hover:text-white transition-colors">
                          {t("Hobi", "Hobbies")}
                        </Link>
                      </li>
                      <li>
                        <Link to="/privacy" className="hover:text-white transition-colors">
                          {t("Privasi", "Privacy")}
                        </Link>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="md:col-span-3 space-y-2 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {t("Kontak", "Contact")}
                  </p>
                  <ul className="space-y-1.5 text-slate-300 font-mono text-xs">
                    <li>
                      <a
                        href={DEVELOPER_PROFILE.playStoreUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-sky-300 transition-colors"
                      >
                        Google Play · Game Reaper
                      </a>
                    </li>
                    <li>
                      <a
                        href={DEVELOPER_PROFILE.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-sky-300 transition-colors"
                      >
                        instagram.com/agungeka_22
                      </a>
                    </li>
                    <li>
                      <a
                        href={DEVELOPER_PROFILE.tiktokUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-sky-300 transition-colors"
                      >
                        tiktok.com/{DEVELOPER_PROFILE.tiktokHandle}
                      </a>
                    </li>
                    <li>
                      <a
                        href={`mailto:${DEVELOPER_PROFILE.email}`}
                        className="hover:text-sky-300 transition-colors"
                      >
                        {DEVELOPER_PROFILE.email}
                      </a>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-500">
                <span>&copy; {currentYear} AgungDev — {DEVELOPER_PROFILE.location}.</span>
                <span>All rights reserved.</span>
              </div>
            </div>
          </footer>

          {/* Mobile Thumb-Friendly Bottom Dock (48px+ WCAG & iPhone Home Bar safe-area ready) */}
          <nav
            className="md:hidden fixed safe-dock-bottom z-40 enterprise-grid-shell bg-white/[0.1] shadow-2xl"
            aria-label={t("Navigasi cepat mobile", "Mobile quick navigation")}
          >
            <div className="grid grid-cols-5 gap-px">
              {mobileDockItems.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`min-h-[50px] flex flex-col items-center justify-center py-2 text-[10px] font-medium transition-colors ${
                      active
                        ? "bg-white text-slate-950 font-semibold"
                        : "bg-[#070b14]/90 backdrop-blur-xl text-slate-300 hover:text-white"
                    }`}
                  >
                    <FontAwesomeIcon icon={item.icon} className="text-xs mb-0.5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => setIsMenuOpen(true)}
                className="min-h-[50px] flex flex-col items-center justify-center py-2 text-[10px] font-medium bg-[#070b14]/90 backdrop-blur-xl text-slate-300 hover:text-white"
              >
                <FontAwesomeIcon icon={faBars} className="text-xs mb-0.5" aria-hidden="true" />
                <span>Menu</span>
              </button>
            </div>
          </nav>

          <InstallPWA />
        </>
      )}

      <CommandPalette
        isOpen={isCommandOpen}
        onClose={() => setIsCommandOpen(false)}
        exploreMode={exploreMode}
        onToggleExploreMode={() => setExploreMode((prev) => !prev)}
      />
    </div>
  );
};

export default Layout;
