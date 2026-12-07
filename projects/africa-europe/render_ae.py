#!/usr/bin/env python3
"""Africa vs Europe: vertical Instagram explainer (1080x1920, 30 fps).

Reuses the map/typography engine of ../fez-documentary/render.py.
usage: python3 render_ae.py [--preview S ...]
"""
import argparse, json, math, os, subprocess, sys, wave
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "fez-documentary"))
import render as R  # noqa: E402
from render import W, H, FPS, GOLD, INK, RED, NAVY, Overlay, MapCam, win, ease, ease3, clamp, catmull, partial, font  # noqa

DUR = 54.0
NF = int(DUR * FPS)
VO_OFF = 0.3
EUC = (226, 84, 70)      # Europe colour
AFC = GOLD               # Africa colour

LINES = [  # start, end (video time), Darija
    (0.08, 7.64, "إفريقيا وأوروبا، بيناتهم غير ١٤ الكيلومتر فمضيق جبل طارق، ولكن الفرق بيناتهم كبير بزاف"),
    (7.99, 16.24, "فالخريطة اللي قريناها فالمدرسة، أوروبا كتبان كبيرة. ولكن هادي خدعة! فالحقيقة، إفريقيا قد أوروبا تقريباً تلات مرات"),
    (16.47, 26.26, "إفريقيا فيها قريب مليار ونص ديال الناس، ونص السكان عمرهم تحت ١٩ عام. أوروبا فيها حوالي ٧٥٠ مليون، والمعدل ديال العمر فوق ٤٠"),
    (26.32, 35.0, "إفريقيا فيها أكبر صحرا سخونة فالعالم، ومن أطول الأنهار، النيل. أوروبا صغيرة، ولكن عامرة بالسواحل، الجزر والجبال"),
    (35.19, 42.25, "خط الاستواء كيقطع إفريقيا فالوسط، وأغلبها سخون. أوروبا كاملة تقريباً فالشمال، فين الجو معتدل وبارد"),
    (42.32, 49.84, "ولكن هاد الجوج عمرهم ما كانو بعاد. من جبل طارق، تلاقاو التجار، العلماء والثقافات لآلاف السنين"),
]
LINES = [(a + VO_OFF, b + VO_OFF, s) for a, b, s in LINES]
CUTS = [8.29, 16.6, 26.5, 35.4, 42.6]
# small punch-ins on the key words (word start + voice offset); strong=True adds a flash
PUNCH = [(0.38, 0), (0.9, 0), (2.62, 0), (6.78, 0), (10.06, 0), (12.38, 1), (15.74, 1), (17.9, 0), (21.02, 0),
         (23.1, 0), (25.98, 0), (27.9, 0), (30.7, 0), (35.58, 0), (38.3, 0), (41.18, 0), (46.78, 0), (47.42, 0), (48.14, 0)]

# approximate continental regions (lon, lat); Europe bounded by Urals / Caucasus / Bosphorus
AFRICA_REG = [(-30, -40), (58, -40), (58, 12), (43.5, 12.6), (32.6, 29.9), (32.3, 31.5), (25, 33.8), (11.6, 37.6),
              (9.5, 37.6), (-5.5, 35.95), (-30, 36)]
EUROPE_REG = [(-32, 36.0), (-5.5, 35.95), (8, 37.2), (11.5, 37.5), (12.2, 36.2), (14.2, 35.5), (24, 34.4), (28.5, 35.9),
              (26.5, 38.0), (26.0, 40.0), (29.2, 41.25), (31, 42.5), (35, 42.4), (41.6, 43.0), (47, 42.4), (49.5, 41.8),
              (51.8, 46.8), (59, 51), (60, 55), (60, 68), (66, 69), (66, 82), (-32, 82)]
NILE = [(33.2, 0.4), (32.3, 2.3), (31.6, 4.85), (31.0, 7.0), (31.65, 9.5), (32.4, 12.5), (32.53, 15.6), (33.98, 17.7),
        (33.3, 19.5), (31.9, 18.8), (30.47, 19.17), (31.35, 21.8), (32.9, 24.1), (32.64, 25.7), (31.18, 27.18),
        (31.24, 30.05), (30.4, 31.45)]

