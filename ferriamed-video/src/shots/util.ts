import {useCurrentFrame, useVideoConfig} from 'remotion';
import {SHOTS, ShotKey} from '../theme';
/** Global time (s) inside a shot's Sequence, so shots can key off voice-over word times directly. */
export const useGlobalTime = (k: ShotKey) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return SHOTS[k].from + f / fps;
};

/** Mouth opening (0..1) from the voice-over loudness at global time g — drives lip-sync. */
import ENV from '../../public/audio/vo_env.json';
import {VO_OFFSET} from '../theme';
export const talkAt = (g: number) => {
  const i = (g - VO_OFFSET) * 30;
  const at = (k: number) => (ENV as number[])[Math.max(0, Math.min(ENV.length - 1, Math.round(k)))] ?? 0;
  if (i < 0 || i > ENV.length) return 0;
  const v = (at(i - 1) + 2 * at(i) + at(i + 1)) / 4;
  return Math.max(0, Math.min(1, (v - 0.12) * 1.5));
};
