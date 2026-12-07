#!/usr/bin/env python3
"""How Fez Became a City Where the World Met — procedural vertical documentary.

1080x1920, 30 fps, ~58 s. Everything is generated: Natural Earth coastlines
(world-atlas 10m/50m), a relief model built along the real mountain ranges,
a 3D reconstruction of the medieval medina, blueprint drawings of surviving
Marinid monuments, and synthesized sound design.

usage: python3 render.py [--vo darija_voiceover.wav] [--out fez.mp4] [--preview SECONDS...]
"""
import argparse, json, math, os, subprocess, sys, wave
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
A = lambda n: os.path.join(HERE, "assets", n)
BUILD = os.path.join(HERE, "build")
W, H, FPS = 1080, 1920, 30
DUR = 58.0
NF = int(DUR * FPS)
KX = math.cos(math.radians(32))  # horizontal compression of the equirect view

NAVY = (7, 17, 34)
GOLD = (222, 180, 98)
RED = (214, 66, 52)
INK = (236, 228, 210)

# ----------------------------------------------------------------- geography
# Real coordinates (lon, lat). Medina-scale positions are approximate.
P = {
    "Fez": (-4.98, 34.06), "Walila (Volubilis)": (-5.556, 34.074), "Meknes": (-5.55, 33.89),
    "Taza": (-4.01, 34.21), "Tangier": (-5.80, 35.77), "Ceuta": (-5.32, 35.89),
    "Sefrou": (-4.84, 33.83), "Midelt": (-4.74, 32.68), "Sijilmasa": (-4.27, 31.28),
    "Taghaza": (-4.98, 23.60), "Walata": (-7.03, 17.29), "Timbuktu": (-3.00, 16.77),
    "Tlemcen": (-1.31, 34.88), "Cordoba": (-4.78, 37.88), "Marrakesh": (-7.99, 31.63),
    "Rabat-Sale": (-6.80, 34.04), "Algeciras": (-5.45, 36.13),
}
RIDGES = [  # mountain ranges: polyline, relative height, half-width (deg)
    ([(-5.6, 35.3), (-5.0, 35.1), (-4.3, 35.0), (-3.6, 34.95), (-3.0, 35.0)], 0.9, 0.30),
    ([(-6.0, 32.6), (-5.2, 33.1), (-4.6, 33.5), (-4.0, 33.9), (-3.5, 34.1)], 1.1, 0.38),
    ([(-9.6, 30.7), (-8.0, 31.1), (-7.0, 31.4), (-5.5, 32.0), (-4.0, 32.4), (-2.5, 32.6), (-1.0, 32.8)], 1.7, 0.42),
    ([(-9.8, 29.4), (-8.5, 29.9), (-7.0, 30.3), (-6.0, 30.6)], 0.9, 0.38),
    ([(-1.0, 34.8), (2.0, 36.2), (5.0, 36.3), (8.0, 36.5)], 0.8, 0.45),
    ([(-1.0, 33.0), (2.0, 34.0), (5.0, 34.8), (7.5, 35.3)], 0.8, 0.40),
    ([(4.5, 23.6), (5.6, 23.2), (6.3, 22.6)], 1.1, 1.0),
    ([(-3.8, 37.1), (-2.8, 37.1)], 1.1, 0.32),
    ([(-6.5, 38.6), (-3.0, 38.5), (-0.5, 38.4)], 0.5, 1.2),
    ([(8.0, 22.0), (10.5, 20.5)], 0.6, 1.2),   # Tassili / Air uplands
    ([(-12.0, 11.5), (-11.0, 10.8)], 0.7, 0.8),  # Fouta Djallon fringe
]
SEBOU = [(-4.62, 33.45), (-4.80, 33.80), (-4.90, 34.10), (-5.15, 34.27), (-5.55, 34.42),
         (-5.95, 34.36), (-6.35, 34.42), (-6.66, 34.27)]
NIGER = [(-11.0, 10.4), (-8.0, 12.65), (-6.27, 13.44), (-4.20, 14.50), (-3.6, 15.6),
         (-3.00, 16.68), (-1.5, 16.75), (-0.04, 16.27), (1.0, 15.0), (2.1, 13.5), (3.5, 11.8)]
# Oued Fes through the medina, SW -> NE (schematic)
OUED_FES = [(-5.03, 34.040), (-5.005, 34.047), (-4.990, 34.052), (-4.978, 34.0555),
            (-4.9725, 34.0605), (-4.9705, 34.0655), (-4.968, 34.071), (-4.962, 34.078),
            (-4.950, 34.086), (-4.930, 34.095), (-4.905, 34.103)]
ROUTES = {  # generalized medieval routes along documented corridors
    "south": [P["Fez"], P["Sefrou"], (-4.95, 33.3), P["Midelt"], (-4.55, 32.0), (-4.40, 31.6), P["Sijilmasa"]],
    "sahara": [P["Sijilmasa"], (-4.6, 29.5), (-4.9, 26.5), P["Taghaza"], (-5.6, 21.0), (-6.6, 18.6), P["Walata"]],
    "sahara2": [P["Taghaza"], (-4.5, 21.0), (-3.6, 18.5), P["Timbuktu"]],
    "east": [P["Fez"], P["Taza"], (-2.9, 34.45), (-2.0, 34.7), P["Tlemcen"], (0.2, 35.3)],
    "north": [P["Fez"], (-5.35, 34.55), (-5.45, 35.10), P["Ceuta"]],
    "sea": [P["Ceuta"], P["Algeciras"]],
    "andalus": [P["Algeciras"], (-5.3, 36.9), (-5.0, 37.5), P["Cordoba"]],
    "west": [P["Fez"], P["Meknes"], (-6.2, 33.98), P["Rabat-Sale"]],
}


# -------------------------------------------------------------------- utils
def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def ease(u):
    u = clamp(u)
    return u * u * (3 - 2 * u)


def ease3(u):
    u = clamp(u)
    return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2


def win(t, a, b, fi=0.5, fo=0.5):
    """1 inside [a,b] with fades."""
    if t < a or t > b:
        return 0.0
    v = 1.0
    if fi > 0:
        v = min(v, ease((t - a) / fi))
    if fo > 0:
        v = min(v, ease((b - t) / fo))
    return v


def catmull(pts, n=24):
    pts = np.array(pts, float)
    if len(pts) < 3:
        return np.array([pts[0] + (pts[-1] - pts[0]) * s for s in np.linspace(0, 1, n * 2)])
    p = np.vstack([pts[0] * 2 - pts[1], pts, pts[-1] * 2 - pts[-2]])
    out = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for s in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * s ** 3))
    out.append(pts[-1])
    return np.array(out)


def value_noise(shape, cell, seed):
    rng = np.random.default_rng(seed)
    gh, gw = max(2, shape[0] // cell + 2), max(2, shape[1] // cell + 2)
    g = (rng.random((gh, gw)) * 255).astype(np.uint8)
    im = Image.fromarray(g).resize((gw * cell, gh * cell), Image.BICUBIC)
    return np.asarray(im, np.float32)[: shape[0], : shape[1]] / 255.0


def fbm(shape, base, seed, octaves=5):
    out = np.zeros(shape, np.float32)
    amp, tot, cell = 1.0, 0.0, base
    for o in range(octaves):
        if cell < 2:
            break
        out += amp * value_noise(shape, cell, seed + o)
        tot += amp
        amp *= 0.5
        cell //= 2
    return out / tot


FONTS = {}


def font(kind, size):
    key = (kind, size)
    if key not in FONTS:
        f = {"serif": "cormorant-garamond-latin-600-normal.woff", "serif5": "cormorant-garamond-latin-500-normal.woff",
             "sans": "inter-latin-600-normal.woff", "sans5": "inter-latin-500-normal.woff",
             "ar": "noto-naskh-arabic-arabic-700-normal.woff", "ar5": "noto-naskh-arabic-arabic-500-normal.woff", "bold": "DejaVuSans-Bold.ttf"}[kind]
        FONTS[key] = ImageFont.truetype(A(f), size)
    return FONTS[key]


# ------------------------------------------------------------------ rasters
LEVELS = [  # name, lon0, lon1, lat0, lat1, deg/px, land source
    ("world", -180, 180, -62, 78, 0.08, "land-50m.json"),
    ("region", -20, 16, 9, 41, 0.01, "land-10m.json"),
    ("local", -7.0, -3.0, 32.6, 35.6, 0.002, "land-10m.json"),
    ("city", -5.10, -4.85, 33.93, 34.19, 0.0001, None),
]


def seg_dist(X, Y, pts):
    d = np.full(X.shape, 1e9, np.float32)
    for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
        dx, dy = x1 - x0, y1 - y0
        L2 = dx * dx + dy * dy
        t = np.clip(((X - x0) * dx + (Y - y0) * dy) / L2, 0, 1)
        d = np.minimum(d, np.hypot(X - (x0 + t * dx), Y - (y0 + t * dy)))
    return d


def build_level(name, lon0, lon1, lat0, lat1, dpp, src):
    w, h = int(round((lon1 - lon0) / dpp)), int(round((lat1 - lat0) / dpp))
    print(f"  raster {name}: {w}x{h}", flush=True)
    if src:
        rings = json.load(open(A(src)))
        mask = Image.new("L", (w, h), 0)
        d = ImageDraw.Draw(mask)
        outer, holes = [], []
        for r in rings:
            a = np.array(r)
            if a[:, 0].max() < lon0 - 1 or a[:, 0].min() > lon1 + 1 or a[:, 1].max() < lat0 - 1 or a[:, 1].min() > lat1 + 1:
                continue
            if np.abs(np.diff(a[:, 0])).max() > 180:
                if a[:, 1].min() < -60:
                    continue  # Antarctica wraps the pole
                a = a.copy()
                a[:, 0] = np.degrees(np.unwrap(np.radians(a[:, 0])))  # ring crosses the antimeridian
                a[:, 0] -= 360 * np.round(np.median(a[:, 0]) / 360)
                r = a.tolist()
            area = 0.5 * np.sum(a[:-1, 0] * a[1:, 1] - a[1:, 0] * a[:-1, 1])
            px = [((x - lon0) / dpp, (lat1 - y) / dpp) for x, y in r]
            (outer if area < 0 else holes).append(px)
        if len(outer) < len(holes):
            outer, holes = holes, outer
        for p in outer:
            if len(p) > 2:
                d.polygon(p, fill=255)
        for p in holes:
            if len(p) > 2:
                d.polygon(p, fill=0)
        land = np.asarray(mask.filter(ImageFilter.GaussianBlur(0.7)), np.float32) / 255.0
    else:
        land = np.ones((h, w), np.float32)
    lon = lon0 + (np.arange(w) + 0.5) * dpp
    lat = lat1 - (np.arange(h) + 0.5) * dpp
    X, Y = np.meshgrid(lon.astype(np.float32), lat.astype(np.float32))

    # ---- height field
    if name == "city":
        dr = seg_dist(X, Y, OUED_FES) * 111.0  # km
        hgt = np.clip(dr, 0, 3) * 0.12 + 0.25 * fbm((h, w), 256, 11) + 0.08 * fbm((h, w), 24, 12)
        hgt += 0.35 * np.exp(-(((X + 4.955) / 0.03) ** 2 + ((Y - 34.11) / 0.02) ** 2))  # hills north
        hgt += 0.25 * np.exp(-(((X + 4.97) / 0.05) ** 2 + ((Y - 34.0) / 0.02) ** 2))
        scale = 220.0
    else:
        hgt = np.zeros((h, w), np.float32)
        for pts, hh, wd in RIDGES:
            dd = seg_dist(X, Y, pts)
            hgt += hh * np.exp(-(dd / wd) ** 2)
        n1 = fbm((h, w), int(min(512, max(8, 0.7 / dpp))), 21, 6)
        n2 = fbm((h, w), int(min(256, max(8, 0.09 / dpp))), 22, 5)
        ridged = 1 - np.abs(2 * n2 - 1)
        hgt = hgt * (0.45 + 0.6 * n1) * (0.55 + 0.7 * ridged) + 0.06 * n1
        scale = {"world": 30.0, "region": 45.0, "local": 110.0}[name]
    hgt *= land
    gy, gx = np.gradient(hgt)
    nx, ny, nz = -gx * scale, gy * scale, np.ones_like(hgt)
    nl = np.sqrt(nx * nx + ny * ny + nz * nz)
    sun = np.array([-0.55, 0.45, 0.70])
    sun /= np.linalg.norm(sun)
    shade = np.clip((nx * sun[0] + ny * sun[1] + nz * sun[2]) / nl, 0, 1)
    shade = 0.35 + 0.85 * shade

    # ---- land colour: Mediterranean olive in the north -> Saharan sand in the south
    lat_f = np.clip((Y - 20.0) / 14.0, 0, 1)
    green = np.array([78, 92, 62], np.float32)
    sand = np.array([176, 136, 88], np.float32)
    rock = np.array([150, 132, 112], np.float32)
    col = sand[None, None] * (1 - lat_f[..., None]) + green[None, None] * lat_f[..., None]
    mt = np.clip(hgt * 0.9, 0, 1)[..., None]
    col = col * (1 - mt) + rock * mt
    tex = fbm((h, w), max(4, min(64, int(0.15 / dpp))), 31, 4)
    col *= (0.85 + 0.3 * tex)[..., None]
    if name in ("region", "local", "world"):
        dunes = (Y < 30.0) & (Y > 15.0)
        ripple = 0.5 + 0.5 * np.sin((X * 9 + Y * 4) / max(dpp * 30, 0.02) * 0.02 + 6 * tex)
        col = np.where(dunes[..., None], col * (0.93 + 0.1 * ripple[..., None]), col)
    col *= shade[..., None]

    # ---- ocean: deep navy, lighter shelf near the coast, coast-shadow for depth
    if src:
        mimg = Image.fromarray((land * 255).astype(np.uint8))
        shelf = np.asarray(mimg.filter(ImageFilter.GaussianBlur(max(2, 0.35 / dpp if name != "world" else 4))), np.float32) / 255
        shadow = np.asarray(mimg.transform(mimg.size, Image.AFFINE, (1, 0, -max(1, int(0.03 / dpp)) if name != "world" else -2, 0, 1, -3))
                            .filter(ImageFilter.GaussianBlur(max(2, 0.05 / dpp) if name != "world" else 2)), np.float32) / 255
        deep = np.array([6, 16, 34], np.float32)
        mid = np.array([14, 38, 70], np.float32)
        on = np.clip(shelf * 1.6, 0, 1)[..., None]
        ocean = deep * (1 - on) + mid * on
        ocean *= (0.92 + 0.12 * fbm((h, w), max(8, min(256, int(1.5 / dpp))), 41, 5))[..., None]
        ocean *= (1 - 0.35 * shadow)[..., None]
        edge = np.clip(1 - np.abs(land - 0.5) * 2, 0, 1)[..., None]
        col = col * land[..., None] + ocean * (1 - land[..., None])
        col = col * (1 - 0.45 * edge) + np.array([230, 210, 170]) * 0.45 * edge
    img = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8), "RGB")
    img.save(os.path.join(BUILD, f"lvl_{name}.png"))