RINGS = None


def rings():
    global RINGS
    if RINGS is None:
        rr = json.load(open(R.A("land-50m.json")))
        RINGS = []
        for r in rr:
            a = np.array(r, float)
            if len(a) < 4 or a[:, 1].min() < -60:
                continue
            if np.abs(np.diff(a[:, 0])).max() > 180:
                a[:, 0] = np.degrees(np.unwrap(np.radians(a[:, 0])))
                a[:, 0] -= 360 * np.round(np.median(a[:, 0]) / 360)
            if a[:, 0].max() < -45 or a[:, 0].min() > 95 or a[:, 1].min() < -55:
                continue
            RINGS.append(a)
    return RINGS


# ----------------------------------------------------------- projections
def proj_xy(lon, lat, m):
    """m=0 Mercator, m=1 Gall-Peters (equal area). Units ~ radians."""
    lat = np.clip(lat, -80, 82)
    phi = np.radians(lat)
    lam = np.radians(lon)
    ym = np.log(np.tan(np.pi / 4 + phi / 2))
    yp = np.sin(phi) / math.cos(math.radians(45)) * 1.0
    xm, xp = lam, lam * math.cos(math.radians(45))
    # normalise both so Africa+Europe frame matches
    xm, ym = xm * 1.0, ym * 1.0
    xp, yp = xp * 1.41, yp * 1.0
    return xm + (xp - xm) * m, ym + (yp - ym) * m


def vec_scene(t, m, cx, cy, scale, hi_eu=1.0, hi_af=1.0, eu_pulse=0.0, af_pulse=0.0):
    """flat infographic world in a morphing projection; returns RGB image."""
    S = 2
    def tf(lon, lat):
        x, y = proj_xy(lon, lat, m)
        return np.stack([(W / 2 + (x - cx) * scale) * S, (H / 2 - (y - cy) * scale) * S], -1)
    land = Image.new("L", (W * S, H * S), 0)
    d = ImageDraw.Draw(land)
    for r in rings():
        p = tf(r[:, 0], r[:, 1])
        if p[:, 0].max() < 0 or p[:, 0].min() > W * S or p[:, 1].max() < 0 or p[:, 1].min() > H * S:
            continue
        d.polygon([tuple(q) for q in p], fill=255)

    def region(reg):
        im = Image.new("L", (W * S, H * S), 0)
        dense = []
        for a, b in zip(reg, reg[1:] + reg[:1]):
            for u in np.linspace(0, 1, 30, endpoint=False):
                dense.append((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u))
        dense = np.array(dense)
        ImageDraw.Draw(im).polygon([tuple(q) for q in tf(dense[:, 0], dense[:, 1])], fill=255)
        return ImageChops.multiply(im, land)
    eu, af = region(EUROPE_REG), region(AFRICA_REG)
    bg = np.zeros((H * S, W * S, 3), np.float32)
    yy = np.linspace(0, 1, H * S)[:, None, None]
    bg[:] = np.array([6, 16, 34]) * (1 - yy) + np.array([10, 28, 56]) * yy
    img = Image.fromarray(bg.astype(np.uint8))
    img.paste(Image.new("RGB", img.size, (52, 64, 82)), (0, 0), land)
    lift = lambda c, p: tuple(int(v + (255 - v) * 0.45 * p) for v in c)
    img.paste(Image.new("RGB", img.size, lift(EUC, eu_pulse)), (0, 0), eu.point(lambda v: int(v * hi_eu)))
    img.paste(Image.new("RGB", img.size, lift(AFC, af_pulse)), (0, 0), af.point(lambda v: int(v * hi_af)))
    # graticule
    g = ImageDraw.Draw(img)
    for lat in range(-60, 81, 20):
        lo = np.linspace(-40, 90, 60)
        p = tf(lo, np.full_like(lo, lat))
        g.line([tuple(q) for q in p], fill=(40, 60, 90), width=2)
    img = img.resize((W, H), Image.LANCZOS)
    return img, (lambda lon, lat: tuple(v / S for v in tf(np.array([lon]), np.array([lat]))[0]))


