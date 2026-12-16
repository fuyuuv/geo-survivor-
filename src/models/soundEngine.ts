// ============================================================================
// Procedural Web Audio API Sound Engine (Pure Model Utility - No React)
// ============================================================================

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastPlayed: Record<string, number> = {};

  public get isMuted(): boolean {
    return this.muted;
  }

  public setMuted(value: boolean): void {
    this.muted = value;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public unlock(): void {
    this.ensureContext();
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") {
      return null;
    }

    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ??
        (window as WindowWithWebkitAudio).webkitAudioContext;
      if (!AudioCtor) {
        return null;
      }
      try {
        this.ctx = new AudioCtor();
      } catch {
        return null;
      }
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {
        // Ignore autoplay policy rejection until next gesture
      });
    }

    return this.ctx;
  }

  private shouldThrottle(key: string, minIntervalMs: number): boolean {
    const now = performance.now();
    const prev = this.lastPlayed[key] ?? 0;
    if (now - prev < minIntervalMs) {
      return true;
    }
    this.lastPlayed[key] = now;
    return false;
  }

  private playTone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    durationSec: number,
    volume: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFreq),
      now + durationSec
    );

    const safeVolume = Math.max(0.0001, Math.min(0.12, volume));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(safeVolume, now + Math.min(0.012, durationSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.015);
  }

  public playShoot(): void {
    if (this.shouldThrottle("shoot", 55)) return;
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone("triangle", 640 * jitter, 290 * jitter, 0.06, 0.045);
  }

  public playHit(): void {
    if (this.shouldThrottle("hit", 42)) return;
    const jitter = 0.92 + Math.random() * 0.16;
    this.playTone("sine", 210 * jitter, 90 * jitter, 0.048, 0.05);
  }

  public playPickupXp(): void {
    if (this.shouldThrottle("xp", 48)) return;
    const pitch = 720 + Math.random() * 140;
    this.playTone("sine", pitch, pitch * 1.28, 0.065, 0.045);
  }

  public playPickupGold(): void {
    if (this.shouldThrottle("gold", 65)) return;
    this.playTone("triangle", 880, 1046, 0.07, 0.06, 0);
    this.playTone("sine", 1318, 1568, 0.095, 0.055, 0.055);
  }

  public playLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone("triangle", freq, freq * 1.02, 0.16, 0.075, idx * 0.065);
    });
  }

  public playNova(): void {
    if (this.shouldThrottle("nova", 180)) return;
    this.playTone("triangle", 250, 58, 0.28, 0.09, 0);
    this.playTone("sine", 520, 140, 0.22, 0.055, 0.02);
  }

  public playBossSpawn(): void {
    this.playTone("sawtooth", 115, 78, 0.52, 0.075, 0);
    this.playTone("triangle", 172, 110, 0.56, 0.085, 0.08);
    this.playTone("sine", 86, 54, 0.65, 0.095, 0.16);
  }

  public playHurt(): void {
    if (this.shouldThrottle("hurt", 120)) return;
    this.playTone("sawtooth", 175, 62, 0.13, 0.08, 0);
    this.playTone("triangle", 110, 48, 0.15, 0.07, 0.02);
  }

  public playGameOver(): void {
    this.playTone("triangle", 392, 349.23, 0.22, 0.08, 0);
    this.playTone("triangle", 311.13, 277.18, 0.24, 0.08, 0.2);
    this.playTone("sine", 246.94, 164.81, 0.48, 0.085, 0.42);
  }

  public dispose(): void {
    if (this.ctx && this.ctx.state !== "closed") {
      void this.ctx.close().catch(() => {
        // Ignore close errors
      });
    }
    this.ctx = null;
  }
}
