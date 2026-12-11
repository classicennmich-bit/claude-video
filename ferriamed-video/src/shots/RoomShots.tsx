import React from 'react';
import {AbsoluteFill} from 'remotion';
import {float, mix, path3, prog, snap} from '../anim';
import {Cutout} from '../three/Cutout';
import {LooseHair, Room} from '../three/Room';
import {CameraRig, Stage} from '../three/Stage';
import {C, SHOTS, wt} from '../theme';
import {useGlobalTime} from './util';

const CHAR_POS: [number, number, number] = [1.2, 0, -0.2];
const HEAD: [number, number, number] = [1.2, 1.6, -0.2];
const KEY: [number, number, number] = [-7, 4.2, 0.4]; // sun through the window

/** 01 — wide: the room, the man at the mirror (side view from the sheet). */
export const RoomOpen: React.FC = () => {
  const g = useGlobalTime('room');
  const {to} = SHOTS.room;
  const pos = path3(g, [
    [0, [-1.6, 2.3, 4.6]],
    [to, [-0.4, 1.75, 3.3]],
  ]);
  const target = path3(g, [
    [0, [0.4, 1.0, -0.7]],
    [to, [1.0, 1.15, -0.3]],
  ]);
  return (
    <AbsoluteFill>
      <Stage mood="room" keyPos={KEY}>
        <CameraRig pos={pos} target={target} fov={44} />
        <Room />
        <Cutout k="side" height={1.8} position={CHAR_POS} t={g} />
      </Stage>
    </AbsoluteFill>
  );
};

/** 02 — insert: a hair on the pillow, his hand (with the watch) picks it up. */
export const PillowInsert: React.FC = () => {
  const g = useGlobalTime('pillow');
  const {from, to} = SHOTS.pillow;
  const reach = prog(g, wt(8), wt(9) + 0.1, snap);
  const lift = prog(g, wt(10), to, snap);
  const picked = lift > 0;
  const pillow: [number, number, number] = [-1.0, 0.53, -1.82];
  const hairOn: [number, number, number] = [pillow[0] + 0.05, pillow[1] + 0.118, pillow[2] + 0.05];
  const hand: [number, number, number] = [mix(hairOn[0] + 0.35, hairOn[0] + 0.02, reach), mix(hairOn[1] + 0.3, hairOn[1] - 0.02, reach) + lift * 0.22, mix(hairOn[2] + 0.2, hairOn[2] + 0.06, reach)];
  const pos = path3(g, [
    [from, [pillow[0] + 0.22, 1.3, pillow[2] + 0.42]],
    [to, [pillow[0] + 0.12, 1.08, pillow[2] + 0.3]],
  ]);
  return (
    <AbsoluteFill>
      <Stage mood="room" keyPos={KEY}>
        <CameraRig pos={pos} target={[hairOn[0], hairOn[1] - 0.02, hairOn[2]]} fov={38} />
        <Room pillowHair={!picked} />
        <Cutout k="hand_watch" height={0.24} position={hand} roll={0.5 - reach * 0.3} shadow={false} t={g} idle={0} />
        {picked && <LooseHair position={[hand[0] - 0.1, hand[1] + 0.01, hand[2] + 0.02]} rotation={[0.6, 0, -0.3]} seed={2} />}
      </Stage>
    </AbsoluteFill>
  );
};

/** 03 — insert: the comb on the nightstand, hairs caught in it. */
export const CombInsert: React.FC = () => {
  const g = useGlobalTime('comb');
  const {from, to} = SHOTS.comb;
  const comb: [number, number, number] = [0.07, 0.51, -1.79];
  const pos = path3(g, [
    [from, [comb[0] + 0.5, 0.9, comb[2] + 0.6]],
    [to, [comb[0] - 0.15, 0.82, comb[2] + 0.58]],
  ], (x) => x);
  return (
    <AbsoluteFill>
      <Stage mood="room" keyPos={KEY}>
        <CameraRig pos={pos} target={comb} fov={36} />
        <Room />
      </Stage>
    </AbsoluteFill>
  );
};

