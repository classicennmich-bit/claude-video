import React, {useMemo} from 'react';
import * as THREE from 'three';
import {C} from '../theme';

/** Soft additive light shaft (window light falling into the room). */
export const LightShaft: React.FC<JSX.IntrinsicElements['mesh'] & {opacity?: number; color?: string}> = ({opacity = 0.18, color = '#FFD3A0', ...m}) => {
  const tex = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 256;
    const g = cv.getContext('2d')!;
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 256);
    const t = new THREE.CanvasTexture(cv);
    return t;
  }, []);
  return (
    <mesh {...m}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color={color} alphaMap={tex} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  );
};

/** Window-blind light pattern painted on a surface. */
export const BlindPattern: React.FC<JSX.IntrinsicElements['group'] & {w?: number; h?: number; slats?: number; opacity?: number}> = ({w = 1.2, h = 1.4, slats = 7, opacity = 0.35, ...g}) => (
  <group {...g}>
    {Array.from({length: slats}).map((_, i) => (
      <mesh key={i} position={[0, h / 2 - (i + 0.5) * (h / slats), 0]}>
        <planeGeometry args={[w, (h / slats) * 0.62]} />
        <meshBasicMaterial color="#FFC98C" transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    ))}
  </group>
);

export const Comb: React.FC<JSX.IntrinsicElements['group'] & {hairs?: number}> = ({hairs = 5, ...g}) => {
  const hairGeo = useMemo(
    () =>
      Array.from({length: hairs}).map((_, i) => {
        const pts = Array.from({length: 6}).map(
          (_, k) => new THREE.Vector3(-0.12 + k * 0.05 + Math.sin(i * 3 + k) * 0.01, 0.022 + Math.sin(k * 1.7 + i) * 0.008, -0.02 + i * 0.012 + Math.cos(k + i * 2) * 0.03),
        );
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0016, 5, false);
      }),
    [hairs],
  );
  return (
    <group {...g}>
      <mesh position={[0, 0.012, -0.045]} castShadow>
        <boxGeometry args={[0.32, 0.024, 0.03]} />
        <meshStandardMaterial color={C.charcoal} roughness={0.35} />
      </mesh>
      {Array.from({length: 26}).map((_, i) => (
        <mesh key={i} position={[-0.15 + i * 0.012, 0.01, 0.0]} castShadow>
          <boxGeometry args={[0.005, 0.016, 0.07]} />
          <meshStandardMaterial color={C.charcoal} roughness={0.35} />
        </mesh>
      ))}
      {hairGeo.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshStandardMaterial color={C.hair} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
};

export const LooseHair: React.FC<JSX.IntrinsicElements['mesh'] & {seed?: number; len?: number}> = ({seed = 1, len = 0.24, ...m}) => {
  const geo = useMemo(() => {
    const pts = Array.from({length: 7}).map((_, k) => new THREE.Vector3((k / 6) * len, 0, Math.sin(k * 1.3 + seed) * len * 0.12));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0035, 6, false);
  }, [seed, len]);
  return (
    <mesh geometry={geo} {...m}>
      <meshStandardMaterial color={C.hair} roughness={0.5} />
    </mesh>
  );
};

/**
 * The bedroom: one continuous set the story keeps returning to.
 * Floor y=0. Window on the left wall (x=-2.2), mirror on the right wall (x=+2.2), bed against the back wall.
 */
