import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {prog} from './anim';
import {S1Mirror} from './scenes/S1Mirror';
import {S2Scalp} from './scenes/S2Scalp';
import {S3DHT} from './scenes/S3DHT';
import {S4Diagnosis} from './scenes/S4Diagnosis';
import {S5Journey} from './scenes/S5Journey';
import {S6Reveal} from './scenes/S6Reveal';
import {C, FPS, SCENES} from './theme';

const BG: Record<string, string> = {
  s1: `radial-gradient(circle at 50% 45%, #F1E0D1 0%, ${C.beige} 40%, ${C.champagne} 100%)`,
  s2: `radial-gradient(circle at 50% 40%, #B98E74 0%, #7B5646 55%, #3E2C25 100%)`,
  s3: `radial-gradient(circle at 50% 40%, #B98E74 0%, #7B5646 55%, #3E2C25 100%)`,
  s4: `radial-gradient(circle at 50% 45%, #F1E0D1 0%, ${C.beige} 40%, ${C.champagne} 100%)`,
  s5: `radial-gradient(circle at 50% 45%, #F1E0D1 0%, ${C.beige} 40%, ${C.champagne} 100%)`,
  s6: C.beige,
};
const COMP: Record<string, React.FC> = {s1: S1Mirror, s2: S2Scalp, s3: S3DHT, s4: S4Diagnosis, s5: S5Journey, s6: S6Reveal};

const Fade: React.FC<{children: React.ReactNode; bg: string; fadeIn: boolean}> = ({children, bg, fadeIn}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  return <AbsoluteFill style={{background: bg, opacity: fadeIn ? prog(t, 0, 0.5) : 1}}>{children}</AbsoluteFill>;
};

export const Film: React.FC = () => (
  <AbsoluteFill style={{background: C.champagne}}>
    {Object.entries(SCENES).map(([k, s], i) => {
      const Comp = COMP[k];
      return (
        <Sequence key={k} from={Math.round(s.from * FPS)} durationInFrames={Math.round((s.to - s.from) * FPS)} name={k}>
          <Fade bg={BG[k]} fadeIn={i > 0 && k !== 's2' && k !== 's6'}>
            <Comp />
          </Fade>
        </Sequence>
      );
    })}
    {/* subtle film vignette, shared by every scene */}
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, transparent 60%, rgba(36,35,35,0.22) 100%)', pointerEvents: 'none'}} />
    <Audio src={staticFile('audio/vo.wav')} volume={1} />
    <Audio src={staticFile('audio/music.wav')} volume={0.8} />
    <Audio src={staticFile('audio/sfx.wav')} volume={0.7} />
  </AbsoluteFill>
);
