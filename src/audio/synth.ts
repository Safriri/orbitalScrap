export class Synth {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = false;
  volume = 0.35;
  musicVolume = 0.5;
  ambienceVolume = 0.35;
  private musicTimer = 0;
  private musicBeat = 0;
  private musicSeed = 1;
  private musicScene = 'base';

  private getAudio(): AudioContext | null {
    if (this.muted || this.volume <= 0) return null;
    this.context ??= new AudioContext();
    this.master ??= this.context.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.context.destination);
    if (this.context.state === 'suspended') void this.context.resume();
    return this.context;
  }

  tone(
    frequency: number,
    duration: number,
    type: OscillatorType = 'sine',
    endFrequency = frequency,
    level = 0.22,
  ): void {
    const ctx = this.getAudio();
    if (!ctx || !this.master) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(30, endFrequency),
      ctx.currentTime + duration,
    );
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, level), ctx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  impact(critical = false): void {
    this.tone(critical ? 620 : 240, 0.12, critical ? 'triangle' : 'sine', critical ? 980 : 90);
  }
  pickup(): void {
    this.tone(780, 0.13, 'sine', 1120);
  }
  break(): void {
    this.tone(190, 0.24, 'triangle', 65);
  }
  buy(): void {
    this.tone(520, 0.16, 'triangle', 850);
  }

  startMusic(scene: 'base' | 'graveyard' | 'wreckfield' | 'frostbelt' | 'boss', lunarDay = 1): void {
    this.musicScene = scene;
    this.musicSeed = Math.max(1, lunarDay | 0);
    if (this.musicTimer) return;
    this.musicBeat = 0;
    const bpm = scene === 'frostbelt' ? 64 : scene === 'wreckfield' ? 68 : scene === 'graveyard' ? 72 : 68;
    this.musicTimer = window.setInterval(() => {
      if (document.hidden || this.muted) return;
      const progression = scene === 'frostbelt' ? [293.66, 369.99, 440, 554.37] : scene === 'wreckfield' || scene === 'boss' ? [220, 261.63, 329.63, 392] : [261.63, 329.63, 392, 493.88];
      const root = progression[(this.musicBeat + this.musicSeed) % progression.length]!;
      const gain = Math.max(0, Math.min(1, this.musicVolume));
      this.tone(root, 1.15, 'sine', root * 1.005, gain * (scene === 'base' ? 0.055 : 0.075));
      if (this.musicBeat % 2 === 0) this.tone(root * 1.5, 0.8, 'triangle', root * 1.5, gain * 0.035);
      if (this.musicBeat % 4 === 0) this.tone(root * 2, 0.38, 'sine', root * 2.01, gain * 0.025);
      if (this.musicBeat % 4 === 0 && scene === 'base' && this.ambienceVolume > 0) this.tone(74, 2.2, 'sine', 72, this.ambienceVolume * 0.035);
      this.musicBeat += 1;
    }, 60_000 / bpm);
  }

  stopMusic(): void {
    window.clearInterval(this.musicTimer);
    this.musicTimer = 0;
  }

  setScene(scene: 'base' | 'graveyard' | 'wreckfield' | 'frostbelt' | 'boss', lunarDay = 1): void {
    if (scene === this.musicScene && this.musicTimer) return;
    this.stopMusic();
    this.startMusic(scene, lunarDay);
  }
}
