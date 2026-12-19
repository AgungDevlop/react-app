export interface DeviceCapabilities {
  isIOS: boolean;
  isSafari: boolean;
  isAndroid: boolean;
  isTouch: boolean;
  isMobile: boolean;
  isLowPowerMobile: boolean;
  prefersReducedMotion: boolean;
  supportsWebGL: boolean;
  supportsFullscreen: boolean;
  supportsOrientationLock: boolean;
}

let cachedWebGLSupport: boolean | null = null;

export function canUseWebGL(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = document.createElement("canvas");
    const ctx =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    cachedWebGLSupport = Boolean(ctx);
    if (ctx && "getExtension" in ctx) {
      const loseExt = (ctx as WebGLRenderingContext).getExtension("WEBGL_lose_context");
      loseExt?.loseContext();
    }
    return cachedWebGLSupport;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

export function getDeviceCapabilities(): DeviceCapabilities {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      isIOS: false,
      isSafari: false,
      isAndroid: false,
      isTouch: false,
      isMobile: false,
      isLowPowerMobile: false,
      prefersReducedMotion: false,
      supportsWebGL: true,
      supportsFullscreen: false,
      supportsOrientationLock: false,
    };
  }

  const ua = navigator.userAgent || "";
  const platform = navigator.platform || "";
  const maxTouchPoints = navigator.maxTouchPoints || 0;

  // Covers iPhone, iPad, iPod, and iPadOS 13+ reporting desktop MacIntel UA
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (platform === "MacIntel" && maxTouchPoints > 1);

  const isAndroid = /Android/i.test(ua);

  // WebKit Safari (desktop or iOS, excluding Chrome/Firefox/Edge wrappers)
  const isSafari =
    /^((?!chrome|android|crios|fxios|edgios|edg).)*safari/i.test(ua) || isIOS;

  const isTouch =
    "ontouchstart" in window ||
    maxTouchPoints > 0 ||
    (typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches);

  const isMobile =
    Math.min(window.innerWidth, window.innerHeight) < 768 ||
    /Mobi|Android|iPhone|iPod/i.test(ua);

  const cores = navigator.hardwareConcurrency || 4;
  const deviceMem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const isLowPowerMobile =
    isMobile && (isIOS || cores <= 4 || (typeof deviceMem === "number" && deviceMem <= 4));

  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const rootEl = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void>;
  };
  const supportsFullscreen =
    !isIOS &&
    (typeof rootEl.requestFullscreen === "function" ||
      typeof rootEl.webkitRequestFullscreen === "function");

  const orient = typeof screen !== "undefined"
    ? (screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      })
    : undefined;
  const supportsOrientationLock =
    !isIOS && Boolean(orient && typeof orient.lock === "function");

  return {
    isIOS,
    isSafari,
    isAndroid,
    isTouch,
    isMobile,
    isLowPowerMobile,
    prefersReducedMotion,
    supportsWebGL: canUseWebGL(),
    supportsFullscreen,
    supportsOrientationLock,
  };
}
