import React from 'react';
import {AbsoluteFill} from 'remotion';
import {float, mix, path3, pop, prog, snap} from '../anim';
import {ArmInsert, Character} from '../three/Character';
import {LooseHair, Room} from '../three/Room';
import {CameraRig, Stage} from '../three/Stage';
import {C, SHOTS, wt} from '../theme';
import {talkAt, useGlobalTime} from './util';

const CHAR_POS: [number, number, number] = [1.2, 0, -0.2];
const FACING = Math.PI / 2 - 0.35; // looking at the mirror, three-quarter to camera
const KEY: [number, number, number] = [-7, 4.2, 0.4]; // sun through the window
const blinkAt = (g: number, ...ts: number[]) => (ts.some((x) => g > x && g < x + 0.12) ? 1 : 0);

/** 01 — wide: the room, the man at the mirror. */
export const RoomOpen: React.FC = () => {
  const g = useGlobalTime('room');
  const {to} = SHOTS.room;
  const pos = path3(g, [
    [0, [-1.6, 2.4, 4.6]],
    [to, [-0.3, 1.9, 3.4]],
  ]);
  const target = path3(g, [
    [0, [0.4, 1.0, -0.7]],
    [to, [1.0, 1.25, -0.3]],
  ]);
  return (
    <AbsoluteFill>
      <Stage mood="room" keyPos={KEY}>
        <CameraRig pos={pos} target={target} fov={44} />
        <Room />
        <Character position={CHAR_POS} rotation-y={FACING} headYaw={mix(0.5, 0.1, prog(g, 0.6, 1.4, snap))} blink={blinkAt(g, 1.9)} worry={prog(g, 1.6, 2.4) * 0.4} />
      </Stage>
    </AbsoluteFill>
  );
};

