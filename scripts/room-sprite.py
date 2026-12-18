"""相談シーンの背景（聞き屋の店内・夜）のドット絵を作る: python3 scripts/room-sprite.py → src/assets/room.png
キャラはカウンターの奥に立つので、下の帯（カウンター）は画面側でキャラの上に重ねる → room-front.png"""
import importlib.util
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

here = Path(__file__).parent
spec = importlib.util.spec_from_file_location('chars_sprite', here / 'chars-sprite.py')
cs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cs)
RAMPS, INK, rgb = cs.RAMPS, cs.INK, cs.rgb

W, H = 128, 72
COUNTER = 54


def canvas():
    return np.zeros((H, W, 4), np.uint8)


def px(img, x, y, c):
    if 0 <= x < W and 0 <= y < H:
        img[y, x] = (*rgb(INK if c == 'K' else RAMPS[c[:-1]][int(c[-1])]), 255)


def rect(img, x0, y0, x1, y1, c):
    for y in range(y0, y1):
        for x in range(x0, x1):
            px(img, x, y, c)


def frame(img, x0, y0, x1, y1):
    for x in range(x0, x1):
        px(img, x, y0, 'K'); px(img, x, y1 - 1, 'K')
    for y in range(y0, y1):
        px(img, x0, y, 'K'); px(img, x1 - 1, y, 'K')


back = canvas()
# 漆喰の壁（灯りの届くところだけ明るい）
for y in range(H):
    for x in range(W):
        d = math.hypot((x - 64) / 70, (y - 14) / 40)
        lvl = 1 if d < .4 else 2 if d < .8 else 3
        if lvl > 1 and (x * 7 + y * 3) % 11 == 0:
            lvl -= 1
        px(back, x, y, f'beige{lvl}')
# 腰板
rect(back, 0, 40, W, H, 'brown2')
for x in range(0, W, 8):
    rect(back, x, 40, x + 1, H, 'brown3')
    rect(back, x + 1, 40, x + 2, H, 'brown1')
rect(back, 0, 40, W, 42, 'choco1')
rect(back, 0, 39, W, 40, 'K')
# 柱と梁
for x0 in (0, 124):
    rect(back, x0, 0, x0 + 4, H, 'choco1')
    rect(back, x0 + 3, 0, x0 + 4, H, 'choco2')
rect(back, 0, 0, W, 4, 'choco2')
rect(back, 0, 3, W, 4, 'K')

# 丸窓（夜空と月）
cx, cy, r = 26, 21, 11
for y in range(cy - r - 2, cy + r + 3):
    for x in range(cx - r - 2, cx + r + 3):
        d = math.hypot(x - cx, y - cy)
        if d <= r:
            m = math.hypot(x - (cx + 4), y - (cy - 4))
            if m < 3.6:
                px(back, x, y, 'gold0' if m < 2.5 else 'gold1')
            else:
                px(back, x, y, 'navy2' if y < cy + 3 else 'navy1')
        elif d <= r + 1.2:
            px(back, x, y, 'K')
        elif d <= r + 2.4:
            px(back, x, y, 'choco1')
for x, y in ((20, 15), (31, 26), (18, 24), (25, 12)):
    px(back, x, y, 'white0')
for x in range(cx - r, cx + r + 1):
    if abs(x - cx) < r:
        px(back, x, cy, 'choco2')
for y in range(cy - r, cy + r + 1):
    if abs(y - cy) < r:
        px(back, cx, y, 'choco2')

# 棚（本・壺・相談記録の帳面）
for sy in (14, 30):
    rect(back, 84, sy, 118, sy + 2, 'choco1')
    rect(back, 84, sy + 2, 118, sy + 3, 'K')
books = [(86, 'red'), (89, 'navy'), (92, 'green'), (95, 'beige'), (98, 'purple')]
for x, c in books:
    h = 6 + (x % 3)
    rect(back, x, 14 - h, x + 3, 14, f'{c}1')
    rect(back, x + 2, 14 - h, x + 3, 14, f'{c}2')
    rect(back, x, 14 - h, x + 1, 14, f'{c}0')
    frame(back, x - 1, 14 - h - 1, x + 4, 15)
for x, c in ((104, 'orange'), (111, 'cyan')):
    for y in range(6, 14):
        w = 3 if y < 8 else 4
        for dx in range(-w, w + 1):
            px(back, x + dx, y, f'{c}{0 if dx < -1 else 1 if dx < 2 else 2}')
    rect(back, x - 2, 5, x + 3, 6, 'K')
for i, x in enumerate(range(87, 115, 5)):
    rect(back, x, 23, x + 4, 30, 'white1' if i % 2 else 'paint1')
    rect(back, x, 23, x + 4, 24, 'white0')
    frame(back, x - 1, 22, x + 5, 31)
    px(back, x + 1, 26, 'red1')

# 掛け軸（真ん中、文字は無し）
rect(back, 58, 6, 70, 34, 'paint0')
rect(back, 58, 6, 70, 8, 'forest1')
rect(back, 58, 32, 70, 34, 'forest1')
for y in range(12, 28):
    if y % 4 != 3:
        px(back, 63 + (y % 2), y, 'K')
px(back, 62, 15, 'red1'); px(back, 66, 25, 'red1')
frame(back, 57, 5, 71, 35)
rect(back, 56, 34, 72, 35, 'choco2')

# 吊りランプ（暖色の灯り）
for lx in (44, 84):
    rect(back, lx, 4, lx + 1, 9, 'K')
    for y in range(9, 16):
        rw = 2 + (y - 9) // 2
        for x in range(lx - rw, lx + rw + 1):
            px(back, x, y, 'gold0' if abs(x - lx) < rw - 1 else 'orange1')
    rect(back, lx - 5, 16, lx + 6, 17, 'K')

front = canvas()
# カウンター（キャラの手前に重なる）
rect(front, 0, COUNTER, W, H, 'choco1')
rect(front, 0, COUNTER, W, COUNTER + 3, 'brown1')
rect(front, 0, COUNTER, W, COUNTER + 1, 'brown0')
rect(front, 0, COUNTER + 3, W, COUNTER + 4, 'K')
for x in range(0, W, 16):
    rect(front, x, COUNTER + 4, x + 1, H, 'choco3')
# 湯のみ2つと帳面
for tx in (40, 84):
    rect(front, tx, COUNTER - 5, tx + 5, COUNTER, 'paint1')
    rect(front, tx, COUNTER - 5, tx + 2, COUNTER, 'paint0')
    rect(front, tx + 1, COUNTER - 3, tx + 4, COUNTER - 2, 'forest1')
    frame(front, tx - 1, COUNTER - 6, tx + 6, COUNTER + 1)
    for k, y in enumerate(range(COUNTER - 10, COUNTER - 7)):
        px(front, tx + 2 + (k % 2), y, 'white1')
rect(front, 56, COUNTER - 2, 72, COUNTER, 'white1')
rect(front, 56, COUNTER - 2, 64, COUNTER, 'white0')
frame(front, 55, COUNTER - 3, 73, COUNTER + 1)
rect(front, 63, COUNTER - 3, 65, COUNTER, 'red1')

dest = Path(sys.argv[1] if len(sys.argv) > 1 else here.parent / 'src/assets')
Image.fromarray(back).save(dest / 'room.png')
Image.fromarray(front).save(dest / 'room-front.png')
print(dest)
