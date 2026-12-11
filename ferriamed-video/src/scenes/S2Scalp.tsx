import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {float, mix3, prog} from '../anim';
import {Follicle, SkinBlock} from '../three/Anatomy';
import {Label3D} from '../three/Label3D';
import {CameraRig, Stage} from '../three/Stage';
import {Kinetic} from '../ui/Kinetic';
import {C} from '../theme';

export const FOLLICLE_X = [-0.9, -0.3, 0.3, 0.9];

export const S2Scalp: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const reveal = prog(t, 0.0, 3.4);
  const drift = prog(t, 3.4, 7.7);
  let pos = mix3([0.1, 2.4, 1.6], [0.6, -0.1, 7.8], reveal);
  pos = mix3(pos, [0.35, -0.25, 7.0], drift);
  const target = mix3([0.0, 0.3, 0.6], [0.05, -0.65, 0.6], reveal);
  const l = (a: number) => prog(t, a, a + 0.5) * (1 - prog(t, 7.1, 7.6));
  const fade = 1 - prog(t, 0, 0.7);
  return (
    <AbsoluteFill>
      <Stage keyPos={[-3, 6, 6]}>
        <CameraRig pos={pos} target={target} fov={34} />
        <group position-y={float(t, 0.02, 0.6)}>
          <SkinBlock width={2.6} zDepth={1.2} />
          {FOLLICLE_X.map((x, i) => (
            <Follicle key={i} position={[x, 0, 0.6]} growth={prog(t, 0.6 + i * 0.25, 3.6 + i * 0.25)} sway={0.12 * Math.sin(i * 2.1) + float(t, 0.03, 1.2, i)} />
          ))}
          <Label3D text="HAIR SHAFT" position={[0.62, 0.95, 0.75]} anchor={[0.34, 0.55, 0.62]} opacity={l(3.6)} height={0.13} />
          <Label3D text="HAIR FOLLICLE" position={[0.55, -0.15, 0.9]} anchor={[0.33, -0.5, 0.65]} opacity={l(4.4)} height={0.13} />
          <Label3D text="HAIR ROOT (BULB)" position={[0.45, -1.55, 0.9]} anchor={[0.3, -1.12, 0.65]} opacity={l(5.2)} height={0.13} />
        </group>
      </Stage>
      <Kinetic lines={[['Inside', 'the', 'scalp']]} keys={['scalp']} start={1.6} end={7.4} tone="light" />
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, ${C.beige} 0%, ${C.champagne} 70%)`, opacity: fade}} />
    </AbsoluteFill>
  );
};
