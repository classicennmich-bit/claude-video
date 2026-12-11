import {Easing, interpolate} from 'remotion';
export const ease = Easing.bezier(0.45, 0, 0.2, 1);
/** 0→1 between seconds a and b of the local scene clock, eased. */
export const prog = (t: number, a: number, b: number, e = ease) =>
  interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e});
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const mix3 = (a: number[], b: number[], p: number) => a.map((v, i) => mix(v, b[i], p)) as [number, number, number];
/** gentle floating offset */
export const float = (t: number, amp = 0.05, speed = 0.8, phase = 0) => Math.sin(t * speed + phase) * amp;
