// Design tokens + the master timeline. Every shot time is derived from the voice-over word timings.
import words from '../public/audio/vo_words.json';

export const C = {
  champagne: '#C9A487',
  beige: '#E5CBB5',
  teal: '#07566A',
  tealLight: '#2E8A9E',
  white: '#FFFFFF',
  charcoal: '#242323',
  // character (from the supplied character sheet)
  skin: '#C68A5E',
  skinShade: '#A86E47',
  beard: '#33251C',
  thobe: '#F6F3EE',
  sandal: '#7A4A2A',
  watch: '#B9BCC0',
  // room
  floor: '#4A3426',
  wall: '#5A463A',
  wallLit: '#8C6C55',
  window: '#FFD9A8',
  // anatomy
  epidermis: '#EBC7AC',
  dermis: '#D9A08A',
  fat: '#F1DDB8',
  hair: '#231A15',
  bulb: '#7A4434',
  papilla: '#C4545A',
  dht: '#E0A23A',
} as const;

export const FONT = 'Poppins, sans-serif';
export const FONT_AR = 'Tajawal, sans-serif';
export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const DURATION_S = 45;
export const VO_OFFSET = 0.4; // seconds of breath before the first word

export type Word = {t: number; d: number; w: string};
export const WORDS: Word[] = (words as Word[]).map((x) => ({...x, t: x.t + VO_OFFSET}));
/** global time (s) the i-th spoken word starts */
export const wt = (i: number) => WORDS[i].t;

// Shot list (global seconds). Cuts land on spoken phrases.
export const SHOTS = {
  room: {from: 0, to: wt(7) - 0.05}, // تدري إن تساقط الشعر ما يصير فجأة
  pillow: {from: wt(7) - 0.05, to: wt(11) - 0.05}, // يبدأ بشعرة على المخدة
  comb: {from: wt(11) - 0.05, to: wt(13) - 0.05}, // وشوي بالمشط
  mirror: {from: wt(13) - 0.05, to: wt(19) - 0.1}, // وبعدين تلاحظ إن شعرك صار أخف
  dive: {from: wt(19) - 0.1, to: wt(26) - 0.2}, // طيب وش اللي يصير داخل فروة الراس
  micro: {from: wt(26) - 0.2, to: wt(54) - 0.1}, // follicle → DHT → miniaturisation
  causes: {from: wt(54) - 0.1, to: wt(66) - 0.1}, // بس انتبه … والتغذية
  diag: {from: wt(66) - 0.1, to: wt(75) - 0.1}, // عشان كذا … وتعرف السبب
  journey: {from: wt(75) - 0.1, to: wt(86) - 0.15}, // في FerriaMed …
  reveal: {from: wt(86) - 0.15, to: DURATION_S}, // لأن رحلة شعرك تبدأ بالفهم
} as const;
export type ShotKey = keyof typeof SHOTS;
