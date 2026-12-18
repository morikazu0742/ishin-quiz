"""トップ画面の店先（路地裏の相談屋「聞き屋」）のドット絵を作る: python3 scripts/shop-sprite.py
→ src/assets/shop.png（奥: 壁と店内）と shop-front.png（手前: 窓枠・ガラス・カウンター）。
ヨミは店内でカウンターの奥に立つので、2枚の間に挟んで描く。看板の文字は言語ごとに画面側で重ねる。"""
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

W, H = 128, 96
GROUND = 86
WIN = (12, 30, 76, 82)
DOOR = (82, 32, 106, 86)
COUNTER = 66


def canvas():
    return np.zeros((H, W, 4), np.uint8)


def px(img, x, y, c, a=255):
    if 0 <= x < W and 0 <= y < H:
        img[y, x] = (*rgb(INK if c == 'K' else RAMPS[c[:-1]][int(c[-1])]), a)


def rect(img, x0, y0, x1, y1, c):
    for y in range(y0, y1):
        for x in range(x0, x1):
            px(img, x, y, c)


def frame(img, x0, y0, x1, y1, c='K'):
    for x in range(x0, x1):
        px(img, x, y0, c); px(img, x, y1 - 1, c)
    for y in range(y0, y1):
        px(img, x0, y, c); px(img, x1 - 1, y, c)


def interior(img, x0, y0, x1, y1, lamp_x):
    """暖色の灯りの店内: 奥の壁、棚と瓶、吊りランプ"""
    for y in range(y0, y1):
        for x in range(x0, x1):
            d = math.hypot((x - lamp_x) / 34, (y - y0 - 6) / 30)
            px(img, x, y, 'gold1' if d < .35 else 'orange1' if d < .7 else 'orange2' if d < 1.05 else 'brown2')


back = canvas()
# 路地の壁（暗いれんが）
for y in range(H):
    for x in range(W):
        row = y // 4
        brick = (y % 4 == 3) or ((x + (row % 2) * 4) % 8 == 7)
        px(back, x, y, 'char3' if brick else 'char2')
# 上の配管とエアコンの室外機（路地裏らしさ）
rect(back, 0, 5, W, 7, 'gray3')
rect(back, 0, 5, W, 6, 'gray2')
rect(back, 112, 7, 114, 30, 'gray3')
rect(back, 6, 10, 22, 22, 'gray2')
frame(back, 5, 9, 23, 23)
for y in range(12, 21, 2):
    rect(back, 8, y, 20, y + 1, 'gray3')
# 店の正面（黒っぽい木枠）
rect(back, 8, 24, 110, GROUND, 'choco2')
for x in range(8, 110, 6):
    rect(back, x, 24, x + 1, GROUND, 'choco3')
rect(back, 8, 24, 110, 27, 'choco1')
frame(back, 7, 23, 111, GROUND + 1)
# 窓の中（店内）
interior(back, WIN[0], WIN[1], WIN[2], WIN[3], 44)
for sy in (40, 50):
    rect(back, WIN[0] + 4, sy, WIN[0] + 30, sy + 1, 'choco1')
    for k, x in enumerate(range(WIN[0] + 6, WIN[0] + 29, 4)):
        c = ('forest', 'brown', 'gold', 'red', 'forest', 'choco')[k % 6]
        h = 5 + k % 2
        rect(back, x, sy - h, x + 2, sy, f'{c}2')
        px(back, x, sy - h - 1, f'{c}3')
        px(back, x, sy - h + 1, f'{c}0')
for lx in (34, 58):
    rect(back, lx, WIN[1], lx + 1, WIN[1] + 6, 'K')
    for y in range(WIN[1] + 6, WIN[1] + 10):
        rw = 1 + (y - WIN[1] - 6)
        for x in range(lx - rw, lx + rw + 1):
            px(back, x, y, 'gold0' if abs(x - lx) < rw else 'orange1')
# 扉（すりガラス越しの灯り）
interior(back, DOOR[0], DOOR[1], DOOR[2], DOOR[3], 94)
# 小さな看板（扉の上）
rect(back, 80, 14, 108, 22, 'black2')
rect(back, 80, 14, 108, 15, 'black1')
frame(back, 79, 13, 109, 23, 'K')
for x in (86, 102):
    rect(back, x, 22, x + 1, 24, 'K')
