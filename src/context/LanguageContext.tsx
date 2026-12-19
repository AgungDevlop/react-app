import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  getCachedTranslation,
  translateTextViaApi,
  type TranslateLang,
} from "../services/translateApi";

export type AppLang = TranslateLang;

interface LanguageContextValue {
  lang: AppLang;
  setLang: (next: AppLang) => void;
  toggleLang: () => void;
  isTranslating: boolean;
  /** Instant curated bilingual lookup for crisp UI controls & navigation */
  t: (idText: string, enText: string) => string;
  /** Live silent Translation API call (cached in localStorage, zero browser banner) */
  translateDynamic: (text: string, sourceLang?: AppLang, fallback?: string) => Promise<string>;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = "agungdev_lang";

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<AppLang>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "id") return saved;
    } catch {
      // Ignore storage access errors
    }
    return "id";
  });
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute("translate", "no");
    document.documentElement.classList.add("notranslate");
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore
    }
  }, [lang]);

  const setLang = useCallback((next: AppLang) => setLangState(next), []);
  const toggleLang = useCallback(
    () => setLangState((prev) => (prev === "id" ? "en" : "id")),
    []
  );
  const t = useCallback(
    (idText: string, enText: string) => (lang === "id" ? idText : enText),
    [lang]
  );

  const translateDynamic = useCallback(
    async (text: string, sourceLang: AppLang = "id", fallback?: string) => {
      if (lang === sourceLang || !text.trim()) return text;
      const cached = getCachedTranslation(text, lang, sourceLang);
      if (cached) return cached;

      setPendingCount((c) => c + 1);
      try {
        return await translateTextViaApi(text, lang, sourceLang, fallback);
      } finally {
        setPendingCount((c) => Math.max(0, c - 1));
      }
    },
    [lang]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        isTranslating: pendingCount > 0,
        t,
        translateDynamic,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: "id",
      setLang: () => {},
      toggleLang: () => {},
      isTranslating: false,
      t: (idText: string) => idText,
      translateDynamic: async (text: string) => text,
    };
  }
  return ctx;
}

/**
 * React hook that silently translates longer prose/data strings via our live Translation API
 * when `lang !== sourceLang`, with zero banner alerts and instant localStorage cache!
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useApiTranslation(
  sourceText: string,
  fallbackEn?: string,
  sourceLang: AppLang = "id"
): string {
  const { lang, translateDynamic } = useLanguage();
  const [translated, setTranslated] = useState<string>(() => {
    if (lang === sourceLang) return sourceText;
    return getCachedTranslation(sourceText, lang, sourceLang) ?? fallbackEn ?? sourceText;
  });

  useEffect(() => {
    if (lang === sourceLang) {
      setTranslated(sourceText);
      return;
    }

    const cached = getCachedTranslation(sourceText, lang, sourceLang);
    if (cached) {
      setTranslated(cached);
      return;
    }

    if (fallbackEn && lang === "en") {
      setTranslated(fallbackEn);
    }

    let cancelled = false;
    void translateDynamic(sourceText, sourceLang, fallbackEn).then((result) => {
      if (!cancelled && result) {
        setTranslated(result);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [sourceText, fallbackEn, sourceLang, lang, translateDynamic]);

  return translated;
}
