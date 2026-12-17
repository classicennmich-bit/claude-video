import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {float, mix, path3, pop, prog, snap} from '../anim';
import {Follicle, SkinBlock} from '../three/Anatomy';
import {Character, Head} from '../three/Character';
import {Doctor} from '../three/Doctor';
import {Label3D} from '../three/Label3D';
import {CameraRig, Stage} from '../three/Stage';
import {ClinicSet} from '../shots/Clinic';
import {C, FONT, FONT_AR} from '../theme';
import ENV from '../../public/ep2v3/env.json';

/* ---------------- timeline (global seconds, from tools/reel_audio.py → public/ep2v3/times.json) ---------------- */
export const REEL_DURATION = 45;
const T = {
  shaar: 2.09, hairline: 7.33, donor: 19.47, differs: 11.15, back: 12.73, anesth: 17.35, take: 18.35, fue: 21.63,
  implant: 23.12, direction: 23.94, falls: 28.2, normal: 30.21, grow: 31.91, months: 32.99, each: 34.23, brand: 38.0,
};
const SH = {
  hook: [0, 3.09], laugh: [3.09, 6.59], draw: [6.59, 9.27], react1: [9.27, 10.29], face: [10.29, 11.93], react2: [11.93, 12.63],
  donor: [12.63, 16.39], react3: [16.39, 17.09], anesth: [17.09, 18.3], extract: [18.3, 23.11], implant: [23.11, 26.32],
  shed: [26.32, 28.82], shock: [28.82, 29.75], heal: [29.75, 35.05], together: [35.05, 38.0], end: [38.0, 45],
} as const;
type ShotK = keyof typeof SH;
const talk = (who: 'patient' | 'doctor', g: number) => {
  const e = (ENV as Record<string, number[]>)[who];
  const i = g * 30;
  const at = (k: number) => e[Math.max(0, Math.min(e.length - 1, Math.round(k)))] ?? 0;
  if (i < 0 || i > e.length) return 0;
  const v = (at(i - 1) + 2 * at(i) + at(i + 1)) / 4;
  return Math.max(0, Math.min(1, (v - 0.12) * 1.5));
};
const blinkAt = (g: number, ...ts: number[]) => (ts.some((t) => g > t && g < t + 0.12) ? 1 : 0);
const useG = (k: ShotK) => SH[k][0] + useCurrentFrame() / useVideoConfig().fps;
const BRIGHT = `radial-gradient(circle at 50% 42%, #F6EBE0 0%, ${C.beige} 45%, ${C.champagne} 100%)`;
type V3 = [number, number, number];
const PATIENT_HEAD: V3 = [0, 1.16, 0.1];

/** Patient seated in the treatment chair + doctor standing at his right. */
const ClinicPair: React.FC<{g: number; pYaw?: number; dYaw?: number; dArm?: [number, number, number]; pen?: boolean; hairline?: number; pSmile?: number; pWorry?: number; pArm?: [number, number, number]; pPitch?: number}> = ({
  g, pYaw = 0.45, dYaw = 0, dArm = [0.15, 0, 0.35], pen, hairline = 0, pSmile = 0.2, pWorry = 0, pArm = [0.75, 0.05, 0.75], pPitch = 0.03,
}) => (
  <ClinicSet>
    <Character
      sit
      headYaw={pYaw + float(g, 0.03, 1.2)}
      headPitch={pPitch}
      worry={pWorry}
      rArm={pArm}
      lArm={[0.75, 0.05, 0.75]}
      talk={talk('patient', g)}
      smile={pSmile}
      hairline={hairline}
      blink={blinkAt(g, 1.6, 6.3, 13.1, 25.2, 31.0, 38.4)}
    />
    <Doctor
      position={[0.8, 0, 0.45]}
      rotation-y={-0.8}
      headYaw={dYaw + float(g, 0.04, 1.4)}
      headPitch={0.08}
      rArm={dArm}
      lArm={[0.12, 0, 0.3]}
      pen={pen}
      talk={talk('doctor', g)}
      blink={blinkAt(g, 2.4, 9.1, 17.8, 29.4, 36.6, 42.2)}
    />
  </ClinicSet>
);

