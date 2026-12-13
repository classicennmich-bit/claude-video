"""Mix the ElevenLabs sound effects (public/sfx_pro) into one 45 s stem, timed to the shot cuts."""
import json, subprocess, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(f'{ROOT}/public/audio/vo_words.json'))
wt = lambda i: W[i]['t'] + 0.4
cut = lambda i, d=0.05: wt(i) - d
# (file, start seconds, gain dB, fade-out seconds or 0)
EV = [
    ('room', 0.0, -8, 1.0),
    ('swoosh', cut(7) - 0.25, -6, 0),
    ('glass', cut(7) + 0.2, -14, 0),           # hair on pillow glint
    ('swoosh', cut(11) - 0.25, -6, 0),
    ('comb', cut(11) + 0.15, -4, 0),
    ('swoosh', cut(13) - 0.25, -6, 0),
    ('glass', cut(13) + 0.1, -8, 0),           # mirror
    ('whoosh_big', cut(19, 0.1) - 0.6, -3, 0), # dive into scalp
    ('micro', cut(26, 0.2) - 0.3, -10, 1.5),
    ('micro', cut(26, 0.2) + 9.3, -12, 2.0),
    ('swoosh', wt(34) - 0.3, -9, 0),
    ('sparkle', wt(34), -6, 0),                # DHT appears
    ('swoosh', wt(46) - 0.3, -9, 0),
    ('sparkle', wt(46), -9, 0),
    ('whoosh_big', cut(54, 0.1) - 0.7, -6, 0), # back to room
    ('pop', wt(62), -6, 0), ('pop', wt(63), -6, 0), ('pop', wt(64), -6, 0), ('pop', wt(65), -6, 0),
    ('swoosh', cut(66, 0.1) - 0.25, -5, 0),
    ('scan', cut(66, 0.1) + 0.1, -7, 0.5),
    ('ding', wt(70), -10, 0), ('ding', wt(71), -10, 0), ('ding', wt(72), -10, 0),
    ('swoosh', cut(75, 0.1) - 0.25, -5, 0),
    ('steps', wt(78) - 0.3, -10, 0.8),
    ('ding', wt(80), -7, 0), ('ding', wt(81), -7, 0), ('ding', wt(84), -7, 0), ('ding', wt(85), -7, 0),
    ('logo', cut(86, 0.15) - 0.1, -2, 0),
    ('pop', wt(90) + 0.6, -3, 0),              # CTA button
]
args, parts = ['ffmpeg', '-v', 'error', '-y'], []
for i, (f, s, g, fo) in enumerate(EV):
    args += ['-i', f'{ROOT}/public/sfx_pro/{f}.mp3']
    d = int(max(0, s) * 1000)
    fade = f',afade=t=out:st={float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f"{ROOT}/public/sfx_pro/{f}.mp3"]))-fo:.2f}:d={fo}' if fo else ''
    parts.append(f'[{i}]aformat=sample_rates=48000:channel_layouts=stereo,volume={g}dB{fade},adelay={d}|{d}[a{i}]')
mix = ''.join(f'[a{i}]' for i in range(len(EV)))
fc = ';'.join(parts) + f';{mix}amix=inputs={len(EV)}:normalize=0,alimiter=limit=0.89,apad=whole_dur=45,atrim=0:45[out]'
args += ['-filter_complex', fc, '-map', '[out]', f'{ROOT}/public/audio/sfx_pro.wav']
subprocess.run(args, check=True)
print('ok')
