import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {float, prog} from '../anim';
import {Head} from '../three/Character';
import {Label3D} from '../three/Label3D';
import {CameraRig, Stage} from '../three/Stage';
import {Kinetic, Note} from '../ui/Kinetic';
import {C, FONT} from '../theme';

const S = 7; // head scale
const onScalp = (theta: number, phi: number, lift = 1.03): [number, number, number] => {
  const d = new THREE.Vector3(Math.sin(theta) * Math.sin(phi), Math.cos(theta), Math.sin(theta) * Math.cos(phi));
  return [d.x * 0.13 * 0.95 * S * lift, d.y * 0.13 * 1.12 * S * lift + 0.2, d.z * 0.13 * S * lift];
};
const ZONES = [
  {name: 'HAIRLINE PATTERN', th: 0.75, ph: 0.0, at: 2.6, lp: [0.55, 1.75, 1.5] as [number, number, number]},
  {name: 'HAIR DENSITY', th: 0.15, ph: 0, at: 3.6, lp: [-0.75, 1.6, -0.2] as [number, number, number]},
  {name: 'FOLLICLE CONDITION', th: 0.85, ph: 1.3, at: 4.6, lp: [1.05, 1.3, 0.3] as [number, number, number]},
];
const CAUSES = ['GENETICS', 'HORMONES', 'STRESS', 'NUTRITION', 'HEALTH CONDITIONS'];

const Bar: React.FC<{label: string; v: number; p: number}> = ({label, v, p}) => (
  <div style={{marginBottom: 22, opacity: p}}>
    <div style={{fontSize: 24, letterSpacing: 3, color: C.charcoal, fontWeight: 500}}>{label}</div>
    <div style={{height: 10, borderRadius: 5, background: 'rgba(36,35,35,0.12)', marginTop: 8}}>
      <div style={{height: 10, borderRadius: 5, width: `${v * p * 100}%`, background: C.teal}} />
    </div>
  </div>
);

export const S4Diagnosis: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const orbit = -0.6 + t * 0.16;
  const r = 10.5;
  const pos: [number, number, number] = [Math.sin(orbit) * 4.6, 10.2 - t * 0.12, Math.cos(orbit) * 4.6];
  const scan = (t * 0.45) % 1;
  const causes = prog(t, 0.3, 0.9) * (1 - prog(t, 3.2, 3.8));
  const cards = prog(t, 3.6, 4.4) * (1 - prog(t, 7.0, 7.5));
  return (
    <AbsoluteFill>
      <Stage keyPos={[-4, 7, 5]}>
        <CameraRig pos={pos} target={[0, 0.2, 0]} fov={30} />
        <group position-y={float(t, 0.04, 0.7)}>
          <group position-y={0.2} scale={S}>
            <Head />
          </group>
          {/* scanning ring */}
          <mesh position={[0, 0.2 + 0.13 * 1.12 * S * (1 - scan * 1.4), 0]} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.13 * S * Math.sqrt(Math.max(0.05, 1 - (1 - scan * 1.4) ** 2)) * 1.05, 0.012, 8, 96]} />
            <meshBasicMaterial color={C.tealLight} transparent opacity={0.75 * prog(t, 0.5, 1.2) * (1 - prog(t, 7, 7.5))} toneMapped={false} />
          </mesh>
          {ZONES.map((z, i) => {
            const p = prog(t, z.at, z.at + 0.5) * (1 - prog(t, 7, 7.5));
            const pulse = 1 + Math.sin(t * 4 + i) * 0.12;
            return (
              <group key={z.name}>
                <mesh position={onScalp(z.th, z.ph)} scale={pulse * p}>
                  <sphereGeometry args={[0.16, 24, 24]} />
                  <meshBasicMaterial color={C.tealLight} transparent opacity={0.55} toneMapped={false} />
                </mesh>
                <Label3D text={z.name} position={z.lp} anchor={onScalp(z.th, z.ph, 1.06)} opacity={p} height={0.15} />
              </group>
            );
          })}
        </group>
      </Stage>
      <Kinetic lines={[['Every', 'case', 'is'], ['different']]} keys={['different']} start={0.2} end={7.2} />
      <div style={{position: 'absolute', top: 560, width: '100%', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 16, padding: '0 90px', boxSizing: 'border-box', fontFamily: FONT}}>
        {CAUSES.map((c, i) => {
          const p = prog(t, 0.5 + i * 0.18, 1.0 + i * 0.18) * causes;
          return (
            <span key={c} style={{opacity: p, transform: `translateY(${(1 - p) * 20}px)`, border: `2px solid ${C.teal}`, color: C.teal, borderRadius: 40, padding: '10px 26px', fontSize: 26, letterSpacing: 3, fontWeight: 500, background: 'rgba(255,255,255,0.35)'}}>
              {c}
            </span>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: 90, right: 90, bottom: 150, fontFamily: FONT, padding: 36, borderRadius: 28, background: 'rgba(255,255,255,0.45)', backdropFilter: 'blur(6px)', opacity: cards, transform: `translateY(${(1 - cards) * 30}px)`}}>
        <Bar label="HAIR DENSITY" v={0.62} p={prog(t, 3.8, 4.8)} />
        <Bar label="FOLLICLE CONDITION" v={0.48} p={prog(t, 4.2, 5.2)} />
        <Bar label="HAIRLINE PATTERN" v={0.7} p={prog(t, 4.6, 5.6)} />
      </div>
      <Note text="ILLUSTRATIVE GRAPHICS — NOT PATIENT DATA" opacity={cards} bottom={95} />
    </AbsoluteFill>
  );
};