/** Big illustrative head model on a bright stage (donor map, healing stages). */
const HeadModel: React.FC<{g: number; yaw: number; pitch?: number; hairLen?: number; hairDensity?: number; donor?: number; hairline?: number; children?: React.ReactNode; cam?: V3}> = ({
  g, yaw, pitch = 0, hairLen = 0, hairDensity = 1, donor = 0, hairline = 0, children, cam = [0, 0.35, 7.0],
}) => (
  <Stage mood="bright" keyPos={[-3, 5, 6]}>
    <CameraRig pos={cam} target={[0, 0.05, 0]} fov={30} />
    <group position-y={float(g, 0.03, 0.9)} rotation={[pitch, yaw, 0]} scale={6}>
      <group position={[0, -0.05, 0]}>
        <Head smile={0.15} hairLen={hairLen} hairDensity={hairDensity} donor={donor} hairline={hairline} />
        <mesh position={[0, -0.2, -0.01]}>
          <cylinderGeometry args={[0.05, 0.06, 0.14, 24]} />
          <meshStandardMaterial color={C.skin} roughness={0.5} />
        </mesh>
      </group>
    </group>
    {children}
  </Stage>
);

/* ---------- 4 — FUE extraction, cross-section ---------- */
const DX = [-0.9, -0.3, 0.3, 0.9];
const Extract: React.FC = () => {
  const g = useG('extract');
  const [a, b] = SH.extract;
  const pos = path3(g, [[a, [0.4, 0.6, 6.4]], [T.donor, [0.1, 0.2, 5.6]], [b, [-0.1, 0.1, 5.2]]]);
  const start = (i: number) => T.take + 0.1 + i * 0.95;
  const titleP = prog(g, T.fue - 0.1, T.fue + 0.25, pop) * (1 - prog(g, b - 0.25, b));
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #B98E74 0%, #7B5646 55%, #3E2C25 100%)'}}>
      <Stage mood="micro" keyPos={[-3, 6, 6]}>
        <CameraRig pos={pos} target={[0, -0.45, 0.6]} fov={34} />
        <group position-y={float(g, 0.015, 0.9)}>
          <SkinBlock width={2.8} zDepth={1.2} />
          {DX.map((x, i) => {
            const s = start(i);
            const punch = prog(g, s, s + 0.35, snap);
            const lift = prog(g, s + 0.4, s + 0.95, snap);
            const away = prog(g, s + 0.95, s + 1.4, snap);
            const y = mix(0.9, -0.05, punch) + lift * 1.3;
            return (
              <group key={i}>
                <group position={[x + away * 2.2 * (x < 0 ? -1 : 1), lift * 1.35, 0.6]} scale={1 - away * 0.4}>
                  <Follicle size={1} growth={0.35} sway={0.05 * Math.sin(i * 2)} />
                  {i % 2 === 0 && <Follicle size={0.9} growth={0.35} position={[0.12, 0, 0.03]} sway={-0.06} />}
                </group>
                {/* punch tool */}
                <mesh position={[x, y + 0.55, 0.6]} scale={punch > 0 && away < 1 ? 1 : 0}>
                  <cylinderGeometry args={[0.13, 0.13, 1.3, 32, 1, true]} />
                  <meshPhysicalMaterial color="#DDE6EA" metalness={0.6} roughness={0.2} transparent opacity={0.45} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[x, y - 0.1, 0.6]} rotation-x={Math.PI / 2} scale={punch > 0 && away < 1 ? 1 : 0}>
                  <torusGeometry args={[0.13, 0.012, 8, 40]} />
                  <meshStandardMaterial color="#C9A45C" metalness={0.9} roughness={0.25} />
                </mesh>
                {/* the small round opening left in the skin */}
                <mesh position={[x, 0.002, 0.6]} rotation-x={-Math.PI / 2} scale={lift}>
                  <circleGeometry args={[0.09, 24]} />
                  <meshStandardMaterial color="#9C5B4E" roughness={0.8} />
                </mesh>
              </group>
            );
          })}
          <Label3D text="FOLLICULAR UNIT" position={[0.3, 1.55, 0.6]} anchor={[DX[0] + 0.05, 1.2, 0.6]} opacity={prog(g, T.take + 0.9, T.take + 1.2) * (1 - prog(g, T.donor + 1.5, T.donor + 1.8))} height={0.17} />
        </group>
      </Stage>
      <div style={{position: 'absolute', top: 230, width: '100%', textAlign: 'center', opacity: Math.min(1, titleP), transform: `scale(${0.8 + 0.2 * titleP})`}}>
        <div style={{display: 'inline-block', padding: '18px 44px', borderRadius: 26, background: C.teal, border: '2px solid #C9A45C', fontFamily: FONT, fontWeight: 600, fontSize: 84, letterSpacing: 10, color: '#fff'}}>FUE</div>
        <div style={{marginTop: 14, fontFamily: FONT, fontWeight: 500, fontSize: 26, letterSpacing: 5, color: '#F4E6DA'}}>FOLLICULAR UNIT EXTRACTION</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 5 — implantation into the thinning area ---------- */
