import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheckCircle,
  faExternalLinkAlt,
  faSearch,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import { SEO } from "../components/SEO";
import { PageHeader } from "../components/PageHeader";
import { useApiTranslation, useLanguage } from "../context/LanguageContext";
import { PROJECTS, type ProjectDomain, type ProjectItem } from "../data/projects";

type DomainFilter = "Semua" | ProjectDomain;

const FILTERS: DomainFilter[] = ["Semua", "Android & Gaming", "Web Platform", "System & Modding"];

const ProjectCard = ({
  item,
  onSelect,
}: {
  item: ProjectItem;
  onSelect: (p: ProjectItem) => void;
}) => {
  const { t } = useLanguage();
  const translatedSubtitle = useApiTranslation(item.subtitle);
  const translatedSummary = useApiTranslation(item.summary);

  return (
    <article
      className={`enterprise-panel-hover p-5 sm:p-6 flex flex-col justify-between space-y-5 ${
        item.featured ? "md:col-span-2" : ""
      }`}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-400 font-medium">{item.category}</span>
          <div className="flex items-center gap-2">
            {item.featured && (
              <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-sky-300 font-medium text-[11px]">
                {t("Utama", "Featured")}
              </span>
            )}
            <span className="font-mono text-slate-400">{item.year}</span>
          </div>
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white leading-snug">{item.name}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{translatedSubtitle}</p>
          <p className="font-mono text-xs text-sky-300 mt-1.5">{item.domain}</p>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">{translatedSummary}</p>

        <div
          className={`enterprise-grid-shell grid gap-px ${
            item.featured ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2"
          }`}
        >
          {item.highlights.map((h, hIdx) => (
            <div
              key={h.label}
              className={`enterprise-grid-cell p-3 ${
                item.featured && hIdx === 2 ? "col-span-2 sm:col-span-1" : ""
              }`}
            >
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                {h.label}
              </div>
              <div className="text-xs font-semibold text-white mt-0.5">{h.value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4 pt-2 mt-auto">
        <div className="flex flex-wrap gap-1.5">
          {item.stack.map((tech) => (
            <span key={tech} className="clean-chip">
              {tech}
            </span>
          ))}
        </div>

        <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => onSelect(item)}
            className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-100 font-medium transition-colors"
          >
            {t("Detail Proyek", "Project Details")}
          </button>

          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-sky-300 hover:text-sky-200 transition-colors"
          >
            <span>{t("Kunjungi", "Visit")}</span>
            <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[10px]" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
};

const DeliverableItem = ({ text }: { text: string }) => {
  const translated = useApiTranslation(text);
  return (
    <li className="flex items-start gap-2.5 text-slate-200">
      <FontAwesomeIcon
        icon={faCheckCircle}
        className="text-sky-400 mt-1 shrink-0 text-xs"
        aria-hidden="true"
      />
      <span>{translated}</span>
    </li>
  );
};

const ProjectDetailModal = ({
  project,
  onClose,
}: {
  project: ProjectItem;
  onClose: () => void;
}) => {
  const { t } = useLanguage();
  const subtitle = useApiTranslation(project.subtitle);
  const problem = useApiTranslation(project.caseStudy.problem);
  const architecture = useApiTranslation(project.caseStudy.architecture);

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={project.name}
    >
      <div
        className="w-full sm:max-w-2xl bg-[#070b14] border border-white/15 rounded-t-2xl sm:rounded-2xl p-6 sm:p-8 space-y-6 max-h-[88vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <div className="font-mono text-xs text-sky-300">{project.domain}</div>
            <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">{project.name}</h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/[0.06] hover:bg-white/10 border border-white/10 text-slate-300 flex items-center justify-center shrink-0"
            aria-label={t("Tutup detail", "Close details")}
          >
            <FontAwesomeIcon icon={faTimes} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 text-sm">
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t("Latar Belakang", "Context")}
            </h3>
            <p className="text-slate-200 leading-relaxed">{problem}</p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t("Pendekatan Teknis", "Technical Approach")}
            </h3>
            <p className="text-slate-200 leading-relaxed">{architecture}</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t("Hasil Utama", "Key Deliverables")}
            </h3>
            <ul className="space-y-2">
              {project.caseStudy.deliverables.map((d) => (
                <DeliverableItem key={d} text={d} />
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {project.stack.map((s) => (
              <span key={s} className="clean-chip">
                {s}
              </span>
            ))}
          </div>
          <a
            href={project.url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-xs font-semibold text-center shrink-0 transition-colors"
          >
            {t("Buka Tautan ↗", "Open Link ↗")}
          </a>
        </div>
      </div>
    </div>
  );
};

export const Projects = () => {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<DomainFilter>("Semua");
  const [query, setQuery] = useState("");
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  const visibleProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROJECTS.filter((project) => {
      const matchesDomain = filter === "Semua" || project.category === filter;
      const matchesQuery =
        !q ||
        project.name.toLowerCase().includes(q) ||
        project.domain.toLowerCase().includes(q) ||
        project.stack.some((s) => s.toLowerCase().includes(q));
      return matchesDomain && matchesQuery;
    });
  }, [filter, query]);

  return (
    <>
      <SEO
        title={t("Proyek | AgungDev", "Projects | AgungDev")}
        description={t(
          "Daftar proyek AgungDev: Game Reaper (com.gamereaper.id), Sub For Unlock, Viplay, Neon Magisk, dan utilitas Android.",
          "AgungDev Projects: Game Reaper (com.gamereaper.id), Sub For Unlock, Viplay, Neon Magisk, and Android utilities."
        )}
        url="https://www.agungwandev.com/projects"
      />

      <section className="max-w-6xl mx-auto space-y-10" aria-labelledby="projects-heading">
        <div>
          <PageHeader
            label={t("Portofolio", "Portfolio")}
            title={t("Proyek & Karya Rilis", "Projects & Shipped Work")}
            subtitle={t(
              "Daftar aplikasi Android, platform web, dan utilitas sistem yang dikembangkan serta dipublikasikan.",
              "Android apps, web platforms, and utility tools designed and shipped to production."
            )}
            headingId="projects-heading"
          />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-8">
            <div
              className="flex gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0"
              role="tablist"
              aria-label={t("Filter proyek", "Filter projects")}
            >
              {FILTERS.map((item) => {
                const active = filter === item;
                const count =
                  item === "Semua"
                    ? PROJECTS.length
                    : PROJECTS.filter((p) => p.category === item).length;
                const label = item === "Semua" ? t("Semua", "All") : item;
                return (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(item)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border whitespace-nowrap transition-colors ${
                      active
                        ? "bg-white text-slate-950 border-white font-semibold"
                        : "bg-white/[0.04] text-slate-300 hover:text-white border-white/10"
                    }`}
                  >
                    <span>{label}</span>
                    <span className={`font-mono text-[11px] ${active ? "text-slate-700" : "text-slate-400"}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-64">
              <FontAwesomeIcon
                icon={faSearch}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("Cari proyek atau teknologi...", "Search project or tech...")}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400/50"
              />
            </div>
          </div>

          {visibleProjects.length === 0 ? (
            <div className="enterprise-panel p-10 text-center text-sm text-slate-400">
              {t(
                "Tidak ada proyek yang sesuai dengan filter atau pencarian Anda.",
                "No projects match your current filter or search query."
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {visibleProjects.map((item) => (
                <ProjectCard key={item.id} item={item} onSelect={setSelectedProject} />
              ))}
            </div>
          )}
        </div>
      </section>

      {selectedProject && (
        <ProjectDetailModal project={selectedProject} onClose={() => setSelectedProject(null)} />
      )}
    </>
  );
};
