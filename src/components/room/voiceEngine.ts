export type VoiceMood = "normal" | "sleepy" | "angry" | "happy";

interface SpeakCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
}

/**
 * Studio Neural Male Voice Engine + Broadcast Clarity Vocal EQ + Real-Time Lip-Sync + Lofi Synth.
 *
 * - Plays pre-synthesized 96kbps HD Microsoft Neural male audio (`id-ID-ArdiNeural` at native +0Hz
 *   for Indonesian, `en-US-AndrewMultilingualNeural` for English).
 * - Routes speech through a clean Web Audio broadcast vocal chain (155Hz High-Pass + -5.5dB Low-Shelf
 *   de-mud + +3.2dB 3.2kHz vocal presence + soft DynamicsCompressor) to eliminate boomy bass and deliver
 *   crisp, youthful, studio-clear speech on every browser & device.
 */
class AgungVoiceEngine {
  private muted = false;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private analyserData: Uint8Array<ArrayBuffer> | null = null;
  private vocalChainInput: AudioNode | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private readonly maxCachedBuffers = 20;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private activeToken = 0;
  private audioUnlocked = false;

  private lofiTimer: number | null = null;
  private lofiStep = 0;
  private lofiActive = false;
  private lofiPaused = false;
  private lofiBusGain: GainNode | null = null;

