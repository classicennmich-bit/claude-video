#!/usr/bin/env python3
"""Africa vs Europe — side-by-side comparison with a pointing cartoon narrator.

Layout (1080x1920): two continent panels on top (Europe left, Africa right),
a short caption in the middle, the narrator at the bottom pointing at whichever
side the voice is talking about. Every event is keyed to a word of the voice-over.
"""
import argparse, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "fez-documentary"))
import render as R  # noqa: E402
import render_ae as AE  # noqa: E402
from render import W, H, FPS, GOLD, INK, Overlay, win, ease, clamp, font, catmull  # noqa: E402

OFF = 0.2           # voice-over start offset
DUR = 42.0
NF = int(DUR * FPS)
EUC, AFC = AE.EUC, AE.AFC
SS = R.SS

# word-level beats: (start, end, pose, caption)   pose: R=Africa (right), L=Europe (left), O=open hands
BEATS = [
    (0.29, 1.20, "R", "هادي إفريقيا"),
    (1.28, 2.30, "L", "وهادي أوروبا"),
    (2.40, 4.25, "O", "بيناتهم غير ١٤ كيلومتر"),
    (4.32, 5.50, "O", "ولكن شوف الفرق"),
    (5.65, 6.90, "O", "فالخريطة ديال المدرسة"),
    (6.96, 8.70, "L", "أوروبا كتبان قد إفريقيا"),
    (9.00, 10.10, "O", "ولكن هادي خدعة"),
    (10.20, 12.42, "R", "إفريقيا كبر من أوروبا ٣ مرات"),
    (12.56, 15.10, "R", "إفريقيا فيها قريب مليار ونص"),
    (15.28, 17.50, "L", "وأوروبا؟ غير ٧٥٠ مليون"),
    (17.52, 19.98, "R", "نص الأفارقة تحت ١٩ عام"),
    (20.08, 22.26, "L", "وأوروبا؟ المعدل فوق ٤٠"),
    (22.38, 24.54, "R", "إفريقيا فيها الصحرا الكبرى والنيل"),
    (24.56, 26.95, "L", "وأوروبا فيها جبال الألب والجزر"),
    (26.99, 29.99, "R", "إفريقيا كيقطعها خط الاستواء والجو سخون"),
    (30.03, 32.42, "L", "وأوروبا فالشمال والجو بارد"),
    (32.48, 34.86, "O", "ولكن بجوج تلاقاو فجبل طارق"),
    (34.88, 37.90, "O", "وتبادلو التجارة والعلم لآلاف السنين"),
]
BEATS = [(a + OFF, b + OFF, p, c) for a, b, p, c in BEATS]
T = lambda s: s + OFF  # word time -> video time

PANEL_Y0, PANEL_Y1 = 250, 740
PANELS = {"L": (60, 520), "R": (560, 1020)}  # x ranges

# ------------------------------------------------------------- continents
CONT = {  # region polygon, centre lon, centre lat
    "R": (AE.AFRICA_REG, 17.0, 1.5),
    "L": (AE.EUROPE_REG, 14.0, 53.0),
}
FIT = {"R": 6.0, "L": 10.5}   # px per degree when each fills its panel
TRUE = 6.0                    # common scale for the "true size" beat

_mask_cache = {}


def proj(side, lon, lat, scale):
    reg, lon0, lat0 = CONT[side]
    x0, x1 = PANELS[side]
    cx, cy = (x0 + x1) / 2, (PANEL_Y0 + PANEL_Y1) / 2 + 10
    lon, lat = np.asarray(lon, float), np.asarray(lat, float)
    return cx + (lon - lon0) * np.cos(np.radians(lat)) * scale, cy - (lat - lat0) * scale


def continent(side, scale):
    key = (side, round(scale, 1))
    if key in _mask_cache:
        return _mask_cache[key]
    land = Image.new("L", (W * 2, H * 2), 0)
    d = ImageDraw.Draw(land)
    for r in AE.rings():
        x, y = proj(side, r[:, 0], r[:, 1], scale)
        if x.max() < 0 or x.min() > W or y.max() < 0 or y.min() > H:
            continue
        d.polygon(list(zip(x * 2, y * 2)), fill=255)
    reg = AE.EUROPE_REG if side == "L" else AE.AFRICA_REG
    dense = []
    for a, b in zip(reg, reg[1:] + reg[:1]):
        for u in np.linspace(0, 1, 40, endpoint=False):
            dense.append((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u))
    dense = np.array(dense)
    rx, ry = proj(side, dense[:, 0], dense[:, 1], scale)
    rm = Image.new("L", land.size, 0)
    ImageDraw.Draw(rm).polygon(list(zip(rx * 2, ry * 2)), fill=255)
    m = ImageChops.multiply(land, rm).resize((W, H), Image.LANCZOS)
    if len(_mask_cache) > 40:
        _mask_cache.clear()
    _mask_cache[key] = m
    return m


