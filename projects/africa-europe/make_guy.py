#!/usr/bin/env python3
"""Draw the channel's own narrator character (original design) in three poses.

Round white face, curly red hair, gold hoodie with a small green star, black trousers.
Outputs assets/guy_right.png, guy_left.png, guy_open.png (transparent).
"""
import math, os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
S = 4                      # supersample
CW, CH = 400, 600
K = (20, 20, 24)
SKIN = (250, 248, 244)
HAIR, HAIR_D = (205, 70, 35), (150, 45, 25)
HOOD, HOOD_D = (240, 178, 58), (205, 140, 35)
PANT = (38, 40, 52)
OW = 4                     # outline width


def P(*xy):
    return [v * S for v in xy]


def capsule(d, a, b, w, fill):
    d.line(P(*a, *b), fill=K, width=(w + 2 * OW) * S)
    for c in (a, b):
        r = w / 2 + OW
        d.ellipse(P(c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=K)
    d.line(P(*a, *b), fill=fill, width=w * S)
    for c in (a, b):
        r = w / 2
        d.ellipse(P(c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=fill)


def blob(d, box, fill):
    x0, y0, x1, y1 = box
    d.ellipse(P(x0 - OW, y0 - OW, x1 + OW, y1 + OW), fill=K)
    d.ellipse(P(x0, y0, x1, y1), fill=fill)


def hand_point(d, x, y, ang):
    """Fist at (x,y) with index finger along angle ang (degrees, 0=up)."""
    a = math.radians(ang)
    fx, fy = x + math.sin(a) * 30, y - math.cos(a) * 30
    capsule(d, (x, y), (fx, fy), 10, SKIN)
    blob(d, (x - 17, y - 15, x + 17, y + 17), SKIN)
    d.arc(P(x - 10, y - 6, x + 6, y + 10), 200, 340, fill=K, width=2 * S)


def hand_open(d, x, y, flip):
    s = -1 if flip else 1
    blob(d, (x - 20, y - 11, x + 20, y + 11), SKIN)
    capsule(d, (x + 12 * s, y - 2), (x + 30 * s, y - 14), 8, SKIN)   # thumb up
    d.line(P(x - 14, y + 2, x + 10, y + 2), fill=K, width=2 * S)


def draw(pose):
    im = Image.new("RGBA", (CW * S, CH * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx = 200
    # legs + shoes
    for lx in (176, 224):
        d.rounded_rectangle(P(lx - 26 - OW, 380, lx + 26 + OW, 552), radius=12 * S, fill=K)
        d.rounded_rectangle(P(lx - 26, 380, lx + 26, 548), radius=10 * S, fill=PANT)
        sx = lx + (-8 if lx < cx else 8)
        d.rounded_rectangle(P(sx - 36 - OW, 538 - OW, sx + 36 + OW, 574 + OW), radius=16 * S, fill=K)
        d.rounded_rectangle(P(sx - 36, 538, sx + 36, 574), radius=14 * S, fill=(245, 245, 245))
        d.rectangle(P(sx - 36, 562, sx + 36, 574), fill=(200, 60, 45))
    # back arm(s) and torso
    sh_l, sh_r = (138, 268), (262, 268)
    arms = []
    if pose == "R":
        arms = [(sh_r, (318, 210), (352, 150), "pt", 20), (sh_l, (120, 340), (122, 405), "fist", 0)]
    elif pose == "L":
        arms = [(sh_l, (82, 210), (48, 150), "pt", -20), (sh_r, (280, 340), (278, 405), "fist", 0)]
    else:
        arms = [(sh_l, (96, 340), (52, 318), "open", 1), (sh_r, (304, 340), (348, 318), "open", 0)]
    # torso
    body = [(132, 262), (268, 262), (290, 300), (284, 400), (116, 400), (110, 300)]
    d.polygon([(x * S, y * S) for x, y in body], fill=K)
    inner = [(136, 266), (264, 266), (285, 302), (279, 395), (121, 395), (115, 302)]
    d.polygon([(x * S, y * S) for x, y in inner], fill=HOOD)
    d.rounded_rectangle(P(116, 380, 284, 404), radius=8 * S, fill=HOOD_D, outline=K, width=OW * S)
    d.arc(P(150, 330, 250, 390), 20, 160, fill=K, width=3 * S)            # pocket
    # star patch
    st = []
    for k in range(10):
        r = 15 if k % 2 == 0 else 6.5
        a = math.pi / 2 + k * math.pi / 5
        st.append(((240 + r * math.cos(a)) * S, (300 - r * math.sin(a)) * S))
    d.polygon(st, fill=(40, 140, 70), outline=K, width=2 * S)
    # hood collar + strings
    blob(d, (150, 244, 250, 290), HOOD_D)
    d.line(P(186, 286, 184, 320), fill=K, width=3 * S)
    d.line(P(214, 286, 216, 320), fill=K, width=3 * S)
    # arms
    for sh, el, hd, kind, ang in arms:
        capsule(d, sh, el, 34, HOOD)
        capsule(d, el, hd, 30, HOOD)
        if kind == "pt":
            hand_point(d, hd[0], hd[1] - 8, ang)
        elif kind == "fist":
            blob(d, (hd[0] - 17, hd[1], hd[0] + 17, hd[1] + 32), SKIN)
        else:
            hand_open(d, hd[0], hd[1] - 6, ang == 1)
    # head
    hx, hy, hr = cx, 165, 80
    # hair back
    for a in range(-100, 101, 25):
        r = math.radians(a)
        x, y = hx + math.sin(r) * 72, hy - 18 - math.cos(r) * 62
        blob(d, (x - 30, y - 30, x + 30, y + 30), HAIR)
    blob(d, (hx - hr, hy - hr, hx + hr, hy + hr), SKIN)
    # fringe curls
    for x, y, r in [(hx - 52, hy - 60, 22), (hx - 22, hy - 72, 24), (hx + 10, hy - 74, 24),
                    (hx + 42, hy - 64, 22), (hx + 66, hy - 40, 18), (hx - 70, hy - 36, 18)]:
        d.ellipse(P(x - r - OW, y - r - OW, x + r + OW, y + r + OW), fill=K)
    for x, y, r in [(hx - 52, hy - 60, 22), (hx - 22, hy - 72, 24), (hx + 10, hy - 74, 24),
                    (hx + 42, hy - 64, 22), (hx + 66, hy - 40, 18), (hx - 70, hy - 36, 18)]:
        d.ellipse(P(x - r, y - r, x + r, y + r), fill=HAIR)
        d.arc(P(x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6), 200, 330, fill=HAIR_D, width=3 * S)
    # face
    look = {"R": (7, -7), "L": (-7, -7), "O": (0, 0)}[pose]
    for ex in (hx - 27, hx + 27):
        ey = hy + 2
        d.ellipse(P(ex - 20, ey - 24, ex + 20, ey + 24), fill=(255, 255, 255), outline=K, width=OW * S)
        px, py = ex + look[0], ey + look[1]
        d.ellipse(P(px - 10, py - 11, px + 10, py + 11), fill=K)
        d.ellipse(P(px - 6, py - 7, px - 1, py - 2), fill=(255, 255, 255))
        d.arc(P(ex - 18, ey - 42, ex + 18, ey - 22), 200, 340, fill=K, width=5 * S)   # brows
    d.arc(P(hx - 22, hy + 30, hx + 22, hy + 56), 20, 160, fill=K, width=4 * S)        # smile
    d.ellipse(P(hx - 70, hy + 22, hx - 50, hy + 36), fill=(250, 180, 170, 150))
    d.ellipse(P(hx + 50, hy + 22, hx + 70, hy + 36), fill=(250, 180, 170, 150))
    return im.resize((CW, CH), Image.LANCZOS)


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--black", action="store_true", help="all-black outfit")
    ap.add_argument("--out", default=os.path.join(HERE, "assets"))
    args = ap.parse_args()
    if args.black:
        HOOD, HOOD_D, PANT = (34, 34, 38), (52, 52, 58), (24, 24, 28)
    out = args.out
    os.makedirs(out, exist_ok=True)
    for k, n in [("R", "guy_right"), ("L", "guy_left"), ("O", "guy_open")]:
        draw(k).save(os.path.join(out, n + ".png"))
    print("ok")
