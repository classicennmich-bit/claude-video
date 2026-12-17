import React, {useMemo} from 'react';
import * as THREE from 'three';
import {C} from '../theme';

/**
 * Episode 2's doctor: an East Asian physician in his forties, built in the same simple 3D language as the patient.
 * White lab coat over teal scrubs, short black side-parted hair, thin glasses, stethoscope, FerriaMed badge.
 * Pose props mirror the patient's: arms [shoulder forward, out, elbow], head yaw/pitch, talk (0..1), smile, blink.
 */
const SKIN = '#E0B088';
const SKIN_SHADE = '#CF9C72';
const HAIR = '#16110E';
const COAT = '#F7F7F4';
const SCRUB = '#0B6075';

const M: React.FC<{c: string; r?: number; m?: number}> = ({c, r = 0.7, m = 0}) => <meshStandardMaterial color={c} roughness={r} metalness={m} />;

const DHand: React.FC<{pen?: boolean}> = ({pen}) => (
  <group>
    <mesh castShadow scale={[0.85, 1.15, 0.6]}>
      <sphereGeometry args={[0.046, 20, 20]} />
      <M c={SKIN} r={0.55} />
    </mesh>
    <mesh position={[0.034, 0.01, 0]} rotation-z={-0.6} castShadow>
      <capsuleGeometry args={[0.013, 0.033, 6, 10]} />
      <M c={SKIN} r={0.55} />
    </mesh>
    {pen && (
      <group position={[0.0, -0.03, 0.03]} rotation-x={1.1}>
        <mesh>
          <cylinderGeometry args={[0.006, 0.006, 0.14, 12]} />
          <M c="#C9A45C" r={0.25} m={0.9} />
        </mesh>
        <mesh position={[0, -0.075, 0]}>
          <coneGeometry args={[0.006, 0.014, 12]} />
          <M c="#2A2A2A" r={0.4} />
        </mesh>
      </group>
    )}
  </group>
);

const DArm: React.FC<{side: 1 | -1; a: [number, number, number]; pen?: boolean}> = ({side, a, pen}) => (
  <group position={[0.205 * side, 1.38, 0]} rotation={[-a[0], 0, (0.1 + a[1]) * side]}>
    <mesh position={[0, -0.15, 0]} castShadow>
      <capsuleGeometry args={[0.064, 0.2, 8, 16]} />
      <M c={COAT} r={0.8} />
    </mesh>
    <group position={[0, -0.3, 0]} rotation-x={-a[2]}>
      <mesh position={[0, -0.13, 0]} castShadow>
        <capsuleGeometry args={[0.058, 0.18, 8, 16]} />
        <M c={COAT} r={0.8} />
      </mesh>
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.061, 0.061, 0.04, 20]} />
        <M c={SCRUB} r={0.7} />
      </mesh>
      <group position={[0, -0.33, 0.005]} scale={[side, 1, 1]}>
        <DHand pen={pen} />
      </group>
    </group>
  </group>
);

