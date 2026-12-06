import React from 'react';
import { Composition } from 'remotion';
import { KaliGhatiComposition } from './KaliGhatiComposition';
import { DEFAULT_TIMELINE } from '../engine/timeline.js';

const FPS = DEFAULT_TIMELINE.fps || 30;
const DURATION_FRAMES = Math.ceil((DEFAULT_TIMELINE.duration || 315) * FPS);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="KaliGhatiEp1"
        component={KaliGhatiComposition}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={1280}
        height={720}
        defaultProps={{
          timeline: DEFAULT_TIMELINE,
          audioUrl: null,
          speechEnvelope: [],
        }}
      />
      <Composition
        id="KaliGhatiEp1FullHD"
        component={KaliGhatiComposition}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
        defaultProps={{
          timeline: DEFAULT_TIMELINE,
          audioUrl: null,
          speechEnvelope: [],
        }}
      />
      <Composition
        id="KaliGhatiPreview"
        component={KaliGhatiComposition}
        durationInFrames={900}
        fps={FPS}
        width={1280}
        height={720}
        defaultProps={{
          timeline: DEFAULT_TIMELINE,
          audioUrl: null,
          speechEnvelope: [],
        }}
      />
    </>
  );
};
