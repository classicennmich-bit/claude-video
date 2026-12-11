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
export const Stage: React.FC<{children: React.ReactNode; keyPos?: [number, number, number]; exposure?: number}> = ({children, keyPos = [-4, 7, 5], exposure = 1}) => (
  <ThreeCanvas
    width={W}
    height={H}
    style={{position: 'absolute', inset: 0}}
    gl={{antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure}}
    shadows
    camera={{fov: 35, near: 0.05, far: 200}}
  >
    <ambientLight intensity={0.55} color="#FFE9D6" />
    <hemisphereLight args={['#FFF3E6', '#8C6A55', 0.6]} />
    <directionalLight
      position={keyPos}
      intensity={2.4}
      color="#FFE0C2"
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-6}
      shadow-camera-right={6}
      shadow-camera-top={6}
      shadow-camera-bottom={-6}
      shadow-bias={-0.0004}
      shadow-radius={6}
    />
    <directionalLight position={[5, 3, -5]} intensity={0.9} color="#7FC6D6" />
    {children}
  </ThreeCanvas>
);

/** Soft contact shadow catcher. */
export const ShadowFloor: React.FC<{y?: number; size?: number; opacity?: number}> = ({y = 0, size = 30, opacity = 0.22}) => (
  <mesh rotation-x={-Math.PI / 2} position-y={y} receiveShadow>
    <planeGeometry args={[size, size]} />
    <shadowMaterial opacity={opacity} />
  </mesh>
);