def build_rasters():
    os.makedirs(BUILD, exist_ok=True)
    for L in LEVELS:
        if not os.path.exists(os.path.join(BUILD, f"lvl_{L[0]}.png")):
            build_level(*L)


# ----------------------------------------------------------------- camera
class MapCam:
    def __init__(self, lon, lat, s):
        self.lon, self.lat, self.s = lon, lat, s

    def px(self, lon, lat):
        return (W / 2 + (lon - self.lon) * self.s * KX, H / 2 - (lat - self.lat) * self.s)

    def pxa(self, pts):
        pts = np.asarray(pts, float)
        return np.stack([W / 2 + (pts[:, 0] - self.lon) * self.s * KX, H / 2 - (pts[:, 1] - self.lat) * self.s], 1)


MAPKEYS = [  # t, lon, lat, scale (px per degree latitude)
    (0.0, 8.0, 24.0, 3.30), (1.4, 4.0, 25.0, 3.6),
    (6.0, -5.6, 31.0, 75.0), (7.4, -4.98, 34.04, 330.0),
    (10.0, -4.972, 34.063, 15000.0), (14.8, -4.973, 34.064, 17000.0),
    (16.4, -4.975, 34.0645, 16000.0), (19.0, -5.05, 34.55, 135.0), (22.9, -4.95, 34.6, 150.0),
    (25.0, -4.6, 26.6, 34.0), (31.8, -4.2, 26.0, 37.0),
    (34.4, -4.975, 34.063, 7000.0), (35.2, -4.975, 34.063, 8000.0),
    (52.4, -4.975, 34.063, 9000.0), (56.0, -6.2, 31.8, 70.0), (58.0, -6.2, 31.8, 62.0),
]


def map_cam(t):
    k = MAPKEYS
    if t <= k[0][0]:
        return MapCam(*k[0][1:])
    for a, b in zip(k[:-1], k[1:]):
        if a[0] <= t <= b[0]:
            u0 = (t - a[0]) / (b[0] - a[0])
            u = 0.55 * u0 + 0.45 * ease3(u0)
            ls = math.log(a[3]) + (math.log(b[3]) - math.log(a[3])) * u
            s = math.exp(ls)
            if abs(b[3] - a[3]) / a[3] > 0.3:
                w = (1 / a[3] - 1 / s) / (1 / a[3] - 1 / b[3])
            else:
                w = u
            return MapCam(a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w, s)
    return MapCam(*k[-1][1:])


LV = {}


def load_levels():
    for name, lon0, lon1, lat0, lat1, dpp, _ in LEVELS:
        LV[name] = (Image.open(os.path.join(BUILD, f"lvl_{name}.png")).convert("RGB"), lon0, lat1, dpp, lon1, lat0)


def render_map(cam):
    out = Image.new("RGB", (W, H), NAVY)
    vdpp = 1.0 / cam.s  # degrees latitude per output px
    for name in ["world", "region", "local", "city"]:
        img, lon0, lat1, dpp, lon1, lat0 = LV[name]
        if dpp > vdpp * 4 and name != "world":
            pass
        if name != "world" and dpp > vdpp * 3.5 and out is not None:
            pass
        if name != "world" and vdpp > dpp * 30:
            continue  # far too fine for this view, skip (no visible gain)
        # affine: raster px = a*x + b*y + c
        ax = 1.0 / (cam.s * KX * dpp)
        cx = (cam.lon - W / 2 / (cam.s * KX) - lon0) / dpp
        ay = 1.0 / (cam.s * dpp)
        cy = (lat1 - cam.lat - H / 2 / cam.s) / dpp
        # skip if not overlapping
        vl0, vl1 = cam.lon - W / 2 / (cam.s * KX), cam.lon + W / 2 / (cam.s * KX)
        va0, va1 = cam.lat - H / 2 / cam.s, cam.lat + H / 2 / cam.s
        if vl1 < lon0 or vl0 > lon1 or va1 < lat0 or va0 > lat1:
            continue
        rs = Image.BICUBIC if dpp > vdpp * 0.6 else Image.BILINEAR
        if name == "world":
            # handle large downscale with pre-reduce for quality
            src, f = img, 1
            while dpp * f * 2 < vdpp * 0.9 and f < 8:
                f *= 2
            if f > 1:
                src = img.reduce(f)
            out = src.transform((W, H), Image.AFFINE, (ax / f, 0, cx / f, 0, ay / f, cy / f), resample=rs, fillcolor=NAVY)
            continue
        src, f = img, 1
        while dpp * f * 2 < vdpp * 0.9 and f < 16:
            f *= 2
        if f > 1:
            src = img.reduce(f)
        layer = src.transform((W, H), Image.AFFINE, (ax / f, 0, cx / f, 0, ay / f, cy / f), resample=rs)
        m = Image.new("L", src.size, 255).filter(ImageFilter.GaussianBlur(0))
        # soft border so levels blend without seams
        md = ImageDraw.Draw(m)
        bw = max(2, int(min(src.size) * 0.15))
        for i in range(bw):
            md.rectangle([i, i, src.size[0] - 1 - i, src.size[1] - 1 - i], outline=int(255 * i / bw))
        mm = m.transform((W, H), Image.AFFINE, (ax / f, 0, cx / f, 0, ay / f, cy / f), resample=Image.BILINEAR, fillcolor=0)
        # fade fine level in as it becomes useful
        ratio = dpp / vdpp
        fade = clamp((2.2 - ratio) / 1.2) if ratio > 1 else 1.0
        if name == "city":
            fade *= clamp((10.0 - vdpp / dpp) / 6.0)
            if fade <= 0:
                continue
        if fade < 1:
            mm = mm.point(lambda v: int(v * fade))
        out.paste(layer, (0, 0), mm)
    return out


# ------------------------------------------------------------- overlay draw
SS = 2  # supersample factor for vector overlay


