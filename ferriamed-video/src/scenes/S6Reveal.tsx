import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {mix, prog} from '../anim';
import {DHTMolecule, Follicle} from '../three/Anatomy';
import {CameraRig, Stage} from '../three/Stage';
import {C, FONT} from '../theme';

const ITEMS: {from: [number, number, number]; kind: 'f' | 'd' | 'disc'}[] = [
  {from: [-2.2, 2.6, 0], kind: 'f'},
  {from: [2.3, 2.2, -0.5], kind: 'd'},
  {from: [-2.0, -2.4, 0.4], kind: 'disc'},
  {from: [2.1, -2.6, 0], kind: 'd'},
  {from: [0.2, 3.2, -1], kind: 'disc'},
];

export const S6Reveal: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const gather = prog(t, 0.2, 1.8);
  const logo = prog(t, 1.4, 2.9);
  const line1 = prog(t, 3.0, 3.8);
  const cta = prog(t, 4.0, 4.8);
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 42%, #F3E3D5 0%, ${C.beige} 35%, ${C.champagne} 100%)`}}>
      <Stage>
        <CameraRig pos={[0, 0, 7]} target={[0, 0, 0]} fov={35} />
        {ITEMS.map((it, i) => {
          const p = gather;
          const s = mix(1, 0.05, p) * (1 - prog(t, 1.6, 1.9));
          const pos: [number, number, number] = [mix(it.from[0], 0, p), mix(it.from[1], 0.9, p), mix(it.from[2], 0, p)];
          return (
            <group key={i} position={pos} scale={s} rotation={[t * 0.5 + i, t * 0.7, 0]}>
              {it.kind === 'f' && <Follicle size={0.8} scale={0.8} />}
              {it.kind === 'd' && <DHTMolecule scale={3} glow={0.2} />}
              {it.kind === 'disc' && (
                <mesh>
                  <cylinderGeometry args={[0.3, 0.34, 0.08, 40]} />
                  <meshStandardMaterial color={C.teal} roughness={0.5} />
                </mesh>
              )}
            </group>
          );
        })}
      </Stage>
      {/* light bloom where the elements converge */}
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 40%, rgba(255,255,255,${0.7 * prog(t, 1.3, 1.8) * (1 - prog(t, 1.9, 3))}) 0%, transparent 40%)`}} />
      <div style={{position: 'absolute', top: 470, width: '100%', display: 'flex', justifyContent: 'center'}}>
        <div style={{clipPath: `inset(${(1 - logo) * 100}% 0 0 0)`, transform: `translateY(${(1 - logo) * 40}px)`, filter: `blur(${(1 - logo) * 8}px) drop-shadow(0 10px 30px rgba(36,35,35,0.18))`, opacity: Math.min(1, logo * 1.5)}}>
          <Img src={staticFile('brand/ferriamed-logo.png')} style={{width: 560, height: 'auto', display: 'block'}} />
        </div>
      </div>
      <div style={{position: 'absolute', top: 1330, width: '100%', textAlign: 'center', fontFamily: FONT, color: C.charcoal, fontSize: 46, lineHeight: 1.35, opacity: line1, transform: `translateY(${(1 - line1) * 20}px)`}}>
        Your hair journey starts
        <br />
        with <span style={{fontWeight: 600, color: C.teal}}>understanding.</span>
      </div>
      <div style={{position: 'absolute', top: 1520, width: '100%', display: 'flex', justifyContent: 'center', opacity: cta, transform: `translateY(${(1 - cta) * 20}px) scale(${0.96 + cta * 0.04})`}}>
        <div style={{fontFamily: FONT, background: C.teal, color: C.white, fontSize: 36, fontWeight: 500, letterSpacing: 1, padding: '26px 64px', borderRadius: 60, boxShadow: '0 12px 34px rgba(7,86,106,0.35)'}}>
          Start your consultation
        </div>
      </div>
    </AbsoluteFill>
  );
};
