export class Synth {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = false;
  volume = 0.35;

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
    gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.015);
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
}
