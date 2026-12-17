import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import * as THREE from 'three';
import {float, mix, pop, prog, snap} from '../anim';
import {Character} from '../three/Character';
import {Label3D} from '../three/Label3D';
import {CameraRig, Stage} from '../three/Stage';
import {C, FONT, FONT_AR, SHOTS, wt} from '../theme';
import {useGlobalTime} from './util';

/* ---------- shared luxury clinic set ---------- */
const GOLD = '#C9A45C';
const WALNUT = '#B48C63';
type V3 = [number, number, number];
const B: React.FC<{p: V3; s: V3; c: string; r?: number; m?: number; e?: string; ei?: number; rot?: V3}> = ({p, s, c, r = 0.6, m = 0, e, ei = 1, rot}) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? '#000'} emissiveIntensity={e ? ei : 0} />
  </mesh>
);
const Cyl: React.FC<{p: V3; r: [number, number]; h: number; c: string; ro?: number; m?: number; e?: string}> = ({p, r, h, c, ro = 0.4, m = 0, e}) => (
  <mesh position={p} castShadow receiveShadow>
    <cylinderGeometry args={[r[0], r[1], h, 32]} />
    <meshStandardMaterial color={c} roughness={ro} metalness={m} emissive={e ?? '#000'} emissiveIntensity={e ? 1 : 0} />
  </mesh>
);
const Plant: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0.3, 0]} r={[0.26, 0.2]} h={0.6} c="#EDE4D8" ro={0.3} />
    <Cyl p={[0, 0.61, 0]} r={[0.27, 0.27]} h={0.02} c={GOLD} m={0.8} ro={0.3} />
    {[[0, 1.2, 0, 0.32], [0.2, 1.0, 0.1, 0.26], [-0.18, 1.05, -0.05, 0.27], [0.05, 1.5, -0.08, 0.24], [-0.1, 0.85, 0.15, 0.22]].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} castShadow>
        <sphereGeometry args={[r, 18, 14]} />
        <meshStandardMaterial color={i % 2 ? '#3F6B4E' : '#4F7D58'} roughness={0.8} />
      </mesh>
    ))}
  </group>
);
const Pendant: React.FC<{p: V3}> = ({p}) => (
  <group position={p}>
    <Cyl p={[0, 0.9, 0]} r={[0.006, 0.006]} h={1.8} c={GOLD} m={0.9} />
    <mesh position={[0, 0, 0]}>
      <sphereGeometry args={[0.2, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={GOLD} metalness={0.9} roughness={0.25} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, -0.02, 0]}>
      <sphereGeometry args={[0.09, 16, 12]} />
      <meshStandardMaterial color="#FFF3DC" emissive="#FFE2B0" emissiveIntensity={2} />
    </mesh>
    <pointLight position={[0, -0.2, 0]} intensity={1.2} distance={4} color="#FFDDB0" />
  </group>
);

/** Treatment chair the character sits in (seat top at y≈0.48). */
const Chair: React.FC<{p: V3}> = ({p}) => (
  <group position={p}>
    <Cyl p={[0, 0.03, 0]} r={[0.32, 0.36]} h={0.06} c="#D9D9D6" m={0.9} ro={0.2} />
    <Cyl p={[0, 0.22, 0]} r={[0.06, 0.06]} h={0.34} c="#D9D9D6" m={0.9} ro={0.2} />
    <B p={[0, 0.4, 0.12]} s={[0.62, 0.12, 0.62]} c="#E8DCCB" r={0.45} />
    <B p={[0, 0.85, -0.22]} s={[0.62, 0.86, 0.12]} c="#E8DCCB" r={0.45} rot={[-0.12, 0, 0]} />
    <B p={[0, 1.36, -0.27]} s={[0.36, 0.18, 0.1]} c="#E8DCCB" r={0.45} rot={[-0.12, 0, 0]} />
    {[1, -1].map((s) => (
      <group key={s}>
        <B p={[0.36 * s, 0.62, 0.08]} s={[0.1, 0.06, 0.55]} c="#E8DCCB" r={0.45} />
        <B p={[0.36 * s, 0.53, -0.1]} s={[0.04, 0.16, 0.04]} c={GOLD} m={0.85} r={0.3} />
      </group>
    ))}
    <B p={[0, 0.47, 0.12]} s={[0.64, 0.015, 0.64]} c={C.teal} r={0.5} />
  </group>
);

