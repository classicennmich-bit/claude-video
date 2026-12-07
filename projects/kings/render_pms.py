#!/usr/bin/env python3
"""Ahmed Osman vs Maati Bouabid — two prime ministers of Hassan II.

Same comparison layout as the Africa/Europe reel: two panels, caption, pointing
narrator. The two kings are drawn as faceless symbolic figures (fez + dark glasses
+ jellaba / golf club + patterned polo). Timings are placeholders until the VO exists.
"""
import argparse, math, os, sys
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
AE_DIR = os.path.join(HERE, "..", "africa-europe")
sys.path.insert(0, AE_DIR)
sys.path.insert(0, os.path.join(HERE, "..", "fez-documentary"))
import render as R  # noqa: E402
import render_cmp as C  # noqa: E402
from render import W, H, FPS, GOLD, INK, Overlay, win, ease, clamp  # noqa: E402

SS = R.SS
pop = C.pop


def is_num(w):
    return any(ch.isdigit() for ch in w)


def wfont(w, size):
    """Latin digits are missing from the Arabic font: numbers use the bold Latin font."""
    return R.font("bold", int(size * 0.9)) if is_num(w) else R.font("ar", int(size))


def mixed(d, x, y, txt, col, a, size, anchor="mm", stroke=4, colors=None):
    """Draw RTL text word by word (x,y in SS pixels), centred on x unless anchor is 'rm'."""
    words = txt.split()
    fs = [wfont(w, size) for w in words]
    ws = [f.getlength(w, direction=None if is_num(w) else "rtl") for f, w in zip(fs, words)]
    gap = size * 0.3
    tot = sum(ws) + gap * (len(words) - 1)
    xr = x + tot / 2 if anchor == "mm" else x
    for k, (w, f, wd) in enumerate(zip(words, fs, ws)):
        c = colors[k] if colors else col
        kw = {} if is_num(w) else dict(direction="rtl", language="ar")
        d.text((xr - wd, y), w, font=f, fill=c + (int(255 * a),), anchor="lm",
               stroke_width=int(stroke), stroke_fill=(4, 10, 22, int(230 * a)), **kw)
        xr -= wd + gap


def ar(ov, x, y, txt, col, a, size, anchor="mm", stroke=4):
    if a <= 0:
        return
    mixed(ov.d, x * SS, y * SS, txt, col, a, size * SS, anchor, stroke * SS)
M5C = (60, 120, 210)     # Osman accent (RNI blue)
H2C = (220, 120, 50)     # Bouabid accent (orange)
PANELS = {"R": (560, 1020), "L": (60, 520)}   # R = Mohammed V, L = Hassan II
PY0, PY1 = 250, 740

# (start, end, pose, caption)  — R = Mohammed V, L = Hassan II, O = both
OFF = 0.3   # voice-over start in the video; every time below is a VO word time
_B = [   # Badr VO word times
    (0.13, 2.48, "R", "الحزب ديال أخنوش، شكون أسسو؟"),
    (2.69, 5.04, "L", "وحزب آخر جا من بعدو بخمس سنين"),
    (5.18, 8.0, "O", "هادي قصة جوج رجال وصلو لنفس الكرسي"),
    (9.59, 12.72, "R", "أحمد عصمان تزاد فوجدة عام 1930"),
    (12.76, 15.04, "R", "قرا مع الحسن الثاني فالمدرسة المولوية"),
    (15.18, 17.84, "R", "وتزوج الأميرة للا نزهة، أخت الملك"),
    (17.98, 21.92, "R", "عام 1972 ولّا وزير أول، وبقى 7 سنين"),
    (22.12, 24.24, "R", "وفعهدو كانت المسيرة الخضراء"),
    (24.38, 28.16, "R", "وعام 1978 أسس التجمع الوطني للأحرار"),
    (28.2, 30.24, "R", "الحزب اللي كيترأسو أخنوش اليوم"),
    (30.52, 33.84, "L", "المعطي بوعبيد تزاد فكازا عام 1927"),
    (33.96, 37.52, "L", "محامي، وبدا مع اليسار فالاتحاد الوطني للقوات الشعبية"),
    (37.6, 40.56, "L", "عام 1958 ولّا وزير الشغل"),
    (40.63, 43.84, "L", "ومن بعد، بدّل الطريق وقرب من القصر"),
    (43.98, 47.12, "L", "عام 1979 خلف عصمان كوزير أول"),
    (47.2, 50.72, "L", "وعام 1983 أسس الاتحاد الدستوري"),
    (50.93, 52.4, "R", "واحد جا من قلب القصر"),
    (52.6, 55.44, "L", "والآخر جا من المعارضة ووصل للقصر"),
    (55.51, 57.04, "O", "شكون فيهم ربح فالأخير؟"),
    (57.24, 60.0, "O", "كتب فالكومنت، عصمان ولا بوعبيد؟"),
]
BEATS = [(x + OFF, y + OFF, p, c) for x, y, p, c in _B]
DUR = 62.0
V = lambda x: x + OFF


