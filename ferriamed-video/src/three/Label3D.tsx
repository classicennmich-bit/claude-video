import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {C, FONT} from '../theme';

/** Billboard text label drawn into a canvas texture, with optional leader line to an anchor. */
export const Label3D: React.FC<{
  text: string;
  position: [number, number, number];
  anchor?: [number, number, number];
  opacity?: number;
  height?: number;
  color?: string;
  bg?: string;
  weight?: number;
  font?: string;
}> = ({text, position, anchor, opacity = 1, height = 0.22, color = C.white, bg = C.teal, weight = 600, font = FONT}) => {
  const {camera} = useThree();
  const {tex, aspect} = useMemo(() => {
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d')!;
    const fs = 120;
    ctx.font = `${weight} ${fs}px ${font}`;
    const spaced = text.split('').join(' ');
    const tw = ctx.measureText(spaced).width;
    cv.width = Math.ceil(tw + fs * 1.1);
    cv.height = Math.ceil(fs * 1.7);
    ctx.font = `${weight} ${fs}px ${font}`;
    if (bg !== 'none') {
      ctx.fillStyle = bg;
      const r = cv.height / 2;
      ctx.beginPath();
      ctx.roundRect(0, 0, cv.width, cv.height, r);
      ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.direction = /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr';
    ctx.fillText(spaced, cv.width / 2, cv.height / 2 + 3);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return {tex: t, aspect: cv.width / cv.height};
  }, [text, color, bg, weight, font]);
  const line = useMemo(() => {
    if (!anchor) return null;
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...position), new THREE.Vector3(...anchor)]);
    return g;
  }, [anchor?.join(','), position.join(',')]);
  const q = camera.quaternion.clone();
  return (
    <group>
      {line && (
        <>
          <lineSegments geometry={line}>
            <lineBasicMaterial color={C.white} transparent opacity={opacity * 0.9} depthTest={false} />
          </lineSegments>
          <mesh position={anchor} renderOrder={10}>
            <sphereGeometry args={[height * 0.12, 16, 16]} />
            <meshBasicMaterial color={C.white} transparent opacity={opacity} depthTest={false} />
          </mesh>
        </>
      )}
      <mesh position={position} quaternion={q} renderOrder={11}>
        <planeGeometry args={[height * aspect, height]} />
        <meshBasicMaterial map={tex} transparent opacity={opacity} depthTest={false} toneMapped={false} />
      </mesh>
    </group>
  );
};