export const ClinicSet: React.FC<{chairRot?: number; children?: React.ReactNode}> = ({chairRot = 0, children}) => (
  <group>
    {/* marble floor + inlay */}
    <B p={[0, -0.05, 0]} s={[16, 0.1, 14]} c="#EFE9E1" r={0.18} />
    <mesh position={[0, 0.002, 0.3]} rotation-x={-Math.PI / 2} receiveShadow>
      <ringGeometry args={[1.5, 1.56, 64]} />
      <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.001, 0.3]} rotation-x={-Math.PI / 2} receiveShadow>
      <circleGeometry args={[1.5, 64]} />
      <meshStandardMaterial color="#E5D6C4" roughness={0.5} />
    </mesh>
    {/* back wall: walnut slats centre, teal panels sides, gold trims */}
    <B p={[0, 3, -3.1]} s={[16, 6.4, 0.2]} c="#F4EFE8" r={0.9} />
    {Array.from({length: 23}, (_, i) => (
      <B key={i} p={[-2.2 + i * 0.2, 2.35, -2.95]} s={[0.12, 4.7, 0.1]} c={i % 2 ? WALNUT : '#A57E57'} r={0.55} />
    ))}
    {[-1, 1].map((s) => (
      <group key={s}>
        <B p={[3.7 * s, 2.35, -2.98]} s={[2.8, 4.7, 0.06]} c={C.teal} r={0.6} />
        {[0.9, 2.35, 3.8].map((y) => (
          <B key={y} p={[3.7 * s, y, -2.94]} s={[2.4, 1.2, 0.02]} c="#0A6378" r={0.5} />
        ))}
        <B p={[2.36 * s, 2.35, -2.92]} s={[0.04, 4.7, 0.04]} c={GOLD} m={0.85} r={0.3} />
      </group>
    ))}
    <B p={[0, 4.75, -2.92]} s={[16, 0.06, 0.06]} c={GOLD} m={0.85} r={0.3} />
    <B p={[0, 0.06, -2.92]} s={[16, 0.12, 0.06]} c={GOLD} m={0.85} r={0.3} />
    {/* big display on the slats */}
    <B p={[0, 2.55, -2.86]} s={[3.3, 1.9, 0.08]} c="#141C1F" r={0.3} />
    <B p={[0, 2.55, -2.81]} s={[3.14, 1.74, 0.02]} c="#0B3C48" e="#0D5566" ei={0.9} />
    {/* scan UI on the display: head outline, scan lines and bars */}
    <mesh position={[-0.75, 2.6, -2.79]}>
      <ringGeometry args={[0.42, 0.45, 48]} />
      <meshBasicMaterial color="#7FD3E0" toneMapped={false} />
    </mesh>
    {[0.25, 0.1, -0.05, -0.2].map((y, i) => <B key={y} p={[-0.75, 2.6 + y, -2.785]} s={[0.7 - i * 0.08, 0.012, 0.005]} c="#7FD3E0" e="#7FD3E0" ei={1.2} />)}
    {[0, 1, 2, 3, 4].map((i) => <B key={i} p={[0.25 + i * 0.24, 2.2 + 0.1 + ((i * 3) % 5) * 0.09, -2.785]} s={[0.14, 0.2 + ((i * 3) % 5) * 0.18, 0.005]} c="#D9B871" e="#D9B871" ei={0.9} />)}
    <B p={[0.73, 3.15, -2.785]} s={[1.2, 0.03, 0.005]} c="#FFFFFF" e="#FFFFFF" ei={0.8} />
    <B p={[0.55, 3.03, -2.785]} s={[0.84, 0.02, 0.005]} c="#BFE3EA" e="#BFE3EA" ei={0.8} />
    {/* tall window wall on the left */}
    <B p={[-6.2, 3, 0]} s={[0.2, 6.4, 14]} c="#F1EBE3" r={0.9} />
    <B p={[-6.08, 2.6, -0.6]} s={[0.04, 4.4, 2.6]} c="#FFF6E6" e="#FFF1D6" ei={1.4} />
    {[-1.9, -0.6, 0.7].map((z) => <B key={z} p={[-6.04, 2.6, z]} s={[0.06, 4.4, 0.06]} c={GOLD} m={0.85} r={0.3} />)}
    <B p={[-5.95, 2.6, 1.15]} s={[0.08, 4.8, 0.7]} c="#EADFD2" r={0.95} />
    <B p={[-5.95, 2.6, -2.35]} s={[0.08, 4.8, 0.7]} c="#EADFD2" r={0.95} />
    {/* right wall + reception counter */}
    <B p={[6.2, 3, 0]} s={[0.2, 6.4, 14]} c="#F1EBE3" r={0.9} />
    <group position={[3.9, 0, -1.6]}>
      <B p={[0, 0.5, 0]} s={[2.6, 1.0, 0.8]} c="#F7F3EE" r={0.35} />
      {Array.from({length: 12}, (_, i) => <B key={i} p={[-1.1 + i * 0.2, 0.5, 0.41]} s={[0.1, 0.9, 0.02]} c="#E6DCCF" r={0.4} />)}
      <B p={[0, 1.03, 0]} s={[2.75, 0.06, 0.95]} c="#E9E4DE" r={0.12} />
      <B p={[0, 0.96, 0.47]} s={[2.75, 0.03, 0.02]} c={GOLD} m={0.85} r={0.3} />
      <B p={[0.6, 1.2, -0.1]} s={[0.5, 0.32, 0.03]} c="#1B2528" r={0.3} rot={[-0.2, 0, 0]} />
    </group>
    <Plant p={[-4.6, 0, -2.3]} s={1.15} />
    <Plant p={[5.4, 0, -2.3]} s={1.0} />
    <Plant p={[-2.6, 0, -2.5]} s={0.7} />
    {/* ceiling coves + pendants */}
    <B p={[0, 6.1, 0]} s={[16, 0.1, 14]} c="#F6F1EA" r={0.9} />
    {[-2.2, 0, 2.2].map((x) => <B key={x} p={[x, 6.03, -0.5]} s={[1.6, 0.03, 4]} c="#FFFFFF" e="#FFF4E2" ei={1.1} />)}
    <Pendant p={[-1.4, 3.6, 0.6]} />
    <Pendant p={[1.4, 3.6, 0.6]} />
    {/* swivel chair + whoever sits in it turn together */}
    <group position={[0, 0, 0.1]} rotation-y={chairRot}>
      <Chair p={[0, 0, 0]} />
      {children}
    </group>
  </group>
);

