import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {pop, prog} from '../anim';
import {C, FONT, FONT_AR, WORDS} from '../theme';

/**
 * Reference-style kinetic words: each phrase builds word-by-word in sync with the voice,
 * key words land in a teal box. Saudi Arabic, right-to-left.
 * [firstWord, lastWord, keyWordIndices, tone]
 */
type Chunk = [number, number, number[], 'light' | 'dark'];
const CHUNKS: Chunk[] = [
  [0, 6, [6], 'light'],
  [7, 10, [10], 'light'],
  [11, 12, [12], 'light'],
  [13, 18, [18], 'light'],
  [19, 25, [24, 25], 'light'],
  [26, 33, [30], 'light'],
  [34, 40, [40], 'light'],
  [41, 45, [43], 'light'],
  [46, 49, [48], 'light'],
  [50, 53, [52, 53], 'light'],
  [54, 55, [55], 'light'],
  [56, 60, [60], 'light'],
  [61, 65, [], 'light'],
  [66, 70, [69], 'dark'],
  [71, 74, [71, 72], 'dark'],
  [75, 77, [76], 'dark'],
  [78, 81, [80, 81], 'dark'],
  [82, 85, [84], 'dark'],
];
const DISPLAY: Record<number, string> = {76: 'FerriaMed', 77: ''};

export const Captions: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const idx = CHUNKS.findIndex(([a], i) => t >= WORDS[a].t - 0.08 && (i === CHUNKS.length - 1 || t < WORDS[CHUNKS[i + 1][0]].t - 0.08));
  if (idx < 0) return null;
  const [a, b, keys, tone] = CHUNKS[idx];
  const end = WORDS[b].t + WORDS[b].d + 0.5;
  const out = prog(t, end, end + 0.2);
  if (out >= 1) return null;
  const ws = [] as React.ReactNode[];
  for (let i = a; i <= b; i++) {
    const text = DISPLAY[i] ?? WORDS[i].w;
    if (!text) continue;
    const p = prog(t, WORDS[i].t - 0.06, WORDS[i].t + 0.16, pop);
    const isKey = keys.includes(i);
    const bp = prog(t, WORDS[i].t, WORDS[i].t + 0.22);
    const latin = /[A-Za-z]/.test(text);
    ws.push(
      <span
        key={i}
        style={{
          display: 'inline-block',
          margin: '0 7px',
          padding: isKey ? '2px 16px 0' : 0,
          opacity: Math.min(1, p * 1.4),
          transform: `translateY(${(1 - p) * 26}px) scale(${0.85 + 0.15 * p})`,
          fontFamily: latin ? FONT : FONT_AR,
          fontWeight: isKey ? 800 : 500,
          color: isKey ? C.white : tone === 'light' ? 'rgba(255,255,255,0.94)' : C.charcoal,
          background: isKey ? `linear-gradient(270deg, ${C.teal} ${bp * 100}%, transparent ${bp * 100}%)` : undefined,
          borderRadius: 12,
        }}
      >
        {text}
      </span>,
    );
  }
  return (
    <div
      dir="rtl"
      style={{
        position: 'absolute',
        top: 215,
        left: 70,
        right: 70,
        textAlign: 'center',
        fontSize: 70,
        lineHeight: 1.45,
        opacity: 1 - out,
        textShadow: tone === 'light' ? '0 3px 18px rgba(0,0,0,0.35)' : 'none',
      }}
    >
      {ws}
    </div>
  );
};
