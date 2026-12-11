import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import * as THREE from 'three';
import {float, mix, path3, pop, prog, snap} from '../anim';
import {DHTMolecule, Follicle} from '../three/Anatomy';
import {Character, Head} from '../three/Character';
import {Label3D} from '../three/Label3D';
import {CameraRig, ShadowFloor, Stage} from '../three/Stage';
import {C, FONT, FONT_AR, SHOTS, wt} from '../theme';
import {useGlobalTime} from './util';

const BRIGHT_BG = `radial-gradient(circle at 50% 45%, #F4E6DA 0%, ${C.beige} 40%, ${C.champagne} 100%)`;

/* ---------- 08 — diagnosis: scalp map ---------- */
const S = 7;
const HEAD_Y = 0.2;
const onScalp = (theta: number, phi: number, lift = 1.02): [number, number, number] => [
  Math.sin(theta) * Math.sin(phi) * 0.132 * 0.93 * S * lift,
  Math.cos(theta) * 0.132 * 1.1 * S * lift + HEAD_Y,
  Math.sin(theta) * Math.cos(phi) * 0.132 * S * lift,
];
const ZONES = [
  {name: 'HAIRLINE PATTERN', th: 0.8, ph: 0.0, w: 70, lp: [0.55, 1.75, 1.5] as [number, number, number]},
  {name: 'HAIR DENSITY', th: 0.2, ph: 0, w: 71, lp: [-0.8, 1.7, -0.3] as [number, number, number]},
  {name: 'FOLLICLE CONDITION', th: 0.85, ph: 1.4, w: 72, lp: [1.05, 1.3, 0.3] as [number, number, number]},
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
  const orbit = -0.9 + lt * 0.35;
  const pos: [number, number, number] = [Math.sin(orbit) * 4.4, mix(11, 9.6, prog(g, from, to)), Math.cos(orbit) * 4.4];
  const dots = useMemo(() => {
    const out: {p: [number, number, number]; d: number}[] = [];
    for (let i = 0; i < 260; i++) {
      const th = Math.acos(1 - (i / 260) * 0.9);
      const ph = i * 2.39996;
      const crown = Math.exp(-((th - 0.15) ** 2) / 0.05);
      const front = Math.exp(-((th - 0.75) ** 2) / 0.03) * Math.max(0, Math.cos(ph));
      out.push({p: onScalp(th, ph, 1.012), d: 1 - 0.75 * Math.max(crown, front)});
    }
    return out;
  }, []);
  const map = prog(g, from + 0.2, from + 1.0, snap);
  const cards = prog(g, wt(71), wt(71) + 0.4, snap) * (1 - prog(g, to - 0.25, to));
  return (
    <AbsoluteFill style={{background: BRIGHT_BG}}>
      <Stage mood="bright">
        <CameraRig pos={pos} target={[0, 0.1, 0]} fov={30} />
        <group position-y={float(g, 0.04, 0.9)}>
          <group position-y={HEAD_Y} scale={S}>
            <Head />
          </group>
          {dots.map((d, i) => (
            <mesh key={i} position={d.p} scale={map * (0.6 + 0.4 * d.d)}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshBasicMaterial color={d.d > 0.6 ? C.teal : '#E0A23A'} toneMapped={false} />
            </mesh>
          ))}
          {ZONES.map((z, i) => {
            const p = prog(g, wt(z.w) - 0.1, wt(z.w) + 0.2, snap) * (1 - prog(g, to - 0.25, to));
            return (
              <group key={z.name}>
                <mesh position={onScalp(z.th, z.ph)} scale={(1 + Math.sin(g * 6 + i) * 0.12) * p}>
                  <ringGeometry args={[0.14, 0.18, 32]} />
                  <meshBasicMaterial color={C.tealLight} side={THREE.DoubleSide} toneMapped={false} />
                </mesh>
                <Label3D text={z.name} position={z.lp} anchor={onScalp(z.th, z.ph, 1.05)} opacity={p} height={0.15} />
              </group>
            );
          })}
        </group>
      </Stage>
      <div style={{position: 'absolute', left: 90, right: 90, bottom: 150, padding: 34, borderRadius: 28, background: 'rgba(255,255,255,0.5)', opacity: cards, transform: `translateY(${(1 - cards) * 40}px)`}}>
        <Bar label="HAIR DENSITY" v={0.58} p={prog(g, wt(71) + 0.1, wt(73), snap)} />
        <Bar label="FOLLICLE CONDITION" v={0.46} p={prog(g, wt(72), wt(74), snap)} />
        <Bar label="HAIRLINE PATTERN" v={0.7} p={prog(g, wt(73), wt(74) + 0.3, snap)} />
      </div>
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

/* ---------- 10 — brand reveal ---------- */
const TAG = [87, 88, 89, 90];
export const Reveal: React.FC = () => {
  const g = useGlobalTime('reveal');
  const {from} = SHOTS.reveal;
  const open = prog(g, from, from + 0.45, snap);
  const gather = prog(g, from + 0.1, from + 1.0, snap);
  const logo = prog(g, from + 0.5, from + 1.4, snap);
  const cta = prog(g, wt(90) + 0.9, wt(90) + 1.3, pop);
  const items: {from: [number, number, number]; k: 'f' | 'd' | 'disc'}[] = [
    {from: [-2.2, 2.6, 0], k: 'f'},
    {from: [2.3, 2.2, -0.5], k: 'd'},
    {from: [-2.0, -2.4, 0.4], k: 'disc'},
    {from: [2.1, -2.6, 0], k: 'd'},
  ];
  return (
    <AbsoluteFill style={{background: C.teal}}>
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 42%, #F6E9DE 0%, ${C.beige} 35%, ${C.champagne} 100%)`, clipPath: `circle(${open * 140}% at 50% 45%)`}}>
        <Stage mood="bright">
          <CameraRig pos={[0, 0, 7]} target={[0, 0, 0]} fov={35} />
          {items.map((it, i) => (
            <group key={i} position={[mix(it.from[0], 0, gather), mix(it.from[1], 1.0, gather), mix(it.from[2], 0, gather)]} scale={mix(1, 0.05, gather) * (1 - prog(g, from + 0.9, from + 1.1))} rotation={[g + i, g * 1.4, 0]}>
              {it.k === 'f' && <Follicle size={0.8} scale={0.8} />}
              {it.k === 'd' && <DHTMolecule scale={3} glow={0.2} />}
              {it.k === 'disc' && (
                <mesh>
                  <cylinderGeometry args={[0.3, 0.34, 0.08, 40]} />
                  <meshStandardMaterial color={C.teal} roughness={0.5} />
                </mesh>
              )}
            </group>
          ))}
        </Stage>
        <div style={{position: 'absolute', top: 400, width: '100%', display: 'flex', justifyContent: 'center'}}>
          <div style={{clipPath: `inset(${(1 - logo) * 100}% 0 0 0)`, transform: `translateY(${(1 - logo) * 50}px) scale(${0.94 + 0.06 * logo})`, filter: 'drop-shadow(0 10px 30px rgba(36,35,35,0.18))'}}>
            <Img src={staticFile('brand/ferriamed-logo.png')} style={{width: 560, display: 'block'}} />
          </div>
        </div>
        <div dir="rtl" style={{position: 'absolute', top: 1300, width: '100%', textAlign: 'center', fontFamily: FONT_AR, fontSize: 74, color: C.charcoal}}>
          {['رحلة', 'شعرك', 'تبدأ', 'بالفهم'].map((w, i) => {
            const p = prog(g, wt(TAG[i]) - 0.05, wt(TAG[i]) + 0.2, pop);
            const key = i === 3;
            return (
              <span key={w} style={{display: 'inline-block', margin: '0 8px', padding: key ? '4px 18px 0' : 0, borderRadius: 12, background: key ? C.teal : undefined, color: key ? C.white : C.charcoal, fontWeight: key ? 800 : 700, opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * 30}px)`}}>
                {w}
              </span>
            );
          })}
        </div>
        <div style={{position: 'absolute', top: 1500, width: '100%', display: 'flex', justifyContent: 'center', opacity: Math.min(1, cta * 1.3), transform: `scale(${0.6 + 0.4 * cta})`}}>
          <div dir="rtl" style={{fontFamily: FONT_AR, background: C.teal, color: C.white, fontSize: 48, fontWeight: 800, padding: '24px 70px 18px', borderRadius: 60, boxShadow: '0 12px 34px rgba(7,86,106,0.35)'}}>
            احجز استشارتك الآن
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
