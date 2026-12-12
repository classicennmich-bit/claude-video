import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import * as THREE from 'three';
import {float, mix, path3, pop, prog, snap} from '../anim';
import {DHTMolecule, Follicle} from '../three/Anatomy';
import {Character, Head} from '../three/Character';
import {Room} from '../three/Room';
import {Label3D} from '../three/Label3D';
import {CameraRig, ShadowFloor, Stage} from '../three/Stage';
import {C, FONT, FONT_AR, SHOTS, wt} from '../theme';
import {useGlobalTime} from './util';

const BRIGHT_BG = `radial-gradient(circle at 50% 45%, #F4E6DA 0%, ${C.beige} 40%, ${C.champagne} 100%)`;

/* ---------- clinic backdrop for the diagnosis ---------- */
const Box: React.FC<{p: [number, number, number]; s: [number, number, number]; c: string; e?: string; r?: number}> = ({p, s, c, e, r = 0.6}) => (
  <mesh position={p} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={r} emissive={e ?? '#000'} emissiveIntensity={e ? 0.9 : 0} />
  </mesh>
);
const Clinic: React.FC<{y: number}> = ({y}) => (
  <group position-y={y}>
    {/* floor + walls */}
    <Box p={[0, -0.05, 0]} s={[16, 0.1, 14]} c="#EDE6DE" r={0.35} />
    <Box p={[0, 3.5, -4.2]} s={[16, 7.2, 0.2]} c="#F6F2EC" r={0.9} />
    <Box p={[-6.2, 3.5, 0]} s={[0.2, 7.2, 14]} c="#F1ECE5" r={0.9} />
    <Box p={[6.2, 3.5, 0]} s={[0.2, 7.2, 14]} c="#F1ECE5" r={0.9} />
    {/* teal wall band + skirting */}
    <Box p={[0, 1.0, -4.08]} s={[16, 2.0, 0.04]} c={C.teal} r={0.7} />
    <Box p={[0, 2.03, -4.06]} s={[16, 0.05, 0.05]} c="#C9A45C" r={0.3} />
    {/* wall screens with scalp scans */}
    {[-3.2, 3.2].map((x) => (
      <group key={x} position={[x, 3.6, -4.05]}>
        <Box p={[0, 0, 0]} s={[2.4, 1.5, 0.08]} c="#1C2B30" />
        <Box p={[0, 0, 0.05]} s={[2.2, 1.3, 0.02]} c="#0E3B47" e="#0B5C70" />
        {[0, 1, 2, 3].map((i) => (
          <Box key={i} p={[-0.7 + i * 0.45, -0.35 + 0.12 * ((i * 7) % 5), 0.08]} s={[0.22, 0.3 + 0.18 * ((i * 7) % 5), 0.01]} c="#7FD3E0" e="#7FD3E0" />
        ))}
      </group>
    ))}
    {/* red-cross-free medical sign: teal plus */}
    <group position={[0, 5.6, -4.05]}>
      <Box p={[0, 0, 0]} s={[0.9, 0.28, 0.06]} c={C.tealLight} e={C.tealLight} />
      <Box p={[0, 0, 0]} s={[0.28, 0.9, 0.06]} c={C.tealLight} e={C.tealLight} />
    </group>
    {/* exam bed */}
    <group position={[-3.6, 0, -2.6]}>
      <Box p={[0, 0.85, 0]} s={[3.0, 0.22, 1.0]} c="#E9F1F2" r={0.5} />
      <Box p={[-1.3, 1.15, 0]} s={[0.5, 0.4, 0.9]} c="#FFFFFF" r={0.5} />
      <Box p={[0, 0.42, 0]} s={[0.25, 0.8, 0.25]} c="#B8C2C4" r={0.3} />
      <Box p={[0, 0.05, 0]} s={[1.6, 0.1, 0.7]} c="#B8C2C4" r={0.3} />
    </group>
    {/* cabinet + lamp */}
    <group position={[3.8, 0, -3.3]}>
      <Box p={[0, 0.9, 0]} s={[2.4, 1.8, 0.9]} c="#FFFFFF" r={0.5} />
      {[-0.6, 0, 0.6].map((x) => <Box key={x} p={[x, 1.2, 0.46]} s={[0.04, 0.4, 0.02]} c="#C9A45C" r={0.3} />)}
      <Box p={[0, 1.83, 0]} s={[2.5, 0.06, 1.0]} c="#E5CBB5" r={0.3} />
    </group>
    {/* ceiling light panels */}
    {[-2.5, 2.5].map((x) => <Box key={x} p={[x, 7.0, -1]} s={[2.2, 0.05, 1.0]} c="#FFFFFF" e="#FFF6E8" />)}
  </group>
);