def beat_at(t):
    cur = None
    for b in BEATS:
        if b[0] - 0.05 <= t:
            cur = b
    return cur


# ---------------------------------------------------------------- figures (no faces)
def P(ox, oy, s, *xy):
    return [(ox + v * s if i % 2 == 0 else oy + v * s) * SS for i, v in enumerate(xy)]


def fig_m5(d, cx, cy, s, a):
    """Faceless figure: red fez, dark glasses, light jellaba with hood."""
    A = int(255 * a)
    K = (15, 15, 18, A)
    ox, oy = cx, cy
    # jellaba body
    body = [(-120, 230), (-95, 70), (-45, 35), (45, 35), (95, 70), (120, 230)]
    d.polygon([(ox * SS + x * s * SS, oy * SS + y * s * SS) for x, y in body], fill=(176, 180, 168, A), outline=K, width=int(4 * SS))
    d.line(P(ox, oy, s, 0, 60, 0, 230), fill=(120, 124, 115, A), width=int(4 * SS))          # front seam
    d.polygon([(ox * SS + x * s * SS, oy * SS + y * s * SS) for x, y in [(-45, 35), (0, 75), (45, 35)]],
              fill=(240, 240, 235, A), outline=K, width=int(3 * SS))                          # shirt collar
    d.polygon([(ox * SS + x * s * SS, oy * SS + y * s * SS) for x, y in [(-8, 45), (8, 45), (5, 90), (-5, 90)]], fill=(40, 40, 45, A))  # tie
    # head (blank)
    d.ellipse(P(ox, oy, s, -42, -70, 42, 30), fill=(214, 192, 165, A), outline=K, width=int(4 * SS))
    # sunglasses
    for gx in (-20, 20):
        d.rounded_rectangle(P(ox, oy, s, gx - 17, -32, gx + 17, -12), radius=int(7 * SS), fill=(20, 20, 24, A))
    d.line(P(ox, oy, s, -4, -26, 4, -26), fill=K, width=int(3 * SS))
    # fez
    d.polygon([(ox * SS + x * s * SS, oy * SS + y * s * SS) for x, y in [(-36, -58), (36, -58), (28, -128), (-28, -128)]],
              fill=M5C + (A,), outline=K, width=int(4 * SS))
    d.line(P(ox, oy, s, 0, -128, 30, -95), fill=K, width=int(4 * SS))                         # tassel


