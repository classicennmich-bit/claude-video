"""Episode 2 sound: ElevenLabs SFX (public/sfx_pro) timed to the cuts, ducked under the dialogue."""
import os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = f'{ROOT}/public/sfx_pro'
CUTS = [3.09, 6.59, 9.27, 10.29, 11.93, 12.63, 16.39, 17.09, 18.3, 23.11, 26.32, 28.82, 29.75, 35.05, 38.0]
EV = [('room', 0.0, -13, 1.0), ('room', 3.0, -15, 1.0), ('room', 35.0, -15, 1.0)]
EV += [('swoosh', c - 0.22, -6, 0) for c in CUTS]
EV += [
    ('whoosh_big', -0.05, -6, 0), ('pop', 2.09, -3, 0),          # hook text
    ('sparkle', 7.33, -8, 0), ('glass', 10.35, -9, 0),
    ('scan', 12.9, -11, 0.6), ('pop', 13.6, -7, 0), ('glass', 17.35, -10, 0),
    ('whoosh_big', 17.75, -6, 0), ('micro', 18.3, -13, 1.5),
] + [('pop', 18.45 + i * 0.95, -5, 0) for i in range(4)] + [
    ('logo', 21.6, -6, 0), ('micro', 23.11, -14, 1.5),
] + [('pop', 23.31 + i * 0.42, -7, 0) for i in range(5)] + [
    ('sparkle', 23.94, -9, 0), ('steps', 26.4, -14, 0.8),
    ('pop', 28.84, -2, 0), ('whoosh_big', 28.6, -7, 0),
    ('ding', 30.21, -8, 0), ('ding', 31.91, -8, 0), ('ding', 32.99, -8, 0), ('sparkle', 34.23, -10, 0),
    ('logo', 38.0, -3, 0), ('pop', 39.65, -4, 0), ('pop', 40.85, -4, 0),
]
args, parts = ['ffmpeg', '-v', 'error', '-y'], []
for i, (f, t, g, fo) in enumerate(EV):
    args += ['-i', f'{S}/{f}.mp3']
    d = int(max(0, t) * 1000)
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{S}/{f}.mp3']))
    fade = f',afade=t=out:st={dur - fo:.2f}:d={fo}' if fo else ''
    parts.append(f'[{i}]aformat=sample_rates=48000:channel_layouts=stereo,volume={g}dB{fade},adelay={d}|{d}[a{i}]')
n = len(EV)
args += ['-i', f'{ROOT}/public/ep2v3/dialogue.wav']
fc = ';'.join(parts) + ';' + ''.join(f'[a{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0,apad=whole_dur=45,atrim=0:45[sfx];'
fc += f'[{n}]asplit=2[v1][v2];[sfx][v1]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=280[duck];[duck][v2]amix=inputs=2:normalize=0,alimiter=limit=0.89[o]'
args += ['-filter_complex', fc, '-map', '[o]', '-ar', '48000', f'{ROOT}/public/ep2v3/mix.wav']
subprocess.run(args, check=True)
print('ok')
