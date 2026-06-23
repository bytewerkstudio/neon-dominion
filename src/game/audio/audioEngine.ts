import type { SaveSettings } from "../save/saveGame";

export class AudioEngine {
  private context: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientOscillator: OscillatorNode | null = null;
  private settings: SaveSettings;

  constructor(settings: SaveSettings) {
    this.settings = settings;
  }

  updateSettings(settings: SaveSettings): void {
    this.settings = settings;
    if (this.musicGain) {
      this.musicGain.gain.value = settings.musicVolume * 0.09;
    }
    if (this.sfxGain) {
      this.sfxGain.gain.value = settings.sfxVolume * 0.25;
    }
  }

  startAmbient(): void {
    if (this.settings.musicVolume <= 0 || this.ambientOscillator) {
      return;
    }

    const context = this.ensureContext();
    const oscillator = context.createOscillator();
    oscillator.type = "sine";
    oscillator.frequency.value = 72;
    oscillator.connect(this.getMusicGain(context));
    oscillator.start();
    this.ambientOscillator = oscillator;
  }

  stopAmbient(): void {
    this.ambientOscillator?.stop();
    this.ambientOscillator = null;
  }

  playClick(): void {
    this.playTone(320, 0.035, "square");
  }

  playDispatch(): void {
    this.playTone(620, 0.055, "triangle");
  }

  playCapture(): void {
    this.playTone(880, 0.12, "sine");
  }

  private playTone(frequency: number, duration: number, type: OscillatorType): void {
    if (this.settings.sfxVolume <= 0) {
      return;
    }

    const context = this.ensureContext();
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(0.0001, context.currentTime);
    envelope.gain.exponentialRampToValueAtTime(0.35, context.currentTime + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    oscillator.connect(envelope);
    envelope.connect(this.getSfxGain(context));
    oscillator.start();
    oscillator.stop(context.currentTime + duration + 0.02);
  }

  private ensureContext(): AudioContext {
    if (!this.context) {
      this.context = new AudioContext();
    }
    return this.context;
  }

  private getMusicGain(context: AudioContext): GainNode {
    if (!this.musicGain) {
      this.musicGain = context.createGain();
      this.musicGain.gain.value = this.settings.musicVolume * 0.09;
      this.musicGain.connect(context.destination);
    }
    return this.musicGain;
  }

  private getSfxGain(context: AudioContext): GainNode {
    if (!this.sfxGain) {
      this.sfxGain = context.createGain();
      this.sfxGain.gain.value = this.settings.sfxVolume * 0.25;
      this.sfxGain.connect(context.destination);
    }
    return this.sfxGain;
  }
}
