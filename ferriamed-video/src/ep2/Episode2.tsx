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
import ENV from '../../public/ep2/env.json';

/* ---------------- timeline (global seconds, from the dialogue cut in tools/ep2_audio.py) ---------------- */
export const EP2_DURATION = 45;
const T = {
  assess: 6.23, hairline: 7.99, anesth: 14.69, take: 15.93, donor: 16.21, fue: 19.41, implant: 21.53, direction: 24.39, shed: 29.59, weeks: 30.11, grow: 31.95, months: 34.47, differs: 35.87, follow: 37.0,
};
const SH = {
  intro: [0, 4.55], assess: [4.55, 9.85], ask1: [9.85, 12.05], donor: [12.05, 15.5], extract: [15.5, 20.45],
  ask2: [20.45, 21.4], implant: [21.4, 26.0], ask3: [26.0, 28.25], heal: [28.25, 36.75], together: [36.75, 40.1], end: [40.1, 45],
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
const ClinicPair: React.FC<{g: number; pYaw?: number; dYaw?: number; dArm?: [number, number, number]; pen?: boolean; hairline?: number; pSmile?: number}> = ({
  g, pYaw = 0.45, dYaw = 0, dArm = [0.15, 0, 0.35], pen, hairline = 0, pSmile = 0.2,
}) => (
  <ClinicSet>
    <Character
      sit
      headYaw={pYaw + float(g, 0.03, 1.2)}
      headPitch={0.03}
      rArm={[0.75, 0.05, 0.75]}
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

/* ---------- 1 — the question ---------- */
const Intro: React.FC = () => {
  const g = useG('intro');
  const k = prog(g, 0, 4.55, (x) => x);
  return (
    <AbsoluteFill style={{background: '#EFE9E1'}}>
      <Stage mood="bright" keyPos={[-5, 6, 4]}>
        <CameraRig pos={[mix(-0.6, 0.2, k), mix(1.55, 1.45, k), mix(4.6, 3.7, k)]} target={[0.4, 1.0, 0.25]} fov={42} />
        <ClinicPair g={g} pYaw={0.55} dYaw={-0.1} />
      </Stage>
    </AbsoluteFill>
  );
};

/* ---------- 2 — assessment + hairline design ---------- */
const Assess: React.FC = () => {
  const g = useG('assess');
  const [a, b] = SH.assess;
  const draw = prog(g, T.hairline, T.hairline + 2.2, (x) => x);
  const reach = prog(g, T.hairline - 0.6, T.hairline - 0.1, snap) * (1 - prog(g, b - 0.5, b));
  const ring = prog(g, a + 0.2, a + 0.5) * (1 - prog(g, T.hairline - 0.8, T.hairline - 0.4));
  const ringY = PATIENT_HEAD[1] + mix(0.32, -0.04, prog(g, a + 0.3, T.hairline - 0.8, (x) => x));
  const pos = path3(g, [
    [a, [1.25, 1.45, 1.6]],
    [T.hairline - 0.5, [0.95, 1.38, 1.25]],
    [T.hairline - 0.45, [-0.5, 1.45, 1.25]],
    [b, [-0.42, 1.42, 1.1]],
  ]);
  const tgt: V3 = g < T.hairline - 0.45 ? [0.3, 1.18, 0.15] : [0.02, 1.24, 0.1];
  const l = prog(g, T.hairline + 0.3, T.hairline + 0.6, snap) * (1 - prog(g, b - 0.25, b));
  return (
    <AbsoluteFill style={{background: '#EFE9E1'}}>
      <Stage mood="bright" keyPos={[-5, 6, 4]}>
        <CameraRig pos={pos} target={tgt} fov={34} />
        <ClinicPair g={g} pYaw={g < T.hairline - 0.45 ? 0.5 : -0.15} dYaw={-0.15} dArm={[mix(0.15, 1.2, reach), mix(0, -0.35, reach), mix(0.35, 0.9, reach)]} pen hairline={draw} />
        <mesh position={[PATIENT_HEAD[0], ringY, PATIENT_HEAD[2]]} rotation-x={Math.PI / 2} scale={ring}>
          <torusGeometry args={[0.2, 0.005, 8, 64]} />
          <meshBasicMaterial color="#5FD0E2" toneMapped={false} transparent opacity={0.9} />
        </mesh>
        <Label3D text="HAIRLINE DESIGN" position={[-0.2, 1.42, 0.3]} anchor={[-0.06, 1.3, 0.2]} opacity={l} height={0.035} />
      </Stage>
    </AbsoluteFill>
  );
};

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

/* ---------- 3 — donor area (back of the head) ---------- */
const Donor: React.FC = () => {
  const g = useG('donor');
  const [a, b] = SH.donor;
  const yaw = mix(0.3, Math.PI * 0.92, prog(g, a, a + 1.2, snap));
  const d = prog(g, a + 0.9, a + 1.4, snap);
  const l1 = prog(g, T.anesth - 0.1, T.anesth + 0.2, snap);
  return (
    <AbsoluteFill style={{background: BRIGHT}}>
      <HeadModel g={g} yaw={yaw} donor={d} hairline={1}>
        <Label3D text="DONOR AREA" position={[0.45, -0.75, 0.8]} anchor={[0.2, -0.25, 0.6]} opacity={d * (1 - prog(g, b - 0.2, b))} height={0.13} />
        <Label3D text="LOCAL ANESTHESIA" position={[0, 1.15, 0.4]} opacity={l1 * (1 - prog(g, b - 0.2, b))} height={0.11} bg="#2E8A9E" />
      </HeadModel>
    </AbsoluteFill>
  );
};

/* ---------- 4 — FUE extraction, cross-section ---------- */
const DX = [-0.9, -0.3, 0.3, 0.9];
const Extract: React.FC = () => {
  const g = useG('extract');
  const [a, b] = SH.extract;
  const pos = path3(g, [[a, [0.4, 0.6, 6.4]], [T.donor, [0.1, 0.2, 5.6]], [b, [-0.1, 0.1, 5.2]]]);
  const start = (i: number) => T.take + 0.15 + i * 1.15;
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
            const s = a + 0.3 + i * 0.6;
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

/* ---------- patient questions: over the doctor's shoulder onto the patient, small orbit ---------- */
const askShot = (k: 'ask1' | 'ask2' | 'ask3', side: number): React.FC => () => {
  const g = useG(k);
  const [a, b] = SH[k];
  const p = prog(g, a, b, (x) => x);
  const ang = 0.55 * side + mix(-0.12, 0.12, p) * side;
  const r = mix(3.2, 2.8, p);
  return (
    <AbsoluteFill style={{background: '#EFE9E1'}}>
      <Stage mood="bright" keyPos={[-5, 6, 4]}>
        <CameraRig pos={[Math.sin(ang) * r + 0.4, 1.5, Math.cos(ang) * r + 0.25]} target={[0.4, 1.05, 0.25]} fov={42} />
        <ClinicPair g={g} pYaw={0.6} dYaw={-0.2} hairline={k === 'ask1' ? 1 : 1} />
      </Stage>
    </AbsoluteFill>
  );
};
const Ask1 = askShot('ask1', 1);
const Ask2 = askShot('ask2', -0.6);
const Ask3 = askShot('ask3', 0.4);

/* ---------- 7 — healing timeline (illustrative, no promises) ---------- */
const STAGES = [
  {t: 'الأسابيع الأولى', s: 'تساقط طبيعي للشعر المزروع', at: T.weeks},
  {t: 'بعدها', s: 'يبدأ ينمو تدريجياً', at: T.grow},
  {t: 'مع الشهور', s: 'تبان النتيجة', at: T.months},
];
const Heal: React.FC = () => {
  const g = useG('heal');
  const [a, b] = SH.heal;
  const shed = prog(g, T.shed, T.shed + 1.6);
  const regrow = prog(g, T.grow, T.months + 1.4);
  const density = Math.max(0.12, 1 - shed * 0.88) + regrow * 0.88 * (shed >= 1 ? 1 : 0);
  const len = shed < 1 ? 0.22 : mix(0.15, 1, prog(g, T.grow, T.months + 1.6));
  const card = prog(g, a + 0.2, a + 0.6, snap) * (1 - prog(g, b - 0.3, b));
  const note = prog(g, T.differs - 0.1, T.differs + 0.25, snap) * (1 - prog(g, b - 0.3, b));
  return (
    <AbsoluteFill style={{background: BRIGHT}}>
      <HeadModel g={g} yaw={mix(0.45, 0.2, prog(g, a, b))} pitch={0.18} hairLen={len} hairDensity={Math.min(1, density)} cam={[0, 1.6, 6.8]} />
      <div style={{position: 'absolute', left: 70, right: 70, bottom: 150, opacity: card, transform: `translateY(${(1 - card) * 40}px)`}}>
        <div dir="rtl" style={{borderRadius: 30, padding: '26px 30px', background: 'rgba(7,86,106,0.95)', border: '2px solid #C9A45C', boxShadow: '0 20px 50px rgba(7,40,50,0.3)'}}>
          {STAGES.map((s, i) => {
            const on = prog(g, s.at - 0.15, s.at + 0.2, pop);
            return (
              <div key={s.t} style={{display: 'flex', alignItems: 'center', gap: 20, padding: '12px 8px', opacity: 0.3 + 0.7 * Math.min(1, on), borderTop: i ? '1px solid rgba(255,255,255,0.15)' : 'none'}}>
                <div style={{width: 22, height: 22, borderRadius: 11, background: on > 0.5 ? '#C9A45C' : 'rgba(255,255,255,0.25)', transform: `scale(${0.8 + 0.3 * Math.min(1, on)})`}} />
                <div>
                  <div style={{fontFamily: FONT_AR, fontWeight: 800, fontSize: 44, color: '#fff', lineHeight: 1.15}}>{s.t}</div>
                  <div style={{fontFamily: FONT_AR, fontWeight: 500, fontSize: 32, color: '#BFE3EA'}}>{s.s}</div>
                </div>
              </div>
            );
          })}
        </div>
        <div dir="rtl" style={{marginTop: 18, textAlign: 'center', fontFamily: FONT_AR, fontWeight: 700, fontSize: 34, color: C.teal, opacity: note}}>كل حالة تختلف — رسومات توضيحية</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 8 — follow-up together + closing lines ---------- */
const Together: React.FC = () => {
  const g = useG('together');
  const [a, b] = SH.together;
  const k = prog(g, a, b);
  return (
    <AbsoluteFill style={{background: '#EFE9E1'}}>
      <Stage mood="bright" keyPos={[-5, 6, 4]}>
        <CameraRig pos={[mix(1.6, 0.6, k), mix(1.5, 1.4, k), mix(3.6, 3.9, k)]} target={[0.4, 1.0, 0.25]} fov={42} />
        <ClinicPair g={g} pYaw={g < 39.1 ? 0.15 : 0.55} dYaw={g > 39.1 ? -0.1 : 0.4} hairline={1} pSmile={0.8} />
      </Stage>
    </AbsoluteFill>
  );
};

/* ---------- 9 — end card ---------- */
const End: React.FC = () => {
  const g = useG('end');
  const [a] = SH.end;
  const logo = prog(g, a + 0.1, a + 0.9, snap);
  const tag = prog(g, a + 0.6, a + 1.1, snap);
  const cta = prog(g, a + 1.1, a + 1.6, pop);
  const pulse = 1 + Math.sin((g - a) * 6) * 0.025 * Math.min(1, cta);
  return (
    <AbsoluteFill style={{background: BRIGHT, alignItems: 'center'}}>
      <div style={{marginTop: 520, opacity: logo, transform: `translateY(${(1 - logo) * 40}px)`}}>
        <Img src={staticFile('brand/ferriamed-logo.png')} style={{width: 420}} />
      </div>
      <div dir="rtl" style={{marginTop: 60, fontFamily: FONT_AR, fontWeight: 800, fontSize: 64, color: C.charcoal, opacity: tag}}>
        رحلتك تبدأ <span style={{color: C.teal}}>بالفهم</span>
      </div>
      <div dir="rtl" style={{marginTop: 70, padding: '26px 60px', borderRadius: 60, background: `linear-gradient(135deg, #2E8A9E, ${C.teal})`, border: '2px solid #C9A45C', fontFamily: FONT_AR, fontWeight: 800, fontSize: 48, color: '#fff', opacity: Math.min(1, cta), transform: `scale(${(0.7 + 0.3 * cta) * pulse})`, boxShadow: '0 16px 40px rgba(7,86,106,0.35)'}}>
        احجز استشارتك الآن
      </div>
    </AbsoluteFill>
  );
};

const COMP: Record<ShotK, React.FC> = {intro: Intro, assess: Assess, ask1: Ask1, donor: Donor, extract: Extract, ask2: Ask2, implant: Implant, ask3: Ask3, heal: Heal, together: Together, end: End};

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

export const Episode2: React.FC = () => (
  <AbsoluteFill style={{background: '#2A201B'}}>
    {(Object.keys(SH) as ShotK[]).map((k) => {
      const [f, t] = SH[k];
      const Comp = COMP[k];
      return (
        <Sequence key={k} from={Math.round(f * 30)} durationInFrames={Math.round(t * 30) - Math.round(f * 30)} name={k}>
          {k === 'intro' ? <Comp /> : (
            <Punch>
              <Comp />
            </Punch>
          )}
        </Sequence>
      );
    })}
    <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 60%, rgba(20,12,8,0.28) 100%)'}} />
    <Audio src={staticFile('ep2/mix.wav')} />
  </AbsoluteFill>
);
