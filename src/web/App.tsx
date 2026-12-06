import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { KaliGhatiComposition } from '../remotion/KaliGhatiComposition';
import { DEFAULT_TIMELINE } from '../engine/timeline.js';
import { HorrorSoundEngine, loadAudioFromDB, saveAudioToDB } from '../engine/soundEngine';

function rescaleTimeline(baseTimeline: typeof DEFAULT_TIMELINE, newDuration: number) {
  const ratio = newDuration / (baseTimeline.duration || 533.09);
  return {
    ...baseTimeline,
    duration: Number(newDuration.toFixed(2)),
    beats: baseTimeline.beats.map((b: any) => {
      const next: any = {
        ...b,
        start: Number((b.start * ratio).toFixed(2)),
        end: Number((b.end * ratio).toFixed(2)),
      };
      if (b.altSpeakers) {
        next.altSpeakers = b.altSpeakers.map((s: any) => ({
          ...s,
          t: Number((s.t * ratio).toFixed(2)),
        }));
      }
      if (b.showOutroCard) {
        next.showOutroCard = [Number((next.start + 0.5).toFixed(2)), Number(newDuration.toFixed(2))];
      }
      return next;
    }),
  };
}

function formatTimecode(frame: number, fps: number): string {
  const totalSec = Math.floor(frame / fps);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const f = frame % fps;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
}