const Implant: React.FC = () => {
  const g = useG('implant');
  const [a, b] = SH.implant;
  const pos = path3(g, [[a, [-0.5, 0.5, 5.8]], [b, [-0.2, 0.25, 5.0]]]);
  const XS = [-1.0, -0.5, 0.0, 0.5, 1.0];
  const dir = prog(g, T.direction - 0.1, T.direction + 0.3, snap) * (1 - prog(g, b - 0.25, b));
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #B98E74 0%, #7B5646 55%, #3E2C25 100%)'}}>
      <Stage mood="micro" keyPos={[-3, 6, 6]}>
        <CameraRig pos={pos} target={[0, -0.4, 0.6]} fov={34} />
        <group position-y={float(g, 0.015, 0.9)}>
          <SkinBlock width={3.0} zDepth={1.2} />
          {/* the few thin, miniaturised hairs already there */}
          {[-0.75, 0.25, 0.75].map((x) => <Follicle key={x} size={0.35} position={[x, 0, 0.6]} sway={0.05} tint="#EDB9A1" />)}
          {XS.map((x, i) => {
            const s = a + 0.2 + i * 0.42;
            const p = prog(g, s, s + 0.55, snap);
            return (
              <group key={i} position={[x + (1 - p) * 0.5, (1 - p) * 1.6, 0.6]} rotation-z={0.38}>
                <Follicle size={1} growth={0.35} sway={0.02} />
              </group>
            );
          })}
          {/* angle guides */}
          {XS.map((x, i) => (
            <mesh key={i} position={[x + 0.2, 0.42, 0.62]} rotation-z={0.38} scale={dir}>
              <boxGeometry args={[0.012, 0.75, 0.012]} />
              <meshBasicMaterial color="#E2BE72" toneMapped={false} />
            </mesh>
          ))}
          <Label3D text="IMPLANTATION" position={[0, 1.7, 0.6]} opacity={prog(g, a + 0.4, a + 0.7) * (1 - prog(g, b - 0.25, b))} height={0.18} />
          <Label3D text="NATURAL DIRECTION" position={[1.05, 1.15, 0.6]} anchor={[0.65, 0.7, 0.62]} opacity={dir} height={0.14} bg="#2E8A9E" />
        </group>
      </Stage>
    </AbsoluteFill>
  );
};