# --------------------------------------------------------------- map cams
MAPKEYS = [  # every move lands on the word that motivates it (word time + 0.3 s voice offset)
    (0.0, 6.0, 38.0, 13.0), (3.55, 0.0, 37.0, 15.0),            # both continents, slow drift
    (4.7, -5.45, 35.96, 430.0), (5.45, -5.45, 35.96, 470.0),   # "فمضيق جبل طارق" -> pull in
    (7.0, 6.0, 30.0, 13.5), (8.29, 7.0, 29.0, 13.0),           # "الفرق كبير" -> pull out
    (26.5, 15.0, 15.0, 12.0), (27.8, 14.0, 17.0, 12.5),
    (28.9, 4.0, 23.0, 19.0), (29.9, 6.0, 22.0, 19.5),          # "صحرا" -> push into the Sahara
    (30.9, 27.0, 20.0, 17.0), (31.35, 27.0, 21.0, 17.0),       # "الأنهار ... النيل" -> along the Nile
    (32.4, 10.0, 50.0, 21.0), (35.39, 9.0, 52.0, 23.0),        # "أوروبا" -> up to Europe
    (35.4, 18.0, 8.0, 11.0), (38.7, 18.0, 6.0, 11.5),          # equator
    (39.9, 14.0, 49.0, 16.0), (42.59, 14.0, 51.0, 17.0),       # "أوروبا ... فالشمال" -> north
    (42.6, 0.0, 37.0, 14.0), (44.6, -1.0, 37.0, 15.5),
    (45.7, -5.45, 36.0, 290.0), (50.1, -5.45, 36.0, 330.0), (54.0, -5.45, 36.0, 345.0)]


def map_cam(t):
    k = MAPKEYS
    for a, b in zip(k[:-1], k[1:]):
        if a[0] <= t <= b[0]:
            u0 = (t - a[0]) / (b[0] - a[0])
            u = 0.55 * u0 + 0.45 * ease3(u0)
            s = math.exp(math.log(a[3]) + (math.log(b[3]) - math.log(a[3])) * u)
            if abs(b[3] - a[3]) / a[3] > 0.3:
                w = (1 / a[3] - 1 / s) / (1 / a[3] - 1 / b[3])
            else:
                w = u
            return MapCam(a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w, s)
    return MapCam(*k[-1][1:])


# --------------------------------------------------------------- helpers
def bold_panel(ov, lines, y0, a, sub=None):
    if a <= 0:
        return
    h = 110 * len(lines) + (70 if sub else 0) + 40
    ov.d.rounded_rectangle([60 * R.SS, y0 * R.SS, (W - 60) * R.SS, (y0 + h) * R.SS], radius=28 * R.SS,
                           fill=(4, 10, 22, int(215 * a)), outline=GOLD + (int(200 * a),), width=int(2 * R.SS))
    for i, (txt, col) in enumerate(lines):
        ov.text(W / 2, y0 + 70 + i * 100, txt, ("ar", 80), col, a, anchor="mm", rtl=True)
    if sub:
        ov.text(W / 2, y0 + 75 + len(lines) * 100 - 10, sub, ("serif", 54), INK, a, anchor="mm")


def label(ov, x, y, txt, col, a, size=40, sp=6, anchor="mm"):
    if a <= 0:
        return
    ov.d.text((x * R.SS, y * R.SS), txt, font=font("ar", int(size * 1.15) * R.SS), fill=col + (int(255 * a),), anchor=anchor,
              direction="rtl", language="ar", stroke_width=int(4 * R.SS), stroke_fill=(4, 10, 22, int(220 * a)))


AD = str.maketrans("0123456789.", "٠١٢٣٤٥٦٧٨٩٫")


def popl(ov, x, y, txt, col, t, t0, t1, size, anchor="mm"):
    """label that pops in exactly on its word (slight overshoot) and fades out at t1"""
    a = win(t, t0, t1, 0.08, 0.3)
    if a <= 0:
        return
    sc = 1 + 0.35 * (1 - ease((t - t0) / 0.18))
    label(ov, x, y, txt, col, a, size * sc / 1.15, anchor=anchor)


