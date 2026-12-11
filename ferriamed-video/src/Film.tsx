import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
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

export const Film: React.FC = () => (
  <AbsoluteFill style={{background: '#2A201B'}}>
    {(Object.keys(SHOTS) as ShotKey[]).map((k) => {
      const s = SHOTS[k];
      const Comp = COMP[k];
      const from = Math.round(s.from * FPS);
      return (
        <Sequence key={k} from={from} durationInFrames={Math.round(s.to * FPS) - from} name={k}>
          <AbsoluteFill style={{background: BG[k] ?? '#2A201B'}}>
            <Comp />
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