class Overlay:
    def __init__(self):
        self.im = Image.new("RGBA", (W * SS, H * SS), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def line(self, pts, col, width, alpha=1.0):
        if len(pts) < 2 or alpha <= 0:
            return
        p = [(x * SS, y * SS) for x, y in pts]
        self.d.line(p, fill=col + (int(255 * alpha),), width=max(1, int(width * SS)), joint="curve")

    def dot(self, x, y, r, col, alpha=1.0, outline=None, ow=0):
        if alpha <= 0:
            return
        self.d.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS], fill=col + (int(255 * alpha),),
                       outline=(outline + (int(255 * alpha),)) if outline else None, width=int(ow * SS))

    def ring(self, x, y, r, col, width, alpha):
        if alpha <= 0:
            return
        self.d.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS], outline=col + (int(255 * alpha),),
                       width=max(1, int(width * SS)))

    def poly(self, pts, fill, alpha, outline=None, ow=1):
        self.d.polygon([(x * SS, y * SS) for x, y in pts], fill=fill + (int(255 * alpha),) if fill else None,
                       outline=(outline + (int(255 * alpha),)) if outline else None, width=int(ow * SS))

    def text(self, x, y, s, f, col, alpha=1.0, anchor="la", spacing=0, rtl=False, shadow=True):
        if alpha <= 0:
            return
        fnt = font(f[0], int(f[1] * SS))
        kw = {"direction": "rtl", "language": "ar"} if rtl else {}
        if spacing and not rtl:
            # letter-spaced caps
            widths = [fnt.getlength(c) + spacing * SS for c in s]
            tot = sum(widths) - spacing * SS
            x0 = x * SS - (tot / 2 if anchor[0] == "m" else tot if anchor[0] == "r" else 0)
            yy = y * SS
            for c, wd in zip(s, widths):
                if shadow:
                    self.d.text((x0 + 2 * SS, yy + 2 * SS), c, font=fnt, fill=(0, 0, 0, int(150 * alpha)), anchor="l" + anchor[1])
                self.d.text((x0, yy), c, font=fnt, fill=col + (int(255 * alpha),), anchor="l" + anchor[1])
                x0 += wd
            return
        if shadow:
            self.d.text((x * SS + 2 * SS, y * SS + 3 * SS), s, font=fnt, fill=(0, 0, 0, int(160 * alpha)), anchor=anchor, **kw)
        self.d.text((x * SS, y * SS), s, font=fnt, fill=col + (int(255 * alpha),), anchor=anchor, **kw)

    def compose(self, base):
        ov = self.im.resize((W, H), Image.LANCZOS)
        base = base.convert("RGBA")
        base.alpha_composite(ov)
        return base.convert("RGB")


def partial(pts, p):
    """first fraction p of a polyline (by length)."""
    pts = np.asarray(pts, float)
    if p <= 0 or len(pts) < 2:
        return pts[:0], None
    seg = np.hypot(*np.diff(pts, axis=0).T)
    cum = np.concatenate([[0], np.cumsum(seg)])
    L = cum[-1] * clamp(p)
    i = int(np.searchsorted(cum, L, side="right")) - 1
    i = min(i, len(seg) - 1)
    f = (L - cum[i]) / seg[i] if seg[i] > 0 else 0
    head = pts[i] + (pts[i + 1] - pts[i]) * f
    return np.vstack([pts[: i + 1], head]), head


def route(ov, cam, way, p, col=RED, width=5.0, alpha=1.0, dashed=False, head=True):
    if p <= 0 or alpha <= 0:
        return
    sm = catmull(way, 30)
    pts = cam.pxa(sm)
    sub, hd = partial(pts, p)
    if len(sub) < 2:
        return
    if dashed:
        segs = np.hypot(*np.diff(sub, axis=0).T)
        cum = np.concatenate([[0], np.cumsum(segs)])
        for a in np.arange(0, cum[-1], 22):
            ps, _ = partial(sub, (a + 12) / cum[-1])
            ps0, _ = partial(sub, max(a, 1e-3) / cum[-1])
            if len(ps) == 0 or len(ps0) == 0:
                continue
            seg = [tuple(ps0[-1]), tuple(ps[-1])]
            ov.line(seg, col, width * 0.8, alpha)
    else:
        ov.line([tuple(q) for q in sub], tuple(int(c * 0.6) for c in col), width * 2.6, alpha * 0.25)
        ov.line([tuple(q) for q in sub], col, width, alpha)
    if head and p < 1 and hd is not None:
        ov.dot(hd[0], hd[1], width * 1.6, (255, 235, 210), alpha)


def city_pin(ov, cam, name, lon, lat, a, side="r", sub=None, col=INK, big=False, dotc=GOLD):
    if a <= 0:
        return
    x, y = cam.px(lon, lat)
    if not (-200 < x < W + 200 and -200 < y < H + 200):
        return
    ov.dot(x, y, 7 if big else 5, dotc, a, outline=(20, 20, 20), ow=1.5)
    dx = 16 if side == "r" else -16
    anc = "lm" if side == "r" else "rm"
    ov.text(x + dx, y - (8 if sub else 0), name.upper(), ("sans", 26 if big else 22), col, a, anchor=anc, spacing=2.5)
    if sub:
        ov.text(x + dx, y + 20, sub, ("ar5", 26), (230, 210, 170), a, anchor="rm" if side == "l" else "lm", rtl=True)


