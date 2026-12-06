/**
 * Broadcast 3-Bus Web Audio Mastering & Horror SFX Engine (v4.0 — Exact 533.09s Sync)
 * - Auto-plays user's exact uploaded audio files from public/audio/:
 *   1) Generated Audio December 06, 2026 - 9_54AM.wav (Priority 1, 80Hz HPF + 2.8kHz clarity)
 *   2) Midnight Curiosity.mp3 (0s -> 419.2s, speech-pocket -4dB @ 2.2kHz, smooth -14dB voice ducking)
 *   3) Ghost Encounter.mp3 (crossfades smoothly in at 419.2s footsteps cue!)
 * - Layers pinpoint realistic horror SFX locked to exact Hindi dialogue moments:
 *   0-110.5s Jeep engine + wet night crickets -> 110.5s Brake & engine stop ->
 *   132.0s Distant thunder -> 354.5s Heavy iron gate screech -> 388.0s Lantern rattle & snuff ->
 *   419.2s Heavy footsteps + metallic chain drag + boom -> 440.1s Ghost reveal thunder ->
 *   462.7s Sprint heartbeat -> 506.0s Heavy breathing behind Chantu + horror lantern sting!
 */

const DB_NAME = 'desi_horror_studio_audio_v3';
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

  private windSrc: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private jeepSrc: OscillatorNode | null = null;
  private jeepOsc2: OscillatorNode | null = null;
  private jeepGain: GainNode | null = null;
  private cricketTimer: number | null = null;

  private isPlaying = false;
  private muted = false;
  private volume = 0.92;
  private triggeredSfx = new Set<string>();
  private lastT = -1;

  public unlockSync(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -2.5;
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
    this.playSubBoom(0.5);
    this.playThunderCrack(0.4);
  }

  public async decodeTrack(
    slot: 'voiceover' | 'bgm1' | 'bgm2',
    arrayBuffer: ArrayBuffer
  ): Promise<{ duration: number }> {
    const ctx = this.unlockSync();
    const buf = await ctx.decodeAudioData(arrayBuffer.slice(0));
    if (slot === 'voiceover') this.voBuf = buf;
    else if (slot === 'bgm1') this.bgm1Buf = buf;
    else this.bgm2Buf = buf;
    return { duration: buf.duration };
  }

  public startAt(timeSec: number) {
    this.stop();
    const ctx = this.unlockSync();
    if (!this.masterGain) return;
    this.isPlaying = true;
    this.triggeredSfx.clear();
    this.lastT = timeSec;

    // 1. Voiceover Track (Priority 1 — Broadcast clarity: 80Hz HPF + 2.8kHz presence)
    if (this.voBuf && timeSec < this.voBuf.duration) {
      const src = ctx.createBufferSource();
      src.buffer = this.voBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 80;
      const presence = ctx.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.value = 2800;
      presence.gain.value = 2.5;
      const g = ctx.createGain();
      g.gain.value = 1.2;
      src.connect(hp);
      hp.connect(presence);
      presence.connect(g);
      g.connect(this.masterGain);
      src.start(0, Math.max(0, timeSec));
      this.voSrc = src;
    }

    // 2. BGM 1 (Midnight Curiosity.mp3) — Speech-pocket EQ dip -4dB @ 2.2kHz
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
      g.gain.value = timeSec < 419.2 ? 0.24 : 0.0001;
      src.connect(eq);
      eq.connect(g);
      g.connect(this.masterGain);
      src.start(0, timeSec % this.bgm1Buf.duration);
      this.bgm1Src = src;
      this.bgm1Gain = g;
    }

    // 3. BGM 2 (Ghost Encounter.mp3) — Crossfades smoothly in at 419.2s (heavy footsteps & chains!)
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
      g.gain.value = timeSec >= 419.2 ? 0.3 : 0.0001;
      src.connect(eq);
      eq.connect(g);
      g.connect(this.masterGain);
      const offset = timeSec >= 419.2 ? (timeSec - 419.2) % this.bgm2Buf.duration : 0;
      src.start(0, offset);
      this.bgm2Src = src;
      this.bgm2Gain = g;
    }

    // 4. Subtle Cold Night Wind Ambience
    const noiseLen = ctx.sampleRate * 4;
    const nBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = nBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < noiseLen; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.055 * w) / 1.055;
      data[i] = last * 3.5;
    }
    const wind = ctx.createBufferSource();
    wind.buffer = nBuf;
    wind.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 540;
    bp.Q.value = 1.7;
    const wg = ctx.createGain();
    wg.gain.value = 0.09;
    wind.connect(bp);
    bp.connect(wg);
    wg.connect(this.masterGain);
    wind.start();
    this.windSrc = wind;
    this.windGain = wg;

    // 5. Jeep Engine Hum (active 0.0s -> 110.5s, fades cleanly on engine shutoff!)
    const j1 = ctx.createOscillator();
    const j2 = ctx.createOscillator();
    j1.type = 'sawtooth';
    j2.type = 'triangle';
    j1.frequency.value = 104;
    j2.frequency.value = 156;
    const jf = ctx.createBiquadFilter();
    jf.type = 'bandpass';
    jf.frequency.value = 230;
    jf.Q.value = 1.3;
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

    // 6. Midnight Forest Crickets (subtle background realism)
    this.cricketTimer = window.setInterval(() => {
      if (this.isPlaying && !this.muted) this.playCricketChirp();
    }, 2600);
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
    this.voSrc = this.bgm1Src = this.bgm2Src = this.windSrc = null;
    this.jeepSrc = this.jeepOsc2 = null;
  }

  public syncFrame(t: number, _beats: any[], speechAmp: number) {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    if (Math.abs(t - this.lastT) > 0.8) {
      this.triggeredSfx.clear();
    }
    this.lastT = t;

    // A. Jeep Engine Purr (0.0s -> 109.0s full, smoothly shuts off 109.0s -> 111.5s!)
    let jeepVol = 0.0;
    if (t < 109.0) jeepVol = 0.075;
    else if (t < 111.5) jeepVol = 0.075 * (1 - (t - 109.0) / 2.5);
    if (this.jeepGain) this.jeepGain.gain.setTargetAtTime(jeepVol, now, 0.12);

    // B. Dynamic BGM Crossfade (Midnight Curiosity -> Ghost Encounter at 419.2s) + Smooth Voice Ducking!
    const switchT = 419.2;
    const climaxMix = t >= switchT ? Math.min(1, (t - switchT) / 3.2) : 0;

    // Ducking curve: -14dB under active narration (0.18), swells nicely during dramatic pauses & outro (0.38)!
    const isSpeaking = speechAmp > 0.1;
    const isOutro = t >= 515.0;
    const targetBed = isOutro ? 0.36 : isSpeaking ? 0.17 : 0.34;

    if (this.bgm1Gain) {
      this.bgm1Gain.gain.setTargetAtTime(Math.max(0.0001, (1 - climaxMix) * targetBed), now, isSpeaking ? 0.16 : 0.42);
    }
    if (this.bgm2Gain) {
      this.bgm2Gain.gain.setTargetAtTime(Math.max(0.0001, climaxMix * (targetBed * 1.15)), now, isSpeaking ? 0.16 : 0.42);
    }

    // C. Exact Spoken-Word Locked Horror SFX Cues!
    const triggerOnce = (key: string, targetT: number, fn: () => void) => {
      if (t >= targetT && t < targetT + 0.5 && !this.triggeredSfx.has(key)) {
        this.triggeredSfx.add(key);
        fn();
      }
    };

    // 132.0s: Distant thunder rumble when Chantu begins the 100-year Kali Ghati curse
    triggerOnce('lore_thunder', 132.0, () => this.playThunderCrack(0.36));

    // 354.5s: Heavy rusted iron gate screech ("डरावनी चरमराहट गूंज उठी")
    triggerOnce('gate_creak', 354.5, () => this.playIronGateCreak());

    // 388.0s: Cursed lantern shakes & snuffs out ("तेज़ी से हिली और बुझ गई")
    triggerOnce('lantern_snuff', 388.0, () => this.playLanternSnuff());

    // 419.2s: Heavy footsteps + metallic chain dragging + sub boom ("भारी कदमों की आवाज़... ज़ंजीर")
    triggerOnce('footsteps_boom', 419.2, () => this.playSubBoom(0.5));
    for (let i = 0; i < 6; i++) {
      triggerOnce(`heavy_step_${i}`, 420.0 + i * 1.45, () => this.playHeavyFootstep());
    }
    triggerOnce('chain_drag', 425.0, () => this.playChainScrape());

    // 440.1s: Towering Ghost emerges from mist + thunder crack
    triggerOnce('ghost_reveal_thunder', 440.1, () => {
      this.playSubBoom(0.62);
      this.playThunderCrack(0.48);
    });

    // 463.0s: Panicked sprint footsteps & pounding heartbeat
    for (let i = 0; i < 8; i++) {
      triggerOnce(`heartbeat_${i}`, 463.0 + i * 0.65, () => this.playHeartbeat());
    }

    // 505.8s: Heavy breathing behind Chantu + yellow lantern horror sting!
    triggerOnce('cliffhanger_sting', 505.8, () => {
      this.playSubBoom(0.68);
      this.playHorrorSting();
    });
  }

  private playCricketChirp() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    for (let pulse = 0; pulse < 3; pulse++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 3850 + (pulse % 2) * 140;
      const g = this.ctx.createGain();
      const t0 = now + pulse * 0.075;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.018, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.06);
    }
  }

  private playThunderCrack(vol = 0.45) {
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
    lp.frequency.setValueAtTime(920, now);
    lp.frequency.exponentialRampToValueAtTime(150, now + 2.2);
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
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.linearRampToValueAtTime(560, now + 0.7);
    osc.frequency.linearRampToValueAtTime(370, now + 1.5);
    osc.frequency.linearRampToValueAtTime(460, now + 2.2);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 880;
    bp.Q.value = 6.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.3);

    osc.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 2.35);
  }

  private playLanternSnuff() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.42);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(280, now + 0.36);
    const g = this.ctx.createGain();
    g.gain.value = 0.36;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  private playChainScrape() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 1.4);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / len) * (0.5 + 0.5 * Math.sin(i * 0.08));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 4.5;
    const g = this.ctx.createGain();
    g.gain.value = 0.16;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  private playSubBoom(gainAmt = 0.55) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 1.0);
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
    osc.frequency.setValueAtTime(168, now);
    osc.frequency.exponentialRampToValueAtTime(54, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  private playHeartbeat() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [0, 0.18].forEach((offset, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 110 : 88, now + offset);
      osc.frequency.exponentialRampToValueAtTime(42, now + offset + 0.14);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(idx === 0 ? 0.34 : 0.24, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.18);
    });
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
      bp.frequency.value = 1350;
      bp.Q.value = 2.5;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.15);
    });
  }
}
