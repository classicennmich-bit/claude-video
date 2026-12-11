import React from 'react';
import {C} from '../theme';

/**
 * The one permanent character: a ~40-year-old Gulf Arab man, stylised minimal proportions,
 * short neat beard, slightly receding hairline, neutral beige clothing.
 * Only pose parameters change between scenes — never the design.
 */
export type Pose = {
  headYaw?: number; // radians
  headPitch?: number;
  rArm?: [number, number]; // [forward, sideways] raise
  lArm?: [number, number];
  blink?: number; // 0 open → 1 closed
  brow?: number; // 0 neutral → 1 slightly concerned
  outfit?: string;
  walk?: number; // walk-cycle phase (radians); 0 = standing
  stride?: number;
};

const M: React.FC<{c: string; r?: number}> = ({c, r = 0.75}) => <meshStandardMaterial color={c} roughness={r} metalness={0} />;

const Arm: React.FC<{side: 1 | -1; raise: [number, number]; sleeve: string}> = ({side, raise, sleeve}) => (
  <group position={[0.235 * side, 1.36, 0]} rotation={[-raise[0], 0, raise[1] * side + 0.06 * side]}>
    <mesh position={[0, -0.2, 0]} castShadow>
      <capsuleGeometry args={[0.062, 0.3, 8, 16]} />
      <M c={sleeve} />
    </mesh>
    <mesh position={[0, -0.47, 0.01]} castShadow>
      <capsuleGeometry args={[0.05, 0.22, 8, 16]} />
      <M c={sleeve} />
    </mesh>
    <mesh position={[0, -0.64, 0.015]} castShadow>
      <sphereGeometry args={[0.052, 20, 20]} />
      <M c={C.skin} r={0.6} />
    </mesh>
  </group>
);

export const Head: React.FC<{blink?: number; brow?: number}> = ({blink = 0, brow = 0}) => (
  <group>
    {/* skull / face */}
    <mesh castShadow scale={[0.95, 1.12, 1]}>
      <sphereGeometry args={[0.13, 48, 48]} />
      <M c={C.skin} r={0.55} />
    </mesh>
    {/* ears */}
    {[1, -1].map((s) => (
      <mesh key={s} position={[0.122 * s, 0.0, -0.005]} scale={[0.5, 1, 0.8]} castShadow>
        <sphereGeometry args={[0.032, 16, 16]} />
        <M c={C.skin} r={0.55} />
      </mesh>
    ))}
    {/* hair: crown cap tilted back so the front hairline recedes, plus temples recession */}
    <mesh rotation-x={-0.42} position={[0, 0.012, -0.004]} scale={[0.97, 1.13, 1.02]} castShadow>
      <sphereGeometry args={[0.134, 48, 24, 0, Math.PI * 2, 0, 1.05]} />
      <M c={C.hair} r={0.9} />
    </mesh>
    <mesh position={[0, 0.004, -0.004]} scale={[0.975, 1.13, 1.02]}>
      <sphereGeometry args={[0.134, 48, 24, Math.PI / 2 + 1.25, Math.PI * 2 - 2.5, 0.3, 1.35]} />
      <M c={C.hair} r={0.9} />
    </mesh>
    {/* beard: lower face wrap */}
    <mesh position={[0, -0.012, 0.006]} scale={[0.985, 1.1, 1.03]} castShadow>
      <sphereGeometry args={[0.134, 48, 24, Math.PI / 2 - 1.75, 3.5, 1.72, 1.1]} />
      <M c={C.beard} r={0.95} />
    </mesh>
    {/* moustache */}
    <mesh position={[0, -0.045, 0.124]} rotation-z={Math.PI / 2} scale={[0.5, 1, 0.5]}>
      <capsuleGeometry args={[0.012, 0.05, 6, 12]} />
      <M c={C.beard} r={0.95} />
    </mesh>
    {/* nose */}
    <mesh position={[0, -0.008, 0.128]} scale={[0.8, 1.2, 1]} castShadow>
      <sphereGeometry args={[0.02, 16, 16]} />
      <M c={C.skin} r={0.55} />
    </mesh>
    {/* eyes */}
    {[1, -1].map((s) => (
      <group key={s} position={[0.045 * s, 0.03, 0.112]}>
        <mesh scale={[1, Math.max(0.08, 1 - blink), 1]}>
          <sphereGeometry args={[0.0125, 16, 16]} />
          <meshStandardMaterial color={C.charcoal} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.03 + brow * 0.004, 0.004]} rotation-z={(0.1 + brow * 0.18) * s}>
          <boxGeometry args={[0.042, 0.009, 0.01]} />
          <M c={C.beard} />
        </mesh>
      </group>
    ))}
  </group>
);

export const Character: React.FC<Pose & JSX.IntrinsicElements['group']> = ({
  headYaw = 0,
  headPitch = 0,
  rArm = [0, 0],
  lArm = [0, 0],
  blink = 0,
  brow = 0,
  outfit = C.cloth,
  walk = 0,
  stride = 0,
  ...g
}) => (
  <group {...g}>
    {/* legs */}
    {[1, -1].map((s) => (
      <group key={s} position={[0, 0.8, 0]} rotation-x={Math.sin(walk + (s > 0 ? 0 : Math.PI)) * stride}>
       <group position={[0, -0.8, 0]}>
        <mesh position={[0.09 * s, 0.44, 0]} castShadow>
          <capsuleGeometry args={[0.072, 0.68, 8, 16]} />
          <M c={C.clothDark} />
        </mesh>
        <mesh position={[0.09 * s, 0.04, 0.04]} castShadow>
          <boxGeometry args={[0.11, 0.07, 0.24]} />
          <M c={C.charcoal} r={0.5} />
        </mesh>
       </group>
      </group>
    ))}
    {/* torso */}
    <mesh position={[0, 1.1, 0]} scale={[1, 1, 0.72]} castShadow>
      <capsuleGeometry args={[0.2, 0.46, 12, 24]} />
      <M c={outfit} />
    </mesh>
    {/* collar */}
    <mesh position={[0, 1.42, 0.0]} castShadow>
      <cylinderGeometry args={[0.065, 0.085, 0.06, 24]} />
      <M c={outfit} />
    </mesh>
    <mesh position={[0, 1.47, 0]}>
      <cylinderGeometry args={[0.048, 0.05, 0.08, 20]} />
      <M c={C.skin} r={0.55} />
    </mesh>
    <Arm side={1} raise={rArm} sleeve={outfit} />
    <Arm side={-1} raise={lArm} sleeve={outfit} />
    <group position={[0, 1.63, 0]} rotation={[headPitch, headYaw, 0]}>
      <Head blink={blink} brow={brow} />
    </group>
  </group>
);
