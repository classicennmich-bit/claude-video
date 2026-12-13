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
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0019, 5, false);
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

export const LooseHair: React.FC<JSX.IntrinsicElements['mesh'] & {seed?: number; len?: number}> = ({seed = 1, len = 0.3, ...m}) => {
  const geo = useMemo(() => {
    const pts = Array.from({length: 7}).map((_, k) => new THREE.Vector3((k / 6) * len, 0, Math.sin(k * 1.3 + seed) * len * 0.12));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0028, 6, false);
  }, [seed, len]);
  return (
    <mesh geometry={geo} {...m}>
      <meshStandardMaterial color={C.hair} roughness={0.5} />
    </mesh>
  );
};

const BRASS = '#C9A45C';
const Brass: React.FC = () => <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.28} />;

/** Herringbone-ish parquet: alternating plank tiles. */
const Parquet: React.FC = () => {
  const tiles = useMemo(() => {
    const out: [number, number, number, string][] = [];
    for (let x = -2.2; x < 2.2; x += 0.22)
      for (let z = -2.2; z < 2.2; z += 0.44) {
        const odd = Math.round((x + 2.2) / 0.22) % 2;
        out.push([x + 0.11, z + 0.22 + (odd ? 0.22 : 0), odd ? 0.785 : -0.785, ['#6A4A33', '#5E412D', '#73513A'][(Math.abs(Math.round(x * 13 + z * 7)) % 3)]]);
      }
    return out;
  }, []);
  return (
    <group>
      {tiles.map(([x, z, r, c], i) => (
        <mesh key={i} position={[x, 0.001, z]} rotation={[-Math.PI / 2, 0, r]} receiveShadow>
          <planeGeometry args={[0.15, 0.5]} />
          <meshStandardMaterial color={c} roughness={0.38} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
};

/** Wall with classic moulding panels and a brass-capped skirting. axis: 'z' = back wall, 'x' = side wall. */
const PanelWall: React.FC<{axis: 'x' | 'z'; at: number; color: string; panels?: number[]}> = ({axis, at, color, panels = [-1.45, 0, 1.45]}) => {
  const rot = axis === 'z' ? 0 : (at < 0 ? Math.PI / 2 : -Math.PI / 2);
  return (
    <group position={axis === 'z' ? [0, 0, at] : [at, 0, 0]} rotation-y={rot}>
      <mesh position={[0, 1.6, -0.05]} receiveShadow>
        <boxGeometry args={[4.4, 3.2, 0.1]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
      {panels.map((c) => (
        <group key={c} position={[c, 0, 0.005]}>
          {[
            [0, 2.55, 1.15, 0.035],
            [0, 0.62, 1.15, 0.035],
            [-0.56, 1.585, 0.035, 1.96],
            [0.56, 1.585, 0.035, 1.96],
          ].map(([x, y, w, h], i) => (
            <mesh key={i} position={[x, y, 0.012]} castShadow receiveShadow>
              <boxGeometry args={[w, h, 0.025]} />
              <meshStandardMaterial color={color} roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}
      {/* skirting + brass line + crown */}
      <mesh position={[0, 0.07, 0.02]} receiveShadow>
        <boxGeometry args={[4.4, 0.14, 0.04]} />
        <meshStandardMaterial color="#F1E6DA" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.145, 0.04]}>
        <boxGeometry args={[4.4, 0.008, 0.008]} />
        <Brass />
      </mesh>
      <mesh position={[0, 3.12, 0.03]}>
        <boxGeometry args={[4.4, 0.12, 0.08]} />
        <meshStandardMaterial color="#F1E6DA" roughness={0.6} />
      </mesh>
    </group>
  );
};

const Curtain: React.FC<{x: number; z: number; len?: number}> = ({x, z, len = 2.9}) => (
  <group position={[x, 0, z]}>
    {Array.from({length: 7}).map((_, i) => (
      <mesh key={i} position={[0, len / 2 + 0.05, (i - 3) * 0.055]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, len, 12]} />
        <meshStandardMaterial color={C.beige} roughness={0.95} />
      </mesh>
    ))}
  </group>
);

const Lamp: React.FC<{lamp: number} & JSX.IntrinsicElements['group']> = ({lamp, ...g}) => (
  <group {...g}>
    <mesh position={[0, 0.05, 0]} castShadow>
      <cylinderGeometry args={[0.07, 0.08, 0.04, 24]} />
      <Brass />
    </mesh>
    <mesh position={[0, 0.2, 0]} castShadow>
      <sphereGeometry args={[0.1, 24, 24]} />
      <meshPhysicalMaterial color="#F4EDE4" roughness={0.15} clearcoat={1} />
    </mesh>
    <mesh position={[0, 0.34, 0]} castShadow>
      <cylinderGeometry args={[0.012, 0.012, 0.12, 8]} />
      <Brass />
    </mesh>
    <mesh position={[0, 0.45, 0]}>
      <cylinderGeometry args={[0.1, 0.15, 0.2, 32, 1, true]} />
      <meshStandardMaterial color="#F7E8D2" emissive="#FFCF8A" emissiveIntensity={0.85 * lamp} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
    <pointLight position={[0, 0.42, 0.05]} intensity={1.1 * lamp} distance={2.8} color="#FFB870" />
  </group>
);

const Nightstand: React.FC<JSX.IntrinsicElements['group'] & {lamp: number; comb?: boolean}> = ({lamp, comb, ...g}) => (
  <group {...g}>
    <mesh position={[0, 0.27, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.52, 0.46, 0.42]} />
      <meshStandardMaterial color="#3E2A1F" roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.505, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.56, 0.02, 0.46]} />
      <meshPhysicalMaterial color="#EDE6DE" roughness={0.12} clearcoat={0.8} />
    </mesh>
    {[0.38, 0.18].map((y) => (
      <group key={y}>
        <mesh position={[0, y, 0.212]}>
          <boxGeometry args={[0.46, 0.005, 0.005]} />
          <meshStandardMaterial color="#2A1C14" />
        </mesh>
        <mesh position={[0, y + 0.05, 0.218]}>
          <boxGeometry args={[0.1, 0.012, 0.012]} />
          <Brass />
        </mesh>
      </group>
    ))}
    {[-0.22, 0.22].map((x) => (
      <mesh key={x} position={[x, 0.02, 0]}>
        <cylinderGeometry args={[0.015, 0.01, 0.04, 8]} />
        <Brass />
      </mesh>
    ))}
    <Lamp lamp={lamp} position={[0.12, 0.515, -0.06]} />
    {comb && <Comb position={[-0.08, 0.515, 0.06]} rotation-y={0.3} />}
  </group>
);

/**
 * The bedroom — a warm, luxurious set the story keeps returning to.
 * Floor y=0. Window on the left wall (x=-2.2), mirror on the right wall (x=+2.2), bed against the back wall.
 * Anchors used by the shots: pillow [-1.0, 0.53, -1.82], comb on the right nightstand at [0.07, 0.51, -1.79], mirror at x=2.13.
 */
export const Room: React.FC<{lamp?: number; pillowHair?: boolean}> = ({lamp = 1, pillowHair = true}) => (
  <group>
    <Parquet />
    {/* rug with border */}
    <mesh position={[0.2, 0.004, 0.25]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[2.6, 1.8]} />
      <meshStandardMaterial color={C.teal} roughness={1} />
    </mesh>
    <mesh position={[0.2, 0.006, 0.25]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[2.42, 1.62]} />
      <meshStandardMaterial color={C.beige} roughness={1} />
    </mesh>
    <mesh position={[0.2, 0.0075, 0.25]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[0.38, 0.42, 48]} />
      <meshStandardMaterial color={C.champagne} roughness={1} />
    </mesh>
    {/* panelled walls */}
    <PanelWall axis="z" at={-2.2} color="#D9C2AE" />
    <PanelWall axis="x" at={-2.2} color="#CDB49F" panels={[1.45]} />
    <PanelWall axis="x" at={2.2} color="#CDB49F" panels={[-1.45, 1.45]} />
    {/* tall window with blinds + floor-length curtains (left wall) */}
    <group position={[-2.14, 1.55, -0.4]} rotation-y={Math.PI / 2}>
      <mesh>
        <planeGeometry args={[1.2, 2.2]} />
        <meshStandardMaterial color={C.window} emissive={C.window} emissiveIntensity={1.7} toneMapped={false} />
      </mesh>
      {Array.from({length: 14}).map((_, i) => (
        <mesh key={i} position={[0, 1.02 - i * 0.155, 0.02]} rotation-x={0.55}>
          <boxGeometry args={[1.22, 0.075, 0.01]} />
          <meshStandardMaterial color="#EFE3D3" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0, -0.01]}>
        <boxGeometry args={[1.32, 2.32, 0.03]} />
        <meshStandardMaterial color="#F1E6DA" roughness={0.6} />
      </mesh>
    </group>
    <Curtain x={-2.1} z={0.45} />
    <Curtain x={-2.1} z={-1.25} />
    <mesh position={[-2.08, 3.0, -0.4]} rotation-x={Math.PI / 2}>
      <cylinderGeometry args={[0.015, 0.015, 2.2, 8]} />
      <Brass />
    </mesh>
    {/* window light painted on the back wall and floor */}
    <BlindPattern position={[-1.0, 1.5, -2.13]} w={1.0} h={1.6} slats={10} opacity={0.2} />
    <BlindPattern position={[-0.9, 0.012, -0.2]} rotation={[-Math.PI / 2, 0, 0.35]} w={1.2} h={2.0} slats={11} opacity={0.18} />
    <LightShaft position={[-1.3, 1.1, -0.4]} rotation={[0, 0.25, -0.75]} scale={[1.2, 2.8, 1]} opacity={0.09} />
    {/* bed: tall channel-tufted headboard, layered bedding */}
    <group position={[-1.0, 0, -1.35]}>
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.26, 1.7]} />
        <meshStandardMaterial color="#E3D3C2" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.36, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[1.62, 0.16, 1.62]} />
        <meshStandardMaterial color="#FBF7F2" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.455, 0.32]} castShadow receiveShadow>
        <boxGeometry args={[1.66, 0.05, 1.0]} />
        <meshStandardMaterial color={C.champagne} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.49, 0.72]} castShadow>
        <boxGeometry args={[1.7, 0.03, 0.35]} />
        <meshStandardMaterial color={C.teal} roughness={0.7} />
      </mesh>
      {/* headboard */}
      {Array.from({length: 9}).map((_, i) => (
        <mesh key={i} position={[-0.8 + i * 0.2, 0.95, -0.82]} castShadow receiveShadow>
          <capsuleGeometry args={[0.09, 1.0, 8, 16]} />
          <meshStandardMaterial color="#D6C1A8" roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 1.6, -0.82]}>
        <boxGeometry args={[1.86, 0.03, 0.22]} />
        <Brass />
      </mesh>
      {/* back cushions + accent pillow */}
      {[-0.42, 0.42].map((x) => (
        <mesh key={x} position={[x, 0.62, -0.62]} rotation-x={-0.3} scale={[1, 0.62, 0.32]} castShadow>
          <sphereGeometry args={[0.34, 24, 18]} />
          <meshStandardMaterial color="#F3EADF" roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[0.42, 0.62, -0.42]} rotation={[-0.25, 0, 0.1]} scale={[1, 0.85, 0.35]} castShadow>
        <sphereGeometry args={[0.16, 20, 16]} />
        <meshStandardMaterial color={C.teal} roughness={0.75} />
      </mesh>
    </group>
    {/* the pillow the story uses (anchor) */}
    <group position={[-1.0, 0.53, -1.82]}>
      <mesh castShadow scale={[1, 0.28, 0.55]}>
        <sphereGeometry args={[0.38, 32, 24]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
      </mesh>
      {pillowHair && (
        <>
          <LooseHair position={[-0.05, 0.118, 0.05]} rotation-y={0.4} seed={2} />
          <LooseHair position={[-0.12, 0.112, -0.02]} rotation-y={-0.5} seed={5} len={0.22} />
          <LooseHair position={[0.06, 0.115, -0.04]} rotation-y={1.9} seed={7} len={0.18} />
        </>
      )}
    </group>
    {/* bench at the foot of the bed */}
    <group position={[-1.0, 0, -0.2]}>
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.2, 0.12, 0.38]} />
        <meshStandardMaterial color={C.teal} roughness={0.65} />
      </mesh>
      {[[-0.55, -0.15], [0.55, -0.15], [-0.55, 0.15], [0.55, 0.15]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.17, z]}>
          <cylinderGeometry args={[0.014, 0.01, 0.34, 8]} />
          <Brass />
        </mesh>
      ))}
    </group>
    {/* nightstands with lamps (right one holds the comb — anchor) */}
    <Nightstand lamp={lamp} position={[-2.0 + 0.0, 0, -1.85]} />
    <Nightstand lamp={lamp} comb position={[0.15, 0, -1.85]} />
    {/* art above the bed */}
    <group position={[-1.0, 2.25, -2.13]}>
      <mesh>
        <boxGeometry args={[0.9, 0.6, 0.03]} />
        <Brass />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[0.82, 0.52]} />
        <meshStandardMaterial color="#E9D8C6" roughness={0.9} />
      </mesh>
      <mesh position={[0.05, -0.02, 0.025]}>
        <circleGeometry args={[0.15, 40]} />
        <meshStandardMaterial color={C.champagne} roughness={0.9} />
      </mesh>
      <mesh position={[-0.12, 0.06, 0.026]}>
        <circleGeometry args={[0.08, 40]} />
        <meshStandardMaterial color={C.teal} roughness={0.9} />
      </mesh>
    </group>
    {/* plant in the corner */}
    <group position={[1.75, 0, -1.8]}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.13, 0.4, 24]} />
        <meshStandardMaterial color="#EDE4D8" roughness={0.5} />
      </mesh>
      {Array.from({length: 9}).map((_, i) => (
        <mesh key={i} position={[Math.cos(i * 2.4) * 0.12, 0.75 + (i % 3) * 0.18, Math.sin(i * 2.4) * 0.12]} rotation={[Math.cos(i) * 0.5, i, Math.sin(i * 2.4) * 0.6]} scale={[0.6, 1.4, 0.15]} castShadow>
          <sphereGeometry args={[0.16, 12, 10]} />
          <meshStandardMaterial color={['#3F5A3A', '#4C6B45', '#354E31'][i % 3]} roughness={0.7} />
        </mesh>
      ))}
    </group>
    {/* tall arched mirror with brass frame (right wall) */}
    <group position={[2.12, 1.25, -0.2]} rotation-y={-Math.PI / 2}>
      <mesh castShadow>
        <boxGeometry args={[0.92, 2.0, 0.05]} />
        <Brass />
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.46, 0.46, 0.05, 48, 1, false, -Math.PI / 2, Math.PI]} />
        <Brass />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[0.8, 1.9]} />
        <meshPhysicalMaterial color="#9FB0B0" roughness={0.04} metalness={0.75} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.95, 0.03]}>
        <circleGeometry args={[0.4, 48, 0, Math.PI]} />
        <meshPhysicalMaterial color="#9FB0B0" roughness={0.04} metalness={0.75} clearcoat={1} />
      </mesh>
    </group>
    {/* ceiling cove glow */}
    <mesh position={[0, 3.05, -2.1]}>
      <boxGeometry args={[4.2, 0.02, 0.05]} />
      <meshStandardMaterial color="#FFE2B8" emissive="#FFD39A" emissiveIntensity={1.2} toneMapped={false} />
    </mesh>
  </group>
);
