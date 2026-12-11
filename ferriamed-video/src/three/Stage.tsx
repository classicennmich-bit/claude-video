import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import React, {useLayoutEffect} from 'react';
import * as THREE from 'three';
import {H, W} from '../theme';

export const CameraRig: React.FC<{pos: [number, number, number]; target: [number, number, number]; fov?: number}> = ({pos, target, fov = 35}) => {
  const {camera} = useThree();
  useLayoutEffect(() => {
    camera.position.set(...pos);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.lookAt(...target);
    camera.updateProjectionMatrix();
  });
  return null;
};

/** Shared lighting language: warm key from upper-left (the "window"), cool teal rim, soft fill. */
const MOODS = {
  // warm dark room lit by the window (reference look)
  room: {amb: 0.3, hemi: 0.35, key: 3.6, keyColor: '#FFCF9A', rim: 0.5},
  micro: {amb: 0.5, hemi: 0.55, key: 2.4, keyColor: '#FFE0C2', rim: 0.9},
  bright: {amb: 0.6, hemi: 0.6, key: 2.2, keyColor: '#FFE7CF', rim: 0.7},
} as const;
export type Mood = keyof typeof MOODS;

export const Stage: React.FC<{children: React.ReactNode; keyPos?: [number, number, number]; exposure?: number; mood?: Mood}> = ({children, keyPos = [-4, 7, 5], exposure = 1, mood = 'bright'}) => {
  const m = MOODS[mood];
  return (
  <ThreeCanvas
    width={W}
    height={H}
    style={{position: 'absolute', inset: 0}}
    gl={{antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure}}
    shadows
    camera={{fov: 35, near: 0.05, far: 200}}
  >
    <ambientLight intensity={m.amb} color="#FFE9D6" />
    <hemisphereLight args={['#FFF3E6', '#6B4E3E', m.hemi]} />
    <directionalLight
      position={keyPos}
      intensity={m.key}
      color={m.keyColor}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-camera-near={0.5}
      shadow-camera-far={30}
      shadow-camera-left={-6}
      shadow-camera-right={6}
      shadow-camera-top={6}
      shadow-camera-bottom={-6}
      shadow-bias={-0.0004}
      shadow-radius={6}
    />
    <directionalLight position={[5, 3, -5]} intensity={m.rim} color="#7FC6D6" />
    {children}
  </ThreeCanvas>
  );
};

/** Soft contact shadow catcher. */
export const ShadowFloor: React.FC<{y?: number; size?: number; opacity?: number}> = ({y = 0, size = 30, opacity = 0.22}) => (
  <mesh rotation-x={-Math.PI / 2} position-y={y} receiveShadow>
    <planeGeometry args={[size, size]} />
    <shadowMaterial opacity={opacity} />
  </mesh>
);