export const Room: React.FC<{lamp?: number; pillowHair?: boolean}> = ({lamp = 1, pillowHair = true}) => (
  <group>
    {/* floor (dark wood planks) */}
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[4.4, 4.4]} />
      <meshStandardMaterial color={C.floor} roughness={0.75} />
    </mesh>
    {Array.from({length: 11}).map((_, i) => (
      <mesh key={i} position={[-2.2 + i * 0.4, 0.001, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.006, 4.4]} />
        <meshBasicMaterial color="#2E2018" />
      </mesh>
    ))}
    {/* rug */}
    <mesh position={[0.3, 0.004, 0.4]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[2.0, 1.4]} />
      <meshStandardMaterial color={C.champagne} roughness={0.95} />
    </mesh>
    {/* walls */}
    <mesh position={[0, 1.5, -2.2]} receiveShadow>
      <boxGeometry args={[4.4, 3, 0.1]} />
      <meshStandardMaterial color={C.wall} roughness={0.95} />
    </mesh>
    <mesh position={[-2.2, 1.5, 0]} receiveShadow>
      <boxGeometry args={[0.1, 3, 4.4]} />
      <meshStandardMaterial color={C.wall} roughness={0.95} />
    </mesh>
    <mesh position={[2.2, 1.5, 0]} receiveShadow>
      <boxGeometry args={[0.1, 3, 4.4]} />
      <meshStandardMaterial color="#4E3C32" roughness={0.95} />
    </mesh>
    {/* window with blinds (left wall) */}
    <group position={[-2.14, 1.7, -0.6]} rotation-y={Math.PI / 2}>
      <mesh>
        <planeGeometry args={[1.1, 1.3]} />
        <meshStandardMaterial color={C.window} emissive={C.window} emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
      {Array.from({length: 9}).map((_, i) => (
        <mesh key={i} position={[0, 0.58 - i * 0.145, 0.02]} rotation-x={0.5}>
          <boxGeometry args={[1.12, 0.07, 0.01]} />
          <meshStandardMaterial color="#E8D9C6" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.01]}>
        <boxGeometry args={[1.22, 1.42, 0.02]} />
        <meshStandardMaterial color="#3A2C24" roughness={0.6} transparent opacity={0} />
      </mesh>
    </group>
    {/* window light on the back wall + floor */}
    <BlindPattern position={[-0.9, 1.45, -2.14]} w={1.0} h={1.3} opacity={0.22} />
    <BlindPattern position={[-0.7, 0.012, -0.3]} rotation={[-Math.PI / 2, 0, 0.35]} w={1.1} h={1.6} slats={8} opacity={0.2} />
    <LightShaft position={[-1.3, 1.05, -0.5]} rotation={[0, 0.25, -0.75]} scale={[1.0, 2.6, 1]} opacity={0.1} />
    {/* bed */}
    <mesh position={[-1.0, 0.25, -1.35]} castShadow receiveShadow>
      <boxGeometry args={[1.6, 0.4, 1.6]} />
      <meshStandardMaterial color="#EFE4D8" roughness={0.9} />
    </mesh>
    <mesh position={[-1.0, 0.47, -1.0]} castShadow receiveShadow>
      <boxGeometry args={[1.62, 0.06, 0.95]} />
      <meshStandardMaterial color={C.champagne} roughness={0.9} />
    </mesh>
    <mesh position={[-1.0, 0.6, -2.0]} castShadow>
      <boxGeometry args={[1.7, 0.9, 0.1]} />
      <meshStandardMaterial color="#3A2B22" roughness={0.7} />
    </mesh>
    {/* pillow */}
    <group position={[-1.0, 0.53, -1.82]}>
      <mesh castShadow scale={[1, 0.28, 0.55]}>
        <sphereGeometry args={[0.38, 32, 24]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
      </mesh>
      {pillowHair && <LooseHair position={[-0.05, 0.118, 0.05]} rotation-y={0.4} seed={2} />}
    </group>
    {/* nightstand + lamp + comb */}
    <group position={[0.15, 0, -1.85]}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.5, 0.42]} />
        <meshStandardMaterial color="#6B4E3A" roughness={0.6} />
      </mesh>
      <mesh position={[0.12, 0.62, -0.05]} castShadow>
        <cylinderGeometry args={[0.012, 0.05, 0.25, 16]} />
        <meshStandardMaterial color={C.charcoal} />
      </mesh>
      <mesh position={[0.12, 0.8, -0.05]}>
        <cylinderGeometry args={[0.08, 0.12, 0.16, 24, 1, true]} />
        <meshStandardMaterial color="#F3E2C8" emissive="#FFCF8A" emissiveIntensity={0.9 * lamp} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <pointLight position={[0.12, 0.78, -0.05]} intensity={0.9 * lamp} distance={2.5} color="#FFB870" />
      <Comb position={[-0.08, 0.5, 0.06]} rotation-y={0.3} />
    </group>
    {/* mirror on the right wall */}
    <group position={[2.13, 1.25, -0.2]} rotation-y={-Math.PI / 2}>
      <mesh castShadow>
        <boxGeometry args={[0.85, 1.9, 0.05]} />
        <meshStandardMaterial color="#2F241E" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[0.74, 1.78]} />
        <meshPhysicalMaterial color="#8FA3A6" roughness={0.06} metalness={0.7} clearcoat={1} />
      </mesh>
    </group>
  </group>
);