/** Big Arabic hook text, pops in with overshoot and a slight wobble. */
const HookText: React.FC<{g: number; at: number; text: string; top?: number; size?: number; until?: number; accent?: boolean}> = ({g, at, text, top = 300, size = 104, until = 99, accent}) => {
  const p = prog(g, at, at + 0.28, pop);
  const out = 1 - prog(g, until - 0.15, until);
  const o = Math.min(1, p * 3) * out;
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', top, width: '100%', textAlign: 'center', opacity: o, transform: `scale(${0.6 + 0.4 * p}) rotate(${(1 - Math.min(1, p)) * -4 + Math.sin(g * 9) * 0.4}deg)`}}>
      <span dir="rtl" style={{display: 'inline-block', padding: '14px 40px 22px', borderRadius: 28, background: accent ? '#FFFFFF' : C.teal, border: '3px solid #C9A45C', fontFamily: FONT_AR, fontWeight: 900, fontSize: size, color: accent ? C.teal : '#fff', boxShadow: '0 18px 50px rgba(7,40,50,0.35)', lineHeight: 1.25}}>{text}</span>
    </div>
  );
};
const Room: React.FC<{children: React.ReactNode}> = ({children}) => (
  <AbsoluteFill style={{background: '#EFE9E1'}}>
    <Stage mood="bright" keyPos={[-5, 6, 4]}>{children}</Stage>
  </AbsoluteFill>
);
const orbit = (ang: number, r: number, y: number, c: V3 = [0.4, 0, 0.25]): V3 => [c[0] + Math.sin(ang) * r, y, c[2] + Math.cos(ang) * r];

/* 1 — HOOK: whip in on the patient's face, he asks, big text */
const Hook: React.FC = () => {
  const g = useG('hook');
  const k = prog(g, 0, 0.7, snap);
  const k2 = prog(g, T.shaar - 0.05, T.shaar + 0.25, snap);
  const ang = mix(-0.9, 0.25, k) + k2 * 0.1;
  const r = mix(3.2, 1.25, k) - k2 * 0.3;
  return (
    <AbsoluteFill>
      <Room>
        <CameraRig pos={orbit(ang, r, mix(1.9, 1.3, k), [0, 0, 0.1])} target={[0.05, mix(1.0, 1.2, k), 0.1]} fov={36} />
        <ClinicPair g={g} pYaw={0.15} dYaw={-0.3} pWorry={0.5} pPitch={-0.05} />
      </Room>
      <HookText g={g} at={T.shaar} text="بصيلة… بصيلة؟!" top={250} />
    </AbsoluteFill>
  );
};

/* 2 — the doctor laughs: orbit from behind the patient onto the doctor */
const Laugh: React.FC = () => {
  const g = useG('laugh');
  const [a, b] = SH.laugh;
  const p = prog(g, a, b, (x) => x);
  return (
    <Room>
      <CameraRig pos={orbit(mix(-0.75, -0.35, p), mix(2.4, 2.0, p), 1.55, [0.8, 0, 0.45])} target={[0.75, 1.45, 0.4]} fov={40} />
      <ClinicPair g={g} pYaw={0.6} dYaw={-0.35 + Math.sin(g * 2) * 0.05} dArm={[mix(0.15, 0.9, prog(g, a + 1.0, a + 1.5, snap)), -0.2, 0.7]} pSmile={0.3} />
    </Room>
  );
};

/* 3 — hairline drawn on his own head (patient's left side, nothing covers the face) */
const Draw: React.FC = () => {
  const g = useG('draw');
  const [a, b] = SH.draw;
  const draw = prog(g, T.hairline, T.hairline + 1.6, (x) => x);
  const reach = prog(g, a + 0.1, T.hairline - 0.1, snap);
  const pos = path3(g, [[a, [-1.1, 1.6, 1.9]], [T.hairline, [-0.55, 1.45, 1.25]], [b, [-0.35, 1.42, 1.05]]]);
  return (
    <Room>
      <CameraRig pos={pos} target={[0.05, 1.25, 0.1]} fov={34} />
      <ClinicPair g={g} pYaw={-0.25} dYaw={-0.5} dArm={[mix(0.15, 1.25, reach), mix(0, -0.4, reach), mix(0.35, 0.9, reach)]} pen hairline={draw} />
      <Label3D text="HAIRLINE DESIGN" position={[-0.25, 1.5, 0.3]} anchor={[-0.05, 1.32, 0.2]} opacity={prog(g, T.hairline + 0.4, T.hairline + 0.7, snap)} height={0.035} />
    </Room>
  );
};