/* ---------- scalp scan dots (head centre of the seated character) ---------- */
const HEAD: V3 = [0, 1.16, 0.1 + 0.0];
const onScalp = (th: number, ph: number, lift = 1.02): V3 => [
  HEAD[0] + Math.sin(th) * Math.sin(ph) * 0.132 * 0.93 * lift,
  HEAD[1] + Math.cos(th) * 0.132 * 1.1 * lift,
  HEAD[2] + Math.sin(th) * Math.cos(ph) * 0.132 * lift,
];
const ZONES = [
  {name: 'HAIRLINE PATTERN', th: 0.55, ph: 0.0, w: 70, lp: [0.38, 1.55, 0.45] as V3},
  {name: 'HAIR DENSITY', th: 0.2, ph: 0, w: 71, lp: [-0.4, 1.6, 0.0] as V3},
  {name: 'FOLLICLE CONDITION', th: 0.6, ph: 1.4, w: 72, lp: [0.45, 1.36, -0.1] as V3},
];

const Seated: React.FC<{g: number; look?: number; smile?: number}> = ({g, look = 0, smile = 0.15}) => (
  <Character
    position={[0, 0, 0]}
    sit
    headYaw={look + float(g, 0.04, 1.1)}
    headPitch={0.04}
    rArm={[0.75, 0.05, 0.75]}
    lArm={[0.75, 0.05, 0.75]}
    smile={smile}
    blink={(g * 10) % 31 < 1.2 ? 1 : 0}
  />
);

