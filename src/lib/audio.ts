"use client";

/**
 * Synthesized dreamy music-box audio engine using Web Audio API.
 * Zero external audio assets so static exports on Vercel & GitHub Pages never 404.
 */
class HolidayAudioEngine {
  private ctx: AudioContext | null = null;
  private isPlayingMusic = false;
  private wantsMusic = false;
  private timerId: number | null = null;
  private stepIndex = 0;
  private sfxEnabled = true;
  private unlockListenersAttached = false;

  // Gentle music-box arrangement of "We Wish You a Merry Christmas"
  private readonly melody: Array<{ note: number; beats: number; harmony?: number }> = [
    { note: 392.0, beats: 1, harmony: 246.94 }, // G4
    { note: 523.25, beats: 1, harmony: 329.63 }, // C5
    { note: 523.25, beats: 0.5 }, // C5
    { note: 587.33, beats: 0.5 }, // D5
    { note: 523.25, beats: 0.5 }, // C5
    { note: 493.88, beats: 0.5 }, // B4
    { note: 440.0, beats: 1, harmony: 261.63 }, // A4
    { note: 440.0, beats: 1 }, // A4

    { note: 440.0, beats: 1, harmony: 293.66 }, // A4
    { note: 587.33, beats: 1, harmony: 349.23 }, // D5
    { note: 587.33, beats: 0.5 }, // D5
    { note: 659.25, beats: 0.5 }, // E5
    { note: 587.33, beats: 0.5 }, // D5
    { note: 523.25, beats: 0.5 }, // C5
    { note: 493.88, beats: 1, harmony: 293.66 }, // B4
    { note: 392.0, beats: 1 }, // G4

    { note: 392.0, beats: 1, harmony: 246.94 }, // G4
    { note: 659.25, beats: 1, harmony: 329.63 }, // E5
    { note: 659.25, beats: 0.5 }, // E5
    { note: 698.46, beats: 0.5 }, // F5
    { note: 659.25, beats: 0.5 }, // E5
    { note: 587.33, beats: 0.5 }, // D5
    { note: 523.25, beats: 1, harmony: 329.63 }, // C5
    { note: 440.0, beats: 1, harmony: 261.63 }, // A4

    { note: 392.0, beats: 0.5 }, // G4
    { note: 392.0, beats: 0.5 }, // G4
    { note: 440.0, beats: 1, harmony: 261.63 }, // A4
    { note: 587.33, beats: 1, harmony: 293.66 }, // D5
    { note: 493.88, beats: 1, harmony: 246.94 }, // B4
    { note: 523.25, beats: 2.5, harmony: 329.63 }, // C5
    { note: 0, beats: 0.5 },
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private handleFirstGesture = () => {
    this.removeUnlockListeners();
    if (!this.wantsMusic) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    ctx
      .resume()
      .then(() => {
        if (this.wantsMusic && !this.isPlayingMusic) {
          this.isPlayingMusic = true;
          this.scheduleNextNote();
        }
      })
      .catch(() => {});
  };

  private attachUnlockListeners() {
    if (typeof window === "undefined" || this.unlockListenersAttached) return;
    this.unlockListenersAttached = true;
    window.addEventListener("pointerdown", this.handleFirstGesture, { capture: true });
    window.addEventListener("keydown", this.handleFirstGesture, { capture: true });
  }

  private removeUnlockListeners() {
    if (typeof window === "undefined" || !this.unlockListenersAttached) return;
    this.unlockListenersAttached = false;
    window.removeEventListener("pointerdown", this.handleFirstGesture, { capture: true });
    window.removeEventListener("keydown", this.handleFirstGesture, { capture: true });
  }

  private playCelestaTone(freq: number, volume = 0.08, duration = 1.4, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx || freq <= 0) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime + delay;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(volume * 0.22, now + 0.01);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.45);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  /**
   * Starts music immediately if browser autoplay permits, or seamlessly on the
   * very first pointer/keyboard interaction if suspended by autoplay policy.
   */
  public startMusic() {
    this.wantsMusic = true;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const beginLoop = () => {
      if (!this.wantsMusic || this.isPlayingMusic) return;
      this.isPlayingMusic = true;
      this.scheduleNextNote();
    };

    if (ctx.state === "running") {
      beginLoop();
    } else {
      this.attachUnlockListeners();
      ctx
        .resume()
        .then(() => {
          if (ctx.state === "running") {
            this.removeUnlockListeners();
            beginLoop();
          }
        })
        .catch(() => {
          // Stay armed on first-gesture listener
        });
    }
  }

  public stopMusic() {
    this.wantsMusic = false;
    this.isPlayingMusic = false;
    this.removeUnlockListeners();
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public toggleMusic(): boolean {
    if (this.wantsMusic) {
      this.stopMusic();
      return false;
    }
    this.startMusic();
    return true;
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
  }

  private scheduleNextNote() {
    if (!this.isPlayingMusic || !this.wantsMusic) return;
    const step = this.melody[this.stepIndex % this.melody.length];
    this.stepIndex = (this.stepIndex + 1) % this.melody.length;

    const beatMs = 460;
    if (step.note > 0) {
      this.playCelestaTone(step.note, 0.06, 1.35);
      if (step.harmony) {
        this.playCelestaTone(step.harmony, 0.032, 1.8, 0.02);
      }
    }

    this.timerId = window.setTimeout(() => {
      this.scheduleNextNote();
    }, step.beats * beatMs);
  }

  public playOrnamentChime() {
    if (!this.sfxEnabled) return;
    const notes = [659.25, 783.99, 987.77, 1046.5, 1174.66, 1318.51];
    const base = notes[Math.floor(Math.random() * notes.length)];
    this.playCelestaTone(base, 0.09, 0.9, 0);
    this.playCelestaTone(base * 1.5, 0.05, 0.7, 0.06);
  }

  public playSnowmanPoke() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.22);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);

    this.playCelestaTone(1046.5, 0.055, 0.55, 0.08);
    this.playCelestaTone(1318.51, 0.045, 0.5, 0.14);
  }

  public playGiftOpen() {
    if (!this.sfxEnabled) return;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((n, idx) => {
      this.playCelestaTone(n, 0.07, 1.35, idx * 0.055);
    });
  }

  public playStarCascade() {
    if (!this.sfxEnabled) return;
    const arpeggio = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
    arpeggio.forEach((n, idx) => {
      this.playCelestaTone(n, 0.065, 1.5, idx * 0.05);
    });
  }

  public playLightToggle() {
    if (!this.sfxEnabled) return;
    this.playCelestaTone(880, 0.06, 0.6, 0);
    this.playCelestaTone(1174.66, 0.05, 0.7, 0.05);
  }
}

export const holidayAudio = new HolidayAudioEngine();