export const App: React.FC = () => {
  const playerRef = useRef<PlayerRef | null>(null);
  const soundRef = useRef<HorrorSoundEngine | null>(null);
  const engineRef = useRef<any>(null);
  const timelineBarRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const [timeline, setTimeline] = useState(DEFAULT_TIMELINE);
  const [speechEnvelope, setSpeechEnvelope] = useState<number[]>([]);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [showEndCard, setShowEndCard] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [activeModal, setActiveModal] = useState<'none' | 'audio' | 'models'>('none');

  const [voName, setVoName] = useState<string | null>(null);
  const [bgm1Name, setBgm1Name] = useState<string | null>(null);
  const [bgm2Name, setBgm2Name] = useState<string | null>(null);
  const [loadedModels, setLoadedModels] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string>('');

  const fps = timeline.fps || 30;
  const durationInFrames = useMemo(
    () => Math.max(30, Math.ceil((timeline.duration || 533.09) * fps)),
    [timeline.duration, fps]
  );

  // Initialize SoundEngine + Global First-Click Audio Unlock + Auto-Restore from /audio/ or IndexedDB
  useEffect(() => {
    const engine = new HorrorSoundEngine();
    soundRef.current = engine;

    const unlockOnGesture = () => engine.unlockSync();
    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });

    (async () => {
      // Try static /audio/ files first (if user committed them to public/audio/), else fall back to IndexedDB
      const tryStatic = async (slot: 'voiceover' | 'bgm1' | 'bgm2', url: string, label: string) => {
        try {
          const res = await fetch(url);
          if (res.ok) {
            const ct = res.headers.get('content-type') || '';
            if (!ct.includes('text/html')) {
              const ab = await res.arrayBuffer();
              if (ab.byteLength > 1000) {
                const dec = await engine.decodeTrack(slot, ab);
                if (slot === 'voiceover') {
                  setVoName(label);
                  if (dec.envelope) setSpeechEnvelope(dec.envelope);
                  setTimeline(rescaleTimeline(DEFAULT_TIMELINE, dec.duration));
                } else if (slot === 'bgm1') setBgm1Name(label);
                else setBgm2Name(label);
                return true;
              }
            }
          }
        } catch {}
        return false;
      };

      const gotVo = await tryStatic('voiceover', '/audio/voiceover.wav', 'voiceover.wav (repo)');
      const gotB1 = await tryStatic('bgm1', '/audio/bgm_suspense.mp3', 'bgm_suspense.mp3 (repo)');
      const gotB2 = await tryStatic('bgm2', '/audio/bgm_climax.mp3', 'bgm_climax.mp3 (repo)');

      if (!gotVo) {
        const vo = await loadAudioFromDB('voiceover');
        if (vo) {
          try {
            const dec = await engine.decodeTrack('voiceover', vo.data);
            setVoName(vo.name);
            if (dec.envelope) setSpeechEnvelope(dec.envelope);
            setTimeline(rescaleTimeline(DEFAULT_TIMELINE, dec.duration));
          } catch {}
        }
      }
      if (!gotB1) {
        const b1 = await loadAudioFromDB('bgm1');
        if (b1) {
          try {
            await engine.decodeTrack('bgm1', b1.data);
            setBgm1Name(b1.name);
          } catch {}
        }
      }
      if (!gotB2) {
        const b2 = await loadAudioFromDB('bgm2');
        if (b2) {
          try {
            await engine.decodeTrack('bgm2', b2.data);
            setBgm2Name(b2.name);
          } catch {}
        }
      }
    })();

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      engine.stop();
    };
  }, []);

  // Keep NLE Playhead & Web Audio 100% locked to Remotion Player
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const onFrame = (e: { detail: { frame: number } }) => {
      const f = e.detail.frame;
      setCurrentFrame(f);
      const t = f / fps;
      const amp = speechEnvelope[f] ?? 0;
      soundRef.current?.syncFrame(t, timeline.beats, amp);
    };
    const onPlay = () => {
      setIsPlaying(true);
      const f = player.getCurrentFrame();
      soundRef.current?.startAt(f / fps);
    };
    const onPause = () => {
      setIsPlaying(false);
      soundRef.current?.stop();
    };
    const onSeeked = (e: { detail: { frame: number } }) => {
      const f = e.detail.frame;
      setCurrentFrame(f);
      if (player.isPlaying()) soundRef.current?.startAt(f / fps);
    };
    const onEnded = () => {
      setIsPlaying(false);
      soundRef.current?.stop();
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        recorderRef.current.stop();
      }
    };

    player.addEventListener('frameupdate', onFrame as any);
    player.addEventListener('play', onPlay);
    player.addEventListener('pause', onPause);
    player.addEventListener('seeked', onSeeked as any);
    player.addEventListener('ended', onEnded);

    return () => {
      player.removeEventListener('frameupdate', onFrame as any);
      player.removeEventListener('play', onPlay);
      player.removeEventListener('pause', onPause);
      player.removeEventListener('seeked', onSeeked as any);
      player.removeEventListener('ended', onEnded);
    };
  }, [fps, timeline.beats, speechEnvelope]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        stepFrame(1);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        stepFrame(-1);
      } else if (e.key === 'm' || e.key === 'M') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3800);
  };

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    // CRITICAL: Unlock AudioContext synchronously right inside user click!
    soundRef.current?.unlockSync();
    if (p.isPlaying()) {
      p.pause();
    } else {
      const f = p.getCurrentFrame();
      soundRef.current?.startAt(f / fps);
      p.play();
    }
  }, [fps]);

  const stepFrame = useCallback(
    (delta: number) => {
      const p = playerRef.current;
      if (!p) return;
      p.pause();
      const next = Math.max(0, Math.min(durationInFrames - 1, p.getCurrentFrame() + delta));
      p.seekTo(next);
      setCurrentFrame(next);
    },
    [durationInFrames]
  );

  const seekToFrame = useCallback(
    (frame: number, autoPlay = false) => {
      const p = playerRef.current;
      if (!p) return;
      const clamped = Math.max(0, Math.min(durationInFrames - 1, Math.floor(frame)));
      p.seekTo(clamped);
      setCurrentFrame(clamped);
      if (autoPlay) {
        soundRef.current?.unlockSync();
        soundRef.current?.startAt(clamped / fps);
        if (!p.isPlaying()) p.play();
      }
    },
    [durationInFrames, fps]
  );

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundRef.current?.setMuted(next);
  };

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    if (muted && v > 0) {
      setMuted(false);
      soundRef.current?.setMuted(false);
    }
    soundRef.current?.setVolume(v);
  };

  const handleAudioFiles = async (files: FileList | null, forcedSlot?: 'voiceover' | 'bgm1' | 'bgm2') => {
    if (!files || files.length === 0 || !soundRef.current) return;
    soundRef.current.unlockSync();

    for (const file of Array.from(files)) {
      const low = file.name.toLowerCase();
      let slot: 'voiceover' | 'bgm1' | 'bgm2' = forcedSlot || 'voiceover';
      if (!forcedSlot) {
        if (low.includes('midnight') || low.includes('suspense') || low.includes('bgm1')) slot = 'bgm1';
        else if (low.includes('ghost') || low.includes('climax') || low.includes('bgm2')) slot = 'bgm2';
        else slot = 'voiceover';
      }

      const buf = await file.arrayBuffer();
      const res = await soundRef.current.decodeTrack(slot, buf);
      await saveAudioToDB(slot, file);

      if (slot === 'voiceover') {
        setVoName(file.name);
        if (res.envelope) setSpeechEnvelope(res.envelope);
        setTimeline(rescaleTimeline(DEFAULT_TIMELINE, res.duration));
        showToast(`Voiceover synced (${res.duration.toFixed(1)}s) & saved! Press Play.`);
      } else if (slot === 'bgm1') {
        setBgm1Name(file.name);
        showToast(`BGM 1 (${file.name}) loaded & saved!`);
      } else {
        setBgm2Name(file.name);
        showToast(`BGM 2 (${file.name}) loaded & saved!`);
      }
    }
  };

  const handleModelUpload = async (charName: string, files: FileList | null) => {
    const file = files?.[0];
    if (!file || !engineRef.current) return;
    const url = URL.createObjectURL(file);
    const ok = await engineRef.current.loadCustomGLB(charName, url);
    if (ok) {
      setLoadedModels((prev) => ({ ...prev, [charName]: file.name }));
      engineRef.current.renderFrame(currentFrame / fps);
      showToast(`Loaded realistic 3D model for ${charName.toUpperCase()}!`);
    } else {
      showToast(`Could not parse .glb for ${charName}`);
    }
  };

  const handleToggleExport = () => {
    if (isExporting && recorderRef.current) {
      recorderRef.current.stop();
      playerRef.current?.pause();
      return;
    }

    const canvas = engineRef.current?.getCanvas?.();
    const p = playerRef.current;
    const sound = soundRef.current;
    if (!canvas || !p || !sound) {
      showToast('Stage loading — press Play once first.');
      return;
    }

    sound.unlockSync();
    const audioStream = sound.getOutputStream();
    const videoStream = canvas.captureStream(30);
    const tracks = [...videoStream.getVideoTracks(), ...(audioStream ? audioStream.getAudioTracks() : [])];
    const combined = new MediaStream(tracks);

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm';

    const chunks: Blob[] = [];
    const rec = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
    recorderRef.current = rec;

    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      setIsExporting(false);
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Kali_Ghati_Haveli_Ep1.webm';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Exported Kali_Ghati_Haveli_Ep1.webm with full synced audio!');
    };

    p.pause();
    p.seekTo(0);
    setCurrentFrame(0);
    setIsExporting(true);
    rec.start(250);
    sound.startAt(0);
    p.play();
    showToast('Recording GPU video + audio... click Stop & Save anytime.');
  };

  const handleTimelineScrub = (clientX: number) => {
    const bar = timelineBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    seekToFrame(ratio * (durationInFrames - 1), false);
  };

  const currentSec = currentFrame / fps;
  const activeBeat =
    timeline.beats.find((b) => currentSec >= b.start && currentSec < b.end) ||
    timeline.beats[timeline.beats.length - 1];

  const waveBars = useMemo(() => {
    const count = 140;
    const out: number[] = [];
    if (speechEnvelope.length > 0) {
      const step = speechEnvelope.length / count;
      for (let i = 0; i < count; i++) {
        out.push(speechEnvelope[Math.min(speechEnvelope.length - 1, Math.floor(i * step))] || 0.05);
      }
    } else {
      for (let i = 0; i < count; i++) {
        out.push(0.18 + Math.abs(Math.sin(i * 0.45) * Math.cos(i * 0.17)) * 0.65);
      }
    }
    return out;
  }, [speechEnvelope]);

  const playheadPct = (currentFrame / Math.max(1, durationInFrames - 1)) * 100;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateRows: '44px 1fr 200px',
        height: '100vh',
        width: '100vw',
        overflow: 'hidden',
        background: '#0d1014',
        color: '#e6edf3',
        userSelect: 'none',
      }}
    >
      {/* 1. TOP NLE STUDIO TOOLBAR */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
          background: '#141920',
          borderBottom: '1px solid #242c36',
          fontSize: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, color: '#fff' }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: '#0b84f3', display: 'inline-block' }} />
            <span>KaliGhatiEp1</span>
          </div>
          <span
            style={{
              padding: '2px 8px',
              borderRadius: 4,
              background: '#1d2631',
              color: '#8cc4ff',
              fontFamily: 'monospace',
              fontSize: 12,
            }}
          >
            {formatTimecode(currentFrame, fps)} / {formatTimecode(durationInFrames, fps)}
          </span>
        </div>

        {/* Center Transport */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button onClick={() => seekToFrame(0)} title="Start" style={toolBtn}>
            ⏮
          </button>
          <button onClick={() => stepFrame(-1)} title="Prev Frame" style={toolBtn}>
            ◀
          </button>
          <button
            onClick={togglePlay}
            title="Play / Pause (Space)"
            style={{
              ...toolBtn,
              background: isPlaying ? '#e0533c' : '#0b84f3',
              color: '#fff',
              padding: '4px 14px',
              fontWeight: 700,
            }}
          >
            {isPlaying ? '❚❚ Pause' : '▶ Play'}
          </button>
          <button onClick={() => stepFrame(1)} title="Next Frame" style={toolBtn}>
            ▶
          </button>
        </div>

        {/* Right Audio, 3D Models & Export */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <button
            onClick={() => {
              soundRef.current?.playTestChime();
              showToast('Testing horror SFX audio output...');
            }}
            title="Test speakers immediately"
            style={toolBtn}
          >
            ⚡ Test SFX
          </button>
          <button onClick={toggleMute} title="Mute (M)" style={toolBtn}>
            {muted ? '🔇' : '🔊'}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
            style={{ width: 58, accentColor: '#0b84f3', cursor: 'pointer' }}
          />
          <button
            onClick={() => setActiveModal((m) => (m === 'audio' ? 'none' : 'audio'))}
            style={{
              ...toolBtn,
              background: voName ? '#1b3a2b' : '#263140',
              borderColor: voName ? '#2ea060' : '#3a4a5e',
              color: '#e8f5ee',
            }}
          >
            {voName ? '🎙 Audio Ready' : '🎙 Load Audio (3)'}
          </button>
          <button
            onClick={() => setActiveModal((m) => (m === 'models' ? 'none' : 'models'))}
            style={toolBtn}
            title="Load realistic GTA-style .glb characters"
          >
            🧍 .GLB Cast
          </button>
          <button
            onClick={handleToggleExport}
            style={{
              ...toolBtn,
              background: isExporting ? '#c9342c' : '#1f2937',
              borderColor: isExporting ? '#ff6259' : '#374151',
              color: '#fff',
              fontWeight: 600,
            }}
          >
            {isExporting ? '⏹ Stop & Save' : '⬇ Export'}
          </button>
        </div>
      </header>

      {/* 2. MIDDLE WORKSPACE */}
      <div style={{ display: 'grid', gridTemplateColumns: '242px 1fr', minHeight: 0 }}>
        {/* Left 24-Cut Director List */}
        <aside
          style={{
            background: '#11161c',
            borderRight: '1px solid #222a33',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          <div
            style={{
              padding: '8px 12px',
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: '#7d8c9d',
              borderBottom: '1px solid #1e252e',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>CUTS ({timeline.beats.length})</span>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', color: '#9bb0c4' }}>
              <input type="checkbox" checked={showEndCard} onChange={(e) => setShowEndCard(e.target.checked)} />
              <span>End CTA</span>
            </label>
          </div>
          <div style={{ overflowY: 'auto', flex: 1, padding: 6 }}>
            {timeline.beats.map((b) => {
              const isActive = activeBeat?.id === b.id;
              return (
                <button
                  key={b.id}
                  onClick={() => seekToFrame(b.start * fps + 6, true)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '6px 9px',
                    marginBottom: 4,
                    borderRadius: 6,
                    border: isActive ? '1px solid #0b84f3' : '1px solid transparent',
                    background: isActive ? 'rgba(11, 132, 243, 0.16)' : 'transparent',
                    color: isActive ? '#ffffff' : '#aebbc8',
                    cursor: 'pointer',
                    fontSize: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                  }}
                >
                  <span style={{ fontWeight: isActive ? 700 : 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {b.label}
                  </span>
                  <span style={{ fontSize: 10, color: '#6b7b8c', fontFamily: 'monospace' }}>
                    {b.start.toFixed(1)}s – {b.end.toFixed(1)}s
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Pure 16:9 Stage */}
        <main
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#080b0e',
            padding: 16,
            minHeight: 0,
          }}
        >
          <div
            onClick={() => soundRef.current?.unlockSync()}
            style={{
              width: '100%',
              maxWidth: 'calc((100vh - 280px) * 16 / 9)',
              aspectRatio: '16 / 9',
              background: '#000',
              borderRadius: 6,
              overflow: 'hidden',
              boxShadow: '0 12px 42px rgba(0, 0, 0, 0.78)',
              border: '1px solid #222b36',
            }}
          >
            <Player
              ref={playerRef}
              component={KaliGhatiComposition}
              inputProps={{
                timeline,
                audioUrl: null,
                speechEnvelope,
                showEndCard,
                onEngineReady: (eng) => (engineRef.current = eng),
              }}
              durationInFrames={durationInFrames}
              fps={fps}
              compositionWidth={1280}
              compositionHeight={720}
              style={{ width: '100%', height: '100%' }}
              clickToPlay
              acknowledgeRemotionLicense
            />
          </div>

          {toast ? (
            <div
              style={{
                position: 'absolute',
                bottom: 14,
                left: '50%',
                transform: 'translateX(-50%)',
                padding: '7px 14px',
                borderRadius: 8,
                background: 'rgba(15, 23, 32, 0.95)',
                border: '1px solid #0b84f3',
                color: '#d9ecff',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {toast}
            </div>
          ) : null}

          {/* Audio Tracks Modal */}
          {activeModal === 'audio' ? (
            <div style={modalBox}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                <strong style={{ color: '#fff' }}>3-Bus Audio Mixer (Auto-Saved)</strong>
                <button onClick={() => setActiveModal('none')} style={{ ...toolBtn, padding: '2px 7px' }}>
                  ✕
                </button>
              </div>
              <label
                style={{
                  display: 'block',
                  textAlign: 'center',
                  padding: '9px 12px',
                  borderRadius: 7,
                  background: '#0b84f3',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer',
                  marginBottom: 12,
                }}
              >
                Select All 3 Files (Voiceover WAV + 2 MP3)
                <input type="file" accept="audio/*" multiple onChange={(e) => handleAudioFiles(e.target.files)} style={{ display: 'none' }} />
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <SlotRow label="Voiceover (.wav)" fileName={voName} onPick={(fl) => handleAudioFiles(fl, 'voiceover')} />
                <SlotRow label="BGM 1 (Midnight Curiosity)" fileName={bgm1Name} onPick={(fl) => handleAudioFiles(fl, 'bgm1')} />
                <SlotRow label="BGM 2 (Ghost Encounter)" fileName={bgm2Name} onPick={(fl) => handleAudioFiles(fl, 'bgm2')} />
              </div>
              <p style={{ marginTop: 10, color: '#7e8e9f', fontSize: 11, lineHeight: 1.45 }}>
                Tip: Built-in crickets, wind, jeep, thunder &amp; gate SFX always play automatically. Add your 3 files once here (or commit to <code>public/audio/</code> in GitHub for auto-load).
              </p>
            </div>
          ) : null}

          {/* Realistic .GLB GTA-Style Character Importer Modal */}
          {activeModal === 'models' ? (
            <div style={modalBox}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <strong style={{ color: '#fff' }}>Load Realistic .GLB Characters</strong>
                <button onClick={() => setActiveModal('none')} style={{ ...toolBtn, padding: '2px 7px' }}>
                  ✕
                </button>
              </div>
              <p style={{ color: '#9bb0c4', fontSize: 11, lineHeight: 1.45, marginBottom: 10 }}>
                Swap any procedural character with a realistic sculpted <code>.glb</code> (Ready Player Me / Mixamo / Sketchfab CC0):
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {['chantu', 'bantu', 'mantu', 'tillu', 'vlogger', 'ghost'].map((ch) => (
                  <SlotRow
                    key={ch}
                    label={ch.toUpperCase()}
                    fileName={loadedModels[ch] || null}
                    accept=".glb,.gltf"
                    fallbackText="Built-in stylized 3D"
                    onPick={(fl) => handleModelUpload(ch, fl)}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </main>
      </div>

      {/* 3. MULTI-TRACK TIMELINE */}
      <footer
        style={{
          background: '#11161c',
          borderTop: '1px solid #242c36',
          display: 'grid',
          gridTemplateColumns: '150px 1fr',
          height: 200,
        }}
      >
        <div style={{ borderRight: '1px solid #222a33', display: 'flex', flexDirection: 'column' }}>
          <div style={{ height: 26, padding: '5px 10px', fontSize: 11, color: '#788796', borderBottom: '1px solid #1d242d' }}>
            TIMELINE
          </div>
          <div style={trackLabelStyle}>V1 · 24 Cuts</div>
          <div style={trackLabelStyle}>A1 · Voiceover</div>
          <div style={trackLabelStyle}>A2 · BGM + SFX</div>
        </div>

        <div
          ref={timelineBarRef}
          onMouseDown={(e) => {
            handleTimelineScrub(e.clientX);
            const onMove = (ev: MouseEvent) => handleTimelineScrub(ev.clientX);
            const onUp = () => {
              window.removeEventListener('mousemove', onMove);
              window.removeEventListener('mouseup', onUp);
            };
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
          }}
          style={{ position: 'relative', overflow: 'hidden', cursor: 'ew-resize' }}
        >
          <div
            style={{
              height: 26,
              borderBottom: '1px solid #1d242d',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0 8px',
              fontSize: 10,
              fontFamily: 'monospace',
              color: '#6b7a8a',
            }}
          >
            {[0, 0.2, 0.4, 0.6, 0.8, 1].map((r) => (
              <span key={r}>{formatTimecode(Math.floor(r * durationInFrames), fps).slice(0, 5)}</span>
            ))}
          </div>

          {/* V1 */}
          <div style={{ position: 'relative', height: 56, borderBottom: '1px solid #1a2028' }}>
            {timeline.beats.map((b) => {
              const left = (b.start / timeline.duration) * 100;
              const width = ((b.end - b.start) / timeline.duration) * 100;
              const isActive = activeBeat?.id === b.id;
              return (
                <div
                  key={b.id}
                  title={b.label}
                  style={{
                    position: 'absolute',
                    left: `${left}%`,
                    width: `calc(${width}% - 1px)`,
                    top: 7,
                    bottom: 7,
                    background: b.color || '#2d5d63',
                    borderRadius: 3,
                    border: isActive ? '1.5px solid #ffffff' : '1px solid rgba(255,255,255,0.12)',
                    padding: '4px 4px',
                    fontSize: 9,
                    fontWeight: 700,
                    color: '#f2f7f7',
                    overflow: 'hidden',
                  }}
                >
                  {b.label.slice(0, 2)}
                </div>
              );
            })}
          </div>

          {/* A1 */}
          <div style={{ height: 56, borderBottom: '1px solid #1a2028', display: 'flex', alignItems: 'center', gap: 1, padding: '0 4px' }}>
            {waveBars.map((v, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: `${Math.max(8, Math.round(v * 82))}%`,
                  background: voName ? '#2fb872' : '#314554',
                  borderRadius: 1,
                  opacity: 0.85,
                }}
              />
            ))}
          </div>

          {/* A2 */}
          <div style={{ position: 'relative', height: 56 }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                width: '84.8%',
                top: 12,
                bottom: 12,
                background: 'linear-gradient(90deg, rgba(46,108,164,0.55), rgba(46,108,164,0.28))',
                border: '1px solid rgba(90,165,235,0.35)',
                borderRadius: 4,
                padding: '6px 8px',
                fontSize: 10,
                color: '#b8dcff',
              }}
            >
              {bgm1Name || 'Built-in Horror Strings + Crickets + Wind + Jeep SFX'}
            </div>
            <div
              style={{
                position: 'absolute',
                left: '84.8%',
                right: 0,
                top: 12,
                bottom: 12,
                background: 'linear-gradient(90deg, rgba(185,48,54,0.58), rgba(130,30,45,0.45))',
                border: '1px solid rgba(255,105,105,0.4)',
                borderRadius: 4,
                padding: '6px 8px',
                fontSize: 10,
                color: '#ffc9c9',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
              }}
            >
              {bgm2Name || 'Ghost Climax + Thunder/Sting SFX'}
            </div>
          </div>

          {/* Red Playhead */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${playheadPct}%`,
              width: 2,
              background: '#ff4b4b',
              pointerEvents: 'none',
              zIndex: 20,
            }}
          >
            <div style={{ width: 10, height: 10, borderRadius: '0 0 3px 3px', background: '#ff4b4b', transform: 'translateX(-4px)' }} />
          </div>
        </div>
      </footer>
    </div>
  );
};

const modalBox: React.CSSProperties = {
  position: 'absolute',
  top: 12,
  right: 16,
  width: 350,
  padding: 16,
  borderRadius: 10,
  background: '#141a22',
  border: '1px solid #2d3846',
  boxShadow: '0 14px 40px rgba(0,0,0,0.75)',
  zIndex: 50,
  fontSize: 12,
};

const toolBtn: React.CSSProperties = {
  background: '#1e252e',
  color: '#dce5ee',
  border: '1px solid #2e3845',
  borderRadius: 6,
  padding: '4px 9px',
  fontSize: 12,
  cursor: 'pointer',
};

const trackLabelStyle: React.CSSProperties = {
  height: 56,
  display: 'flex',
  alignItems: 'center',
  padding: '0 10px',
  fontSize: 11,
  fontWeight: 600,
  color: '#91a2b4',
  borderBottom: '1px solid #1a2028',
};

const SlotRow: React.FC<{
  label: string;
  fileName: string | null;
  accept?: string;
  fallbackText?: string;
  onPick: (fl: FileList | null) => void;
}> = ({ label, fileName, accept = 'audio/*', fallbackText = 'Built-in SFX active', onPick }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '6px 8px',
      borderRadius: 6,
      background: '#0e1319',
      border: '1px solid #222b36',
    }}
  >
    <div style={{ overflow: 'hidden', paddingRight: 8 }}>
      <div style={{ fontWeight: 600, color: '#dce5ee' }}>{label}</div>
      <div style={{ fontSize: 10, color: fileName ? '#52d68a' : '#6c7c8d', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 205 }}>
        {fileName || fallbackText}
      </div>
    </div>
    <label style={{ ...toolBtn, padding: '3px 8px', fontSize: 11 }}>
      Pick
      <input type="file" accept={accept} onChange={(e) => onPick(e.target.files)} style={{ display: 'none' }} />
    </label>
  </div>
);
