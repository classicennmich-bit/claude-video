import React, {useMemo} from 'react';
import * as THREE from 'three';
import {C} from '../theme';

/**
 * The permanent character, built from the supplied character sheet:
 * bald Gulf Arab man, short full dark beard, thick brows, brown eyes,
 * white thobe with buttoned placket and band collar, brown leather sandals, silver watch (left wrist).
 * Scenes only change pose / expression props — never the design.
 */
export type Pose = {
  headYaw?: number;
  headPitch?: number;
  headRoll?: number;
  /** per arm: [shoulder forward, shoulder out(+)/in(−), elbow bend] */
  rArm?: [number, number, number];
  lArm?: [number, number, number];
  blink?: number;
  /** 0 neutral → 1 worried (inner brows up) ; negative = determined */
  worry?: number;
  /** −1 frown … 0 neutral … 1 smile */
  smile?: number;
  /** 0 closed … 1 wide open (speech) */
  talk?: number;
  /** seated on a chair (seat height ≈ 0.48) */
  sit?: boolean;
  /** episode 2 scalp layers: transplanted hair length (0 none … 1 grown), how much of it shows (0…1),
   *  hairline drawing progress (0…1), donor-area highlight (0…1) */
  hairLen?: number;
  hairDensity?: number;
  hairline?: number;
  donor?: number;
  walk?: number;
  stride?: number;
};

const Mat: React.FC<{c: string; r?: number; m?: number}> = ({c, r = 0.7, m = 0}) => <meshStandardMaterial color={c} roughness={r} metalness={m} />;

export const Hand: React.FC = () => (
  <group>
    <mesh castShadow scale={[0.85, 1.15, 0.6]}>
      <sphereGeometry args={[0.048, 20, 20]} />
      <Mat c={C.skin} r={0.55} />
    </mesh>
    <mesh position={[0.035, 0.01, 0.0]} rotation-z={-0.6} castShadow>
      <capsuleGeometry args={[0.014, 0.035, 6, 10]} />
      <Mat c={C.skin} r={0.55} />
    </mesh>
  </group>
);

const Arm: React.FC<{side: 1 | -1; a: [number, number, number]; watch?: boolean}> = ({side, a, watch}) => (
  <group position={[0.2 * side, 1.37, 0]} rotation={[-a[0], 0, (0.08 + a[1]) * side]}>
    <mesh position={[0, -0.15, 0]} castShadow>
      <capsuleGeometry args={[0.062, 0.2, 8, 16]} />
      <Mat c={C.thobe} r={0.85} />
    </mesh>
    <group position={[0, -0.3, 0]} rotation-x={-a[2]}>
      <mesh position={[0, -0.13, 0]} castShadow>
        <capsuleGeometry args={[0.056, 0.18, 8, 16]} />
        <Mat c={C.thobe} r={0.85} />
      </mesh>
      {/* cuff */}
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.05, 20]} />
        <Mat c="#ECE7DF" r={0.8} />
      </mesh>
      {watch && (
        <group position={[0, -0.29, 0]}>
          <mesh>
            <cylinderGeometry args={[0.042, 0.042, 0.022, 20]} />
            <Mat c={C.watch} r={0.25} m={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.04]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.022, 0.022, 0.012, 20]} />
            <Mat c="#2B2E33" r={0.3} m={0.4} />
          </mesh>
        </group>
      )}
      <group position={[0, -0.34, 0.005]} scale={[side, 1, 1]}>
        <Hand />
      </group>
    </group>
  </group>
);

const onHead = (th: number, ph: number, lift = 1.0) =>
  new THREE.Vector3(Math.sin(th) * Math.sin(ph) * 0.132 * 0.93 * lift, Math.cos(th) * 0.132 * 1.1 * lift, Math.sin(th) * Math.cos(ph) * 0.132 * lift);
const STRAND = new THREE.CylinderGeometry(0.0016, 0.0022, 1, 5);
STRAND.translate(0, 0.5, 0);

