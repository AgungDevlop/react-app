import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { SEO } from "../components/SEO";

const NotFound = () => {
  return (
    <>
      <SEO
        title="404 Halaman Tidak Ditemukan"
        description="Halaman yang Anda cari tidak ditemukan atau telah dipindahkan."
        url="https://www.agungwandev.com/404"
      />
      <section className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4" aria-label="Halaman tidak ditemukan">
        <div className="enterprise-panel p-8 sm:p-12 max-w-md w-full space-y-5">
          <p className="font-mono text-xs text-sky-300">404</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Halaman Tidak Ditemukan
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Alamat yang Anda buka tidak tersedia atau telah dipindahkan.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-slate-200 text-slate-950 font-semibold text-sm rounded-xl transition-colors"
              aria-label="Kembali ke Beranda"
            >
              <FontAwesomeIcon icon={faArrowLeft} className="text-xs" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
};

export default NotFound;
