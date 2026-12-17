export type FolkloreSfxKey = 'rain_loop' | 'boss_drone' | 'temple_bell' | 'spirit_toggle' | 'paper_rustle' | 'mechanism_click' | 'cat_growl' | 'talisman_seal' | 'boss_shockwave';

class LingfoSoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private ambientTimer: number | null = null;
  private rainActive = false;
  private bossOscA: OscillatorNode | null = null;
  private bossOscB: OscillatorNode | null = null;
  private bossGain: GainNode | null = null;
  private bossActive = false;
  private volume = 0.72;
  private muted = false;
  private fx = true;
  private rainEnabled = true;
  private score?: AudioBufferSourceNode;
  private musicGain?: GainNode;
  private rustleBuf: AudioBuffer | null = null;
  private externalOverrides: Partial<Record<FolkloreSfxKey, string>> = {};

  public registerExternalTrack(key: FolkloreSfxKey, url: string) { this.externalOverrides[key] = url; }
  public getVolume() { return this.volume; }
  public isMuted() { return this.muted; }
  public isRainActive() { return this.rainActive; }
  public isBossAmbienceActive() { return this.bossActive; }
  public unlock = () => { this.ensureContext(); };

  public configure(fx: boolean, rain: boolean) {
    this.fx = fx;
    this.rainEnabled = rain;
    this.setRainAmbience(this.rainActive);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private ready(key?: FolkloreSfxKey, extScale = 0.85): { ctx: AudioContext; out: AudioNode; now: number } | null {
    if (this.muted) return null;
    if (key && this.tryPlayExternal(key, extScale)) return null;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.fx) return null;
    return { ctx, out: this.masterGain, now: ctx.currentTime };
  }

  private tone(ctx: AudioContext, out: AudioNode, type: OscillatorType, f0: number, f1: number, peak: number, dur: number, offset = 0, filterCfg?: { type: BiquadFilterType; freq: number; q?: number }) {
    const t = ctx.currentTime + offset;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    gain.gain.setValueAtTime(0.0008, t);
    gain.gain.linearRampToValueAtTime(peak, t + Math.min(0.03, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    if (filterCfg) {
      const flt = ctx.createBiquadFilter();
      flt.type = filterCfg.type; flt.frequency.value = filterCfg.freq;
      if (filterCfg.q) flt.Q.value = filterCfg.q;
      osc.connect(flt).connect(gain).connect(out);
    } else osc.connect(gain).connect(out);
    osc.start(t); osc.stop(t + dur + 0.04);
  }

  public prepareMusic() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.score) return;
    const sr = 22050, buf = ctx.createBuffer(1, 24 * sr, sr), wave = buf.getChannelData(0);
    for (const [start, hz] of [[0,146.83],[2.3,220],[3.5,293.66],[6,329.63],[8,220],[11,196],[12,98],[14.5,146.83],[16,220],[16.8,196],[18.5,146.83]]) {
      const base = Math.round(start * sr);
      for (let i = 0; i < 5 * sr; i++) {
        const t = i / sr, a = t * hz * Math.PI * 2;
        wave[base + i] += 0.082 * Math.min(1, t * 45) * Math.exp(-1.28 * t) * (Math.sin(a) + 0.34 * Math.sin(2.003 * a) + 0.14 * Math.sin(3.01 * a));
      }
    }
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = buf; src.loop = true; src.connect(gain).connect(this.masterGain);
    this.score = src; this.musicGain = gain; src.start();
    this.setRainAmbience(true);
  }

  public scoreLevel(level: number) { if (this.ctx && this.musicGain) this.musicGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.22); }

  public buzz() {
    const r = this.ready();
    if (!r || r.ctx.state !== 'running') return;
    const osc = r.ctx.createOscillator(), env = r.ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.value = 105; osc.frequency.setValueAtTime(198, r.now + 0.042);
    env.gain.value = 0.063; env.gain.exponentialRampToValueAtTime(0.0001, r.now + 0.123);
    osc.connect(env).connect(r.out); osc.start(); osc.stop(r.now + 0.125);
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.08);
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) this.masterGain.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.08);
  }

  private tryPlayExternal(key: FolkloreSfxKey, scale = 1): boolean {
    const url = this.externalOverrides[key];
    if (!url || this.muted || !this.fx) return false;
    try { const a = new Audio(url); a.volume = Math.max(0, Math.min(1, this.volume * scale)); a.play().catch(() => {}); return true; } catch { return false; }
  }

  private scheduleEeriePulse() {
    if (typeof window === 'undefined' || this.ambientTimer !== null) return;
    const tick = () => {
      this.ambientTimer = window.setTimeout(() => {
        this.ambientTimer = null;
        if (!this.rainActive || !this.rainEnabled) return;
        if (!this.muted && this.fx && !this.bossActive && this.ctx?.state === 'running' && this.masterGain) {
          if (Math.random() < 0.56) this.tone(this.ctx, this.masterGain, 'sine', 248, 178, 0.036, 0.24, 0, { type: 'bandpass', freq: 340, q: 4.2 });
          else {
            this.tone(this.ctx, this.masterGain, 'triangle', 740, 620, 0.026, 0.08, 0, { type: 'bandpass', freq: 880, q: 5.5 });
            this.tone(this.ctx, this.masterGain, 'triangle', 520, 440, 0.022, 0.11, 0.28, { type: 'bandpass', freq: 640, q: 5 });
          }
        }
        tick();
      }, 12500 + Math.random() * 7500);
    };
    tick();
  }

  public setRainAmbience(active: boolean) {
    this.rainActive = active;
    if (!active || !this.rainEnabled) {
      if (this.rainGain && this.ctx) this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.45);
      if (this.windGain && this.ctx) this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.55);
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (!this.rainSource) {
      const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0, b0 = 0, b1 = 0, b2 = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048;
        d[i] = (b0 + b1 + b2 + w * 0.12) * 0.65;
      }
      const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf; src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 1350; bp.Q.value = 0.65; lp.type = 'lowpass'; lp.frequency.value = 3400; g.gain.value = 0;
      src.connect(bp).connect(lp).connect(g).connect(this.masterGain); src.start();
      const wSrc = ctx.createBufferSource(), wBp = ctx.createBiquadFilter(), wGain = ctx.createGain(), lfo = ctx.createOscillator(), lfoG = ctx.createGain();
      wSrc.buffer = buf; wSrc.loop = true; wBp.type = 'bandpass'; wBp.frequency.value = 380; wBp.Q.value = 5.2; wGain.gain.value = 0;
      lfo.type = 'sine'; lfo.frequency.value = 0.14; lfoG.gain.value = 135;
      lfo.connect(lfoG).connect(wBp.frequency); wSrc.connect(wBp).connect(wGain).connect(this.masterGain);
      wSrc.start(); lfo.start();
      this.rainSource = src; this.rainGain = g; this.windGain = wGain;
    }
    this.rainGain?.gain.setTargetAtTime(0.095, ctx.currentTime, 0.55);
    this.windGain?.gain.setTargetAtTime(0.042, ctx.currentTime, 0.8);
    this.scheduleEeriePulse();
  }

  public setBossAmbience(active: boolean) {
    this.bossActive = active;
    if (!active) { if (this.bossGain && this.ctx) this.bossGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.6); return; }
    const r = this.ready();
    if (!r) return;
    if (!this.bossOscA) {
      const a = r.ctx.createOscillator(), b = r.ctx.createOscillator(), flt = r.ctx.createBiquadFilter(), g = r.ctx.createGain();
      a.type = 'sine'; b.type = 'triangle'; a.frequency.value = 64; b.frequency.value = 65.4;
      flt.type = 'lowpass'; flt.frequency.value = 180; g.gain.value = 0;
      a.connect(flt); b.connect(flt); flt.connect(g).connect(r.out); a.start(); b.start();
      this.bossOscA = a; this.bossOscB = b; this.bossGain = g;
    }
    this.bossGain?.gain.setTargetAtTime(0.085, r.now, 0.7);
  }

  public playStep(heavy = false) { const r = this.ready(); if (r) this.tone(r.ctx, r.out, 'triangle', (heavy ? 86 : 118) + Math.random() * 24, 36, heavy ? 0.075 : 0.045, 0.075); }
  public playCatGrowl() { const r = this.ready('cat_growl', 0.8); if (r) this.tone(r.ctx, r.out, 'sawtooth', 165, 92, 0.085, 0.4, 0, { type: 'bandpass', freq: 420, q: 3.2 }); }
  public playSpiritToggle(entering: boolean) {
    const r = this.ready('spirit_toggle', 0.85); if (!r) return;
    const freqs = entering ? [216, 219.5, 434, 648] : [264, 266.2, 528], dur = entering ? 1.15 : 0.72;
    freqs.forEach((f, i) => this.tone(r.ctx, r.out, i ? 'triangle' : 'sine', f, f * (entering ? 0.74 : 1.12), (entering ? 0.095 : 0.075) / (i + 1), dur));
  }
  public playMechanismClick() {
    const r = this.ready('mechanism_click', 0.75); if (!r) return;
    [0, 0.048].forEach((off, i) => this.tone(r.ctx, r.out, 'square', i ? 460 : 310, 110, 0.09, 0.045, off, { type: 'bandpass', freq: 920, q: 2 }));
  }
  public playPaperRustle() {
    const r = this.ready('paper_rustle', 0.75); if (!r) return;
    if (!this.rustleBuf) {
      const len = Math.floor(r.ctx.sampleRate * 0.16), buf = r.ctx.createBuffer(1, len, r.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
      this.rustleBuf = buf;
    }
    const src = r.ctx.createBufferSource(), flt = r.ctx.createBiquadFilter(), g = r.ctx.createGain();
    src.buffer = this.rustleBuf; flt.type = 'bandpass'; flt.frequency.setValueAtTime(2400, r.now); flt.frequency.exponentialRampToValueAtTime(1500, r.now + 0.16); flt.Q.value = 1.4;
    g.gain.setValueAtTime(0.09, r.now); g.gain.exponentialRampToValueAtTime(0.001, r.now + 0.16);
    src.connect(flt).connect(g).connect(r.out); src.start(r.now);
  }
  public playTempleBell(grand = true) {
    const r = this.ready('temple_bell', 0.95); if (!r) return;
    const base = grand ? 110 : 146.8;
    const parts: [number, number, number][] = [[1, 0.18, grand ? 3.8 : 2.5], [1.008, 0.14, grand ? 3.6 : 2.3], [2, 0.085, grand ? 2.6 : 1.7], [2.42, 0.06, grand ? 1.9 : 1.3], [3.18, 0.038, 1.1]];
    parts.forEach(([ratio, amp, decay]) => this.tone(r.ctx, r.out, 'sine', base * ratio, base * ratio, amp, decay));
  }
  public playTalismanSeal() {
    if (this.tryPlayExternal('talisman_seal', 0.85)) return;
    this.playPaperRustle();
    const r = this.ready(); if (!r) return;
    const osc = r.ctx.createOscillator(), g = r.ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(587.33, r.now); osc.frequency.setValueAtTime(880, r.now + 0.08);
    g.gain.setValueAtTime(0.11, r.now); g.gain.exponentialRampToValueAtTime(0.0008, r.now + 0.65);
    osc.connect(g).connect(r.out); osc.start(r.now); osc.stop(r.now + 0.68);
  }
  public playBossShockwave() { const r = this.ready('boss_shockwave', 0.9); if (r) this.tone(r.ctx, r.out, 'sine', 124, 34, 0.18, 0.48); }
  public playChime(type: 'unlock' | 'locked' | 'paper') {
    if (type === 'paper') return this.playPaperRustle();
    if (type === 'locked') return this.playMechanismClick();
    const r = this.ready(); if (!r) return;
    const osc = r.ctx.createOscillator(), g = r.ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(523.25, r.now); osc.frequency.setValueAtTime(659.25, r.now + 0.09);
    g.gain.setValueAtTime(0.1, r.now); g.gain.exponentialRampToValueAtTime(0.001, r.now + 0.46);
    osc.connect(g).connect(r.out); osc.start(r.now); osc.stop(r.now + 0.48);
  }
}

export const soundManager = new LingfoSoundManager();
