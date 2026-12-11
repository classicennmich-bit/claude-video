"""Builds the commercial music bed and the SFX stem (separate WAVs), timed to the voice-over.
Original synthesis — no samples. Needs numpy + scipy. Run tools/make_vo.py first."""
import json, os, wave
import numpy as np
from scipy.signal import butter, lfilter

SR = 48000; DUR = 45.0; N = int(SR * DUR); OFF = 0.4
here = os.path.dirname(os.path.abspath(__file__)); pub = os.path.join(here, '..', 'public', 'audio')
W = [w['t'] + OFF for w in json.load(open(os.path.join(pub, 'vo_words.json'), encoding='utf-8'))]
wt = lambda i: W[i]
# shot boundaries — keep in sync with src/theme.ts SHOTS
CUTS = {'pillow': wt(7) - .05, 'comb': wt(11) - .05, 'mirror': wt(13) - .05, 'dive': wt(19) - .1, 'micro': wt(26) - .2,
        'causes': wt(54) - .1, 'diag': wt(66) - .1, 'journey': wt(75) - .1, 'reveal': wt(86) - .15}
rng = np.random.default_rng(11); t = np.arange(N) / SR

def lp(x, f, o=2): b, a = butter(o, f / (SR / 2)); return lfilter(b, a, x)
def hp(x, f, o=2): b, a = butter(o, f / (SR / 2), 'high'); return lfilter(b, a, x)
def bp(x, f1, f2): b, a = butter(2, [f1 / (SR / 2), f2 / (SR / 2)], 'band'); return lfilter(b, a, x)
def add(buf, at, sig, g=1.0):
    i = int(at * SR)
    if i >= N: return
    n = min(len(sig), N - i); buf[i:i + n] += sig[:n] * g
def save(name, x):
    x = np.clip(x, -1, 1); s = (np.stack([x, x], 1) * 32767).astype('<i2')
    with wave.open(os.path.join(pub, name), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(s.tobytes())
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

BPM = 112; B = 60 / BPM; BAR = 4 * B
# --- instruments ---
def kick():
    n = int(.35 * SR); tt = np.arange(n) / SR
    f = 48 + 110 * np.exp(-tt * 28); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-tt * 7.5) * 0.95 + rng.standard_normal(n) * np.exp(-tt * 300) * 0.15
def clap():
    n = int(.25 * SR); tt = np.arange(n) / SR; x = bp(rng.standard_normal(n), 900, 4000)
    env = np.exp(-tt * 22) + 0.6 * np.exp(-np.abs(tt - .012) * 400) + 0.5 * np.exp(-np.abs(tt - .024) * 400)
    return x * env * 0.5
def hat(open_=False):
    n = int((.18 if open_ else .05) * SR); tt = np.arange(n) / SR
    return hp(rng.standard_normal(n), 7000) * np.exp(-tt * (18 if open_ else 90)) * 0.22
def saw(f, n, det=(-0.08, 0.0, 0.08)):
    tt = np.arange(n) / SR
    return sum(2 * ((tt * f * 2 ** (d / 12)) % 1) - 1 for d in det) / len(det)
def stab(notes, l=.32):
    n = int(l * SR); tt = np.arange(n) / SR
    x = sum(saw(hz(m), n) for m in notes) / len(notes)
    return lp(x, 2600) * np.exp(-tt * 7) * 0.32
def bass(m, l):
    n = int(l * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * hz(m) * tt) + 0.35 * lp(saw(hz(m), n, (0,)), 500)
    return x * np.minimum(1, tt / .005) * np.exp(-tt * 1.8) * 0.42
def pluck(m):
    n = int(.4 * SR); tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * hz(m) * tt) + .3 * np.sin(4 * np.pi * hz(m) * tt)) * np.exp(-tt * 9) * 0.16

# progression (A minor-ish, uplifting): Am  F  C  G
PROG = [(57, [69, 72, 76]), (53, [65, 69, 72]), (48, [67, 72, 76]), (55, [67, 71, 74])]
ARP = [0, 2, 1, 2]

drums = np.zeros(N); music = np.zeros(N)
start, end_groove = 0.0, CUTS['reveal'] + BAR * 1.5
kick_on = lambda x: (CUTS['pillow'] - 0.02 <= x < CUTS['dive'] + 1.0) or (CUTS['micro'] <= x < end_groove)
beat = 0
x = start
while x < DUR - 0.8:
    bar = int(x / BAR); step = int(round((x % BAR) / (B / 2)))  # 8th-note step 0..7
    root, ch = PROG[bar % 4]
    if step == 0:
        add(music, x, bass(root - 12, BAR * 0.95))
        if x >= CUTS['pillow'] - 0.02: add(music, x, stab(ch, .5), 0.9)
    if step in (3, 6) and x >= CUTS['pillow']: add(music, x, stab(ch), 0.75)
    add(music, x, pluck(ch[ARP[step % 4]] + (12 if step % 2 else 0)), 0.8 if x < CUTS['pillow'] else 0.55)
    if kick_on(x):
        if step % 2 == 0: add(drums, x, kick())
        if step in (2, 6): add(drums, x, clap())
        add(drums, x, hat(step % 2 == 1 and step == 7), 1.0 if step % 2 else 0.6)
    x += B / 2

