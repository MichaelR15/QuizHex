// Procedural Web Audio SFX — zero external audio files, instant tactile game-show feedback.
class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensure(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, dur = 0.12, type: OscillatorType = 'triangle', gain = 0.14, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  click() {
    this.tone(520, 0.06, 'sine', 0.08);
  }

  vote() {
    this.tone(440, 0.08, 'triangle', 0.11, 0);
    this.tone(660, 0.11, 'triangle', 0.12, 0.05);
  }

  rouletteTick(step = 0) {
    this.tone(360 + (step % 6) * 55, 0.05, 'square', 0.06);
  }

  winnerFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.22, 'triangle', 0.14, i * 0.09));
  }

  lockIn() {
    this.tone(392, 0.07, 'sine', 0.1);
  }

  correct(streak = 1) {
    const boost = Math.min(streak, 6) * 35;
    this.tone(523 + boost, 0.1, 'triangle', 0.14, 0);
    this.tone(659 + boost, 0.14, 'triangle', 0.16, 0.08);
    if (streak >= 3) this.tone(880 + boost, 0.18, 'sine', 0.14, 0.16);
  }

  wrong() {
    this.tone(240, 0.16, 'sawtooth', 0.09, 0);
    this.tone(185, 0.22, 'sawtooth', 0.09, 0.12);
  }

  tickUrgent() {
    this.tone(880, 0.045, 'square', 0.05);
  }

  emote() {
    this.tone(620, 0.07, 'sine', 0.09, 0);
    this.tone(840, 0.09, 'sine', 0.09, 0.04);
  }

  capture() {
    this.tone(330, 0.09, 'triangle', 0.13, 0);
    this.tone(494, 0.11, 'triangle', 0.13, 0.06);
    this.tone(659, 0.18, 'triangle', 0.15, 0.12);
  }

  launch() {
    this.tone(440, 0.09, 'triangle', 0.12, 0);
    this.tone(587.33, 0.11, 'triangle', 0.13, 0.06);
    this.tone(783.99, 0.16, 'triangle', 0.14, 0.12);
  }

  fanfare() {
    this.winnerFanfare();
  }

  tick(step = 0) {
    this.rouletteTick(step);
  }

  coin() {
    this.tone(987.77, 0.08, 'sine', 0.12, 0);
    this.tone(1318.51, 0.18, 'sine', 0.14, 0.07);
  }
}

export const sfx = new SoundEngine();
