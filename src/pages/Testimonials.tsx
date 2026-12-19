import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faStar, faCircleNotch } from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { SEO } from "../components/SEO";
import { PageHeader } from "../components/PageHeader";
import { useApiTranslation, useLanguage } from "../context/LanguageContext";
import fallbackTestimonials from "./data.json";

interface TestimonialItem {
  nama: string;
  comment: string;
  jumlahstar: number;
}

const TestimonialCard = ({ item }: { item: TestimonialItem }) => {
  const { t } = useLanguage();
  const translatedComment = useApiTranslation(item.comment);

  return (
    <article className="enterprise-panel-hover p-5 sm:p-6 flex flex-col justify-between space-y-5">
      <div className="space-y-4">
        <div className="flex gap-1" aria-label={`Rating: ${item.jumlahstar} / 5`}>
          {[...Array(5)].map((_, i) => (
            <FontAwesomeIcon
              key={i}
              icon={faStar}
              className={`text-xs ${i < item.jumlahstar ? "text-amber-400" : "text-slate-700"}`}
              aria-hidden="true"
            />
          ))}
        </div>

        <blockquote className="text-slate-200 text-sm sm:text-base leading-relaxed">
          &ldquo;{translatedComment}&rdquo;
        </blockquote>
      </div>

      <div className="flex items-center gap-3 pt-4 border-t border-white/[0.07]">
        <div className="w-9 h-9 rounded-lg bg-white/[0.08] border border-white/15 flex items-center justify-center text-white font-bold text-xs shrink-0">
          {item.nama.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-white truncate">{item.nama}</h2>
          <p className="text-xs text-slate-400">{t("Klien & Kolaborator", "Client & Collaborator")}</p>
        </div>
      </div>
    </article>
  );
};

export const Testimonials = () => {
  const { t } = useLanguage();
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios
      .get<TestimonialItem[]>("/data.json")
      .then((response) => {
        if (Array.isArray(response.data)) {
          setTestimonials(response.data);
        } else {
          setTestimonials(fallbackTestimonials);
        }
        setLoading(false);
      })
      .catch(() => {
        setTestimonials(fallbackTestimonials);
        setLoading(false);
      });
  }, []);

  const averageRating =
    testimonials.length > 0
      ? (
          testimonials.reduce((acc, item) => acc + item.jumlahstar, 0) / testimonials.length
        ).toFixed(1)
      : "5.0";

  return (
    <>
      <SEO
        title={t("Testimoni | AgungDev", "Testimonials | AgungDev")}
        description={t(
          "Ulasan klien dan kolaborator tentang kinerja dan hasil proyek bersama AgungDev.",
          "Client and collaborator reviews on project delivery with AgungDev."
        )}
        url="https://www.agungwandev.com/testimonials"
      />
      <section className="max-w-6xl mx-auto space-y-8" aria-labelledby="testimonial-heading">
        <PageHeader
          label={t("Ulasan", "Reviews")}
          title={t("Testimoni & Kerja Sama", "Testimonials")}
          subtitle={t(
            "Masukan dari rekan dan klien yang pernah bekerja sama dalam pembuatan situs web maupun aplikasi.",
            "Feedback from collaborators and clients across web and application projects."
          )}
          headingId="testimonial-heading"
        />

        {!loading && testimonials.length > 0 && (
          <div className="enterprise-grid-shell grid grid-cols-2 gap-px">
            <div className="enterprise-grid-cell p-5 flex items-center gap-3">
              <span className="font-bold text-2xl sm:text-3xl text-white">{averageRating}</span>
              <div>
                <div className="flex items-center gap-1 text-amber-400">
                  {[...Array(5)].map((_, idx) => (
                    <FontAwesomeIcon key={idx} icon={faStar} className="text-[11px]" aria-hidden="true" />
                  ))}
                </div>
                <span className="text-xs text-slate-400">{t("Rata-Rata", "Average")}</span>
              </div>
            </div>
            <div className="enterprise-grid-cell p-5 flex flex-col justify-center">
              <div className="font-bold text-2xl sm:text-3xl text-white">{testimonials.length}</div>
              <div className="text-xs text-slate-400">{t("Total Ulasan", "Total Reviews")}</div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center h-64" aria-label={t("Memuat testimoni", "Loading reviews")}>
            <FontAwesomeIcon icon={faCircleNotch} className="text-3xl text-slate-400 animate-spin" aria-hidden="true" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {testimonials.map((item, index) => (
              <TestimonialCard key={`${item.nama}-${index}`} item={item} />
            ))}
          </div>
        )}
      </section>
    </>
  );
};
