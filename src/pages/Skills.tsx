import { useState } from "react";
import { SEO } from "../components/SEO";
import { PageHeader } from "../components/PageHeader";
import { useApiTranslation, useLanguage } from "../context/LanguageContext";

type SkillDomain = "all" | "web" | "android" | "backend";

interface CapabilityEntry {
  name: string;
  domain: Exclude<SkillDomain, "all">;
  tierId: string;
  tierEn: string;
  proof: string[];
  notes: string;
}

const CAPABILITIES: CapabilityEntry[] = [
  {
    name: "JavaScript, TypeScript & React",
    domain: "web",
    tierId: "Utama",
    tierEn: "Primary",
    proof: ["Sub For Unlock", "Kamar 3D Three.js", "Portofolio AgungDev"],
    notes: "Pengembangan antarmuka web modern, PWA, animasi interaktif, dan integrasi 3D Three.js.",
  },
  {
    name: "Tailwind CSS & UI Systems",
    domain: "web",
    tierId: "Utama",
    tierEn: "Primary",
    proof: ["Portofolio AgungDev", "Kamar 3D Three.js"],
    notes: "Tata letak responsif mobile-first, sistem desain konsisten, dan tipografi lokal.",
  },
  {
    name: "HTML5, CSS & Web Portals",
    domain: "web",
    tierId: "Produksi",
    tierEn: "Production",
    proof: ["Viplay", "Sub For Unlock"],
    notes: "Pengembangan portal media, pemutar video HTML5, dan halaman distribusi ringan.",
  },
  {
    name: "Kotlin & Android SDK",
    domain: "android",
    tierId: "Utama",
    tierEn: "Primary",
    proof: ["Game Reaper (com.gamereaper.id)", "Visual Tools Skin Pro"],
    notes: "Aplikasi native Android, GamesHub launcher, floating overlay toolkit, dan kalibrasi sentuhan.",
  },
  {
    name: "Java & Android Build Pipeline",
    domain: "android",
    tierId: "Sistem",
    tierEn: "Systems",
    proof: ["Neon Injector", "Visual Tools Skin Pro"],
    notes: "Pengembangan modul aplikasi Android, manajemen aset, dan pipeline build APK.",
  },
  {
    name: "Wireless ADB, Shizuku & Magisk Shell",
    domain: "android",
    tierId: "Sistem",
    tierEn: "Systems",
    proof: ["Game Reaper", "Neon Magisk Modules"],
    notes: "Diagnostik tanpa root, integrasi Wireless Debugging/Shizuku, dan skrip shell sistem.",
  },
  {
    name: "Flutter & Dart",
    domain: "android",
    tierId: "Produksi",
    tierEn: "Production",
    proof: ["Aplikasi Mobile Lintas Platform"],
    notes: "Pengembangan antarmuka mobile lintas platform dari satu basis kode Dart.",
  },
  {
    name: "PHP, MySQL & Sistem Web",
    domain: "backend",
    tierId: "Produksi",
    tierEn: "Production",
    proof: ["Sistem Informasi Web", "Database Management"],
    notes: "Pengembangan layanan web dinamis, perancangan skema basis data, dan deployment.",
  },
  {
    name: "Python Automation",
    domain: "backend",
    tierId: "Produksi",
    tierEn: "Production",
    proof: ["Skrip Otomasi & Utilitas"],
    notes: "Pengembangan skrip otomasi, pemrosesan data, dan alat bantu pengembangan.",
  },
];

const CapabilityCard = ({ item }: { item: CapabilityEntry }) => {
  const { lang, t } = useLanguage();
  const translatedNotes = useApiTranslation(item.notes);

  const domainLabel =
    item.domain === "web"
      ? t("Web & Frontend", "Web & Frontend")
      : item.domain === "android"
      ? t("Android & Sistem", "Android & Systems")
      : t("Backend & Otomasi", "Backend & Automation");

  return (
    <article className="enterprise-panel-hover p-5 sm:p-6 flex flex-col justify-between space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400">{domainLabel}</span>
          <span className="clean-chip text-[11px] font-mono text-sky-300">
            {lang === "en" ? item.tierEn : item.tierId}
          </span>
        </div>

        <h2 className="text-lg font-bold text-white">{item.name}</h2>
        <p className="text-sm text-slate-300/90 leading-relaxed">{translatedNotes}</p>
      </div>

      <div className="pt-4 border-t border-white/[0.07] space-y-2">
        <div className="text-xs text-slate-400">{t("Digunakan pada:", "Applied in:")}</div>
        <div className="flex flex-wrap gap-1.5">
          {item.proof.map((p) => (
            <span key={p} className="clean-chip">
              {p}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
};

export const Skills = () => {
  const { t } = useLanguage();
  const [domain, setDomain] = useState<SkillDomain>("all");

  const filtered =
    domain === "all" ? CAPABILITIES : CAPABILITIES.filter((item) => item.domain === domain);

  const domains: { id: SkillDomain; label: string }[] = [
    { id: "all", label: t("Semua", "All") },
    { id: "web", label: "Web & Frontend" },
    { id: "android", label: t("Android & Sistem", "Android & Systems") },
    { id: "backend", label: t("Backend & Otomasi", "Backend & Automation") },
  ];

  return (
    <>
      <SEO
        title={t("Keahlian | AgungDev", "Skills | AgungDev")}
        description={t(
          "Daftar keahlian teknis AgungDev lengkap dengan produk implementasinya di Web, Android, Kotlin, dan JavaScript.",
          "Technical capabilities of AgungDev mapped to real shipped products across Web, Android, Kotlin, and JavaScript."
        )}
        url="https://www.agungwandev.com/skills"
      />

      <section className="max-w-6xl mx-auto space-y-10" aria-labelledby="skills-heading">
        <div>
          <PageHeader
            label={t("Keahlian", "Skills")}
            title={t("Teknologi & Implementasi", "Tech Stack & Experience")}
            subtitle={t(
              "Teknologi utama yang digunakan sehari-hari dalam pengembangan aplikasi Android dan platform web.",
              "Core technologies used daily across Android applications and web platforms."
            )}
            headingId="skills-heading"
          />

          <div
            className="enterprise-grid-shell grid grid-cols-2 sm:grid-cols-4 gap-px mb-6"
            role="tablist"
            aria-label={t("Filter bidang keahlian", "Filter skill domain")}
          >
            {domains.map((item) => {
              const active = domain === item.id;
              const count =
                item.id === "all"
                  ? CAPABILITIES.length
                  : CAPABILITIES.filter((c) => c.domain === item.id).length;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDomain(item.id)}
                  className={`p-3.5 sm:p-4 text-left transition-colors flex items-center justify-between gap-2 ${
                    active
                      ? "bg-white text-slate-950"
                      : "enterprise-grid-cell hover:bg-white/[0.05] text-slate-300"
                  }`}
                >
                  <span className="text-xs sm:text-sm font-semibold truncate">{item.label}</span>
                  <span className={`font-mono text-xs ${active ? "text-slate-700" : "text-slate-500"}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {filtered.map((item) => (
              <CapabilityCard key={item.name} item={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
