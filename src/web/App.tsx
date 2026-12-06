import React, { useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { KaliGhatiComposition } from '../remotion/KaliGhatiComposition';
import { DEFAULT_TIMELINE } from '../engine/timeline.js';

function rescaleTimeline(baseTimeline: typeof DEFAULT_TIMELINE, newDuration: number) {
  const ratio = newDuration / (baseTimeline.duration || 315);
  return {
    ...baseTimeline,
    duration: newDuration,
    beats: baseTimeline.beats.map((b) => {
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

export const App: React.FC = () => {
  const playerRef = useRef<PlayerRef | null>(null);
  const [timeline, setTimeline] = useState(DEFAULT_TIMELINE);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioName, setAudioName] = useState<string>('No voiceover loaded (using demo rhythm)');
  const [speechEnvelope, setSpeechEnvelope] = useState<number[]>([]);
  const [activeBeatIdx, setActiveBeatIdx] = useState<number>(0);
  const [statusMsg, setStatusMsg] = useState<string>('');

  const fps = timeline.fps || 30;
  const durationInFrames = useMemo(
    () => Math.max(30, Math.ceil((timeline.duration || 315) * fps)),
    [timeline.duration, fps]
  );

  // Instant browser-side audio loading + real-time 30fps RMS lip-sync extraction!
  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg('Analyzing audio waveform for real-time lip-sync...');
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    setAudioName(file.name);

    try {
      const arrBuf = await file.arrayBuffer();
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(arrBuf);
      const dur = decoded.duration;
      const ch = decoded.getChannelData(0);
      const sr = decoded.sampleRate;
      const totalF = Math.ceil(dur * fps);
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

      const norm = raw.map((v) => Math.min(1, v / (peak * 0.65)));
      setSpeechEnvelope(norm);
      setTimeline(rescaleTimeline(DEFAULT_TIMELINE, dur));
      setStatusMsg(`Synced "${file.name}" (${dur.toFixed(1)}s) with real-time 30fps lip-sync!`);
      ctx.close();
    } catch {
      setStatusMsg('Audio loaded (previewing with default timing).');
    }
  };

  const jumpToBeat = (idx: number) => {
    const beat = timeline.beats[idx];
    if (!beat || !playerRef.current) return;
    setActiveBeatIdx(idx);
    const targetFrame = Math.floor((beat.start + Math.min(2.5, (beat.end - beat.start) * 0.45)) * fps);
    playerRef.current.seekTo(targetFrame);
  };

  return (
    <div style={{ maxWidth: 1240, margin: '0 auto', padding: '20px 24px 48px' }}>
      {/* Top Studio Header */}
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          marginBottom: 18,
          paddingBottom: 14,
          borderBottom: '1px solid rgba(130, 200, 195, 0.16)',
        }}
      >
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.18em', color: '#ff9a3c' }}>
            REMOTION 4 + THREE.JS LIVE STUDIO PREVIEW
          </div>
          <h1
            style={{
              fontFamily: "'Noto Sans Devanagari', sans-serif",
              fontSize: 26,
              fontWeight: 800,
              marginTop: 4,
              lineHeight: 1.45,
            }}
          >
            काली घाटी हवेली — Episode 1 (MJH-Calibrated 3D)
          </h1>
        </div>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 16px',
            borderRadius: 10,
            background: '#ff8a24',
            color: '#091314',
            fontWeight: 700,
            fontSize: 14,
            cursor: 'pointer',
            boxShadow: '0 4px 18px rgba(255, 138, 36, 0.35)',
          }}
        >
          <span>Load Voiceover / Master Audio</span>
          <input type="file" accept="audio/*" onChange={handleAudioUpload} style={{ display: 'none' }} />
        </label>
      </header>

      {/* Audio Status Banner */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          marginBottom: 14,
          padding: '10px 14px',
          borderRadius: 10,
          background: 'rgba(22, 48, 48, 0.72)',
          border: '1px solid rgba(140, 212, 206, 0.2)',
          fontSize: 13,
          color: '#bfe0de',
        }}
      >
        <span>
          Audio: <strong style={{ color: '#fff' }}>{audioName}</strong>
        </span>
        {statusMsg ? <span style={{ color: '#ffbd69' }}>{statusMsg}</span> : null}
      </div>

      {/* Live Remotion Player Stage */}
      <div
        style={{
          borderRadius: 16,
          overflow: 'hidden',
          border: '1px solid rgba(155, 220, 214, 0.25)',
          boxShadow: '0 18px 50px rgba(0, 0, 0, 0.55)',
          background: '#162d2c',
        }}
      >
        <Player
          ref={playerRef}
          component={KaliGhatiComposition}
          inputProps={{ timeline, audioUrl, speechEnvelope }}
          durationInFrames={durationInFrames}
          fps={fps}
          compositionWidth={1280}
          compositionHeight={720}
          style={{ width: '100%', aspectRatio: '16 / 9' }}
          controls
          acknowledgeRemotionLicense
        />
      </div>

      {/* 14-Scene One-Click Inspector Grid */}
      <section style={{ marginTop: 22 }}>
        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: '#93c5c2',
            marginBottom: 10,
            textTransform: 'uppercase',
          }}
        >
          Jump to Any Scene (14 MJH-Calibrated Shots)
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
            gap: 10,
          }}
        >
          {timeline.beats.map((b, idx) => (
            <button
              key={b.id}
              onClick={() => jumpToBeat(idx)}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 10,
                border:
                  activeBeatIdx === idx
                    ? '1px solid #ff9a3c'
                    : '1px solid rgba(145, 212, 206, 0.18)',
                background:
                  activeBeatIdx === idx ? 'rgba(255, 145, 48, 0.16)' : 'rgba(18, 38, 39, 0.72)',
                color: '#edf5f4',
                cursor: 'pointer',
                fontSize: 13,
                lineHeight: 1.4,
              }}
            >
              <div style={{ fontWeight: 700 }}>{b.label}</div>
              <div style={{ fontSize: 11, color: '#8ebbb8', marginTop: 3 }}>
                {b.start.toFixed(1)}s – {b.end.toFixed(1)}s
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Local Remotion Studio & Fast Hardware Render Commands */}
      <section
        style={{
          marginTop: 26,
          padding: 18,
          borderRadius: 14,
          background: 'rgba(14, 30, 31, 0.85)',
          border: '1px solid rgba(145, 212, 206, 0.18)',
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 700, color: '#ffad54', marginBottom: 8 }}>
          Local Remotion Studio & Fast Parallel MP4 Render (Windows PowerShell)
        </div>
        <pre
          style={{
            background: '#081112',
            padding: 14,
            borderRadius: 10,
            overflowX: 'auto',
            fontSize: 13,
            color: '#c9ece8',
            lineHeight: 1.65,
          }}
        >{`git clone https://github.com/nodal-zip/desi-horror-3d-studio.git
cd desi-horror-3d-studio
npm install

# 1. Open full Remotion Studio Timeline in Chrome:
npm run studio

# 2. Fast hardware-accelerated MP4 render (4 parallel threads):
npm run render:ep1`}</pre>
      </section>
    </div>
  );
};