# ------------------------------------------------------------------ city 3D
def build_city():
    rng = np.random.default_rng(7)
    faces, cols = [], []  # faces: list of 4x3 arrays

    river = np.array([(-1400, -1000), (-700, -480), (-250, -160), (0, 0), (120, 230), (260, 470), (520, 760), (900, 1100)], float)
    rs = catmull(river, 12)

    def rdist(x, y):
        d = np.hypot(rs[:, 0] - x, rs[:, 1] - y)
        return d.min()

    def ground(x, y):
        d = rdist(x, y)
        return min(d, 1600) * 0.075 + 18 * math.sin(x / 400.0) * math.cos(y / 330.0)

    def box(x, y, w, d, h, ang, col, top=None, z0=None, court=False):
        z0 = ground(x, y) - 1 if z0 is None else z0
        c, s = math.cos(ang), math.sin(ang)
        cr = [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]
        P2 = [(x + cx * c - cy * s, y + cx * s + cy * c) for cx, cy in cr]
        z1 = z0 + h
        for i in range(4):
            a, b = P2[i], P2[(i + 1) % 4]
            faces.append(np.array([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]]))
            cols.append(col)
        faces.append(np.array([[p[0], p[1], z1] for p in P2]))
        cols.append(top or tuple(min(255, int(v * 1.06)) for v in col))
        if court and w > 13 and d > 13:
            k = 0.32
            P3 = [(x + cx * k * c - cy * k * s, y + cx * k * s + cy * k * c) for cx, cy in cr]
            faces.append(np.array([[p[0], p[1], z1 + 0.15] for p in P3]))
            cols.append(tuple(int(v * 0.45) for v in col))
        return z1

    def gable_roof(x, y, w, d, z, ang, col, ridge_h=4.0, n=1):
        c, s = math.cos(ang), math.sin(ang)
        for k in range(n):
            yy0 = -d / 2 + k * d / n
            yy1 = yy0 + d / n
            ym = (yy0 + yy1) / 2

            def T(cx, cy, cz):
                return [x + cx * c - cy * s, y + cx * s + cy * c, cz]
            faces.append(np.array([T(-w / 2, yy0, z), T(w / 2, yy0, z), T(w / 2, ym, z + ridge_h), T(-w / 2, ym, z + ridge_h)]))
            cols.append(col)
            faces.append(np.array([T(w / 2, yy1, z), T(-w / 2, yy1, z), T(-w / 2, ym, z + ridge_h), T(w / 2, ym, z + ridge_h)]))
            cols.append(tuple(int(v * 0.8) for v in col))

    GREEN = (46, 112, 84)

    def minaret(x, y, h, wdt=6.0, ang=0.3):
        z = box(x, y, wdt, wdt, h, ang, (214, 200, 170))
        box(x, y, wdt * 1.08, wdt * 1.08, 1.0, ang, GREEN, z0=z - 4.0)
        z2 = box(x, y, wdt * 0.5, wdt * 0.5, h * 0.17, ang, (214, 200, 170), z0=z)
        box(x, y, wdt * 0.25, wdt * 0.25, h * 0.08, ang, (220, 180, 90), z0=z2)

    # medina ellipse rotated along valley axis
    th = math.radians(42)
    A_, B_ = 980, 640

    def inside(x, y, k=1.0):
        ang = math.atan2(y, x)
        kk = k * (1 + 0.10 * math.sin(3 * ang + 1) + 0.06 * math.sin(5 * ang + 2) + 0.04 * math.sin(9 * ang))
        u = (x * math.cos(th) + y * math.sin(th)) / (A_ * kk)
        v = (-x * math.sin(th) + y * math.cos(th)) / (B_ * kk)
        return u * u + v * v < 1

    streets = [catmull([(-900, -350), (-500, -180), (-150, -20), (60, 120)], 10),
               catmull([(-700, -650), (-420, -380), (-120, -110), (60, 110)], 10),
               catmull([(600, -200), (380, -40), (200, 40), (60, 110)], 10)]

    def near_street(x, y):
        return min(np.hypot(s[:, 0] - x, s[:, 1] - y).min() for s in streets) < 7

    monuments = [(60, 120, 70), (300, -40, 45), (-560, -260, 40), (115, 205, 25), (-1180, -700, 120)]

    step = 25
    for gx in np.arange(-1100, 1100, step):
        for gy in np.arange(-900, 900, step):
            x = gx + rng.uniform(-5, 5)
            y = gy + rng.uniform(-5, 5)
            if not inside(x, y) or rdist(x, y) < 20 or near_street(x, y):
                continue
            if any(math.hypot(x - mx, y - my) < mr for mx, my, mr in monuments):
                continue
            w, d = rng.uniform(15, 24), rng.uniform(15, 24)
            h = rng.uniform(7, 14)
            ang = th + rng.normal(0, 0.12)
            tone = rng.uniform(0.82, 1.05)
            base = (int(208 * tone), int(192 * tone), int(162 * tone))
            if rng.random() < 0.12:
                base = (int(196 * tone), int(168 * tone), int(128 * tone))
            box(x, y, w, d, h, ang, base, court=rng.random() < 0.75)

    # al-Qarawiyyin: broad hypostyle hall with parallel green-tiled roofs + square minaret
    qx, qy = 60, 120
    z = box(qx, qy, 95, 75, 10, th, (205, 190, 160))
    gable_roof(qx, qy, 95, 75, z, th + math.pi / 2, GREEN, 3.5, n=8)
    minaret(qx - 40, qy + 30, 26, 7.5, th)
    # Andalusiyyin mosque (east bank)
    ax_, ay_ = 300, -40
    z = box(ax_, ay_, 60, 45, 9, th, (205, 190, 160))
    gable_roof(ax_, ay_, 60, 45, z, th + math.pi / 2, GREEN, 3.0, n=5)
    minaret(ax_ + 22, ay_ + 20, 22, 6.5, th)
    # Marinid madrasas: al-Attarine (near Qarawiyyin) and Bou Inania (west)
    z = box(115, 205, 32, 30, 12, th, (210, 196, 166), court=True)
    gable_roof(115, 205, 32, 6, z, th, GREEN, 2.0)
    z = box(-560, -260, 48, 40, 12, th, (210, 196, 166), court=True)
    gable_roof(-560, -260, 48, 6, z, th, GREEN, 2.0)
    minaret(-560 + 20, -260 - 15, 24, 6.5, th)
    # neighbourhood mosques
    for _ in range(16):
        while True:
            x, y = rng.uniform(-1000, 1000), rng.uniform(-800, 800)
            if inside(x, y, 0.92) and rdist(x, y) > 30:
                break
        minaret(x, y, rng.uniform(16, 21), 5.0, th)
    # city walls with towers
    for k in range(260):
        a0 = 2 * math.pi * k / 260
        a1 = 2 * math.pi * (k + 1) / 260
        p0 = (A_ * 1.05 * math.cos(a0), B_ * 1.05 * math.sin(a0))
        p1 = (A_ * 1.05 * math.cos(a1), B_ * 1.05 * math.sin(a1))
        R = lambda p: (p[0] * math.cos(th) - p[1] * math.sin(th), p[0] * math.sin(th) + p[1] * math.cos(th))
        q0, q1 = R(p0), R(p1)
        mx, my = (q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2
        ln = math.hypot(q1[0] - q0[0], q1[1] - q0[1])
        ang = math.atan2(q1[1] - q0[1], q1[0] - q0[0])
        if rdist(mx, my) < 25:
            continue
        box(mx, my, ln + 1, 4, 9, ang, (176, 140, 100))
        if k % 6 == 0:
            box(mx, my, 10, 10, 13, ang, (170, 134, 96))
    houses_faces = len(faces)

    # ground mesh + river + orchards
    gfaces, gcols = [], []
    G = 90.0
    for gx in np.arange(-2600, 2600, G):
        for gy in np.arange(-2400, 2400, G):
            cs = [(gx, gy), (gx + G, gy), (gx + G, gy + G), (gx, gy + G)]
            q = np.array([[a, b, ground(a, b) - 1.5] for a, b in cs])
            cx, cy = gx + G / 2, gy + G / 2
            if inside(cx, cy, 1.08):
                c = (150, 128, 96)
            else:
                n = rng.uniform(0.85, 1.1)
                n = 0.93 + 0.1 * math.sin(gx / 310.0 + gy / 170.0) + rng.uniform(-0.03, 0.03)
                c = (int(112 * n), int(114 * n), int(76 * n))
            gfaces.append(q)
            gcols.append(c)
    for a, b in zip(rs[:-1], rs[1:]):
        dx, dy = b - a
        L = math.hypot(dx, dy)
        nx, ny = -dy / L * 7, dx / L * 7
        za, zb = ground(*a) - 0.6, ground(*b) - 0.6
        gfaces.append(np.array([[a[0] + nx, a[1] + ny, za], [b[0] + nx, b[1] + ny, zb], [b[0] - nx, b[1] - ny, zb], [a[0] - nx, a[1] - ny, za]]))
        gcols.append((64, 96, 110))
    for _ in range(900):  # olive trees outside the walls
        x, y = rng.uniform(-2400, 2400), rng.uniform(-2200, 2200)
        if inside(x, y, 1.12):
            continue
        box(x, y, 9, 9, 5, rng.uniform(0, 3), (70, 88, 52), z0=ground(x, y) - 0.5)

    F = np.array(faces + gfaces, np.float32)
    C = np.array(cols + gcols, np.float32)
    isground = np.zeros(len(F), bool)
    isground[len(faces): len(faces) + len(gfaces)] = True
    # trees were appended after ground in faces list -> fix ordering
    return F, C, isground, dict(qarawiyyin=(qx - 40, qy + 30, ground(qx, qy) + 34),
                                attarine=(115, 205, ground(115, 205) + 16),
                                bouinania=(-560 + 20, -260 - 15, ground(-560, -260) + 30),
                                andalus=(ax_ + 22, ay_ + 20, ground(ax_, ay_) + 28))


CITY = None


def lookat(cpos, tgt):
    f = np.array(tgt, float) - np.array(cpos, float)
    f /= np.linalg.norm(f)
    r = np.cross(f, [0, 0, 1.0])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    return np.array(cpos, float), r, u, f


def proj(cam, pts, fpx):
    C, r, u, f = cam
    v = pts - C
    x, y, z = v @ r, v @ u, v @ f
    return np.stack([W / 2 + fpx * x / np.maximum(z, 0.1), H / 2 - fpx * y / np.maximum(z, 0.1)], -1), z


CITYKEYS = [  # t, camera pos, target, fov(h deg)
    (33.6, (300, -1600, 2600), (40, 60, 0), 48),
    (36.0, (-200, -1500, 1050), (60, 100, 40), 52),
    (40.6, (-750, -700, 420), (80, 140, 40), 56),
    (49.4, (-900, -1300, 650), (60, 120, 40), 54),
    (52.4, (-300, -2200, 2400), (40, 80, 0), 52),
    (54.0, (0, -1800, 4200), (40, 60, 0), 46),
]


def city_cam(t):
    k = CITYKEYS
    if t <= k[0][0]:
        a = b = k[0]
        u = 0
    elif t >= k[-1][0]:
        a = b = k[-1]
        u = 0
    else:
        for a, b in zip(k[:-1], k[1:]):
            if a[0] <= t <= b[0]:
                break
        u0 = (t - a[0]) / (b[0] - a[0])
        u = 0.55 * u0 + 0.45 * ease3(u0)
    lerp = lambda p, q: tuple(pp + (qq - pp) * u for pp, qq in zip(p, q))
    return lerp(a[1], b[1]), lerp(a[2], b[2]), a[3] + (b[3] - a[3]) * u


def sky(golden=1.0):
    y = np.linspace(0, 1, H)[:, None]
    top = np.array([12, 24, 46], np.float32)
    hor = np.array([226, 170, 112], np.float32) * golden + np.array([120, 130, 150], np.float32) * (1 - golden)
    c = top * (1 - y ** 0.7)[..., None] + hor * (y ** 0.7)[..., None]
    return np.repeat(c, W, axis=1).reshape(H, W, 3)


SKY = None


def render_city(t, golden=0.0):
    global CITY, SKY
    if CITY is None:
        CITY = build_city()
    F, C, isg, pois = CITY
    pos, tgt, fov = city_cam(t)
    cam = lookat(pos, tgt)
    S = 1.5
    fpx = (W / 2) / math.tan(math.radians(fov / 2))
    flat = F.reshape(-1, 3)
    sp, z = proj(cam, flat, fpx)
    sp = sp.reshape(-1, 4, 2) * S
    z = z.reshape(-1, 4)
    # normals for shading + culling
    e1 = F[:, 1] - F[:, 0]
    e2 = F[:, 3] - F[:, 0]
    n = np.cross(e1, e2)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    cen = F.mean(1)
    tocam = cam[0] - cen
    facing = np.einsum("ij,ij->i", n, tocam) > 0
    # both-sided for flat tops / ground (normal +z or -z)
    flip = n[:, 2] < -0.5
    n[flip] *= -1
    facing |= flip | isg
    sun = np.array([-0.55, -0.45, 0.62]) if golden < 0.5 else np.array([-0.75, -0.25, 0.35])
    sun = sun / np.linalg.norm(sun)
    lam = np.clip(n @ sun, 0, 1)
    shade = 0.5 + 0.62 * lam
    warm = np.array([1.0, 0.97, 0.9]) + golden * np.array([0.12, 0.0, -0.12])
    col = C * shade[:, None] * warm[None]
    depth = np.linalg.norm(tocam, axis=1)
    fog = np.clip((depth - 900) / 4500, 0, 0.85)[:, None]
    fogc = np.array([200, 170, 140]) * golden + np.array([150, 160, 172]) * (1 - golden)
    col = col * (1 - fog) + fogc * fog
    ok = facing & (z.min(1) > 2)
    xs, ys = sp[..., 0], sp[..., 1]
    ok &= (xs.max(1) > 0) & (xs.min(1) < W * S) & (ys.max(1) > 0) & (ys.min(1) < H * S)
    idx = np.nonzero(ok)[0]
    # painter: ground first, then by distance far->near
    order = idx[np.lexsort((-depth[idx], ~isg[idx]))]
    if SKY is None or SKY[0] != round(golden, 2):
        SKY = (round(golden, 2), Image.fromarray(np.clip(sky(golden), 0, 255).astype(np.uint8)).resize((int(W * S), int(H * S))))
    im = SKY[1].copy()
    d = ImageDraw.Draw(im)
    colu = np.clip(col, 0, 255).astype(np.uint8)
    for i in order:
        q = sp[i]
        c = tuple(colu[i])
        d.polygon([tuple(q[0]), tuple(q[1]), tuple(q[2]), tuple(q[3])], fill=c, outline=c if isg[i] else None)
    im = im.resize((W, H), Image.LANCZOS)
    pp = {}
    for k, v in pois.items():
        s2, zz = proj(cam, np.array([v], float), fpx)
        pp[k] = (s2[0][0], s2[0][1], zz[0])
    return im, pp


# --------------------------------------------------------------- blueprint
def build_blueprint():
    """Elevation of a Marinid madrasa courtyard + minaret (illustrative, coordinates in a 1000x1700 sheet)."""
    L = []  # (polyline, kind)

    def add(pts, kind="main"):
        L.append((np.array(pts, float), kind))
    gy = 1350
    add([(40, gy), (960, gy)])
    # zellige dado with 8-point stars
    add([(60, gy - 110), (700, gy - 110)])
    for cx in np.arange(90, 690, 60):
        cy = gy - 55
        pts = []
        for k in range(17):
            r = 24 if k % 2 == 0 else 11
            a = math.pi * k / 8
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        add(pts, "fine")
    # arcade of horseshoe arches
    cols_x = [60, 190, 320, 450, 580, 700]
    top = gy - 470
    for x0, x1 in zip(cols_x[:-1], cols_x[1:]):
        xm, r = (x0 + x1) / 2, (x1 - x0) / 2 - 14
        add([(x0 + 14, gy - 110), (x0 + 14, top + 120)])
        add([(x1 - 14, gy - 110), (x1 - 14, top + 120)])
        arc = [(xm + r * 1.08 * math.cos(a), top + 120 - r * 1.08 * math.sin(a))
               for a in np.linspace(-0.35, math.pi + 0.35, 40)]
        add(arc)
        arc2 = [(xm + r * 0.86 * math.cos(a), top + 125 - r * 0.86 * math.sin(a)) for a in np.linspace(-0.3, math.pi + 0.3, 36)]
        add(arc2, "fine")
    # carved stucco band (lattice) and cedar eave
    add([(50, top - 30), (710, top - 30)])
    add([(50, top - 130), (710, top - 130)])
    for x in np.arange(60, 700, 32):
        add([(x, top - 40), (x + 16, top - 80), (x + 32, top - 40)], "fine")
        add([(x, top - 120), (x + 16, top - 80), (x + 32, top - 120)], "fine")
    add([(30, top - 150), (730, top - 150)])
    for x in np.arange(40, 730, 24):
        add([(x, top - 150), (x, top - 168), (x + 12, top - 168)], "fine")
    # green-tile roof
    add([(20, top - 170), (380, top - 300), (740, top - 170)])
    for k in range(1, 9):
        add([(20 + k * 40, top - 170 - k * 14.4), (740 - k * 40, top - 170 - k * 14.4)], "fine")
    # minaret (square shaft, sebka panels, crenellations, lantern, finial)
    mx0, mx1, mtop = 770, 940, 260
    add([(mx0, gy), (mx0, mtop), (mx1, mtop), (mx1, gy)])
    for py in (420, 700, 980):
        add([(mx0 + 25, py + 220), (mx0 + 25, py), (mx1 - 25, py), (mx1 - 25, py + 220)])
        for k in range(4):  # sebka rhombus lattice
            yy = py + 30 + k * 45
            for xx in np.arange(mx0 + 35, mx1 - 35, 30):
                add([(xx, yy + 22), (xx + 15, yy), (xx + 30, yy + 22), (xx + 15, yy + 44), (xx, yy + 22)], "fine")
    add([(mx0 - 8, mtop + 20), (mx1 + 8, mtop + 20)])
    for x in np.arange(mx0, mx1, 34):
        add([(x, mtop), (x, mtop - 26), (x + 8, mtop - 34), (x + 16, mtop - 26), (x + 16, mtop)], "fine")
    add([(820, mtop), (820, 140), (890, 140), (890, mtop)])
    add([(855, 140), (855, 70)])
    for cy, r in ((120, 10), (95, 8), (75, 6)):
        add([(855 + r * math.cos(a), cy + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 20)], "gold")
    # courtyard fountain in front
    add([(380 + 150 * math.cos(a), gy + 80 + 26 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 60)])
    add([(380 + 110 * math.cos(a), gy + 80 + 18 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 50)], "fine")
    return L


BP = None


def render_blueprint(t, t0, t1):
    global BP
    if BP is None:
        BP = build_blueprint()
    u = (t - t0) / (t1 - t0)
    prog = clamp(u / 0.72)
    # camera over the sheet: start on arcade, drift up the minaret
    zoom = 0.78 + 0.22 * ease(u)
    cx = 470 + 220 * ease3(clamp((u - 0.35) / 0.6))
    cy = 960 - 380 * ease3(clamp((u - 0.35) / 0.6))
    im = Image.new("RGB", (W, H), (8, 20, 40))
    ov = Overlay()
    # grid
    tf = lambda p: ((p[:, 0] - cx) * zoom + W / 2, (p[:, 1] - cy) * zoom + H / 2 - 120)
    for g in range(-400, 1500, 50):
        a = np.array([[g, -300], [g, 2000]], float)
        x, y = tf(a)
        ov.line(list(zip(x, y)), (60, 90, 130), 1, 0.22)
        a = np.array([[-400, g * 1.3], [1500, g * 1.3]], float)
        x, y = tf(a)
        ov.line(list(zip(x, y)), (60, 90, 130), 1, 0.22)
    n = len(BP)
    for i, (pts, kind) in enumerate(BP):
        st = i / n * 0.85
        p = clamp((prog - st) / 0.15)
        if p <= 0:
            continue
        x, y = tf(pts)
        sub, _ = partial(np.stack([x, y], 1), p)
        col = {"main": (226, 214, 190), "fine": (200, 170, 110), "gold": GOLD}[kind]
        wd = {"main": 2.4, "fine": 1.4, "gold": 2.0}[kind]
        ov.line([tuple(q) for q in sub], col, wd, 0.95)
    return ov.compose(im)


# ------------------------------------------------------------ narration
LINES = [  # start, end, Darija, English
    (0.4, 7.5, "شوفو هاد النقطة فشمال إفريقيا، هادي فاس. مدينة بعيدة على البحر، ولكن العالم كامل جا ليها. كيفاش؟", "This point in North Africa is Fez: far from the sea, yet the whole world came to it. How?"),
    (7.6, 14.0, "عام ٧٨٩، إدريس الأول بنى أول نواة ديال المدينة، على الضفة الشرقية ديال واد فاس", "In 789, Idris I founded the first core of the city on the east bank of the Fez river."),
    (14.0, 21.4, "ولدو إدريس الثاني بنى مدينة فالضفة الأخرى، وولات فاس عاصمة سياسية، مربوطة بوليلي، مكناس، تازة وطنجة", "His son Idris II built a city on the other bank; Fez became a capital linked to Walila, Meknes, Taza and Tangier."),
    (21.5, 30.2, "فاس كاينة فبلاصة ذهبية، بين البحر والصحرا. القوافل كتمشي لسجلماسة، كتقطع الصحرا لتغازى ديال الملح، وتوصل لتمبكتو ديال الذهب", "A golden position between sea and Sahara: caravans went to Sijilmasa, across to Taghaza's salt and Timbuktu's gold."),
    (30.3, 39.6, "التجارة جابت الناس، والناس بناو المدينة، دروب، أسواق وجوامع. وفي قلبها القرويين، اللي أسساتو فاطمة الفهرية عام ٨٥٩", "Trade brought people, and people built the city — alleys, markets, mosques — with al-Qarawiyyin, founded by Fatima al-Fihri in 859."),
    (39.7, 48.8, "مع المرينيين، فاس رجعات عاصمة. تبنات المدارس، بحال العطارين والبوعنانية، اللي باقيين حتى لليوم، وجاو ليها العلماء والطلبة من بعيد", "Under the Marinids Fez was a capital again; madrasas like al-Attarine and Bou Inania, still standing, drew scholars from afar."),
    (49.0, 53.9, "فاس ما غزاتش العالم بالسيف، ولكن العالم هو اللي جا يتلاقى فيها", "Fez did not conquer the world by the sword... the world came to meet in Fez."),
]


def wrap(text, fnt, maxw, rtl=False):
    words = text.split()
    lines, cur = [], ""
    for w_ in words:
        t2 = (cur + " " + w_).strip()
        if fnt.getlength(t2, direction="rtl" if rtl else None) > maxw and cur:
            lines.append(cur)
            cur = w_
        else:
            cur = t2
    if cur:
        lines.append(cur)
    return lines


VO_DUR = [6.87, 6.19, 7.18, 8.48, 9.14, 8.93, 4.70]  # spoken length of each line in the voice-over


def subtitles(ov, t):
    """Instagram-style kinetic captions: 3-word chunks, active word in gold."""
    for k, (a, b, ar, en) in enumerate(LINES):
        if not (a - 0.1 <= t <= b):
            continue
        words = ar.replace("،", "").split()
        wts = np.cumsum([0] + [len(w_) + 2 for w_ in words])
        wt = a + wts / wts[-1] * VO_DUR[k]
        cur = int(np.clip(np.searchsorted(wt, t, side="right") - 1, 0, len(words) - 1))
        c0 = cur // 3 * 3
        chunk = words[c0:c0 + 3]
        tc = wt[c0]
        pop = ease((t - tc) / 0.12)
        al = win(t, a - 0.1, b, 0.1, 0.25)
        fs = int(76 + 8 * (1 - pop))
        fnt = font("ar", fs * SS)
        widths = [fnt.getlength(w_, direction="rtl") for w_ in chunk]
        gap = 22 * SS
        tot = sum(widths) + gap * (len(chunk) - 1)
        x = (W * SS + tot) / 2  # RTL: start from the right
        y = (1560 + 14 * (1 - pop)) * SS
        for wi, (w_, wd) in enumerate(zip(chunk, widths)):
            col = GOLD if c0 + wi == cur else (255, 252, 244)
            ov.d.text((x - wd, y), w_, font=fnt, fill=col + (int(255 * al),), anchor="lm", direction="rtl", language="ar",
                      stroke_width=int(5 * SS), stroke_fill=(4, 10, 22, int(230 * al)))
            x -= wd + gap


def big_date(ov, t, t0, text, y=820):
    a = win(t, t0, t0 + 2.3, 0.08, 0.4)
    if a <= 0:
        return
    sc = 1 + 0.35 * (1 - ease((t - t0) / 0.25))
    ov.text(W / 2, y, text, ("bold", int(210 * sc)), GOLD, a, anchor="mm", shadow=False)
    ov.d.text((W / 2 * SS, y * SS), text, font=font("bold", int(210 * sc) * SS), fill=GOLD + (int(255 * a),), anchor="mm",
              stroke_width=int(8 * SS), stroke_fill=(4, 10, 22, int(220 * a)))


def chip(ov, x, y, text, a, col=GOLD):
    if a <= 0:
        return
    f = font("sans", 19 * SS)
    tw = sum(f.getlength(c) + 2 * SS for c in text) / SS
    ov.d.rounded_rectangle([(x - tw / 2 - 16) * SS, (y - 20) * SS, (x + tw / 2 + 16) * SS, (y + 20) * SS], radius=20 * SS,
                           fill=(6, 14, 28, int(170 * a)), outline=col + (int(200 * a),), width=int(1.5 * SS))
    ov.text(x, y + 1, text, ("sans", 19), col, a, anchor="mm", spacing=2, shadow=False)


def header(ov, t, kicker, title, a0, a1, arabic=None):
    a = win(t, a0, a1, 0.6, 0.6)
    if a <= 0:
        return
    rise = (1 - ease((t - a0) / 0.8)) * 20
    ov.d.rounded_rectangle([90 * SS, (128 + rise) * SS, (W - 90) * SS, (350 + rise) * SS], radius=30 * SS, fill=(4, 10, 22, int(105 * a)))
    ov.text(W / 2, 168 + rise, kicker, ("sans", 21), GOLD, a, anchor="mm", spacing=6)
    ov.line([(W / 2 - 60 * a, 200 + rise), (W / 2 + 60 * a, 200 + rise)], GOLD, 1.5, a)
    ov.text(W / 2, 250 + rise, title, ("serif", 54), INK, a, anchor="mm")
    if arabic:
        ov.text(W / 2, 318 + rise, arabic, ("ar5", 38), (232, 214, 176), a * 0.95, anchor="mm", rtl=True)


# ----------------------------------------------------------------- grading
PAPER = None
VIG = None


def parchment(img, parch):
    global PAPER
    if PAPER is None:
        PAPER = (0.86 + 0.2 * fbm((H, W), 256, 91, 6))[..., None]
    a = np.asarray(img, np.float32)
    lum = (a @ np.array([0.3, 0.55, 0.15]))[..., None] / 255.0
    dark = np.array([70, 50, 32], np.float32)
    light = np.array([236, 218, 180], np.float32)
    sep = (dark + (light - dark) * np.clip(lum * 1.1 + 0.25, 0, 1)) * PAPER
    return Image.fromarray(np.clip(a * (1 - parch) + sep * parch, 0, 255).astype(np.uint8))


def grade(img, t, parch=0.0, grain_seed=0):
    global PAPER, VIG
    a = np.asarray(img, np.float32)
    if parch > 0:
        if PAPER is None:
            PAPER = (0.86 + 0.2 * fbm((H, W), 256, 91, 6))[..., None]
        lum = (a @ np.array([0.3, 0.55, 0.15]))[..., None] / 255.0
        dark = np.array([58, 40, 26], np.float32)
        light = np.array([232, 212, 172], np.float32)
        sep = (dark + (light - dark) * np.clip(lum * 1.35 + 0.1, 0, 1)) * PAPER
        a = a * (1 - parch) + sep * parch
    if VIG is None:
        yy, xx = np.mgrid[0:H, 0:W]
        r = np.hypot((xx - W / 2) / (W * 0.62), (yy - H * 0.52) / (H * 0.6))
        v = 1 - 0.5 * np.clip(r - 0.45, 0, 1) ** 1.6
        topfade = np.clip(1 - (yy / H) / 0.22, 0, 1) ** 2 * 0.45
        VIG = (v * (1 - topfade))[..., None].astype(np.float32)
    a = a * VIG
    rng = np.random.default_rng(grain_seed)
    a += rng.normal(0, 3.2, (H, W, 1)).astype(np.float32)
    # gentle filmic curve, warm highlights / cool shadows
    a = np.clip(a / 255.0, 0, 1)
    a = a * a * (3 - 2 * a) * 0.35 + a * 0.65
    a = a * np.array([1.02, 1.0, 0.97]) + np.array([0.0, 0.004, 0.018]) * (1 - a)
    return Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))