# risers into the dive impact and into the reveal
def riser(a, b):
    n = int((b - a) * SR); tt = np.arange(n) / n
    noise = rng.standard_normal(n); y = np.zeros(n)
    seg = 2400
    for i in range(0, n, seg):
        f = 400 + 7000 * tt[i] ** 2
        y[i:i + seg] = lp(noise[i:i + seg], min(f, 20000))
    tone = np.sin(2 * np.pi * np.cumsum(220 + 660 * tt ** 2) / SR) * 0.15
    return (y * 0.6 + tone) * tt ** 1.6
music_risers = np.zeros(N)
add(music_risers, CUTS['micro'] - 2.4, riser(CUTS['micro'] - 2.4, CUTS['micro']), 0.5)
add(music_risers, CUTS['reveal'] - 1.6, riser(CUTS['reveal'] - 1.6, CUTS['reveal']), 0.5)
# final sustained chord + tail
n = int(4.5 * SR); tt = np.arange(n) / SR
pad = sum(np.sin(2 * np.pi * hz(m) * tt) for m in (57, 64, 69, 72, 76)) / 5
add(music, end_groove - 0.05, pad * np.minimum(1, tt / .05) * np.exp(-tt * 0.6) * 0.35)

mix = lp(music, 9000) + drums + music_risers
# sidechain pump from the kick + duck under the voice
pump = np.ones(N)
env = np.abs(drums); env = lp(env, 12)
pump -= np.clip(env * 2.2, 0, 0.35)
vo = np.frombuffer(open(os.path.join(pub, 'vo.wav'), 'rb').read()[44:], dtype='<i2').astype(float) / 32768
vo = vo[::2] if len(vo) > 1 else vo
vo_env = np.zeros(N); i0 = int(OFF * SR); vo_env[i0:i0 + len(vo)] = np.abs(vo[:N - i0])
vo_env = lp(vo_env, 4)
duck = 1 - np.clip(vo_env * 14, 0, 0.5)
mix = mix * pump * duck
mix *= np.clip((DUR - t) / 0.6, 0, 1)
mix = np.tanh(mix * 1.4) * 0.6
save('music.wav', mix)

# --- SFX ---
sfx = np.zeros(N)
def whoosh(l=.45):
    n = int(l * SR); tt = np.arange(n) / n
    return bp(rng.standard_normal(n), 500, 5000) * np.sin(np.pi * tt) ** 2 * 0.5
def impact():
    n = int(1.6 * SR); tt = np.arange(n) / SR
    boom = np.sin(2 * np.pi * np.cumsum(40 + 80 * np.exp(-tt * 12)) / SR) * np.exp(-tt * 3)
    return boom * 0.8 + lp(rng.standard_normal(n), 3000) * np.exp(-tt * 9) * 0.4
def popfx(f=900):
    n = int(.12 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f + 1200 * np.exp(-tt * 40)) / SR) * np.exp(-tt * 35) * 0.35
def tick():
    n = int(.05 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * 3200 * tt) * np.exp(-tt * 90) * 0.18
def bubble():
    n = int(.15 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * (300 + rng.random() * 400) * tt * (1 + tt * 4)) * np.exp(-tt * 30) * 0.08
for k, c in CUTS.items():
    if k in ('micro', 'reveal'): add(sfx, c - 0.02, impact(), 0.9)
    else: add(sfx, c - 0.2, whoosh(), 0.8)
for w in (40, 41, 42): add(sfx, wt(w), bubble() * 3)
for w in (62, 63, 64, 65): add(sfx, wt(w), popfx(800 + w * 5))          # cause cards
for w in (80, 81, 84, 85): add(sfx, wt(w), popfx(1100))                 # journey nodes
for w in (27, 30, 31, 70, 71, 72, 48, 52): add(sfx, wt(w), tick())      # labels
add(sfx, wt(76) - 0.1, popfx(1400), 1.2)                                # logo chip
add(sfx, wt(90) + 0.9, popfx(1000), 1.2)                                # CTA
for k in range(40): add(sfx, CUTS['micro'] + rng.random() * (CUTS['causes'] - CUTS['micro']), bubble())
save('sfx.wav', sfx)
print('music + sfx built; cuts', {k: round(v, 2) for k, v in CUTS.items()})
