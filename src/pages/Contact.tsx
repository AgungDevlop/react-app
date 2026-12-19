import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faInstagram, faGooglePlay, faTiktok } from "@fortawesome/free-brands-svg-icons";
import {
  faCheck,
  faCopy,
  faCube,
  faEnvelope,
  faExternalLinkAlt,
  faPaperPlane,
} from "@fortawesome/free-solid-svg-icons";
import { SEO } from "../components/SEO";
import { PageHeader } from "../components/PageHeader";
import { useLanguage } from "../context/LanguageContext";
import { DEVELOPER_PROFILE } from "../data/projects";

export const Contact = () => {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [projectType, setProjectType] = useState("Web Platform");
  const [message, setMessage] = useState("");
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);

  const handleComposeMail = (e: FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(
      `[Project Inquiry] ${projectType}${name ? ` — ${name}` : ""}`
    );
    const body = encodeURIComponent(
      `Halo AgungDev,\n\nNama: ${name || "-"}\nKategori: ${projectType}\n\nDetail:\n${message || "-"}`
    );
    window.location.href = `mailto:${DEVELOPER_PROFILE.email}?subject=${subject}&body=${body}`;
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER_PROFILE.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  const handleCopyBrief = async () => {
    const text = `To: ${DEVELOPER_PROFILE.email}\nCategory: ${projectType}\nName: ${name || "-"}\nDetails: ${message || "-"}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2000);
    } catch {
      setCopiedBrief(false);
    }
  };

  return (
    <>
      <SEO
        title={t("Kontak | AgungDev", "Contact | AgungDev")}
        description={t(
          `Hubungi AgungDev melalui ${DEVELOPER_PROFILE.email}, Instagram, atau TikTok @agungjsx.`,
          `Contact AgungDev via ${DEVELOPER_PROFILE.email}, Instagram, or TikTok @agungjsx.`
        )}
        url="https://www.agungwandev.com/contact"
      />
      <section className="max-w-6xl mx-auto" aria-labelledby="contact-heading">
        <PageHeader
          label={t("Kontak", "Contact")}
          title={t("Hubungi Saya", "Get in Touch")}
          subtitle={t(
            "Silakan hubungi langsung melalui email, Instagram, TikTok, atau kirim ringkasan proyek di bawah ini.",
            "Reach out directly via email, Instagram, TikTok, or send a quick project brief below."
          )}
          headingId="contact-heading"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 enterprise-grid-shell grid grid-cols-2 gap-px">
            <div className="col-span-2 enterprise-grid-cell p-5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium">{t("Email Resmi", "Email")}</span>
                <span className="font-mono text-slate-400">{DEVELOPER_PROFILE.timezoneLabel}</span>
              </div>

              <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <a
                  href={`mailto:${DEVELOPER_PROFILE.email}`}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-mono text-white hover:text-sky-300 transition-colors truncate"
                >
                  <FontAwesomeIcon icon={faEnvelope} className="text-sky-300 shrink-0" aria-hidden="true" />
                  <span className="truncate">{DEVELOPER_PROFILE.email}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 shrink-0 transition-colors"
                  aria-label={t("Salin email", "Copy email")}
                >
                  <FontAwesomeIcon
                    icon={copiedEmail ? faCheck : faCopy}
                    className={copiedEmail ? "text-emerald-400 mr-1" : "mr-1"}
                    aria-hidden="true"
                  />
                  {copiedEmail ? t("Tersalin", "Copied") : t("Salin", "Copy")}
                </button>
              </div>
            </div>

            <ChannelTile
              icon={<FontAwesomeIcon icon={faInstagram} aria-hidden="true" />}
              label="Instagram"
              subtitle={DEVELOPER_PROFILE.instagramHandle}
              href={DEVELOPER_PROFILE.instagramUrl}
            />
            <ChannelTile
              icon={<FontAwesomeIcon icon={faTiktok} aria-hidden="true" />}
              label="TikTok"
              subtitle={DEVELOPER_PROFILE.tiktokHandle}
              href={DEVELOPER_PROFILE.tiktokUrl}
            />
            <ChannelTile
              icon={<FontAwesomeIcon icon={faGooglePlay} aria-hidden="true" />}
              label="Game Reaper"
              subtitle="com.gamereaper.id"
              href={DEVELOPER_PROFILE.playStoreUrl}
            />
            <Link
              to="/room"
              className="enterprise-grid-cell hover:bg-white/[0.05] p-4 sm:p-5 flex flex-col justify-between gap-4 group"
            >
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-lg text-sky-300">
                  <FontAwesomeIcon icon={faCube} aria-hidden="true" />
                </span>
                <span className="text-xs font-mono text-slate-500 group-hover:text-white">→</span>
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm text-white group-hover:text-sky-300 transition-colors">
                  {t("Jelajahi Kamar", "Explore Room")}
                </div>
                <div className="font-mono text-[11px] text-slate-400 truncate mt-0.5">
                  360° Interactive 3D
                </div>
              </div>
            </Link>
          </div>

          <form onSubmit={handleComposeMail} className="lg:col-span-7 enterprise-panel p-5 sm:p-8 space-y-5">
            <div className="border-b border-white/[0.08] pb-4">
              <h2 className="text-xl font-bold text-white">
                {t("Ringkasan Proyek", "Project Brief")}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                {t(
                  `Pesan akan dibuka di aplikasi email menuju ${DEVELOPER_PROFILE.email}.`,
                  `Opens your default email client addressed to ${DEVELOPER_PROFILE.email}.`
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="contact-name" className="block text-xs font-medium text-slate-300">
                  {t("Nama atau Instansi", "Name or Organization")}
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("cth. Studio Digital Bali", "e.g. Bali Digital Studio")}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-base sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400/60"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-type" className="block text-xs font-medium text-slate-300">
                  {t("Kategori", "Category")}
                </label>
                <select
                  id="contact-type"
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#070b14] border border-white/10 text-base sm:text-sm text-white focus:outline-none focus:border-sky-400/60"
                >
                  <option value="Web Platform">Web Platform</option>
                  <option value="Android App">{t("Aplikasi Android", "Android Application")}</option>
                  <option value="Game Reaper Support">{t("Dukungan Game Reaper", "Game Reaper Support")}</option>
                  <option value="UI/UX Design">{t("Desain UI/UX", "UI/UX Design")}</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-msg" className="block text-xs font-medium text-slate-300">
                {t("Pesan", "Message")}
              </label>
              <textarea
                id="contact-msg"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t(
                  "Jelaskan kebutuhan fitur, platform, atau jadwal yang diinginkan...",
                  "Describe your goals, platform, or timeline..."
                )}
                className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-base sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400/60 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex gap-3 pt-1">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-slate-200 text-slate-950 font-semibold text-xs sm:text-sm transition-colors"
              >
                <FontAwesomeIcon icon={faPaperPlane} className="text-xs" aria-hidden="true" />
                <span>{t("Kirim Email", "Send Email")}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyBrief}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 font-medium text-xs sm:text-sm transition-colors"
              >
                <FontAwesomeIcon
                  icon={copiedBrief ? faCheck : faCopy}
                  className={`text-xs ${copiedBrief ? "text-emerald-400" : "text-slate-300"}`}
                  aria-hidden="true"
                />
                <span>{copiedBrief ? t("Tersalin", "Copied") : t("Salin Pesan", "Copy Brief")}</span>
              </button>
            </div>
          </form>
        </div>
      </section>
    </>
  );
};

const ChannelTile = ({
  icon,
  label,
  subtitle,
  href,
}: {
  icon: ReactNode;
  label: string;
  subtitle: string;
  href: string;
}) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="enterprise-grid-cell hover:bg-white/[0.05] p-4 sm:p-5 flex flex-col justify-between gap-4 group"
    aria-label={label}
  >
    <div className="flex items-center justify-between text-slate-300">
      <span className="text-lg">{icon}</span>
      <FontAwesomeIcon
        icon={faExternalLinkAlt}
        className="text-[11px] text-slate-500 group-hover:text-white transition-colors"
        aria-hidden="true"
      />
    </div>
    <div className="min-w-0">
      <div className="font-bold text-sm text-white group-hover:text-sky-300 transition-colors">
        {label}
      </div>
      <div className="font-mono text-[11px] text-slate-400 truncate mt-0.5">{subtitle}</div>
    </div>
  </a>
);
