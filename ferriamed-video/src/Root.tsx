import {Composition, continueRender, delayRender, staticFile} from 'remotion';
import {Film} from './Film';
import {DURATION_S, FPS, H, W} from './theme';

const handle = delayRender('fonts');
Promise.all(
  (['Regular', 'Medium', 'SemiBold'] as const).map((w, i) => {
    const f = new FontFace('Poppins', `url(${staticFile(`fonts/Poppins-${w}.ttf`)})`, {weight: String(400 + i * 100)});
    document.fonts.add(f);
    return f.load();
  }),
).then(() => continueRender(handle));

export const RemotionRoot = () => (
  <Composition id="FerriaMedHairLoss" component={Film} durationInFrames={DURATION_S * FPS} fps={FPS} width={W} height={H} />
);
