import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGraduationCap } from "@fortawesome/free-solid-svg-icons";
import { SEO } from "../components/SEO";
import { PageHeader } from "../components/PageHeader";
import { useApiTranslation, useLanguage } from "../context/LanguageContext";

const PRIOR_EDUCATION = [
  {
    period: "2020 — 2023",
    institution: "SMK N 1 Seririt",
    track: "Akuntansi",
    note: "Membangun ketelitian numerik, manajemen data terstruktur, dan kedisiplinan pengolahan informasi.",
  },
  {
    period: "2017 — 2020",
    institution: "SMP N 4 Seririt",
    track: "Pendidikan Menengah Pertama",
    note: "Mengasah minat awal pada komputer, teknologi informasi, dan pemecahan masalah.",
  },
  {
    period: "2011 — 2017",
    institution: "SD N 5 Lokapaksa",
    track: "Pendidikan Dasar",
    note: "Fondasi pendidikan dasar dan kebiasaan belajar mandiri.",
  },
];

const FOCUS_AREAS = [
  { id: "Rekayasa Perangkat Lunak", en: "Software Engineering" },
  { id: "Sistem Basis Data", en: "Database Systems" },
  { id: "Algoritma & Struktur Data", en: "Algorithms & Data Structures" },
  { id: "Pengembangan Mobile", en: "Mobile Development" },
  { id: "Teknologi Web", en: "Web Technologies" },
  { id: "Arsitektur Sistem", en: "System Architecture" },
];

const EducationRow = ({ item }: { item: (typeof PRIOR_EDUCATION)[number] }) => {
  const track = useApiTranslation(item.track);
  const note = useApiTranslation(item.note);

  return (
    <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-baseline hover:bg-white/[0.02] transition-colors">
      <div className="md:col-span-3 font-mono text-xs text-sky-300">{item.period}</div>
      <div className="md:col-span-4">
        <div className="font-bold text-white text-base">{item.institution}</div>
        <div className="text-xs text-slate-400 mt-0.5">{track}</div>
      </div>
      <p className="md:col-span-5 text-sm text-slate-300/90 leading-relaxed">{note}</p>
    </div>
  );
};

export const Education = () => {
  const { lang, t } = useLanguage();

  return (
    <>
      <SEO
        title={t("Pendidikan | AgungDev", "Education | AgungDev")}
        description={t(
          "Perjalanan akademik AgungDev di bidang Teknologi Informasi (INSTIKI Bali) dan riwayat sekolah sebelumnya.",
          "Academic background of AgungDev in Information Technology (INSTIKI Bali) and prior education."
        )}
        url="https://www.agungwandev.com/education"
      />
      <section className="max-w-5xl mx-auto space-y-8" aria-labelledby="edu-heading">
        <PageHeader
          label={t("Akademik", "Academic")}
          title={t("Riwayat Pendidikan", "Education")}
          subtitle={t(
            "Latar belakang akademik di bidang Teknologi Informasi dan akuntansi.",
            "Academic background in Information Technology and accounting."
          )}
          headingId="edu-heading"
        />

        <article className="enterprise-panel overflow-hidden">
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-start gap-5 border-b border-white/[0.08]">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-sky-500/15 border border-sky-400/25 text-sky-300 flex items-center justify-center shrink-0">
              <FontAwesomeIcon icon={faGraduationCap} className="text-xl sm:text-2xl" aria-hidden="true" />
            </div>

            <div className="space-y-2.5 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="clean-chip text-sky-300">{t("Saat Ini", "Current")}</span>
                <span className="text-slate-400">Bali, Indonesia</span>
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  Institut Bisnis dan Teknologi Indonesia (INSTIKI)
                </h2>
                <p className="text-sm text-sky-300 mt-0.5">
                  {t("Program Studi Teknologi Informasi", "Information Technology Study Program")}
                </p>
              </div>

              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                {t(
                  "Memperdalam rekayasa perangkat lunak, desain sistem basis data, algoritma modern, serta kolaborasi pengembangan proyek teknologi.",
                  "Studying software engineering, database design, algorithms, and collaborative software development."
                )}
              </p>
            </div>
          </div>

          <div className="enterprise-grid-shell rounded-none border-0 grid grid-cols-2 sm:grid-cols-3 gap-px">
            {FOCUS_AREAS.map((area) => (
              <div key={area.id} className="enterprise-grid-cell px-4 py-3 text-xs font-medium text-slate-200">
                {lang === "en" ? area.en : area.id}
              </div>
            ))}
          </div>
        </article>

        <div className="enterprise-panel overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              {t("Riwayat Sekolah Sebelumnya", "Previous Schools")}
            </h3>
            <span className="font-mono text-xs text-slate-400">2011 — 2023</span>
          </div>

          <div className="divide-y divide-white/[0.07]">
            {PRIOR_EDUCATION.map((item) => (
              <EducationRow key={item.institution} item={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
