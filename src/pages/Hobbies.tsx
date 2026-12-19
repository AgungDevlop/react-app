import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCode, faMusic, faGamepad, faRunning } from "@fortawesome/free-solid-svg-icons";
import { SEO } from "../components/SEO";
import { PageHeader } from "../components/PageHeader";
import { useApiTranslation, useLanguage } from "../context/LanguageContext";

const HOBBIES_LIST = [
  {
    titleId: "Coding & Eksperimen",
    titleEn: "Coding & Experiments",
    icon: faCode,
    desc: "Mengeksplorasi teknologi web baru, grafis 3D Three.js, dan pengembangan utilitas Android.",
    catId: "Teknologi",
    catEn: "Technology",
  },
  {
    titleId: "Musik & Lofi",
    titleEn: "Music & Lofi",
    icon: faMusic,
    desc: "Mendengarkan musik Lofi dan ambient sebagai pendamping fokus saat mengerjakan kode.",
    catId: "Audio",
    catEn: "Audio",
  },
  {
    titleId: "Gim Kompetitif",
    titleEn: "Competitive Gaming",
    icon: faGamepad,
    desc: "Bermain gim strategi dan kompetitif yang ikut menginspirasi pengembangan Game Reaper.",
    catId: "Gim",
    catEn: "Gaming",
  },
  {
    titleId: "Calisthenics",
    titleEn: "Calisthenics",
    icon: faRunning,
    desc: "Menjaga kebugaran fisik dan konsistensi latihan rutin di sela aktivitas pemrograman.",
    catId: "Kebugaran",
    catEn: "Fitness",
  },
];

const HobbyCard = ({ h }: { h: (typeof HOBBIES_LIST)[number] }) => {
  const { lang } = useLanguage();
  const translatedDesc = useApiTranslation(h.desc);

  return (
    <article className="enterprise-panel-hover p-5 sm:p-6 flex items-start gap-4">
      <div className="w-11 h-11 rounded-xl bg-white/[0.05] border border-white/[0.09] text-sky-300 flex items-center justify-center shrink-0">
        <FontAwesomeIcon icon={h.icon} className="text-lg" aria-hidden="true" />
      </div>
      <div className="space-y-1.5">
        <span className="text-xs text-slate-400">{lang === "en" ? h.catEn : h.catId}</span>
        <h2 className="text-lg font-bold text-white leading-snug">
          {lang === "en" ? h.titleEn : h.titleId}
        </h2>
        <p className="text-slate-300/90 text-sm leading-relaxed">{translatedDesc}</p>
      </div>
    </article>
  );
};

export const Hobbies = () => {
  const { t } = useLanguage();

  return (
    <>
      <SEO
        title={t("Hobi | AgungDev", "Hobbies | AgungDev")}
        description={t(
          "Aktivitas dan hobi AgungDev di luar pemrograman: eksperimen web, musik Lofi, gim kompetitif, dan calisthenics.",
          "AgungDev hobbies and interests outside programming: web experiments, Lofi music, competitive gaming, and calisthenics."
        )}
        url="https://www.agungwandev.com/hobbies"
      />
      <section className="max-w-5xl mx-auto" aria-labelledby="hobbies-heading">
        <PageHeader
          label={t("Minat", "Interests")}
          title={t("Hobi & Aktivitas", "Hobbies & Interests")}
          subtitle={t(
            "Aktivitas di luar pengembangan perangkat lunak yang menjaga keseimbangan kreativitas dan fokus.",
            "Activities outside software development that keep focus and creativity balanced."
          )}
          headingId="hobbies-heading"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {HOBBIES_LIST.map((h) => (
            <HobbyCard key={h.titleId} h={h} />
          ))}
        </div>
      </section>
    </>
  );
};
