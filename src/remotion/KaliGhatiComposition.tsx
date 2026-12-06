import React, { useEffect, useRef } from 'react';
import { AbsoluteFill, Audio, useCurrentFrame, useVideoConfig } from 'remotion';
import { createKaliGhatiEngine } from '../engine/studioEngine.js';
import { DEFAULT_TIMELINE } from '../engine/timeline.js';

export interface KaliGhatiProps {
  timeline?: typeof DEFAULT_TIMELINE;
  audioUrl?: string | null;
  speechEnvelope?: number[];
  showEndCard?: boolean;
  onEngineReady?: (engine: ReturnType<typeof createKaliGhatiEngine> | null) => void;
}

/**
 * Pure, Zero-Clutter Horror Composition:
 * - Zero watermarks, zero intrusive text
 * - Zero-GPU-cost cinematic horror vignette + lightning screen flash + smooth cut dips
 */
export const KaliGhatiComposition: React.FC<KaliGhatiProps> = ({
  timeline = DEFAULT_TIMELINE,
  audioUrl = null,
  speechEnvelope = [],
  showEndCard = true,
  onEngineReady,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ReturnType<typeof createKaliGhatiEngine> | null>(null);

  const t = frame / fps;
  const activeTimeline = timeline || DEFAULT_TIMELINE;

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = createKaliGhatiEngine(mountRef.current, width, height, activeTimeline);
    engineRef.current = engine;
    engine.renderFrame(t);
    if (onEngineReady) onEngineReady(engine);
    return () => {
      if (onEngineReady) onEngineReady(null);
      engine.dispose();
      engineRef.current = null;
    };
  }, [width, height]);

  useEffect(() => {
    if (engineRef.current && activeTimeline) {
      engineRef.current.setTimeline(activeTimeline);
    }
  }, [activeTimeline]);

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

  // Smooth 140ms cinematic cut dip on major location changes
  let cutDip = 0;
  let flashOpacity = 0;
  for (const b of activeTimeline.beats as any[]) {
    if (b.cutDip) {
      const dist = Math.abs(t - b.start);
      if (dist < 0.14) cutDip = Math.max(cutDip, (1 - dist / 0.14) * 0.78);
    }
    if (typeof b.lightningAt === 'number' && t >= b.start && t < b.end) {
      const p = (t - b.start) / Math.max(0.001, b.end - b.start);
      const dt = p - b.lightningAt;
      if (dt >= 0 && dt < 0.015) flashOpacity = 0.28;
      else if (dt >= 0.025 && dt < 0.042) flashOpacity = 0.18;
    }
  }

  const openingFade = t < 0.6 ? 1 - t / 0.6 : 0;

  const outroBeat: any = activeTimeline.beats[activeTimeline.beats.length - 1];
  let outroOpacity = 0;
  if (showEndCard && outroBeat?.showOutroCard) {
    const [s] = outroBeat.showOutroCard;
    if (t >= s) outroOpacity = Math.min(1, (t - s) / 0.9);
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#091518', overflow: 'hidden' }}>
      {audioUrl ? <Audio src={audioUrl} /> : null}

      {/* Pure 16:9 Three.js Stage */}
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* Zero-GPU-Cost Cinematic Horror Vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background: 'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 54%, rgba(3,8,10,0.68) 100%)',
        }}
      />

      {/* Thunder Lightning Screen Flash */}
      {flashOpacity > 0 ? (
        <AbsoluteFill style={{ backgroundColor: '#d9f0ff', opacity: flashOpacity, pointerEvents: 'none' }} />
      ) : null}

      {/* Optional Clean End CTA Card */}
      {outroOpacity > 0.01 ? (
        <AbsoluteFill
          style={{
            opacity: outroOpacity,
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 48,
            background: 'radial-gradient(circle at 50% 45%, rgba(12, 26, 30, 0.45), rgba(4, 10, 12, 0.94))',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '6px 18px',
              borderRadius: 999,
              border: '1px solid rgba(255, 165, 72, 0.55)',
              background: 'rgba(255, 132, 32, 0.15)',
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
              fontSize: Math.round(width * 0.044),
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
              fontSize: Math.round(width * 0.019),
              lineHeight: 1.6,
              color: '#cbe3e1',
              marginTop: 8,
            }}
          >
            Like करें • Subscribe करें
          </div>
        </AbsoluteFill>
      ) : null}

      {/* Smooth Opening & Cut Dip */}
      {Math.max(openingFade, cutDip) > 0.01 ? (
        <AbsoluteFill
          style={{
            backgroundColor: '#04090b',
            opacity: Math.max(openingFade, cutDip),
            pointerEvents: 'none',
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
