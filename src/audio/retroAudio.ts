/**
 * Vitogranja Retro 16-bit Audio Synthesizer (Pure Web Audio API).
 * Zero external MP3/audio files required.
 * Synthesizes metallic coin "plin", cooling gusts, alerts, UI ticks,
 * and a soft dark-neon chiptune background loop with mute control.
 */

const MUTE_STORAGE_KEY = 'vitogranja_audio_muted';

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted: boolean = false;
  private bgmTimer: number | null = null;
  private bgmPlaying: boolean = false;
  private stepIndex: number = 0;
  private lastAlertAt: number = 0;

  // Soft 16-bit dark-neon melody in C minor / Eb major (frequencies in Hz, 0 = rest)
  private readonly melodyNotes: number[] = [
    523.25, 0, 622.25, 0, 783.99, 0, 698.46, 622.25,
    587.33, 0, 622.25, 0, 523.25, 0, 392.00, 0,
    466.16, 0, 587.33, 0, 698.46, 0, 622.25, 587.33,
    523.25, 0, 466.16, 0, 392.00, 0, 0, 0,
  ];

  private readonly bassNotes: number[] = [
    130.81, 130.81, 196.00, 130.81, 155.56, 155.56, 196.00, 155.56,
    174.61, 174.61, 220.00, 174.61, 196.00, 196.00, 146.83, 196.00,
    116.54, 116.54, 174.61, 116.54, 130.81, 130.81, 196.00, 130.81,
    146.83, 146.83, 174.61, 146.83, 196.00, 0, 146.83, 0,
  ];

  private readonly arpNotes: number[] = [
    261.63, 311.13, 392.00, 523.25, 311.13, 392.00, 466.16, 622.25,
    349.23, 440.00, 523.25, 698.46, 392.00, 466.16, 587.33, 783.99,
    233.08, 293.66, 349.23, 466.16, 261.63, 311.13, 392.00, 523.25,
    293.66, 349.23, 440.00, 587.33, 392.00, 493.88, 587.33, 783.99,
  ];

  constructor() {
    try {
      const saved = localStorage.getItem(MUTE_STORAGE_KEY);
      if (saved === 'true') {
        this.muted = true;
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      this.bgmGain.gain.value = 0.16;
      this.sfxGain.gain.value = 0.55;

      this.bgmGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(mute));
    } catch {
      // Ignore
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.7, this.ctx.currentTime, 0.03);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.ensureContext();
      this.playClick();
    }
    return this.muted;
  }

  /**
   * Metallic retro coin drop ("plin") sound for Start button & collecting rewards.
   */
  public playCoinPlin(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;

    const now = ctx.currentTime;

    // Two-stage bright metallic chime (B5 -> E6 with shimmer harmonic)
    const freqs = [
      { start: 0, freq: 1318.51, dur: 0.09, vol: 0.36, type: 'triangle' as OscillatorType },
      { start: 0, freq: 2637.02, dur: 0.08, vol: 0.18, type: 'sine' as OscillatorType },
      { start: 0.075, freq: 1975.53, dur: 0.34, vol: 0.42, type: 'triangle' as OscillatorType },
      { start: 0.075, freq: 3951.07, dur: 0.28, vol: 0.16, type: 'sine' as OscillatorType },
      { start: 0.078, freq: 2960.0, dur: 0.22, vol: 0.11, type: 'square' as OscillatorType },
    ];

    for (const f of freqs) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = f.type;
      osc.frequency.setValueAtTime(f.freq, now + f.start);
      // Slight metallic shimmer bend
      osc.frequency.exponentialRampToValueAtTime(f.freq * 1.006, now + f.start + f.dur);

      gain.gain.setValueAtTime(0.001, now + f.start);
      gain.gain.linearRampToValueAtTime(f.vol, now + f.start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + f.start + f.dur);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + f.start);
      osc.stop(now + f.start + f.dur + 0.02);
    }
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.035);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playUpgrade(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playCool(intense = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const dur = intense ? 0.45 : 0.14;

    // Filtered noise burst simulating cryo air vent
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(intense ? 2600 : 1800, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + dur);
    filter.Q.value = 2.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(intense ? 0.35 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);

    if (intense) {
      // Crystalline frost chime
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1760, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.35);
      og.gain.setValueAtTime(0.22, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(og);
      og.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }

  public playStakingLock(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    // Heavy low clunk + high cryptographic confirm
    const seq = [
      { t: 0, f: 180, dur: 0.08, type: 'sawtooth' as OscillatorType, v: 0.25 },
      { t: 0.07, f: 440, dur: 0.09, type: 'triangle' as OscillatorType, v: 0.22 },
      { t: 0.14, f: 880, dur: 0.22, type: 'triangle' as OscillatorType, v: 0.26 },
    ];
    for (const s of seq) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = s.type;
      osc.frequency.setValueAtTime(s.f, now + s.t);
      gain.gain.setValueAtTime(s.v, now + s.t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + s.t + s.dur);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + s.t);
      osc.stop(now + s.t + s.dur + 0.02);
    }
  }

  public playOverheatAlert(): void {
    const nowMs = Date.now();
    if (nowMs - this.lastAlertAt < 4500) return;
    this.lastAlertAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    [0, 0.16].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now + offset);
      osc.frequency.setValueAtTime(380, now + offset + 0.07);
      gain.gain.setValueAtTime(0.16, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  }

  public playError(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(135, now + 0.12);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /**
   * Starts soft chiptune background melody (~116 BPM eighth-note sequencer).
   */
  public startBgm(): void {
    if (this.bgmPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.bgmPlaying = true;
    const stepMs = 240; // Relaxed retro synth pace

    const tick = () => {
      if (!this.bgmPlaying || !this.ctx || !this.bgmGain) return;
      if (this.ctx.state === 'running' && !this.muted) {
        const now = this.ctx.currentTime;
        const idx = this.stepIndex % this.melodyNotes.length;

        const leadFreq = this.melodyNotes[idx];
        const bassFreq = this.bassNotes[idx];
        const arpFreq = this.arpNotes[idx];

        // Soft lead triangle voice
        if (leadFreq > 0) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(leadFreq, now);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.28, now + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
          osc.connect(g);
          g.connect(this.bgmGain);
          osc.start(now);
          osc.stop(now + 0.22);
        }

        // Warm low square bass (filtered soft)
        if (bassFreq > 0) {
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const g = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(bassFreq, now);
          filter.type = 'lowpass';
          filter.frequency.value = 460;
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.2, now + 0.01);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
          osc.connect(filter);
          filter.connect(g);
          g.connect(this.bgmGain);
          osc.start(now);
          osc.stop(now + 0.21);
        }

        // Subtle background chiptune arpeggio pulse
        if (arpFreq > 0 && idx % 2 === 1) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(arpFreq, now);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.11, now + 0.01);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.connect(g);
          g.connect(this.bgmGain);
          osc.start(now);
          osc.stop(now + 0.18);
        }
      }
      this.stepIndex++;
    };

    tick();
    this.bgmTimer = window.setInterval(tick, stepMs);
  }

  public stopBgm(): void {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const retroAudio = new RetroAudioEngine();