def fig_h2(d, cx, cy, s, a, swing=0.0):
    """Faceless figure: patterned polo, glove, golf club."""
    A = int(255 * a)
    K = (15, 15, 18, A)
    ox, oy = cx, cy
    # club (behind)
    ang = math.radians(-35 + 20 * swing)
    hx, hy = 70, 120
    ex, ey = hx - math.sin(ang) * 230, hy - math.cos(ang) * 230
    d.line(P(ox, oy, s, hx, hy, ex, ey), fill=(200, 205, 210, A), width=int(6 * SS))
    d.ellipse(P(ox, oy, s, ex - 16, ey - 10, ex + 16, ey + 10), fill=(60, 60, 65, A), outline=K, width=int(2 * SS))
    # body (polo)
    body = [(-110, 230), (-100, 70), (-45, 35), (45, 35), (100, 70), (110, 230)]
    pts = [(ox * SS + x * s * SS, oy * SS + y * s * SS) for x, y in body]
    d.polygon(pts, fill=(236, 214, 210, A), outline=K, width=int(4 * SS))
    for yy in range(60, 225, 16):                                                              # dot pattern
        for xx in range(-90, 95, 16):
            if abs(xx) < 100 - (230 - yy) * 0.05:
                d.ellipse(P(ox, oy, s, xx - 3, yy - 3, xx + 3, yy + 3), fill=(180, 70, 70, A))
    d.polygon([(ox * SS + x * s * SS, oy * SS + y * s * SS) for x, y in [(-40, 35), (0, 70), (40, 35)]],
              fill=(236, 214, 210, A), outline=K, width=int(3 * SS))                          # collar
    # arm + glove
    d.line(P(ox, oy, s, 70, 80, 70, 120), fill=(214, 192, 165, A), width=int(26 * s * SS))
    d.ellipse(P(ox, oy, s, 52, 104, 90, 140), fill=(250, 250, 250, A), outline=K, width=int(3 * SS))
    # head (blank) + side hair
    d.ellipse(P(ox, oy, s, -42, -70, 42, 30), fill=(205, 175, 145, A), outline=K, width=int(4 * SS))
    d.arc(P(ox, oy, s, -44, -50, 44, 20), 150, 210, fill=(150, 150, 150, A), width=int(8 * SS))
    d.arc(P(ox, oy, s, -44, -50, 44, 20), 330, 30, fill=(150, 150, 150, A), width=int(8 * SS))


# ---------------------------------------------------------------- icons
def chain(d, cx, cy, a):
    A = int(255 * a)
    for k in range(4):
        x = cx - 75 + k * 50
        d.rounded_rectangle([(x - 28) * SS, (cy - 16) * SS, (x + 28) * SS, (cy + 16) * SS], radius=int(16 * SS),
                            outline=(200, 200, 210, A), width=int(8 * SS))


def fist(d, cx, cy, a):
    A = int(255 * a)
    d.rounded_rectangle([(cx - 45) * SS, (cy - 35) * SS, (cx + 45) * SS, (cy + 40) * SS], radius=int(20 * SS),
                        fill=(214, 192, 165, A), outline=(15, 15, 18, A), width=int(4 * SS))
    for k in range(3):
        d.line([(cx - 25 + k * 22) * SS, (cy - 35) * SS, (cx - 25 + k * 22) * SS, (cy - 5) * SS], fill=(15, 15, 18, A), width=int(3 * SS))


HALF = {}
for _k, _n in (("R", "guy_right"), ("L", "guy_left"), ("O", "guy_open")):
    _g = Image.open(os.path.join(HERE, "assets", _n + ".png")).convert("RGBA").crop((0, 0, 400, 410))
    HALF[_k] = _g.resize((int(400 * 2.3), int(410 * 2.3)), Image.LANCZOS)   # waist-up, large
PHOTOS = {}
MASK = None


def photo(img, k, t, dim, sc):
    """Paste the user's photo into panel k with a slow push-in; dim when the other side is active."""
    global MASK
    if not PHOTOS:
        for kk, f in (("R", "osman.jpg"), ("L", "bouabid.jpg")):
            PHOTOS[kk] = Image.open(os.path.join(HERE, "assets", f)).convert("RGB")
    x0, x1 = PANELS[k]
    pw, ph = x1 - x0 - 8, PY1 - PY0 - 8
    src = PHOTOS[k]
    sw, sh = src.size
    z = (1.0 + 0.06 * (t / DUR)) * sc            # slow push-in, small pop when highlighted
    cw = sw / z
    ch = cw * ph / pw
    if ch > sh:
        ch = sh / z
        cw = ch * pw / ph
    left = (sw - cw) / 2
    top = (sh - ch) * 0.15
    crop = src.resize((pw, ph), Image.LANCZOS, box=(left, top, left + cw, top + ch))
    if False:
        g = np.asarray(crop.convert("L"), float)[..., None]
        crop = Image.fromarray(np.clip(g * np.array([1.05, 0.98, 0.86]) + 8, 0, 255).astype(np.uint8))
    if dim < 1:
        crop = Image.blend(Image.new("RGB", crop.size, (8, 18, 36)), crop, dim)
    if MASK is None:
        MASK = Image.new("L", (pw, ph), 0)
        ImageDraw.Draw(MASK).rounded_rectangle([0, 0, pw - 1, ph - 1], radius=22, fill=255)
    img.paste(crop, (x0 + 4, PY0 + 4), MASK)


