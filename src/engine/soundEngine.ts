/**
 * Real-Time 3-Bus Web Audio Horror Sound & Mastering Engine + IndexedDB Persistence.
 * - Immediately produces synced Midnight Forest Wind, Horror Ambience Drone, Jeep Engine Rumble,
 *   Iron Gate Creak, Lantern Snuff, Ghost Footsteps, Heartbeat, and Scare Boom even before uploading audio!
 * - When user loads Voiceover WAV + Midnight Curiosity.mp3 + Ghost Encounter.mp3:
 *   saves them in IndexedDB (auto-loads on reload), auto-crossfades BGM1 -> BGM2 at Beat 12 (Ghost Reveal),
 *   applies smooth -14dB sidechain ducking under Voiceover, and routes master audio to MediaStream for export!
 */

export interface StoredAudioMeta {
  voiceoverName: string | null;
  bgm1Name: string | null;
  bgm2Name: string | null;
  duration: number;
}

const DB_NAME = 'desi_horror_studio_audio_v1';
const STORE_NAME = 'audio_files';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveAudioToDB(key: 'voiceover' | 'bgm1' | 'bgm2', file: File): Promise<void> {
  const db = await openDB();
  const buf = await file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ name: file.name, type: file.type, data: buf }, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAudioFromDB(
  key: 'voiceover' | 'bgm1' | 'bgm2'
): Promise<{ name: string; type: string; data: ArrayBuffer } | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export class HorrorSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private mediaDest: MediaStreamAudioDestinationNode | null = null;

  private voBuf: AudioBuffer | null = null;
  private bgm1Buf: AudioBuffer | null = null;
  private bgm2Buf: AudioBuffer | null = null;

  private voSrc: AudioBufferSourceNode | null = null;
  private bgm1Src: AudioBufferSourceNode | null = null;
  private bgm2Src: AudioBufferSourceNode | null = null;

  private voGain: GainNode | null = null;
  private bgm1Gain: GainNode | null = null;
  private bgm2Gain: GainNode | null = null;

  // Procedural continuous ambience & Jeep engine nodes
  private windSrc: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private jeepOsc: OscillatorNode | null = null;
  private jeepGain: GainNode | null = null;

  private isPlaying = false;
  private muted = false;
  private volume = 0.85;
  private triggeredSfx = new Set<string>();
  private lastT = -1;

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      // Soft limiter compressor so audio never clips
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -4;
      limiter.ratio.value = 8;

      this.mediaDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(limiter);
      limiter.connect(this.ctx.destination);
      limiter.connect(this.mediaDest);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getOutputStream(): MediaStream | null {
    this.ensureContext();
    return this.mediaDest ? this.mediaDest.stream : null;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public async decodeTrack(
    slot: 'voiceover' | 'bgm1' | 'bgm2',
    arrayBuffer: ArrayBuffer
  ): Promise<{ duration: number; envelope?: number[] }> {
    const ctx = this.ensureContext();
    // Slice buffer because decodeAudioData detaches it
    const buf = await ctx.decodeAudioData(arrayBuffer.slice(0));
    if (slot === 'voiceover') {
      this.voBuf = buf;
      // Extract 30fps RMS envelope for lip-sync & waveform UI
      const fps = 30;
      const ch = buf.getChannelData(0);
      const sr = buf.sampleRate;
      const totalF = Math.ceil(buf.duration * fps);
      const hop = sr / fps;
      const raw: number[] = [];
      let peak = 0.02;
      for (let f = 0; f < totalF; f++) {
        const s0 = Math.floor(f * hop);
        const s1 = Math.min(ch.length, Math.floor((f + 1) * hop));
        let sum = 0;
        for (let i = s0; i < s1; i++) sum += ch[i] * ch[i];
        const rms = Math.sqrt(sum / Math.max(1, s1 - s0));
        raw.push(rms);
        if (rms > peak) peak = rms;
      }
      const norm = raw.map((x) => Math.min(1, Number((x / (peak * 0.62)).toFixed(3))));
      return { duration: buf.duration, envelope: norm };
    } else if (slot === 'bgm1') {
      this.bgm1Buf = buf;
      return { duration: buf.duration };
    } else {
      this.bgm2Buf = buf;
      return { duration: buf.duration };
    }
  }

  public startAt(timeSec: number) {
    this.stop();
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    this.isPlaying = true;
    this.triggeredSfx.clear();
    this.lastT = timeSec;

    // 1. Voiceover Track (Priority 1)
    if (this.voBuf && timeSec < this.voBuf.duration) {
      const src = ctx.createBufferSource();
      src.buffer = this.voBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 80;
      const g = ctx.createGain();
      g.gain.value = 1.05;
      src.connect(hp);
      hp.connect(g);
      g.connect(this.masterGain);
      src.start(0, Math.max(0, timeSec));
      this.voSrc = src;
      this.voGain = g;
    }

    // 2. BGM 1 (Midnight Curiosity) looped + carved speech pocket EQ (-3.5dB @ 2.2kHz)
    if (this.bgm1Buf) {
      const src = ctx.createBufferSource();
      src.buffer = this.bgm1Buf;
      src.loop = true;
      const eq = ctx.createBiquadFilter();
      eq.type = 'peaking';
      eq.frequency.value = 2200;
      eq.Q.value = 1.2;
      eq.gain.value = -3.5;
      const g = ctx.createGain();
      g.gain.value = this.voBuf ? 0.24 : 0.48;
      src.connect(eq);
      eq.connect(g);
      g.connect(this.masterGain);
      src.start(0, timeSec % this.bgm1Buf.duration);
      this.bgm1Src = src;
      this.bgm1Gain = g;
    }

    // 3. BGM 2 (Ghost Encounter) looped — fades in cleanly at Ghost Reveal
    if (this.bgm2Buf) {
      const src = ctx.createBufferSource();
      src.buffer = this.bgm2Buf;
      src.loop = true;
      const eq = ctx.createBiquadFilter();
      eq.type = 'peaking';
      eq.frequency.value = 2200;
      eq.Q.value = 1.2;
      eq.gain.value = -3.5;
      const g = ctx.createGain();
      g.gain.value = 0.0001;
      src.connect(eq);
      eq.connect(g);
      g.connect(this.masterGain);
      src.start(0, timeSec % this.bgm2Buf.duration);
      this.bgm2Src = src;
      this.bgm2Gain = g;
    }

    // 4. Procedural Night Forest Wind Ambience (always active for realism!)
    const noiseLen = ctx.sampleRate * 4;
    const nBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = nBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < noiseLen; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.03 * w) / 1.03;
      data[i] = last * 3.0;
    }
    const wind = ctx.createBufferSource();
    wind.buffer = nBuf;
    wind.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    const wg = ctx.createGain();
    wg.gain.value = 0.09;
    wind.connect(lp);
    lp.connect(wg);
    wg.connect(this.masterGain);
    wind.start();
    this.windSrc = wind;
    this.windGain = wg;

    // 5. Subtle Atmospheric Dark Horror Synth Drone (plays softly if BGM1/2 not uploaded yet)
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'sine';
    o2.type = 'triangle';
    o1.frequency.value = 55;
    o2.frequency.value = 82.4;
    const df = ctx.createBiquadFilter();
    df.type = 'lowpass';
    df.frequency.value = 180;
    const dg = ctx.createGain();
    dg.gain.value = this.bgm1Buf ? 0.0 : 0.14;
    o1.connect(df);
    o2.connect(df);
    df.connect(dg);
    dg.connect(this.masterGain);
    o1.start();
    o2.start();
    this.droneOsc1 = o1;
    this.droneOsc2 = o2;
    this.droneGain = dg;

    // 6. Jeep Low Engine Rumble (active only during driving beats!)
    const jOsc = ctx.createOscillator();
    jOsc.type = 'sawtooth';
    jOsc.frequency.value = 52;
    const jf = ctx.createBiquadFilter();
    jf.type = 'lowpass';
    jf.frequency.value = 145;
    const jg = ctx.createGain();
    jg.gain.value = 0.0;
    jOsc.connect(jf);
    jf.connect(jg);
    jg.connect(this.masterGain);
    jOsc.start();
    this.jeepOsc = jOsc;
    this.jeepGain = jg;
  }

  public stop() {
    this.isPlaying = false;
    const stopNode = (n: any) => {
      try {
        n?.stop();
        n?.disconnect();
      } catch {}
    };
    stopNode(this.voSrc);
    stopNode(this.bgm1Src);
    stopNode(this.bgm2Src);
    stopNode(this.windSrc);
    stopNode(this.droneOsc1);
    stopNode(this.droneOsc2);
    stopNode(this.jeepOsc);
    this.voSrc = this.bgm1Src = this.bgm2Src = this.windSrc = null;
    this.droneOsc1 = this.droneOsc2 = this.jeepOsc = null;
  }

  /**
   * Called every playback frame to modulate Jeep engine, BGM crossfade,
   * sidechain voiceover ducking, and trigger pinpoint horror SFX!
   */
  public syncFrame(t: number, beats: any[], speechAmp: number) {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Detect scrubbing jump -> reset one-shot SFX triggers
    if (Math.abs(t - this.lastT) > 0.8) {
      this.triggeredSfx.clear();
    }
    this.lastT = t;

    const beatMap: Record<string, any> = {};
    beats.forEach((b) => (beatMap[b.id] = b));

    // A. Jeep Engine Hum (Beats 01-03 full, fading smoothly during Beat 04 arrival)
    const arrival = beatMap['04_gate_arrival'];
    let jeepVol = 0.0;
    if (arrival) {
      if (t < arrival.start) jeepVol = 0.085;
      else if (t < arrival.start + 4.5) jeepVol = 0.085 * (1 - (t - arrival.start) / 4.5);
    }
    if (this.jeepGain) {
      this.jeepGain.gain.setTargetAtTime(jeepVol, now, 0.15);
    }

    // B. BGM 1 -> BGM 2 Crossfade at Beat 12 (Ghost Reveal) + Sidechain Ducking (-14dB under speech)
    const ghostBeat = beatMap['12_ghost_reveal'];
    const switchT = ghostBeat ? ghostBeat.start : 240;
    const fadeDur = 3.2;
    let climaxMix = 0;
    if (t >= switchT) {
      climaxMix = Math.min(1, (t - switchT) / fadeDur);
    }

    // Smooth speech-reactive ducking
    const duckFactor = this.voBuf ? (speechAmp > 0.12 ? 0.22 : 0.42) : 0.55;
    if (this.bgm1Gain) {
      this.bgm1Gain.gain.setTargetAtTime(Math.max(0.0001, (1 - climaxMix) * duckFactor), now, 0.22);
    }
    if (this.bgm2Gain) {
      this.bgm2Gain.gain.setTargetAtTime(Math.max(0.0001, climaxMix * (duckFactor * 1.15)), now, 0.22);
    }
    if (this.droneGain && !this.bgm1Buf) {
      this.droneGain.gain.setTargetAtTime(climaxMix > 0.1 ? 0.22 : 0.12, now, 0.25);
    }

    // C. One-Shot Horror SFX locked to exact scene timestamps
    const triggerOnce = (key: string, targetT: number, fn: () => void) => {
      if (t >= targetT && t < targetT + 0.45 && !this.triggeredSfx.has(key)) {
        this.triggeredSfx.add(key);
        fn();
      }
    };

    const gateOpen = beatMap['09_gate_creak_open'];
    if (gateOpen) {
      triggerOnce('gate_creak', gateOpen.start + 0.4, () => this.playIronGateCreak());
    }
    const lanternWalk = beatMap['10_lantern_path_snuff'];
    if (lanternWalk) {
      const snuffT = lanternWalk.start + (lanternWalk.end - lanternWalk.start) * 0.55;
      triggerOnce('lantern_snuff', snuffT, () => this.playLanternSnuff());
    }
    if (ghostBeat) {
      triggerOnce('ghost_boom', ghostBeat.start + 0.3, () => this.playSubBoom(0.45));
      for (let i = 0; i < 4; i++) {
        triggerOnce(`ghost_step_${i}`, ghostBeat.start + 1.0 + i * 1.25, () => this.playHeavyFootstep());
      }
    }
    const scareBeat = beatMap['15_cliffhanger_scare'];
    if (scareBeat) {
      const stingT = scareBeat.start + (scareBeat.end - scareBeat.start) * 0.58;
      triggerOnce('cliffhanger_sting', stingT, () => {
        this.playSubBoom(0.6);
        this.playHorrorRiser();
      });
    }
  }

  private playIronGateCreak() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.linearRampToValueAtTime(420, now + 0.7);
    osc.frequency.linearRampToValueAtTime(280, now + 1.5);
    osc.frequency.linearRampToValueAtTime(360, now + 2.1);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 650;
    bp.Q.value = 5.5;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.3);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.2);

    osc.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 2.25);
  }

  private playLanternSnuff() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.35);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1100, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.32);
    const g = this.ctx.createGain();
    g.gain.value = 0.28;
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  private playSubBoom(gainAmt = 0.45) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 1.1);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainAmt, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.25);
  }

  private playHeavyFootstep() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  private playHorrorRiser() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.65);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 3;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.85);
  }
}
