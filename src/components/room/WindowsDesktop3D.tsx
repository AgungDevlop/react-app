import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faCalculator,
  faExternalLinkAlt,
  faFileLines,
  faGlobe,
  faHouse,
  faLightbulb,
  faPlay,
  faPowerOff,
  faSearch,
  faSliders,
  faTimes,
  faVolumeHigh,
  faWifi,
} from "@fortawesome/free-solid-svg-icons";
import type { AppLang } from "../../context/LanguageContext";
import { DEVELOPER_PROFILE, PROJECTS } from "../../data/projects";
import { ROOM_PLAYLIST } from "./playlist";
import { ROOM_SCENE_PRESETS, type RoomLightingState } from "./types";

type WinAppId = "none" | "youtube" | "chrome" | "calculator" | "notepad" | "settings";

interface WindowsDesktop3DProps {
  lang: AppLang;
  lighting: RoomLightingState;
  isBooting?: boolean;
  onLightingChange: (next: RoomLightingState) => void;
  onStandUp: () => void;
  onMusicStarted?: (youtubeId: string, title: string) => void;
}

interface VirtualSearchResult {
  title: string;
  url: string;
  displayUrl: string;
  snippet: string;
  embedUrl?: string;
}

interface YouTubeVideoItem {
  id: string;
  title: string;
  channel: string;
  thumbnail: string;
  tags?: string;
}

const YOUTUBE_CURATED: YouTubeVideoItem[] = ROOM_PLAYLIST.map((track) => ({
  id: track.youtubeId,
  title: `${track.title} — ${track.artist}`,
  channel: track.artist,
  thumbnail: track.thumbnail,
  tags: track.tags,
}));

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

/**
 * Live CORS YouTube Title Search using multi-instance Piped + Invidious racing (`Promise.any`)
 * so any searched video title returns real YouTube IDs, thumbnails, and channels directly inside the 3D monitor!
 */
function firstFulfilled<T>(promises: Promise<T>[]): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let remaining = promises.length;
    if (remaining === 0) {
      reject(new Error("Empty promise list"));
      return;
    }
    promises.forEach((p) => {
      p.then(resolve).catch(() => {
        remaining -= 1;
        if (remaining === 0) reject(new Error("All endpoints failed"));
      });
    });
  });
}

async function searchYouTubeByTitle(query: string): Promise<YouTubeVideoItem[]> {
  const q = encodeURIComponent(query.trim());

  const fetchWithTimeout = async (url: string, timeoutMs = 4200): Promise<Response> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } finally {
      window.clearTimeout(timer);
    }
  };

  const pipedEndpoints = [
    `https://pipedapi.kavin.rocks/search?q=${q}&filter=videos`,
    `https://pipedapi.leptons.xyz/search?q=${q}&filter=videos`,
    `https://pipedapi.adminforge.de/search?q=${q}&filter=videos`,
    `https://api.piped.yt/search?q=${q}&filter=videos`,
  ];

  const invidiousEndpoints = [
    `https://inv.nadeko.net/api/v1/search?q=${q}&type=video`,
    `https://invidious.nerdvpn.de/api/v1/search?q=${q}&type=video`,
    `https://yewtu.be/api/v1/search?q=${q}&type=video`,
  ];

  const pipedAttempts = pipedEndpoints.map(async (endpoint) => {
    const res = await fetchWithTimeout(endpoint);
    const data = (await res.json()) as {
      items?: { url?: string; title?: string; uploaderName?: string; type?: string }[];
    };
    const items = (data.items ?? [])
      .map((item) => {
        const id = item.url ? extractYouTubeId(item.url) : null;
        if (!id || !item.title) return null;
        return {
          id,
          title: item.title,
          channel: item.uploaderName || "YouTube",
          thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
        } as YouTubeVideoItem;
      })
      .filter((v): v is YouTubeVideoItem => v !== null)
      .slice(0, 8);

    if (items.length === 0) throw new Error("Empty piped result");
    return items;
  });

  const invidiousAttempts = invidiousEndpoints.map(async (endpoint) => {
    const res = await fetchWithTimeout(endpoint);
    const data = (await res.json()) as {
      videoId?: string;
      title?: string;
      author?: string;
    }[];
    const items = (Array.isArray(data) ? data : [])
      .map((item) => {
        if (!item.videoId || !item.title) return null;
        return {
          id: item.videoId,
          title: item.title,
          channel: item.author || "YouTube",
          thumbnail: `https://i.ytimg.com/vi/${item.videoId}/mqdefault.jpg`,
        } as YouTubeVideoItem;
      })
      .filter((v): v is YouTubeVideoItem => v !== null)
      .slice(0, 8);

    if (items.length === 0) throw new Error("Empty invidious result");
    return items;
  });

  try {
    return await firstFulfilled([...pipedAttempts, ...invidiousAttempts]);
  } catch {
    return [];
  }
}

