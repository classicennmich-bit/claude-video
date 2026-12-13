import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {pop, prog} from '../anim';
import {C, FONT_AR, SHOTS, wt} from '../theme';

const Icon: React.FC<{k: number}> = ({k}) => {
  const s = {stroke: C.white, strokeWidth: 5, fill: 'none', strokeLinecap: 'round' as const};
  return (
    <svg width={64} height={64} viewBox="0 0 64 64">
      {k === 0 && (
        <>
          <path d="M20 6 C44 20 20 44 44 58" {...s} />
          <path d="M44 6 C20 20 44 44 20 58" {...s} />
          <path d="M24 18 H40 M24 32 H40 M24 46 H40" {...s} strokeWidth={3} />
        </>
      )}
      {k === 1 && (
        <>
          <polygon points="32,8 52,20 52,44 32,56 12,44 12,20" {...s} />
          <circle cx={32} cy={32} r={7} fill={C.white} />
        </>
      )}
      {k === 2 && <path d="M6 34 L18 34 L24 16 L32 50 L40 22 L46 34 L58 34" {...s} />}
      {k === 3 && (
        <>
          <path d="M14 50 C10 22 34 10 54 10 C54 34 40 52 14 50 Z" {...s} />
          <path d="M14 50 L38 26" {...s} />
        </>
      )}
    </svg>
  );
};

const CAUSES = [
  {t: 'الوراثة', w: 62, x: 590, y: 1480},
  {t: 'الهرمونات', w: 63, x: 140, y: 1480},
  {t: 'الضغط', w: 64, x: 590, y: 1610},
  {t: 'التغذية', w: 65, x: 140, y: 1610},
];

/** Cause cards that pop around the character in sync with the voice. */
export const CauseChips: React.FC = () => {
  const g = SHOTS.causes.from + useCurrentFrame() / useVideoConfig().fps;
  const out = prog(g, SHOTS.causes.to - 0.25, SHOTS.causes.to);
  return (
    <>
      {CAUSES.map((c, i) => {
        const p = prog(g, wt(c.w) - 0.05, wt(c.w) + 0.3, pop);
        return (
          <div
            key={c.t}
            dir="rtl"
            style={{
              position: 'absolute',
              left: c.x,
              top: c.y,
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              padding: '18px 30px 14px',
              borderRadius: 26,
              background: C.teal,
              boxShadow: '0 16px 40px rgba(0,0,0,0.35)',
              color: C.white,
              fontFamily: FONT_AR,
              fontWeight: 800,
              fontSize: 46,
              opacity: Math.min(1, p * 1.5) * (1 - out),
              transform: `scale(${0.4 + 0.6 * p}) translateY(${(1 - p) * 40}px)`,
            }}
          >
            <Icon k={i} />
            {c.t}
          </div>
        );
      })}
    </>
  );
};
