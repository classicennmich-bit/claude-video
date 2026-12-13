"""Generates the Saudi Arabic voice-over with Microsoft's ar-SA-HamedNeural voice (edge-tts),
and writes word timings to public/audio/vo_words.json."""
import asyncio, json, os
import certifi
if os.environ.get("SSL_CERT_FILE"): certifi.where = lambda: os.environ["SSL_CERT_FILE"]  # behind a TLS proxy
import edge_tts
here = os.path.dirname(os.path.abspath(__file__))
pub = os.path.join(here, '..', 'public', 'audio')
async def main():
    text = open(os.path.join(here, 'script_ar.txt'), encoding='utf-8').read()
    com = edge_tts.Communicate(text, 'ar-SA-HamedNeural', rate='+20%', pitch='-2Hz', boundary='WordBoundary')
    words = []
    with open(os.path.join(pub, 'vo_hamed.mp3'), 'wb') as f:
        async for c in com.stream():
            if c['type'] == 'audio': f.write(c['data'])
            elif c['type'] == 'WordBoundary':
                words.append({'t': c['offset'] / 1e7, 'd': c['duration'] / 1e7, 'w': c['text']})
    json.dump(words, open(os.path.join(pub, 'vo_words.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(len(words), words[-1])
asyncio.run(main())

# --- tighten sentence pauses to keep the read punchy and continuous (no gaps) ---
import re, subprocess
SR = 48000
src = os.path.join(pub, 'vo_hamed.mp3')
log = subprocess.run(['ffmpeg', '-i', src, '-af', 'silencedetect=n=-40dB:d=0.3', '-f', 'null', '-'], capture_output=True, text=True).stderr
starts = [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', log)]
ends = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', log)]
KEEP = 0.28
cuts = [(s + KEEP / 2, e - KEEP / 2) for s, e in zip(starts, ends) if s > 0.05 and e - s > KEEP]
words = json.load(open(os.path.join(pub, 'vo_words.json'), encoding='utf-8'))
def remap(t):
    return t - sum(min(b, max(a, t)) - a for a, b in cuts)
for w in words: w['t'] = round(remap(w['t']), 3)
keep, prev = [], 0.0
for a, b in cuts: keep.append(f"between(t,{prev},{a})"); prev = b
keep.append(f"gte(t,{prev})")
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', f"aselect='{'+'.join(keep)}',asetpts=N/SR/TB,loudnorm=I=-16:TP=-1.5", '-ar', str(SR), os.path.join(pub, 'vo.wav')], check=True)
json.dump(words, open(os.path.join(pub, 'vo_words.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('tightened', len(cuts), 'pauses; last word', words[-1])
