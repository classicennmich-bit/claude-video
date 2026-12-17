"""Episode 2 sound: ElevenLabs SFX (public/sfx_pro) timed to the cuts, ducked under the dialogue."""
import os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = f'{ROOT}/public/sfx_pro'
CUTS = [3.84, 10.1, 12.6, 19.25, 24.1, 26.1, 35.3, 41.3]
EV = [('room', 0.0, -12, 1.0), ('room', 5.8, -14, 1.0), ('room', 24.0, -14, 1.0), ('room', 35.3, -14, 1.0)]
EV += [('swoosh', c - 0.25, -7, 0) for c in CUTS]
EV += [
    ('scan', 4.1, -10, 0.6), ('sparkle', 7.26, -9, 0),
    ('whoosh_big', 10.1 - 0.5, -8, 0), ('glass', 11.0, -10, 0),
    ('micro', 12.6, -13, 1.5),
] + [('pop', 12.85 + i * 1.15, -6, 0) for i in range(4)] + [
    ('ding', 18.14, -6, 0), ('micro', 19.25, -14, 1.5),
] + [('pop', 19.55 + i * 0.6 + 0.4, -8, 0) for i in range(5)] + [
    ('sparkle', 22.34, -10, 0),
    ('ding', 28.04, -9, 0), ('ding', 30.16, -9, 0), ('ding', 31.44, -9, 0),
    ('logo', 41.3, -3, 0), ('pop', 42.45, -4, 0),
]
args, parts = ['ffmpeg', '-v', 'error', '-y'], []
for i, (f, t, g, fo) in enumerate(EV):
    args += ['-i', f'{S}/{f}.mp3']
    d = int(max(0, t) * 1000)
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{S}/{f}.mp3']))
    fade = f',afade=t=out:st={dur - fo:.2f}:d={fo}' if fo else ''
    parts.append(f'[{i}]aformat=sample_rates=48000:channel_layouts=stereo,volume={g}dB{fade},adelay={d}|{d}[a{i}]')
n = len(EV)
args += ['-i', f'{ROOT}/public/ep2/dialogue.wav']
fc = ';'.join(parts) + ';' + ''.join(f'[a{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0,apad=whole_dur=45,atrim=0:45[sfx];'
fc += f'[{n}]asplit=2[v1][v2];[sfx][v1]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=280[duck];[duck][v2]amix=inputs=2:normalize=0,alimiter=limit=0.89[o]'
args += ['-filter_complex', fc, '-map', '[o]', '-ar', '48000', f'{ROOT}/public/ep2/mix.wav']
subprocess.run(args, check=True)
print('ok')
