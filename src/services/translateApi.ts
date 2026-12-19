export type TranslateLang = "id" | "en";

const CACHE_STORAGE_KEY = "agungdev_translate_api_cache_v1";
const memoryCache = new Map<string, string>();
const inflightRequests = new Map<string, Promise<string>>();

// Hydrate persistent cache once on load so repeat visits translate instantaneously with zero latency
function hydrateCache() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    Object.entries(parsed).forEach(([k, v]) => {
      if (typeof v === "string" && v.trim()) {
        memoryCache.set(k, v);
      }
    });
  } catch {
    // Ignore storage read issues
  }
}

function persistCache() {
  if (typeof window === "undefined") return;
  try {
    // Keep cache lean (max 300 entries)
    const entries = Array.from(memoryCache.entries()).slice(-300);
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore quota errors
  }
}

hydrateCache();

function buildCacheKey(from: TranslateLang, to: TranslateLang, text: string): string {
  return `${from}:${to}:${text.trim()}`;
}

export function getCachedTranslation(
  text: string,
  targetLang: TranslateLang,
  sourceLang: TranslateLang = "id"
): string | null {
  if (!text.trim() || sourceLang === targetLang) return text;
  return memoryCache.get(buildCacheKey(sourceLang, targetLang, text)) ?? null;
}

/**
 * Silent client-side Translation API service (100% static GitHub Pages compatible, zero browser/widget alert banner).
 * Tier 1: Google Translate Neural REST endpoint (CORS-enabled, no widget/iframe banner, no API key).
 * Tier 2: MyMemory Translated REST API fallback.
 * Tier 3: Optional curated fallback string or original text if offline.
 */
export async function translateTextViaApi(
  text: string,
  targetLang: TranslateLang,
  sourceLang: TranslateLang = "id",
  fallbackText?: string
): Promise<string> {
  const clean = text.trim();
  if (!clean || sourceLang === targetLang) return text;

  const key = buildCacheKey(sourceLang, targetLang, clean);
  const cached = memoryCache.get(key);
  if (cached) return cached;

  const existingPromise = inflightRequests.get(key);
  if (existingPromise) return existingPromise;

  const request = (async (): Promise<string> => {
    // Tier 1: Google Translate REST API (silent JSON response, zero top bar / widget!)
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 4500);
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(
        clean
      )}`;
      const res = await fetch(url, { signal: controller.signal });
      window.clearTimeout(timeout);

      if (res.ok) {
        const data = (await res.json()) as unknown[];
        if (Array.isArray(data) && Array.isArray(data[0])) {
          const translated = (data[0] as unknown[])
            .map((segment) => (Array.isArray(segment) && typeof segment[0] === "string" ? segment[0] : ""))
            .join("")
            .trim();
          if (translated) {
            memoryCache.set(key, translated);
            persistCache();
            return translated;
          }
        }
      }
    } catch {
      // Fall through to MyMemory API
    }

    // Tier 2: MyMemory Translation REST API fallback (free, CORS-enabled)
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 4500);
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        clean
      )}&langpair=${sourceLang}|${targetLang}`;
      const res = await fetch(url, { signal: controller.signal });
      window.clearTimeout(timeout);

      if (res.ok) {
        const data = (await res.json()) as {
          responseData?: { translatedText?: string };
        };
        const translated = data?.responseData?.translatedText?.trim();
        if (translated && !translated.toUpperCase().includes("MYMEMORY WARNING")) {
          memoryCache.set(key, translated);
          persistCache();
          return translated;
        }
      }
    } catch {
      // Fall through to graceful fallback
    }

    return fallbackText ?? text;
  })();

  inflightRequests.set(key, request);
  try {
    return await request;
  } finally {
    inflightRequests.delete(key);
  }
}