/* ---------- 08 — diagnosis: scalp map ---------- */
const S = 2.4;
const HEAD_Y = 0.2;
const K = S / 7;
const BODY_Y = HEAD_Y - 1.66 * S;
const onScalp = (theta: number, phi: number, lift = 1.02): [number, number, number] => [
  Math.sin(theta) * Math.sin(phi) * 0.132 * 0.93 * S * lift,
  Math.cos(theta) * 0.132 * 1.1 * S * lift + HEAD_Y,
  Math.sin(theta) * Math.cos(phi) * 0.132 * S * lift,
];
const ZONES = [
  {name: 'HAIRLINE PATTERN', th: 0.55, ph: 0.0, w: 70, lp: [0.55 * K, 1.75 * K + 0.25, 1.5 * K] as [number, number, number]},
  {name: 'HAIR DENSITY', th: 0.2, ph: 0, w: 71, lp: [-0.8 * K - 0.2, 1.7 * K + 0.35, -0.3 * K] as [number, number, number]},
  {name: 'FOLLICLE CONDITION', th: 0.6, ph: 1.4, w: 72, lp: [1.05 * K + 0.25, 1.3 * K, 0.3 * K] as [number, number, number]},
];

const Bar: React.FC<{label: string; v: number; p: number}> = ({label, v, p}) => (
  <div style={{marginBottom: 20, opacity: p}}>
    <div style={{fontFamily: FONT, fontSize: 24, letterSpacing: 3, color: C.charcoal, fontWeight: 500}}>{label}</div>
    <div style={{height: 10, borderRadius: 5, background: 'rgba(36,35,35,0.12)', marginTop: 8}}>
      <div style={{height: 10, borderRadius: 5, width: `${v * p * 100}%`, background: C.teal}} />
    </div>
  </div>
);