# ----------------------------------------------------------------- scenes
SETTLE1 = [(-4.9655, 34.0570), (-4.9615, 34.0600), (-4.9620, 34.0650), (-4.9660, 34.0675), (-4.9700, 34.0640), (-4.9700, 34.0595)]
SETTLE2 = [(-4.9805, 34.0610), (-4.9740, 34.0620), (-4.9720, 34.0665), (-4.9735, 34.0715), (-4.9790, 34.0720), (-4.9830, 34.0670)]


def map_layers(t, ov, cam):
    # ---------------- Scene 1: world -> Morocco -> Fez marker
    fez = P["Fez"]
    x, y = cam.px(*fez)
    if 5.4 < t < 10.5:
        a = win(t, 5.6, 9.6, 0.4, 0.8)
        u = clamp((t - 6.2) / 1.2)
        ov.ring(x, y, 12 + 90 * ease(u), GOLD, 2.0, a * (1 - u) * 0.9)
        ov.ring(x, y, 12 + 50 * ease(clamp(u * 1.4)), GOLD, 1.5, a * (1 - clamp(u * 1.4)) * 0.7)
        drop = (1 - ease(clamp((t - 5.9) / 0.5))) * 60
        ov.line([(x, y - 70 - drop), (x, y - 14 - drop * 0.5)], GOLD, 2, a)
        ov.dot(x, y - drop * 0.2, 9, GOLD, a, outline=(255, 245, 220), ow=2)
        ov.text(x, y - 120 - drop, "FEZ", ("serif", 64), INK, a, anchor="mm")
        ov.text(x, y - 175 - drop, "فاس", ("ar", 46), (236, 214, 170), a, anchor="mm", rtl=True)
        coord = "34.06° N   4.98° W"
        n = int(len(coord) * clamp((t - 6.4) / 1.0))
        ov.text(x, y + 44, coord[:n], ("sans5", 20), (210, 200, 180), a, anchor="mm", spacing=2)
    if 2.0 < t < 6.4:
        a = win(t, 2.4, 6.2, 0.6, 0.5)
        for nm, (lo, la), sd in [("Mediterranean Sea", (4.0, 38.2), "m"), ("Atlantic Ocean", (-15.5, 33.0), "m"), ("Sahara", (2.0, 24.0), "m")]:
            px_, py_ = cam.px(lo, la)
            ov.text(px_, py_, nm.upper(), ("sans5", 20), (190, 200, 210), a * 0.8, anchor="mm", spacing=5)
        mx_, my_ = cam.px(-6.4, 31.6)
        ov.text(mx_, my_, "MOROCCO", ("serif", 40), INK, a * win(t, 3.8, 6.2, 0.6, 0.4), anchor="mm", spacing=6)

    # ---------------- Scene 2/3: river, two foundations
    if 8.8 < t < 18.6:
        a = win(t, 8.8, 18.4, 0.3, 0.8)
        pr = clamp((t - 9.2) / 2.6)
        route(ov, cam, OUED_FES, ease(pr), col=(40, 86, 130), width=9, alpha=a, head=False)
        if pr > 0.4:
            rx, ry = cam.px(-4.996, 34.0485)
            ov.text(rx, ry + 34, "Oued Fes", ("serif5", 34), (60, 80, 110), a * clamp((pr - 0.4) * 3), anchor="mm", shadow=False)
            ov.text(rx, ry + 72, "واد فاس", ("ar5", 30), (60, 80, 110), a * clamp((pr - 0.4) * 3), anchor="mm", rtl=True, shadow=False)
        s1 = clamp((t - 11.2) / 1.2)
        if s1 > 0:
            pts = cam.pxa(SETTLE1 + [SETTLE1[0]])
            sub, _ = partial(pts, ease(s1))
            ov.poly([tuple(q) for q in pts], (150, 60, 40), a * 0.25 * s1)
            ov.line([tuple(q) for q in sub], (120, 40, 26), 4, a)
            cx_, cy_ = cam.px(-4.9550, 34.0560)
            ov.text(cx_ + 10, cy_ + 10, "789", ("serif", 64), (110, 40, 24), a * s1, anchor="lm", shadow=False)
            ov.text(cx_ + 10, cy_ + 60, "MADINAT FAS · IDRIS I", ("sans", 20), (90, 50, 30), a * s1, anchor="lm", spacing=2, shadow=False)
            ov.text(cx_ + 10, cy_ + 92, "east bank", ("serif5", 28), (90, 50, 30), a * s1, anchor="lm", shadow=False)
        s2 = clamp((t - 15.3) / 1.2)
        if s2 > 0:
            pts = cam.pxa(SETTLE2 + [SETTLE2[0]])
            sub, _ = partial(pts, ease(s2))
            ov.poly([tuple(q) for q in pts], (150, 60, 40), a * 0.25 * s2)
            ov.line([tuple(q) for q in sub], (120, 40, 26), 4, a)
            cx_, cy_ = cam.px(-4.9845, 34.0745)
            ov.text(cx_, cy_ - 40, "808", ("serif", 64), (110, 40, 24), a * s2, anchor="rm", shadow=False)
            ov.text(cx_, cy_ + 10, "AL-ALIYA · IDRIS II", ("sans", 20), (90, 50, 30), a * s2, anchor="rm", spacing=2, shadow=False)
            ov.text(cx_, cy_ + 42, "west bank", ("serif5", 28), (90, 50, 30), a * s2, anchor="rm", shadow=False)
        chip(ov, W / 2, 1380, "SCHEMATIC RECONSTRUCTION · EXTENTS APPROXIMATE", a * win(t, 10.5, 18.0, 0.5, 0.5))

    # ---------------- Scene 3: political connections across northern Morocco
    if 18.0 < t < 24.2:
        a = win(t, 18.2, 24.0, 0.5, 0.6)
        route(ov, cam, SEBOU, clamp((t - 18.4) / 1.6), col=(90, 150, 200), width=3, alpha=a * 0.8, head=False)
        sx, sy = cam.px(-5.75, 34.47)
        ov.text(sx, sy - 18, "Sebou", ("serif5", 30), (150, 190, 220), a * clamp((t - 19.5) / 0.5), anchor="mm")
        links = [(P["Walila (Volubilis)"], 19.0), (P["Taza"], 19.6), (P["Tangier"], 20.2), (P["Meknes"], 20.6), (P["Ceuta"], 21.0)]
        for dest, t0 in links:
            route(ov, cam, [P["Fez"], ((P["Fez"][0] + dest[0]) / 2, (P["Fez"][1] + dest[1]) / 2 + 0.08), dest],
                  ease(clamp((t - t0) / 1.0)), col=GOLD, width=2.4, alpha=a)
        city_pin(ov, cam, "Fez", *P["Fez"], a, big=True, sub="فاس", side="r")
        city_pin(ov, cam, "Walila", *P["Walila (Volubilis)"], a * clamp((t - 19.8) / 0.4), side="l")
        city_pin(ov, cam, "Meknes", *P["Meknes"], a * clamp((t - 21.4) / 0.4), side="l")
        city_pin(ov, cam, "Taza", *P["Taza"], a * clamp((t - 20.4) / 0.4))
        city_pin(ov, cam, "Tangier", *P["Tangier"], a * clamp((t - 21.0) / 0.4), side="l")
        city_pin(ov, cam, "Ceuta", *P["Ceuta"], a * clamp((t - 21.8) / 0.4))
        for nm, (lo, la) in [("RIF", (-4.3, 35.0)), ("MIDDLE ATLAS", (-4.4, 33.55))]:
            mx_, my_ = cam.px(lo, la)
            ov.text(mx_, my_, nm, ("sans5", 18), (225, 215, 195), a * 0.7, anchor="mm", spacing=6)
        chip(ov, W / 2, 1380, "IDRISID CAPITAL · 9TH CENTURY", a)

    # ---------------- Scene 4: trade routes
    if 23.6 < t < 33.6:
        a = win(t, 23.8, 33.2, 0.6, 0.8)
        route(ov, cam, NIGER, clamp((t - 24.0) / 1.5), col=(90, 150, 200), width=3, alpha=a * 0.7, head=False)
        nx_, ny_ = cam.px(-6.0, 14.2)
        ov.text(nx_, ny_, "Niger", ("serif5", 28), (150, 190, 220), a * clamp((t - 25) / 0.5), anchor="mm")
        R_ = ROUTES
        route(ov, cam, R_["south"], ease(clamp((t - 25.0) / 1.6)), alpha=a)
        route(ov, cam, R_["sahara"], ease(clamp((t - 26.4) / 2.2)), alpha=a)
        route(ov, cam, R_["sahara2"], ease(clamp((t - 27.6) / 1.6)), alpha=a)
        route(ov, cam, R_["east"], ease(clamp((t - 27.0) / 1.8)), alpha=a)
        route(ov, cam, R_["north"], ease(clamp((t - 28.2) / 1.0)), alpha=a)
        route(ov, cam, R_["sea"], ease(clamp((t - 29.1) / 0.5)), alpha=a, dashed=True)
        route(ov, cam, R_["andalus"], ease(clamp((t - 29.5) / 0.9)), alpha=a)
        route(ov, cam, R_["west"], ease(clamp((t - 28.6) / 1.0)), alpha=a)
        city_pin(ov, cam, "Fez", *P["Fez"], a, big=True, sub="فاس", side="r", col=(255, 236, 200))
        pins = [("Sijilmasa", 26.4, "r"), ("Taghaza", 28.4, "r"), ("Walata", 29.6, "l"), ("Timbuktu", 29.3, "r"),
                ("Tlemcen", 28.6, "r"), ("Cordoba", 30.3, "r"), ("Rabat-Sale", 29.5, "l")]
        for nm, t0, sd in pins:
            city_pin(ov, cam, nm, *P[nm], a * clamp((t - t0) / 0.4), side=sd)
        for txt, (lo, la), t0 in [("SALT", (-4.0, 23.0), 28.6), ("GOLD", (-4.6, 15.6), 29.7)]:
            gx_, gy_ = cam.px(lo, la)
            chip(ov, gx_ + 60, gy_ + 40, txt, a * clamp((t - t0) / 0.4))
        hx, hy = cam.px(-2.4, 27.0)
        ov.text(hx + 40, hy, "SAHARA", ("sans5", 26), (240, 220, 180), a * 0.6, anchor="mm", spacing=14)
        chip(ov, W / 2, 1380, "ROUTES GENERALIZED FROM MEDIEVAL SOURCES", a * clamp((t - 25.5) / 0.6))

    # ---------------- Scene 7 ending: the world converges on Fez
    if t > 53.0:
        a = win(t, 53.6, 56.0, 0.8, 0.8)
        for k, nm in enumerate(["south", "east", "north", "west"]):
            route(ov, cam, ROUTES[nm][::-1], ease(clamp((t - 53.8 - k * 0.25) / 1.4)), col=GOLD, width=2.6, alpha=a * 0.9)
        x, y = cam.px(*P["Fez"])
        ov.dot(x, y, 8, GOLD, a, outline=(255, 245, 220), ow=2)
        ov.ring(x, y, 18 + 6 * math.sin(t * 3), GOLD, 1.5, a * 0.6)