/* patient reaction close-ups (quick, punchy) */
const reaction = (k: 'react1' | 'react2' | 'react3' | 'shock', side: number, worry: number, text?: string): React.FC => () => {
  const g = useG(k);
  const [a, b] = SH[k];
  const p = prog(g, a, b, snap);
  return (
    <AbsoluteFill>
      <Room>
        <CameraRig pos={orbit(side * mix(0.55, 0.35, p), mix(1.35, 1.05, p), 1.3, [0, 0, 0.1])} target={[0.02, 1.17, 0.1]} fov={36} />
        <ClinicPair g={g} pYaw={side * 0.35} dYaw={-0.2} hairline={1} pWorry={worry} pSmile={worry > 0.5 ? 0 : 0.2} pPitch={-0.06}  />
      </Room>
      {text && <HookText g={g} at={a + 0.05} text={text} top={260} size={140} accent />}
    </AbsoluteFill>
  );
};
const React1 = reaction('react1', -1, 0.4);
const React2 = reaction('react2', 1, 0.2);
const React3 = reaction('react3', -0.7, 0.8);
const Shock = reaction('shock', 0.8, 1, 'يطيح؟!');

/* 4 — every face gets its own line: head model turning with the gold hairline */
const Face: React.FC = () => {
  const g = useG('face');
  const [a, b] = SH.face;
  return (
    <AbsoluteFill style={{background: BRIGHT}}>
      <HeadModel g={g} yaw={mix(-0.6, 0.5, prog(g, a, b, (x) => x))} pitch={0.12} hairline={1} cam={[0, mix(0.6, 0.45, prog(g, a, b)), mix(6.2, 5.4, prog(g, a, b))]}>
        <Label3D text="HAIRLINE DESIGN" position={[0, 1.9, 0.6]} opacity={prog(g, a + 0.15, a + 0.45, snap)} height={0.16} />
      </HeadModel>
    </AbsoluteFill>
  );
};

/* 5 — donor area at the back of the head */
const Donor: React.FC = () => {
  const g = useG('donor');
  const [a, b] = SH.donor;
  const yaw = mix(0.2, Math.PI * 0.94, prog(g, T.back - 0.1, T.back + 0.9, snap));
  const d = prog(g, T.back + 0.7, T.back + 1.3, snap);
  return (
    <AbsoluteFill style={{background: BRIGHT}}>
      <HeadModel g={g} yaw={yaw + float(g, 0.05, 1.1)} donor={d} hairline={1} cam={[0, 0.35, mix(7.2, 6.0, prog(g, a, b))]}>
        <Label3D text="DONOR AREA" position={[0.45, -0.75, 0.8]} anchor={[0.2, -0.25, 0.6]} opacity={d} height={0.13} />
      </HeadModel>
    </AbsoluteFill>
  );
};

/* 6 — local anesthesia, then fly into the scalp */
const Anesth: React.FC = () => {
  const g = useG('anesth');
  const [a, b] = SH.anesth;
  const dive = prog(g, b - 0.55, b, (x) => x * x);
  return (
    <AbsoluteFill style={{background: BRIGHT}}>
      <HeadModel g={g} yaw={Math.PI * 0.94} donor={1} hairline={1} cam={[0, mix(0.35, -0.1, dive), mix(6.0, 1.6, dive)]}>
        <Label3D text="LOCAL ANESTHESIA" position={[0, 1.15, 0.4]} opacity={prog(g, T.anesth - 0.1, T.anesth + 0.2, snap) * (1 - dive)} height={0.11} bg="#2E8A9E" />
      </HeadModel>
      <AbsoluteFill style={{background: '#7B5646', opacity: prog(g, b - 0.2, b)}} />
    </AbsoluteFill>
  );
};