  constructor() {
    if (typeof window !== "undefined") {
      if ("speechSynthesis" in window) {
        const load = () => {
          this.cachedVoices = window.speechSynthesis.getVoices();
        };
        load();
        window.speechSynthesis.onvoiceschanged = load;
      }

      // Global first-gesture unlock so iOS Safari, iPadOS & Android Chrome unlock Web Audio synchronously
      const onFirstGesture = () => {
        this.unlock();
        if (this.audioUnlocked) {
          window.removeEventListener("touchstart", onFirstGesture, true);
          window.removeEventListener("pointerdown", onFirstGesture, true);
          window.removeEventListener("click", onFirstGesture, true);
          window.removeEventListener("keydown", onFirstGesture, true);
        }
      };
      window.addEventListener("touchstart", onFirstGesture, { passive: true, capture: true });
      window.addEventListener("pointerdown", onFirstGesture, { passive: true, capture: true });
      window.addEventListener("click", onFirstGesture, { passive: true, capture: true });
      window.addEventListener("keydown", onFirstGesture, { passive: true, capture: true });

      // Recover from iOS Safari "interrupted" AudioContext state when returning from lock screen / background tab
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && this.audioCtx && this.audioCtx.state !== "running") {
          this.audioCtx.resume().catch(() => {});
        }
      });
    }
  }

  /**
   * Synchronously unlocks Web Audio inside a direct user tap/click (mandatory on iOS Safari).
   */
  public unlock() {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state !== "running") {
        ctx.resume().catch(() => {});
      }
      if (!this.audioUnlocked) {
        const silent = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
        this.audioUnlocked = true;
      }
    } catch {
      // Ignore unlock errors on restricted contexts
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      if (!this.audioCtx) {
        this.audioCtx = new Ctx();
      }
      if (this.audioCtx.state !== "running") {
        this.audioCtx.resume().catch(() => {});
      }
      if (!this.vocalChainInput && this.audioCtx) {
        const ctx = this.audioCtx;

        // 1. High-pass filter cuts sub-bass rumble & chest boom below 155 Hz
        const highPass = ctx.createBiquadFilter();
        highPass.type = "highpass";
        highPass.frequency.value = 155;
        highPass.Q.value = 0.75;

        // 2. Low-shelf gentle de-mud (-5.5 dB at 250 Hz) removes heavy bassy tone
        const deMud = ctx.createBiquadFilter();
        deMud.type = "lowshelf";
        deMud.frequency.value = 250;
        deMud.gain.value = -5.5;

        // 3. Crisp broadcast presence boost (+3.2 dB at 3.2 kHz) for bright natural vocal clarity
        const presence = ctx.createBiquadFilter();
        presence.type = "peaking";
        presence.frequency.value = 3200;
        presence.Q.value = 1.1;
        presence.gain.value = 3.2;

        // 4. Soft studio dynamics compressor keeps speech level polished & even
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -18;
        compressor.knee.value = 16;
        compressor.ratio.value = 3;
        compressor.attack.value = 0.008;
        compressor.release.value = 0.14;

        // 5. Real-time lip-sync analyser & master vocal gain
        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 256;
        this.analyser.smoothingTimeConstant = 0.42;
        this.analyserData = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));

        const masterGain = ctx.createGain();
        masterGain.gain.value = 1.08;

        highPass.connect(deMud);
        deMud.connect(presence);
        presence.connect(compressor);
        compressor.connect(this.analyser);
        this.analyser.connect(masterGain);
        masterGain.connect(ctx.destination);

        this.vocalChainInput = highPass;
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  public getLiveVoiceLevel(): number {
    if (this.muted || !this.analyser || !this.analyserData || !this.activeSource) {
      return 0;
    }
    this.analyser.getByteTimeDomainData(this.analyserData);
    let sumSq = 0;
    for (let i = 0; i < this.analyserData.length; i++) {
      const v = (this.analyserData[i] - 128) / 128;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / this.analyserData.length);
    return Math.min(1, rms * 5.2);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopSpeech();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public stopSpeech() {
    this.activeToken += 1;

    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.activeSource = null;
    }

    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.onended = null;
        this.activeHtmlAudio.onerror = null;
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.src = "";
      } catch {
        // Ignore
      }
      this.activeHtmlAudio = null;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  private stripEmojis(text: string): string {
    return text
      .replace(/\p{Extended_Pictographic}/gu, "")
      .replace(/\uFE0F/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  private decodeAudioBuffer(ctx: AudioContext, arr: ArrayBuffer): Promise<AudioBuffer> {
    // Supports both modern Promise-based decodeAudioData & older iOS Safari callback signature
    return new Promise<AudioBuffer>((resolve, reject) => {
      try {
        const copy = arr.slice(0);
        const maybePromise = ctx.decodeAudioData(
          copy,
          (decoded) => resolve(decoded),
          (err) => reject(err ?? new Error("Audio decode failed"))
        );
        if (maybePromise && typeof maybePromise.then === "function") {
          maybePromise.then(resolve).catch(reject);
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  private async loadStudioClip(url: string, ctx: AudioContext): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(url);
    if (cached) {
      // Refresh LRU order
      this.bufferCache.delete(url);
      this.bufferCache.set(url, cached);
      return cached;
    }

    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      if (arr.byteLength < 256) return null;
      const decoded = await this.decodeAudioBuffer(ctx, arr);
      if (this.bufferCache.size >= this.maxCachedBuffers) {
        const oldestKey = this.bufferCache.keys().next().value;
        if (oldestKey) this.bufferCache.delete(oldestKey);
      }
      this.bufferCache.set(url, decoded);
      return decoded;
    } catch {
      return null;
    }
  }

  public speakClip(
    clipKey: string,
    rawText: string,
    mood: VoiceMood = "normal",
    callbacks?: SpeakCallbacks,
    lang: "id" | "en" = "id"
  ) {
    if (this.muted || typeof window === "undefined") {
      callbacks?.onEnd?.();
      return;
    }

    // Unlock synchronously inside user tap/click before async fetch (required on iOS Safari)
    this.unlock();
    this.stopSpeech();
    const token = this.activeToken;
    const base = import.meta.env.BASE_URL || "/";
    const normalizedBase = base.endsWith("/") ? base : `${base}/`;
    const clipUrl = `${normalizedBase}audio/voice/${lang}/${clipKey}.mp3?v=3`;

    void this.playStudioOrFallback(clipUrl, rawText, mood, lang, token, callbacks);
  }

  private async playStudioOrFallback(
    clipUrl: string,
    rawText: string,
    mood: VoiceMood,
    lang: "id" | "en",
    token: number,
    callbacks?: SpeakCallbacks
  ) {
    const ctx = this.getAudioContext();
    if (ctx && this.vocalChainInput) {
      const buffer = await this.loadStudioClip(clipUrl, ctx);
      if (token !== this.activeToken || this.muted) return;

      if (buffer) {
        try {
          if (ctx.state !== "running") {
            await ctx.resume();
          }
          if (token !== this.activeToken || this.muted) return;

          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.connect(this.vocalChainInput);

          this.activeSource = source;
          callbacks?.onStart?.();

          source.onended = () => {
            if (this.activeSource === source) {
              this.activeSource = null;
            }
            if (token === this.activeToken) {
              callbacks?.onEnd?.();
            }
          };

          source.start(0);
          return;
        } catch {
          // Fall through to HTML5 Audio element
        }
      }
    }

    if (token !== this.activeToken || this.muted) return;

    try {
      const audio = new Audio(clipUrl);
      audio.volume = 0.92;
      audio.preload = "auto";
      audio.setAttribute("playsinline", "true");
      this.activeHtmlAudio = audio;

      await new Promise<void>((resolve, reject) => {
        audio.onplay = () => {
          if (token === this.activeToken) callbacks?.onStart?.();
        };
        audio.onended = () => {
          if (this.activeHtmlAudio === audio) this.activeHtmlAudio = null;
          if (token === this.activeToken) callbacks?.onEnd?.();
          resolve();
        };
        audio.onerror = () => {
          if (this.activeHtmlAudio === audio) this.activeHtmlAudio = null;
          reject(new Error("Audio clip failed"));
        };
        audio.play().catch(reject);
      });
      return;
    } catch {
      // Fall through to native male Web Speech fallback
    }

    if (token !== this.activeToken || this.muted) return;
    this.speakNativeMaleFallback(rawText, mood, lang, callbacks);
  }

  private pickVerifiedMaleVoice(lang: "id" | "en"): SpeechSynthesisVoice | null {
    const voices =
      this.cachedVoices.length > 0
        ? this.cachedVoices
        : typeof window !== "undefined" && "speechSynthesis" in window
        ? window.speechSynthesis.getVoices()
        : [];

    const maleRegex =
      /\b(ardi|andika|budi|dimas|male|pria|osman|andrew|guy|brian|david|daniel|mark|christopher|ryan)\b/i;
    const femaleRegex =
      /\b(gadis|damayanti|siti|putri|female|woman|zira|aria|jenny|yasmin|samantha|google bahasa indonesia)\b/i;

    const targetPrefix = lang === "en" ? "en" : "id";
    const exactMale = voices.find(
      (v) =>
        v.lang.toLowerCase().startsWith(targetPrefix) &&
        maleRegex.test(v.name) &&
        !femaleRegex.test(v.name)
    );
    if (exactMale) return exactMale;

    const anyMale = voices.find((v) => maleRegex.test(v.name) && !femaleRegex.test(v.name));
    return anyMale ?? null;
  }

  private speakNativeMaleFallback(
    rawText: string,
    mood: VoiceMood,
    lang: "id" | "en",
    callbacks?: SpeakCallbacks
  ) {
    const clean = this.stripEmojis(rawText);
    if (!clean) {
      callbacks?.onEnd?.();
      return;
    }

    if ("speechSynthesis" in window) {
      const maleVoice = this.pickVerifiedMaleVoice(lang);
      if (maleVoice) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(clean);
          utter.voice = maleVoice;
          utter.lang = maleVoice.lang || (lang === "en" ? "en-US" : "id-ID");
          utter.rate = mood === "sleepy" ? 0.94 : 1.02;
          utter.pitch = 1.02;
          utter.volume = 0.9;
          utter.onstart = () => callbacks?.onStart?.();
          utter.onend = () => callbacks?.onEnd?.();
          utter.onerror = () => callbacks?.onEnd?.();
          window.speechSynthesis.speak(utter);
          return;
        } catch {
          // Ignore
        }
      }
    }

    callbacks?.onStart?.();
    window.setTimeout(() => callbacks?.onEnd?.(), 1600);
  }

  public playNotificationPing() {
    if (this.muted) return;
    this.unlock();
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const t0 = now + idx * 0.085;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.065, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  public playSwitchClick() {
    if (this.muted) return;
    this.unlock();
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.035);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  /**
   * Realistic metallic door handle latch click + soft wooden door thump sound effect.
   */
  public playDoorLatch(opening: boolean) {
    if (this.muted) return;
    this.unlock();
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Metallic handle click
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = "triangle";
    click.frequency.setValueAtTime(opening ? 920 : 540, now);
    click.frequency.exponentialRampToValueAtTime(220, now + 0.045);
    clickGain.gain.setValueAtTime(0.075, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    click.connect(clickGain);
    clickGain.connect(ctx.destination);
    click.start(now);
    click.stop(now + 0.06);

    // Subtle wooden door body resonance
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = "sine";
    const t2 = now + (opening ? 0.07 : 0.05);
    thud.frequency.setValueAtTime(opening ? 140 : 105, t2);
    thud.frequency.exponentialRampToValueAtTime(52, t2 + 0.14);
    thudGain.gain.setValueAtTime(0.09, t2);
    thudGain.gain.exponentialRampToValueAtTime(0.001, t2 + 0.16);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(t2);
    thud.stop(t2 + 0.17);
  }

  public toggleRoomLofi(): boolean {
    if (this.lofiActive) {
      this.stopRoomLofi();
      return false;
    }

    this.unlock();
    const ctx = this.getAudioContext();
    if (!ctx) return false;

    if (!this.lofiBusGain) {
      this.lofiBusGain = ctx.createGain();
      this.lofiBusGain.gain.value = 1;
      this.lofiBusGain.connect(ctx.destination);
    } else {
      this.lofiBusGain.gain.cancelScheduledValues(ctx.currentTime);
      this.lofiBusGain.gain.setValueAtTime(1, ctx.currentTime);
    }
    this.lofiPaused = false;

    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 349.23],
    ];

    const playChord = (notes: number[]) => {
      if (!this.lofiActive || this.lofiPaused || !this.lofiBusGain) return;
      const now = ctx.currentTime;
      const master = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(980, now);

      master.gain.setValueAtTime(0.001, now);
      master.gain.exponentialRampToValueAtTime(0.045, now + 0.22);
      master.gain.exponentialRampToValueAtTime(0.001, now + 2.55);

      filter.connect(master);
      master.connect(this.lofiBusGain);

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = i % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((i - 1.5) * 4, now);
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + 2.6);
      });
    };

    this.lofiStep = 0;
    this.lofiActive = true;
    playChord(chords[0]);
    this.lofiStep = 1;

    this.lofiTimer = window.setInterval(() => {
      if (!this.lofiActive || this.lofiPaused) return;
      playChord(chords[this.lofiStep % chords.length]);
      this.lofiStep += 1;
    }, 2600);

    return true;
  }

  public setRoomLofiPaused(paused: boolean) {
    if (!this.lofiActive) return;
    this.lofiPaused = paused;
    const ctx = this.audioCtx;
    if (ctx && this.lofiBusGain) {
      const now = ctx.currentTime;
      this.lofiBusGain.gain.cancelScheduledValues(now);
      this.lofiBusGain.gain.setTargetAtTime(paused ? 0 : 1, now, 0.04);
    }
  }

  public stopRoomLofi() {
    this.lofiActive = false;
    this.lofiPaused = false;
    if (this.lofiTimer !== null) {
      window.clearInterval(this.lofiTimer);
      this.lofiTimer = null;
    }
    if (this.audioCtx && this.lofiBusGain) {
      const now = this.audioCtx.currentTime;
      this.lofiBusGain.gain.cancelScheduledValues(now);
      this.lofiBusGain.gain.setTargetAtTime(0, now, 0.03);
    }
  }
}

export const agungVoice = new AgungVoiceEngine();