def timeline(ov, t, t0, t1):
    a = win(t, t0, t1, 0.6, 0.6)
    if a <= 0:
        return
    y = 230
    x0, x1 = 90, W - 90
    yr0, yr1 = 750, 1500
    evx = {789: 0, 808: 1, 859: 2, 1248: 2.6, 1276: 3, 1323: 4, 1350: 5, 1465: 5.6}
    X = lambda yr: x0 + 40 + evx[yr] / 5.6 * (x1 - x0 - 40)
    pr = ease(clamp((t - t0) / 1.6))
    ov.line([(x0, y), (x0 + (x1 - x0) * pr, y)], (200, 190, 170), 2, a)
    # Marinid band 1248-1465
    mb = clamp((t - t0 - 1.4) / 1.0)
    ov.d.rectangle([X(1248) * SS, (y - 10) * SS, (X(1248) + (X(1465) - X(1248)) * mb) * SS, (y + 10) * SS], fill=GOLD + (int(110 * a),))
    ov.text((X(1248) + X(1465)) / 2, y - 34, "MARINID ERA", ("sans", 19), GOLD, a * mb, anchor="mm", spacing=4)
    evts = [(789, "789", "Idris I"), (808, "808", "Idris II"), (859, "859", "al-Qarawiyyin"),
            (1276, "1276", "Fes el-Jdid"), (1323, "1323", "al-Attarine"), (1350, "1350", "Bou Inania")]
    for k, (yr, lab, desc) in enumerate(evts):
        ap = clamp((t - t0 - 0.4 - k * 0.35) / 0.4) * a
        xx = X(yr)
        ov.dot(xx, y, 6, GOLD if yr > 1200 else INK, ap)
        up = k % 2 == 0
        ov.text(xx, y + (44 if up else 92), lab, ("serif", 34), INK, ap, anchor="mm")
        ov.text(xx, y + (74 if up else 122), desc, ("sans5", 16), (200, 190, 170), ap, anchor="mm", spacing=1)


