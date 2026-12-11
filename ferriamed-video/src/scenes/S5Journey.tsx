import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {float, mix, prog} from '../anim';
import {Character} from '../three/Character';
import {Label3D} from '../three/Label3D';
import {CameraRig, ShadowFloor, Stage} from '../three/Stage';
import {Kinetic} from '../ui/Kinetic';
import {C} from '../theme';

const STEPS = ['CONSULTATION', 'ASSESSMENT', 'TREATMENT PLAN', 'FOLLOW-UP'];
const X = [-2.4, -0.8, 0.8, 2.4];
const AT = [0.9, 2.4, 3.9, 5.4];
const zOf = (x: number) => -Math.cos((x / 2.4) * 0.9) * 0.6 + 0.6;

export const S5Journey: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const walkP = prog(t, 0.6, 6.0, (x) => x);
  const cx = mix(-2.9, 2.4, walkP);
  const moving = t > 0.6 && t < 6.0;
  const path = useMemo(() => new THREE.CatmullRomCurve3(X.map((x) => new THREE.Vector3(x, 0.12, zOf(x)))), []);
  const lineGeo = useMemo(() => new THREE.TubeGeometry(path, 160, 0.025, 8, false), [path]);
  const draw = prog(t, 0.6, 6.0, (x) => x);
  lineGeo.setDrawRange(0, Math.floor(lineGeo.index!.count * draw));
  const fx = Math.max(-2.2, Math.min(2.2, cx));
  const pos: [number, number, number] = [fx - 1.0, 2.2, 8.2];
  const target: [number, number, number] = [fx + 0.35, 0.95, 0.3];
  const brand = prog(t, 2.6, 3.4);
  const wipe = prog(t, 6.9, 8.0);
  return (
    <AbsoluteFill>
      <Stage keyPos={[-3, 7, 6]}>
        <CameraRig pos={pos} target={target} fov={34} />
        <group position-y={float(t, 0.03, 0.6)}>
          <mesh position={[0, -0.1, 0.3]} receiveShadow castShadow>
            <boxGeometry args={[6.4, 0.2, 2.0]} />
            <meshStandardMaterial color={C.beige} roughness={0.9} />
          </mesh>
          <mesh geometry={lineGeo}>
            <meshBasicMaterial color={C.tealLight} toneMapped={false} />
          </mesh>
          {X.map((x, i) => {
            const on = prog(t, AT[i], AT[i] + 0.4);
            return (
              <group key={i} position={[x, 0, zOf(x)]}>
                <mesh position-y={0.05} castShadow receiveShadow>
                  <cylinderGeometry args={[0.32, 0.36, 0.1, 48]} />
                  <meshStandardMaterial color={on > 0.5 ? C.teal : C.white} roughness={0.5} emissive={C.teal} emissiveIntensity={on * 0.3} />
                </mesh>
                <mesh position-y={0.11} rotation-x={-Math.PI / 2}>
                  <ringGeometry args={[0.36, 0.36 + 0.08 * on, 48]} />
                  <meshBasicMaterial color={C.tealLight} transparent opacity={on * (1 - prog(t, AT[i] + 0.4, AT[i] + 1.4)) + on * 0.3} toneMapped={false} />
                </mesh>
                <Label3D text={STEPS[i]} position={[0, 2.05, 0]} anchor={[0, 0.14, 0]} opacity={on} height={0.15} />
              </group>
            );
          })}
          <Character
            position={[cx, 0.0, zOf(Math.max(-2.4, Math.min(2.4, cx))) + 0.2]}
            rotation-y={Math.PI / 2 - 0.25}
            walk={t * 7}
            stride={moving ? 0.35 : 0}
            rArm={[moving ? Math.sin(t * 7 + Math.PI) * 0.3 : 0, 0]}
            lArm={[moving ? Math.sin(t * 7) * 0.3 : 0, 0]}
            headYaw={-0.3}
            scale={0.95}
            position-y={moving ? Math.abs(Math.sin(t * 7)) * 0.03 : 0}
          />
          <ShadowFloor y={-0.21} opacity={0.15} />
        </group>
      </Stage>
      <Kinetic lines={[['The', 'right', 'approach']]} keys={['approach']} start={0.2} end={2.5} />
      <div style={{position: 'absolute', top: 170, width: '100%', display: 'flex', justifyContent: 'center', opacity: brand * (1 - wipe)}}>
        <div style={{transform: `translateY(${(1 - brand) * 20}px)`, display: 'flex', alignItems: 'center', gap: 26}}>
          <div style={{background: `linear-gradient(160deg, ${C.beige}, ${C.champagne})`, borderRadius: 28, padding: '26px 34px', boxShadow: '0 14px 40px rgba(36,35,35,0.18)'}}>
            <Img src={staticFile('brand/ferriamed-logo.png')} style={{width: 190, display: 'block'}} />
          </div>
        </div>
      </div>
      {/* brand-coloured transition into the reveal */}
      <AbsoluteFill style={{background: C.teal, clipPath: `circle(${wipe * 140}% at 50% 55%)`}} />
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, ${C.beige}, ${C.champagne})`, clipPath: `circle(${prog(t, 7.4, 8.0) * 140}% at 50% 55%)`}} />
    </AbsoluteFill>
  );
};