const DHead: React.FC<{talk: number; smile: number; blink: number}> = ({talk, smile, blink}) => {
  const hairCap = useMemo(() => new THREE.SphereGeometry(0.139, 48, 24, 0, Math.PI * 2, 0, 1.25), []);
  const lip = useMemo(() => {
    const pts = [-1, -0.5, 0, 0.5, 1].map((x) => new THREE.Vector3(x * 0.026, x * x * 0.01 * smile - 0.003 * smile, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.004, 6, false);
  }, [smile]);
  return (
    <group>
      <mesh castShadow scale={[0.93, 1.08, 0.98]}>
        <sphereGeometry args={[0.132, 56, 56]} />
        <M c={SKIN} r={0.45} />
      </mesh>
      <mesh position={[0, -0.055, 0.02]} scale={[0.84, 0.74, 0.88]} castShadow>
        <sphereGeometry args={[0.12, 40, 40]} />
        <M c={SKIN} r={0.45} />
      </mesh>
      {/* short black hair, side part + soft front sweep */}
      <mesh geometry={hairCap} position={[0, 0.012, -0.012]} rotation-x={-0.32} scale={[0.95, 1.02, 1.0]} castShadow>
        <M c={HAIR} r={0.75} />
      </mesh>
      <mesh position={[0.03, 0.118, 0.07]} rotation={[0.5, 0, -0.25]} scale={[1.25, 0.42, 0.9]} castShadow>
        <sphereGeometry args={[0.07, 24, 16]} />
        <M c={HAIR} r={0.75} />
      </mesh>
      <mesh position={[-0.045, 0.125, 0.04]} scale={[0.04, 0.004, 0.08]}>
        <boxGeometry args={[1, 1, 1]} />
        <M c="#3A2A20" r={0.8} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={s} position={[0.122 * s, -0.005, -0.01]} scale={[0.45, 1, 0.75]} castShadow>
          <sphereGeometry args={[0.032, 16, 16]} />
          <M c={SKIN_SHADE} r={0.5} />
        </mesh>
      ))}
      {/* nose */}
      <mesh position={[0, -0.018, 0.127]} scale={[0.9, 1.1, 0.8]} castShadow>
        <sphereGeometry args={[0.015, 16, 16]} />
        <M c={SKIN_SHADE} r={0.5} />
      </mesh>
      {/* eyes, brows, glasses */}
      {[1, -1].map((s) => (
        <group key={s} position={[0.045 * s, 0.028, 0.11]}>
          <group scale={[1, Math.max(0.06, 1 - blink), 1]}>
            <mesh scale={[1.35, 0.7, 0.45]}>
              <sphereGeometry args={[0.014, 16, 16]} />
              <meshStandardMaterial color="#F4EEE6" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.007]} scale={[1, 0.85, 1]}>
              <sphereGeometry args={[0.0085, 16, 16]} />
              <meshStandardMaterial color="#1E140E" roughness={0.3} />
            </mesh>
          </group>
          <mesh position={[0, 0.024, 0.005]} rotation-z={-0.05 * s}>
            <boxGeometry args={[0.042, 0.008, 0.01]} />
            <M c={HAIR} r={0.9} />
          </mesh>
          <mesh position={[0, -0.002, 0.016]} scale={[1.25, 0.85, 1]}>
            <torusGeometry args={[0.022, 0.0022, 8, 32]} />
            <M c="#3B3F45" r={0.3} m={0.7} />
          </mesh>
          <mesh position={[0.05 * s, 0.0, -0.025]} rotation-y={Math.PI / 2}>
            <cylinderGeometry args={[0.0018, 0.0018, 0.08, 6]} />
            <M c="#3B3F45" r={0.3} m={0.7} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.03, 0.128]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.0018, 0.0018, 0.018, 6]} />
        <M c="#3B3F45" r={0.3} m={0.7} />
      </mesh>
      {/* mouth */}
      <group position={[0, -0.07, 0.118]} rotation-x={-0.12}>
        <mesh scale={[0.95, 0.28 + talk * 0.85, 0.35]}>
          <sphereGeometry args={[0.028, 24, 16]} />
          <meshStandardMaterial color="#C27C68" roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.001, 0.006]} scale={[0.75, 0.05 + talk * 0.8, 0.3]}>
          <sphereGeometry args={[0.028, 24, 16]} />
          <meshStandardMaterial color="#2A0F0B" roughness={0.8} />
        </mesh>
        {talk > 0.25 && (
          <mesh position={[0, 0.006 * talk + 0.002, 0.01]} scale={[0.6, 0.12, 0.2]}>
            <sphereGeometry args={[0.028, 16, 8]} />
            <meshStandardMaterial color="#F3EDE4" roughness={0.4} />
          </mesh>
        )}
        <mesh geometry={lip} position={[0, 0.002, 0.008]}>
          <meshStandardMaterial color="#8E4F3F" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
};

export const Doctor: React.FC<
  {
    headYaw?: number;
    headPitch?: number;
    rArm?: [number, number, number];
    lArm?: [number, number, number];
    talk?: number;
    smile?: number;
    blink?: number;
    pen?: boolean;
    walk?: number;
    stride?: number;
  } & JSX.IntrinsicElements['group']