# ------------------------------------------------------------- assets
BG = None
GUY = {}


def load():
    global BG
    R.load_levels()
    y = np.linspace(0, 1, H)[:, None]
    base = np.array([10, 20, 40]) * (1 - y) + np.array([16, 32, 60]) * y
    smoke = R.fbm((H, W), 256, 77, 6)[..., None]
    bg = base[:, None, :] * (0.8 + 0.45 * smoke)
    BG = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8))
    for k, f in [("R", "guy_right.png"), ("L", "guy_left.png"), ("O", "guy_open.png")]:
        g = Image.open(os.path.join(HERE, "assets", f)).convert("RGBA")
        s = 1080 / g.height
        GUY[k] = g.resize((int(g.width * s), int(g.height * s)), Image.LANCZOS)


def beat_at(t):
    cur = None
    for b in BEATS:
        if b[0] - 0.05 <= t:
            cur = b
    return cur


# ------------------------------------------------------------- drawing
def ar(ov, x, y, txt, col, a, size, anchor="mm", stroke=4):
    if a <= 0:
        return
    ov.d.text((x * SS, y * SS), txt, font=font("ar", int(size) * SS), fill=col + (int(255 * a),), anchor=anchor,
              direction="rtl", language="ar", stroke_width=int(stroke * SS), stroke_fill=(4, 10, 22, int(230 * a)))


def pop(t, t0, t1=1e9):
    a = win(t, t0, t1, 0.08, 0.25)
    return a, 1 + 0.35 * (1 - ease((t - t0) / 0.18))


