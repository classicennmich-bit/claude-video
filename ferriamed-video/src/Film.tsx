import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {prog, snap} from './anim';
import {Diagnosis, Journey, Reveal} from './shots/Brand';
import {Micro} from './shots/Micro';
import {CausesRoom, CombInsert, MirrorClose, PillowInsert, RoomOpen, ScalpDive} from './shots/RoomShots';
import {C, FPS, SHOTS, ShotKey, VO_OFFSET} from './theme';
import {Captions} from './ui/Captions';
import {CauseChips} from './ui/CauseChips';

const COMP: Record<ShotKey, React.FC> = {
  room: RoomOpen,
  pillow: PillowInsert,
  comb: CombInsert,
  mirror: MirrorClose,
  dive: ScalpDive,
  micro: Micro,
  causes: CausesRoom,
  diag: Diagnosis,
  journey: Journey,
  reveal: Reveal,
};
const BG: Partial<Record<ShotKey, string>> = {
  micro: 'radial-gradient(circle at 50% 40%, #B98E74 0%, #7B5646 55%, #3E2C25 100%)',
};

/** Attention grabber on every cut: punch-in zoom, small whip rotation and a warm light flash. */
const CutPunch: React.FC<{children: React.ReactNode; strength?: number}> = ({children, strength = 1}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const p = prog(t, 0, 0.35, snap);
  const scale = 1 + (1 - p) * 0.14 * strength;
  const rot = (1 - p) * 2.2 * strength;
  const flash = (1 - prog(t, 0, 0.18)) * 0.35 * strength;
  return (
    <AbsoluteFill style={{transform: `scale(${scale}) rotate(${rot}deg)`}}>
      {children}
      <AbsoluteFill style={{background: 'radial-gradient(circle at 30% 30%, rgba(255,226,184,1), rgba(255,226,184,0) 70%)', opacity: flash, mixBlendMode: 'screen'}} />
    </AbsoluteFill>
  );
};

export const Film: React.FC = () => (
  <AbsoluteFill style={{background: '#2A201B'}}>
    {(Object.keys(SHOTS) as ShotKey[]).map((k) => {
      const s = SHOTS[k];
      const Comp = COMP[k];
      const from = Math.round(s.from * FPS);
      return (
        <Sequence key={k} from={from} durationInFrames={Math.round(s.to * FPS) - from} name={k}>
          <AbsoluteFill style={{background: BG[k] ?? '#2A201B'}}>
            {k === 'room' ? <Comp /> : (
              <CutPunch strength={k === 'micro' || k === 'reveal' ? 1.4 : 1}>
                <Comp />
              </CutPunch>
            )}
          </AbsoluteFill>
        </Sequence>
      );
    })}
    <Sequence from={Math.round(SHOTS.causes.from * FPS)} durationInFrames={Math.round((SHOTS.causes.to - SHOTS.causes.from) * FPS)} name="cause-chips">
      <CauseChips />
    </Sequence>
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, transparent 58%, rgba(20,14,10,0.35) 100%)', pointerEvents: 'none'}} />
    <Captions />
    <Sequence from={Math.round(VO_OFFSET * FPS)} name="voice-over">
      <Audio src={staticFile('audio/vo.wav')} />
    </Sequence>
    <Audio src={staticFile('audio/music.wav')} volume={0.55} />
    <Audio src={staticFile('audio/sfx.wav')} volume={0.8} />
  </AbsoluteFill>
);
