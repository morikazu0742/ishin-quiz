"""トップ画面の店先（聞き屋）のドット絵を作る: python3 scripts/shop-sprite.py → src/assets/shop.png
看板とのれんの文字は言語ごとに変わるので、絵には入れず画面側で重ねる。"""
import importlib.util
import sys
from pathlib import Path

import numpy as np
from PIL import Image

here = Path(__file__).parent
spec = importlib.util.spec_from_file_location('chars_sprite', here / 'chars-sprite.py')
cs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cs)
RAMPS, INK, rgb = cs.RAMPS, cs.INK, cs.rgb

W, H = 128, 96
img = np.zeros((H, W, 4), np.uint8)


def px(x, y, c):
    if 0 <= x < W and 0 <= y < H:
        img[y, x] = (*rgb(INK if c == 'K' else RAMPS[c[:-1]][int(c[-1])]), 255)


def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1):
        for x in range(x0, x1):
            px(x, y, c)


def frame(x0, y0, x1, y1):
    for x in range(x0, x1):
        px(x, y0, 'K'); px(x, y1 - 1, 'K')
    for y in range(y0, y1):
        px(x0, y, 'K'); px(x1 - 1, y, 'K')


# 地面（石畳）
rect(0, 84, W, H, 'gray2')
for y in range(84, H):
    for x in range(W):
        if (y - 84) % 4 == 0 or (x + (y // 4) * 3) % 8 == 0:
            px(x, y, 'gray3')
rect(0, 84, W, 85, 'gray1')

# 壁（板張り）
rect(8, 30, 120, 84, 'brown1')
for x in range(8, 120):
    for y in range(30, 84):
        if x % 6 == 0:
            px(x, y, 'brown2')
        elif x % 6 == 1:
            px(x, y, 'brown0')
rect(8, 30, 120, 33, 'brown3')
# 柱
for x0 in (8, 116):
    rect(x0, 30, x0 + 4, 84, 'choco1')
    rect(x0, 30, x0 + 1, 84, 'choco0')
    rect(x0 + 3, 30, x0 + 4, 84, 'choco2')
frame(8, 30, 120, 85)

# 入口（中は暗く、灯りがこぼれる）
rect(36, 40, 92, 84, 'black2')
for y in range(66, 84):
    for x in range(37, 91):
        t = (y - 66) / 18
        if t > .55 or (t > .25 and (x + y) % 2):
            px(x, y, 'gold2' if t > .8 else 'orange2' if (x + y) % 3 else 'gold2')
rect(36, 40, 92, 42, 'choco2')
frame(35, 40, 93, 85)

# のれん（3枚、真ん中に白丸の紋）
for i, x0 in enumerate((37, 56, 74)):
    w = 17
    for y in range(42, 64):
        for x in range(x0, x0 + w):
            lvl = 1 if x - x0 < w - 3 else 2
            if x == x0:
                lvl = 0
            px(x, y, f'cyan{lvl + 1}')
    # 裾の揺れ
    for x in range(x0, x0 + w):
        px(x, 64, 'K' if (x - x0) % 5 else 'cyan3')
    for y in range(42, 65):
        px(x0 + w, y, 'K')
cx, cy = 64, 52
for y in range(cy - 7, cy + 8):
    for x in range(cx - 8, cx + 9):
        d = ((x - cx) / 8.5) ** 2 + ((y - cy) / 7.5) ** 2
        if d <= 1:
            px(x, y, 'white0' if d < .7 else 'white1')
for y in range(42, 65):
    px(55, y, 'K'); px(73, y, 'K')

# 窓（障子）
for x0 in (14, 96):
    rect(x0, 44, x0 + 18, 70, 'paint0')
    for x in range(x0, x0 + 18):
        for y in range(44, 70):
            if (x - x0) % 6 == 5 or (y - 44) % 6 == 5:
                px(x, y, 'choco1')
    rect(x0, 62, x0 + 18, 70, 'gold0')
    for x in range(x0, x0 + 18):
        for y in range(62, 70):
            if (x - x0) % 6 == 5 or (y - 44) % 6 == 5:
                px(x, y, 'choco1')
    frame(x0 - 1, 43, x0 + 19, 71)

# 屋根（瓦）
for y in range(14, 31):
    inset = max(0, (y - 14) * -1 + 4)
    for x in range(2 - (y - 14) // 3, W - 2 + (y - 14) // 3):
        if x < 0 or x >= W:
            continue
        lvl = 1 if (y - 14) % 4 else 2
        if (x + (y // 4) * 2) % 6 == 0:
            lvl = 3
        if (y - 14) % 4 == 1:
            lvl = 0 if x % 6 < 3 else 1
        px(x, y, f'navy{lvl}')
rect(0, 29, W, 31, 'navy3')
for x in range(W):
    px(x, 31, 'K')
for x in range(2, W - 2):
    px(x, 13, 'K')
rect(0, 12, 2, 14, 'K'); rect(W - 2, 12, W, 14, 'K')

# 看板（屋根の上、文字は画面側）
rect(40, 3, 88, 17, 'beige1')
rect(40, 3, 88, 4, 'beige0')
rect(40, 15, 88, 17, 'beige2')
for x in range(40, 88):
    if x % 9 == 4:
        for y in range(5, 15):
            px(x, y, 'beige0')
frame(39, 2, 89, 18)
for x0 in (44, 83):
    rect(x0, 18, x0 + 2, 21, 'choco2')

# ちょうちん
for lx in (27, 101):
    px(lx, 33, 'K'); px(lx, 34, 'K')
    for y in range(35, 47):
        r = 4.6 - abs(y - 40.5) * .35
        for x in range(lx - 6, lx + 7):
            if abs(x - lx + .5) <= r + .5:
                lvl = 0 if x < lx - 1 else 1 if x < lx + 2 else 2
                if (y - 35) % 3 == 0:
                    lvl = min(3, lvl + 1)
                px(x, y, f'red{lvl}')
    rect(lx - 2, 35, lx + 2, 36, 'K'); rect(lx - 2, 46, lx + 2, 47, 'K')
    for y in range(37, 45):
        px(lx, y, 'gold0' if y % 2 else 'gold1')

# 縁台（赤い布）
rect(96, 74, 124, 77, 'red1')
rect(96, 74, 124, 75, 'red0')
rect(96, 77, 124, 78, 'red3')
for x0 in (98, 120):
    rect(x0, 78, x0 + 2, 84, 'choco2')
frame(95, 73, 125, 79)

# 鉢植え
rect(2, 76, 9, 84, 'orange2')
rect(2, 76, 9, 77, 'orange1')
frame(1, 75, 10, 85)
for x, y in ((5, 70), (4, 71), (6, 71), (3, 72), (5, 72), (7, 72), (4, 73), (6, 73), (2, 74), (5, 74), (8, 74), (3, 75), (7, 75), (5, 71)):
    px(x, y, 'green1' if (x + y) % 2 else 'green0')

dest = Path(sys.argv[1] if len(sys.argv) > 1 else here.parent / 'src/assets/shop.png')
Image.fromarray(img).save(dest)
print(dest)
