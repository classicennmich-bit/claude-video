import {Easing, interpolate} from 'remotion';
export const ease = Easing.bezier(0.45, 0, 0.2, 1);
/** snappy commercial ease: fast attack, soft landing */
export const snap = Easing.bezier(0.16, 1, 0.3, 1);
/** pop with slight overshoot */
export const pop = Easing.bezier(0.34, 1.56, 0.64, 1);
export const prog = (t: number, a: number, b: number, e = ease) =>
  interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e});
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const mix3 = (a: readonly number[], b: readonly number[], p: number) => a.map((v, i) => mix(v, b[i], p)) as [number, number, number];
export const float = (t: number, amp = 0.05, speed = 0.8, phase = 0) => Math.sin(t * speed + phase) * amp;
/** piecewise camera path: keys [time, value] with snap easing between them */
export const path3 = (t: number, keys: [number, readonly number[]][], e = snap): [number, number, number] => {
  if (t <= keys[0][0]) return [...keys[0][1]] as [number, number, number];
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, va] = keys[i];
    const [b, vb] = keys[i + 1];
    if (t <= b) return mix3(va, vb, prog(t, a, b, e));
  }
  return [...keys[keys.length - 1][1]] as [number, number, number];
};
