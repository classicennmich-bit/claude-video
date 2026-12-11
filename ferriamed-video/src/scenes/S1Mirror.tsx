import React, {useMemo} from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {float, mix3, prog} from '../anim';
import {Character} from '../three/Character';
import {CameraRig, ShadowFloor, Stage} from '../three/Stage';
import {Kinetic} from '../ui/Kinetic';
import {C} from '../theme';

const Strand: React.FC<{seed: number; t: number}> = ({seed, t}) => {
  const geo = useMemo(() => {
    const pts = [0, 1, 2, 3].map((i) => new THREE.Vector3(Math.sin(seed * 3 + i) * 0.02, i * 0.035, Math.cos(seed + i * 1.7) * 0.02));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0025, 5, false);
  }, [seed]);
  const st = 0.6 + seed * 0.45;
  const p = Math.max(0, t - st);
  const a = Math.min(1, p * 2) * (1 - Math.min(1, Math.max(0, t - 4.6) * 2));
  const x = 0.6 + Math.sin(seed * 7.1) * 0.25 + Math.sin(p * 1.5 + seed) * 0.05;
  const z = Math.cos(seed * 5.3) * 0.25;
  const y = 1.85 - p * 0.22 + float(t, 0.02, 2, seed);
  return (
    <mesh geometry={geo} position={[x, y, z]} rotation={[p * 0.6 + seed, p * 0.4, seed]}>
      <meshStandardMaterial color={C.hair} transparent opacity={a} />
    </mesh>
  );
};

const Room: React.FC = () => (
  <group>
    {/* floating base */}
    <mesh position={[0, -0.12, 0]} receiveShadow castShadow>
      <boxGeometry args={[3.2, 0.24, 2.6]} />
      <meshStandardMaterial color={C.beige} roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.005, 0]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[3.2, 2.6]} />
      <meshStandardMaterial color="#D8B79C" roughness={0.95} />
    </mesh>
    {/* back wall + side wall */}
    <mesh position={[0, 1.3, -1.25]} receiveShadow>
      <boxGeometry args={[3.2, 2.6, 0.1]} />
      <meshStandardMaterial color="#EAD6C4" roughness={0.95} />
    </mesh>
    <mesh position={[-1.55, 1.3, 0]} receiveShadow>
      <boxGeometry args={[0.1, 2.6, 2.6]} />
      <meshStandardMaterial color="#E3CBB6" roughness={0.95} />
    </mesh>
    {/* window on side wall: warm light source */}
    <mesh position={[-1.49, 1.55, -0.2]} rotation-y={Math.PI / 2}>
      <planeGeometry args={[0.9, 1.1]} />
      <meshStandardMaterial color="#FFF1DC" emissive="#FFE2B8" emissiveIntensity={1.2} />
    </mesh>
    {[-0.2, 0.05, 0.3].map((y) => (
      <mesh key={y} position={[-1.48, 1.55 + y, -0.2]}>
        <boxGeometry args={[0.02, 0.025, 0.92]} />
        <meshStandardMaterial color="#C9A487" />
      </mesh>
    ))}
    {/* bed */}
    <mesh position={[-0.7, 0.22, -0.55]} castShadow receiveShadow>
      <boxGeometry args={[1.4, 0.36, 1.2]} />
      <meshStandardMaterial color="#F3E7DA" roughness={0.9} />
    </mesh>
    <mesh position={[-0.7, 0.5, -1.0]} castShadow>
      <capsuleGeometry args={[0.1, 0.8, 8, 16]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
    </mesh>
    <mesh position={[-0.7, 0.42, -0.3]} castShadow>
      <boxGeometry args={[1.42, 0.06, 0.75]} />
      <meshStandardMaterial color={C.champagne} roughness={0.9} />
    </mesh>
    {/* mirror on the right */}
    <group position={[1.35, 1.25, -0.6]} rotation-y={-Math.PI / 2 + 0.35}>
      <mesh castShadow>
        <boxGeometry args={[0.75, 1.75, 0.06]} />
        <meshStandardMaterial color={C.teal} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <planeGeometry args={[0.65, 1.65]} />
        <meshPhysicalMaterial color="#DCE7E8" roughness={0.08} metalness={0.6} clearcoat={1} />
      </mesh>
    </group>
  </group>
);

export const S1Mirror: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const push = prog(t, 0.2, 4.6);
  const dive = prog(t, 4.4, 6.0);
  const head: [number, number, number] = [0.55, 1.75, -0.05];
  let pos = mix3([-6.2, 5.0, 10.5], [-0.25, 1.95, 1.05], push);
  let target = mix3([0.1, 1.05, -0.2], [0.55, 1.68, -0.1], push);
  pos = mix3(pos, [0.5, 1.95, 0.02], dive);
  target = mix3(target, head, dive);
  const hand = prog(t, 1.2, 2.2) * (1 - prog(t, 3.4, 4.2));
  const flash = prog(t, 5.3, 6.1);
  const rot = interpolate(t, [0, 6], [0.06, -0.04]);
  return (
    <AbsoluteFill>
      <Stage>
        <CameraRig pos={pos} target={target} fov={30} />
        <group rotation-y={rot} position-y={float(t, 0.03, 0.7)}>
          <Room />
          <Character
            position={[0.55, 0, -0.05]}
            rotation-y={Math.PI / 2 - 0.55}
            headYaw={-0.25 + hand * 0.1}
            headPitch={0.05 + hand * 0.12}
            rArm={[2.9 * hand, -0.75 * hand]}
            blink={t > 2.6 && t < 2.75 ? 1 : 0}
            brow={hand}
          />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Strand key={i} seed={i} t={t} />
          ))}
          <ShadowFloor y={-0.25} opacity={0.18} />
        </group>
      </Stage>
      <Kinetic lines={[['Why', 'does', 'hair'], ['get', 'thinner?']]} keys={['thinner?']} start={0.5} end={4.3} />
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, ${C.beige} 0%, ${C.champagne} 70%)`, opacity: flash}} />
    </AbsoluteFill>
  );
};