export const Diagnosis: React.FC = () => {
  const g = useGlobalTime('diag');
  const {from, to} = SHOTS.diag;
  const lt = g - from;
  const orbit = -0.5 + lt * 0.22;
  const k = prog(g, from, to, (x) => x * x * (3 - 2 * x));
  const rad = mix(10.5, 9.6, k);
  const pos: [number, number, number] = [Math.sin(orbit) * rad, mix(-0.2, 2.2, k), Math.cos(orbit) * rad];
  const tgt: [number, number, number] = [0, mix(-1.7, -1.2, k), 0];
  const dots = useMemo(() => {
    const out: {p: [number, number, number]; d: number}[] = [];
    for (let i = 0; i < 260; i++) {
      const th = Math.acos(1 - (i / 260) * 0.5);
      const ph = i * 2.39996;
      const crown = Math.exp(-((th - 0.15) ** 2) / 0.05);
      const front = Math.exp(-((th - 0.75) ** 2) / 0.03) * Math.max(0, Math.cos(ph));
      if (Math.cos(ph) > 0.2 && th > 0.62) continue;
      out.push({p: onScalp(th, ph, 1.012), d: 1 - 0.75 * Math.max(crown, front)});
    }
    return out;
  }, []);
  const map = prog(g, from + 0.2, from + 1.0, snap);
  const cards = prog(g, wt(71), wt(71) + 0.4, snap) * (1 - prog(g, to - 0.25, to));
  return (
    <AbsoluteFill style={{background: BRIGHT_BG}}>
      <Stage mood="bright">
        <CameraRig pos={pos} target={tgt} fov={30} />
        <group position-y={float(g, 0.04, 0.9)}>
          <Clinic y={BODY_Y} />
          <group position-y={BODY_Y} scale={S}>
            <Character smile={0.2} blink={lt > 1.4 && lt < 1.52 ? 1 : 0} />
          </group>
          {dots.map((d, i) => (
            <mesh key={i} position={d.p} scale={map * (0.6 + 0.4 * d.d)}>
              <sphereGeometry args={[0.022 * K * 1.3, 8, 8]} />
              <meshBasicMaterial color={C.tealLight} toneMapped={false} />
            </mesh>
          ))}
          {ZONES.map((z, i) => {
            const p = prog(g, wt(z.w) - 0.1, wt(z.w) + 0.2, snap) * (1 - prog(g, to - 0.25, to));
            return (
              <group key={z.name}>
                <mesh position={onScalp(z.th, z.ph)} scale={(1 + Math.sin(g * 6 + i) * 0.12) * p}>
                  <ringGeometry args={[0.14 * K, 0.18 * K, 32]} />
                  <meshBasicMaterial color={C.tealLight} side={THREE.DoubleSide} toneMapped={false} />
                </mesh>
                <Label3D text={z.name} position={z.lp} anchor={onScalp(z.th, z.ph, 1.05)} opacity={p} height={0.14} />
              </group>
            );
          })}
        </group>
      </Stage>
      <div dir="rtl" style={{position: 'absolute', bottom: 95, width: '100%', textAlign: 'center', fontFamily: FONT_AR, fontSize: 28, color: C.charcoal, opacity: 0.7 * cards}}>
        رسومات توضيحية — ليست بيانات مريض
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 09 — the FerriaMed journey ---------- */
const STEPS = [
  {t: 'استشارة', w: 80},
  {t: 'تقييم', w: 81},
  {t: 'خطة علاج', w: 84},
  {t: 'متابعة', w: 85},
];
const XS = [-2.4, -0.8, 0.8, 2.4];
const zOf = (x: number) => -Math.cos((x / 2.4) * 0.9) * 0.6 + 0.6;

export const Journey: React.FC = () => {
  const g = useGlobalTime('journey');
  const {from, to} = SHOTS.journey;
  const walkP = prog(g, wt(78) - 0.3, to, (x) => x);
  const cx = mix(-3.0, 2.5, walkP);
  const moving = walkP > 0 && walkP < 1;
  const curve = useMemo(() => new THREE.CatmullRomCurve3(XS.map((x) => new THREE.Vector3(x, 0.12, zOf(x)))), []);
  const lineGeo = useMemo(() => new THREE.TubeGeometry(curve, 160, 0.025, 8, false), [curve]);
  lineGeo.setDrawRange(0, Math.floor(lineGeo.index!.count * prog(g, wt(79), to, (x) => x)));
  const fx = Math.max(-2.2, Math.min(2.2, cx));
  const logo = prog(g, wt(76) - 0.15, wt(76) + 0.3, pop);
  const wipe = prog(g, to - 0.35, to, snap);
  return (
    <AbsoluteFill style={{background: BRIGHT_BG}}>
      <Stage mood="bright" keyPos={[-3, 7, 6]}>
        <CameraRig pos={[fx - 1.1, 2.3, 7.4]} target={[fx + 0.35, 1.45, 0.3]} fov={34} />
        <mesh position={[0, -0.1, 0.3]} receiveShadow castShadow>
          <boxGeometry args={[6.6, 0.2, 2.0]} />
          <meshStandardMaterial color={C.beige} roughness={0.9} />
        </mesh>
        <mesh geometry={lineGeo}>
          <meshBasicMaterial color={C.tealLight} toneMapped={false} />
        </mesh>
        {XS.map((x, i) => {
          const on = prog(g, wt(STEPS[i].w) - 0.1, wt(STEPS[i].w) + 0.2, pop);
          return (
            <group key={i} position={[x, 0, zOf(x)]}>
              <mesh position-y={0.05} castShadow receiveShadow>
                <cylinderGeometry args={[0.32, 0.36, 0.1, 48]} />
                <meshStandardMaterial color={on > 0.5 ? C.teal : C.white} roughness={0.5} emissive={C.teal} emissiveIntensity={on * 0.3} />
              </mesh>
              <mesh position-y={0.11} rotation-x={-Math.PI / 2}>
                <ringGeometry args={[0.36, 0.36 + 0.1 * on, 48]} />
                <meshBasicMaterial color={C.tealLight} transparent opacity={on * 0.8} toneMapped={false} />
              </mesh>
              <Label3D text={STEPS[i].t} font={FONT_AR} weight={800} position={[0, 2.1 + 0.1 * (1 - on), 0]} anchor={[0, 0.14, 0]} opacity={on} height={0.2} />
            </group>
          );
        })}
        <Character
          position={[cx, moving ? Math.abs(Math.sin(g * 8)) * 0.025 : 0, zOf(fx) + 0.25]}
          rotation-y={Math.PI / 2 - 0.3}
          walk={g * 8}
          stride={moving ? 0.35 : 0}
          rArm={[moving ? Math.sin(g * 8 + Math.PI) * 0.35 : 0, 0, 0.25]}
          lArm={[moving ? Math.sin(g * 8) * 0.35 : 0, 0, 0.25]}
          headYaw={-0.35}
          smile={0.4 + 0.4 * walkP}
        />
        <ShadowFloor y={-0.21} opacity={0.15} />
      </Stage>
      <div style={{position: 'absolute', top: 360, width: '100%', display: 'flex', justifyContent: 'center', opacity: Math.min(1, logo * 1.4) * (1 - wipe)}}>
        <div style={{transform: `scale(${0.5 + 0.5 * logo})`, background: `linear-gradient(160deg, ${C.beige}, ${C.champagne})`, borderRadius: 28, padding: '26px 34px', boxShadow: '0 14px 40px rgba(36,35,35,0.2)'}}>
          <Img src={staticFile('brand/ferriamed-logo.png')} style={{width: 200, display: 'block'}} />
        </div>
      </div>
      <AbsoluteFill style={{background: C.teal, clipPath: `circle(${wipe * 140}% at 50% 55%)`}} />
    </AbsoluteFill>
  );
};

/* ---------- 10 — brand reveal + CTA ---------- */
const TAG = [87, 88, 89, 90];
const ChatIcon: React.FC = () => (
  <svg width={52} height={52} viewBox="0 0 52 52">
    <path d="M26 6C14.4 6 5 14.3 5 24.6c0 5.6 2.8 10.6 7.2 14L10.5 47l9-4.6c2 .5 4.2.8 6.5.8 11.6 0 21-8.3 21-18.6S37.6 6 26 6z" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinejoin="round" />
    <circle cx={17} cy={25} r={2.6} fill="#fff" />
    <circle cx={26} cy={25} r={2.6} fill="#fff" />
    <circle cx={35} cy={25} r={2.6} fill="#fff" />
  </svg>
);

export const Reveal: React.FC = () => {
  const g = useGlobalTime('reveal');
  const {from} = SHOTS.reveal;
  const open = prog(g, from, from + 0.45, snap);
  const logo = prog(g, from + 0.35, from + 1.25, snap);
  const shine = prog(g, from + 1.2, from + 2.1);
  const charIn = prog(g, from + 0.2, from + 1.0, snap);
  const cta = prog(g, wt(90) + 0.6, wt(90) + 1.0, pop);
  const pulse = cta >= 1 ? 1 + Math.max(0, Math.sin((g - wt(90) - 1.0) * 5)) * 0.035 : 1;
  const wave = prog(g, wt(90) + 0.3, wt(90) + 0.8, snap);
  return (
    <AbsoluteFill style={{background: C.teal}}>
      <AbsoluteFill style={{clipPath: `circle(${open * 140}% at 50% 45%)`}}>
        {/* the luxe bedroom, softly out of focus, behind the brand */}
        <AbsoluteFill style={{filter: 'blur(16px) saturate(0.9)', transform: 'scale(1.08)'}}>
          <Stage mood="room" keyPos={[-7, 4.2, 0.4]}>
            <CameraRig pos={[mix(-0.2, 0.1, prog(g, from, from + 5, (x) => x)), 1.6, 3.2]} target={[-0.6, 1.3, -1.6]} fov={44} />
            <Room />
          </Stage>
        </AbsoluteFill>
        <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(243,230,218,0.86) 0%, rgba(229,203,181,0.72) 55%, rgba(201,164,135,0.55) 100%)`}} />
        {/* the same man, smiling, closes the story */}
        <AbsoluteFill style={{transform: `translateY(${(1 - charIn) * 220}px)`, opacity: charIn}}>
          <Stage mood="bright" keyPos={[-3, 6, 6]}>
            <CameraRig pos={[0, 1.1, 5.4]} target={[0, 1.55, 0]} fov={34} />
            <Character position={[0, -0.95, 0]} rotation-y={-0.12} smile={0.9} headYaw={0.05} headPitch={-0.04} rArm={[1.1 * wave, -0.9 * wave + Math.sin(g * 9) * 0.1 * wave, 0.5 * wave + 0.15]} blink={g > from + 2.6 && g < from + 2.72 ? 1 : 0} />
          </Stage>
        </AbsoluteFill>
        {/* logo reveal with a soft gold shine */}
        <div style={{position: 'absolute', top: 170, width: '100%', display: 'flex', justifyContent: 'center'}}>
          <div style={{position: 'relative', clipPath: `inset(${(1 - logo) * 100}% 0 0 0)`, transform: `translateY(${(1 - logo) * 50}px) scale(${0.94 + 0.06 * logo})`, filter: 'drop-shadow(0 12px 30px rgba(36,35,35,0.25))'}}>
            <Img src={staticFile('brand/ferriamed-logo.png')} style={{width: 400, display: 'block'}} />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                WebkitMaskImage: `url(${staticFile('brand/ferriamed-logo.png')})`,
                WebkitMaskSize: '100% 100%',
                background: `linear-gradient(110deg, transparent ${shine * 140 - 40}%, rgba(255,236,190,0.95) ${shine * 140 - 25}%, transparent ${shine * 140 - 10}%)`,
              }}
            />
          </div>
        </div>
        <div dir="rtl" style={{position: 'absolute', top: 760, width: '100%', textAlign: 'center', fontFamily: FONT_AR, fontSize: 66, color: C.charcoal}}>
          {['رحلة', 'شعرك', 'تبدأ', 'بالفهم'].map((w, i) => {
            const p = prog(g, wt(TAG[i]) - 0.05, wt(TAG[i]) + 0.2, pop);
            const key = i === 3;
            return (
              <span key={w} style={{display: 'inline-block', margin: '0 8px', color: key ? C.teal : C.charcoal, fontWeight: key ? 800 : 700, opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * 30}px)`}}>
                {w}
              </span>
            );
          })}
        </div>
        {/* CTA */}
        <div style={{position: 'absolute', bottom: 150, width: '100%', display: 'flex', justifyContent: 'center', opacity: Math.min(1, cta * 1.3), transform: `translateY(${(1 - cta) * 60}px) scale(${(0.7 + 0.3 * cta) * pulse})`}}>
          <div dir="rtl" style={{display: 'flex', alignItems: 'center', gap: 22, fontFamily: FONT_AR, background: `linear-gradient(135deg, ${C.tealLight}, ${C.teal})`, color: C.white, fontSize: 54, fontWeight: 800, padding: '30px 64px 24px', borderRadius: 80, boxShadow: '0 18px 44px rgba(7,86,106,0.45), inset 0 2px 0 rgba(255,255,255,0.25)', border: '2px solid rgba(201,164,92,0.8)'}}>
            <ChatIcon />
            احجز استشارتك الآن
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
