import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { KaliGhatiComposition } from '../remotion/KaliGhatiComposition';
import { DEFAULT_TIMELINE } from '../engine/timeline.js';
import { HorrorSoundEngine } from '../engine/soundEngine';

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

  const [timeline] = useState(DEFAULT_TIMELINE);
  const [speechEnvelope, setSpeechEnvelope] = useState<number[]>([]);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStartedOnce, setHasStartedOnce] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.92);
  const [showEndCard, setShowEndCard] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [loadProgress, setLoadProgress] = useState<string>('Loading Episode 1 Audio & BGM...');
  const [audioReady, setAudioReady] = useState(false);
  const [toast, setToast] = useState<string>('');

  const fps = timeline.fps || 30;
  const durationInFrames = useMemo(
    () => Math.max(30, Math.ceil((timeline.duration || 533.09) * fps)),
    [timeline.duration, fps]
  );

  // ZERO-MANUAL-IMPORT: Auto-load user's exact uploaded audio files & precomputed lip-sync envelope from public/audio/!
  useEffect(() => {
    const engine = new HorrorSoundEngine();
    soundRef.current = engine;

    const unlock = () => engine.unlockSync();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    let cancelled = false;
    (async () => {
      try {
        // 1. Load precomputed 15fps speech envelope & upsample to 30fps for zero-CPU instant lip-sync
        const envRes = await fetch('/audio/speech_envelope.json');
        if (envRes.ok && !cancelled) {
          const envJson = await envRes.json();
          const raw: number[] = envJson.env || [];
          const up30: number[] = [];
          for (let i = 0; i < raw.length; i++) {
            const v = Math.min(1, raw[i] / 85);
            up30.push(v, v);
          }
          setSpeechEnvelope(up30);
        }

        // 2. Fetch exact uploaded Voiceover WAV + 2 BGM MP3s directly from public/audio/
        const fetchFirst = async (urls: string[]) => {
          for (const u of urls) {
            try {
              const r = await fetch(u);
              if (r.ok && !(r.headers.get('content-type') || '').includes('text/html')) {
                const ab = await r.arrayBuffer();
                if (ab.byteLength > 2000) return ab;
              }
            } catch {}
          }
          return null;
        };

        setLoadProgress('Loading Hindi Voiceover (25 MB)...');
        const voBuf = await fetchFirst([
          '/audio/Generated%20Audio%20December%2006%2C%202026%20-%209_54AM.wav',
          '/audio/voiceover.wav',
        ]);
        if (voBuf && !cancelled) {
          await engine.decodeTrack('voiceover', voBuf);
        }

        setLoadProgress('Loading Midnight Curiosity & Ghost Encounter BGM...');
        const [b1Buf, b2Buf] = await Promise.all([
          fetchFirst(['/audio/Midnight%20Curiosity.mp3', '/audio/bgm_suspense.mp3']),
          fetchFirst(['/audio/Ghost%20Encounter.mp3', '/audio/bgm_climax.mp3']),
        ]);
        if (b1Buf && !cancelled) await engine.decodeTrack('bgm1', b1Buf);
        if (b2Buf && !cancelled) await engine.decodeTrack('bgm2', b2Buf);

        if (!cancelled) {
          setAudioReady(true);
          setLoadProgress('Audio + BGM + SFX Ready');
        }
      } catch {
        if (!cancelled) {
          setAudioReady(true);
          setLoadProgress('Ready');
        }
      }
    })();

    return () => {
      cancelled = true;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      engine.stop();
    };
  }, []);

  // Lock NLE playhead & 3-bus audio mixer tightly to Remotion Player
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
      setHasStartedOnce(true);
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
    setTimeout(() => setToast(''), 3600);
  };

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    soundRef.current?.unlockSync();
    if (p.isPlaying()) {
      p.pause();
    } else {
      const f = p.getCurrentFrame();
      setHasStartedOnce(true);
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
        setHasStartedOnce(true);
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

  const handleToggleExport = () => {
    if (isExporting && recorderRef.current) {
      recorderRef.current.stop();
      playerRef.current?.pause();
      return;
    }
    const canvas = engineRef.current?.getCanvas?.();
    const p = playerRef.current;
    const sound = soundRef.current;
    if (!canvas || !p || !sound) return;

    sound.unlockSync();
    const audioStream = sound.getOutputStream();
    const videoStream = canvas.captureStream(30);
    const tracks = [...videoStream.getVideoTracks(), ...(audioStream ? audioStream.getAudioTracks() : [])];
    const combined = new MediaStream(tracks);

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm';

    const chunks: Blob[] = [];
    const rec = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 6_500_000 });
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
      a.download = 'Kali_Ghati_Haveli_Ep1_FINAL.webm';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Saved Kali_Ghati_Haveli_Ep1_FINAL.webm with full audio!');
    };

    p.pause();
    p.seekTo(0);
    setCurrentFrame(0);
    setHasStartedOnce(true);
    setIsExporting(true);
    rec.start(250);
    sound.startAt(0);
    p.play();
    showToast('Recording full episode with synced audio...');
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
    const count = 160;
    const out: number[] = [];
    if (speechEnvelope.length > 0) {
      const step = speechEnvelope.length / count;
      for (let i = 0; i < count; i++) {
        out.push(speechEnvelope[Math.min(speechEnvelope.length - 1, Math.floor(i * step))] || 0.04);
      }
    } else {
      for (let i = 0; i < count; i++) out.push(0.15);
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
      {/* 1. CLEAN TOP STUDIO TOOLBAR */}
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
          <span style={{ fontSize: 11, color: audioReady ? '#56d98c' : '#ffbd69' }}>
            {audioReady ? '● Audio + BGM + SFX Synced' : `⏳ ${loadProgress}`}
          </span>
        </div>

        {/* Center Transport */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button onClick={() => seekToFrame(0, isPlaying)} title="Restart" style={toolBtn}>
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
              padding: '4px 16px',
              fontWeight: 700,
            }}
          >
            {isPlaying ? '❚❚ Pause' : '▶ Play'}
          </button>
          <button onClick={() => stepFrame(1)} title="Next Frame" style={toolBtn}>
            ▶
          </button>
        </div>

        {/* Right Volume & Export */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
            style={{ width: 66, accentColor: '#0b84f3', cursor: 'pointer' }}
          />
          <button
            onClick={handleToggleExport}
            disabled={!audioReady}
            style={{
              ...toolBtn,
              background: isExporting ? '#c9342c' : '#1f2937',
              borderColor: isExporting ? '#ff6259' : '#374151',
              color: '#fff',
              fontWeight: 600,
              opacity: audioReady ? 1 : 0.5,
            }}
          >
            {isExporting ? '⏹ Stop & Save' : '⬇ Export Video'}
          </button>
        </div>
      </header>

      {/* 2. MIDDLE WORKSPACE */}
      <div style={{ display: 'grid', gridTemplateColumns: '250px 1fr', minHeight: 0 }}>
        {/* Left 26 Audio-Locked Scenes */}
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
            <span>SCENES ({timeline.beats.length})</span>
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
                  onClick={() => seekToFrame(b.start * fps + 4, true)}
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
            style={{
              position: 'relative',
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

            {/* Single-Click Launch Overlay so Chrome unlocks Web Audio on the very first click! */}
            {!hasStartedOnce ? (
              <div
                onClick={() => {
                  if (audioReady) togglePlay();
                }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'rgba(6, 15, 16, 0.56)',
                  backdropFilter: 'blur(3px)',
                  cursor: audioReady ? 'pointer' : 'wait',
                  zIndex: 30,
                }}
              >
                <div
                  style={{
                    padding: '13px 26px',
                    borderRadius: 999,
                    background: audioReady ? '#0b84f3' : '#263240',
                    color: '#fff',
                    fontSize: 15,
                    fontWeight: 700,
                    boxShadow: '0 8px 30px rgba(11, 132, 243, 0.45)',
                  }}
                >
                  {audioReady ? '▶ Play Episode 1 (Voiceover + BGM + SFX)' : `⏳ ${loadProgress}`}
                </div>
              </div>
            ) : null}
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
        </main>
      </div>

      {/* 3. MULTI-TRACK NLE TIMELINE */}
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
          <div style={trackLabelStyle}>V1 · 26 Scenes</div>
          <div style={trackLabelStyle}>A1 · Hindi VO</div>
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
                    padding: '4px 3px',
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

          <div style={{ height: 56, borderBottom: '1px solid #1a2028', display: 'flex', alignItems: 'center', gap: 1, padding: '0 4px' }}>
            {waveBars.map((v, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: `${Math.max(8, Math.round(v * 82))}%`,
                  background: '#2fb872',
                  borderRadius: 1,
                  opacity: 0.85,
                }}
              />
            ))}
          </div>

          <div style={{ position: 'relative', height: 56 }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                width: '78.6%',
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
              Midnight Curiosity.mp3 + Jeep / Crickets / Gate Creak / Lantern SFX (-14dB Ducked)
            </div>
            <div
              style={{
                position: 'absolute',
                left: '78.6%',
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
              Ghost Encounter.mp3 + Chains / Thunder / Sting
            </div>
          </div>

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

const toolBtn: React.CSSProperties = {
  background: '#1e252e',
  color: '#dce5ee',
  border: '1px solid #2e3845',
  borderRadius: 6,
  padding: '4px 10px',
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
