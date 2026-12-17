"""Episode 2 (reel cut): tight back-and-forth dialogue. Cuts both takes at word boundaries,
places lines with ~0.12 s overlap-free gaps, writes stems, mouth envelopes and timings."""
import array, json, os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = f'{ROOT}/public/ep2v3'
# (key, speaker, src start, src end, extra pause after)
SRC = [
    ('p1', 'patient', 0.06, 2.88, 0), ('d1', 'doctor', 0.20, 3.58, 0), ('d2', 'doctor', 3.74, 6.30, 0),
    ('p2', 'patient', 3.08, 3.98, 0), ('d3', 'doctor', 6.58, 8.10, 0), ('p3', 'patient', 4.20, 4.78, 0),
    ('d4', 'doctor', 8.22, 11.86, 0), ('p4', 'patient', 5.00, 5.58, 0), ('d5', 'doctor', 12.10, 17.30, 0.7),
    ('d6', 'doctor', 17.49, 20.58, 0), ('d7', 'doctor', 20.76, 23.14, 0), ('p5', 'patient', 5.86, 6.52, 0.15),
    ('d8', 'doctor', 23.20, 28.38, 0), ('p6', 'patient', 6.62, 8.54, 0), ('d9', 'doctor', 28.60, 31.92, 0),
]
GAP, TOTAL = 0.12, 45.0
t, LINES, TIMES = 0.15, [], {}
for k, who, a, b, extra in SRC:
    LINES.append((who, a, b, t)); TIMES[k] = [round(t, 3), round(t + b - a, 3), a]
    t += b - a + GAP + extra
def stem(who):
    ins, parts = [], []
    for i, (s, a, b, st) in enumerate([l for l in LINES if l[0] == who]):
        ins += ['-i', f'{D}/{who}.mp3']; d = int(st * 1000)
        parts.append(f'[{i}]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={b - a - 0.04:.3f}:d=0.04,adelay={d}|{d}[a{i}]')
    n = len(parts)
    fc = ';'.join(parts) + ';' + ''.join(f'[a{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0,apad=whole_dur={TOTAL},atrim=0:{TOTAL},aformat=sample_rates=48000:channel_layouts=stereo[o]'
    out = f'{D}/{who}_stem.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', fc, '-map', '[o]', out], check=True)
    return out
def env(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '24000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    a = array.array('h', raw); n = 800; e = []
    for i in range(0, len(a), n):
        seg = a[i:i + n]; e.append((sum(x * x for x in seg) / max(1, len(seg))) ** 0.5)
    m = sorted(e)[int(len(e) * 0.97)] or 1
    return [round(min(1, v / m), 3) for v in e]
out = {w: env(stem(w)) for w in ('patient', 'doctor')}
json.dump(out, open(f'{D}/env.json', 'w'))
json.dump(TIMES, open(f'{D}/times.json', 'w'), indent=0)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{D}/patient_stem.wav', '-i', f'{D}/doctor_stem.wav', '-filter_complex',
                '[0][1]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000[o]', '-map', '[o]', f'{D}/dialogue.wav'], check=True)
for k, v in TIMES.items(): print(k, v[:2])