def frame(i):
    t = i / FPS
    img = C.BG.copy()
    ov = Overlay()
    b = beat_at(t)
    side = b[2] if b and t < b[1] + 0.3 else "O"
    for k, name, col in [("R", "أحمد عصمان", M5C), ("L", "المعطي بوعبيد", H2C)]:
        x0, x1 = PANELS[k]
        hl = side == k
        on = hl or side == "O"
        ar(ov, (x0 + x1) / 2, 175, name, (255, 255, 255) if on else (150, 160, 175), 1, 66 if hl else 58)
        ImageDraw.Draw(img).rounded_rectangle([x0, PY0, x1, PY1], radius=26, fill=(8, 18, 36))
        ov.d.rounded_rectangle([x0 * SS, PY0 * SS, x1 * SS, PY1 * SS], radius=26 * SS,
                               outline=(GOLD if hl else (60, 80, 110)) + (255,), width=int((5 if hl else 2) * SS))
        cx = (x0 + x1) / 2
        dim = 1.0 if on else 0.45
        sc = 1.0 + (0.05 if hl else 0) + 0.04 * (1 - ease(clamp((t - (b[0] if b else 0)) / 0.25))) * hl
        photo(img, k, t, dim, sc)

    # ---- per-beat panel badges
    def badge(k, big, small, t0, t1, col=GOLD):
        a, s = pop(t, t0, t1)
        if a <= 0:
            return
        x0, x1 = PANELS[k]
        ov.d.rounded_rectangle([(x0 + 20) * SS, 575 * SS, (x1 - 20) * SS, 725 * SS], radius=20 * SS, fill=(4, 10, 22, int(215 * a)))
        ar(ov, (x0 + x1) / 2, 630, big, col, a, (70 if len(big) <= 9 else 50) * s)
        ar(ov, (x0 + x1) / 2, 695, small, INK, a, 32)

    badge("R", "الأحرار", "شكون أسسو؟", V(0.64), V(2.55), M5C)
    badge("L", "حزب آخر", "من بعدو بخمس سنين", V(2.96), V(5.1), H2C)
    badge("R", "1930", "تزاد فوجدة", V(11.36), V(12.75))
    badge("R", "المدرسة المولوية", "قرا مع الحسن الثاني", V(13.72), V(15.1))
    badge("R", "صهر الملك", "تزوج للا نزهة", V(16.84), V(17.9), M5C)
    badge("R", "7 سنين", "وزير أول من 1972 حتى 1979", V(19.84), V(22.0))
    badge("R", "1975", "المسيرة الخضراء", V(23.04), V(24.3))
    badge("R", "الأحرار", "1978", V(26.48), V(28.18), M5C)
    badge("R", "أخنوش", "كيترأسو اليوم", V(29.2), V(30.3))
    badge("L", "1927", "تزاد فكازا", V(32.24), V(33.9))
    badge("L", "محامي", "بدا مع اليسار", V(33.96), V(37.55), H2C)
    badge("L", "1958", "وزير الشغل", V(37.76), V(40.6))
    badge("L", "بدّل الطريق", "قرب من القصر", V(41.56), V(43.9), H2C)
    badge("L", "4 سنين", "وزير أول من 1979 حتى 1983", V(45.8), V(47.15))
    badge("L", "الاتحاد الدستوري", "1983", V(49.32), V(50.75), H2C)
    badge("R", "من القصر", "", V(51.52), V(52.45), M5C)
    badge("L", "للقصر", "من المعارضة", V(53.68), V(55.45), H2C)
    a, s = pop(t, V(56.12), V(57.1))
    ar(ov, W / 2, 495, "؟", GOLD, a, 200 * s, stroke=8)
    # hook: "same blood" bracket between the panels
    a, s = pop(t, V(8.0), V(9.55))
    if a > 0:
        ov.line([(250, 760), (250, 790), (830, 790), (830, 760)], GOLD, 4, a)
        ar(ov, W / 2, 790, "الوزير الأول", GOLD, a, 46 * s)
    # CTA vote bar
    if t > V(58.2):
        a = win(t, V(58.2), 99, 0.2, 0)
        for x, txt, col in [(790, "عصمان", M5C), (290, "بوعبيد", H2C)]:
            ov.d.rounded_rectangle([(x - 170) * SS, 590 * SS, (x + 170) * SS, 700 * SS], radius=30 * SS, fill=col + (int(235 * a),))
            ar(ov, x, 645, txt, (255, 255, 255), a, 54)

    # ---- caption with current word
    if b and t < b[1] + 0.3 and not (V(8.0) < t < V(9.55)):
        words = b[3].split()
        L = np.cumsum([0] + [len(w) + 2 for w in words])
        wt = b[0] + L / L[-1] * (b[1] - b[0])
        cur = int(np.clip(np.searchsorted(wt, t, side="right") - 1, 0, len(words) - 1))
        ca = win(t, b[0] - 0.05, b[1] + 0.3, 0.06, 0.15)
        mixed(ov.d, W / 2 * SS, 815 * SS, b[3], (255, 255, 255), ca, 44 * SS, stroke=3 * SS,
              colors=[GOLD if k == cur else (255, 255, 255) for k in range(len(words))])

    out = ov.compose(img).convert("RGBA")
    pose = side
    tchange = max([bb[0] for bb in BEATS if bb[0] <= t] or [0])
    jump = (1 - ease((t - tchange) / 0.18)) * 18
    g = HALF[pose]
    gx = W // 2 - g.width // 2 + (30 if pose == "R" else -30 if pose == "L" else 0)
    gy = H - g.height + 20 + int(math.sin(t * 2 * math.pi * 0.9) * 5 - jump)
    out.alpha_composite(g, (gx, gy))
    return out.convert("RGB").tobytes()


