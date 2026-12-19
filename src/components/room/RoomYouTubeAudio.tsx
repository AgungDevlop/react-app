import { useEffect, useRef, useState } from "react";

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  loadVideoById: (videoId: string) => void;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    config: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobal> | null = null;

function loadYouTubeIframeAPI(): Promise<YTGlobal> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("SSR"));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTGlobal>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      reject(new Error("YouTube IFrame API load timeout"));
    }, 4500);

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      prevCallback?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error("YT.Player unavailable"));
      }
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error("YouTube IFrame API script failed"));
      };
      document.head.appendChild(script);
    }
  }).catch((err) => {
    ytApiPromise = null;
    throw err;
  });

  return ytApiPromise;
}

interface RoomYouTubeAudioProps {
  videoId: string;
  title: string;
  paused: boolean;
  /** Shows a sleek visible mini-player (crucial on iOS Safari / mobile browsers so media isn't blocked) */
  showMiniPlayer: boolean;
  onSyncPaused?: (nextPaused: boolean) => void;
}

/**
 * Cross-Browser YouTube Audio Controller (Chrome, Safari, iPhone, Android, Firefox, Edge).
 * - Uses official YouTube IFrame API (`YT.Player`) for true Pause / Resume at exact timestamp!
 * - Always passes `playsinline=1` so iOS Safari never hijacks into fullscreen QuickTime.
 * - Falls back gracefully to a controlled `<iframe>` if third-party API script is blocked,
 *   guaranteeing Pause ALWAYS silences audio cleanly.
 */
export const RoomYouTubeAudio = ({
  videoId,
  title,
  paused,
  showMiniPlayer,
  onSyncPaused,
}: RoomYouTubeAudioProps) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const readyRef = useRef(false);
  const pausedRef = useRef(paused);
  const lastPropChangeAtRef = useRef(0);
  const onSyncPausedRef = useRef(onSyncPaused);
  const [fallbackMode, setFallbackMode] = useState(false);

  pausedRef.current = paused;
  onSyncPausedRef.current = onSyncPaused;

  // Initialize / recreate YT.Player when track changes
  useEffect(() => {
    let cancelled = false;
    readyRef.current = false;
    setFallbackMode(false);

    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = "";

    const mountNode = document.createElement("div");
    mountNode.className = "w-full h-full";
    host.appendChild(mountNode);

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled || !hostRef.current) return;

        const player = new YT.Player(mountNode, {
          videoId,
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: pausedRef.current ? 0 : 1,
            playsinline: 1,
            rel: 0,
            loop: 1,
            playlist: videoId,
            modestbranding: 1,
            controls: 1,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (cancelled) return;
              readyRef.current = true;
              if (pausedRef.current) {
                player.pauseVideo();
              } else {
                player.playVideo();
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const sincePropChange = performance.now() - lastPropChangeAtRef.current;
              // 1 = PLAYING, 2 = PAUSED
              if (ev.data === 1 && pausedRef.current) {
                if (sincePropChange < 1600) {
                  // Enforce recent Pause click if player finished buffering right after pause
                  try {
                    player.pauseVideo();
                  } catch {
                    // Ignore
                  }
                } else {
                  // User tapped Play directly inside the YouTube mini-player
                  onSyncPausedRef.current?.(false);
                }
              } else if (ev.data === 2 && !pausedRef.current && sincePropChange >= 1200) {
                // User tapped Pause directly inside the YouTube mini-player
                onSyncPausedRef.current?.(true);
              }
            },
          },
        });

        playerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) {
          setFallbackMode(true);
        }
      });

    return () => {
      cancelled = true;
      readyRef.current = false;
      if (playerRef.current) {
        try {
          playerRef.current.stopVideo();
          playerRef.current.destroy();
        } catch {
          // Ignore teardown errors
        }
        playerRef.current = null;
      }
      host.innerHTML = "";
    };
  }, [videoId]);

  // Synchronize Pause / Resume smoothly without resetting timestamp!
  useEffect(() => {
    lastPropChangeAtRef.current = performance.now();
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    try {
      if (paused) {
        player.pauseVideo();
      } else {
        player.playVideo();
      }
    } catch {
      // Ignore transient state errors
    }
  }, [paused]);

  const wrapperClass = showMiniPlayer
    ? "w-[184px] h-[104px] rounded-xl overflow-hidden border border-white/15 bg-black shadow-2xl mb-1.5"
    : "fixed -left-[9999px] -top-[9999px] w-[200px] h-[112px] opacity-0 pointer-events-none";

  if (fallbackMode) {
    // Guaranteed silence on Pause if YouTube IFrame API script was blocked by an adblocker
    if (paused) return null;
    return (
      <div className={wrapperClass}>
        <iframe
          key={videoId}
          title={`Playing ${title}`}
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&loop=1&playlist=${videoId}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full border-0"
        />
      </div>
    );
  }

  return <div ref={hostRef} className={wrapperClass} aria-label={`YouTube audio: ${title}`} />;
};