export const WindowsDesktop3D = ({
  lang,
  lighting,
  isBooting = false,
  onLightingChange,
  onStandUp,
  onMusicStarted,
}: WindowsDesktop3DProps) => {
  const isEn = lang === "en";
  const [openApp, setOpenApp] = useState<WinAppId>("youtube");
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [clock, setClock] = useState("22:45");
  const [dateStr, setDateStr] = useState("19/12/2026");

  // YouTube state (live title search + playable embed inside virtual monitor!)
  const [ytVideoId, setYtVideoId] = useState(YOUTUBE_CURATED[0].id);
  const [ytVideoTitle, setYtVideoTitle] = useState(YOUTUBE_CURATED[0].title);
  const [ytQuery, setYtQuery] = useState("");
  const [ytResults, setYtResults] = useState<YouTubeVideoItem[]>(YOUTUBE_CURATED);
  const [ytSearching, setYtSearching] = useState(false);
  const [ytStatus, setYtStatus] = useState("");
  const [ytFallbackQuery, setYtFallbackQuery] = useState<string | null>(null);

  // Chrome / Virtual Google Search state (100% INSIDE the virtual PC!)
  const [googleInput, setGoogleInput] = useState("");
  const [chromeView, setChromeView] = useState<"home" | "results" | "reader">("home");
  const [activeQuery, setActiveQuery] = useState("");
  const [searchResults, setSearchResults] = useState<VirtualSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [readerTitle, setReaderTitle] = useState("");
  const [readerUrl, setReaderUrl] = useState("");

  // Calculator state
  const [calcDisplay, setCalcDisplay] = useState("0");
  const [calcPrev, setCalcPrev] = useState<number | null>(null);
  const [calcOp, setCalcOp] = useState<string | null>(null);
  const [calcResetNext, setCalcResetNext] = useState(false);

  // Notepad state
  const [noteText, setNoteText] = useState(() =>
    isEn
      ? "AgungDev Notes:\n- Push Game Reaper update (com.gamereaper.id) on Google Play\n- Post new content on TikTok @agungjsx\n- Morning breakfast: rice + boiled eggs at 07:00 WITA"
      : "Catatan AgungDev:\n- Update Game Reaper (com.gamereaper.id) di Google Play\n- Upload konten baru di TikTok @agungjsx\n- Sarapan nasi + telur rebus jam 07.00 WITA"
  );

  useEffect(() => {
    const tick = () => {
      try {
        const now = new Date();
        setClock(
          new Intl.DateTimeFormat("id-ID", {
            timeZone: "Asia/Makassar",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }).format(now)
        );
        setDateStr(
          new Intl.DateTimeFormat("id-ID", {
            timeZone: "Asia/Makassar",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          }).format(now)
        );
      } catch {
        setClock("22:45");
      }
    };
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);

  const launchApp = (app: WinAppId) => {
    setOpenApp(app);
    setStartMenuOpen(false);
  };

  // In-PC Live Google Search
  const runInPcGoogleSearch = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) return;

    setGoogleInput(q);
    setActiveQuery(q);
    setChromeView("results");
    setSearching(true);

    const lower = q.toLowerCase();
    const localHits: VirtualSearchResult[] = [];

    if (/agung|porto|dev|tiktok|instagram|insta/.test(lower)) {
      localHits.push({
        title: "AgungDev — Fullstack Web & Android Developer (Bali)",
        url: DEVELOPER_PROFILE.portalUrl,
        displayUrl: "agungwandev.com",
        snippet: isEn
          ? `Agung Putra · TikTok ${DEVELOPER_PROFILE.tiktokHandle} · Instagram ${DEVELOPER_PROFILE.instagramHandle}. INSTIKI Information Technology student & Game Reaper developer.`
          : `Agung Putra · TikTok ${DEVELOPER_PROFILE.tiktokHandle} · Instagram ${DEVELOPER_PROFILE.instagramHandle}. Mahasiswa INSTIKI Teknologi Informasi & pengembang Game Reaper.`,
      });
      localHits.push({
        title: `TikTok AgungDev (${DEVELOPER_PROFILE.tiktokHandle})`,
        url: DEVELOPER_PROFILE.tiktokUrl,
        displayUrl: "tiktok.com/@agungjsx",
        snippet: isEn
          ? "Coding clips, Game Reaper Android updates, and interactive 3D Three.js experiments."
          : "Konten seputar coding, proyek Android Game Reaper, dan eksperimen web 3D Three.js.",
      });
    }

    if (/reaper|game|android|apk|play/.test(lower)) {
      const gr = PROJECTS[0];
      localHits.push({
        title: `${gr.name} — Google Play Store`,
        url: gr.url,
        displayUrl: "play.google.com/store/apps/details?id=com.gamereaper.id",
        snippet: gr.summary,
      });
    }

    const wikiResults: VirtualSearchResult[] = [];
    try {
      const fetchWiki = async (wikiLang: "id" | "en") => {
        const res = await fetch(
          `https://${wikiLang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
            q
          )}&limit=5&namespace=0&format=json&origin=*`
        );
        if (!res.ok) return [];
        const data = (await res.json()) as [string, string[], string[], string[]];
        const titles = data[1] ?? [];
        const descs = data[2] ?? [];
        const urls = data[3] ?? [];
        return titles.map((title, idx) => ({
          title,
          url: urls[idx] ?? `https://${wikiLang}.wikipedia.org/wiki/${encodeURIComponent(title)}`,
          displayUrl: `${wikiLang}.wikipedia.org › wiki › ${title}`,
          snippet:
            descs[idx] ||
            (isEn
              ? `Encyclopedia article about ${title}. Click to read directly inside the virtual browser.`
              : `Artikel ensiklopedia tentang ${title}. Klik untuk membaca langsung di dalam browser PC virtual.`),
          embedUrl: `https://${wikiLang}.m.wikipedia.org/wiki/${encodeURIComponent(title)}`,
        }));
      };

      const primaryLang = isEn ? "en" : "id";
      const secondaryLang = isEn ? "id" : "en";
      const primaryRes = await fetchWiki(primaryLang);
      wikiResults.push(...primaryRes);
      if (wikiResults.length < 3) {
        const secondaryRes = await fetchWiki(secondaryLang);
        secondaryRes.forEach((item) => {
          if (!wikiResults.some((w) => w.title.toLowerCase() === item.title.toLowerCase())) {
            wikiResults.push(item);
          }
        });
      }
    } catch {
      // Graceful offline fallback
    }

    setSearchResults([...localHits, ...wikiResults]);
    setSearching(false);
  };

  const handleGoogleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runInPcGoogleSearch(googleInput);
  };

  const openInVirtualReader = (item: VirtualSearchResult) => {
    if (item.embedUrl) {
      setReaderTitle(item.title);
      setReaderUrl(item.embedUrl);
      setChromeView("reader");
    } else {
      window.open(item.url, "_blank", "noopener,noreferrer");
    }
  };

  // Live YouTube Video Title Search (plays directly inside virtual monitor!)
  const handleYouTubeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ytQuery.trim();
    if (!trimmed) {
      setYtResults(YOUTUBE_CURATED);
      setYtFallbackQuery(null);
      setYtStatus("");
      return;
    }

    // 1. Direct YouTube URL / Video ID paste
    const directId = extractYouTubeId(trimmed);
    if (directId) {
      setYtVideoId(directId);
      setYtVideoTitle(isEn ? "YouTube Video" : "Video YouTube");
      setYtStatus(isEn ? "Playing video from YouTube link..." : "Memutar video dari tautan YouTube...");
      setYtFallbackQuery(null);
      return;
    }

    // 2. Live YouTube title search across Piped/Invidious CORS APIs
    setYtSearching(true);
    setYtFallbackQuery(null);
    setYtStatus(isEn ? `Searching YouTube for "${trimmed}"...` : `Mencari video "${trimmed}" di YouTube...`);

    const liveHits = await searchYouTubeByTitle(trimmed);
    setYtSearching(false);

    if (liveHits.length > 0) {
      setYtResults(liveHits);
      setYtVideoId(liveHits[0].id);
      setYtVideoTitle(liveHits[0].title);
      setYtStatus(
        isEn
          ? `Found ${liveHits.length} videos · Playing: ${liveHits[0].title}`
          : `Ditemukan ${liveHits.length} video · Memutar: ${liveHits[0].title}`
      );
      return;
    }

    // 3. Fallback to curated local matches if all public search relays are rate-limited
    const lower = trimmed.toLowerCase();
    const localMatches = YOUTUBE_CURATED.filter(
      (v) =>
        v.title.toLowerCase().includes(lower) ||
        (v.tags && v.tags.toLowerCase().includes(lower))
    );
    if (localMatches.length > 0) {
      setYtResults(localMatches);
      setYtVideoId(localMatches[0].id);
      setYtVideoTitle(localMatches[0].title);
      setYtStatus(isEn ? `Playing: ${localMatches[0].title}` : `Memutar: ${localMatches[0].title}`);
    } else {
      setYtResults(YOUTUBE_CURATED);
      setYtFallbackQuery(trimmed);
      setYtStatus(
        isEn
          ? "Search mirror busy — paste any YouTube video URL/ID or pick a preset."
          : "Server pencarian YouTube sedang sibuk — tempel link YouTube atau pilih daftar putar."
      );
    }
  };

  // Calculator handler
  const handleCalcPress = (btn: string) => {
    if (btn === "C") {
      setCalcDisplay("0");
      setCalcPrev(null);
      setCalcOp(null);
      setCalcResetNext(false);
      return;
    }
    if (btn === "⌫") {
      setCalcDisplay((prev) => (prev.length > 1 ? prev.slice(0, -1) : "0"));
      return;
    }
    if (["+", "-", "×", "÷"].includes(btn)) {
      setCalcPrev(parseFloat(calcDisplay));
      setCalcOp(btn);
      setCalcResetNext(true);
      return;
    }
    if (btn === "=") {
      if (calcPrev === null || !calcOp) return;
      const curr = parseFloat(calcDisplay);
      let res = curr;
      if (calcOp === "+") res = calcPrev + curr;
      else if (calcOp === "-") res = calcPrev - curr;
      else if (calcOp === "×") res = calcPrev * curr;
      else if (calcOp === "÷") res = curr === 0 ? 0 : calcPrev / curr;
      setCalcDisplay(String(Number(res.toFixed(6))));
      setCalcPrev(null);
      setCalcOp(null);
      setCalcResetNext(true);
      return;
    }
    if (btn === "." && calcDisplay.includes(".") && !calcResetNext) return;
    if (calcResetNext || (calcDisplay === "0" && btn !== ".")) {
      setCalcDisplay(btn === "." ? "0." : btn);
      setCalcResetNext(false);
    } else {
      setCalcDisplay((prev) => (prev.length < 12 ? prev + btn : prev));
    }
  };

  const desktopApps: {
    id: Exclude<WinAppId, "none">;
    label: string;
    icon: typeof faGlobe;
    bg: string;
  }[] = [
    { id: "youtube", label: "YouTube", icon: faPlay, bg: "#DC2626" },
    { id: "chrome", label: "Google", icon: faGlobe, bg: "#2563EB" },
    { id: "calculator", label: isEn ? "Calculator" : "Kalkulator", icon: faCalculator, bg: "#0F766E" },
    { id: "notepad", label: "Notepad", icon: faFileLines, bg: "#475569" },
    { id: "settings", label: isEn ? "Lights" : "Lampu", icon: faSliders, bg: "#D97706" },
  ];

  return (
    <div
      className="w-[800px] h-[450px] relative overflow-hidden select-none font-sans text-slate-100 rounded-[4px]"
      style={{
        background: "linear-gradient(135deg, #071329 0%, #0d2247 48%, #071226 100%)",
      }}
      onClick={() => {
        if (startMenuOpen) setStartMenuOpen(false);
      }}
    >
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[280px] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 45% 45%, #38bdf8 0%, #2563eb 42%, #1e1b4b 75%, transparent 100%)",
        }}
      />

      {/* Desktop Shortcuts */}
      <div className="absolute top-3 left-3 flex flex-col gap-2 z-10">
        {desktopApps.map((app) => {
          const active = openApp === app.id;
          return (
            <button
              key={app.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                launchApp(app.id);
              }}
              className={`w-[68px] py-1.5 px-1 rounded-lg flex flex-col items-center gap-1 transition-colors ${
                active ? "bg-white/20 ring-1 ring-white/35" : "hover:bg-white/10"
              }`}
            >
              <span
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs shadow-md"
                style={{ backgroundColor: app.bg }}
              >
                <FontAwesomeIcon icon={app.icon} />
              </span>
              <span className="text-[10px] font-medium text-white drop-shadow leading-none">
                {app.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active App Window */}
      {openApp !== "none" && (
        <div
          className="absolute top-3 left-[88px] right-3 bottom-[48px] rounded-xl bg-[#0e131f]/95 backdrop-blur-2xl border border-white/[0.14] shadow-[0_24px_60px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden z-20"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="h-8 px-3 bg-[#151c2c] border-b border-white/[0.08] flex items-center justify-between shrink-0">
            <span className="text-[11px] font-medium text-slate-200 truncate">
              {openApp === "chrome" &&
                (chromeView === "reader"
                  ? `${readerTitle} — Chrome`
                  : chromeView === "results"
                  ? `${activeQuery} — ${isEn ? "Google Search" : "Penelusuran Google"}`
                  : "Google Chrome")}
              {openApp === "youtube" && `YouTube — ${ytVideoTitle}`}
              {openApp === "calculator" && (isEn ? "Calculator" : "Kalkulator")}
              {openApp === "notepad" && (isEn ? "Notepad — notes.txt" : "Notepad — catatan.txt")}
              {openApp === "settings" && (isEn ? "Room Lighting Settings" : "Pengaturan Lampu Kamar")}
            </span>
            <button
              type="button"
              onClick={() => setOpenApp("none")}
              className="w-7 h-6 rounded hover:bg-rose-600 text-slate-300 hover:text-white flex items-center justify-center text-[10px] transition-colors"
              aria-label={isEn ? "Close app" : "Tutup aplikasi"}
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>

          {/* 1. VIRTUAL GOOGLE CHROME */}
          {openApp === "chrome" && (
            <div className="flex-1 flex flex-col overflow-hidden bg-[#111521]">
              <form
                onSubmit={handleGoogleSubmit}
                className="px-2.5 py-1.5 bg-[#161c2c] border-b border-white/[0.08] flex items-center gap-1.5 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setChromeView(chromeView === "reader" ? "results" : "home")}
                  disabled={chromeView === "home"}
                  className="w-6 h-6 rounded hover:bg-white/10 disabled:opacity-35 text-slate-300 flex items-center justify-center text-[10px]"
                  title={isEn ? "Back" : "Kembali"}
                >
                  <FontAwesomeIcon icon={faArrowLeft} />
                </button>
                <button
                  type="button"
                  onClick={() => setChromeView("home")}
                  className="w-6 h-6 rounded hover:bg-white/10 text-slate-300 flex items-center justify-center text-[10px]"
                  title={isEn ? "Home" : "Beranda"}
                >
                  <FontAwesomeIcon icon={faHouse} />
                </button>
                <div className="flex-1 flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#0c101b] border border-white/10 focus-within:border-sky-400">
                  <FontAwesomeIcon icon={faSearch} className="text-slate-500 text-[10px]" />
                  <input
                    type="text"
                    value={googleInput}
                    onChange={(e) => setGoogleInput(e.target.value)}
                    placeholder={
                      isEn
                        ? "Search Google (opens right inside this PC)..."
                        : "Ketik pencarian di Google (terbuka di dalam PC)..."
                    }
                    className="w-full bg-transparent text-[11px] text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-[10px]"
                >
                  {isEn ? "Search" : "Cari"}
                </button>
              </form>

              {chromeView === "home" && (
                <div className="flex-1 flex flex-col items-center justify-center p-5 space-y-4">
                  <div className="text-4xl font-bold tracking-tight select-none">
                    <span className="text-blue-400">G</span>
                    <span className="text-red-400">o</span>
                    <span className="text-amber-300">o</span>
                    <span className="text-blue-400">g</span>
                    <span className="text-emerald-400">l</span>
                    <span className="text-red-400">e</span>
                  </div>

                  <form onSubmit={handleGoogleSubmit} className="w-full max-w-md flex items-center gap-2">
                    <div className="flex-1 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#1b2234] border border-white/15 focus-within:border-sky-400">
                      <FontAwesomeIcon icon={faSearch} className="text-slate-400 text-xs" />
                      <input
                        type="text"
                        value={googleInput}
                        onChange={(e) => setGoogleInput(e.target.value)}
                        placeholder={
                          isEn
                            ? "Search anything (e.g. Game Reaper, Bali, Three.js)..."
                            : "Cari apa saja (mis. Game Reaper, Bali, Three.js)..."
                        }
                        className="w-full bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs"
                    >
                      {isEn ? "Search" : "Cari"}
                    </button>
                  </form>

                  <div className="flex flex-wrap justify-center gap-1.5 pt-1 max-w-lg">
                    {["AgungDev", "Game Reaper", "Bali", "Three.js"].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void runInPcGoogleSearch(q)}
                        className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-[10px] text-slate-200"
                      >
                        {isEn ? `Search: ${q}` : `Cari: ${q}`}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap justify-center gap-2 pt-1 border-t border-white/[0.07] w-full max-w-lg">
                    <button
                      type="button"
                      onClick={() => launchApp("youtube")}
                      className="px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/35 text-red-200 text-[10px] font-medium"
                    >
                      YouTube
                    </button>
                    {[
                      { label: "TikTok @agungjsx", url: DEVELOPER_PROFILE.tiktokUrl },
                      { label: "Game Reaper", url: DEVELOPER_PROFILE.playStoreUrl },
                      { label: "Instagram", url: DEVELOPER_PROFILE.instagramUrl },
                    ].map((bm) => (
                      <a
                        key={bm.label}
                        href={bm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-slate-300 hover:text-white text-[10px] inline-flex items-center gap-1"
                      >
                        <span>{bm.label}</span>
                        <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[8px] opacity-60" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {chromeView === "results" && (
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>
                      {isEn ? "In-PC results for" : "Hasil pencarian di dalam PC untuk"} &ldquo;
                      <strong className="text-white">{activeQuery}</strong>&rdquo;
                    </span>
                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent(activeQuery)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-300 hover:underline inline-flex items-center gap-1"
                    >
                      <span>{isEn ? "External Google" : "Google Eksternal"}</span>
                      <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[8px]" />
                    </a>
                  </div>

                  {searching ? (
                    <div className="py-10 text-center text-xs text-slate-400 animate-pulse">
                      {isEn ? `Searching "${activeQuery}"...` : `Mencari "${activeQuery}"...`}
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="py-8 text-center space-y-2">
                      <p className="text-xs text-slate-300">
                        {isEn
                          ? `No embedded articles found for "${activeQuery}".`
                          : `Tidak ditemukan artikel lokal untuk "${activeQuery}".`}
                      </p>
                      <button
                        type="button"
                        onClick={() => void runInPcGoogleSearch("Bali")}
                        className="px-3 py-1 rounded-lg bg-white/10 text-xs text-white"
                      >
                        {isEn ? 'Try "Bali"' : 'Coba cari "Bali"'}
                      </button>
                    </div>
                  ) : (
                    searchResults.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] transition-colors space-y-1"
                      >
                        <div className="text-[10px] font-mono text-emerald-400/90 truncate">
                          {item.displayUrl}
                        </div>
                        <button
                          type="button"
                          onClick={() => openInVirtualReader(item)}
                          className="text-left text-sm font-semibold text-sky-300 hover:underline block"
                        >
                          {item.title}
                        </button>
                        <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-2">
                          {item.snippet}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {chromeView === "reader" && (
                <iframe
                  title={readerTitle}
                  src={readerUrl}
                  className="flex-1 w-full bg-white border-0"
                />
              )}
            </div>
          )}

          {/* 2. PLAYABLE IN-PC YOUTUBE APP WITH REAL VIDEO TITLE SEARCH */}
          {openApp === "youtube" && (
            <div className="flex-1 flex flex-col bg-[#0b0e16] overflow-hidden">
              <div className="px-3 py-2 bg-[#141926] border-b border-white/[0.08] flex items-center gap-2">
                <form onSubmit={(e) => void handleYouTubeSearch(e)} className="flex-1 flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2 px-3 py-1 rounded-full bg-black/45 border border-white/15 focus-within:border-red-400">
                    <FontAwesomeIcon icon={faSearch} className="text-slate-400 text-[10px]" />
                    <input
                      type="text"
                      value={ytQuery}
                      onChange={(e) => setYtQuery(e.target.value)}
                      placeholder={
                        isEn
                          ? "Search any YouTube video title or paste a YouTube link..."
                          : "Cari judul video YouTube apa saja atau tempel link YouTube..."
                      }
                      className="w-full bg-transparent text-[11px] text-white placeholder-slate-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={ytSearching}
                    className="px-3 py-1 rounded-full bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-[10px] font-semibold"
                  >
                    {ytSearching ? (isEn ? "Searching..." : "Mencari...") : isEn ? "Search" : "Cari"}
                  </button>
                </form>
              </div>

              <div className="flex-1 grid grid-cols-12 overflow-hidden">
                <div className="col-span-7 bg-black flex flex-col">
                  <iframe
                    key={ytVideoId}
                    title="YouTube Player"
                    src={`https://www.youtube.com/embed/${ytVideoId}?rel=0&playsinline=1&enablejsapi=1`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="flex-1 w-full border-0"
                  />
                  {ytStatus && (
                    <div className="px-2.5 py-1 bg-[#121622] text-[10px] text-slate-300 flex items-center justify-between gap-2">
                      <span className="truncate">{ytStatus}</span>
                      {ytFallbackQuery && (
                        <a
                          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                            ytFallbackQuery
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-red-300 hover:underline shrink-0"
                        >
                          YouTube ↗
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <div className="col-span-5 border-l border-white/[0.08] p-2 space-y-1.5 overflow-y-auto bg-[#0f1420]">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">
                      {isEn ? "Videos" : "Daftar Video"}
                    </span>
                    {ytResults !== YOUTUBE_CURATED && (
                      <button
                        type="button"
                        onClick={() => {
                          setYtResults(YOUTUBE_CURATED);
                          setYtQuery("");
                          setYtStatus("");
                        }}
                        className="text-[9px] text-sky-300 hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  {ytResults.map((vid) => (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => {
                        setYtVideoId(vid.id);
                        setYtVideoTitle(vid.title);
                        setYtStatus(
                          isEn ? `Playing: ${vid.title}` : `Memutar: ${vid.title}`
                        );
                        onMusicStarted?.(vid.id, vid.title);
                      }}
                      className={`w-full p-1.5 rounded-lg text-left border flex items-center gap-2 transition-colors ${
                        ytVideoId === vid.id
                          ? "bg-red-600/20 border-red-400/45 text-white"
                          : "bg-white/[0.03] border-white/[0.06] text-slate-300 hover:bg-white/[0.09]"
                      }`}
                    >
                      <img
                        src={vid.thumbnail}
                        alt=""
                        className="w-14 h-9 rounded object-cover shrink-0 bg-slate-900"
                        loading="lazy"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-medium leading-tight line-clamp-2">
                          {vid.title}
                        </div>
                        <div className="text-[9px] text-slate-400 truncate mt-0.5">
                          {vid.channel}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3. CALCULATOR */}
          {openApp === "calculator" && (
            <div className="flex-1 flex items-center justify-center p-4 bg-[#0d121d]">
              <div className="w-[240px] rounded-xl bg-[#151c2c] border border-white/10 p-3 space-y-2.5">
                <div className="px-3 py-2.5 rounded-lg bg-[#0b0f19] text-right font-mono text-2xl font-bold text-white truncate">
                  {calcDisplay}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {["C", "⌫", "÷", "×", "7", "8", "9", "-", "4", "5", "6", "+", "1", "2", "3", "=", "0", "."].map(
                    (btn) => (
                      <button
                        key={btn}
                        type="button"
                        onClick={() => handleCalcPress(btn)}
                        className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                          btn === "="
                            ? "bg-sky-500 hover:bg-sky-400 text-slate-950 row-span-2"
                            : btn === "0"
                            ? "col-span-2 bg-white/[0.07] hover:bg-white/[0.15] text-white"
                            : ["+", "-", "×", "÷", "C", "⌫"].includes(btn)
                            ? "bg-white/[0.12] hover:bg-white/[0.2] text-sky-300"
                            : "bg-white/[0.07] hover:bg-white/[0.15] text-white"
                        }`}
                      >
                        {btn}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. NOTEPAD */}
          {openApp === "notepad" && (
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              className="flex-1 w-full p-4 bg-[#0b0f19] text-slate-200 font-mono text-xs leading-relaxed resize-none focus:outline-none"
              aria-label="Notepad"
            />
          )}

          {/* 5. ROOM LIGHTING SETTINGS */}
          {openApp === "settings" && (
            <div className="flex-1 p-4 space-y-4 overflow-y-auto bg-[#0c111c]">
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => onLightingChange({ ...lighting, deskLampOn: !lighting.deskLampOn })}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    lighting.deskLampOn
                      ? "bg-amber-500/20 border-amber-400/40 text-white"
                      : "bg-white/[0.04] border-white/10 text-slate-400"
                  }`}
                >
                  <FontAwesomeIcon icon={faLightbulb} className="text-amber-300 mb-1" />
                  <div className="text-xs font-semibold">{isEn ? "Desk Lamp" : "Lampu Belajar"}</div>
                  <div className="text-[10px] font-mono">
                    {lighting.deskLampOn ? "ON" : "OFF"}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onLightingChange({ ...lighting, roomLightOn: !lighting.roomLightOn })}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    lighting.roomLightOn
                      ? "bg-sky-500/20 border-sky-400/40 text-white"
                      : "bg-white/[0.04] border-white/10 text-slate-400"
                  }`}
                >
                  <span
                    className="inline-block w-3 h-3 rounded-full mb-1"
                    style={{ backgroundColor: lighting.roomLightColor }}
                  />
                  <div className="text-xs font-semibold">{isEn ? "Room Light" : "Lampu Kamar"}</div>
                  <div className="text-[10px] font-mono">
                    {lighting.roomLightOn ? lighting.roomLightColor : "OFF"}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onLightingChange({ ...lighting, neonOn: !lighting.neonOn })}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    lighting.neonOn
                      ? "bg-orange-500/20 border-orange-400/40 text-white"
                      : "bg-white/[0.04] border-white/10 text-slate-400"
                  }`}
                >
                  <span
                    className="inline-block w-3 h-3 rounded-full mb-1"
                    style={{ backgroundColor: lighting.neonColor }}
                  />
                  <div className="text-xs font-semibold">{isEn ? "Neon Light" : "Lampu Neon"}</div>
                  <div className="text-[10px] font-mono">
                    {lighting.neonOn ? (lighting.neonRainbow ? "RGB" : lighting.neonColor) : "OFF"}
                  </div>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {ROOM_SCENE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onLightingChange({ ...p.lighting })}
                    className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.15] border border-white/10 text-xs text-white"
                  >
                    {isEn ? p.labelEn : p.labelId}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Start Menu */}
      {startMenuOpen && (
        <div
          className="absolute left-1/2 -translate-x-1/2 bottom-[46px] w-[320px] rounded-xl bg-[#101726]/95 backdrop-blur-2xl border border-white/15 shadow-2xl p-3.5 space-y-3 z-30"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="grid grid-cols-3 gap-2">
            {desktopApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => launchApp(app.id)}
                className="p-2 rounded-lg hover:bg-white/10 flex flex-col items-center gap-1"
              >
                <span
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs"
                  style={{ backgroundColor: app.bg }}
                >
                  <FontAwesomeIcon icon={app.icon} />
                </span>
                <span className="text-[10px] text-slate-200">{app.label}</span>
              </button>
            ))}
          </div>
          <div className="pt-2.5 border-t border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img
                src="/images/agung-portrait.jpg"
                alt="Agung"
                className="w-6 h-6 rounded-full object-cover"
              />
              <span className="text-[11px] font-medium text-white">Agung Putra</span>
            </div>
            <button
              type="button"
              onClick={onStandUp}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] text-white"
            >
              <FontAwesomeIcon icon={faPowerOff} className="text-rose-400" />
              <span>{isEn ? "Stand Up" : "Berdiri"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Windows 11 Boot Loading Screen Overlay when powering up from sleep */}
      {isBooting && (
        <div
          className="absolute inset-0 z-50 bg-[#040710] flex flex-col items-center justify-center gap-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="grid grid-cols-2 gap-1.5 shadow-[0_0_50px_rgba(56,189,248,0.35)]">
            <span className="w-8 h-8 bg-sky-400 rounded-[2px]" />
            <span className="w-8 h-8 bg-blue-400 rounded-[2px]" />
            <span className="w-8 h-8 bg-sky-500 rounded-[2px]" />
            <span className="w-8 h-8 bg-blue-600 rounded-[2px]" />
          </div>
          <div className="flex flex-col items-center gap-2.5">
            <div className="w-6 h-6 rounded-full border-2 border-white/15 border-t-sky-400 animate-spin" />
            <span className="text-xs font-medium text-slate-300 tracking-wide">
              {isEn ? "Starting Windows 11..." : "Memulai Windows 11..."}
            </span>
          </div>
        </div>
      )}

      {/* Taskbar */}
      <div
        className="absolute inset-x-0 bottom-0 h-[40px] px-3 bg-[#0b101d]/95 backdrop-blur-2xl border-t border-white/[0.12] flex items-center justify-between z-30"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-[10px] text-slate-300 w-28 truncate">Bali · WITA</div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setStartMenuOpen((prev) => !prev)}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
              startMenuOpen ? "bg-white/20" : "hover:bg-white/12"
            }`}
            aria-label="Start Menu"
          >
            <span className="grid grid-cols-2 gap-[2px]">
              <span className="w-2 h-2 bg-sky-400 rounded-[1px]" />
              <span className="w-2 h-2 bg-sky-300 rounded-[1px]" />
              <span className="w-2 h-2 bg-blue-400 rounded-[1px]" />
              <span className="w-2 h-2 bg-sky-500 rounded-[1px]" />
            </span>
          </button>

          {desktopApps.map((app) => {
            const active = openApp === app.id;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => launchApp(active ? "none" : app.id)}
                title={app.label}
                className={`relative w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                  active ? "bg-white/15" : "hover:bg-white/10"
                }`}
              >
                <span
                  className="w-5 h-5 rounded flex items-center justify-center text-white text-[10px]"
                  style={{ backgroundColor: app.bg }}
                >
                  <FontAwesomeIcon icon={app.icon} />
                </span>
                {active && (
                  <span className="absolute bottom-0.5 w-3 h-[2px] rounded-full bg-sky-400" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-2.5 text-[10px] text-slate-300 w-28">
          <FontAwesomeIcon icon={faWifi} className="text-[10px]" />
          <FontAwesomeIcon icon={faVolumeHigh} className="text-[10px]" />
          <div className="text-right leading-tight">
            <div className="font-semibold text-white">{clock}</div>
            <div className="text-[8px] text-slate-400">{dateStr}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