def frame(i):
    t = i / FPS
    img = BG.copy()
    ov = Overlay()
    b = beat_at(t)
    side_on = b[2] if b and t < b[1] + 0.4 else "O"
    end = win(t, T(37.9), 99, 0.6, 0)

    # ---- titles over the panels
    for side, name, col in [("L", "أوروبا", EUC), ("R", "إفريقيا", AFC)]:
        x0, x1 = PANELS[side]
        on = side_on == side or side_on == "O"
        ar(ov, (x0 + x1) / 2, 175, name, (255, 255, 255) if on else (150, 160, 175), 1 - end, 84 if side_on == side else 72)

    # ---- panels
    true_m = ease(clamp((t - T(10.23)) / 0.6)) * (1 - ease(clamp((t - T(12.4)) / 0.5)))
    school = win(t, T(5.65), T(8.9), 0.3, 0.3)
    for side in ("L", "R"):
        x0, x1 = PANELS[side]
        hl = side_on == side
        a = 1 - end
        ImageDraw.Draw(img).rounded_rectangle([x0, PANEL_Y0, x1, PANEL_Y1], radius=26, fill=(8, 18, 36))
        ov.d.rounded_rectangle([x0 * SS, PANEL_Y0 * SS, x1 * SS, PANEL_Y1 * SS], radius=26 * SS,
                               outline=(GOLD if hl else (60, 80, 110)) + (int(255 * a),), width=int((5 if hl else 2) * SS))
        sc = FIT[side]
        if side == "L":
            sc = sc * (1 + 0.25 * school) * (1 - true_m) + TRUE * true_m
        m = continent(side, sc)
        clip = Image.new("L", (W, H), 0)
        ImageDraw.Draw(clip).rounded_rectangle([x0 + 4, PANEL_Y0 + 4, x1 - 4, PANEL_Y1 - 4], radius=24, fill=255)
        m = ImageChops.multiply(m, clip)
        col = EUC if side == "L" else AFC
        dim = 1.0 if (hl or side_on == "O") else 0.6
        fillc = tuple(int(c * dim) for c in col)
        img.paste(Image.new("RGB", (W, H), fillc), (0, 0), m.point(lambda v: int(v * a)))

    # ---- per-word panel events
    def num(side, text, sub, t0, t1):
        a, s = pop(t, T(t0), T(t1))
        x0, x1 = PANELS[side]
        if a > 0:
            ov.d.rounded_rectangle([(x0 + 20) * SS, 560 * SS, (x1 - 20) * SS, 725 * SS], radius=20 * SS, fill=(4, 10, 22, int(200 * a)))
        ar(ov, (x0 + x1) / 2, 615, text, GOLD, a, 72 * s)
        ar(ov, (x0 + x1) / 2, 685, sub, INK, a, 30)

    # 14 km badge between the panels
    a, s = pop(t, T(3.16), T(5.5))
    ar(ov, W / 2, 495, "١٤ كلم", GOLD, a, 80 * s, stroke=6)
    a, s = pop(t, T(5.65), T(8.8))
    if a > 0:
        ar(ov, PANELS["L"][0] + 230, 700, "خريطة المدرسة", INK, a, 32)
    # trick stamp
    a, s = pop(t, T(9.56), T(10.3))
    if a > 0:
        ar(ov, W / 2, 500, "خدعة", (235, 60, 50), a, 150 * s, stroke=8)
    a, s = pop(t, T(11.6), T(12.5))
    ar(ov, PANELS["R"][0] + 230, 640, "٣ مرات", GOLD, a, 90 * s, stroke=6)
    if true_m > 0.5:
        ar(ov, PANELS["L"][0] + 230, 700, "الحجم الحقيقي", INK, win(t, T(10.6), T(12.6), 0.2, 0.2), 32)
    num("R", "١٫٥ مليار", "نسمة تقريباً", 13.6, 17.5)
    num("L", "٧٥٠ مليون", "نسمة تقريباً", 16.24, 20.0)
    num("R", "١٩ عام", "نص السكان تحت هاد العمر", 19.16, 22.3)
    num("L", "فوق ٤٠", "المعدل ديال العمر", 21.68, 22.4)
    # Sahara + Nile
    if T(23.04) <= t < T(27.0):
        a = win(t, T(23.04), T(26.95), 0.15, 0.3)
        sx, sy = proj("R", np.array([p[0] for p in AE.SAHARA]), np.array([p[1] for p in AE.SAHARA]), FIT["R"])
        ov.poly(list(zip(sx, sy)), (255, 225, 150), 0.35 * a, outline=(255, 255, 255), ow=2)
        x, y = proj("R", 5, 23, FIT["R"])
        ar(ov, float(x), float(y), "الصحرا", (60, 35, 10), a, 34, stroke=0)
        pn = ease(clamp((t - T(23.84)) / 0.7))
        if pn > 0:
            nx, ny = proj("R", np.array([p[0] for p in AE.NILE]), np.array([p[1] for p in AE.NILE]), FIT["R"])
            sub, _ = R.partial(np.stack([nx, ny], 1), pn)
            ov.line([tuple(q) for q in sub], (40, 120, 220), 5, a)
            x, y = proj("R", 38, 18, FIT["R"])
            ar(ov, float(x), float(y), "النيل", (150, 205, 245), a * pn, 34)
    # Alps + islands
    for (lo, la), nm, t0 in [((10, 46.3), "الألب", 25.44), ((-2.5, 54), "الجزر", 26.24)]:
        a, s = pop(t, T(t0), T(29.9))
        if a > 0:
            x, y = proj("L", lo, la, FIT["L"])
            ov.dot(float(x), float(y), 9, (255, 255, 255), a, outline=(20, 20, 20), ow=2)
            ar(ov, float(x), float(y) - 34, nm, INK, a, 34 * s)
    # equator + hot / cold
    if T(28.0) <= t < T(32.5):
        a = win(t, T(28.0), T(32.42), 0.1, 0.3)
        x0, x1 = PANELS["R"]
        _, ye = proj("R", 0, 0, FIT["R"])
        pe = ease(clamp((t - T(28.0)) / 0.5))
        ov.line([(x0 + 10, float(ye)), (x0 + 10 + (x1 - x0 - 20) * pe, float(ye))], GOLD, 4, a)
        ar(ov, x1 - 20, float(ye) - 26, "خط الاستواء", GOLD, a * pe, 28, anchor="rm")
    a, s = pop(t, T(29.36), T(30.2))
    ar(ov, PANELS["R"][0] + 230, 640, "سخون", (255, 150, 80), a, 80 * s, stroke=6)
    a, s = pop(t, T(31.84), T(32.6))
    ar(ov, PANELS["L"][0] + 230, 640, "بارد", (140, 200, 255), a, 80 * s, stroke=6)
    # meeting: arrows between panels
    if T(33.6) <= t < T(37.9):
        a = win(t, T(33.6), T(37.9), 0.2, 0.4)
        pr = ease(clamp((t - T(33.6)) / 0.6))
        y = 495
        ov.line([(W / 2 - 40 * pr, y - 14), (W / 2 + 40 * pr, y - 14)], GOLD, 6, a)
        ov.line([(W / 2 - 40 * pr, y + 14), (W / 2 + 40 * pr, y + 14)], EUC, 6, a)
        ar(ov, W / 2, 400, "جبل طارق", GOLD, win(t, T(34.32), T(37.9), 0.1, 0.3), 54)

    # ---- caption (small, middle — current word in gold)
    if b and t < b[1] + 0.3 and end <= 0:
        words = b[3].split()
        L = np.cumsum([0] + [len(w_) + 2 for w_ in words])
        wt = b[0] + L / L[-1] * (b[1] - b[0])
        cur = int(np.clip(np.searchsorted(wt, t, side="right") - 1, 0, len(words) - 1))
        fnt = font("ar", 44 * SS)
        widths = [fnt.getlength(w_, direction="rtl") for w_ in words]
        gap = 14 * SS
        x = (W * SS + sum(widths) + gap * (len(words) - 1)) / 2
        yy = 815 * SS
        ca = win(t, b[0] - 0.05, b[1] + 0.3, 0.06, 0.15)
        for k, (w_, wd) in enumerate(zip(words, widths)):
            ov.d.text((x - wd, yy), w_, font=fnt, fill=(GOLD if k == cur else (255, 255, 255)) + (int(255 * ca),), anchor="lm",
                      direction="rtl", language="ar", stroke_width=int(3 * SS), stroke_fill=(4, 10, 22, 220))
            x -= wd + gap

    # ---- end card
    if end > 0:
        rise = (1 - ease((t - T(37.9)) / 1.0)) * 20
        ar(ov, W / 2, 330 + rise, "إفريقيا", AFC, end, 120)
        ar(ov, W / 2, 440 + rise, "و", INK, end, 70)
        ar(ov, W / 2, 545 + rise, "أوروبا", EUC, end, 120)
        ov.line([(W / 2 - 120 * end, 640 + rise), (W / 2 + 120 * end, 640 + rise)], GOLD, 2, end)
        ar(ov, W / 2, 710 + rise, "١٤ كيلومتر، وتاريخ واحد", GOLD, end, 56)

    out = ov.compose(img)
    # ---- narrator: pose follows the side being talked about, small bob + pop on change
    pose = b[2] if b and t < b[1] + 0.4 else "O"
    if end > 0:
        pose = "O"
    tchange = max([bb[0] for bb in BEATS if bb[0] <= t] or [0])
    jump = (1 - ease((t - tchange) / 0.18)) * 18
    bob = math.sin(t * 2 * math.pi * 0.9) * 5
    g = GUY[pose]
    gx = W // 2 - g.width // 2 + (30 if pose == "R" else -30 if pose == "L" else 0)
    gy = H - g.height + 40 + int(bob - jump)
    sh = Image.new("RGBA", g.size, (0, 0, 0, 0))
    sh.putalpha(g.getchannel("A").point(lambda v: v // 3))
    out = out.convert("RGBA")
    out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)), (gx + 10, gy + 14))
    out.alpha_composite(g, (gx, gy))
    out = out.convert("RGB")
    fb = min(ease(t / 0.3), ease((DUR - t) / 0.6))
    if fb < 1:
        out = Image.blend(Image.new("RGB", (W, H)), out, fb)
    return out.tobytes()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", nargs="*", type=float)
    ap.add_argument("--out", default=os.path.join(HERE, "out", "africa_europe_cmp.mp4"))
    args = ap.parse_args()
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "build"), exist_ok=True)
    if args.preview is not None:
        load()
        for s in args.preview:
            Image.frombytes("RGB", (W, H), frame(int(s * FPS))).save(os.path.join(HERE, "out", f"cmp_{s:05.1f}.png"))
        return
    # sound: soft bed + percussion, a tick on every beat change, hits on the key reveals
    AE.DUR = DUR
    AE.CUTS = []
    AE.PUNCH = [(b[0], 0) for b in BEATS] + [(T(9.56), 1), (T(11.6), 1)]
    wav = os.path.join(HERE, "build", "music_cmp.wav")
    AE.synth(wav)
    silent = os.path.join(HERE, "build", "video_cmp.mp4")
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                           "-pix_fmt", "yuv420p", silent], stdin=subprocess.PIPE)
    with Pool(os.cpu_count(), initializer=load) as pool:
        for k, buf in enumerate(pool.imap(frame, range(NF), chunksize=4)):
            ff.stdin.write(buf)
            if k % 150 == 0:
                print("frame", k, flush=True)
    ff.stdin.close(); ff.wait()
    ms = int(OFF * 1000)
    fc = (f"[2:a]adelay={ms}|{ms},aformat=channel_layouts=stereo,aresample=48000,loudnorm=I=-16:TP=-1.5,asplit=2[vo][sc];"
          "[1:a]volume=0.6[m];[m][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[bed];"
          "[bed][vo]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]")
    subprocess.check_call(["ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", wav, "-i",
                           os.path.join(HERE, "vo", "badr_cmp.mp3"), "-filter_complex", fc, "-map", "0:v", "-map", "[a]",
                           "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", str(DUR), "-movflags", "+faststart", args.out])
    print("done:", args.out)


if __name__ == "__main__":
    main()