/** Transplanted hair on the front/top of the scalp + hairline drawing + donor-area marks. */
const Scalp: React.FC<{hairLen: number; hairDensity: number; hairline: number; donor: number}> = ({hairLen, hairDensity, hairline, donor}) => {
  const strands = useMemo(() => {
    const out: {p: THREE.Vector3; q: THREE.Quaternion}[] = [];
    let i = 0;
    while (out.length < 340 && i < 4000) {
      i++;
      const th = Math.acos(1 - ((i * 0.7548776) % 1) * 0.45);
      const ph = ((i * 0.5698403) % 1) * Math.PI * 2 - Math.PI;
      if (Math.abs(ph) > 1.35 || th > 0.66 || (Math.abs(ph) > 0.9 && th > 0.45)) continue;
      const p = onHead(th, ph, 0.985);
      const n = onHead(th, ph).normalize();
      const fwd = new THREE.Vector3(0, -0.35, 1).normalize();
      const dir = n.clone().multiplyScalar(0.55).add(fwd.multiplyScalar(0.45)).normalize();
      out.push({p, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)});
    }
    return out;
  }, []);
  const line = useMemo(() => {
    const pts = Array.from({length: 25}, (_, k) => onHead(0.66 - 0.12 * Math.abs(k / 12 - 1) ** 2, -1.15 + (k / 24) * 2.3, 1.03));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.0028, 6, false);
  }, []);
  line.setDrawRange(0, Math.floor(line.index!.count * Math.min(1, hairline)));
  const donorDots = useMemo(() => {
    const out: THREE.Vector3[] = [];
    for (let a = 0; a < 9; a++) for (let b = 0; b < 5; b++) out.push(onHead(1.05 + b * 0.13, Math.PI - 1.0 + a * 0.25, 1.02));
    return out;
  }, []);
  const n = Math.floor(strands.length * hairDensity);
  return (
    <group>
      {hairLen > 0.01 &&
        strands.slice(0, n).map((s, k) => (
          <mesh key={k} geometry={STRAND} position={s.p} quaternion={s.q} scale={[1, 0.004 + hairLen * (0.028 + ((k * 7) % 5) * 0.002), 1]}>
            <meshStandardMaterial color="#2B1D16" roughness={0.6} />
          </mesh>
        ))}
      {hairline > 0 && (
        <mesh geometry={line}>
          <meshBasicMaterial color="#E2BE72" toneMapped={false} />
        </mesh>
      )}
      {donor > 0 &&
        donorDots.map((d, k) => (
          <mesh key={k} position={d} scale={donor * (0.8 + 0.2 * Math.sin(k))}>
            <sphereGeometry args={[0.0045, 8, 8]} />
            <meshBasicMaterial color="#3FB6CC" toneMapped={false} />
          </mesh>
        ))}
    </group>
  );
};

