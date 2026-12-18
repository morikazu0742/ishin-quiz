"""キャラのドット絵スプライトシートを作る: python3 scripts/chars-sprite.py → src/assets/chars.png と yomi.png
部位（頭・髪・服など）を形で置き、左上からの光で自動に陰影を付け、表情だけ手でドットを置く。"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

# 全キャラ共通パレット。どの色も「明るい→ふつう→影→濃い影」の4段
RAMPS = {
    'skin': ['#fff0dc', '#ffd3ac', '#efa682', '#bf6f5e'],
    'tan': ['#f7c896', '#dba06e', '#b5734f', '#844a3a'],
    'paint': ['#ffffff', '#f6f2f4', '#e2d8e2', '#b9a9bf'],
    'gray': ['#f2f2f7', '#c2c0cf', '#8c89a0', '#5e5a73'],
    'silver': ['#ffffff', '#dddce6', '#b0aec2', '#7e7b94'],
    'black': ['#5a5470', '#3a3448', '#2b2536', '#1c1724'],
    'brown': ['#a8704a', '#7f4f33', '#5e3826', '#3e241c'],
    'choco': ['#7a5040', '#583528', '#43271f', '#2e1a17'],
    'blond': ['#fff3b8', '#ead08a', '#c9a45c', '#937042'],
    'perm': ['#c79bf0', '#a06ad6', '#7a48b0', '#542f80'],
    'navy': ['#5a6fa8', '#3a4a7e', '#2a365e', '#1c2442'],
    'suit': ['#7ea4e6', '#4f74bd', '#36508f', '#24345f'],
    'hood': ['#a5abbd', '#878da3', '#686d84', '#4b4f63'],
    'denim': ['#7aa6e0', '#4a78c0', '#34589a', '#233c6e'],
    'orange': ['#ffc370', '#f59a35', '#cc6f22', '#91461a'],
    'green': ['#7fd09a', '#3f9e6a', '#2c7653', '#1d5040'],
    'purple': ['#c3a6f5', '#9471d8', '#6e4fb0', '#4a347c'],
    'violet': ['#8b6fd6', '#5d43a8', '#432f80', '#2c1f57'],
    'red': ['#ff8a80', '#e0434f', '#a52a43', '#6e1d38'],
    'pink': ['#ffc4d6', '#ff8fb0', '#de5f8a', '#a83d6a'],
    'cyan': ['#8ae6f2', '#36bcd6', '#1f8eaf', '#166584'],
    'beige': ['#f4e2bc', '#dcc48f', '#b89c68', '#866e48'],
    'trench': ['#e6cc96', '#c9a66a', '#a07e4c', '#6e5434'],
    'leopard': ['#ffd77a', '#f0ad3c', '#c98126', '#8f561c'],
    'straw': ['#fff0a8', '#ecc964', '#c99a3c', '#8f6a2a'],
    'white': ['#ffffff', '#ecebf3', '#c4c1d6', '#918ca8'],
    'pant': ['#4a5578', '#333c5c', '#232a45', '#171b30'],
    'char': ['#5e5a6e', '#45414f', '#332f3d', '#221f2a'],
    'shoe': ['#7a5a52', '#4e3638', '#33232a', '#1f1520'],
    'lens': ['#ffffff', '#cfe2f7', '#a9c8ec', '#7f9fcf'],
    'blush': ['#ffb0a8', '#ff8f8f', '#e86f7a', '#b84d63'],
    'gold': ['#fff6c2', '#ffd84a', '#e6a21f', '#a8651a'],
    'tear': ['#ffffff', '#a8dcff', '#5aa8f0', '#3a74c4'],
    'forest': ['#5f9e78', '#3a6e52', '#2a523d', '#1b3628'],
}
INK = '#2a1f33'

W, H = 40, 48
X0 = 20
CY = 16
TOP = 28
HRX, HRY = 10.6, 10.2

def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

def sphere(nx, ny, soft=False):
    lx, ly = -.55, -.65
    nz = math.sqrt(max(0, 1 - nx * nx - ny * ny))
    d = nx * lx + ny * ly + nz * math.sqrt(1 - lx * lx - ly * ly)
    a, b, c = (.9, .2, -.2) if soft else (.88, .45, .08)
    return 0 if d > a else 1 if d > b else 2 if d > c else 3

def cyl(t):
    return 0 if t < .16 else 1 if t < .6 else 2 if t < .86 else 3


class Frame:
    def __init__(self):
        self.ramp = np.full((H, W), '', dtype=object)
        self.lvl = np.zeros((H, W), int)
        self.z = np.full((H, W), -1, int)
        self.part = np.full((H, W), '', dtype=object)
        self.over = {}

    def put(self, x, y, ramp, lvl, z, part):
        if 0 <= x < W and 0 <= y < H and z >= self.z[y, x]:
            self.ramp[y, x], self.lvl[y, x], self.z[y, x], self.part[y, x] = ramp, lvl, z, part

    def tint(self, x, y, ramp, lvl=None):
        """部位はそのまま色だけ変える（柄・小物用）"""
        if 0 <= x < W and 0 <= y < H and self.ramp[y, x]:
            self.ramp[y, x] = ramp
            if lvl is not None:
                self.lvl[y, x] = lvl

    def dot(self, x, y, c):
        self.over[(x, y)] = c

    def area(self, test, ramp, z, part, shade):
        for y in range(H):
            for x in range(W):
                if test(x + .5, y + .5):
                    self.put(x, y, ramp, shade(x + .5, y + .5), z, part)

    def ellipse(self, cx, cy, rx, ry, ramp, z, part, keep=lambda x, y: True, flat=None, soft=False):
        def inside(x, y):
            return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and keep(x, y)
        self.area(inside, ramp, z, part, (lambda x, y: flat) if flat is not None else (lambda x, y: sphere((x - cx) / rx * .92, (y - cy) / ry * .92, soft)))

    def limb(self, a, b, ramp, z, part, w=3):
        (x0, y0), (x1, y1) = a, b
        n = max(abs(x1 - x0), abs(y1 - y0)) * 2 + 1
        for i in range(n + 1):
            t = i / n
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            for dy in range(w):
                for dx in range(w):
                    self.put(int(round(x - w / 2 + dx)), int(round(y - w / 2 + dy)), ramp, 1 if dx < w - 1 else 2, z, part)

    def render(self):
        img = np.zeros((H, W, 4), np.uint8)
        filled = self.ramp != ''
        for y in range(H):
            for x in range(W):
                if not filled[y, x]:
                    continue
                lvl = self.lvl[y, x]
                for dx, dy in ((0, 1), (1, 0), (-1, 0), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < W and 0 <= ny < H and filled[ny, nx] and self.part[ny, nx] != self.part[y, x] and self.z[ny, nx] < self.z[y, x]:
                        lvl = max(lvl, 2) if (dx, dy) in ((-1, 0), (0, -1)) else 3
                img[y, x] = (*rgb(RAMPS[self.ramp[y, x]][lvl]), 255)
        # 外側の線: 光の当たる左上は部位の濃い影色、それ以外は INK
        for y in range(H):
            for x in range(W):
                if filled[y, x]:
                    continue
                nb = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < W and 0 <= y + dy < H and filled[y + dy, x + dx]]
                if nb:
                    lit = all(nx > x or ny > y for nx, ny in nb)
                    r = self.ramp[nb[0][1], nb[0][0]]
                    img[y, x] = (*rgb(RAMPS[r][3] if lit else INK), 255)
        for (x, y), c in self.over.items():
            if 0 <= x < W and 0 <= y < H:
                img[y, x] = (*rgb(INK if c == 'K' else RAMPS[c[:-1]][int(c[-1])]), 255)
        return img


def ell(u, v, rx, ry):
    return (u / rx) ** 2 + (v / ry) ** 2


# ---- 髪型（頭の中心からの u, v で形を決める）
def hair(f, s, cx, cy):
    style, ramp = s.get('hair', (None, None))
    if not style:
        return
    sh = lambda rx, ry, oy=0: (lambda x, y: sphere((x - cx) / rx * .9, (y - cy - oy) / ry * .9))
    def add(test, z=11, part='hair', rx=HRX + 1, ry=HRY + 1, oy=0):
        f.area(lambda x, y: test(x - cx, y - cy), ramp, z, part, sh(rx, ry, oy))

    if style == 'sides':
        add(lambda u, v: ell(u, v, HRX + .3, HRY + .3) <= 1 and abs(u) > 7.2 and -5 <= v <= 3.5)
        for k, du in enumerate((-3, 0, 3)):
            for yy in range(int(cy - 9), int(cy - 6)):
                f.put(int(cx + du) + (1 if yy == int(cy - 9) else 0), yy, ramp, 1 if k < 2 else 2, 11, 'hair')
    elif style in ('short', 'spiky'):
        spike = (lambda u: 1.6 * abs(((u + 1.5) % 4) - 2) - 1.2) if style == 'spiky' else (lambda u: 0)
        add(lambda u, v: ell(u, v + spike(u) * (v < -6), HRX + .9, HRY + .9) <= 1 and (v < -3.5 + (abs(u) < 3) * -.5 or (abs(u) > 8.2 and v < 1.5)))
    elif style == 'tied':
        # 前髪は斜めに流し、後ろで小さく結ぶ
        add(lambda u, v: ell(u, v, HRX + .9, HRY + .9) <= 1 and (v < -3.5 - max(0, u) * .25 + (u < -3) * 1.2 or (abs(u) > 8.2 and v < 1.5)))
        add(lambda u, v: ell(u - 9.5, v - 5, 2.4, 5.6) <= 1 and u > 7, z=3, part='hairback', rx=4, ry=7, oy=4)
        f.put(int(cx + 8), int(cy - 2), 'red', 2, 12, 'tie')
    elif style == 'bob':
        add(lambda u, v: ell(u, v + .5, HRX + 1.8, HRY + 1.3) <= 1 and v < 6.5 and (v < -3.5 or abs(u) > 7.6), rx=HRX + 2, ry=HRY + 1.4)
    elif style == 'long':
        add(lambda u, v: ell(u, v + .5, HRX + 1.6, HRY + 1.2) <= 1 and (v < -3.5 or abs(u) > 7.6) and v < 2, rx=HRX + 2)
        add(lambda u, v: 2 <= v < 19 and 7.6 < abs(u) < 12 - max(0, v - 15) * .6, z=3, part='hairback', rx=HRX + 2, ry=HRY + 8, oy=4)
    elif style == 'bun':
        add(lambda u, v: ell(u, v, HRX + .8, HRY + .8) <= 1 and (v < -4.5 or (abs(u) > 8.4 and v < 1)))
        f.ellipse(cx, cy - HRY - .5, 4.2, 3.4, ramp, 12, 'bun')
    elif style == 'perm':
        add(lambda u, v: ell(u, v + .8, HRX + 2.2, HRY + 1.6) <= 1 and (v < -4 or (abs(u) > 8.6 and v < 2.5)), rx=HRX + 2.5, ry=HRY + 2)
        for y in range(H):
            for x in range(W):
                if f.ramp[y, x] == ramp and f.part[y, x] == 'hair' and (x + 2 * y) % 4 == 0:
                    f.lvl[y, x] = min(3, f.lvl[y, x] + 1)
    elif style == 'maiko':
        add(lambda u, v: (ell(u, v + 1.5, HRX + 2.4, HRY + 2.2) <= 1 or ell(abs(u) - 6, v + 9, 4.5, 4) <= 1) and v < 3 and (v < -4 or abs(u) > 8), rx=HRX + 3, ry=HRY + 3)
    elif style == 'hood':
        add(lambda u, v: ell(u, v + .5, HRX + 2.6, HRY + 2.2) <= 1 and ell(u, v - 1.2, HRX - 1.2, HRY - 2.2) > 1, z=13, part='hood', rx=HRX + 3, ry=HRY + 3)
        add(lambda u, v: 2 <= v < 14 and abs(u) < 12.6 - max(0, 4 - v) * .2 and ell(u, v - 1.2, HRX - 1.2, HRY - 2.2) > 1 and abs(u) > 6, z=3, part='hoodback', rx=14, ry=16, oy=6)


# ---- かぶりもの
def headwear(f, s, cx, cy):
    kind = s.get('hat')
    if kind == 'cap':
        f.ellipse(cx, cy, HRX + .9, HRY + 1, 'red', 13, 'hat', keep=lambda x, y: y - cy < -4.5)
        for x in range(int(cx - 3), int(cx + HRX + 5)):
            for y in (int(cy - 5), int(cy - 4)):
                f.put(x, y, 'red', 2 if y == int(cy - 4) else 1, 14, 'brim')
        f.dot(int(cx) - 1, int(cy - 10), 'white0')
    elif kind in ('band', 'tenugui'):
        f.area(lambda x, y: ell(x - cx, y - cy, HRX + 1.1, HRY + 1.1) <= 1 and -7 <= y - cy < -4, 'white', 13, 'band', lambda x, y: 1 if y - cy < -5.5 else 2)
        for y in range(H):
            for x in range(W):
                if f.part[y, x] == 'band' and int(y - cy) == -6 and (x % 3 == 0):
                    f.tint(x, y, 'denim', 1)
        if kind == 'band':
            for dx, dy in ((11, -6), (12, -7), (12, -5), (13, -6)):
                f.put(int(cx + dx), int(cy + dy), 'white', 1, 13, 'knot')
    elif kind in ('straw', 'fedora'):
        ramp, band = ('straw', 'brown') if kind == 'straw' else ('choco', 'black')
        brx = 15.5 if kind == 'straw' else 13.5
        f.area(lambda x, y: ell(x - cx, y - cy + 6.3, brx, 2.0) <= 1, ramp, 14, 'brim', lambda x, y: 1 if y - cy < -6.5 else 2)
        f.area(lambda x, y: abs(x - cx) < 7.4 - (cy - 6 - y) * .12 and cy - 13 <= y < cy - 6.3 and not (kind == 'fedora' and y < cy - 12 and abs(x - cx) < 2), ramp, 13, 'crown', lambda x, y: cyl((x - cx + 7.4) / 14.8))
        f.area(lambda x, y: abs(x - cx) < 7.6 and cy - 8.6 <= y < cy - 6.8, band, 13, 'crown', lambda x, y: 1 if x < cx + 3 else 2)
    elif kind == 'maiko':
        for ox in (-9, 8):
            for dx, dy, c in ((0, 0, 'pink0'), (-1, 0, 'pink1'), (1, 0, 'pink1'), (0, -1, 'pink1'), (0, 1, 'pink2'), (1, 1, 'pink2'), (0, 2, 'gold1')):
                f.dot(int(cx + ox + dx), int(cy - 10 + dy), c)
    elif kind == 'kanzashi':
        for dx, dy, c in ((0, 0, 'gold1'), (1, 1, 'gold2'), (2, 2, 'gold2'), (-1, -1, 'red1'), (-2, -1, 'red0'), (-1, -2, 'red0'), (-2, -2, 'red1')):
            f.dot(int(cx + 9 + dx), int(cy - 8 + dy), c)
    elif kind == 'circlet':
        for x in range(int(cx - 7), int(cx + 7)):
            f.dot(x, int(cy - 5), 'gold1' if x < cx + 2 else 'gold2')
        f.dot(int(cx), int(cy - 4), 'red1')
        f.dot(int(cx) - 1, int(cy - 4), 'red0')
    elif kind == 'bow':
        for dx, dy, c in ((0, 0, 'red1'), (1, 0, 'red1'), (2, -1, 'red0'), (2, 1, 'red2'), (3, 0, 'red1'), (3, -1, 'red1'), (3, 1, 'red2'), (-1, -1, 'red1'), (-1, 1, 'red2'), (-1, 0, 'red1')):
            f.dot(int(cx + 9 + dx), int(cy - 9 + dy), c)
    elif kind == 'clip':
        for dx, dy, c in ((0, 0, 'purple0'), (1, 0, 'purple1'), (0, 1, 'purple1'), (1, 1, 'purple2'), (2, 1, 'purple2')):
            f.dot(int(cx + 7 + dx), int(cy - 8 + dy), c)


# ---- 服の柄・小物（胴の上に色を塗り分ける）
def outfit(f, s, top, cx):
    kind = s['top']
    T = lambda dx, dy, ramp, lvl=None: f.tint(int(cx + dx), top + dy, ramp, lvl)
    def vee(ramp, depth, width=3):
        for i in range(depth):
            for dx in range(-width + i // 2, width - i // 2 + 1):
                if abs(dx) <= max(0, width - i // 2):
                    T(dx, i, ramp, 1 if dx < 0 else 2)
    if kind == 'suit':
        vee('white', 6)
        for dx, dy in ((-5, 2), (-4, 2), (-5, 3)):
            T(dx, dy, 'white', 0)
        for i, (a, b) in enumerate([(0, 0), (-1, 1), (-1, 1), (-1, 1), (0, 0), (-1, 1), (-1, 1), (0, 0)]):
            for dx in range(a, b + 1):
                T(dx, i, 'red', 1 if dx <= 0 else 2)
        T(0, 9, s['body'], 3)
        T(-1, 5, 'gold', 0)
        T(0, 5, 'gold', 1)
        T(1, 5, 'gold', 2)
    elif kind == 'blazer':
        vee('white', 7, 3)
        for dx in (-4, -3):
            T(dx, 4, 'gold', 1)
    elif kind == 'sailor':
        for dy in range(0, 3):
            for dx in range(-6, 7):
                if abs(dx) >= 2 + dy:
                    T(dx, dy, 'navy', 1 if dx < 0 else 2)
        for dx, dy in ((-1, 1), (0, 1), (1, 1), (-1, 2), (0, 2), (1, 2), (0, 3), (-1, 4), (1, 4)):
            T(dx, dy, 'red', 1 if dx <= 0 else 2)
        for dy in range(8, 10):
            for dx in range(-6, 7):
                T(dx, dy, 'navy', 1 if dx < 2 else 2)
    elif kind == 'hoodie':
        for dx in range(-4, 5):
            T(dx, 0, 'hood', 2)
        for dx in (-2, 2):
            for dy in (1, 2, 3):
                T(dx, dy, 'white', 1)
        for dx in range(-3, 4):
            T(dx, 7, 'hood', 3)
    elif kind == 'tee':
        for dx, dy in ((0, 3), (-1, 4), (0, 4), (0, 5), (0, 6), (0, 7), (-1, 8), (0, 8), (1, 8)):
            T(dx, dy, 'white', 0)
    elif kind == 'strap':
        vee('white', 3, 2)
        for i in range(11):
            T(-5 + i, i, 'choco', 2)
            T(-5 + i + 1, i, 'choco', 1)
    elif kind == 'cardigan':
        vee('white', 3, 2)
        for dy in range(2, 12):
            T(0, dy, s['body'], 0)
        for dy in (4, 7):
            T(0, dy, 'white', 0)
    elif kind == 'jinbei':
        for i in range(7):
            T(-3 + i // 2, i, 'white', 1)
            T(3 - i // 2, i, 'white', 2)
            for dx in range(-2 + i // 2, 3 - i // 2):
                T(dx, i, 'skin' if i < 1 else s['body'])
    elif kind == 'dress':
        for dx in range(-3, 4):
            T(dx, 0, 'white', 1 if dx < 1 else 2)
        for dx in range(-2, 3):
            T(dx, 1, 'white', 1 if dx < 1 else 2)
    elif kind == 'happi':
        for i in range(8):
            T(-3 + i // 2, i, 'white', 1)
            T(3 - i // 2, i, 'white', 2)
            for dx in range(-2 + i // 2, 3 - i // 2):
                T(dx, i, s['skin'])
        for dy in (8, 9):
            for dx in range(-6, 7):
                T(dx, dy, 'red', 1 if dx < 2 else 2)
    elif kind == 'kimono':
        for i in range(6):
            T(-3 + i // 2, i, 'white', 1)
            T(3 - i // 2, i, 'white', 2)
            for dx in range(-2 + i // 2, 3 - i // 2):
                T(dx, i, 'red', 1)
        for dy in range(6, 10):
            for dx in range(-6, 7):
                T(dx, dy, 'gold', 1 if dx < 2 else 2)
        for dx in range(-6, 7):
            T(dx, 8, 'green', 1)
        for (dx, dy) in ((-4, 12), (3, 14), (-2, 17), (4, 18), (-5, 15)):
            T(dx, dy, 'pink', 0)
            T(dx + 1, dy, 'white', 0)
    elif kind == 'leopard':
        for (dx, dy) in ((-4, 1), (2, 2), (-1, 4), (4, 5), (-5, 6), (1, 7), (-3, 9), (3, 10), (5, 1), (-6, 3)):
            T(dx, dy, 'choco', 2)
            T(dx + 1, dy, 'choco', 1)
    elif kind == 'overalls':
        for dy in range(3, 12):
            for dx in range(-4, 5):
                T(dx, dy, 'denim', 1 if dx < 2 else 2)
        for dy in range(0, 3):
            for dx in (-4, -3, 3, 4):
                T(dx, dy, 'denim', 1)
        for dx in (-3, 3):
            T(dx, 3, 'gold', 1)
        for y in range(H):
            for x in range(W):
                if f.ramp[y, x] == 'red' and (x % 3 == 0 or y % 3 == 0):
                    f.lvl[y, x] = min(3, f.lvl[y, x] + 1)
    elif kind == 'aloha':
        vee('cyan', 3, 2)
        for dx in (-2, -1, 0, 1, 2):
            T(dx, 0, s['skin'])
        for (dx, dy) in ((-4, 2), (3, 4), (-2, 7), (4, 9), (-5, 10), (1, 1)):
            T(dx, dy, 'pink', 1)
            T(dx + 1, dy, 'pink', 0)
            T(dx, dy + 1, 'white', 0)
    elif kind == 'trench':
        for i in range(5):
            T(-3 + i // 2, i, 'trench', 3)
            T(3 - i // 2, i, 'trench', 3)
        for dx in range(-1, 2):
            T(dx, 0, 'white', 1)
        for dx in range(-6, 7):
            T(dx, 7, 'choco', 2)
        T(0, 7, 'gold', 2)
        for dy in (3, 5, 10):
            T(-2, dy, 'choco', 1)
            T(2, dy, 'choco', 1)
    elif kind == 'coat':
        for dy in range(0, 2):
            for dx in range(-2, 3):
                T(dx, dy, 'black', 1 if dx < 1 else 2)
        for dy in range(2, 15):
            for dx in (-1, 0, 1):
                T(dx, dy, 'black', 1 if dx < 1 else 2)
        for i in range(6):
            T(-2 - i // 2, i + 1, 'forest', 0)
            T(2 + i // 2, i + 1, 'forest', 2)
        for dy in (5, 8):
            T(-2, dy, 'char', 1)
    elif kind == 'samue':
        for i in range(8):
            T(-3 + i // 2, i, 'white', 1)
            T(3 - i // 2, i, 'white', 2)
            for dx in range(-2 + i // 2, 3 - i // 2):
                T(dx, i, s.get('skin', 'skin') if i < 2 else 'char', None if i < 2 else 1)
        for dy in (8, 9):
            for dx in range(-6, 7):
                T(dx, dy, 'choco', 1 if dx < 2 else 2)
        T(4, 8, 'gold', 1)
        T(4, 9, 'gold', 2)
    elif kind == 'robe':
        for (dx, dy, c) in ((2, 4, 1), (3, 5, 1), (3, 6, 1), (3, 7, 1), (2, 8, 1), (1, 5, 2), (1, 7, 2), (-4, 12, 0), (5, 14, 0), (-2, 15, 1)):
            T(dx, dy, 'gold', c)


def torso_shape(s, top, by):
    """(x, y) → 胴に入るか。ワンピース・着物・ローブは裾まで伸ばす"""
    skirt = s.get('skirt')
    def inside(x, y):
        dy = y - top
        if dy < 0:
            return False
        w = 6.5 - (dy < 1) * 1
        if skirt == 'long':
            return y < TOP + 16 + (s['top'] == 'robe') * 2 and abs(x - X0) < w + max(0, dy - 9) * .35
        if skirt == 'coat':
            return dy < 15 and abs(x - X0) < w + max(0, dy - 8) * .4
        if skirt in ('skirt', 'dress'):
            return dy < 14 and abs(x - X0) < w + max(0, dy - 9) * .6
        return dy < 10 and abs(x - X0) < w
    return inside


def build(s, body_dy=0, head_dy=0, arms='down', face='idle', extras=()):
    f = Frame()
    by = body_dy
    top = TOP + by
    cx, cy = X0, CY + head_dy + by
    skin = s.get('skin', 'skin')
    skirt = s.get('skirt')
    hair(f, s, cx, cy)
    # 脚・靴
    legs = s.get('legs', 'pant')
    for x0 in (X0 - 4, X0 + 1):
        if skirt != 'long':
            f.area(lambda x, y: x0 <= x - .5 < x0 + 3 and TOP + 9 + by <= y - .5 <= 42, legs if skirt in (None, 'coat') and s.get('shorts') is None else skin, 2, 'leg', lambda x, y: cyl((x - x0) / 3))
            if s.get('shorts') and skirt is None:
                f.area(lambda x, y: x0 <= x - .5 < x0 + 3 and TOP + 9 + by <= y - .5 <= TOP + 11 + by, s['shorts'], 2, 'leg', lambda x, y: cyl((x - x0) / 3))
        sx = x0 - 1 if x0 < X0 else x0
        f.area(lambda x, y: sx <= x - .5 <= sx + 3 and 43 <= y - .5 <= 44, s.get('shoe', 'shoe'), 3, 'shoe', lambda x, y: 0 if (x - .5 == sx and y - .5 == 43) else 1)
    # 胴
    inside = torso_shape(s, top, by)
    f.area(inside, s['body'], 4, 'torso', lambda x, y: min(3, cyl((x - X0 + 6.5) / 13) + (y - top >= 8 and not skirt)))
    outfit(f, s, top, cx)
    # 腕
    A = {
        'down': [((X0 - 7, top + 2), (X0 - 8, top + 8)), ((X0 + 7, top + 2), (X0 + 8, top + 8))],
        'droop': [((X0 - 6, top + 3), (X0 - 6, top + 10)), ((X0 + 6, top + 3), (X0 + 6, top + 10))],
        'up': [((X0 - 7, top + 2), (X0 - 11, top - 5)), ((X0 + 7, top + 2), (X0 + 11, top - 5))],
        'up2': [((X0 - 7, top + 2), (X0 - 12, top - 4)), ((X0 + 7, top + 2), (X0 + 12, top - 4))],
        'crouch': [((X0 - 7, top + 2), (X0 - 9, top + 7)), ((X0 + 7, top + 2), (X0 + 9, top + 7))],
        'wave1': [((X0 - 7, top + 2), (X0 - 8, top + 8)), ((X0 + 7, top + 2), (X0 + 12, top - 4))],
        'wave2': [((X0 - 7, top + 2), (X0 - 8, top + 8)), ((X0 + 7, top + 2), (X0 + 14, top - 2))],
        'hold': [((X0 - 7, top + 2), (X0 - 7, top - 23)), ((X0 + 7, top + 2), (X0 + 6, top - 23))],
    }[arms]
    sleeve = s.get('sleeve', s['body'])
    for a, b in A:
        f.limb(a, b, sleeve, 7, 'arm')
        f.ellipse(b[0] + .5, b[1] + 1.5, 2.4, 2.4, skin, 15 if arms == 'hold' else 8, 'hand')
    if s['top'] == 'overalls':
        for y in range(H):
            for x in range(W):
                if f.part[y, x] == 'arm' and (x % 3 == 0 or y % 3 == 0):
                    f.lvl[y, x] = min(3, f.lvl[y, x] + 1)
    # 頭
    hide_ears = s.get('hair', (None,))[0] in ('bob', 'long', 'maiko', 'hood', 'perm')
    if not hide_ears:
        for side in (-1, 1):
            f.ellipse(cx + side * 10.3, cy + 1.5, 2.2, 2.6, skin, 9, 'ear')
    f.ellipse(cx, cy, HRX, HRY, s.get('face', skin), 10, 'head', soft=True)
    if s.get('beard'):
        kind, ramp = s['beard'][:2]
        if kind == 'full':
            f.area(lambda x, y: ell(x - cx, y - cy, HRX + .4, HRY + .4) <= 1 and (y - cy > 3.5 or (abs(x - cx) > 8 and y - cy > -1)), ramp, 12, 'beard', lambda x, y: sphere((x - cx) / HRX * .9, (y - cy) / HRY * .9))
        elif kind == 'stubble':
            for y in range(H):
                for x in range(W):
                    if f.part[y, x] == 'head' and y - cy > 5 and (x + y) % 2 == 0:
                        f.lvl[y, x] = max(f.lvl[y, x], 2)
    headwear(f, s, cx, cy)
    if s.get('hair', (None,))[0] == 'sides':
        for p in ((-6, -7), (-5, -8), (-6, -6), (-7, -6)):
            f.dot(int(cx + p[0]), int(cy + p[1]), skin + '0')
    if s.get('cuff'):
        f.dot(int(cx + 11), int(cy), 'silver0')
        f.dot(int(cx + 11), int(cy + 1), 'silver2')
    if s.get('earring'):
        for side in (-1, 1):
            f.dot(int(cx + side * 11.5) - (side < 0), int(cy + 4), 'gold1')
            f.dot(int(cx + side * 11.5) - (side < 0), int(cy + 5), 'gold2')
    face_dots(f, s, int(cx), int(cy), face)
    for e in extras:
        e(f, int(cx), int(cy))
    return f


def face_dots(f, s, cx, cy, face):
    ey = cy + 1
    eyes = s.get('eyes', 'dot')
    skin = s.get('face', s.get('skin', 'skin'))
    brow = s.get('brow', 'K')
    def free(x, y):
        return f.part[y, x] == 'head'
    def put(x, y, c):
        f.dot(x, y, c)
    # 眉（前髪で隠れるところには描かない）
    by = {'sad': [(-7, -3), (-6, -4), (-5, -4), (-4, -5)], 'joy': [(-7, -5), (-6, -5), (-5, -5), (-4, -5)]}.get(face, [(-7, -4), (-6, -4), (-5, -4), (-4, -4)])
    if s.get('brows', True):
        for dx, dy in by:
            for x in (cx + dx, cx - dx - 1):
                if free(x, ey + dy):
                    put(x, ey + dy, brow)
    glasses = eyes == 'glasses'
    if glasses:
        for ox in (cx - 8, cx + 2):
            for x in range(ox, ox + 6):
                for y in range(ey - 2, ey + 3):
                    if x in (ox, ox + 5) and y in (ey - 2, ey + 2):
                        continue
                    put(x, y, 'K' if x in (ox, ox + 5) or y in (ey - 2, ey + 2) else 'lens1')
            put(ox + 4, ey + 1, 'lens2')
        for x in range(cx - 2, cx + 2):
            put(x, ey - 1, 'K')
    lash = s.get('lash')
    for side, ox in ((-1, cx - 6), (1, cx + 4)):
        if eyes == 'sharp' and face in ('idle', 'wave'):
            # 切れ長: 目尻が上がった細い目
            outer = ox - 1 if side < 0 else ox + 2
            for dx in range(-1, 3):
                put(ox + dx, ey - 1, 'K')
            put(outer, ey - 2, 'K')
            put(ox, ey, 'K'); put(ox + 1, ey, 'K')
            put(ox + (1 if side < 0 else 0), ey, 'K')
            put(ox + (0 if side < 0 else 1), ey, 'brown1')
        elif face == 'blink' or (eyes == 'narrow' and face in ('idle', 'wave')):
            for dx in range(-1, 3):
                put(ox + dx, ey + 1 if face == 'blink' else ey, 'K')
        elif face == 'joy' or (eyes == 'closed' and face in ('idle', 'wave')):
            for dx, dy in ((-1, 1), (0, 0), (1, 0), (2, 1)):
                put(ox + dx, ey + dy, 'K')
        elif face == 'sad':
            for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
                put(ox + dx, ey + dy, 'K')
        else:
            for dx in (0, 1):
                for dy in (-1, 0, 1):
                    put(ox + dx, ey + dy, 'K')
            put(ox, ey - 1, 'lens0' if glasses else 'white0')
            if lash:
                put(ox + (2 if side > 0 else -1), ey - 2, 'K')
    bl = 'blush0' if face == 'joy' else 'blush1'
    for x in (cx - 8, cx - 7, cx + 6, cx + 7):
        put(x, ey + 3 + glasses, bl)
    my = ey + 4
    beard = s.get('beard')
    if beard and beard[0] == 'mustache':
        r = beard[1]
        for x in range(cx - 4, cx + 4):
            put(x, my, f'{r}1' if x < cx else f'{r}2')
        for x in range(cx - 5, cx + 5):
            put(x, my + 1, f'{r}2' if x >= cx or x == cx - 5 else f'{r}1')
        if len(beard) > 2:
            for x in range(cx - 2, cx + 2):
                put(x, my + 4, f'{r}1')
                put(x, my + 5, f'{r}2')
        my += 2
    else:
        put(cx - 1, my - 1, f'{skin}2')
        my += 1
    mouth = 'open' if face == 'joy' else 'frown' if face == 'sad' else s.get('mouth', 'small')
    lips = s.get('lips', 'red1')
    if mouth == 'open':
        for x in range(cx - 2, cx + 2):
            put(x, my, 'K')
        put(cx - 2, my + 1, 'K'); put(cx + 1, my + 1, 'K')
        put(cx - 1, my + 1, 'red1'); put(cx, my + 1, 'red1')
        put(cx - 1, my + 2, 'K'); put(cx, my + 2, 'K')
    elif mouth == 'grin':
        for x in range(cx - 3, cx + 3):
            put(x, my, 'K')
        for x in range(cx - 2, cx + 2):
            put(x, my + 1, 'white0' if s.get('teeth') else 'red1')
        put(cx - 3, my + 1, 'K'); put(cx + 2, my + 1, 'K')
        for x in range(cx - 2, cx + 2):
            put(x, my + 2, 'K')
    elif mouth == 'frown':
        put(cx - 2, my + 1, 'K'); put(cx - 1, my, 'K'); put(cx, my, 'K'); put(cx + 1, my + 1, 'K')
    elif mouth == 'lips':
        put(cx - 1, my, lips); put(cx, my, lips)
    elif mouth == 'smirk':
        put(cx - 2, my, 'K'); put(cx - 1, my, 'K'); put(cx, my, 'K'); put(cx + 1, my - 1, 'K')
    elif mouth == 'line':
        for x in range(cx - 2, cx + 2):
            put(x, my, 'K')
    else:
        put(cx - 1, my, 'K'); put(cx, my, 'K')


def sweat(f, cx, cy):
    for dx, dy, c in ((0, 0, 'K'), (-1, 1, 'K'), (0, 1, 'tear0'), (1, 1, 'K'), (-2, 2, 'K'), (-1, 2, 'tear1'), (0, 2, 'tear1'), (1, 2, 'tear2'), (2, 2, 'K'),
                      (-2, 3, 'K'), (-1, 3, 'tear1'), (0, 3, 'tear2'), (1, 3, 'tear3'), (2, 3, 'K'), (-1, 4, 'K'), (0, 4, 'K'), (1, 4, 'K')):
        f.dot(cx + 12 + dx, cy - 8 + dy, c)

def gloom(off):
    def g(f, cx, cy):
        for x in (cx - 6, cx - 2, cx + 2, cx + 6):
            for y in range(cy - 16 + off + x % 3, cy - 13 + off + x % 3):
                f.dot(x, y, 'tear2')
    return g

def sparkle(off):
    def g(f, cx, cy):
        for sx, sy in ((cx - 15, cy - 7 + off), (cx + 15, cy - 9 - off)):
            for d in (-1, 1):
                f.dot(sx + d, sy, 'gold1'); f.dot(sx, sy + d, 'gold1')
            f.dot(sx, sy, 'gold0')
            if off == 0:
                for d in (-2, 2):
                    f.dot(sx + d, sy, 'gold2'); f.dot(sx, sy + d, 'gold2')
    return g

# 1列 = 1コマ。並びを変えたら styles.css の @keyframes chibi* と Avatar.tsx の COLS も直す
POSES = [
    *[dict(), dict(), dict(body_dy=1), dict(body_dy=1, face='blink'), dict(body_dy=1), dict()],
    dict(body_dy=2, arms='crouch', face='joy'), dict(body_dy=-3, arms='up', face='joy', extras=(sparkle(0),)),
    dict(body_dy=-4, arms='up2', face='joy', extras=(sparkle(1),)), dict(body_dy=-1, arms='up', face='joy', extras=(sparkle(0),)),
    dict(face='sad', arms='droop', head_dy=1, extras=(gloom(0),)), dict(face='sad', arms='droop', head_dy=2, extras=(gloom(1), sweat)),
    dict(face='sad', arms='droop', head_dy=2, body_dy=1, extras=(gloom(2), sweat)), dict(face='sad', arms='droop', head_dy=1, body_dy=1, extras=(gloom(1),)),
    dict(face='wave', arms='wave1'), dict(face='wave', arms='wave2'), dict(face='wave', arms='wave1'), dict(face='wave', arms='wave2'),
    dict(face='joy', arms='hold'),
]

# 行の並びは src/solo/chars.ts の CHARS と同じにする
CHARS = {
    'oji': dict(hair=('sides', 'gray'), eyes='glasses', beard=('mustache', 'gray'), brow='gray2', top='suit', body='char', legs='black', shoe='black'),
    'eng': dict(hair=('short', 'black'), eyes='glasses', top='hoodie', body='hood', legs='denim', mouth='line'),
    'ol': dict(hair=('bob', 'brown'), top='blazer', body='navy', skirt='skirt', lash=True, mouth='lips', shoe='black'),
    'jk': dict(hair=('long', 'choco'), hat='bow', top='sailor', body='white', sleeve='white', skirt='skirt', lash=True, shoe='shoe'),
    'kid': dict(hair=('short', 'choco'), hat='cap', top='tee', body='orange', shorts='denim', mouth='grin', teeth=True),
    'univ': dict(hair=('spiky', 'blond'), top='strap', body='green', legs='char', brow='blond2'),
    'baa': dict(hair=('bun', 'silver'), eyes='glasses', top='cardigan', body='purple', skirt='skirt', brow='silver2'),
    'tetsu': dict(hair=('sides', 'silver'), hat='tenugui', eyes='narrow', top='jinbei', body='navy', legs='char', mouth='line', brow='silver2'),
    'shizue': dict(hair=('bob', 'silver'), hat='clip', top='dress', body='red', skirt='dress', lash=True, mouth='lips', brow='silver2'),
    'tokyo': dict(hair=('short', 'black'), hat='band', skin='tan', top='happi', body='black', shorts='black', mouth='grin', teeth=True, beard=('stubble', None)),
    'kyoto': dict(hair=('maiko', 'black'), hat='maiko', face='paint', top='kimono', body='pink', skirt='long', eyes='closed', mouth='lips', lash=True),
    'osaka': dict(hair=('perm', 'perm'), top='leopard', body='leopard', legs='black', mouth='grin', earring=True, lash=True),
    'hokkaido': dict(hair=('short', 'brown'), hat='straw', top='overalls', body='red', legs='denim', beard=('full', 'brown')),
    'okinawa': dict(hair=('sides', 'white'), skin='tan', top='aloha', body='cyan', shorts='beige', beard=('mustache', 'white', 'goatee'), brow='white2', mouth='small'),
    'rei': dict(hair=('short', 'black'), hat='fedora', eyes='narrow', top='trench', body='trench', legs='char', mouth='line'),
    'luna': dict(hair=('hood', 'violet'), hat='circlet', top='robe', body='violet', skirt='long', lash=True, mouth='lips', lips='pink2'),
}


# 主人公。相談者ではないので chars.png とは別の yomi.png に1行だけ出す
YOMI = dict(hair=('tied', 'black'), eyes='sharp', mouth='smirk', top='coat', body='forest', skirt='coat', legs='black', shoe='black', cuff=True, brow='black0')


def sheet(rows):
    out = np.zeros((H * len(rows), W * len(POSES), 4), np.uint8)
    for r, s in enumerate(rows):
        for c, p in enumerate(POSES):
            out[r * H:(r + 1) * H, c * W:(c + 1) * W] = build(s, **p).render()
    return Image.fromarray(out)


if __name__ == '__main__':
    dest = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent.parent / 'src/assets')
    sheet(list(CHARS.values())).save(dest / 'chars.png')
    sheet([YOMI]).save(dest / 'yomi.png')
    print(dest, list(CHARS), 'yomi')
