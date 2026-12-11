import {useCurrentFrame, useVideoConfig} from 'remotion';
import {SHOTS, ShotKey} from '../theme';
/** Global time (s) inside a shot's Sequence, so shots can key off voice-over word times directly. */
export const useGlobalTime = (k: ShotKey) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return SHOTS[k].from + f / fps;
};