export const Head: React.FC<{blink?: number; worry?: number; smile?: number; talk?: number; hairLen?: number; hairDensity?: number; hairline?: number; donor?: number}> = ({
  blink = 0,
  worry = 0,
  smile = 0,
  talk = 0,
  hairLen = 0,
  hairDensity = 1,
  hairline = 0,
  donor = 0,
}) => {
  const mouth = useMemo(() => {
    // curved mouth line; curvature driven by `smile`
    const pts = [-1, -0.5, 0, 0.5, 1].map((x) => new THREE.Vector3(x * 0.028, x * x * 0.012 * smile - 0.004 * smile, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0045, 6, false);
  }, [smile]);
  return (
    <group>
      <Scalp hairLen={hairLen} hairDensity={hairDensity} hairline={hairline} donor={donor} />
      {/* bald head + face */}
      <mesh castShadow scale={[0.93, 1.1, 1]}>
        <sphereGeometry args={[0.132, 56, 56]} />
        <Mat c={C.skin} r={0.42} />
      </mesh>
      {/* jaw */}
      <mesh position={[0, -0.06, 0.02]} scale={[0.85, 0.75, 0.9]} castShadow>
        <sphereGeometry args={[0.12, 40, 40]} />
        <Mat c={C.skin} r={0.45} />
      </mesh>
      {/* ears */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[0.122 * s, 0.0, -0.01]} scale={[0.45, 1, 0.75]} castShadow>
          <sphereGeometry args={[0.034, 16, 16]} />
          <Mat c={C.skinShade} r={0.5} />
        </mesh>
      ))}
      {/* beard: chin + jaw below the mouth, sideburns up to the ears */}
      <mesh position={[0, -0.062, 0.022]} scale={[0.89, 0.81, 0.96]} castShadow>
        <sphereGeometry args={[0.124, 48, 24, Math.PI / 2 - 1.7, 3.4, 2.08, 0.95]} />
        <Mat c={C.beard} r={0.95} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, -0.062, 0.022]} scale={[0.895, 0.815, 0.965]} castShadow>
          <sphereGeometry args={[0.124, 24, 16, s > 0 ? Math.PI / 2 - 1.7 : Math.PI / 2 + 0.75, 0.95, 1.25, 0.95]} />
          <Mat c={C.beard} r={0.95} />
        </mesh>
      ))}
      {/* moustache */}
      <mesh position={[0, -0.05, 0.123]} rotation-z={Math.PI / 2} scale={[0.42, 0.85, 0.4]}>
        <capsuleGeometry args={[0.014, 0.055, 6, 12]} />
        <Mat c={C.beard} r={0.95} />
      </mesh>
      {/* mouth: lips + dark opening that grows with `talk` */}
      <group position={[0, -0.077, 0.121]} rotation-x={-0.12}>
        <mesh scale={[1, 0.32 + talk * 0.9, 0.35]}>
          <sphereGeometry args={[0.03, 24, 16]} />
          <meshStandardMaterial color="#A65F4C" roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.001, 0.006]} scale={[0.78, 0.05 + talk * 0.85, 0.3]}>
          <sphereGeometry args={[0.03, 24, 16]} />
          <meshStandardMaterial color="#2A0F0B" roughness={0.8} />
        </mesh>
        {talk > 0.25 && (
          <mesh position={[0, 0.006 * talk + 0.002, 0.01]} scale={[0.6, 0.12, 0.2]}>
            <sphereGeometry args={[0.03, 16, 8]} />
            <meshStandardMaterial color="#F3EDE4" roughness={0.4} />
          </mesh>
        )}
        <mesh geometry={mouth} position={[0, 0.002, 0.008]}>
          <meshStandardMaterial color="#5A2E22" roughness={0.6} />
        </mesh>
      </group>
      {/* nose */}
      <mesh position={[0, -0.014, 0.128]} scale={[0.8, 1.3, 0.9]} castShadow>
        <sphereGeometry args={[0.016, 16, 16]} />
        <Mat c={C.skinShade} r={0.5} />
      </mesh>
      {/* eyes + thick brows */}
      {[1, -1].map((s) => (
        <group key={s} position={[0.045 * s, 0.03, 0.108]}>
          <group scale={[1, Math.max(0.06, 1 - blink), 1]}>
            <mesh scale={[1.25, 0.8, 0.45]}>
              <sphereGeometry args={[0.015, 16, 16]} />
              <meshStandardMaterial color="#F4EEE6" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.008]}>
              <sphereGeometry args={[0.0095, 16, 16]} />
              <meshStandardMaterial color="#4A2A16" roughness={0.3} />
            </mesh>
          </group>
          <mesh position={[0.004 * s, 0.028 + Math.max(0, worry) * 0.006, 0.006]} rotation-z={(-0.08 + worry * 0.28) * s}>
            <boxGeometry args={[0.05, 0.014, 0.012]} />
            <Mat c={C.beard} r={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const Sandal: React.FC<{side: 1 | -1}> = ({side}) => (
  <group position={[0.085 * side, 0, 0.03]}>
    <mesh position={[0, 0.012, 0]} castShadow>
      <boxGeometry args={[0.1, 0.024, 0.25]} />
      <Mat c="#5C361E" r={0.6} />
    </mesh>
    <mesh position={[0, 0.045, 0.01]} scale={[1, 0.6, 2.2]} castShadow>
      <sphereGeometry args={[0.045, 16, 16]} />
      <Mat c={C.skin} r={0.5} />
    </mesh>
    {[0.04, -0.03].map((z) => (
      <mesh key={z} position={[0, 0.062, z]} castShadow>
        <boxGeometry args={[0.108, 0.03, 0.045]} />
        <Mat c={C.sandal} r={0.55} />
      </mesh>
    ))}
  </group>
);

export const Character: React.FC<Pose & JSX.IntrinsicElements['group']> = ({
  headYaw = 0,
  headPitch = 0,
  headRoll = 0,
  rArm = [0, 0, 0.15],
  lArm = [0, 0, 0.15],
  blink = 0,
  worry = 0,
  smile = 0,
  talk = 0,
  sit = false,
  hairLen = 0,
  hairDensity = 1,
  hairline = 0,
  donor = 0,
  walk = 0,
  stride = 0,
  ...g
}) => {
  const thobe = useMemo(() => {
    const p = [
      [0.0, 0.1],
      [0.235, 0.1],
      [0.225, 0.4],
      [0.205, 0.8],
      [0.2, 1.05],
      [0.215, 1.25],
      [0.2, 1.36],
      [0.13, 1.43],
      [0.07, 1.47],
      [0.0, 1.47],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(p, 48);
  }, []);
  const thobeTop = useMemo(() => {
    const p = [[0.0, 0.98], [0.2, 0.98], [0.2, 1.05], [0.215, 1.25], [0.2, 1.36], [0.13, 1.43], [0.07, 1.47], [0.0, 1.47]].map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(p, 48);
  }, []);
  const dy = sit ? -0.5 : 0;
  const swing = Math.sin(walk) * stride;
  return (
    <group {...g}>
      {[1, -1].map((s) => (
        <group key={s} position-z={sit ? 0.42 : swing * 0.35 * s}>
          <Sandal side={s as 1 | -1} />
        </group>
      ))}
      {sit ? (
        <>
          {/* seated: torso + robe draped over the lap and down the shins */}
          <group position-y={dy} scale={[1, 1, 0.72]}>
            <mesh geometry={thobeTop} castShadow receiveShadow>
              <Mat c={C.thobe} r={0.85} />
            </mesh>
          </group>
          <mesh position={[0, 0.5, 0.18]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.16, 0.5]} />
            <Mat c={C.thobe} r={0.85} />
          </mesh>
          {[1, -1].map((s) => (
            <mesh key={s} position={[0.09 * s, 0.5, 0.43]} rotation-x={Math.PI / 2} castShadow>
              <capsuleGeometry args={[0.085, 0.02, 8, 16]} />
              <Mat c={C.thobe} r={0.85} />
            </mesh>
          ))}
          <mesh position={[0, 0.27, 0.43]} castShadow receiveShadow>
            <boxGeometry args={[0.4, 0.46, 0.16]} />
            <Mat c={C.thobe} r={0.85} />
          </mesh>
        </>
      ) : (
        <group scale={[1, 1, 0.72]} rotation-x={swing * 0.05}>
          <mesh geometry={thobe} castShadow receiveShadow>
            <Mat c={C.thobe} r={0.85} />
          </mesh>
        </group>
      )}
      <group position-y={dy}>
      {/* placket + buttons */}
      <mesh position={[0, 1.27, 0.16]} rotation-x={-0.12}>
        <boxGeometry args={[0.035, 0.26, 0.006]} />
        <Mat c="#ECE7DF" r={0.8} />
      </mesh>
      {[1.36, 1.29, 1.22].map((y) => (
        <mesh key={y} position={[0, y, 0.166 - (1.36 - y) * 0.12]}>
          <sphereGeometry args={[0.007, 10, 10]} />
          <Mat c="#D8D2C8" r={0.4} />
        </mesh>
      ))}
      {/* band collar */}
      <mesh position={[0, 1.47, 0]}>
        <cylinderGeometry args={[0.068, 0.072, 0.055, 28, 1, true]} />
        <meshStandardMaterial color={C.thobe} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.05, 0.055, 0.08, 20]} />
        <Mat c={C.skin} r={0.5} />
      </mesh>
      <Arm side={1} a={rArm} />
      <Arm side={-1} a={lArm} watch />
      <group position={[0, 1.66, 0.0]} rotation={[headPitch, headYaw, headRoll]}>
        <Head blink={blink} worry={worry} smile={smile} talk={talk} hairLen={hairLen} hairDensity={hairDensity} hairline={hairline} donor={donor} />
      </group>
      </group>
    </group>
  );
};

/** Close-up hand + sleeve, used for insert shots (pillow, comb). */
export const ArmInsert: React.FC<JSX.IntrinsicElements['group']> = (g) => (
  <group {...g}>
    <mesh position={[0, 0.3, 0]} castShadow>
      <capsuleGeometry args={[0.06, 0.45, 8, 16]} />
      <Mat c={C.thobe} r={0.85} />
    </mesh>
    <mesh position={[0, 0.06, 0]}>
      <cylinderGeometry args={[0.064, 0.064, 0.05, 20]} />
      <Mat c="#ECE7DF" r={0.8} />
    </mesh>
    <group position={[0, -0.03, 0]}>
      <Hand />
    </group>
  </group>
);