def frame(i):
    t = i / FPS
    # ------------------------------------------------ choose base layers
    use_map = t < 35.4 or t > 52.0
    use_city = 33.8 < t < 41.6 or 48.6 < t < 54.2
    use_bp = 40.4 < t < 50.0
    base = None
    if use_map:
        cam = map_cam(t)
        base = render_map(cam)
        parch = win(t, 8.0, 18.2, 1.6, 1.4) * 0.92
        if parch > 0:
            base = parchment(base, parch)
        ov = Overlay()
        map_layers(t, ov, cam)
        base = ov.compose(base)
        base = grade(base, t, 0, i)
        # fade map out into the 3D city / fade in from it
        mapw = 1.0
        if 33.8 < t < 35.4:
            mapw = 1 - ease((t - 34.2) / 1.1)
        if 52.0 < t < 54.2:
            mapw = ease((t - 52.4) / 1.4)
    if use_city:
        golden = 1.0 if t > 45 else 0.0
        cim, poi = render_city(t, golden)
        ov = Overlay()
        if t < 41.6:
            ac = win(t, 35.6, 40.8, 0.5, 0.5)
            qx, qy, qz = poi["qarawiyyin"]
            if 0 < qx < W and 0 < qy < H and qz > 0:
                lx = min(W - 330, qx + 140)
                ly = max(420, qy - 260)
                ov.line([(qx, qy), (lx - 10, ly + 40), (lx + 260, ly + 40)], GOLD, 2, ac)
                ov.dot(qx, qy, 6, GOLD, ac, outline=(255, 245, 220), ow=1.5)
                ov.text(lx, ly, "AL-QARAWIYYIN", ("sans", 24), INK, ac, anchor="ls", spacing=3)
                ov.text(lx, ly + 76, "founded 859 · Fatima al-Fihri", ("serif5", 30), (236, 214, 170), ac, anchor="ls")
            ax_, ay_, az_ = poi["andalus"]
            aa = win(t, 37.0, 40.6, 0.5, 0.5)
            if 0 < ax_ < W and 0 < ay_ < H and az_ > 0:
                ov.dot(ax_, ay_, 5, INK, aa)
                ov.text(ax_ - 14, ay_ - 26, "ANDALUSIYYIN MOSQUE", ("sans", 18), INK, aa, anchor="rm", spacing=2)
            header(ov, t, "9TH – 12TH CENTURY", "A Dense Medieval City", 35.2, 40.6, "مدينة مزحومة")
            chip(ov, W / 2, 1380, "ARTISTIC 3D RECONSTRUCTION · NOT TO SCALE", win(t, 35.0, 41.0, 0.5, 0.5))
        else:
            chip(ov, W / 2, 1380, "ARTISTIC 3D RECONSTRUCTION · OLD MEDINA", win(t, 50.0, 53.0, 0.4, 0.4))
        cim = ov.compose(cim)
        cim = grade(cim, t, 0, i + 7)
        if base is None:
            base = cim
        else:
            base = Image.blend(cim, base, mapw)
    if use_bp:
        bim = render_blueprint(t, 40.4, 50.0)
        ov = Overlay()
        timeline(ov, t, 43.0, 49.6)
        ab = win(t, 43.2, 49.4, 0.5, 0.5)
        ov.text(W / 2, 1268, "Bou Inania & al-Attarine", ("serif", 50), INK, ab, anchor="mm")
        ov.text(W / 2, 1318, "MARINID MADRASAS · 1323–1355", ("sans", 20), GOLD, ab, anchor="mm", spacing=4)
        chip(ov, W / 2, 1392, "SURVIVING MONUMENTS · ILLUSTRATIVE DRAWING", ab)
        bim = grade(ov.compose(bim), t, 0, i + 13)
        bw = win(t, 40.4, 50.0, 0.9, 1.0)
        base = bim if base is None else Image.blend(base, bim, bw)

    # ------------------------------------------------ titles + subtitles
    ov = Overlay()
    a = win(t, 0.0, 4.2, 0.05, 0.5)
    if a > 0:
        pop = ease(t / 0.2)
        ov.d.rounded_rectangle([60 * SS, 230 * SS, (W - 60) * SS, 560 * SS], radius=28 * SS, fill=(4, 10, 22, int(215 * a)),
                               outline=GOLD + (int(200 * a),), width=int(2 * SS))
        ov.text(W / 2, 300, "THIS CITY DIDN'T", ("bold", int(70 + 10 * (1 - pop))), INK, a, anchor="mm")
        ov.text(W / 2, 390, "CONQUER THE WORLD", ("bold", int(70 + 10 * (1 - pop))), GOLD, a * ease((t - 0.35) / 0.15), anchor="mm")
        ov.text(W / 2, 485, "the world came to it", ("serif", 58), INK, a * ease((t - 0.9) / 0.3), anchor="mm")
    big_date(ov, t, 8.1, "789")
    big_date(ov, t, 15.3, "808", 760)
    big_date(ov, t, 38.0, "859", 700)
    big_date(ov, t, 44.0, "1350", 860)
    header(ov, t, "LATE 8TH CENTURY", "The Idrisid Foundation", 8.0, 14.8, "التأسيس الإدريسي")
    header(ov, t, "809 ONWARD", "A Political Capital", 15.2, 23.0, "عاصمة سياسية")
    header(ov, t, "CROSSROADS", "Between the Mediterranean and the Sahara", 23.8, 32.2, "بين البحر والصحرا")
    header(ov, t, "13TH – 15TH CENTURY", "The Marinid Golden Age", 40.8, 43.4, None)
    # final card
    af = win(t, 55.4, 70, 1.0, 0)
    if af > 0:
        ov.d.rectangle([0, 0, W * SS, H * SS], fill=(4, 10, 22, int(110 * af)))
        rise = (1 - ease((t - 55.4) / 1.4)) * 20
        ov.text(W / 2, 760 + rise, "Fez", ("serif", 150), INK, af, anchor="mm")
        ov.line([(W / 2 - 120 * af, 860 + rise), (W / 2 + 120 * af, 860 + rise)], GOLD, 2, af)
        ov.text(W / 2, 930 + rise, "A City Where the World Met", ("serif5", 58), INK, af, anchor="mm")
        ov.text(W / 2, 1010 + rise, "فاس، مدينة تلاقى فيها العالم", ("ar", 46), GOLD, af, anchor="mm", rtl=True)
    subtitles(ov, t)
    out = ov.compose(base)
    # Instagram-pace punch-in zoom + gold flash on every scene change, shake on hits
    for tc in (7.6, 15.1, 23.2, 32.0, 41.2, 50.3):
        if tc <= t < tc + 0.45:
            u = (t - tc) / 0.45
            z = 1 + 0.07 * (1 - ease(u))
            sh = 6 * (1 - u) * math.sin(t * 90)
            cw, ch = W / z, H / z
            out = out.crop(((W - cw) / 2 + sh, (H - ch) / 2, (W + cw) / 2 + sh, (H + ch) / 2)).resize((W, H), Image.BICUBIC)
            fl = 0.28 * (1 - ease(u / 0.35))
            if fl > 0:
                out = Image.blend(out, Image.new("RGB", (W, H), (255, 232, 180)), fl)
    # cut-in/out fade
    fb = min(1.0, ease((DUR - t) / 0.6))
    if fb < 1:
        out = Image.blend(Image.new("RGB", (W, H), (0, 0, 0)), out, fb)
    return out.tobytes()


def init_worker():
    load_levels()


# ------------------------------------------------------------------ audio
SR = 48000


