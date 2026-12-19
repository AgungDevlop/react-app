import type { ReactNode } from "react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUserSecret, faLock, faServer } from "@fortawesome/free-solid-svg-icons";
import { SEO } from "../components/SEO";
import { PageHeader } from "../components/PageHeader";
import { useLanguage } from "../context/LanguageContext";

const Privacy = () => {
  const { t } = useLanguage();

  return (
    <>
      <SEO
        title={t("Kebijakan Privasi | AgungDev", "Privacy Policy | AgungDev")}
        description={t(
          "Kebijakan privasi AgungDev mengenai pengelolaan data dan keamanan kunjungan Anda.",
          "AgungDev privacy policy regarding data handling and visitor security."
        )}
        url="https://www.agungwandev.com/privacy"
      />
      <section className="max-w-4xl mx-auto" aria-labelledby="privacy-heading">
        <PageHeader
          label={t("Privasi", "Privacy")}
          title={t("Kebijakan Privasi", "Privacy Policy")}
          subtitle={t(
            "Informasi mengenai pengelolaan data dan keamanan kunjungan Anda di situs AgungDev.",
            "Information regarding data handling and browsing security on AgungDev."
          )}
          headingId="privacy-heading"
        />

        <div className="enterprise-panel p-5 sm:p-8 space-y-5">
          <PrivacySection icon={faUserSecret} title={t("1. Informasi yang Dikumpulkan", "1. Information Collected")}>
            {t(
              "Kami hanya menerima informasi dasar (seperti nama dan alamat email) apabila Anda menghubungi secara sukarela. Tidak ada pelacakan tersembunyi di situs ini.",
              "We only receive basic details (such as your name and email address) when you reach out voluntarily. No hidden tracking is run on this site."
            )}
          </PrivacySection>

          <PrivacySection icon={faServer} title={t("2. Penggunaan Data", "2. Data Usage")}>
            {t(
              "Informasi digunakan secara khusus untuk menanggapi pertanyaan dan diskusi proyek Anda. Kami tidak menjual atau membagikan data pribadi ke pihak ketiga.",
              "Information is used solely to reply to your inquiries and project discussions. Personal details are never sold or shared with third parties."
            )}
          </PrivacySection>

          <PrivacySection icon={faLock} title={t("3. Keamanan Komunikasi", "3. Security")}>
            {t(
              "Koneksi situs dilindungi enkripsi HTTPS/TLS standar untuk menjaga kerahasiaan selama pertukaran data.",
              "Connections are protected with standard HTTPS/TLS encryption to safeguard communication."
            )}
          </PrivacySection>

          <footer className="pt-5 border-t border-white/[0.08] flex flex-wrap justify-between items-center gap-2 text-xs text-slate-400">
            <span>AgungDev</span>
            <span>
              {t("Diperbarui", "Updated")} {new Date().getFullYear()}
            </span>
          </footer>
        </div>
      </section>
    </>
  );
};

const PrivacySection = ({
  icon,
  title,
  children,
}: {
  icon: IconDefinition;
  title: string;
  children: ReactNode;
}) => (
  <article className="bg-white/[0.03] p-5 rounded-xl border border-white/[0.07]">
    <h2 className="flex items-center gap-3 text-base font-bold text-white mb-2">
      <FontAwesomeIcon icon={icon} className="text-sky-300 text-sm" aria-hidden="true" />
      {title}
    </h2>
    <p className="text-slate-300 text-sm leading-relaxed pl-6">{children}</p>
  </article>
);

export default Privacy;
