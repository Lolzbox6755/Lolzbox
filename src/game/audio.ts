import type { MapDefinition, WeaponCategory } from './types';

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

export class TacticalAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private convolver: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private clipCurve: Float32Array<ArrayBuffer> = makeDistortionCurve(28);
  private heavyCurve: Float32Array<ArrayBuffer> = makeDistortionCurve(55);
  private masterVolume = 0.85;
  private sfxVolume = 0.95;
  private acousticProfile: MapDefinition['acousticProfile'] = 'outdoor_open';
  private lastSpeechTime = 0;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.002;
      this.compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume * this.sfxVolume;

      this.convolver = this.ctx.createConvolver();
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.34;
      this.convolver.connect(this.reverbSend);
      this.reverbSend.connect(this.compressor);

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this.createNoiseBuffer();
      this.buildImpulseResponse(this.acousticProfile);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setAcousticProfile(profile: MapDefinition['acousticProfile']): void {
    this.acousticProfile = profile;
    if (this.ctx && this.convolver) {
      this.buildImpulseResponse(profile);
    }
  }

  private buildImpulseResponse(profile: MapDefinition['acousticProfile']): void {
    if (!this.ctx || !this.convolver || !this.reverbSend) return;
    const sr = this.ctx.sampleRate;
    const duration =
      profile === 'indoor_large'
        ? 1.55
        : profile === 'indoor_tight'
          ? 0.62
          : profile === 'outdoor_desert'
            ? 1.9
            : 1.25;
    const len = Math.floor(sr * duration);
    const impulse = this.ctx.createBuffer(2, len, sr);
    const decay = profile === 'indoor_tight' ? 5.2 : profile === 'indoor_large' ? 2.8 : profile === 'outdoor_desert' ? 2.2 : 3.4;

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        let sample = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
        // Discrete slapback echo reflections for realistic outdoor valley / concrete hall feel
        if (profile === 'outdoor_desert' || profile === 'outdoor_open') {
          const e1 = Math.floor(sr * 0.14);
          const e2 = Math.floor(sr * 0.31);
          if (i > e1 && i < e1 + sr * 0.09) sample *= 1.8;
          if (i > e2 && i < e2 + sr * 0.12) sample *= 1.45;
        } else if (profile === 'indoor_large') {
          const e1 = Math.floor(sr * 0.065);
          const e2 = Math.floor(sr * 0.15);
          if (i > e1 && i < e1 + sr * 0.05) sample *= 1.55;
          if (i > e2 && i < e2 + sr * 0.06) sample *= 1.3;
        }
        data[i] = sample;
      }
    }
    this.convolver.buffer = impulse;
    this.reverbSend.gain.value =
      profile === 'indoor_large' ? 0.56 : profile === 'indoor_tight' ? 0.38 : profile === 'outdoor_desert' ? 0.42 : 0.34;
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
    const len = this.ctx.sampleRate * 2.0;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Slight pink-ish weighting for fuller muzzle roar
    let b0 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.72 * b0 + white * 0.28;
      data[i] = white * 0.7 + b0 * 0.55;
    }
    this.noiseBuffer = buf;
  }

  private get output(): AudioNode | null {
    return this.masterGain ?? this.ctx?.destination ?? null;
  }

  /**
   * Multi-layered physical gunshot synthesis with supersonic crack, saturated muzzle blast,
   * caliber-tuned low-end chamber thump, mechanical action snap, and convolved room/valley reverb.
   */
  public playGunshot(
    category: WeaponCategory,
    suppressed: boolean,
    weaponId: string,
    timeScale = 1,
    distanceScale = 1
  ): void {
    this.unlock();
    if (!this.ctx || !this.noiseBuffer || !this.output) return;
    const now = this.ctx.currentTime;
    const slow = Math.max(0.32, Math.min(1.0, timeScale));
    const atten = THREE_clamp(distanceScale, 0.08, 1);

    // 1. Supersonic Crack Transient (sharp saturated 3–12ms snap)
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    crack.playbackRate.value = (suppressed ? 1.35 : 1.05 + Math.random() * 0.22) * slow;

    const crackHp = this.ctx.createBiquadFilter();
    crackHp.type = 'highpass';
    crackHp.frequency.value = (suppressed ? 1800 : category === 'shotgun' ? 950 : 1450) * slow;

    const shaper = this.ctx.createWaveShaper();
    shaper.curve = suppressed ? this.clipCurve : this.heavyCurve;
    shaper.oversample = '2x';

    const crackGain = this.ctx.createGain();
    const crackPeak =
      (suppressed ? 0.28 : category === 'sniper' ? 1.15 : category === 'shotgun' ? 1.05 : weaponId === 'deagle' ? 0.92 : 0.78) * atten;
    crackGain.gain.setValueAtTime(crackPeak, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + (suppressed ? 0.022 : category === 'sniper' ? 0.068 : 0.042) / slow);

    crack.connect(crackHp);
    crackHp.connect(shaper);
    shaper.connect(crackGain);
    crackGain.connect(this.output);
    if (!suppressed && this.convolver && atten > 0.2) crackGain.connect(this.convolver);
    crack.start(now, Math.random() * 0.35);
    crack.stop(now + 0.14 / slow);

    // 2. Gas-Port Muzzle Blast Body (heavy resonant noise envelope)
    const body = this.ctx.createBufferSource();
    body.buffer = this.noiseBuffer;
    body.playbackRate.value = (suppressed ? 1.15 : 0.85 + Math.random() * 0.18) * slow;

    const bodyFilter = this.ctx.createBiquadFilter();
    bodyFilter.type = suppressed ? 'bandpass' : 'lowpass';
    const bodyFreq = suppressed
      ? 1250
      : weaponId === 'awp'
        ? 2900
        : category === 'shotgun'
          ? 1250
          : weaponId === 'ak47'
            ? 2050
            : weaponId === 'deagle'
              ? 2400
              : category === 'smg'
                ? 2800
                : 2250;
    bodyFilter.frequency.setValueAtTime(bodyFreq * slow, now);
    bodyFilter.frequency.exponentialRampToValueAtTime(suppressed ? 340 : 145, now + (category === 'sniper' ? 0.42 : category === 'shotgun' ? 0.34 : 0.18) / slow);
    if (suppressed) bodyFilter.Q.value = 1.8;

    const bodyDrive = this.ctx.createWaveShaper();
    bodyDrive.curve = this.clipCurve;

    const bodyGain = this.ctx.createGain();
    const peak =
      (suppressed
        ? 0.24
        : weaponId === 'awp'
          ? 0.92
          : category === 'shotgun'
            ? 0.9
            : weaponId === 'deagle'
              ? 0.78
              : weaponId === 'ak47'
                ? 0.72
                : category === 'lmg'
                  ? 0.68
                  : 0.58) * atten;
    const decay = suppressed
      ? 0.08
      : weaponId === 'awp'
        ? 0.46
        : category === 'shotgun'
          ? 0.34
          : weaponId === 'ak47'
            ? 0.2
            : 0.16;
    bodyGain.gain.setValueAtTime(peak, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + decay / slow);

    body.connect(bodyFilter);
    bodyFilter.connect(bodyDrive);
    bodyDrive.connect(bodyGain);
    bodyGain.connect(this.output);
    if (!suppressed && this.convolver) {
      const send = this.ctx.createGain();
      send.gain.value = weaponId === 'awp' ? 0.92 : category === 'shotgun' ? 0.78 : 0.55;
      bodyGain.connect(send);
      send.connect(this.convolver);
    }
    body.start(now, Math.random() * 0.4);
    body.stop(now + (decay + 0.08) / slow);

    // 3. Sub-Bass Chamber Punch (felt in the chest)
    const osc = this.ctx.createOscillator();
    osc.type = suppressed ? 'sine' : 'sawtooth';
    const subLp = this.ctx.createBiquadFilter();
    subLp.type = 'lowpass';
    subLp.frequency.value = 320;
    const startHz =
      weaponId === 'awp'
        ? 148
        : category === 'shotgun'
          ? 118
          : weaponId === 'deagle'
            ? 168
            : weaponId === 'ak47'
              ? 138
              : category === 'smg'
                ? 198
                : 158;
    osc.frequency.setValueAtTime(startHz * slow, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + (suppressed ? 0.07 : 0.145) / slow);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime((suppressed ? 0.26 : category === 'shotgun' || weaponId === 'awp' ? 0.78 : 0.56) * atten, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + (suppressed ? 0.075 : 0.165) / slow);

    osc.connect(subLp);
    subLp.connect(oscGain);
    oscGain.connect(this.output);
    osc.start(now);
    osc.stop(now + 0.19 / slow);

    // 4. Mechanical Bolt Carrier / Slide Clack
    const boltDelay = suppressed ? 0.018 : weaponId === 'ak47' ? 0.032 : 0.025;
    this.playMetalClick(
      now + boltDelay / slow,
      (suppressed ? 0.19 : weaponId === 'ak47' ? 0.18 : 0.12) * atten,
      suppressed ? 2100 : weaponId === 'ak47' ? 1120 : 1480
    );
  }

  public playMetalClick(atTime?: number, volume = 0.22, freq = 1400): void {
    if (!this.ctx || !this.output) return;
    const t = atTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 180, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.32, t + 0.035);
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
      this.playMetalClick(now, 0.26, 980);
      this.playSlideNoise(now + 0.03, 0.12, 1600, 700, 0.14);
    } else if (stage === 'magIn') {
      this.playSlideNoise(now, 0.09, 900, 1800, 0.12);
      this.playMetalClick(now + 0.06, 0.35, weaponCategory === 'lmg' ? 540 : 820);
      this.playMetalClick(now + 0.095, 0.2, 1450);
    } else if (stage === 'boltBack') {
      this.playSlideNoise(now, 0.14, 1500, 2400, 0.18);
      this.playMetalClick(now + 0.02, 0.22, 1600);
    } else if (stage === 'boltForward') {
      this.playMetalClick(now, 0.36, 1250);
      this.playMetalClick(now + 0.03, 0.28, 720);
    } else if (stage === 'pump') {
      this.playSlideNoise(now, 0.11, 1400, 2200, 0.24);
      this.playMetalClick(now + 0.02, 0.24, 820);
      this.playSlideNoise(now + 0.16, 0.1, 1900, 1100, 0.22);
      this.playMetalClick(now + 0.22, 0.32, 680);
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
    this.playMetalClick(this.ctx.currentTime, 0.22, 2300);
  }

  public playFleshImpact(isHeadshot: boolean, heavy: boolean): void {
    this.unlock();
    if (!this.ctx || !this.noiseBuffer || !this.output) return;
    const now = this.ctx.currentTime;

    // Deep wet impact thump
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isHeadshot ? 195 : heavy ? 115 : 145, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.13);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.52 : 0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.output);
    osc.start(now);
    osc.stop(now + 0.15);

    // Wet squelch + arterial tear noise
    this.playSlideNoise(now, isHeadshot ? 0.16 : 0.1, isHeadshot ? 2400 : 1200, 260, isHeadshot ? 0.44 : 0.26);
    if (isHeadshot) {
      // Crisp skull crunch snap
      this.playMetalClick(now + 0.008, 0.28, 1780);
      this.playSlideNoise(now + 0.015, 0.09, 3200, 620, 0.28);
    }
  }

  public playBoneCrunch(): void {
    this.unlock();
    if (!this.ctx || !this.output) return;
    const now = this.ctx.currentTime;
    this.playSlideNoise(now, 0.08, 2800, 480, 0.36);
    this.playMetalClick(now + 0.01, 0.26, 740);
    this.playMetalClick(now + 0.035, 0.22, 1180);
  }

  public playPlayerHurt(): void {
    this.unlock();
    if (!this.ctx || !this.output) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 280;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.output);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playExplosion(scale = 1, timeScale = 1): void {
    this.unlock();
    if (!this.ctx || !this.noiseBuffer || !this.output) return;
    const now = this.ctx.currentTime;
    const slow = Math.max(0.32, Math.min(1, timeScale));
    const amp = THREE_clamp(scale, 0.35, 1.25);

    // Massive sub-bass shockwave boom
    const sub = this.ctx.createOscillator();
    sub.type = 'sawtooth';
    const subLp = this.ctx.createBiquadFilter();
    subLp.type = 'lowpass';
    subLp.frequency.setValueAtTime(220 * slow, now);
    subLp.frequency.exponentialRampToValueAtTime(34, now + 0.65 / slow);
    sub.frequency.setValueAtTime(115 * slow, now);
    sub.frequency.exponentialRampToValueAtTime(18, now + 0.68 / slow);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.95 * amp, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.72 / slow);
    sub.connect(subLp);
    subLp.connect(sg);
    sg.connect(this.output);
    sub.start(now);
    sub.stop(now + 0.76 / slow);

    // Saturated roaring blast noise tail
    const blast = this.ctx.createBufferSource();
    blast.buffer = this.noiseBuffer;
    blast.playbackRate.value = 0.62 * slow;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400 * slow, now);
    lp.frequency.exponentialRampToValueAtTime(120, now + 0.95 / slow);
    const drive = this.ctx.createWaveShaper();
    drive.curve = this.heavyCurve;
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.92 * amp, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 1.05 / slow);
    blast.connect(lp);
    lp.connect(drive);
    drive.connect(bg);
    bg.connect(this.output);
    if (this.convolver) {
      const send = this.ctx.createGain();
      send.gain.value = 0.95;
      bg.connect(send);
      send.connect(this.convolver);
    }
    blast.start(now, Math.random() * 0.2);
    blast.stop(now + 1.15 / slow);
  }

  public speakLine(text: string, mood: 'calm' | 'panic' | 'hostile' | 'pain', enabled: boolean, pitchOffset = 0): void {
    if (!enabled || this.masterVolume * this.sfxVolume < 0.05) return;
    const now = performance.now();
    const minGap = mood === 'pain' ? 420 : mood === 'panic' ? 750 : 1200;
    if (now - this.lastSpeechTime < minGap) return;
    this.lastSpeechTime = now;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking && mood === 'calm') return;
        if (mood === 'pain' || mood === 'hostile') {
          window.speechSynthesis.cancel();
        }
        const utter = new SpeechSynthesisUtterance(text);
        utter.volume = Math.min(1, this.masterVolume * this.sfxVolume * 0.85);
        utter.rate = mood === 'panic' ? 1.28 : mood === 'hostile' ? 1.12 : mood === 'pain' ? 0.92 : 1.02;
        utter.pitch = THREE_clamp((mood === 'panic' ? 1.22 : mood === 'hostile' ? 0.84 : 1.0) + pitchOffset, 0.65, 1.55);
        window.speechSynthesis.speak(utter);
      } catch {
        // speech synthesis unsupported or blocked
      }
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
      g.gain.setValueAtTime(idx === 0 ? 0.24 : 0.1 / idx, now);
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
    this.playSlideNoise(now, 0.065, 1950, 380, 0.18);
    this.playMetalClick(now, 0.11, 900 + Math.random() * 450);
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
    g.gain.setValueAtTime(0.055, now);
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

  public playFootstep(surface: 'concrete' | 'tile' | 'linoleum' | 'metal' | 'grass' | 'sand'): void {
    if (!this.ctx || !this.output) return;
    const now = this.ctx.currentTime;
    const hz =
      surface === 'metal'
        ? 1400
        : surface === 'tile'
          ? 980
          : surface === 'linoleum'
            ? 760
            : surface === 'grass'
              ? 680
              : surface === 'sand'
                ? 440
                : 520;
    const vol = surface === 'grass' ? 0.045 : surface === 'metal' ? 0.1 : 0.06;
    this.playSlideNoise(now, surface === 'sand' ? 0.085 : 0.055, hz, hz * 0.38, vol);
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
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.output);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playFlashbang(): void {
    this.unlock();
    if (!this.ctx || !this.output) return;
    const now = this.ctx.currentTime;
    // Concussive stun pop
    this.playSlideNoise(now, 0.28, 3200, 120, 0.95);
    const thump = this.ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(190, now);
    thump.frequency.exponentialRampToValueAtTime(38, now + 0.24);
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.65, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    thump.connect(tg);
    tg.connect(this.output);
    thump.start(now);
    thump.stop(now + 0.28);
    // Subtle high ear-ringing tail
    const ring = this.ctx.createOscillator();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(3650, now + 0.04);
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(0.055, now + 0.08);
    rg.gain.exponentialRampToValueAtTime(0.0008, now + 1.5);
    ring.connect(rg);
    rg.connect(this.output);
    ring.start(now);
    ring.stop(now + 1.55);
  }

  public playRadioChirp(): void {
    this.unlock();
    if (!this.ctx || !this.output) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.setValueAtTime(1920, now + 0.04);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1750;
    bp.Q.value = 3;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.output);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

function THREE_clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