def synth_audio(path, vo=None):
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(3)
    mix = np.zeros((n, 2), np.float32)

    def env(a, d, s_len, r):
        tot = int((a + s_len + r) * SR)
        e = np.ones(tot, np.float32)
        ia, ir = int(a * SR), int(r * SR)
        e[:ia] = np.linspace(0, 1, ia)
        e[-ir:] = np.linspace(1, 0, ir)
        return e

    def place(sig, t0, gain=1.0, pan=0.0):
        i0 = int(t0 * SR)
        L = min(len(sig), n - i0)
        if L <= 0:
            return
        s = sig[:L] * gain
        mix[i0:i0 + L, 0] += s * (1 - max(0, pan))
        mix[i0:i0 + L, 1] += s * (1 + min(0, pan))

    def lowpass(x, fc):
        a = math.exp(-2 * math.pi * fc / SR)
        y = np.empty_like(x)
        acc = 0.0
        # vectorized one-pole via lfilter-like recursion in chunks
        from itertools import accumulate
        y = np.array(list(accumulate(x * (1 - a), lambda p, v: p * a + v)), np.float32)
        return y

    # --- music bed: D-based drone with Hijaz colour, slow swells per scene
    freqs = [73.42, 110.0, 146.83, 155.56, 185.0, 220.0]
    bed = np.zeros(n, np.float32)
    for k, f in enumerate(freqs):
        lfo = 0.6 + 0.4 * np.sin(2 * np.pi * (0.05 + 0.013 * k) * t + k)
        g = [0.32, 0.22, 0.16, 0.05, 0.06, 0.08][k]
        bed += g * lfo * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.003 * t) + 0.12 * np.sin(2 * np.pi * f * 3.01 * t))
    shape = np.interp(t, [0, 3, 7, 8, 23, 24, 32, 34, 41, 49, 52, 55.5, 57, 58], [0, .5, .7, .55, .7, .8, .85, .75, .8, .9, .75, 1.0, .8, 0])
    bed *= shape * 0.22
    mix[:, 0] += bed
    mix[:, 1] += np.roll(bed, 600)

    # --- plucked (Karplus-Strong) Hijaz motif, sparse
    def pluck(f, dur=1.6):
        N = int(SR / f)
        buf = rng.uniform(-1, 1, N).astype(np.float32)
        out = np.zeros(int(dur * SR), np.float32)
        for i in range(len(out)):
            out[i] = buf[i % N]
            buf[i % N] = 0.497 * (buf[i % N] + buf[(i + 1) % N])
        return out * np.exp(-np.arange(len(out)) / SR * 2.2)
    scale = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33]
    motif = [(0, 0), (0.45, 2), (0.9, 1), (1.35, 0), (2.4, 4), (2.85, 3), (3.3, 2)]
    for start in (8.0, 24.0, 41.0, 50.5):
        for dt, deg in motif:
            place(pluck(scale[deg] / 2, 1.4), start + dt, 0.11, pan=rng.uniform(-0.4, 0.4))

    def noise_sweep(dur, f0, f1, gain):
        m = int(dur * SR)
        x = rng.normal(0, 1, m).astype(np.float32)
        # moving-average bandlimit with time-varying width ~ crude sweep
        out = np.zeros(m, np.float32)
        seg = 1024
        for s in range(0, m, seg):
            fr = s / m
            fc = f0 + (f1 - f0) * fr
            k = max(1, int(SR / fc / 2))
            blk = x[max(0, s - k): s + seg]
            sm = np.convolve(blk, np.ones(k) / k, mode="same")[-min(seg, m - s):]
            out[s: s + len(sm)] = sm
        e = np.sin(np.pi * np.linspace(0, 1, m)) ** 2
        return out * e * gain

    def boom(gain=0.9):
        m = int(2.2 * SR)
        tt = np.arange(m) / SR
        f = 70 * np.exp(-tt * 1.6) + 32
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = np.sin(ph) * np.exp(-tt * 2.0)
        click = rng.normal(0, 1, m) * np.exp(-tt * 60) * 0.3
        return ((s + click) * gain).astype(np.float32)

    def chime(f=1318.5, gain=0.18):
        m = int(2.5 * SR)
        tt = np.arange(m) / SR
        s = (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * f * 2.76 * tt) + 0.2 * np.sin(2 * np.pi * f * 5.4 * tt))
        return (s * np.exp(-tt * 2.6) * gain).astype(np.float32)

    def pen(dur, gain=0.05):
        m = int(dur * SR)
        x = rng.normal(0, 1, m).astype(np.float32)
        x = x - np.convolve(x, np.ones(6) / 6, "same")  # high-passed scratch
        grain = 0.6 + 0.4 * np.abs(np.sin(np.arange(m) / SR * 2 * np.pi * 7))
        e = np.minimum(1, np.minimum(np.arange(m) / (0.08 * SR), (m - np.arange(m)) / (0.2 * SR)))
        tone = 0.25 * np.sin(2 * np.pi * np.cumsum(np.linspace(300, 520, m)) / SR)
        return ((x * grain + tone) * e * gain).astype(np.float32)

    for t0, d in [(1.4, 1.8), (7.2, 1.6), (16.6, 1.6), (23.4, 1.4), (32.4, 1.8), (34.0, 1.4), (40.2, 1.2), (49.4, 1.6), (52.4, 1.8)]:
        place(noise_sweep(d, 300, 5000, 0.5), t0 - d * 0.5, 0.9, pan=rng.uniform(-0.3, 0.3))
    for t0 in (6.2, 11.2, 15.3, 35.0, 55.5):
        place(boom(0.9 if t0 != 55.5 else 1.2), t0, 1.0)
    for t0 in (6.6, 11.8, 15.9, 19.2, 26.4, 29.3, 36.0, 41.2, 43.4, 55.8):
        place(chime(1318.5 if t0 < 40 else 1567.98), t0, 1.0, pan=rng.uniform(-0.5, 0.5))
    for t0, d in [(9.2, 2.6), (11.2, 1.2), (15.3, 1.2), (19.0, 3.0), (25.0, 1.6), (26.4, 2.2), (27.0, 1.8), (28.2, 2.2),
                  (41.0, 5.0), (53.8, 2.0)]:
        place(pen(d, 0.05), t0, 1.0, pan=rng.uniform(-0.4, 0.4))
    # Moroccan-style percussion (doum / tek) at 92 bpm, building through the story
    def doum():
        m = int(0.5 * SR); tt = np.arange(m) / SR
        return (np.sin(2 * np.pi * (95 * np.exp(-tt * 3) + 55) * tt) * np.exp(-tt * 9)).astype(np.float32)

    def tek():
        m = int(0.12 * SR); tt = np.arange(m) / SR
        x = rng.normal(0, 1, m) - np.convolve(rng.normal(0, 1, m), np.ones(4) / 4, "same")
        return (x * np.exp(-tt * 45) * 0.5 + np.sin(2 * np.pi * 820 * tt) * np.exp(-tt * 30) * 0.4).astype(np.float32)
    beat = 60 / 92
    pattern = [(0, "D"), (1, "T"), (1.5, "T"), (2, "D"), (3, "T")]
    perc_gain = lambda x: float(np.interp(x, [0, 7, 8, 22, 23.2, 32, 34, 40.5, 41, 49, 50, 55.4, 58], [0, 0, .35, .45, .7, .7, .4, .5, .8, .9, .5, .6, 0]))
    bar = 0.0
    while bar < DUR:
        for off, kind in pattern:
            tt0 = bar + off * beat
            g = perc_gain(tt0)
            if g > 0 and tt0 < DUR:
                place(doum() if kind == "D" else tek(), tt0, g * (0.55 if kind == "D" else 0.22), pan=0 if kind == "D" else rng.uniform(-.3, .3))
        bar += 4 * beat
    # ambient: wind over the map, distant city murmur in 3D scenes
    wind = np.convolve(rng.normal(0, 1, n).astype(np.float32), np.ones(200) / 200, "same") * 0.35
    city_amb = np.convolve(rng.normal(0, 1, n).astype(np.float32), np.ones(40) / 40, "same") * 0.15
    wa = np.interp(t, [0, 2, 33, 35, 52, 54, 58], [0, 1, 1, .2, .2, 1, 0])
    ca = np.interp(t, [0, 34, 36, 40, 41, 49, 50, 53, 54, 58], [0, 0, 1, 1, 0, 0, 1, 1, 0, 0])
    mix[:, 0] += wind * wa + city_amb * ca
    mix[:, 1] += np.roll(wind, 300) * wa + np.roll(city_amb, 500) * ca
    mix *= 0.9 / max(1e-6, np.abs(mix).max())
    data = (mix * 32767).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(data.tobytes())


def write_srt(path):
    def ts(x):
        ms = int(round(x * 1000))
        return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    with open(path, "w", encoding="utf-8") as f:
        for k, (a, b, ar, en) in enumerate(LINES, 1):
            f.write(f"{k}\n{ts(a)} --> {ts(b)}\n{ar}\n{en}\n\n")


def mux(silent, wav, vo, out):
    if vo:
        fc = ("[2:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.0,asplit=2[vo][sc];"
              "[1:a]volume=0.8[m];[m][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[bed];"
              "[bed][vo]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]")
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", wav, "-i", vo, "-filter_complex", fc,
               "-map", "0:v", "-map", "[a]"]
    else:
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", wav, "-map", "0:v", "-map", "1:a"]
    cmd += ["-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]
    subprocess.check_call(cmd)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(HERE, "out", "fez_documentary.mp4"))
    ap.add_argument("--vo", help="Darija voice-over (wav/mp3), aligned to t=0")
    ap.add_argument("--preview", nargs="*", type=float, help="render stills at these seconds and exit")
    ap.add_argument("--audio-only", action="store_true", help="re-synthesize audio and remux onto build/video.mp4")
    ap.add_argument("--jobs", type=int, default=os.cpu_count())
    args = ap.parse_args()
    print("building rasters...", flush=True)
    build_rasters()
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    if args.preview is not None:
        load_levels()
        for s in args.preview:
            Image.frombytes("RGB", (W, H), frame(int(s * FPS))).save(os.path.join(os.path.dirname(args.out), f"still_{s:05.1f}.png"))
            print("still", s, flush=True)
        return
    wav = os.path.join(BUILD, "sfx_music.wav")
    if args.audio_only:
        synth_audio(wav)
        args.vo and None
        mux(os.path.join(BUILD, "video.mp4"), wav, args.vo, args.out)
        return
    print("synthesizing audio...", flush=True)
    synth_audio(wav)
    write_srt(os.path.splitext(args.out)[0] + ".srt")
    silent = os.path.join(BUILD, "video.mp4")
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
                           "-pix_fmt", "yuv420p", silent], stdin=subprocess.PIPE)
    with Pool(args.jobs, initializer=init_worker) as pool:
        for k, buf in enumerate(pool.imap(frame, range(NF), chunksize=3)):
            ff.stdin.write(buf)
            if k % 60 == 0:
                print(f"frame {k}/{NF}", flush=True)
    ff.stdin.close()
    ff.wait()
    mux(silent, wav, args.vo, args.out)
    print("done:", args.out)


if __name__ == "__main__":
    main()