def render_full():
    import subprocess
    from multiprocessing import Pool
    import render_ae as AE
    os.makedirs(os.path.join(HERE, "build"), exist_ok=True)
    AE.DUR = DUR
    AE.CUTS = []
    AE.PUNCH = [(b[0], 0) for b in BEATS] + [(V(16.84), 1), (V(41.56), 1), (V(56.12), 1)]
    wav = os.path.join(HERE, "build", "music.wav")
    AE.synth(wav)
    silent = os.path.join(HERE, "build", "video.mp4")
    nf = int(DUR * FPS)
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                           "-pix_fmt", "yuv420p", silent], stdin=subprocess.PIPE)
    with Pool(os.cpu_count(), initializer=C.load) as pool:
        for k, buf in enumerate(pool.imap(frame, range(nf), chunksize=4)):
            ff.stdin.write(buf)
            if k % 300 == 0:
                print("frame", k, "/", nf, flush=True)
    ff.stdin.close(); ff.wait()
    ms = int(OFF * 1000)
    fc = (f"[2:a]adelay={ms}|{ms},aformat=channel_layouts=stereo,aresample=48000,loudnorm=I=-16:TP=-1.5,asplit=2[vo][sc];"
          "[1:a]volume=0.55[m];[m][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[bed];"
          "[bed][vo]amix=inputs=2:normalize=0,alimiter=limit=0.95,afade=t=out:st=" + str(DUR - 1) + ":d=1[a]")
    out = os.path.join(HERE, "out", "osman_bouabid.mp4")
    subprocess.check_call(["ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", wav, "-i",
                           os.path.join(HERE, "vo", "badr_pm.mp3"), "-filter_complex", fc, "-map", "0:v", "-map", "[a]",
                           "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", str(DUR), "-movflags", "+faststart", out])
    print("done:", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", nargs="*", type=float, default=[1.5, 4.5, 9.2, 12.5, 15, 17.8, 21.8, 24, 27.8, 30, 33.5, 36, 40, 43, 46.8, 50.5, 52.3, 55.2, 56.9, 59.5])
    ap.add_argument("--full", action="store_true")
    args = ap.parse_args()
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    if args.full:
        render_full()
        sys.exit()
    C.load()
    ims = []
    for s in args.preview:
        im = Image.frombytes("RGB", (W, H), frame(int(s * FPS)))
        im.save(os.path.join(HERE, "out", f"pm_{s:05.1f}.png"))
        ims.append(im.resize((270, 480)))
    c = 5
    r = (len(ims) + c - 1) // c
    sheet = Image.new("RGB", (270 * c, 480 * r))
    for k, im in enumerate(ims):
        sheet.paste(im, ((k % c) * 270, (k // c) * 480))
    sheet.save(os.path.join(HERE, "out", "pm_sheet.png"))
    print("ok")
