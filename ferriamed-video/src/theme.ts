// Design tokens — every colour, font and timing in the film comes from here.
export const C = {
  champagne: '#C9A487',
  beige: '#E5CBB5',
  teal: '#07566A',
  tealLight: '#2E8A9E',
  white: '#FFFFFF',
  charcoal: '#242323',
  skin: '#A8714E',
  beard: '#2B211C',
  hair: '#231A15',
  cloth: '#D9C3A6',
  clothDark: '#B89E80',
  epidermis: '#EBC7AC',
  dermis: '#D9A08A',
  fat: '#F1DDB8',
  bulb: '#7A4434',
  papilla: '#C4545A',
  dht: '#E0A23A',
} as const;

export const FONT = 'Poppins, sans-serif';
export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const DURATION_S = 45;

// Scene timeline in seconds. The voice-over placement in tools/build_audio.py follows it.
export const SCENES = {
  s1: {from: 0, to: 6.2},
  s2: {from: 5.6, to: 13.3},
  s3: {from: 12.8, to: 24.3},
  s4: {from: 23.8, to: 31.3},
  s5: {from: 30.8, to: 38.8},
  s6: {from: 38.3, to: 45},
} as const;
