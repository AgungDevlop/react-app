import { Helmet } from "react-helmet-async";
import { useLanguage } from "../context/LanguageContext";

interface SEOProps {
  title: string;
  description: string;
  url: string;
  image?: string;
}

export const SEO = ({ title, description, url, image }: SEOProps) => {
  const { lang } = useLanguage();
  const siteTitle = "AgungDev";
  const defaultImage = "https://www.agungwandev.com/images/agung-portrait.jpg";
  const metaImage = image
    ? image.startsWith("http")
      ? image
      : `https://www.agungwandev.com${image}`
    : defaultImage;

  return (
    <Helmet>
      <html lang={lang} />
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
      <link rel="canonical" href={url} />

      <meta property="og:site_name" content={siteTitle} />
      <meta property="og:locale" content={lang === "en" ? "en_US" : "id_ID"} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={metaImage} />
      <meta property="og:image:alt" content={title} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={url} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={metaImage} />
    </Helmet>
  );
};
