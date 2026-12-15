import { SimEvent } from './rules';
import { WeaponId } from './types';

class GameAudioManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.65;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        this.ctx = new Ctx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
  }

  public getVolume(): number {
    return this.volume;
  }

  public playEvents(events: SimEvent[]): void {
    if (this.muted || this.volume <= 0.01 || events.length === 0) return;
    for (const ev of events) {
      switch (ev.type) {
        case 'shoot':
          this.playShoot(ev.weaponId);
          break;
        case 'jump':
          this.playTone(210, 440, 0.1, 'triangle', 0.22);
          break;
        case 'land':
          this.playNoise(0.05, 180, 0.16);
          break;
        case 'grenade_throw':
          this.playTone(340, 180, 0.12, 'sine', 0.22);
          break;
        case 'explosion':
          this.playNoise(ev.heavy ? 0.36 : 0.22, ev.heavy ? 110 : 190, ev.heavy ? 0.45 : 0.32);
          this.playTone(110, 38, ev.heavy ? 0.34 : 0.2, 'sawtooth', 0.28);
          break;
        case 'enemy_hit':
          this.playTone(ev.heavy ? 160 : 280, 95, 0.07, 'square', 0.16);
          break;
        case 'enemy_kill':
          this.playNoise(ev.isBoss ? 0.45 : 0.14, 240, ev.isBoss ? 0.42 : 0.24);
          this.playTone(ev.isBoss ? 140 : 260, 62, 0.18, 'sawtooth', 0.24);
          break;
        case 'hero_hurt':
          this.playTone(185, 72, 0.16, 'sawtooth', 0.34);
          break;
        case 'pickup':
          this.playTone(520, 880, 0.12, 'triangle', 0.24);
          break;
        case 'rescue':
          this.playChime([523, 659, 784, 1046], 0.08);
          break;
        case 'telegraph':
          this.playTone(420, 620, 0.14, 'sawtooth', 0.18);
          break;
        case 'victory':
          this.playChime([523, 659, 784, 1046, 1318], 0.11);
          break;
        case 'defeat':
          this.playChime([392, 349, 311, 261], 0.14);
          break;
      }
    }
  }

  private jitter(): number {
    return 0.93 + Math.random() * 0.14;
  }

  private playShoot(weaponId: WeaponId): void {
    const j = this.jitter();
    if (weaponId === 'pistol') {
      this.playNoise(0.06, 850 * j, 0.24);
      this.playTone(320 * j, 120, 0.06, 'triangle', 0.2);
    } else if (weaponId === 'rifle') {
      this.playNoise(0.08, 650 * j, 0.28);
      this.playTone(250 * j, 85, 0.075, 'sawtooth', 0.2);
    } else if (weaponId === 'shotgun') {
      this.playNoise(0.16, 320 * j, 0.38);
      this.playTone(165 * j, 55, 0.14, 'sawtooth', 0.28);
    } else if (weaponId === 'mg') {
      this.playNoise(0.055, 520 * j, 0.22);
      this.playTone(210 * j, 90, 0.055, 'square', 0.16);
    } else {
      this.playNoise(0.24, 240 * j, 0.34);
      this.playTone(180 * j, 70, 0.22, 'sawtooth', 0.26);
    }
  }

  private playTone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainLevel: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);
    gain.gain.setValueAtTime(gainLevel * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  private playNoise(duration: number, filterFreq: number, gainLevel: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(gainLevel * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  private playChime(freqs: number[], step: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    freqs.forEach((f, idx) => {
      const now = ctx.currentTime + idx * step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.2 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + step * 1.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + step * 1.6);
    });
  }
}

export const audioManager = new GameAudioManager();