/* ---------- 08 — diagnosis in the clinic ---------- */
export const ClinicDiagnosis: React.FC = () => {
  const g = useGlobalTime('diag');
  const {from, to} = SHOTS.diag;
  const k = prog(g, from, to, (x) => x * x * (3 - 2 * x));
  const orbit = mix(-0.75, 0.35, k);
  const rad = mix(7.2, 3.7, k);
  const pos: V3 = [Math.sin(orbit) * rad, mix(2.9, 1.75, k), 0.1 + Math.cos(orbit) * rad];
  const tgt: V3 = [0, mix(1.9, 1.15, k), 0.1];
  const dots = useMemo(() => {
    const out: V3[] = [];
    for (let i = 0; i < 200; i++) {
      const th = Math.acos(1 - (i / 200) * 0.5);
      const ph = i * 2.39996;
      if (Math.cos(ph) > 0.2 && th > 0.62) continue;
      out.push(onScalp(th, ph, 1.015));
    }
    return out;
  }, []);
  const map = prog(g, from + 0.5, from + 1.3, snap);
  const ringY = HEAD[1] + mix(0.5, -0.05, prog(g, from + 0.2, from + 1.4, snap));
  const ringOn = prog(g, from + 0.1, from + 0.4) * (1 - prog(g, from + 1.5, from + 1.9));
  const fade = 1 - prog(g, to - 0.25, to);
  return (
    <AbsoluteFill style={{background: '#EFE9E1'}}>
      <Stage mood="bright" keyPos={[-5, 6, 4]}>
        <CameraRig pos={pos} target={tgt} fov={32} />
        <ClinicSet>
          <Seated g={g} />
        </ClinicSet>
        <group>
          {dots.map((d, i) => (
            <mesh key={i} position={d} scale={map * (0.7 + 0.3 * Math.sin(g * 4 + i))}>
              <sphereGeometry args={[0.0055, 8, 8]} />
              <meshBasicMaterial color="#3FB6CC" toneMapped={false} />
            </mesh>
          ))}
          <mesh position={[HEAD[0], ringY, HEAD[2]]} rotation-x={Math.PI / 2} scale={ringOn}>
            <torusGeometry args={[0.2, 0.006, 8, 64]} />
            <meshBasicMaterial color="#5FD0E2" toneMapped={false} transparent opacity={0.9} />
          </mesh>
          {ZONES.map((z, i) => {
            const p = prog(g, wt(z.w) - 0.1, wt(z.w) + 0.2, snap) * fade;
            return (
              <group key={z.name}>
                <mesh position={onScalp(z.th, z.ph, 1.03)} scale={(1 + Math.sin(g * 6 + i) * 0.12) * p}>
                  <ringGeometry args={[0.018, 0.026, 32]} />
                  <meshBasicMaterial color={C.tealLight} side={THREE.DoubleSide} toneMapped={false} />
                </mesh>
                <Label3D text={z.name} position={z.lp} anchor={onScalp(z.th, z.ph, 1.05)} opacity={p} height={0.07} />
              </group>
            );
          })}
        </group>
      </Stage>
      <div dir="rtl" style={{position: 'absolute', bottom: 95, width: '100%', textAlign: 'center', fontFamily: FONT_AR, fontSize: 28, color: C.charcoal, opacity: 0.75 * map * fade}}>
        رسومات توضيحية — ليست بيانات مريض
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 09 — the FerriaMed plan on the clinic display ---------- */
const STEPS = [
  {t: 'استشارة', en: 'CONSULTATION', w: 80},
  {t: 'تقييم', en: 'ASSESSMENT', w: 81},
  {t: 'خطة علاج', en: 'TREATMENT PLAN', w: 84},
  {t: 'متابعة', en: 'FOLLOW-UP', w: 85},
];
const Icon: React.FC<{i: number; c: string}> = ({i, c}) => {
  const s = {fill: 'none', stroke: c, strokeWidth: 3.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  return (
    <svg width={46} height={46} viewBox="0 0 48 48">
      {i === 0 && <path d="M8 12h32v20H20l-8 7v-7H8z" {...s} />}
      {i === 1 && (<><circle cx="21" cy="21" r="11" {...s} /><path d="M29 29l10 10" {...s} /></>)}
      {i === 2 && (<><rect x="11" y="8" width="26" height="33" rx="3" {...s} /><path d="M17 18h14M17 25h14M17 32h8" {...s} /></>)}
      {i === 3 && (<><path d="M38 24a14 14 0 1 1-5-10.7" {...s} /><path d="M34 7v7h-7" {...s} /></>)}
    </svg>
  );
};

export const ClinicPlan: React.FC = () => {
  const g = useGlobalTime('journey');
  const {from, to} = SHOTS.journey;
  const k = prog(g, from, to, (x) => x);
  // over-the-shoulder: character seated, facing the big display
  const pos: V3 = [mix(2.4, 2.1, k), mix(1.65, 1.6, k), mix(3.4, 3.0, k)];
  // the chair turns from the camera to face the big display
  const swivel = Math.PI * 0.78 * prog(g, from + 0.05, from + 1.0, snap);
  const panel = prog(g, from + 0.7, from + 1.1, snap) * (1 - prog(g, to - 0.3, to));
  return (
    <AbsoluteFill style={{background: '#EFE9E1'}}>
      <Stage mood="bright" keyPos={[-5, 6, 4]}>
        <CameraRig pos={pos} target={[-0.35, 1.25, -1.0]} fov={48} />
        <ClinicSet chairRot={swivel}>
          <Character
          position={[0, 0, 0]}
          sit
          headYaw={mix(0.5, 0, prog(g, from + 0.1, from + 1.0)) * (1 - prog(g, to, to + 1)) + float(g, 0.05, 1.1)}
          headPitch={-0.12}
          rArm={[0.75, 0.05, 0.75]}
          lArm={[0.75, 0.05, 0.75]}
          />
        </ClinicSet>
      </Stage>
      {/* the plan, crisp HTML on a glass card */}
      <div style={{position: 'absolute', top: 150, left: 90, right: 90, opacity: panel, transform: `translateY(${(1 - panel) * 30}px) scale(${0.96 + 0.04 * panel})`}}>
        <div style={{borderRadius: 34, padding: '34px 40px 40px', background: 'rgba(7,86,106,0.95)', border: `2px solid ${GOLD}`, boxShadow: '0 24px 60px rgba(7,40,50,0.35)'}}>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 26}}>
            <Img src={staticFile('brand/ferriamed-logo.png')} style={{height: 70, filter: 'brightness(0) invert(1)'}} />
            <div dir="rtl" style={{fontFamily: FONT_AR, fontWeight: 800, fontSize: 46, color: '#fff'}}>خطتك معنا</div>
          </div>
          {STEPS.map((s, i) => {
            const on = prog(g, wt(s.w) - 0.15, wt(s.w) + 0.15, pop);
            return (
              <div key={s.en} dir="rtl" style={{display: 'flex', alignItems: 'center', gap: 22, padding: '16px 22px', marginTop: i ? 14 : 0, borderRadius: 22, background: on > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.05)', opacity: 0.25 + 0.75 * Math.min(1, on), transform: `translateX(${(1 - Math.min(1, on)) * -30}px)`}}>
                <div style={{width: 74, height: 74, borderRadius: 37, background: on > 0.5 ? GOLD : 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.85 + 0.15 * on})`}}>
                  <Icon i={i} c="#fff" />
                </div>
                <div style={{flex: 1}}>
                  <div style={{fontFamily: FONT_AR, fontWeight: 700, fontSize: 48, color: '#fff', lineHeight: 1.1}}>{s.t}</div>
                  <div style={{fontFamily: FONT, fontWeight: 500, fontSize: 20, letterSpacing: 4, color: '#BFE3EA', marginTop: 4}} dir="ltr">{s.en}</div>
                </div>
                <div style={{fontFamily: FONT, fontWeight: 600, fontSize: 30, color: GOLD}}>{`0${i + 1}`}</div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
