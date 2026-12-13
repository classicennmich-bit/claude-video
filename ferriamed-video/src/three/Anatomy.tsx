import React, {useMemo} from 'react';
import * as THREE from 'three';
import {C} from '../theme';

/**
 * One hair follicle in cross-section. Skin surface is y=0.
 *  - shaft: the visible hair fibre (above skin and inside the follicle canal)
 *  - follicle: the translucent sheath/canal around the shaft
 *  - bulb (root) with the dermal papilla at its base
 *  - sebaceous gland on the side
 * `size` 1 = healthy terminal follicle; lower values = miniaturised (thinner, shallower, shorter shaft).
 */
export const Follicle: React.FC<{size?: number; growth?: number; sway?: number; tint?: string} & JSX.IntrinsicElements['group']> = ({
  size = 1,
  growth = 1,
  sway = 0,
  tint = '#EDB9A1',
  ...g
}) => {
  const depth = 1.05 * (0.35 + 0.65 * size);
  const r = 0.036 * (0.3 + 0.7 * size);
  const bulbR = r * 2.9;
  const above = (0.25 + 1.05 * size) * growth;
  const sheath = useMemo(() => {
    const sr = r * 1.9;
    const R = bulbR * 1.12;
    const pts: THREE.Vector2[] = [new THREE.Vector2(sr * 1.25, 0), new THREE.Vector2(sr, -depth * 0.35), new THREE.Vector2(sr, -depth * 0.7)];
    const t0 = Math.asin(Math.min(0.95, sr / R));
    for (let i = 0; i <= 16; i++) {
      const t = t0 + (i / 16) * (Math.PI - t0);
      pts.push(new THREE.Vector2(Math.max(0.0005, R * Math.sin(t)), -depth + R * 1.15 * Math.cos(t)));
    }
    return new THREE.LatheGeometry(pts, 40);
  }, [depth, r, bulbR]);
  const shaftCurve = useMemo(() => {
    const top = above;
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -depth + bulbR * 0.4, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(sway * 0.3 * top, top * 0.5, 0),
      new THREE.Vector3(sway * top, top, 0),
    ]);
    return new THREE.TubeGeometry(c, 48, r, 12, false);
  }, [above, depth, bulbR, r, sway]);
  return (
    <group {...g}>
      <mesh geometry={shaftCurve} castShadow>
        <meshStandardMaterial color={C.hair} roughness={0.45} />
      </mesh>
      <mesh geometry={sheath}>
        <meshPhysicalMaterial color={tint} roughness={0.5} transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* bulb (root) */}
      <mesh position={[0, -depth, 0]} scale={[1, 1.15, 1]}>
        <sphereGeometry args={[bulbR, 32, 32]} />
        <meshStandardMaterial color={C.bulb} roughness={0.5} transparent opacity={0.88} />
      </mesh>
      {/* dermal papilla */}
      <mesh position={[0, -depth - bulbR * 0.55, 0]}>
        <sphereGeometry args={[bulbR * 0.55, 24, 24]} />
        <meshStandardMaterial color={C.papilla} roughness={0.4} emissive={C.papilla} emissiveIntensity={0.15} />
      </mesh>
      {/* sebaceous gland */}
      <group position={[r * 3.2, -depth * 0.28, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[i * 0.018 * (0.4 + size), -i * 0.03, 0]}>
            <sphereGeometry args={[0.035 * (0.4 + 0.6 * size), 16, 16]} />
            <meshStandardMaterial color="#F2D27C" roughness={0.5} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/** Stylised layered scalp block (cross-section facing +z). Top surface y=0. */
export const SkinBlock: React.FC<{width?: number; zDepth?: number} & JSX.IntrinsicElements['group']> = ({width = 4.2, zDepth = 1.6, ...g}) => {
  const vessel = useMemo(() => {
    const pts = Array.from({length: 9}, (_, i) => new THREE.Vector3(-width / 2 + (i / 8) * width, -1.35 + Math.sin(i * 1.3) * 0.08, zDepth / 2 - 0.12));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.035, 10, false);
  }, [width, zDepth]);
  const lobules = useMemo(() => {
    const out: [number, number][] = [];
    for (let x = -width / 2 + 0.15; x < width / 2; x += 0.27) for (let y = -1.72; y > -2.3; y -= 0.24) out.push([x + ((y * 10) % 2) * 0.06, y]);
    return out;
  }, [width]);
  return (
    <group {...g}>
      <mesh position={[0, -0.04, 0]} receiveShadow castShadow>
        <boxGeometry args={[width, 0.08, zDepth]} />
        <meshStandardMaterial color={C.epidermis} roughness={0.8} />
      </mesh>
      <mesh position={[0, -0.84, 0]} receiveShadow>
        <boxGeometry args={[width, 1.52, zDepth]} />
        <meshStandardMaterial color={C.dermis} roughness={0.85} />
      </mesh>
      <mesh position={[0, -2.0, 0]} receiveShadow>
        <boxGeometry args={[width, 0.8, zDepth - 0.02]} />
        <meshStandardMaterial color={C.fat} roughness={0.9} />
      </mesh>
      {lobules.map(([x, y], i) => (
        <mesh key={i} position={[x, y, zDepth / 2 - 0.06]} scale={[1, 0.85, 0.5]}>
          <sphereGeometry args={[0.12, 20, 20]} />
          <meshStandardMaterial color="#F6E6C6" roughness={0.6} />
        </mesh>
      ))}
      <mesh geometry={vessel}>
        <meshStandardMaterial color="#B5474E" roughness={0.5} />
      </mesh>
    </group>
  );
};

/** DHT molecule — stylised steroid-like cluster of 4 linked rings. */
export const DHTMolecule: React.FC<JSX.IntrinsicElements['group'] & {glow?: number}> = ({glow = 0.3, ...g}) => (
  <group {...g}>
    {/* clean glowing particle: bright core + soft additive halo */}
    <mesh>
      <sphereGeometry args={[0.035, 24, 24]} />
      <meshStandardMaterial color={C.dht} emissive={C.dht} emissiveIntensity={0.6 + glow} roughness={0.3} />
    </mesh>
    <mesh scale={1.6}>
      <sphereGeometry args={[0.035, 16, 16]} />
      <meshBasicMaterial color={C.dht} transparent opacity={0.12} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  </group>
);
