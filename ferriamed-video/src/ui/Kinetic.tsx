import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {prog} from '../anim';
import {C, FONT} from '../theme';

/** Reference-style kinetic headline: words rise in one by one; key words sit in a teal box. Not subtitles — short English cues only. */
export const Kinetic: React.FC<{lines: string[][]; keys?: string[]; start: number; end: number; tone?: 'dark' | 'light'; top?: number; size?: number}> = ({
  lines,
  keys = [],
  start,
  end,
  tone = 'dark',
  top = 250,
  size = 66,
}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const out = prog(t, end - 0.4, end);
  let k = 0;
  return (
    <div style={{position: 'absolute', top, width: '100%', textAlign: 'center', fontFamily: FONT, fontSize: size, lineHeight: 1.3, opacity: 1 - out, transform: `translateY(${-out * 20}px)`}}>
      {lines.map((ws, li) => (
        <div key={li}>
          {ws.map((w) => {
            const i = k++;
            const p = prog(t, start + i * 0.16, start + i * 0.16 + 0.5);
            const isKey = keys.includes(w);
            const boxP = prog(t, start + i * 0.16 + 0.25, start + i * 0.16 + 0.7);
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  margin: '0 10px',
                  padding: isKey ? '0 16px' : 0,
                  opacity: p,
                  transform: `translateY(${(1 - p) * 28}px)`,
                  fontWeight: isKey ? 600 : 400,
                  color: isKey ? C.white : tone === 'dark' ? C.charcoal : C.white,
                  background: isKey ? `linear-gradient(90deg, ${C.teal} ${boxP * 100}%, transparent ${boxP * 100}%)` : undefined,
                  borderRadius: 10,
                }}
              >
                {w}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export const Note: React.FC<{text: string; opacity: number; tone?: 'dark' | 'light'; bottom?: number}> = ({text, opacity, tone = 'dark', bottom = 210}) => (
  <div style={{position: 'absolute', bottom, width: '100%', textAlign: 'center', fontFamily: FONT, fontSize: 26, letterSpacing: 2, opacity: opacity * 0.75, color: tone === 'dark' ? C.charcoal : C.beige}}>
    {text}
  </div>
);
