class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.08,
    delay: number = 0,
    freqEnd?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playEat(comboCount = 0) {
    const base = 440 + Math.min(comboCount, 12) * 18;
    this.playTone(base, 0.08, 'triangle', 0.09, 0, base * 1.35);
    this.playTone(base * 1.5, 0.1, 'sine', 0.06, 0.04);
  }

  public playBonusEat() {
    this.playTone(587.33, 0.09, 'triangle', 0.09, 0);
    this.playTone(783.99, 0.09, 'triangle', 0.09, 0.06);
    this.playTone(1046.5, 0.16, 'sine', 0.1, 0.12);
  }

  public playTurn() {
    this.playTone(190, 0.025, 'sine', 0.025);
  }

  public playPause(paused: boolean) {
    if (paused) {
      this.playTone(360, 0.07, 'sine', 0.05, 0, 260);
    } else {
      this.playTone(280, 0.07, 'sine', 0.05, 0, 420);
    }
  }

  public playGameOver(isNewRecord: boolean) {
    if (isNewRecord) {
      this.playTone(523.25, 0.12, 'triangle', 0.08, 0);
      this.playTone(659.25, 0.12, 'triangle', 0.08, 0.1);
      this.playTone(783.99, 0.22, 'sine', 0.09, 0.2);
    } else {
      this.playTone(240, 0.14, 'sawtooth', 0.05, 0, 140);
      this.playTone(165, 0.24, 'triangle', 0.06, 0.1, 95);
    }
  }
}

export const soundEngine = new SoundEngine();