SAHARA = [(-16.5, 21.0), (-13, 27.5), (-6, 30.5), (2, 32.5), (10, 32.0), (20, 30.5), (31, 30.5), (34, 27),
          (37, 20), (33, 16.5), (20, 15.5), (10, 15.8), (0, 15.5), (-10, 16.0), (-16.5, 17.5)]


def ar_chip(ov, x, y, txt, a, col=GOLD):
    if a <= 0:
        return
    f = font("ar5", 30 * R.SS)
    tw = f.getlength(txt, direction="rtl") / R.SS
    ov.d.rounded_rectangle([(x - tw / 2 - 22) * R.SS, (y - 26) * R.SS, (x + tw / 2 + 22) * R.SS, (y + 26) * R.SS], radius=26 * R.SS,
                           fill=(6, 14, 28, int(180 * a)), outline=col + (int(200 * a),), width=int(1.5 * R.SS))
    ov.text(x, y, txt, ("ar5", 30), col, a, anchor="mm", rtl=True, shadow=False)


def counter(ov, x, y, val, t0, t, fmt, col, size=120):
    a = win(t, t0, 99, 0.15, 0)
    if a <= 0:
        return
    v = val * ease(clamp((t - t0) / 0.9))
    ov.d.text((x * R.SS, y * R.SS), fmt(v).translate(AD), font=font("ar", size * R.SS), fill=col + (int(255 * a),), anchor="mm",
              direction="rtl", language="ar", stroke_width=int(6 * R.SS), stroke_fill=(4, 10, 22, 230))


def captions(ov, t):
    for k, (a, b, ar) in enumerate(LINES):
        if not (a - 0.05 <= t <= b + 0.15):
            continue
        words = ar.replace("،", "").replace(".", "").replace("!", "").split()
        wts = np.cumsum([0] + [len(w_) + 2 for w_ in words])
        wt = a + wts / wts[-1] * (b - a)
        cur = int(np.clip(np.searchsorted(wt, t, side="right") - 1, 0, len(words) - 1))
        c0 = cur // 3 * 3
        chunk = words[c0:c0 + 3]
        pop = ease((t - wt[c0]) / 0.12)
        fs = int(76 + 8 * (1 - pop))
        fnt = font("ar", fs * R.SS)
        widths = [fnt.getlength(w_, direction="rtl") for w_ in chunk]
        gap = 22 * R.SS
        tot = sum(widths) + gap * (len(chunk) - 1)
        x = (W * R.SS + tot) / 2
        y = (1560 + 14 * (1 - pop)) * R.SS
        for wi, (w_, wd) in enumerate(zip(chunk, widths)):
            col = GOLD if c0 + wi == cur else (255, 252, 244)
            ov.d.text((x - wd, y), w_, font=fnt, fill=col + (255,), anchor="lm", direction="rtl", language="ar",
                      stroke_width=int(5 * R.SS), stroke_fill=(4, 10, 22, 230))
            x -= wd + gap


def map_with(t):
    cam = map_cam(t)
    return R.render_map(cam), cam