/** Teal attention ping: a ring that expands on a surface and fades. */
const Ping: React.FC<{at: number; g: number; position: [number, number, number]; size?: number}> = ({at, g, position, size = 0.2}) => {
  const p = prog(g, at, at + 0.9);
  const p2 = prog(g, at + 0.25, at + 1.15);
  return (
    <group position={position} rotation-x={-Math.PI / 2}>
      {[p, p2].map((q, i) => (
        <mesh key={i} scale={0.4 + q * 1.1}>
          <ringGeometry args={[size * 0.92, size, 64]} />
          <meshBasicMaterial color={C.tealLight} transparent opacity={(q > 0 ? 1 - q : 0) * 0.95} toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

/** 02 — insert: hairs left on the pillow, headboard behind; a ping marks them. */
export const PillowInsert: React.FC = () => {
  const g = useGlobalTime('pillow');
  const {from, to} = SHOTS.pillow;
  const pillow: [number, number, number] = [-1.0, 0.53, -1.82];
  const hairs: [number, number, number] = [pillow[0] - 0.04, pillow[1] + 0.115, pillow[2]];
  const pos = path3(g, [
    [from, [hairs[0] + 0.62, hairs[1] + 0.55, hairs[2] + 0.85]],
    [to, [hairs[0] + 0.3, hairs[1] + 0.32, hairs[2] + 0.45]],
  ]);
  return (
    <AbsoluteFill>
      <Stage mood="room" keyPos={KEY}>
        <CameraRig pos={pos} target={[hairs[0], hairs[1] + 0.02, hairs[2]]} fov={34} />
        <Room />
        <pointLight position={[hairs[0] + 0.2, hairs[1] + 0.6, hairs[2] + 0.5]} intensity={1.8} distance={1.6} color="#FFE6C8" />
      </Stage>
    </AbsoluteFill>
  );
};

/** 03 — macro: the comb on the marble nightstand, the lamp glowing behind; a ping marks the caught hairs. */
export const CombInsert: React.FC = () => {
  const g = useGlobalTime('comb');
  const {from, to} = SHOTS.comb;
  const comb: [number, number, number] = [0.07, 0.535, -1.79];
  const pos = path3(g, [
    [from, [comb[0] - 0.42, comb[1] + 0.2, comb[2] + 0.5]],
    [to, [comb[0] - 0.22, comb[1] + 0.14, comb[2] + 0.36]],
  ], (x) => x);
  return (
    <AbsoluteFill>
      <Stage mood="room" keyPos={KEY}>
        <CameraRig pos={pos} target={[comb[0] + 0.03, comb[1] + 0.01, comb[2]]} fov={32} />
        <Room />
        <pointLight position={[comb[0] - 0.2, comb[1] + 0.35, comb[2] + 0.35]} intensity={1.6} distance={1.4} color="#FFE2C0" />
      </Stage>
    </AbsoluteFill>
  );
};

/** 04 — mirror POV: he notices, rubs his scalp, worried. */
export const MirrorClose: React.FC = () => {
  const g = useGlobalTime('mirror');
  const {from, to} = SHOTS.mirror;
  const touch = prog(g, wt(14), wt(15) + 0.2, snap) * (1 - prog(g, wt(18) + 0.1, to, snap));
  const rub = Math.sin(g * 9) * 0.06 * touch;
  const head: [number, number, number] = [CHAR_POS[0], 1.62, CHAR_POS[2]];
  const pos = path3(g, [
    [from, [2.0, 1.72, 1.35]],
    [wt(18) - 0.1, [1.95, 1.7, 1.15]],
    [to, [1.9, 1.68, 0.98]],
  ]);
  return (
    <AbsoluteFill>
      <Stage mood="room" keyPos={KEY}>
        <CameraRig pos={pos} target={[head[0], head[1] - 0.25, head[2]]} fov={34} />
        <Room />
        <Character
          position={CHAR_POS}
          rotation-y={Math.PI / 2 - 0.15}
          headPitch={0.12 * touch - 0.03}
          headYaw={-0.05}
          lArm={[0.2 * touch, rub * 0, 0.4 * touch + 0.15]}
          worry={0.3 + prog(g, wt(14), wt(18)) * 0.7}
          smile={-0.6 * prog(g, wt(16), wt(18))}
          blink={blinkAt(g, from + 0.3, wt(17))}
        />
      </Stage>
    </AbsoluteFill>
  );
};

/** 05 — top of the scalp; the camera dives in. */
export const ScalpDive: React.FC = () => {
  const g = useGlobalTime('dive');
  const {from, to} = SHOTS.dive;
  const top: [number, number, number] = [CHAR_POS[0], 1.66 + 0.145, CHAR_POS[2]];
  const pos = path3(
    g,
    [
      [from, [CHAR_POS[0] + 0.7, 2.35, CHAR_POS[2] + 0.75]],
      [wt(23), [CHAR_POS[0] + 0.32, 2.05, CHAR_POS[2] + 0.32]],
      [to, [top[0] + 0.004, top[1] + 0.006, top[2] + 0.004]],
    ],
    (x) => x * x * (3 - 2 * x),
  );
  const scan = prog(g, from + 0.3, wt(23));
  const flash = prog(g, to - 0.35, to);
  return (
    <AbsoluteFill>
      <Stage mood="room" keyPos={KEY}>
        <CameraRig pos={pos} target={top} fov={36} />
        <Room />
        <Character position={CHAR_POS} rotation-y={FACING} headPitch={0.12} worry={0.6} blink={blinkAt(g, from + 0.8)} />
        {/* scanning ring sweeping the scalp */}
        <mesh position={[top[0], top[1] - 0.12 + scan * 0.11, top[2]]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.135 * Math.sqrt(Math.max(0.05, 1 - (1 - scan) ** 2 * 0.0) ) * (1 - scan * 0.55), 0.003, 8, 64]} />
          <meshBasicMaterial color={C.tealLight} transparent opacity={0.9 * (1 - prog(g, wt(24), to))} toneMapped={false} />
        </mesh>
      </Stage>
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, #FFF4E8 0%, ${C.beige} 50%, ${C.champagne} 100%)`, opacity: flash}} />
    </AbsoluteFill>
  );
};

/** 07 — back in the room: "not every hair loss has one cause". */
export const CausesRoom: React.FC = () => {
  const g = useGlobalTime('causes');
  const {from, to} = SHOTS.causes;
  // He talks to camera: medium close-up, then a slightly wider cut when the causes list starts.
  const pos = path3(g, [
    [from, [0.55, 1.62, 1.75]],
    [wt(61) - 0.05, [0.45, 1.6, 1.5]],
    [wt(61), [-0.25, 1.45, 2.55]],
    [to, [-0.15, 1.42, 2.3]],
  ]);
  const tgt: [number, number, number] = g < wt(61) ? [0.32, 1.66, 0.2] : [0.3, 1.45, 0.2];
  // one open-hand beat per cause, alternating hands
  const beat = (i: number) => prog(g, wt(62 + i) - 0.25, wt(62 + i) + 0.05, snap) * (1 - prog(g, wt(62 + i) + 0.35, wt(62 + i) + 0.7));
  const r = Math.max(beat(0), beat(2)) + 0.6 * prog(g, wt(55), wt(55) + 0.3, snap) * (1 - prog(g, wt(57), wt(58)));
  const l = Math.max(beat(1), beat(3));
  return (
    <AbsoluteFill>
      <Stage mood="room" keyPos={KEY}>
        <CameraRig pos={pos} target={tgt} fov={34} />
        <Room />
        <Character
          position={[0.3, 0, 0.2]}
          rotation-y={0.12}
          headYaw={0.05 + float(g, 0.04, 1.3)}
          headPitch={0.02 + Math.sin(g * 5.3) * 0.025 * talkAt(g)}
          headRoll={float(g, 0.03, 0.9)}
          rArm={[0.45 * r, -0.05 * r, 1.25 * r + 0.15]}
          lArm={[0.45 * l, -0.05 * l, 1.25 * l + 0.15]}
          worry={mix(0.5, 0, prog(g, wt(57), wt(59)))}
          smile={0.25}
          talk={talkAt(g)}
          blink={blinkAt(g, from + 0.5, wt(60) + 0.2, wt(64) + 0.1)}
        />
      </Stage>
    </AbsoluteFill>
  );
};
