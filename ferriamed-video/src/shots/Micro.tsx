import React from 'react';
import {AbsoluteFill} from 'remotion';
import {float, mix, path3, prog, snap} from '../anim';
import {DHTMolecule, Follicle, SkinBlock} from '../three/Anatomy';
import {Label3D} from '../three/Label3D';
import {CameraRig, Stage} from '../three/Stage';
import {C, FONT_AR, SHOTS, wt} from '../theme';
import {useGlobalTime} from './util';

const XS = [-0.9, -0.3, 0.3, 0.9];
const SUSCEPTIBLE = [false, false, true, true];
const Z = 0.6;
const N = 8;

/** 06 — inside the scalp: follicle anatomy → DHT → miniaturisation, one continuous camera move. */
export const Micro: React.FC = () => {
  const g = useGlobalTime('micro');
  const {from, to} = SHOTS.micro;
  const mini = prog(g, wt(48), wt(53));
  const glow = prog(g, wt(44), wt(45));
  const arrive = prog(g, wt(40) - 0.3, wt(42), snap);
  const pos = path3(g, [
    [from, [0.05, 2.0, 1.7]],
    [from + 1.1, [0.35, -0.25, 7.6]],
    [wt(34) - 0.05, [0.3, -0.3, 7.2]],
    [wt(34), [1.4, 0.4, 5.6]],
    [wt(46) - 0.05, [0.9, 0.0, 5.8]],
    [wt(46), [0.55, -0.45, 4.6]],
    [to, [0.6, -0.5, 4.2]],
  ]);
  const target = path3(g, [
    [from, [0, 0.2, Z]],
    [from + 1.1, [0.05, -0.65, Z]],
    [wt(34) - 0.05, [0.05, -0.65, Z]],
    [wt(34), [0.6, -0.3, Z]],
    [wt(46) - 0.05, [0.55, -0.4, Z]],
    [wt(46), [0.6, -0.6, Z]],
    [to, [0.6, -0.6, Z]],
  ]);
  const l = (a: number, b: number) => prog(g, a, a + 0.25, snap) * (1 - prog(g, b, b + 0.25));
  return (
    <AbsoluteFill>
      <Stage mood="micro" keyPos={[-3, 6, 6]}>
        <CameraRig pos={pos} target={target} fov={34} />
        <group position-y={float(g, 0.015, 0.9)}>
          <SkinBlock width={2.6} zDepth={1.2} />
          {XS.map((x, i) => (
            <Follicle
              key={i}
              position={[x, 0, Z]}
              size={SUSCEPTIBLE[i] ? mix(1, i === 3 ? 0.3 : 0.45, mini) : 1}
              growth={prog(g, from + 0.4 + i * 0.12, from + 1.6 + i * 0.12, snap)}
              sway={0.1 * Math.sin(i * 2.1) + float(g, 0.03, 1.3, i)}
              tint={SUSCEPTIBLE[i] ? (glow > 0.5 ? '#F0B36A' : '#EDB9A1') : '#EDB9A1'}
            />
          ))}
          {Array.from({length: N}).map((_, i) => {
            const fx = XS[2 + (i % 2)];
            const a = (i / N) * Math.PI * 2 + g * 0.9;
            const rad = mix(1.4, 0.16 + (i % 3) * 0.06, arrive);
            const y = mix(1.0 - (i % 4) * 0.25, -0.2 - (i % 5) * 0.16, arrive);
            return (
              <DHTMolecule
                key={i}
                position={[fx + Math.cos(a) * rad, y + float(g, 0.03, 2, i), Z + 0.18 + Math.abs(Math.sin(a)) * rad * 0.35]}
                rotation={[g + i, g * 0.8 + i * 2, 0]}
                scale={prog(g, wt(40) - 0.4 + i * 0.03, wt(40) + i * 0.03, snap) * 1.0}
              />
            );
          })}
          <Label3D text="HAIR SHAFT" position={[0.58, 0.95, 0.75]} anchor={[0.33, 0.55, Z + 0.02]} opacity={l(wt(27), wt(34) - 0.3)} height={0.12} />
          <Label3D text="HAIR FOLLICLE" position={[0.58, -0.15, 0.95]} anchor={[0.33, -0.45, Z + 0.05]} opacity={l(wt(30), wt(34) - 0.3)} height={0.12} />
          <Label3D text="HAIR ROOT" position={[0.5, -1.55, 0.95]} anchor={[0.3, -1.1, Z + 0.05]} opacity={l(wt(31), wt(34) - 0.3)} height={0.12} />
          <Label3D text="DHT" position={[1.05, 0.85, 1.0]} anchor={[0.85, 0.2, Z + 0.25]} opacity={l(wt(40), wt(48))} height={0.16} bg={C.dht} color={C.charcoal} />
          <Label3D text="HEALTHY" position={[-0.6, 1.5, 0.8]} opacity={l(wt(46), to)} height={0.11} />
          <Label3D text="MINIATURIZATION" position={[0.55, -1.6, 1.0]} anchor={[0.6, -0.75, Z + 0.05]} opacity={l(wt(48), to)} height={0.11} />
          <Label3D text="THINNER HAIR" position={[0.95, 1.05, 1.0]} anchor={[0.9, 0.5, Z + 0.02]} opacity={l(wt(52), to)} height={0.1} />
        </group>
      </Stage>
      <div
        dir="rtl"
        style={{position: 'absolute', bottom: 180, width: '100%', textAlign: 'center', fontFamily: FONT_AR, fontSize: 30, color: C.beige, opacity: 0.85 * prog(g, wt(34), wt(35)) * (1 - prog(g, to - 0.3, to))}}
      >
        تساقط الشعر الوراثي (الأندروجيني) · رسم توضيحي مبسّط
      </div>
    </AbsoluteFill>
  );
};