/* 7 — the falls: hair sheds off the head model */
const Shed: React.FC = () => {
  const g = useG('shed');
  const [a, b] = SH.shed;
  const s = prog(g, T.falls - 0.4, T.falls + 0.5, (x) => x);
  return (
    <AbsoluteFill style={{background: BRIGHT}}>
      <HeadModel g={g} yaw={mix(0.5, 0.25, prog(g, a, b))} pitch={0.2} hairLen={0.5} hairDensity={Math.max(0.1, 1 - s * 0.9)} cam={[0, 1.6, mix(7.2, 6.4, prog(g, a, b))]} />
      <div dir="rtl" style={{position: 'absolute', top: 260, width: '100%', textAlign: 'center', fontFamily: FONT_AR, fontWeight: 800, fontSize: 64, color: C.teal, opacity: prog(g, a + 0.3, a + 0.6)}}>بعد كم أسبوع…</div>
    </AbsoluteFill>
  );
};

/* 8 — regrowth timeline (illustrative, no promises) */
const STAGES = [
  {t: 'الأسابيع الأولى', s: 'تساقط طبيعي للشعر المزروع', at: T.normal},
  {t: 'بعدها', s: 'يرجع ينمو تدريجياً', at: T.grow},
  {t: 'مع الشهور', s: 'تبان النتيجة', at: T.months},
];
const Heal: React.FC = () => {
  const g = useG('heal');
  const [a, b] = SH.heal;
  const regrow = prog(g, T.grow, T.months + 1.2, (x) => x);
  const card = prog(g, a + 0.15, a + 0.5, snap);
  const note = prog(g, T.each - 0.1, T.each + 0.25, snap);
  return (
    <AbsoluteFill style={{background: BRIGHT}}>
      <HeadModel g={g} yaw={mix(-0.4, 0.4, prog(g, a, b, (x) => x))} pitch={0.2} hairLen={mix(0.15, 1, regrow)} hairDensity={mix(0.1, 1, regrow)} cam={[0, 1.6, 7.4]} />
      <div style={{position: 'absolute', left: 90, right: 90, bottom: 60, opacity: card, transform: `translateY(${(1 - card) * 60}px)`}}>
        <div dir="rtl" style={{borderRadius: 30, padding: '22px 30px', background: 'rgba(7,86,106,0.95)', border: '2px solid #C9A45C', boxShadow: '0 20px 50px rgba(7,40,50,0.3)'}}>
          {STAGES.map((s, i) => {
            const on = prog(g, s.at - 0.15, s.at + 0.2, pop);
            return (
              <div key={s.t} style={{display: 'flex', alignItems: 'center', gap: 20, padding: '10px 8px', opacity: 0.3 + 0.7 * Math.min(1, on), borderTop: i ? '1px solid rgba(255,255,255,0.15)' : 'none'}}>
                <div style={{width: 22, height: 22, borderRadius: 11, background: on > 0.5 ? '#C9A45C' : 'rgba(255,255,255,0.25)', transform: `scale(${0.8 + 0.3 * Math.min(1, on)})`}} />
                <div>
                  <div style={{fontFamily: FONT_AR, fontWeight: 800, fontSize: 44, color: '#fff', lineHeight: 1.15}}>{s.t}</div>
                  <div style={{fontFamily: FONT_AR, fontWeight: 500, fontSize: 32, color: '#BFE3EA'}}>{s.s}</div>
                </div>
              </div>
            );
          })}
        </div>
        <div dir="rtl" style={{marginTop: 16, textAlign: 'center', fontFamily: FONT_AR, fontWeight: 700, fontSize: 34, color: C.teal, opacity: note}}>كل حالة تختلف — رسومات توضيحية</div>
      </div>
    </AbsoluteFill>
  );
};

/* 9 — together: half-orbit around both, smiles */
const Together: React.FC = () => {
  const g = useG('together');
  const [a, b] = SH.together;
  const p = prog(g, a, b, (x) => x);
  return (
    <Room>
      <CameraRig pos={orbit(mix(-1.2, 0.9, p), 3.3, mix(1.9, 1.5, p))} target={[0.4, 1.05, 0.25]} fov={42} />
      <ClinicPair g={g} pYaw={g < 37.0 ? 0.6 : 0.5} dYaw={g < 37.0 ? -0.3 : -0.1} hairline={1} pSmile={0.9} pArm={g < 37.0 ? [1.6, -0.3, 0.8] : [0.75, 0.05, 0.75]} />
    </Room>
  );
};

