"""Turn the ElevenLabs Fahad word timings into vo_words.json (same 91-word indexing as the script) and a per-frame mouth envelope."""
import json, subprocess, sys, array, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = json.load(open(sys.argv[1]))  # list of {text,start,end}
words = [w for w in src if not w['text'].startswith('[') and not w['text'].endswith(']')]
out = []
for w in words:
    t, d, txt = w['start'], w['end'] - w['start'], w['text'].strip('،.؟!…')
    if txt == 'FerriaMed':  # keep the script's two-token indexing (فيريا ميد)
        out += [{'t': t, 'd': d / 2, 'w': 'فيريا'}, {'t': t + d / 2, 'd': d / 2, 'w': 'ميد'}]
    else:
        out.append({'t': round(t, 3), 'd': round(d, 3), 'w': txt})
assert len(out) == 91, len(out)
json.dump(out, open(f'{ROOT}/public/audio/vo_words.json', 'w'), ensure_ascii=False, indent=0)
# vo.wav, loudness-normalised
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{ROOT}/public/audio/vo_fahad.mp3', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '48000', f'{ROOT}/public/audio/vo.wav'], check=True)
# mouth envelope: RMS per 1/30 s frame of the VO, 0..1
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{ROOT}/public/audio/vo.wav', '-ac', '1', '-ar', '24000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
a = array.array('h', raw); n = 800
env = []
for i in range(0, len(a), n):
    seg = a[i:i + n]; env.append((sum(x * x for x in seg) / max(1, len(seg))) ** 0.5)
m = sorted(env)[int(len(env) * 0.97)] or 1
json.dump([round(min(1, e / m), 3) for e in env], open(f'{ROOT}/public/audio/vo_env.json', 'w'))
print(len(out), 'words;', len(env), 'env frames')
