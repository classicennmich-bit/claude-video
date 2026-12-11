import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {float, mix, mix3, prog} from '../anim';
import {DHTMolecule, Follicle, SkinBlock} from '../three/Anatomy';
import {Label3D} from '../three/Label3D';
import {CameraRig, Stage} from '../three/Stage';
import {Kinetic, Note} from '../ui/Kinetic';

const N = 10;

export const S3DHT: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const mini = prog(t, 5.6, 10.2);
  const size = mix(1, 0.32, mini);
  const p1 = prog(t, 0, 5.5);
  const p2 = prog(t, 9.0, 11.5);
  let pos = mix3([0, 0.1, 7.6], [0.15, -0.1, 6.8], p1);
  pos = mix3(pos, [0.4, -0.3, 5.9], p2);
  const target = mix3([0, -0.55, 0.6], [0.5, -0.5, 0.6], p2);
  const l = (a: number, b = 11) => prog(t, a, a + 0.5) * (1 - prog(t, b, b + 0.4));
  const arrive = prog(t, 2.0, 4.2);
  return (
    <AbsoluteFill>
      <Stage keyPos={[-3, 6, 6]}>
        <CameraRig pos={pos} target={target} fov={34} />
        <group position-y={float(t, 0.02, 0.6)}>
          <SkinBlock width={2.6} zDepth={1.2} />
          <Follicle position={[-0.55, 0, 0.6]} size={1} sway={0.05 + float(t, 0.03, 1.1)} />
          <Follicle position={[0.55, 0, 0.6]} size={size} sway={-0.05 + float(t, 0.03, 1.1, 2)} />
          {Array.from({length: N}).map((_, i) => {
            const a = (i / N) * Math.PI * 2 + t * 0.5;
            const rad = mix(1.3, 0.32 + (i % 3) * 0.12, arrive);
            const y = mix(0.9 - (i % 5) * 0.2, -0.25 - (i % 5) * 0.17 * (0.5 + size * 0.5), arrive);
            return (
              <DHTMolecule
                key={i}
                position={[0.55 + Math.cos(a) * rad, y + float(t, 0.04, 1.6, i), 0.75 + Math.abs(Math.sin(a)) * rad * 0.4]}
                rotation={[t * 0.8 + i, t * 0.6 + i * 2, 0]}
                scale={prog(t, 1.6 + i * 0.05, 2.4 + i * 0.05) * 1.15}
              />
            );
          })}
          <Label3D text="HEALTHY FOLLICLE" position={[-0.55, 1.6, 0.7]} opacity={l(0.8, 9)} height={0.12} />
          <Label3D text="DHT" position={[0.7, 0.85, 0.9]} anchor={[0.75, 0.25, 0.85]} opacity={l(2.8, 9)} />
          <Label3D text="MINIATURIZATION" position={[0.4, -1.6, 0.9]} anchor={[0.55, -0.72, 0.65]} opacity={l(6.4, 11)} height={0.12} />
          <Label3D text="THINNER HAIR" position={[0.75, 0.95, 0.9]} anchor={[0.57, 0.45, 0.62]} opacity={l(9.4, 11)} height={0.1} />
        </group>
      </Stage>
      <Kinetic lines={[['The', 'role', 'of', 'DHT']]} keys={['DHT']} start={0.6} end={11.1} tone="light" />
      <Note text="ANDROGENETIC HAIR LOSS  ·  SIMPLIFIED ILLUSTRATION" opacity={prog(t, 1, 2) * (1 - prog(t, 10.8, 11.3))} tone="light" />
    </AbsoluteFill>
  );
};
