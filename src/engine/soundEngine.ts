/**
 * Real-Time 3-Bus Web Audio Horror Sound & Mastering Engine (Laptop-Speaker Optimized)
 * - Unlocks AudioContext synchronously on first user gesture so Chrome NEVER silences audio.
 * - Auto-checks `/audio/voiceover.wav`, `/audio/bgm_suspense.mp3`, `/audio/bgm_climax.mp3` if placed in repo `public/audio/`.
 * - Also saves user-loaded files in IndexedDB so they persist across refreshes.
 * - Built-in rich horror ambience (crickets, cold howling wind, tense D-minor horror strings/drone,
 *   audible Jeep engine, thunder rumbles, iron gate screech, lantern whoosh, heavy boots + chain drag, jumpscare sting)
 *   tuned to 160Hz–4kHz so it sounds crisp and scary even on small laptop speakers!
 */

const DB_NAME = 'desi_horror_studio_audio_v2';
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
  try {
    const db = await openDB();
    const buf = await file.arrayBuffer();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ name: file.name, type: file.type, data: buf }, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {}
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

  private bgm1Gain: GainNode | null = null;
  private bgm2Gain: GainNode | null = null;

  // Continuous horror atmosphere & Jeep nodes
  private windSrc: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private droneNodes: AudioNode[] = [];
  private droneGain: GainNode | null = null;
  private jeepSrc: OscillatorNode | null = null;
  private jeepOsc2: OscillatorNode | null = null;
  private jeepGain: GainNode | null = null;
  private cricketTimer: number | null = null;

  private isPlaying = false;
  private muted = false;
  private volume = 0.9;
  private triggeredSfx = new Set<string>();
  private lastT = -1;

  /**
   * Call synchronously inside any click/keydown handler to guarantee Chrome unlocks Web Audio.
   */
  public unlockSync(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -3;
      limiter.ratio.value = 10;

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

  public getState(): string {
    return this.ctx ? this.ctx.state : 'uninitialized';
  }

  public getOutputStream(): MediaStream | null {
    this.unlockSync();
    return this.mediaDest ? this.mediaDest.stream : null;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
  }

  public playTestChime() {
    this.unlockSync();
    this.playSubBoom(0.55);
    this.playThunderCrack(0.45);
  }

  public async decodeTrack(
    slot: 'voiceover' | 'bgm1' | 'bgm2',
    arrayBuffer: ArrayBuffer
  ): Promise<{ duration: number; envelope?: number[] }> {
    const ctx = this.unlockSync();
    const buf = await ctx.decodeAudioData(arrayBuffer.slice(0));
    if (slot === 'voiceover') {
      this.voBuf = buf;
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
      const norm = raw.map((x) => Math.min(1, Number((x / (peak * 0.6)).toFixed(3))));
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
    const ctx = this.unlockSync();
    if (!this.masterGain) return;
    this.isPlaying = true;
    this.triggeredSfx.clear();
    this.lastT = timeSec;

    // 1. Voiceover Track (Priority 1 — loud, crisp)
    if (this.voBuf && timeSec < this.voBuf.duration) {
      const src = ctx.createBufferSource();
      src.buffer = this.voBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 85;
      const presence = ctx.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.value = 2800;
      presence.gain.value = 2.5;
      const g = ctx.createGain();
      g.gain.value = 1.15;
      src.connect(hp);
      hp.connect(presence);
      presence.connect(g);
      g.connect(this.masterGain);
      src.start(0, Math.max(0, timeSec));
      this.voSrc = src;
    }

    // 2. BGM 1 (Midnight Curiosity)
    if (this.bgm1Buf) {
      const src = ctx.createBufferSource();
      src.buffer = this.bgm1Buf;
      src.loop = true;
      const eq = ctx.createBiquadFilter();
      eq.type = 'peaking';
      eq.frequency.value = 2200;
      eq.Q.value = 1.2;
      eq.gain.value = -4.0;
      const g = ctx.createGain();
      g.gain.value = this.voBuf ? 0.28 : 0.55;
      src.connect(eq);
      eq.connect(g);
      g.connect(this.masterGain);
      src.start(0, timeSec % this.bgm1Buf.duration);
      this.bgm1Src = src;
      this.bgm1Gain = g;
    }

    // 3. BGM 2 (Ghost Encounter)
    if (this.bgm2Buf) {
      const src = ctx.createBufferSource();
      src.buffer = this.bgm2Buf;
      src.loop = true;
      const eq = ctx.createBiquadFilter();
      eq.type = 'peaking';
      eq.frequency.value = 2200;
      eq.Q.value = 1.2;
      eq.gain.value = -4.0;
      const g = ctx.createGain();
      g.gain.value = 0.0001;
      src.connect(eq);
      eq.connect(g);
      g.connect(this.masterGain);
      src.start(0, timeSec % this.bgm2Buf.duration);
      this.bgm2Src = src;
      this.bgm2Gain = g;
    }

    // 4. Cold Howling Night Forest Wind (Audible 350Hz–1.1kHz bandpass on laptop speakers!)
    const noiseLen = ctx.sampleRate * 4;
    const nBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = nBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < noiseLen; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.06 * w) / 1.06;
      data[i] = last * 3.8;
    }
    const wind = ctx.createBufferSource();
    wind.buffer = nBuf;
    wind.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 580;
    bp.Q.value = 1.8;
    const wg = ctx.createGain();
    wg.gain.value = this.voBuf ? 0.14 : 0.24;
    wind.connect(bp);
    bp.connect(wg);
    wg.connect(this.masterGain);
    wind.start();
    this.windSrc = wind;
    this.windGain = wg;

    // 5. Eerie D-Minor Horror String/Organ Pad (146Hz + 220Hz + 311Hz dissonant tension — clearly audible on laptops!)
    const dg = ctx.createGain();
    dg.gain.value = this.bgm1Buf ? 0.0 : 0.18;
    const df = ctx.createBiquadFilter();
    df.type = 'lowpass';
    df.frequency.value = 780;
    df.connect(dg);
    dg.connect(this.masterGain);
    this.droneGain = dg;

    const freqs = [146.83, 220.0, 293.66, 311.13]; // D3, A3, D4, Eb4 (spooky minor 2nd horror rub!)
    this.droneNodes = [];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = f;
      const og = ctx.createGain();
      og.gain.value = idx === 3 ? 0.12 : 0.22;
      osc.connect(og);
      og.connect(df);
      osc.start();
      this.droneNodes.push(osc, og);
    });

    // 6. Audible Vintage Jeep Engine Purr (110Hz + 165Hz harmonics so laptop speakers reproduce it!)
    const j1 = ctx.createOscillator();
    const j2 = ctx.createOscillator();
    j1.type = 'sawtooth';
    j2.type = 'square';
    j1.frequency.value = 108;
    j2.frequency.value = 162;
    const jf = ctx.createBiquadFilter();
    jf.type = 'bandpass';
    jf.frequency.value = 240;
    jf.Q.value = 1.4;
    const jg = ctx.createGain();
    jg.gain.value = 0.0;
    j1.connect(jf);
    j2.connect(jf);
    jf.connect(jg);
    jg.connect(this.masterGain);
    j1.start();
    j2.start();
    this.jeepSrc = j1;
    this.jeepOsc2 = j2;
    this.jeepGain = jg;

    // 7. Night Forest Crickets Chirp Loop (3.9kHz — immediate midnight forest realism!)
    this.cricketTimer = window.setInterval(() => {
      if (this.isPlaying && !this.muted) this.playCricketChirp();
    }, 2400);
  }

  public stop() {
    this.isPlaying = false;
    if (this.cricketTimer !== null) {
      clearInterval(this.cricketTimer);
      this.cricketTimer = null;
    }
    const stopNode = (n: any) => {
      try {
        n?.stop?.();
        n?.disconnect?.();
      } catch {}
    };
    stopNode(this.voSrc);
    stopNode(this.bgm1Src);
    stopNode(this.bgm2Src);
    stopNode(this.windSrc);
    stopNode(this.jeepSrc);
    stopNode(this.jeepOsc2);
    this.droneNodes.forEach(stopNode);
    this.droneNodes = [];
    this.voSrc = this.bgm1Src = this.bgm2Src = this.windSrc = null;
    this.jeepSrc = this.jeepOsc2 = null;
  }

  public syncFrame(t: number, beats: any[], speechAmp: number) {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    if (Math.abs(t - this.lastT) > 0.8) {
      this.triggeredSfx.clear();
    }
    this.lastT = t;

    const findMode = (m: string) => beats.find((b) => b.mode === m);
    const arrival = findMode('gate_arrival');
    const gateOpen = findMode('gate_open_enter');
    const lanternWalk = findMode('compound_walk');
    const ghostReveal = findMode('ghost_reveal');
    const scareBeat = findMode('cliffhanger_scare');

    // A. Jeep Engine Purr during Driving Beats
    let jeepVol = 0.0;
    if (arrival) {
      if (t < arrival.start) jeepVol = this.voBuf ? 0.09 : 0.16;
      else if (t < arrival.start + 4.5) jeepVol = (this.voBuf ? 0.09 : 0.16) * (1 - (t - arrival.start) / 4.5);
    }
    if (this.jeepGain) this.jeepGain.gain.setTargetAtTime(jeepVol, now, 0.12);

    // B. BGM Crossfade at Ghost Reveal + Sidechain Ducking under Voiceover
    const switchT = ghostReveal ? ghostReveal.start : 380;
    const climaxMix = t >= switchT ? Math.min(1, (t - switchT) / 3.0) : 0;
    const duckFactor = this.voBuf ? (speechAmp > 0.11 ? 0.22 : 0.44) : 0.62;

    if (this.bgm1Gain) {
      this.bgm1Gain.gain.setTargetAtTime(Math.max(0.0001, (1 - climaxMix) * duckFactor), now, 0.2);
    }
    if (this.bgm2Gain) {
      this.bgm2Gain.gain.setTargetAtTime(Math.max(0.0001, climaxMix * (duckFactor * 1.18)), now, 0.2);
    }
    if (this.droneGain && !this.bgm1Buf) {
      this.droneGain.gain.setTargetAtTime(climaxMix > 0.1 ? 0.26 : 0.16, now, 0.25);
    }

    // C. Pinpoint Horror SFX Events
    const triggerOnce = (key: string, targetT: number, fn: () => void) => {
      if (t >= targetT && t < targetT + 0.5 && !this.triggeredSfx.has(key)) {
        this.triggeredSfx.add(key);
        fn();
      }
    };

    if (arrival) triggerOnce('thunder_arrival', arrival.start + 1.2, () => this.playThunderCrack(0.5));
    if (gateOpen) triggerOnce('gate_creak', gateOpen.start + 0.35, () => this.playIronGateCreak());
    if (lanternWalk) {
      const snuffT = lanternWalk.start + (lanternWalk.end - lanternWalk.start) * 0.52;
      triggerOnce('lantern_snuff', snuffT, () => this.playLanternSnuff());
    }
    if (ghostReveal) {
      triggerOnce('ghost_thunder', ghostReveal.start + 0.2, () => {
        this.playSubBoom(0.65);
        this.playThunderCrack(0.55);
      });
      for (let i = 0; i < 6; i++) {
        triggerOnce(`ghost_step_${i}`, ghostReveal.start + 1.4 + i * 1.4, () => this.playHeavyFootstep());
      }
    }
    if (scareBeat) {
      const stingT = scareBeat.start + (scareBeat.end - scareBeat.start) * 0.55;
      triggerOnce('cliffhanger_sting', stingT, () => {
        this.playSubBoom(0.75);
        this.playHorrorSting();
      });
    }
  }

  private playCricketChirp() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const baseGain = this.voBuf ? 0.025 : 0.045;
    for (let pulse = 0; pulse < 3; pulse++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 3850 + (pulse % 2) * 140;
      const g = this.ctx.createGain();
      const t0 = now + pulse * 0.075;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(baseGain, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.06);
    }
  }

  private playThunderCrack(vol = 0.5) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 2.4);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.exp((-2.2 * i) / len) * (1 + 0.35 * Math.sin(i * 0.003));
      d[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(950, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 2.2);
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  private playIronGateCreak() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.linearRampToValueAtTime(590, now + 0.65);
    osc.frequency.linearRampToValueAtTime(390, now + 1.4);
    osc.frequency.linearRampToValueAtTime(480, now + 2.1);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 920;
    bp.Q.value = 6.0;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.25);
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
    const len = Math.floor(this.ctx.sampleRate * 0.4);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(320, now + 0.35);
    const g = this.ctx.createGain();
    g.gain.value = 0.42;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  private playSubBoom(gainAmt = 0.6) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 1.0);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainAmt, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.2);
  }

  private playHeavyFootstep() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  private playHorrorSting() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [523.25, 554.37, 740.0].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.85);
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      bp.Q.value = 2.5;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.15);
    });
  }
}
