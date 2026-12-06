import React, { useEffect, useRef } from 'react';
import { AbsoluteFill, Audio, useCurrentFrame, useVideoConfig } from 'remotion';
import { createKaliGhatiEngine } from '../engine/studioEngine.js';
import { DEFAULT_TIMELINE } from '../engine/timeline.js';

export interface KaliGhatiProps {
  timeline?: typeof DEFAULT_TIMELINE;
  audioUrl?: string | null;
  speechEnvelope?: number[];
}

export const KaliGhatiComposition: React.FC<KaliGhatiProps> = ({
  timeline = DEFAULT_TIMELINE,
  audioUrl = null,
  speechEnvelope = [],
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ReturnType<typeof createKaliGhatiEngine> | null>(null);

  const t = frame / fps;
  const activeTimeline = timeline || DEFAULT_TIMELINE;

  // Mount Three.js engine once per composition instance
  useEffect(() => {
    if (!mountRef.current) return;
    const engine = createKaliGhatiEngine(mountRef.current, width, height, activeTimeline);
    engineRef.current = engine;
    engine.renderFrame(t);
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [width, height]);

  // Update timeline reference whenever synced timeline changes
  useEffect(() => {
    if (engineRef.current && activeTimeline) {
      engineRef.current.setTimeline(activeTimeline);
    }
  }, [activeTimeline]);

  // Deterministically render exact Three.js frame locked to Remotion frame counter
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    let ampOverride: number | null = null;
    if (speechEnvelope && speechEnvelope.length > 0) {
      const idx = Math.min(speechEnvelope.length - 1, Math.max(0, frame));
      ampOverride = speechEnvelope[idx];
    }
    engine.renderFrame(t, ampOverride);
  }, [frame, t, speechEnvelope, activeTimeline]);

  // Compute vector overlay opacities
  const introBeat = activeTimeline.beats[0];
  const outroBeat = activeTimeline.beats[activeTimeline.beats.length - 1];

  let introOpacity = 0;
  if (introBeat?.showIntroCard) {
    const [s, e] = introBeat.showIntroCard;
    if (t >= s && t <= e) {
      introOpacity = Math.min(1, (t - s) / 0.7, (e - t) / 0.7);
    }
  }

  let outroOpacity = 0;
  if (outroBeat?.showOutroCard) {
    const [s] = outroBeat.showOutroCard;
    if (t >= s) {
      outroOpacity = Math.min(1, (t - s) / 1.0);
    }
  }

  const openingFade = t < 0.65 ? 1 - t / 0.65 : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#1b3533', overflow: 'hidden' }}>
      {/* Optional Audio track inside Remotion Studio / Player / CLI */}
      {audioUrl ? <Audio src={audioUrl} /> : null}

      {/* Deterministic Three.js WebGL Stage */}
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* Subtle Channel Watermark Badge */}
      <div
        style={{
          position: 'absolute',
          bottom: 22,
          left: 26,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '6px 14px',
          borderRadius: 10,
          background: 'rgba(10, 22, 24, 0.58)',
          border: '1px solid rgba(255, 165, 70, 0.32)',
          color: '#f5f2eb',
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: '0.06em',
          pointerEvents: 'none',
        }}
      >
        <span
          style={{
            width: 9,
            height: 9,
            borderRadius: '50%',
            background: '#ff851b',
            boxShadow: '0 0 10px #ff851b',
          }}
        />
        <span>KALI GHATI STORIES</span>
      </div>

      {/* Crisp Vector Intro Card (Zero AI Slop) */}
      {introOpacity > 0.01 ? (
        <AbsoluteFill
          style={{
            opacity: introOpacity,
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 48,
            background: 'radial-gradient(circle at 50% 48%, rgba(14, 34, 34, 0.25), rgba(6, 15, 16, 0.82))',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: '0.24em',
              color: '#ffaa44',
              marginBottom: 10,
              textShadow: '0 2px 12px rgba(255, 130, 20, 0.45)',
            }}
          >
            EPISODE 01 • HORROR COMEDY
          </div>
          <div
            style={{
              fontFamily: "'Noto Sans Devanagari', sans-serif",
              fontSize: Math.round(width * 0.052),
              fontWeight: 800,
              lineHeight: 1.5,
              paddingBlock: 4,
              color: '#faf8f2',
              textShadow: '0 6px 28px rgba(0, 0, 0, 0.85)',
            }}
          >
            काली घाटी हवेली
          </div>
          <div
            style={{
              fontFamily: "'Noto Sans Devanagari', sans-serif",
              fontSize: Math.round(width * 0.022),
              fontWeight: 600,
              lineHeight: 1.6,
              color: '#c4e4e2',
              marginTop: 6,
            }}
          >
            ₹50,000 का भूतिया चैलेंज — पार्ट 1
          </div>
        </AbsoluteFill>
      ) : null}

      {/* Crisp Vector Part 2 Cliffhanger Outro Card */}
      {outroOpacity > 0.01 ? (
        <AbsoluteFill
          style={{
            opacity: outroOpacity,
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 48,
            background: 'radial-gradient(circle at 50% 45%, rgba(18, 36, 36, 0.45), rgba(6, 14, 15, 0.92))',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 20px',
              borderRadius: 999,
              border: '1px solid rgba(255, 155, 58, 0.6)',
              background: 'rgba(255, 125, 28, 0.16)',
              color: '#ffb45c',
              fontFamily: "'Noto Sans Devanagari', sans-serif",
              fontSize: 16,
              fontWeight: 700,
              lineHeight: 1.55,
              marginBottom: 14,
            }}
          >
            पार्ट 2 जल्द आ रहा है
          </div>
          <div
            style={{
              fontFamily: "'Noto Sans Devanagari', sans-serif",
              fontSize: Math.round(width * 0.048),
              fontWeight: 800,
              lineHeight: 1.55,
              paddingBlock: 4,
              color: '#fffaf2',
              textShadow: '0 6px 28px rgba(0, 0, 0, 0.9)',
            }}
          >
            क्या चंटू ज़िंदा बच पाएगा?
          </div>
          <div
            style={{
              fontFamily: "'Noto Sans Devanagari', sans-serif",
              fontSize: Math.round(width * 0.02),
              lineHeight: 1.6,
              color: '#cbe3e1',
              marginTop: 10,
            }}
          >
            वीडियो को Like करें और Channel को Subscribe ज़रूर करें
          </div>
        </AbsoluteFill>
      ) : null}

      {/* Smooth Opening Fade-In */}
      {openingFade > 0.01 ? (
        <AbsoluteFill style={{ backgroundColor: '#061112', opacity: openingFade, pointerEvents: 'none' }} />
      ) : null}
    </AbsoluteFill>
  );
};
