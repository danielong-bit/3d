/**
 * Procedural Chinese Folklore Web Audio Synthesizer & Soundscape Engine
 * for 《明灯传·极乐之梦》（灵佛镇）.
 *
 * - 100% zero external audio dependencies (Web Audio API synthesis).
 * - Optional external .mp3 override hook via `registerExternalTrack(key, url)` for future assets.
 * - Master volume + mute controls synced with ESC System Menu & Global Meta Save.
 */

export type FolkloreSfxKey =
  | 'rain_loop'
  | 'boss_drone'
  | 'temple_bell'
  | 'spirit_toggle'
  | 'paper_rustle'
  | 'mechanism_click'
  | 'cat_growl'
  | 'talisman_seal'
  | 'boss_shockwave';

class LingfoSoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private rainActive = false;

  private bossOscA: OscillatorNode | null = null;
  private bossOscB: OscillatorNode | null = null;
  private bossGain: GainNode | null = null;
  private bossActive = false;

  private volume = 0.72;
  private muted = false;
  private externalOverrides: Partial<Record<FolkloreSfxKey, string>> = {};

  public registerExternalTrack(key: FolkloreSfxKey, url: string) {
    this.externalOverrides[key] = url;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private fx = true;
  private rainEnabled = true;
  private score?: AudioBufferSourceNode;
  private musicGain?: GainNode;
  public configure(fx:boolean, rain:boolean) {
    this.fx = fx;
    this.rainEnabled = rain;
    this.setRainAmbience(this.rainActive);
  }
  public unlock = () => { this.ensureContext() };
  public prepareMusic(){
    const ctx=this.ensureContext();
    if(!ctx || !this.masterGain || this.score) return;
    const sr=22050, buffer=ctx.createBuffer(1,24*sr,sr), wave=buffer.getChannelData(0);
    for(const [start,hz] of [[0,146.83],[2.3,220],[3.5,293.66],[6,329.63],[8,220],[11,196],[12,98],[14.5,146.83],[16,220],[16.8,196],[18.5,146.83]]){
      for(let i=0; i<5*sr; i++){
        const t=i/sr, a=t*hz*Math.PI*2;
        wave[Math.round(start*sr)+i]+=.082*Math.min(1,t*45)*Math.exp(-1.28*t)*(Math.sin(a)+.34*Math.sin(2.003*a)+.14*Math.sin(3.01*a));
      }
    }
    const src=ctx.createBufferSource(), gain=ctx.createGain();
    src.buffer=buffer; src.loop=true; src.connect(gain); gain.connect(this.masterGain);
    this.score=src; this.musicGain=gain; src.start();
    this.setRainAmbience(true);
  }
  public scoreLevel(level:number){
    if(this.ctx && this.musicGain) this.musicGain.gain.setTargetAtTime(level,this.ctx.currentTime,.22);
  }
  public buzz(){
    const ctx=this.ensureContext(), out=this.getOutput();
    if(!ctx || !out || ctx.state!=='running')return;
    const osc=ctx.createOscillator(), env=ctx.createGain(), t=ctx.currentTime;
    osc.type='sawtooth'; osc.frequency.value=105; osc.frequency.setValueAtTime(198,t+.042);
    env.gain.value=.063; env.gain.exponentialRampToValueAtTime(.0001,t+.123);
    osc.connect(env).connect(out);osc.start();osc.stop(t+.125);
  }
  private getOutput(): AudioNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;
    return this.fx ? this.masterGain : null;
  }

  public getVolume(): number {
    return this.volume;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(nextVol: number) {
    this.volume = Math.max(0, Math.min(1, nextVol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  /** Try playing an optional registered external .mp3; returns true if invoked */
  private tryPlayExternal(key: FolkloreSfxKey, gainScale = 1): boolean {
    const url = this.externalOverrides[key];
    if (!url || this.muted || !this.fx) return false;
    try {
      const audio = new Audio(url);
      audio.volume = Math.max(0, Math.min(1, this.volume * gainScale));
      audio.play().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  /** 江南细雨白噪音滤波氛围声 */
  public setRainAmbience(active: boolean) {
    this.rainActive = active;
    if (!active || !this.rainEnabled) {
      if (this.rainGain && this.ctx) {
        this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.45);
      }
      return;
    }

    const ctx = this.ensureContext();
    const out = this.masterGain;
    if (!ctx || !out) return;

    if (!this.rainSource) {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      // Pink-tinted rain noise for soft, natural Jiangnan drizzle
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.12) * 0.65;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 1350;
      bandpass.Q.value = 0.65;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 3400;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(bandpass);
      bandpass.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(out);
      source.start();

      this.rainSource = source;
      this.rainGain = gain;
    }

    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(0.095, ctx.currentTime, 0.55);
    }
  }

  /** 大雄宝殿低沉古刹嗡鸣氛围声 */
  public setBossAmbience(active: boolean) {
    this.bossActive = active;
    if (!active) {
      if (this.bossGain && this.ctx) {
        this.bossGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.6);
      }
      return;
    }

    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;

    if (!this.bossOscA) {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      oscA.type = 'sine';
      oscB.type = 'triangle';
      oscA.frequency.value = 64;
      oscB.frequency.value = 65.4; // slow solemn beating

      filter.type = 'lowpass';
      filter.frequency.value = 180;

      gain.gain.value = 0;

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      oscA.start();
      oscB.start();

      this.bossOscA = oscA;
      this.bossOscB = oscB;
      this.bossGain = gain;
    }

    if (this.bossGain) {
      this.bossGain.gain.setTargetAtTime(0.085, ctx.currentTime, 0.7);
    }
  }

  /** 青石板轻重脚步声 */
  public playStep(heavy = false) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = heavy ? 86 : 118;
    osc.frequency.setValueAtTime(baseFreq + Math.random() * 24, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.065);

    gain.gain.setValueAtTime(heavy ? 0.075 : 0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** 黑猫低吼预警声 */
  public playCatGrowl() {
    if (this.muted) return;
    if (this.tryPlayExternal('cat_growl', 0.8)) return;
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    // Low feline growl oscillator
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.34);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  /** 开关 [Q] 灵视的幽暗铜磬嗡鸣 */
  public playSpiritToggle(entering: boolean) {
    if (this.muted) return;
    if (this.tryPlayExternal('spirit_toggle', 0.85)) return;
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const freqs = entering ? [216, 219.5, 434, 648] : [264, 266.2, 528];
    const duration = entering ? 1.15 : 0.72;

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      if (entering) {
        osc.frequency.exponentialRampToValueAtTime(f * 0.74, now + duration);
      } else {
        osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + duration);
      }

      const peak = (entering ? 0.095 : 0.075) / (idx + 1);
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + duration);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    });
  }

  /** 点击《纸嫁衣》木机关的机括咔哒声 */
  public playMechanismClick() {
    if (this.muted) return;
    if (this.tryPlayExternal('mechanism_click', 0.75)) return;
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    // Double wood-clack transient
    [0, 0.048].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(i === 0 ? 310 : 460, now + offset);
      osc.frequency.exponentialRampToValueAtTime(110, now + offset + 0.038);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 920;
      filter.Q.value = 2.0;

      gain.gain.setValueAtTime(0.09, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.045);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now + offset);
      osc.stop(now + offset + 0.05);
    });
  }

  /** 翻阅《灵佛烟火志》与古卷的纸页沙沙声 */
  public playPaperRustle() {
    if (this.muted) return;
    if (this.tryPlayExternal('paper_rustle', 0.75)) return;
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(1500, now + 0.16);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
  }

  /** 破除【血封】与终局破执的浑厚古寺钟声 */
  public playTempleBell(grand = true) {
    if (this.muted) return;
    if (this.tryPlayExternal('temple_bell', 0.95)) return;
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const base = grand ? 110 : 146.8;
    const partials = [
      { ratio: 1.0, amp: 0.18, decay: grand ? 3.8 : 2.5 },
      { ratio: 1.008, amp: 0.14, decay: grand ? 3.6 : 2.3 },
      { ratio: 2.0, amp: 0.085, decay: grand ? 2.6 : 1.7 },
      { ratio: 2.42, amp: 0.06, decay: grand ? 1.9 : 1.3 },
      { ratio: 3.18, amp: 0.038, decay: 1.1 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * p.ratio, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + p.decay);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + p.decay + 0.06);
    });
  }

  /** 贴上朱砂黄符 / 斩断替身契约 */
  public playTalismanSeal() {
    if (this.muted) return;
    if (this.tryPlayExternal('talisman_seal', 0.85)) return;
    this.playPaperRustle();
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.08);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.68);
  }

  /** Boss 红色执念冲击波震荡 */
  public playBossShockwave() {
    if (this.muted) return;
    if (this.tryPlayExternal('boss_shockwave', 0.9)) return;
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(124, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.45);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  /** Backward-compatible UI & puzzle chime router */
  public playChime(type: 'unlock' | 'locked' | 'paper') {
    if (type === 'paper') {
      this.playPaperRustle();
      return;
    }
    if (type === 'locked') {
      this.playMechanismClick();
      return;
    }
    if (this.muted) return;
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.09);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public isRainActive() {
    return this.rainActive;
  }

  public isBossAmbienceActive() {
    return this.bossActive;
  }
}

export const soundManager = new LingfoSoundManager();
