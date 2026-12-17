import {Composition, continueRender, delayRender, staticFile} from 'remotion';
import {Film} from './Film';
import {Episode2} from './ep2/Episode2';
import {Reel} from './ep2/Reel';
import {DURATION_S, FPS, H, W} from './theme';

const handle = delayRender('fonts');
const FACES: [string, string, number][] = [
  ['Poppins', 'Poppins-Regular', 400],
  ['Poppins', 'Poppins-Medium', 500],
  ['Poppins', 'Poppins-SemiBold', 600],
  ['Tajawal', 'Tajawal-Medium', 500],
  ['Tajawal', 'Tajawal-Bold', 700],
  ['Tajawal', 'Tajawal-ExtraBold', 800],
];
Promise.all(
  FACES.map(([fam, file, weight]) => {
    const f = new FontFace(fam, `url(${staticFile(`fonts/${file}.ttf`)})`, {weight: String(weight)});
    document.fonts.add(f);
    return f.load();
  }),
).then(() => continueRender(handle));

export const RemotionRoot = () => (
  <>
    <Composition id="FerriaMedHairLoss" component={Film} durationInFrames={DURATION_S * FPS} fps={FPS} width={W} height={H} />
    <Composition id="FerriaMedEp2FUE" component={Episode2} durationInFrames={45 * FPS} fps={FPS} width={W} height={H} />
    <Composition id="FerriaMedEp2Reel" component={Reel} durationInFrames={45 * FPS} fps={FPS} width={W} height={H} />
  </>
);
