# Copyright 2026 caraprince
# SPDX-License-Identifier: Apache-2.0
"""把 香菜布丁.png 拆成遊戲用的圖層：body（無臉、無牌子）、leaves（香菜）、sign（牌子）。
只有換主角圖時才需要重跑：python make_sprites.py（需要 Pillow 和 numpy）
座標以原圖放大 4 倍為準。"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

here = Path(__file__).parent
S = 4
src = Image.open(here / '香菜布丁.png').convert('RGBA')
W, H = src.width * S, src.height * S
big = src.resize((W, H), Image.LANCZOS)


def stroke(draw, pts, color, w=27):
    for x, y in pts:
        draw.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=color)


def spline(pts, closed=False, n=40):
    P = [np.array(p, float) for p in pts]
    out, m = [], len(P)
    for i in range(m if closed else m - 1):
        g = (lambda k: P[k % m]) if closed else (lambda k: P[min(max(k, 0), m - 1)])
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out


# 布丁外框的中心線
line = spline([(166, 960), (173, 870), (191, 735), (218, 595), (253, 466), (296, 380), (348, 332), (410, 304),
               (500, 282), (600, 274), (700, 282), (790, 304), (862, 332), (914, 382), (953, 458), (987, 563),
               (1022, 702), (1042, 832), (1054, 945), (1046, 985), (1016, 1022), (950, 1060), (870, 1084),
               (740, 1102), (610, 1106), (470, 1102), (350, 1088), (255, 1058), (196, 1018)], True)

# 要補起來的區域：牌子、手、五官、香菜
hole = Image.new('L', (W, H), 0)
d = ImageDraw.Draw(hole)
d.polygon([(246, 866), (872, 822), (884, 930), (950, 930), (950, 1072), (900, 1085), (906, 1208), (280, 1250), (276, 1105), (205, 1105), (205, 960), (258, 955)], fill=255)
for x in (420, 790):
    d.ellipse((x - 80, 698 - 80, x + 80, 698 + 80), fill=255)
d.polygon([(510, 768), (700, 768), (700, 845), (510, 850)], fill=255)
d.ellipse((350, 826, 455, 880), fill=255)
d.line(spline([(322, 592), (365, 568), (420, 558), (488, 576)]), fill=255, width=42)
d.line(spline([(720, 576), (780, 560), (840, 570), (890, 594)]), fill=255, width=42)
for x, y in ((322, 592), (488, 576), (720, 576), (890, 594)):
    d.ellipse((x - 21, y - 21, x + 21, y + 21), fill=255)
a = np.asarray(big).astype(int)
green = (a[..., 1] > a[..., 0] + 12) & (a[..., 1] > a[..., 2] + 5) & (a[..., 3] > 40)
box = np.zeros((H, W), bool)
box[36:392, 376:846] = True
leaf = Image.fromarray(((green & box) * 255).astype('uint8')).copy()
for seed in ((500, 170), (700, 170), (480, 290), (700, 310), (588, 320)):  # 只留四片葉子和葉柄，去掉旁邊的星星
    if leaf.getpixel(seed) == 255:
        ImageDraw.floodfill(leaf, seed, 128)
leaf = leaf.point(lambda v: 255 if v == 128 else 0)
leaf = leaf.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1.6))
hole.paste(255, mask=leaf.filter(ImageFilter.MaxFilter(13)).point(lambda v: 255 if v > 20 else 0))

# 在原尺寸用擴散法補洞；外框以外的顏色不參與
inner = Image.new('L', (W, H), 0)
ImageDraw.Draw(inner).polygon(line, fill=255)
core = np.asarray(inner.filter(ImageFilter.MinFilter(33)).resize(src.size, Image.BOX)) > 250
h1 = np.asarray(hole.resize(src.size, Image.BOX)) > 0
rgb = np.asarray(src.convert('RGB')).astype(float)
known = core & ~h1
val = np.where(known[..., None], rgb, 0)
wt = known.astype(float)
while (wt == 0).any():  # 先由外往內填滿
    sv, sw = np.zeros_like(val), np.zeros_like(wt)
    for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1)):
        sv += np.roll(val * wt[..., None], sh, ax)
        sw += np.roll(wt, sh, ax)
    new = (wt == 0) & (sw > 0)
    val[new] = sv[new] / sw[new][:, None]
    wt[new] = 1
for _ in range(1500):
    avg = sum(np.roll(val, sh, ax) for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1))) / 4
    val = np.where(known[..., None], val, avg)
fill = Image.fromarray(val.clip(0, 255).astype('uint8')).resize((W, H), Image.BICUBIC)
body = big.convert('RGB')
m = Image.fromarray(((~known) & (h1)).astype('uint8') * 255).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
body.paste(fill, mask=m)
low = Image.new('L', (W, H), 0)   # 底部被陰影、牌子蓋住的一圈
ImageDraw.Draw(low).rectangle((180, 1020, 1000, H), fill=255)
body.paste(fill, mask=low.filter(ImageFilter.GaussianBlur(8)))
d = ImageDraw.Draw(body)
stroke(d, line, (8, 6, 16))
alpha = Image.new('L', (W, H), 0)
d = ImageDraw.Draw(alpha)
d.polygon(line, fill=255)
stroke(d, line, 255)
body.putalpha(alpha)

leaves = big.copy()
leaves.putalpha(Image.fromarray(np.minimum(np.asarray(leaf), np.asarray(big.getchannel('A')))))

# 牌子：轉正後取出字，貼到重畫的白板上
cx, cy = 577, 1035
flat = Image.alpha_composite(Image.new('RGBA', (W, H), 'white'), big).rotate(-4.1, Image.BICUBIC, center=(cx, cy))
sign = Image.new('RGBA', (640, 390), (0, 0, 0, 0))
ImageDraw.Draw(sign).rounded_rectangle((13, 13, 626, 376), 26, fill='white', outline=(18, 12, 12), width=16)
sign.paste(flat.crop((cx - 160, cy - 158, cx + 160, cy + 158)), (160, 37))

out = here / 'sprites'
out.mkdir(exist_ok=True)
for name, im, crop in (('body', body, (140, 250, 1080, 1130)), ('leaves', leaves, (370, 30, 850, 400)), ('sign', sign, None)):
    im = im.crop(crop) if crop else im
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(out / f'{name}.webp', quality=92, method=6)
    print(name, im.width // 2, im.height // 2, (out / f'{name}.webp').stat().st_size)
