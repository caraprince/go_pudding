# Copyright 2026 caraprince
# SPDX-License-Identifier: Apache-2.0
"""把 香菜布丁.png 拆成遊戲用的圖層：caramel（頭部，焦糖）、pudding（身體，無臉、無牌子、無手）、leaves（香菜）。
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


# 布丁外框的中心線：上半照原圖，下半縮短、修圓成接近水滴的形狀
line = spline([(199, 840), (192, 765), (203, 670), (226, 562), (257, 458), (298, 380), (348, 332), (410, 304),
               (500, 282), (600, 274), (700, 282), (790, 304), (862, 332), (914, 382), (953, 458), (984, 562),
               (1007, 670), (1018, 765), (1010, 840), (974, 912), (908, 970), (822, 1010), (716, 1033),
               (605, 1040), (494, 1033), (388, 1010), (302, 970), (236, 912)], True)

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
ImageDraw.Draw(hole).ellipse((385, 296, 835, 398), fill=255)   # 香菜甩出去時會露出頭頂，連葉子的影子一起補掉
stroke(ImageDraw.Draw(hole), spline([(276, 712), (262, 800), (238, 960)]), 255, 104)   # 左邊的反光下半截被牌子遮住，整條重畫

# 在原尺寸用擴散法補洞；外框以外的顏色不參與
inner = Image.new('L', (W, H), 0)
ImageDraw.Draw(inner).polygon(line, fill=255)
core = np.asarray(inner.filter(ImageFilter.MinFilter(33)).resize(src.size, Image.BOX)) > 250
h1 = np.asarray(hole.resize(src.size, Image.BOX)) > 0
rgb = np.asarray(src.convert('RGB')).astype(float)


def fill_in(rgb, known):
    """用擴散法把不知道顏色的地方補起來，回傳放大 4 倍的圖"""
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
    return Image.fromarray(val.clip(0, 255).astype('uint8')).resize((W, H), Image.BICUBIC)


known = core & ~h1
fill = fill_in(rgb, known)
body = big.convert('RGB')
m = Image.fromarray(((~known) & (h1)).astype('uint8') * 255).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
body.paste(fill, mask=m)
shine = Image.new('L', (W, H), 0)
stroke(ImageDraw.Draw(shine), spline([(274, 718), (265, 780), (263, 836)]), 235, 52)
body.paste((255, 255, 250), mask=shine.filter(ImageFilter.GaussianBlur(2)))
d = ImageDraw.Draw(body)
stroke(d, line, (8, 6, 16))
alpha = Image.new('L', (W, H), 0)
d = ImageDraw.Draw(alpha)
d.polygon(line, fill=255)
stroke(d, line, 255)
body.putalpha(alpha)

# 把身體拆成焦糖和布丁兩層。edge 是焦糖下緣，單位是 sprites 的像素，左右兩端伸到外框外面
edge = spline([(18, 212), (38, 214), (46, 216), (56, 208), (60, 190), (66, 178), (74, 184), (84, 191), (95, 192), (106, 187), (116, 174), (128, 164),
               (150, 157), (168, 160), (180, 167), (192, 182), (207, 195), (225, 202), (243, 200), (258, 190), (272, 174), (284, 166), (300, 160),
               (320, 157), (340, 162), (354, 173), (364, 192), (374, 209), (380, 224), (383, 235), (391, 241), (402, 238), (410, 226), (407, 200),
               (403, 165), (406, 150), (414, 146), (432, 148)])
edge = [(140 + x * 2, 250 + y * 2) for x, y in edge]
cut = Image.new('L', (W, H), 0)
ImageDraw.Draw(cut).polygon([(0, 0), (0, edge[0][1]), *edge, (W, edge[-1][1]), (W, 0)], fill=255)
caramel = body.copy()
ImageDraw.Draw(caramel).line([q for q in edge if 224 < q[0] < 964], fill=(70, 18, 18, 255), width=7, joint='curve')
caramel.putalpha(Image.fromarray(np.minimum(np.asarray(cut.filter(ImageFilter.GaussianBlur(1.5))), np.asarray(alpha))))

# 布丁：焦糖底下的部分用布丁的顏色補滿，頂端比原本低一點、圓一點，焦糖甩開時才看得到
under = cut.filter(ImageFilter.MaxFilter(25))
d = ImageDraw.Draw(under)
d.rectangle((0, 0, W, 620), fill=255)            # 眉毛留下的痕跡和焦糖的影子一起蓋掉
for x, y, r in ((236, 684, 44), (922, 730, 56)):
    d.ellipse((x - r, y - r, x + r, y + r), fill=255)
under = np.asarray(under.resize(src.size, Image.BOX)) > 0
smooth = fill_in(np.asarray(body.convert('RGB').resize(src.size, Image.BOX)).astype(float), core & ~under)
pudding = body.convert('RGB')
pudding.paste(smooth, mask=Image.fromarray(under.astype('uint8') * 255).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(4)))
low = [q for q in line if q[1] > 640]
low = sorted((q for q in low if q[0] < 606), key=lambda q: -q[1]), sorted((q for q in low if q[0] >= 606), key=lambda q: q[1])
top = spline([low[0][-1], (222, 575), (258, 494), (330, 428), (450, 388), (605, 376), (760, 388), (880, 428), (952, 494), (988, 575), low[1][0]])
shape = low[0] + top + low[1]
d = ImageDraw.Draw(pudding)
stroke(d, shape, (8, 6, 16))
alpha = Image.new('L', (W, H), 0)
d = ImageDraw.Draw(alpha)
d.polygon(shape, fill=255)
stroke(d, shape, 255)
pudding.putalpha(alpha)

leaves = big.copy()
leaves.putalpha(Image.fromarray(np.minimum(np.asarray(leaf), np.asarray(big.getchannel('A')))))

out = here / 'sprites'
out.mkdir(exist_ok=True)
for name, im, crop in (('caramel', caramel, (140, 250, 1080, 1130)), ('pudding', pudding, (140, 250, 1080, 1130)), ('leaves', leaves, (370, 30, 850, 400))):
    im = im.crop(crop)
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(out / f'{name}.webp', quality=92, method=6)
    print(name, im.width // 2, im.height // 2, (out / f'{name}.webp').stat().st_size)
