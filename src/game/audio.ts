import type { WeaponCategory } from './types';

export class TacticalAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private masterVolume = 0.8;
  private sfxVolume = 0.9;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume * this.sfxVolume;
      this.masterGain.connect(this.ctx.destination);
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setVolumes(master: number, sfx: number): void {
    this.masterVolume = master;
    this.sfxVolume = sfx;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, master * sfx), this.ctx.currentTime, 0.03);
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 1.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  private get output(): AudioNode | null {
    return this.masterGain ?? this.ctx?.destination ?? null;
  }

  public playGunshot(category: WeaponCategory, suppressed: boolean, weaponId: string, timeScale = 1): void {
    this.unlock();
    if (!this.ctx || !this.noiseBuffer || !this.output) return;
    const now = this.ctx.currentTime;
    const slow = Math.max(0.35, Math.min(1.0, timeScale));

    // Noise burst (supersonic crack + muzzle blast)
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = (suppressed ? 1.15 : 0.9 + Math.random() * 0.2) * slow;

    const filter = this.ctx.createBiquadFilter();
    filter.type = suppressed ? 'bandpass' : 'lowpass';
    const baseFreq = suppressed
      ? 1450
      : category === 'shotgun'
        ? 980
        : category === 'sniper'
          ? 2400
          : category === 'smg'
            ? 2600
            : category === 'pistol'
              ? 2200
              : 1800;
    filter.frequency.setValueAtTime(baseFreq * slow, now);
    filter.frequency.exponentialRampToValueAtTime(suppressed ? 420 : 180, now + (category === 'sniper' ? 0.36 : 0.16) / slow);
    if (suppressed) filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    const peak = suppressed
      ? 0.28
      : category === 'shotgun'
        ? 0.72
        : category === 'sniper'
          ? 0.78
          : weaponId === 'deagle'
            ? 0.62
            : category === 'lmg'
              ? 0.56
              : 0.48;
    const decay = suppressed
      ? 0.085
      : category === 'sniper'
        ? 0.44
        : category === 'shotgun'
          ? 0.32
          : weaponId === 'ak47'
            ? 0.2
            : 0.15;
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + decay / slow);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.output);
    src.start(now);
    src.stop(now + (decay + 0.06) / slow);

    // Low-end punch oscillator (chamber thump)
    const osc = this.ctx.createOscillator();
    osc.type = suppressed ? 'sine' : 'triangle';
    const startHz =
      weaponId === 'awp'
        ? 165
        : category === 'shotgun'
          ? 140
          : weaponId === 'deagle'
            ? 190
            : weaponId === 'ak47'
              ? 155
              : category === 'smg'
                ? 210
                : 175;
    osc.frequency.setValueAtTime(startHz * slow, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + (suppressed ? 0.07 : 0.13) / slow);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(suppressed ? 0.22 : 0.5, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + (suppressed ? 0.08 : 0.15) / slow);
    osc.connect(oscGain);
    oscGain.connect(this.output);
    osc.start(now);
    osc.stop(now + 0.18 / slow);

    // Mechanical bolt snap for suppressed shots or heavy rifles
    if (suppressed || weaponId === 'ak47' || weaponId === 'deagle') {
      this.playMetalClick(now + 0.025 / slow, suppressed ? 0.16 : 0.12, suppressed ? 1850 : 1200);
    }

    // Room echo tail for unsuppressed high-power guns
    if (!suppressed && (category === 'sniper' || category === 'shotgun' || weaponId === 'ak47' || weaponId === 'deagle')) {
      const tail = this.ctx.createBufferSource();
      tail.buffer = this.noiseBuffer;
      const tailFilter = this.ctx.createBiquadFilter();
      tailFilter.type = 'lowpass';
      tailFilter.frequency.setValueAtTime(680, now + 0.05);
      tailFilter.frequency.exponentialRampToValueAtTime(160, now + 0.65 / slow);
      const tailGain = this.ctx.createGain();
      tailGain.gain.setValueAtTime(0.001, now);
      tailGain.gain.linearRampToValueAtTime(category === 'sniper' ? 0.2 : 0.11, now + 0.05);
      tailGain.gain.exponentialRampToValueAtTime(0.001, now + (category === 'sniper' ? 0.72 : 0.42) / slow);
      tail.connect(tailFilter);
      tailFilter.connect(tailGain);
      tailGain.connect(this.output);
      tail.start(now + 0.02);
      tail.stop(now + 0.8 / slow);
    }
  }

  public playMetalClick(atTime?: number, volume = 0.22, freq = 1400): void {
    if (!this.ctx || !this.output) return;
    const t = atTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 180, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.35, t + 0.035);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    osc.connect(g);
    g.connect(this.output);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  public playReloadStage(stage: 'magOut' | 'magIn' | 'boltBack' | 'boltForward' | 'pump', weaponCategory: WeaponCategory): void {
    this.unlock();
    if (!this.ctx || !this.noiseBuffer || !this.output) return;
    const now = this.ctx.currentTime;

    if (stage === 'magOut') {
      this.playMetalClick(now, 0.24, 980);
      this.playSlideNoise(now + 0.03, 0.12, 1600, 700, 0.12);
    } else if (stage === 'magIn') {
      this.playSlideNoise(now, 0.09, 900, 1800, 0.1);
      this.playMetalClick(now + 0.06, 0.32, weaponCategory === 'lmg' ? 540 : 820);
      this.playMetalClick(now + 0.095, 0.18, 1450);
    } else if (stage === 'boltBack') {
      this.playSlideNoise(now, 0.14, 1500, 2400, 0.16);
      this.playMetalClick(now + 0.02, 0.2, 1600);
    } else if (stage === 'boltForward') {
      this.playMetalClick(now, 0.34, 1250);
      this.playMetalClick(now + 0.03, 0.26, 720);
    } else if (stage === 'pump') {
      this.playSlideNoise(now, 0.11, 1400, 2100, 0.2);
      this.playMetalClick(now + 0.02, 0.22, 820);
      this.playSlideNoise(now + 0.16, 0.1, 1900, 1100, 0.18);
      this.playMetalClick(now + 0.22, 0.28, 680);
    }
  }

  private playSlideNoise(start: number, duration: number, startHz: number, endHz: number, vol: number): void {
    if (!this.ctx || !this.noiseBuffer || !this.output) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.4;
    filter.frequency.setValueAtTime(startHz, start);
    filter.frequency.linearRampToValueAtTime(endHz, start + duration);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, start);
    g.gain.linearRampToValueAtTime(vol, start + duration * 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, start + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.output);
    src.start(start);
    src.stop(start + duration + 0.02);
  }

  public playDryFire(): void {
    this.unlock();
    if (!this.ctx) return;
    this.playMetalClick(this.ctx.currentTime, 0.2, 2300);
  }

  public playFleshImpact(isHeadshot: boolean, heavy: boolean): void {
    this.unlock();
    if (!this.ctx || !this.noiseBuffer || !this.output) return;
    const now = this.ctx.currentTime;

    // Wet thump
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isHeadshot ? 190 : heavy ? 110 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.42 : 0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(this.output);
    osc.start(now);
    osc.stop(now + 0.13);

    // Splat / crunch noise
    this.playSlideNoise(now, isHeadshot ? 0.13 : 0.09, isHeadshot ? 2200 : 1100, 320, isHeadshot ? 0.34 : 0.2);
    if (isHeadshot) {
      this.playMetalClick(now + 0.01, 0.22, 1680);
    }
  }

  public playSteelPing(): void {
    this.unlock();
    if (!this.ctx || !this.output) return;
    const now = this.ctx.currentTime;
    const base = 1320 + Math.random() * 240;
    const freqs = [base, base * 1.49, base * 2.13];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.output) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.985, now + 0.45);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(idx === 0 ? 0.22 : 0.1 / idx, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (0.48 - idx * 0.08));
      osc.connect(g);
      g.connect(this.output);
      osc.start(now);
      osc.stop(now + 0.5);
    });
  }

  public playWallImpact(): void {
    this.unlock();
    if (!this.ctx || !this.output) return;
    const now = this.ctx.currentTime;
    this.playSlideNoise(now, 0.06, 1800, 400, 0.14);
    this.playMetalClick(now, 0.09, 900 + Math.random() * 400);
  }

  public playShellBounce(): void {
    if (!this.ctx || !this.output) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    const f = 3600 + Math.random() * 1100;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.85, now + 0.035);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(g);
    g.connect(this.output);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playBagZip(open: boolean): void {
    this.unlock();
    if (!this.ctx || !this.output) return;
    const now = this.ctx.currentTime;
    this.playSlideNoise(now, 0.18, open ? 800 : 2800, open ? 2900 : 750, 0.18);
  }

  public playFootstep(surface: 'concrete' | 'tile' | 'linoleum' | 'metal'): void {
    if (!this.ctx || !this.output) return;
    const now = this.ctx.currentTime;
    const hz = surface === 'metal' ? 1400 : surface === 'tile' ? 950 : surface === 'linoleum' ? 750 : 520;
    this.playSlideNoise(now, 0.055, hz, hz * 0.4, surface === 'metal' ? 0.09 : 0.055);
  }

  public playSlowMoToggle(active: boolean): void {
    this.unlock();
    if (!this.ctx || !this.output) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(active ? 220 : 80, now);
    osc.frequency.exponentialRampToValueAtTime(active ? 68 : 260, now + 0.25);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.output);
    osc.start(now);
    osc.stop(now + 0.3);
  }
}
