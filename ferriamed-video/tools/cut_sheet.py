"""Cuts the supplied character sheet into transparent PNG cut-outs (no redrawing).
Background = connected region of near-background colour touching the crop border."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, '..', 'public', 'character')
im = np.asarray(Image.open(os.path.join(out, 'sheet-source.png')).convert('RGB')).astype(float)

CROPS = {
    # full body poses
    'hero': (15, 0, 395, 1012),
    'front': (432, 432, 638, 1002),
    'threequarter': (698, 432, 888, 1002),
    'side': (922, 432, 1068, 1002),
    'back': (1088, 432, 1278, 1002),
    # expression busts (row 1 / row 2)
    'bust_neutral': (418, 8, 588, 212),
    'bust_determined': (598, 8, 768, 212),
    'bust_smile': (782, 8, 952, 212),
    'bust_grimace': (962, 8, 1132, 212),
    'bust_surprised': (1146, 8, 1312, 212),
    'bust_laugh': (418, 214, 588, 428),
    'bust_thinking': (598, 214, 768, 428),
    'bust_calm': (782, 214, 952, 428),
    'bust_worried': (962, 214, 1132, 428),
    'bust_softsmile': (1146, 214, 1312, 428),
    # props
    'hand_watch': (298, 430, 388, 606),
    'tasbih': (1298, 812, 1372, 978),
    'pen': (1384, 815, 1422, 978),
    'wallet': (1436, 836, 1512, 962),
}

def cut(box, seeds='tblr', fade=0.0):
    x0, y0, x1, y1 = box
    c = im[y0:y1, x0:x1]
    border = np.concatenate([c[0], c[-1], c[:, 0], c[:, -1]])
    bg = np.median(border, 0)
    d = np.sqrt(((c - bg) ** 2).sum(-1))
    warm = (c[..., 0] - c[..., 2])  # background is warm beige; the thobe is neutral white
    cand = (d < 16) | ((d < 34) & (warm > 18) & (c.mean(-1) > 200))
    if fade:  # busts: white shirt sits close to the bg colour — use a tight key below the chin
        lower = np.arange(c.shape[0])[:, None] > c.shape[0] * 0.55
        cand = np.where(lower, d < 7, cand)
    lab, n = ndimage.label(cand)
    sides = {'t': lab[0], 'b': lab[-1], 'l': lab[:, 0], 'r': lab[:, -1]}
    if 'b' not in seeds:  # side seeds only above the shirt line
        sides['l'] = lab[: int(lab.shape[0] * 0.5), 0]; sides["r"] = lab[: int(lab.shape[0] * 0.5), -1]
    edge = set(np.unique(np.concatenate([sides[k] for k in seeds]))) - {0}
    bgmask = np.isin(lab, list(edge))
    bgmask = ndimage.binary_opening(bgmask, iterations=1)
    alpha = 1 - ndimage.gaussian_filter(bgmask.astype(float), 0.8)
    alpha = np.clip((alpha - 0.15) / 0.7, 0, 1)
    if fade:
        h = alpha.shape[0]; ramp = np.clip((h - np.arange(h)) / (h * fade), 0, 1) ** 1.5
        alpha = alpha * ramp[:, None]
    rgba = np.dstack([c, alpha * 255]).astype(np.uint8)
    img = Image.fromarray(rgba, 'RGBA')
    bb = img.getbbox()
    return img.crop(bb) if bb else img

manifest = {}
for k, box in CROPS.items():
    img = cut(box, 'tlr', 0.22) if k.startswith('bust') else cut(box, 'lr' if k == 'hand_watch' else 'tblr')
    img.save(os.path.join(out, f'{k}.png'))
    manifest[k] = {'w': img.width, 'h': img.height}
json.dump(manifest, open(os.path.join(out, 'manifest.json'), 'w'), indent=1)
print(manifest)