/** Two expression busts cross-fading (expression swap). */
const Bust: React.FC<{a: Parameters<typeof Cutout>[0]['k']; b?: Parameters<typeof Cutout>[0]['k']; swap?: number; t: number; height?: number; position: [number, number, number]}> = ({a, b, swap = 0, t, height = 0.62, position}) => (
  <group>
    <Cutout k={a} height={height} position={position} pivot="center" shadow={false} opacity={1 - swap} t={t} idle={1.4} />
    {b && swap > 0 && <Cutout k={b} height={height} position={[position[0], position[1], position[2] + 0.001]} pivot="center" shadow={false} opacity={swap} t={t} idle={1.4} />}
  </group>
);

/** 04 — mirror POV: he notices; worried → grimace on "أخف". */
export const MirrorClose: React.FC = () => {
  const g = useGlobalTime('mirror');
  const {from, to} = SHOTS.mirror;
  const pos = path3(g, [
    [from, [2.05, 1.62, 1.05]],
    [wt(18) - 0.1, [1.92, 1.62, 0.8]],
    [to, [1.8, 1.62, 0.6]],
  ]);
  const swap = prog(g, wt(18) - 0.15, wt(18) + 0.05);
  const punch = 1 + prog(g, wt(18) - 0.1, wt(18) + 0.15, snap) * 0.04;
  return (
    <AbsoluteFill style={{transform: `scale(${punch})`}}>
      <Stage mood="room" keyPos={KEY}>
        <CameraRig pos={pos} target={HEAD} fov={32} />
        <Room />
        <Bust a="bust_worried" b="bust_grimace" swap={swap} t={g} position={HEAD} />
      </Stage>
    </AbsoluteFill>
  );
};

/** 05 — push into the top of his scalp. */
export const ScalpDive: React.FC = () => {
  const g = useGlobalTime('dive');
  const {from, to} = SHOTS.dive;
  const H = 0.62;
  const scalp: [number, number, number] = [HEAD[0], HEAD[1] + H * 0.36, HEAD[2]];
  const pos = path3(
    g,
    [
      [from, [HEAD[0] + 0.55, HEAD[1] + 0.05, HEAD[2] + 0.9]],
      [wt(23), [HEAD[0] + 0.25, HEAD[1] + 0.22, HEAD[2] + 0.5]],
      [to, [scalp[0] + 0.01, scalp[1], scalp[2] + 0.05]],
    ],
    (x) => x * x * (3 - 2 * x),
  );
  const scan = prog(g, from + 0.2, wt(24));
  const flash = prog(g, to - 0.35, to);
  return (
    <AbsoluteFill>
      <Stage mood="room" keyPos={KEY}>
        <CameraRig pos={pos} target={scalp} fov={36} />
        <Room />
        <Bust a="bust_neutral" t={g} position={HEAD} height={H} />
        {/* scanning line sweeping over the scalp */}
        <mesh position={[HEAD[0], HEAD[1] + H * 0.45 - scan * H * 0.35, HEAD[2] + 0.02]} rotation-y={Math.atan2(pos[0] - HEAD[0], pos[2] - HEAD[2])}>
          <planeGeometry args={[H * 0.55, 0.006]} />
          <meshBasicMaterial color={C.tealLight} transparent opacity={0.95 * (1 - prog(g, wt(24), to))} toneMapped={false} />
        </mesh>
      </Stage>
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, #FFF4E8 0%, ${C.beige} 50%, ${C.champagne} 100%)`, opacity: flash}} />
    </AbsoluteFill>
  );
};

/** 07 — back in the room: "not every hair loss has one cause" — the thinking bust. */
export const CausesRoom: React.FC = () => {
  const g = useGlobalTime('causes');
  const {from, to} = SHOTS.causes;
  const pos = path3(g, [
    [from, [0.55, 1.45, 1.35]],
    [from + 0.5, [0.42, 1.32, 1.55]],
    [to, [0.36, 1.3, 1.8]],
  ]);
  const swap = prog(g, wt(56) - 0.15, wt(56) + 0.05);
  return (
    <AbsoluteFill>
      <Stage mood="room" keyPos={KEY}>
        <CameraRig pos={pos} target={[0.3, 1.22 + float(g, 0.008, 0.8), 0.2]} fov={38} />
        <Room />
        <Bust a="bust_surprised" b="bust_thinking" swap={swap} t={g} position={[0.3, 1.3, 0.2]} height={0.7} />
      </Stage>
    </AbsoluteFill>
  );
};
