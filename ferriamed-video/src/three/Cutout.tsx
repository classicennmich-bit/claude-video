import React, {useMemo, useState} from 'react';
import {useThree} from '@react-three/fiber';
import {continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';
import manifest from '../../public/character/manifest.json';

/**
 * 2.5D character: the supplied character-sheet artwork, cut out (tools/cut_sheet.py) and placed
 * as lit cards inside the 3D sets. The art is never redrawn — only moved, tilted and swapped.
 */
export type CutKey = keyof typeof manifest;
const cache = new Map<string, THREE.Texture>();

export const useCutTexture = (k: CutKey) => {
  const [tex] = useState(() => {
    const hit = cache.get(k);
    if (hit) return hit;
    const handle = delayRender(`cutout ${k}`);
    const t = new THREE.TextureLoader().load(staticFile(`character/${k}.png`), () => continueRender(handle), undefined, () => continueRender(handle));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    cache.set(k, t);
    return t;
  });
  return tex;
};

export const Cutout: React.FC<
  {
    k: CutKey;
    height: number;
    opacity?: number;
    /** turn to face the camera around the vertical axis */
    billboard?: boolean;
    /** 0..1 breathing / idle sway amount, driven by time t */
    t?: number;
    idle?: number;
    flip?: boolean;
    lit?: boolean;
    shadow?: boolean;
    pivot?: 'bottom' | 'center';
    roll?: number;
  } & Omit<JSX.IntrinsicElements['group'], 'children'>
> = ({k, height, opacity = 1, billboard = true, t = 0, idle = 1, flip = false, lit = true, shadow = true, pivot = 'bottom', roll = 0, ...g}) => {
  const tex = useCutTexture(k);
  const {camera} = useThree();
  const {w, h} = manifest[k];
  const width = (height * w) / h;
  const ref = useMemo(() => new THREE.Object3D(), []);
  let yaw = 0;
  if (billboard && g.position) {
    const p = g.position as [number, number, number];
    yaw = Math.atan2(camera.position.x - p[0], camera.position.z - p[2]);
  }
  void ref;
  const breathe = 1 + Math.sin(t * 2.2) * 0.006 * idle;
  const sway = Math.sin(t * 1.1) * 0.012 * idle;
  const y0 = pivot === 'bottom' ? height / 2 : 0;
  return (
    <group {...g} rotation={billboard ? [0, yaw, 0] : g.rotation}>
      <group rotation-z={sway + roll} scale={[flip ? -1 : 1, breathe, 1]}>
        <mesh position-y={y0} renderOrder={2}>
          <planeGeometry args={[width, height]} />
          {lit ? (
            <meshStandardMaterial map={tex} transparent opacity={opacity} alphaTest={0.02} roughness={0.9} emissive="#FFFFFF" emissiveMap={tex} emissiveIntensity={0.35} side={THREE.DoubleSide} depthWrite={false} />
          ) : (
            <meshBasicMaterial map={tex} transparent opacity={opacity} alphaTest={0.02} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
          )}
        </mesh>
      </group>
      {shadow && pivot === 'bottom' && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.004} scale={[width * 0.8, width * 0.35, 1]}>
          <circleGeometry args={[0.6, 32]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.35 * opacity} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};
