/**
 * Procedural Real-Time Car Game Audio Synthesizer (Zero External Audio Files):
 * - Multi-harmonic SUV Engine + RPM + Throttle Filter Growl
 * - Turbo / Nitro Jet Whine + Air Whoosh
 * - Road / Off-Road Tire Hum & Handbrake Drift Tire Screech
 * - Front & Rear Axle Speed-Breaker Suspension Thumps ("THUMP... THUMP")
 * - Heavy Collision Crash Boom + Metallic Crunch
 * - Dual-Tone Indian SUV Horn (H key / HUD button)
 */

class CarSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private active = false;

  // Continuous graph nodes
  private oscMain: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private oscHarm: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;

  private roadNoiseSource: AudioBufferSourceNode | null = null;
  private roadFilter: BiquadFilterNode | null = null;
  private roadGain: GainNode | null = null;

  private skidNoiseSource: AudioBufferSourceNode | null = null;
  private skidFilter: BiquadFilterNode | null = null;
  private skidGain: GainNode | null = null;

  private hornOscA: OscillatorNode | null = null;
  private hornOscB: OscillatorNode | null = null;
  private hornGain: GainNode | null = null;
  private hornOn = false;

  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    try {
      if (!this.ctx) {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return null;
        this.ctx = new Ctx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.72;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Blend white + slightly warm noise for rich road/crunch texture
      last = (last + 0.08 * white) / 1.08;
      data[i] = white * 0.65 + last * 1.6;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private setupContinuousGraph(ctx: AudioContext) {
    if (this.oscMain || !this.masterGain) return;

    const now = ctx.currentTime;

    // 1. SUV Engine Graph (Sawtooth base + Sub-harmonic + Body octave -> Warm Resonant Lowpass)
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.setValueAtTime(240, now);
    this.engineFilter.Q.setValueAtTime(2.4, now);

    this.engineGain = ctx.createGain();
    this.engineGain.gain.setValueAtTime(0.0001, now);

    this.oscMain = ctx.createOscillator();
    this.oscMain.type = "sawtooth";
    this.oscMain.frequency.setValueAtTime(58, now);

    this.oscSub = ctx.createOscillator();
    this.oscSub.type = "triangle";
    this.oscSub.frequency.setValueAtTime(29, now);

    this.oscHarm = ctx.createOscillator();
    this.oscHarm.type = "triangle";
    this.oscHarm.frequency.setValueAtTime(116, now);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.65;
    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.38;

    this.oscMain.connect(this.engineFilter);
    this.oscSub.connect(subGain);
    subGain.connect(this.engineFilter);
    this.oscHarm.connect(harmGain);
    harmGain.connect(this.engineFilter);

    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.oscMain.start(now);
    this.oscSub.start(now);
    this.oscHarm.start(now);

    // 2. Nitro / Turbocharger Spool Whine
    this.turboOsc = ctx.createOscillator();
    this.turboOsc.type = "sine";
    this.turboOsc.frequency.setValueAtTime(460, now);
    this.turboGain = ctx.createGain();
    this.turboGain.gain.setValueAtTime(0.0001, now);
    this.turboOsc.connect(this.turboGain);
    this.turboGain.connect(this.masterGain);
    this.turboOsc.start(now);

    // 3. Road Rolling Hum & Gravel Texture
    const nBuf = this.getNoiseBuffer(ctx);
    this.roadNoiseSource = ctx.createBufferSource();
    this.roadNoiseSource.buffer = nBuf;
    this.roadNoiseSource.loop = true;

    this.roadFilter = ctx.createBiquadFilter();
    this.roadFilter.type = "lowpass";
    this.roadFilter.frequency.setValueAtTime(320, now);

    this.roadGain = ctx.createGain();
    this.roadGain.gain.setValueAtTime(0.0001, now);

    this.roadNoiseSource.connect(this.roadFilter);
    this.roadFilter.connect(this.roadGain);
    this.roadGain.connect(this.masterGain);
    this.roadNoiseSource.start(now);

    // 4. Handbrake / Corner Drift Tire Screech
    this.skidNoiseSource = ctx.createBufferSource();
    this.skidNoiseSource.buffer = nBuf;
    this.skidNoiseSource.loop = true;

    this.skidFilter = ctx.createBiquadFilter();
    this.skidFilter.type = "bandpass";
    this.skidFilter.frequency.setValueAtTime(1180, now);
    this.skidFilter.Q.setValueAtTime(5.2, now);

    this.skidGain = ctx.createGain();
    this.skidGain.gain.setValueAtTime(0.0001, now);

    this.skidNoiseSource.connect(this.skidFilter);
    this.skidFilter.connect(this.skidGain);
    this.skidGain.connect(this.masterGain);
    this.skidNoiseSource.start(now);
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (ctx) {
      this.setupContinuousGraph(ctx);
    }
  }

  public setMuted(val: boolean) {
    this.muted = val;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(val ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
    if (val) this.setHorn(false);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setActive(isPlaying: boolean) {
    this.active = isPlaying;
    if (!isPlaying) {
      this.setHorn(false);
      if (this.ctx) {
        const now = this.ctx.currentTime;
        this.engineGain?.gain.setTargetAtTime(0.0001, now, 0.08);
        this.turboGain?.gain.setTargetAtTime(0.0001, now, 0.06);
        this.roadGain?.gain.setTargetAtTime(0.0001, now, 0.06);
        this.skidGain?.gain.setTargetAtTime(0.0001, now, 0.05);
      }
    }
  }

  public updateTelemetry({
    rpmNorm, // 0..1 (0 = 750 idle, 1 = redline)
    throttleNorm, // 0..1
    speedRatio, // 0..1
    boostActive,
    skidAmount, // 0..1
    offRoad,
    paused,
  }: {
    rpmNorm: number;
    throttleNorm: number;
    speedRatio: number;
    boostActive: boolean;
    skidAmount: number;
    offRoad: boolean;
    paused: boolean;
  }) {
    if (!this.active || !this.ctx || this.ctx.state !== "running") return;
    if (!this.oscMain || !this.engineFilter || !this.engineGain) return;

    const now = this.ctx.currentTime;
    if (paused) {
      this.engineGain.gain.setTargetAtTime(0.035, now, 0.08);
      this.oscMain.frequency.setTargetAtTime(52, now, 0.08);
      this.oscSub?.frequency.setTargetAtTime(26, now, 0.08);
      this.oscHarm?.frequency.setTargetAtTime(104, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(185, now, 0.08);
      this.turboGain?.gain.setTargetAtTime(0.0001, now, 0.05);
      this.roadGain?.gain.setTargetAtTime(0.0001, now, 0.05);
      this.skidGain?.gain.setTargetAtTime(0.0001, now, 0.04);
      return;
    }

    const f0 = 56 + rpmNorm * 135 + (boostActive ? 18 : 0);
    this.oscMain.frequency.setTargetAtTime(f0, now, 0.045);
    this.oscSub?.frequency.setTargetAtTime(f0 * 0.5, now, 0.045);
    this.oscHarm?.frequency.setTargetAtTime(f0 * 2.0, now, 0.045);

    const filterCut = 210 + rpmNorm * 720 + throttleNorm * 460 + (boostActive ? 350 : 0);
    this.engineFilter.frequency.setTargetAtTime(filterCut, now, 0.05);

    const engVol = 0.085 + throttleNorm * 0.085 + rpmNorm * 0.05 + (boostActive ? 0.03 : 0);
    this.engineGain.gain.setTargetAtTime(engVol, now, 0.05);

    // Nitro Turbo Spool
    const tFreq = 480 + rpmNorm * 520;
    this.turboOsc?.frequency.setTargetAtTime(tFreq, now, 0.06);
    this.turboGain?.gain.setTargetAtTime(boostActive ? 0.048 : 0.0001, now, 0.05);

    // Road Tire Rolling Hum
    this.roadFilter?.frequency.setTargetAtTime(offRoad ? 640 : 300 + speedRatio * 180, now, 0.08);
    this.roadGain?.gain.setTargetAtTime(speedRatio * (offRoad ? 0.14 : 0.075), now, 0.06);

    // Drift Tire Screech
    const sqVol = skidAmount > 0.12 ? Math.min(0.16, skidAmount * 0.17) : 0.0001;
    this.skidFilter?.frequency.setTargetAtTime(1060 + speedRatio * 340, now, 0.04);
    this.skidGain?.gain.setTargetAtTime(sqVol, now, 0.035);
  }

  public playSpeedBreakerThump(axle: "front" | "rear", severity: number) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const sev = Math.max(0.25, Math.min(1, severity));

    // Suspension coil thud
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    const startF = axle === "front" ? 155 : 128;
    const endF = axle === "front" ? 46 : 38;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(endF, now + 0.13);

    g.gain.setValueAtTime(0.42 * sev, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);

    // Crisp rubber tire thwack transient
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(axle === "front" ? 390 : 320, now);
    bp.Q.setValueAtTime(1.8, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.22 * sev, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    nSrc.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    nSrc.start(now);
    nSrc.stop(now + 0.085);
  }

  public playCrash(intensity: number) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const mag = Math.max(0.3, Math.min(1, intensity));

    // Heavy body impact boom
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.28);
    g.gain.setValueAtTime(0.55 * mag, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.34);

    // Metallic crunch burst
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(920, now);
    bp.Q.setValueAtTime(0.9, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.52 * mag, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    nSrc.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    nSrc.start(now);
    nSrc.stop(now + 0.28);
  }

  public playGearShift() {
    if (this.muted) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.05);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public setHorn(pressed: boolean) {
    if (this.muted || !pressed) {
      if (this.hornOn && this.ctx && this.hornGain) {
        this.hornGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.025);
      }
      this.hornOn = false;
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    if (!this.hornOscA) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1450, now);

      this.hornGain = ctx.createGain();
      this.hornGain.gain.setValueAtTime(0.0001, now);

      this.hornOscA = ctx.createOscillator();
      this.hornOscA.type = "sawtooth";
      this.hornOscA.frequency.setValueAtTime(412, now);

      this.hornOscB = ctx.createOscillator();
      this.hornOscB.type = "sawtooth";
      this.hornOscB.frequency.setValueAtTime(518, now);

      this.hornOscA.connect(lp);
      this.hornOscB.connect(lp);
      lp.connect(this.hornGain);
      this.hornGain.connect(this.masterGain);
      this.hornOscA.start(now);
      this.hornOscB.start(now);
    }

    this.hornOn = true;
    this.hornGain?.gain.setTargetAtTime(0.16, now, 0.015);
  }
}

export const carSoundEngine = new CarSoundEngine();