/* 10 — brand + CTA + comment prompt */
const End: React.FC = () => {
  const g = useG('end');
  const [a] = SH.end;
  const logo = prog(g, a + 0.1, a + 0.8, snap);
  const tag = prog(g, a + 0.9, a + 1.4, snap);
  const cta = prog(g, a + 1.6, a + 2.1, pop);
  const ask = prog(g, a + 2.8, a + 3.2, pop);
  const pulse = 1 + Math.sin((g - a) * 6) * 0.025 * Math.min(1, cta);
  return (
    <AbsoluteFill style={{background: BRIGHT, alignItems: 'center'}}>
      <div style={{marginTop: 420, opacity: logo, transform: `translateY(${(1 - logo) * 40}px) scale(${0.9 + 0.1 * logo})`}}>
        <Img src={staticFile('brand/ferriamed-logo.png')} style={{width: 420}} />
      </div>
      <div dir="rtl" style={{marginTop: 50, fontFamily: FONT_AR, fontWeight: 800, fontSize: 64, color: C.charcoal, opacity: tag}}>
        رحلتك تبدأ <span style={{color: C.teal}}>بالفهم</span>
      </div>
      <div dir="rtl" style={{marginTop: 60, padding: '26px 60px', borderRadius: 60, background: `linear-gradient(135deg, #2E8A9E, ${C.teal})`, border: '2px solid #C9A45C', fontFamily: FONT_AR, fontWeight: 800, fontSize: 48, color: '#fff', opacity: Math.min(1, cta), transform: `scale(${(0.7 + 0.3 * cta) * pulse})`, boxShadow: '0 16px 40px rgba(7,86,106,0.35)'}}>
        احجز استشارتك الآن
      </div>
      <div dir="rtl" style={{marginTop: 90, padding: '20px 36px', borderRadius: 24, background: '#fff', border: `2px solid ${C.teal}`, fontFamily: FONT_AR, fontWeight: 700, fontSize: 40, color: C.teal, opacity: Math.min(1, ask), transform: `scale(${0.7 + 0.3 * ask})`}}>
        وش سؤالك عن زراعة الشعر؟ اكتبه بالتعليقات 👇
      </div>
    </AbsoluteFill>
  );
};

const COMP: Record<ShotK, React.FC> = {
  hook: Hook, laugh: Laugh, draw: Draw, react1: React1, face: Face, react2: React2, donor: Donor, react3: React3,
  anesth: Anesth, extract: Extract, implant: Implant, shed: Shed, shock: Shock, heal: Heal, together: Together, end: End,
};
const Punch: React.FC<{children: React.ReactNode}> = ({children}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const p = prog(t, 0, 0.35, snap);
  return (
    <AbsoluteFill style={{transform: `scale(${1 + (1 - p) * 0.12}) rotate(${(1 - p) * 1.8}deg)`}}>
      {children}
      <AbsoluteFill style={{background: 'radial-gradient(circle at 30% 30%, rgba(255,226,184,1), rgba(255,226,184,0) 70%)', opacity: (1 - prog(t, 0, 0.18)) * 0.3, mixBlendMode: 'screen'}} />
    </AbsoluteFill>
  );
};


export const Reel: React.FC = () => (
  <AbsoluteFill style={{background: '#2A201B'}}>
    {(Object.keys(SH) as ShotK[]).map((k) => {
      const [f, t] = SH[k];
      const Comp = COMP[k];
      return (
        <Sequence key={k} from={Math.round(f * 30)} durationInFrames={Math.round(t * 30) - Math.round(f * 30)} name={k}>
          {k === 'hook' || k === 'extract' ? <Comp /> : (
            <Punch>
              <Comp />
            </Punch>
          )}
        </Sequence>
      );
    })}
    <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 60%, rgba(20,12,8,0.28) 100%)'}} />
    <Audio src={staticFile('ep2v3/mix.wav')} />
  </AbsoluteFill>
);
