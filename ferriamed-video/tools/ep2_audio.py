"""Episode 2: cut the two ElevenLabs takes into lines, place them on a 45 s timeline,
write the dialogue stems and per-speaker mouth envelopes (30 fps)."""
import array, json, os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = f'{ROOT}/public/ep2'
# (speaker, source start, source end, timeline start)
LINES = [
    ('patient', 0.25, 4.42, 0.3),     # دكتور، ودي أفهم… كيف تتم عملية زراعة الشعر؟
    ('doctor', 0.26, 5.30, 4.73),     # أكيد! أول شي نقيّم حالتك…
    ('patient', 4.90, 6.92, 10.0),    # طيب، ومن وين تجيبون الشعر؟
    ('doctor', 5.64, 13.70, 12.25),   # المنطقة المانحة… FUE
    ('patient', 7.14, 7.80, 20.62),   # وبعدين؟
    ('doctor', 13.79, 18.17, 21.5),   # نزرعها بدقة…
    ('patient', 7.98, 9.92, 26.2),    # وبعد العملية، وش يصير؟
    ('doctor', 18.29, 26.49, 28.4),   # طبيعي الشعر المزروع يتساقط… كل حالة تختلف
    ('patient', 10.22, 12.24, 36.95), # يعني الرحلة تبدأ من هنا!
    ('doctor', 26.55, 30.24, 39.2),   # بالضبط. في فيريا ميد، رحلتك تبدأ بالفهم
]
TOTAL = 45.0
def stem(who):
    ins, parts = [], []
    for i, (s, a, b, t) in enumerate([l for l in LINES if l[0] == who]):
        ins += ['-i', f'{D}/{who}.mp3']
        d = int(t * 1000)
        parts.append(f'[{i}]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={b - a - 0.05:.3f}:d=0.05,adelay={d}|{d}[a{i}]')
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
out = {}
for who in ('patient', 'doctor'):
    out[who] = env(stem(who))
json.dump(out, open(f'{D}/env.json', 'w'))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{D}/patient_stem.wav', '-i', f'{D}/doctor_stem.wav', '-filter_complex',
                '[0][1]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000[o]', '-map', '[o]', f'{D}/dialogue.wav'], check=True)
print({k: len(v) for k, v in out.items()})