> = ({headYaw = 0, headPitch = 0, rArm = [0, 0, 0.2], lArm = [0, 0, 0.2], talk = 0, smile = 0.3, blink = 0, pen, walk = 0, stride = 0, ...g}) => {
  const coat = useMemo(() => {
    const p = [[0.0, 0.55], [0.245, 0.55], [0.235, 0.8], [0.215, 1.05], [0.222, 1.25], [0.205, 1.37], [0.13, 1.44], [0.07, 1.48], [0.0, 1.48]].map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(p, 48);
  }, []);
  const steth = useMemo(() => {
    const pts = [[-0.07, 1.47, 0.02], [-0.11, 1.36, 0.1], [-0.07, 1.2, 0.15], [0, 1.14, 0.16], [0.07, 1.2, 0.15], [0.11, 1.36, 0.1], [0.07, 1.47, 0.02]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.008, 8, false);
  }, []);
  const swing = Math.sin(walk) * stride;
  return (
    <group {...g}>
      {/* scrub trousers + shoes */}
      {[1, -1].map((s) => (
        <group key={s} position={[0.09 * s, 0, swing * 0.3 * s]}>
          <mesh position={[0, 0.33, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.065, 0.62, 16]} />
            <M c={SCRUB} r={0.8} />
          </mesh>
          <mesh position={[0, 0.03, 0.04]} castShadow scale={[1, 0.6, 1.9]}>
            <sphereGeometry args={[0.065, 16, 12]} />
            <M c="#1C1C1E" r={0.35} />
          </mesh>
        </group>
      ))}
      {/* lab coat */}
      <group scale={[1, 1, 0.72]}>
        <mesh geometry={coat} castShadow receiveShadow>
          <M c={COAT} r={0.8} />
        </mesh>
      </group>
      {/* open front: scrub V + lapels + buttons + pocket + badge */}
      <mesh position={[0, 1.33, 0.155]} rotation-x={-0.15}>
        <circleGeometry args={[0.06, 3, -Math.PI / 2]} />
        <M c={SCRUB} r={0.8} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={s} position={[0.05 * s, 1.24, 0.163]} rotation={[-0.1, 0, 0.35 * s]}>
          <boxGeometry args={[0.035, 0.26, 0.006]} />
          <M c="#E9E9E5" r={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.85, 0.172]}>
        <boxGeometry args={[0.006, 0.55, 0.004]} />
        <M c="#DCDCD7" r={0.8} />
      </mesh>
      <mesh position={[-0.1, 1.2, 0.165]} rotation-x={-0.05}>
        <boxGeometry args={[0.075, 0.09, 0.005]} />
        <M c="#ECECE8" r={0.8} />
      </mesh>
      <mesh position={[0.1, 1.22, 0.166]} rotation-x={-0.05}>
        <boxGeometry args={[0.07, 0.05, 0.006]} />
        <M c={C.teal} r={0.5} />
      </mesh>
      <mesh position={[0.1, 1.235, 0.17]}>
        <boxGeometry args={[0.05, 0.008, 0.002]} />
        <meshBasicMaterial color="#E2BE72" />
      </mesh>
      {/* stethoscope */}
      <mesh geometry={steth}>
        <M c="#2E3338" r={0.35} m={0.3} />
      </mesh>
      <mesh position={[0, 1.12, 0.165]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.022, 0.022, 0.012, 20]} />
        <M c="#C8CCD0" r={0.2} m={0.9} />
      </mesh>
      {/* neck */}
      <mesh position={[0, 1.51, 0]}>
        <cylinderGeometry args={[0.05, 0.055, 0.08, 20]} />
        <M c={SKIN} r={0.5} />
      </mesh>
      <DArm side={1} a={rArm} pen={pen} />
      <DArm side={-1} a={lArm} />
      <group position={[0, 1.67, 0]} rotation={[headPitch, headYaw, 0]}>
        <DHead talk={talk} smile={smile} blink={blink} />
      </group>
    </group>
  );
};