# 壁の照明（ブラケットランプ）と灯りのにじみ
for y in range(H):
    for x in range(W):
        d = math.hypot(x - 117, y - 34)
        if d < 16 and back[y, x, 3]:
            k = 1 - d / 16
            r, g, b, _ = (int(v) for v in back[y, x])
            back[y, x, :3] = (min(255, int(r + 70 * k)), min(255, int(g + 40 * k)), b)
rect(back, 115, 30, 120, 31, 'K')
rect(back, 115, 31, 120, 37, 'gold1')
rect(back, 115, 31, 117, 37, 'gold0')
frame(back, 114, 30, 121, 38)
# 鉢植え（右端）
rect(back, 114, 76, 124, GROUND, 'brown2')
frame(back, 113, 75, 125, GROUND + 1)
for x, y in ((117, 66), (119, 64), (121, 67), (116, 70), (118, 69), (120, 71), (122, 72), (115, 73), (119, 73), (123, 70), (117, 72)):
    rect(back, x - 1, y, x + 1, y + 3, 'forest1' if (x + y) % 2 else 'forest0')
# 地面（濡れたアスファルトに灯りが映る）
for y in range(GROUND, H):
    for x in range(W):
        lit = (WIN[0] < x < WIN[2] or DOOR[0] < x < DOOR[2]) and (x + y) % 3 == 0 and y < GROUND + 6
        px(back, x, y, 'orange2' if lit else 'black2' if (x * 3 + y) % 7 else 'black1')
rect(back, 0, GROUND, W, GROUND + 1, 'K')

front = canvas()
# 窓枠と桟
frame(front, WIN[0] - 1, WIN[1] - 1, WIN[2] + 1, WIN[3] + 1)
for x in range(WIN[0] - 3, WIN[2] + 3):
    for y in (WIN[1] - 3, WIN[1] - 2, WIN[3] + 1, WIN[3] + 2):
        px(front, x, y, 'choco1' if y < WIN[1] else 'choco0')
# 店内のカウンター（ヨミの手前）
rect(front, WIN[0], COUNTER, WIN[2], WIN[3], 'choco1')
rect(front, WIN[0], COUNTER, WIN[2], COUNTER + 2, 'brown0')
rect(front, WIN[0], COUNTER + 2, WIN[2], COUNTER + 3, 'K')
for x in range(WIN[0] + 6, WIN[2], 10):
    rect(front, x, COUNTER + 3, x + 1, WIN[3], 'choco2')
# カウンターの上のグラス
for gx in (60, 66):
    rect(front, gx, COUNTER - 4, gx + 3, COUNTER, 'white1')
    rect(front, gx, COUNTER - 2, gx + 3, COUNTER, 'gold1')
    frame(front, gx - 1, COUNTER - 5, gx + 4, COUNTER + 1)
# ガラスの映り込み（斜めの筋）
for k in (-24, -14):
    for t in range(0, 40):
        x, y = WIN[0] + k + t, WIN[3] - 1 - t
        if WIN[0] <= x < WIN[2] and WIN[1] <= y < COUNTER:
            px(front, x, y, 'white0', 70)
            px(front, x + 1, y, 'white0', 40)
# 扉の枠と取っ手、すりガラス
for y in range(DOOR[1], DOOR[3]):
    for x in range(DOOR[0], DOOR[2]):
        if (x + y) % 2 == 0 and y > DOOR[1] + 4:
            px(front, x, y, 'beige0', 60)
frame(front, DOOR[0] - 1, DOOR[1] - 1, DOOR[2] + 1, DOOR[3] + 1)
for y in range(DOOR[1] - 2, DOOR[3]):
    px(front, DOOR[0] - 2, y, 'choco1'); px(front, DOOR[2] + 1, y, 'choco1')
rect(front, DOOR[0], 64, DOOR[2], 66, 'choco1')
rect(front, DOOR[2] - 5, 52, DOOR[2] - 4, 62, 'gold1')

dest = Path(sys.argv[1] if len(sys.argv) > 1 else here.parent / 'src/assets')
Image.fromarray(back).save(dest / 'shop.png')
Image.fromarray(front).save(dest / 'shop-front.png')
print(dest)