# ----------------------------------------------------------------- frame
def frame(i):
    t = i / FPS
    ov = Overlay()
    if t < 8.29 or t >= 42.6:
        # ------- Gibraltar (hook / ending)
        base, cam = map_with(t)
        if t < 8.29:
            for nm, (lo, la), col, t0 in [("إفريقيا", (18, 8), AFC, 0.38), ("أوروبا", (15, 52), EUC, 0.9)]:
                x, y = cam.px(lo, la)
                popl(ov, x, y, nm, col, t, t0, 3.7, 80)
                popl(ov, x, y, nm, col, t, 6.2, 8.4, 80)
            popl(ov, W / 2, 1120, "١٤ كلم", GOLD, t, 2.62, 3.8, 190)
            p1, p2 = cam.px(-5.60, 36.01), cam.px(-5.47, 35.905)
            am = win(t, 4.5, 5.9, 0.1, 0.3)
            if am > 0:
                pr = ease(clamp((t - 4.5) / 0.5))
                q2 = (p1[0] + (p2[0] - p1[0]) * pr, p1[1] + (p2[1] - p1[1]) * pr)
                ov.line([p1, q2], INK, 5, am)
                ov.dot(p1[0], p1[1], 8, GOLD, am)
                ov.dot(q2[0], q2[1], 8, GOLD, am)
                mx, my = (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2
                label(ov, mx + 80, my - 10, "١٤ كلم", GOLD, am * ease(clamp((t - 4.8) / 0.2)), 70, anchor="lm")
                label(ov, mx - 40, my - 160, "أوروبا", EUC, am, 54)
                label(ov, mx - 60, my + 170, "إفريقيا", AFC, am, 54)
            bold_panel(ov, [("إفريقيا", AFC), ("ضد أوروبا", EUC)], 230, win(t, 0.0, 2.5, 0.05, 0.3))
        else:
            for k, (src, dst, nm, t0) in enumerate([((-5.9, 34.0), (-4.8, 37.6), "التجار", 46.78),
                                                    ((-4.6, 37.8), (-5.4, 34.2), "العلماء", 47.42),
                                                    ((-6.6, 35.2), (-3.9, 36.9), "الثقافات", 48.14)]):
                mid = ((src[0] + dst[0]) / 2 + (0.6 if k % 2 else -0.6), (src[1] + dst[1]) / 2)
                R.route(ov, cam, [src, mid, dst], ease(clamp((t - t0 + 0.2) / 0.9)), col=GOLD if k % 2 else EUC, width=5,
                        alpha=win(t, t0 - 0.2, 60, 0.1, 0))
                x, y = cam.px(*mid)
                popl(ov, x + (110 if k % 2 else -110), y, nm, GOLD if k % 2 else EUC, t, t0, 49.7, 52)
            popl(ov, W / 2, 1150, "جبل طارق", INK, t, 45.5, 49.7, 70)
        base = R.grade(ov.compose(base), t, 0, i)
    elif t < 16.6:
        # ------- the Mercator illusion
        m = ease3(clamp((t - 13.16) / 1.5))
        sc = 1080 / 2.2
        eu_p = math.exp(-((t - 10.4) / 0.5) ** 2)
        af_p = math.exp(-((t - 14.3) / 0.5) ** 2)
        img, P = vec_scene(t, m, 0.42, 0.62 - 0.45 * m, sc * (1 - 0.12 * m), eu_pulse=eu_p, af_pulse=af_p)
        a = win(t, 8.29, 16.6, 0.1, 0.2)
        tag = "خريطة ميركاتور ديال المدرسة" if m < 0.5 else "الحجم الحقيقي"
        ar_chip(ov, W / 2, 340, tag, a, GOLD if m >= 0.5 else (200, 200, 210))
        if t < 12.38:
            ov.text(W / 2, 220, "شكون فيهم كبر؟", ("ar", 70), INK, a, anchor="mm", rtl=True)
        else:
            popl(ov, W / 2, 220, "خدعة", RED, t, 12.38, 13.6, 110)
        x, y = P(20, 2)
        popl(ov, x, y, "إفريقيا", (255, 246, 230), t, 8.29, 16.8, 54 + 20 * af_p)
        x, y = P(15, 51)
        popl(ov, x, y, "أوروبا", (255, 240, 230), t, 8.29, 16.8, 50 + 24 * eu_p)
        if t > 15.74:
            popl(ov, W / 2, 1180, "٣ مرات", GOLD, t, 15.74, 16.8, 200)
            label(ov, W / 2, 1320, "٣٠ مليون كلم مربع مقابل ١٠ مليون", INK, win(t, 15.9, 16.8, 0.1, 0.1), 38)
        base = R.grade(ov.compose(img), t, 0, i)
    elif t < 26.5:
        # ------- people
        img = Image.new("RGB", (W, H), (6, 16, 34))
        a = win(t, 16.6, 26.5, 0.1, 0.2)
        label(ov, W / 2, 200, "السكان", GOLD, a, 50)
        for (n, col, x0, t0, title) in [(150, AFC, 90, 16.77, "إفريقيا"), (75, EUC, 600, 22.13, "أوروبا")]:
            popl(ov, x0 + 195, 300, title, col, t, t0, 26.6, 54)
            shown = int(n * ease(clamp((t - t0) / 1.1)))
            for k in range(shown):
                ov.dot(x0 + 30 + (k % 10) * 37, 380 + (k // 10) * 37, 14, col, a)
        counter(ov, 285, 1000, 1.5, 17.9, t, lambda v: f"{v:.1f} مليار", AFC, 96)
        counter(ov, 795, 1000, 750, 23.1, t, lambda v: f"{v:.0f} مليون", EUC, 96)
        counter(ov, 285, 1210, 19, 21.02, t, lambda v: f"{v:.0f}", AFC, 150)
        counter(ov, 795, 1210, 42, 25.98, t, lambda v: f"{v:.0f}", EUC, 150)
        label(ov, 285, 1320, "وسيط العمر", INK, a * win(t, 21.02, 99, 0.1, 0), 30)
        label(ov, 795, 1320, "وسيط العمر، تقريباً", INK, a * win(t, 25.98, 99, 0.1, 0), 30)
        label(ov, W / 2, 1400, "كل نقطة كتساوي ١٠ مليون نسمة، تقديرات الأمم المتحدة", (190, 190, 200), a, 28)
        base = R.grade(ov.compose(img), t, 0, i)
    else:
        base, cam = map_with(t)
        if t < 35.4:
            # ------- geography: every name appears on its word
            sa = win(t, 27.9, 31.5, 0.15, 0.4)
            if sa > 0:
                pts = [tuple(q) for q in cam.pxa(catmull(SAHARA + SAHARA[:1], 8))]
                ov.poly(pts, (240, 200, 120), 0.18 * sa, outline=GOLD, ow=3)
            sx, sy = cam.px(4, 23)
            popl(ov, sx, sy, "الصحرا الكبرى", (255, 236, 200), t, 27.9, 31.5, 72)
            label(ov, sx, sy + 80, "٩ مليون كلم مربع", INK, win(t, 28.2, 31.5, 0.15, 0.3), 32)
            R.route(ov, cam, NILE, ease(clamp((t - 29.98) / 0.9)), col=(90, 170, 230), width=7,
                    alpha=win(t, 29.9, 33.0, 0.1, 0.5), head=True)
            nx, ny = cam.px(33.5, 23)
            popl(ov, nx + 150, ny, "النيل", (150, 205, 245), t, 30.7, 32.8, 70)
            label(ov, nx + 150, ny + 70, "حوالي ٦٦٥٠ كلم", INK, win(t, 30.9, 32.8, 0.1, 0.3), 32)
            for nm, (lo, la), t0 in [("أوروبا", (15, 50), 31.42), ("السواحل", (6, 60), 33.26), ("الجزر", (-3.5, 54.5), 34.3),
                                     ("الجبال", (10, 46.3), 34.54)]:
                x, y = cam.px(lo, la)
                if t0 > 32:
                    ov.dot(x, y, 8, EUC, win(t, t0, 36, 0.1, 0))
                popl(ov, x + (0 if t0 < 32 else 16), y, nm, EUC if t0 < 32 else INK, t, t0, 35.6, 80 if t0 < 32 else 46,
                     anchor="mm" if t0 < 32 else "lm")
        else:
            # ------- climate
            a = win(t, 35.4, 42.6, 0.1, 0.2)
            pe = ease(clamp((t - 35.58) / 0.8))
            hot = ease(clamp((t - 38.3) / 0.4))
            cold = ease(clamp((t - 41.18) / 0.4))
            _, yt = cam.px(0, 23.44)
            _, yb = cam.px(0, -23.44)
            ov.d.rectangle([0, yt * R.SS, W * R.SS, yb * R.SS], fill=(240, 110, 50, int(70 * a * hot)))
            _, y36 = cam.px(0, 36)
            _, y71 = cam.px(0, 71)
            ov.d.rectangle([0, max(0, y71) * R.SS, W * R.SS, y36 * R.SS], fill=(90, 160, 240, int(60 * a * cold)))
            for lat, nm, col, w_ in [(0, "خط الاستواء", GOLD, 5), (23.44, "مدار السرطان", (230, 150, 90), 2),
                                     (-23.44, "مدار الجدي", (230, 150, 90), 2)]:
                x0, y = cam.px(-25, lat)
                x1, _ = cam.px(60, lat)
                ov.line([(x0, y), (x0 + (x1 - x0) * pe, y)], col, w_, a)
                label(ov, W - 70, y - 32, nm, col, a * pe, 36 if lat == 0 else 30, anchor="rm")
            hx, hy = cam.px(20, 5)
            popl(ov, hx, hy, "سخون", (255, 200, 150), t, 38.3, 39.8, 90)
            ex, ey = cam.px(15, 52)
            popl(ov, ex, ey, "أوروبا", EUC, t, 38.86, 42.7, 80)
            popl(ov, ex, ey + 100, "معتدل وبارد", (170, 215, 250), t, 41.18, 42.7, 60)
        base = R.grade(ov.compose(base), t, 0, i)

    # ---------------- common: captions, punches, end card
    ov = Overlay()
    af = win(t, 49.6, 99, 0.8, 0)
    if af > 0:
        ov.d.rectangle([0, 0, W * R.SS, H * R.SS], fill=(4, 10, 22, int(120 * af)))
        rise = (1 - ease((t - 49.6) / 1.2)) * 20
        ov.text(W / 2, 700 + rise, "إفريقيا", ("ar", 120), AFC, af, anchor="mm", rtl=True)
        ov.text(W / 2, 810 + rise, "و", ("ar", 80), INK, af, anchor="mm", rtl=True)
        ov.text(W / 2, 920 + rise, "أوروبا", ("ar", 120), EUC, af, anchor="mm", rtl=True)
        ov.line([(W / 2 - 120 * af, 1020 + rise), (W / 2 + 120 * af, 1020 + rise)], GOLD, 2, af)
        ov.text(W / 2, 1090 + rise, "١٤ كيلومتر، وتاريخ واحد", ("ar", 56), GOLD, af, anchor="mm", rtl=True)
    else:
        captions(ov, t)
    out = ov.compose(base)
    for tc in CUTS:
        if tc <= t < tc + 0.45:
            u = (t - tc) / 0.45
            z = 1 + 0.07 * (1 - ease(u))
            sh = 6 * (1 - u) * math.sin(t * 90)
            cw, ch = W / z, H / z
            out = out.crop(((W - cw) / 2 + sh, (H - ch) / 2, (W + cw) / 2 + sh, (H + ch) / 2)).resize((W, H), Image.BICUBIC)
            fl = 0.28 * (1 - ease(u / 0.35))
            if fl > 0:
                out = Image.blend(out, Image.new("RGB", (W, H), (255, 232, 180)), fl)
    for tc, strong in PUNCH:
        if tc <= t < tc + 0.3:
            u = (t - tc) / 0.3
            z = 1 + (0.06 if strong else 0.03) * (1 - ease(u))
            sh = (8 if strong else 0) * (1 - u) * math.sin(t * 110)
            cw, ch = W / z, H / z
            out = out.crop(((W - cw) / 2 + sh, (H - ch) / 2, (W + cw) / 2 + sh, (H + ch) / 2)).resize((W, H), Image.BICUBIC)
            if strong:
                out = Image.blend(out, Image.new("RGB", (W, H), (255, 236, 200)), 0.25 * (1 - ease(u / 0.5)))
    fb = min(1.0, ease((DUR - t) / 0.6))
    if fb < 1:
        out = Image.blend(Image.new("RGB", (W, H), (0, 0, 0)), out, fb)
    return out.tobytes()


# ------------------------------------------------------------------ audio
SR = 48000


def synth(path):
    n = int(DUR * SR)
    tt = np.arange(n) / SR
    rng = np.random.default_rng(5)
    mix = np.zeros(n, np.float32)

    def place(sig, t0, g):
        i0 = int(t0 * SR)
        L = min(len(sig), n - i0)
        if L > 0:
            mix[i0:i0 + L] += sig[:L] * g
    bed = sum(gg * np.sin(2 * np.pi * f * tt) for f, gg in [(73.42, .3), (110, .2), (146.8, .14), (220, .07)])
    bed *= (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * tt)) * np.interp(tt, [0, 1, 48, 50, 54], [0, .6, .6, 1, 0]) * 0.2
    mix += bed
    beat = 60 / 96
    def doum():
        m = int(0.5 * SR); x = np.arange(m) / SR
        return (np.sin(2 * np.pi * (95 * np.exp(-x * 3) + 55) * x) * np.exp(-x * 9)).astype(np.float32)
    def tek():
        m = int(0.12 * SR); x = np.arange(m) / SR
        return (rng.normal(0, 1, m) * np.exp(-x * 45) * 0.4 + np.sin(2 * np.pi * 820 * x) * np.exp(-x * 30) * 0.4).astype(np.float32)
    b = 0.0
    while b < DUR - 1:
        for off, k in [(0, 1), (1, 0), (1.5, 0), (2, 1), (3, 0)]:
            tt0 = b + off * beat
            g = float(np.interp(tt0, [0, 3, 7.6, 16, 26, 42.6, 49, 54], [.3, .5, .7, .75, .8, .8, .5, 0]))
            place(doum() if k else tek(), tt0, g * (0.5 if k else 0.2))
        b += 4 * beat
    def whoosh(d):
        m = int(d * SR)
        x = np.convolve(rng.normal(0, 1, m), np.ones(8) / 8, "same")
        return (x * np.sin(np.pi * np.linspace(0, 1, m)) ** 2).astype(np.float32)
    def boom():
        m = int(2 * SR); x = np.arange(m) / SR
        return (np.sin(2 * np.pi * np.cumsum(70 * np.exp(-x * 1.6) + 32) / SR) * np.exp(-x * 2)).astype(np.float32)
    def chime(f):
        m = int(2 * SR); x = np.arange(m) / SR
        return ((np.sin(2 * np.pi * f * x) + .4 * np.sin(2 * np.pi * f * 2.76 * x)) * np.exp(-x * 2.6)).astype(np.float32)
    for tc in CUTS:
        place(whoosh(1.2), tc - 0.6, 0.5)
        place(boom(), tc, 0.6)
    for t0, strong in PUNCH:
        place(chime(1318.5 if not strong else 987.8), t0, 0.12)
        if strong:
            place(boom(), t0, 0.7)
    place(whoosh(0.9), 3.9, 0.6)   # pull into the strait
    place(whoosh(0.9), 44.9, 0.6)
    place(boom(), 49.6, 0.9)
    st = np.stack([mix, np.roll(mix, 400)], 1)
    st *= 0.9 / np.abs(st).max()
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
        wf.writeframes((st * 32767).astype(np.int16).tobytes())


def init():
    R.load_levels()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", nargs="*", type=float)
    ap.add_argument("--out", default=os.path.join(HERE, "out", "africa_europe.mp4"))
    args = ap.parse_args()
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "build"), exist_ok=True)
    R.build_rasters()
    if args.preview is not None:
        init()
        for s in args.preview:
            Image.frombytes("RGB", (W, H), frame(int(s * FPS))).save(os.path.join(HERE, "out", f"still_{s:05.1f}.png"))
        return
    wav = os.path.join(HERE, "build", "music.wav")
    synth(wav)
    vo = os.path.join(HERE, "vo", "badr.mp3")
    silent = os.path.join(HERE, "build", "video.mp4")
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-tune", "grain",
                           "-pix_fmt", "yuv420p", silent], stdin=subprocess.PIPE)
    with Pool(os.cpu_count(), initializer=init) as pool:
        for k, buf in enumerate(pool.imap(frame, range(NF), chunksize=3)):
            ff.stdin.write(buf)
            if k % 120 == 0:
                print("frame", k, flush=True)
    ff.stdin.close(); ff.wait()
    ms = int(VO_OFF * 1000)
    fc = (f"[2:a]adelay={ms}|{ms},aformat=channel_layouts=stereo,aresample=48000,loudnorm=I=-16:TP=-1.5,asplit=2[vo][sc];"
          "[1:a]volume=0.8[m];[m][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[bed];"
          "[bed][vo]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]")
    subprocess.check_call(["ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", wav, "-i", vo, "-filter_complex", fc,
                           "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", str(DUR),
                           "-movflags", "+faststart", args.out])
    print("done:", args.out)


if __name__ == "__main__":
    main()
