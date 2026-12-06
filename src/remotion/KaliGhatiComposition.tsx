import React, { useEffect, useRef } from 'react';
import { AbsoluteFill, Audio, useCurrentFrame, useVideoConfig } from 'remotion';
import { createKaliGhatiEngine } from '../engine/studioEngine.js';
import { DEFAULT_TIMELINE } from '../engine/timeline.js';

export interface KaliGhatiProps {
  timeline?: typeof DEFAULT_TIMELINE;
  audioUrl?: string | null;
  speechEnvelope?: number[];
  showEndCard?: boolean;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

/**
 * Pure, Zero-Clutter Cinematic Composition:
 * - NO corner watermark badge
 * - NO intrusive opening text banner
 * - Smooth 120ms cinema cut dip between major location switches
 * - Optional clean Devanagari Part 2 end card ONLY at the final CTA beat
 */
export const KaliGhatiComposition: React.FC<KaliGhatiProps> = ({
  timeline = DEFAULT_TIMELINE,
  audioUrl = null,
  speechEnvelope = [],
  showEndCard = true,
  onCanvasReady,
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
    if (onCanvasReady) onCanvasReady(engine.getCanvas());
    return () => {
      if (onCanvasReady) onCanvasReady(null);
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

  // Subtle 140ms cinematic cut dip ONLY on major location transitions
  const majorCuts = ['04_gate_arrival', '06_walk_to_gate', '09_gate_creak_open', '13_chantu_sprint_yard', '16_outro_part2'];
  let cutDip = 0;
  for (const b of activeTimeline.beats) {
    if (majorCuts.includes(b.id)) {
      const dist = Math.abs(t - b.start);
      if (dist < 0.14) {
        cutDip = Math.max(cutDip, (1 - dist / 0.14) * 0.72);
      }
    }
  }

  const openingFade = t < 0.6 ? 1 - t / 0.6 : 0;

  // Optional clean Part 2 CTA card strictly during final 5s outro
  const outroBeat = activeTimeline.beats[activeTimeline.beats.length - 1];
  let outroOpacity = 0;
  if (showEndCard && outroBeat?.showOutroCard) {
    const [s] = outroBeat.showOutroCard;
    if (t >= s) {
      outroOpacity = Math.min(1, (t - s) / 0.9);
    }
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#162d2f', overflow: 'hidden' }}>
      {audioUrl ? <Audio src={audioUrl} /> : null}

      {/* Pure 16:9 Three.js Cinematic Stage */}
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* Clean Minimal End Card strictly on Final CTA Beat */}
      {outroOpacity > 0.01 ? (
        <AbsoluteFill
          style={{
            opacity: outroOpacity,
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 48,
            background: 'radial-gradient(circle at 50% 45%, rgba(16, 32, 34, 0.45), rgba(6, 14, 16, 0.92))',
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

      {/* Subtle transition & opening dip */}
      {Math.max(openingFade, cutDip) > 0.01 ? (
        <AbsoluteFill
          style={{
            backgroundColor: '#050c0d',
            opacity: Math.max(openingFade, cutDip),
            pointerEvents: 'none',
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
