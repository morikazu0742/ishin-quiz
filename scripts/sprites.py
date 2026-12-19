"""キャラのスプライトシートを作る。元絵は Gemini で描いた 5ポーズ横並びのドット絵（2720×1530、1ドット=10.625px）。
  python3 scripts/sprites.py --import 元絵.png oji   # 元絵 → resources/chars/oji.png（1ドット=1px の 256×144）
  python3 scripts/sprites.py --bg 元絵.jpg shop 256x342  # 背景も同じく 1ドット=1px に（サイズは元絵のドット数）
  python3 scripts/sprites.py                         # resources/chars → src/assets/{chars,yomi,yomi-coffee,yomi-duel,haijima-sketch,faces}.png
  python3 scripts/sprites.py --walk ヨミ.png 相談者.png 灰島.png  # 歩き素材 → src/assets/{yomi-walk,walk}.png（chars.png を作ったあとに）
  python3 scripts/sprites.py --walk-one 元絵.png rei          # 1キャラ分の歩き素材（横並び、6コマまで）で walk.png のその行だけ差し替える。コマ数は Shop.tsx の WALK_FRAMES に
元絵のポーズ順: 1=待機, 2=まばたき, 3=よろこび, 4=がっかり, 5=手をふる（ヨミの缶コーヒー版は 出てくる/見上げる/飲む/ひと息/振り向く、yomi-door は4ポーズで 飲む/缶を持つ/どうぞと手を差し出す/扉を押す、灰島と向き合う版 yomi-duel は にらむ/考える/指さす/笑う/目を閉じる、灰島のスケッチ版 haijima-sketch は 描く/描く/見せる/動揺/目を伏せる）。
chars.png / yomi.png のコマ並び: 待機6/よろこび4/がっかり4/手をふる4/掲げる1（CSS の chibiIdle などと対応）。"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).parent.parent
SRC = root / 'resources/chars'
OUT = root / 'src/assets'
CHARS = ['oji', 'eng', 'ol', 'jk', 'kid', 'univ', 'baa', 'tetsu', 'shizue', 'tokyo', 'kyoto', 'osaka', 'hokkaido', 'okinawa', 'rei', 'luna', 'haijima']
ART = (256, 144)
W, H = 64, 124
TOP = 6  # 元絵の何行目からをコマの上端にするか（足元は 128 行目付近）
FACE = 36


def reduce(src, dest, art=ART):
    """拡大されたドット絵を 1ドット=1px に戻す。各ドットの中央付近の色の中央値を取る"""
    a = np.asarray(Image.open(src).convert('RGBA')).astype(np.uint8)
    h, w = a.shape[:2]
    sx, sy = w / art[0], h / art[1]
    out = np.zeros((art[1], art[0], 4), np.uint8)
    r = max(1, int(min(sx, sy) * .3))
    for j in range(art[1]):
        cy = int((j + .5) * sy)
        for i in range(art[0]):
            cx = int((i + .5) * sx)
            out[j, i] = np.median(a[cy - r: cy + r + 1, cx - r: cx + r + 1].reshape(-1, 4), 0)
    out[..., 3] = np.where(out[..., 3] > 128, 255, 0)
    out[out[..., 3] == 0] = 0
    Image.fromarray(out).save(dest)
    print(dest)


def figures(img):
    """つながった塊ごとに1ポーズとして切り出す（隣のポーズと列が重なっても分けられる）"""
    a = np.asarray(img)
    solid = a[..., 3] > 0
    label = np.zeros(solid.shape, int)
    n = 0
    for sy, sx in zip(*np.nonzero(solid)):
        if label[sy, sx]:
            continue
        n += 1
        stack = [(sy, sx)]
        label[sy, sx] = n
        while stack:
            y, x = stack.pop()
            for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= ny < solid.shape[0] and 0 <= nx < solid.shape[1] and solid[ny, nx] and not label[ny, nx]:
                    label[ny, nx] = n
                    stack.append((ny, nx))
    sizes = np.bincount(label.ravel())[1:]
    keep = sorted((i + 1 for i in np.nonzero(sizes > sizes.max() * .2)[0]), key=lambda i: np.nonzero(label == i)[1].min())
    # 髪先などの離れた小さな塊は、いちばん近いポーズに付ける
    centers = [np.nonzero(label == i)[1].mean() for i in keep]
    for i in range(1, n + 1):
        if i not in keep and sizes[i - 1]:
            label[label == i] = keep[int(np.argmin([abs(np.nonzero(label == i)[1].mean() - c) for c in centers]))]
    masks = []
    slot = a.shape[1] / 5
    for i in keep:
        m = label == i
        xs = np.nonzero(m.any(0))[0]
        # 隣のポーズと手が触れて1つにつながった塊は、ポーズの間でいちばん細い列で分ける
        inside = [slot * (k + .5) for k in range(5) if xs.min() <= slot * (k + .5) <= xs.max()]
        cuts = [int(lo + np.argmin(m[:, int(lo):int(hi)].sum(0))) for lo, hi in zip(inside, inside[1:])]
        for lo, hi in zip([0] + cuts, cuts + [a.shape[1]]):
            part = m.copy()
            part[:, :lo] = part[:, hi:] = False
            masks.append(part)
    poses = []
    for m in masks:
        ys, xs = np.nonzero(m)
        feet = xs[ys > ys.max() - 12]
        cx = round((feet.min() + feet.max()) / 2)
        cell = np.zeros((H, W, 4), np.uint8)
        part = np.where(m[..., None], a, 0)
        for y in range(H):
            sy = y + TOP
            if 0 <= sy < a.shape[0]:
                lo, hi = max(0, cx - W // 2), min(a.shape[1], cx + W // 2)
                cell[y, lo - (cx - W // 2): hi - (cx - W // 2)] = part[sy, lo:hi]
        poses.append(Image.fromarray(cell))
    assert len(poses) == 5, f'{len(poses)} poses'
    return poses


def shift(img, dy, rows=None):
    a = np.asarray(img).copy()
    top, bottom = rows or (0, H)
    part = a[top:bottom].copy()
    a[top:bottom] = 0
    lo, hi = max(0, top + dy), min(H, bottom + dy)
    a[lo:hi] = part[lo - top - dy: hi - top - dy]
    return Image.fromarray(a)


def plus(img, pts, size, color, core):
    a = np.asarray(img).copy()
    for x, y in pts:
        for dx, dy in [(0, 0)] + [(d * s, e * s) for s in range(1, size + 1) for d, e in ((1, 0), (-1, 0), (0, 1), (0, -1))]:
            if 0 <= x + dx < W and 0 <= y + dy < H:
                a[y + dy, x + dx] = (*(core if (dx, dy) == (0, 0) else color), 255)
    return Image.fromarray(a)


def sparkle(img, off):
    return plus(img, [(W - 6, 14 + off), (5, 8 - off)], 2, (255, 216, 74), (255, 246, 194))


def gloom(img, off):
    a = np.asarray(img).copy()
    for x in (W // 2 - 10, W // 2 - 4, W // 2 + 4, W // 2 + 10):
        for y in range(1 + off + x % 3, 6 + off + x % 3):
            a[y, x] = (90, 168, 240, 255)
    return Image.fromarray(a)


def frames(name):
    idle, blink, joy, sad, wave = figures(Image.open(SRC / f'{name}.png').convert('RGBA'))
    chest = H * 55 // 100
    breath = shift(idle, 1, (0, chest))
    return [
        idle, breath, breath, blink, idle, idle,
        joy, sparkle(shift(joy, -2), 0), sparkle(shift(joy, -2), 2), sparkle(joy, 0),
        gloom(sad, 0), gloom(shift(sad, 1, (0, chest)), 2), gloom(shift(sad, 1, (0, chest)), 4), gloom(sad, 2),
        wave, shift(wave, -1), wave, shift(wave, -1),
        joy,
    ]


def face(img):
    """待機コマの頭のまわりを正方形に切り出す（丸く切り抜くのは CSS）"""
    a = np.asarray(img)
    ys, xs = np.nonzero(a[..., 3])
    top = ys.min()
    head = xs[ys < top + 26]
    cx = (head.min() + head.max()) // 2
    return img.crop((cx - FACE // 2, top - 2, cx + FACE // 2, top - 2 + FACE))


def room_front(room):
    """店内のカウンター（とその上の小物）だけを残した前面レイヤー。ヨミの腰から下を隠す"""
    a = np.asarray(room.convert('RGBA')).copy()
    y, x = np.mgrid[: a.shape[0], : a.shape[1]]
    front = (x < 152) & (y >= 101 - .12 * x)
    for x0, y0, x1, y1 in ((64, 93, 75, 105), (110, 84, 119, 95), (86, 92, 108, 100)):
        front[y0:y1, x0:x1] = True
    a[~front] = 0
    return Image.fromarray(a)


def sheet(rows):
    w = rows[0][0].width
    out = Image.new('RGBA', (w * max(map(len, rows)), H * len(rows)))
    for r, fs in enumerate(rows):
        for c, f in enumerate(fs):
            out.alpha_composite(f, (c * w, r * H))
    return out


PROPS = ['sign']
# 2つの状態が横に並んだ小物（郵便受け=空/手紙入り、ランタン=点灯/消灯）→ prop-{name}-0.png, -1.png
PAIRS = ['lantern']


def letters():
    """道に散らばった手紙（マゼンタ背景）。全部=未読、離れて落ちている1通だけ=既読"""
    a = np.asarray(Image.open(root / 'resources/props/letters.webp').convert('RGBA')).copy()
    r, g, b = (a[..., k].astype(int) for k in range(3))
    a[(r - g > 90) & (b - g > 90)] = 0
    pile = prop('letters', Image.fromarray(a), 4)
    solid = a[..., 3] > 0
    # 右上に離れて落ちている1通は、いちばん上の行から塗りつぶしでたどれる塊
    top = np.nonzero(solid.any(1))[0][0]
    xs = np.nonzero(solid[top + 5])[0]
    one = a.copy()
    lab = np.zeros(solid.shape, bool)
    stack = [(top + 5, int(xs.mean()))]
    while stack:
        y, x = stack.pop()
        if 0 <= y < solid.shape[0] and 0 <= x < solid.shape[1] and solid[y, x] and not lab[y, x]:
            lab[y, x] = True
            stack += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    one[~lab] = 0
    # 全体と同じ位置・大きさのまま1通だけ残す（重ねて切り替えても位置がずれない）
    box = Image.fromarray(a).getbbox()
    full = Image.fromarray(one).crop(box)
    return pile, full.resize(pile.size, Image.LANCZOS)


def prop(name, img=None, scale=4):
    """店先に置く小物。余白を切って 1/scale に縮める。小さく表示するのでドットは補間で滑らかにする"""
    img = img or Image.open(root / f'resources/props/{name}.png').convert('RGBA')
    a = np.asarray(img).copy()
    a[a[..., 3] < 128] = 0
    a[..., 3] = np.where(a[..., 3] > 0, 255, 0)
    img = Image.fromarray(a)
    img = img.crop(img.getbbox())
    return img.resize((img.width // scale, img.height // scale), Image.LANCZOS)


def pair(name):
    a = np.asarray(Image.open(root / f'resources/props/{name}.png').convert('RGBA'))
    return [prop(name, Image.fromarray(a[:, x0:x1]), 2) for x0, x1 in split_figs(a, 1)]


DOOR_W = 96
HEAD_X = 40


def door_sheet(img):
    """ヨミの缶コーヒー待機と、店へ案内するポーズ（元絵は4ポーズ）。手が横に伸びるので幅 96 のコマにし、頭の中心をそろえる"""
    a = np.asarray(img)
    solid = a[..., 3] > 0
    cols = np.nonzero(solid.any(0))[0]
    runs = np.split(cols, np.nonzero(np.diff(cols) > 1)[0] + 1)
    assert len(runs) == 4, f'{len(runs)} poses'
    out = Image.new('RGBA', (DOOR_W * 4, H))
    for k, r in enumerate(runs):
        lo, hi = r[0], r[-1] + 1
        ys, xs = np.nonzero(solid[:, lo:hi])
        top = ys.min()
        head = xs[ys < top + 20] + lo
        cx = (head.min() + head.max()) // 2
        part = np.where(solid[..., None] & (np.arange(a.shape[1]) >= lo)[None, :, None] & (np.arange(a.shape[1]) < hi)[None, :, None], a, 0)
        cell = Image.fromarray(part.astype(np.uint8)).crop((cx - HEAD_X, TOP, cx - HEAD_X + DOOR_W, TOP + H))
        out.alpha_composite(cell, (k * DOOR_W, 0))
    return out


NOTE_W = 56


def notebook_sheet(img):
    """手帳を開くヨミ（正面4ポーズ、元絵の背景はマゼンタ）。列の切れ目で分け、足元の中心をそろえる"""
    a = np.asarray(img).copy()
    r, g, b = (a[..., k].astype(int) for k in range(3))
    a[(r > 150) & (b > 150) & (g < 120)] = 0
    solid = a[..., 3] > 0
    ys = np.nonzero(solid.any(1))[0]
    top, bottom = ys.min(), ys.max() + 1
    cols = solid.any(0)
    runs, x = [], 0
    while x < len(cols):
        if cols[x]:
            s = x
            while x < len(cols) and cols[x]:
                x += 1
            runs.append((s, x))
        else:
            x += 1
    assert len(runs) == 4, runs
    out = Image.new('RGBA', (NOTE_W * 4, bottom - top))
    for k, (lo, hi) in enumerate(runs):
        feet = np.nonzero(solid[bottom - 6:bottom, lo:hi].any(0))[0] + lo
        cx = (feet.min() + feet.max() + 1) // 2
        out.alpha_composite(Image.fromarray(a[top:bottom, cx - NOTE_W // 2: cx + NOTE_W // 2]), (k * NOTE_W, 0))
    return out


def build():
    rows = [frames(c) for c in CHARS]
    sheet(rows).save(OUT / 'chars.png')
    faces = Image.new('RGBA', (FACE, FACE * len(CHARS)))
    for r, fs in enumerate(rows):
        faces.alpha_composite(face(fs[0]), (0, r * FACE))
    faces.save(OUT / 'faces.png')
    sheet([frames('yomi')]).save(OUT / 'yomi.png')
    sheet([figures(Image.open(SRC / 'yomi-coffee.png').convert('RGBA'))]).save(OUT / 'yomi-coffee.png')
    door = door_sheet(Image.open(SRC / 'yomi-door.png').convert('RGBA'))
    door.save(OUT / 'yomi-door.png')
    sheet([figures(Image.open(SRC / 'yomi-duel.png').convert('RGBA'))]).save(OUT / 'yomi-duel.png')
    sheet([figures(Image.open(SRC / 'haijima-sketch.png').convert('RGBA'))]).save(OUT / 'haijima-sketch.png')
    Image.open(root / 'resources/bg/shop.png').save(OUT / 'shop.png')
    Image.open(root / 'resources/bg/room-tall.png').save(OUT / 'room-tall.png')
    notebook_sheet(Image.open(SRC / 'yomi-notebook.png').convert('RGBA')).save(OUT / 'yomi-notebook.png')
    for name in PROPS:
        prop(name).save(OUT / f'prop-{name}.png')
    for k, img in enumerate(letters()):
        img.save(OUT / f'prop-letters-{k}.png')
    for name in PAIRS:
        for k, img in enumerate(pair(name)):
            img.save(OUT / f'prop-{name}-{k}.png')
    room = Image.open(root / 'resources/bg/room.png')
    room.save(OUT / 'room.png')
    Image.open(root / 'resources/bg/room-empty.png').save(OUT / 'room-empty.png')
    room_front(room).save(OUT / 'room-front.png')
    print('ok')


FOOT = 121
WALK_COLS = 6  # 1キャラ用の素材はコマ数がまちまちなので、walk.png は最大コマ数の幅を取る
WALK_W = 96  # 歩きは腕や髪飾りが横にはみ出すので待機コマより広くし、中心はそろえる


def walk_cells(figs, height, head_x, smooth):
    """歩きコマを待機コマと同じ縮尺・頭の位置にそろえる。コマごとの上下の揺れは元絵のまま残す"""
    top = min(t for _, t, _ in figs)
    s = height / (max(b for _, _, b in figs) - top)
    cells = []
    for img, t, _ in figs:
        small = img.resize((round(img.width * s), round(img.height * s)), Image.BOX if smooth else Image.NEAREST)
        a = np.asarray(small).copy()
        a[..., 3] = np.where(a[..., 3] > 128, 255, 0)
        a[a[..., 3] == 0] = 0
        ys, xs = np.nonzero(a[..., 3])
        head = xs[ys < ys.min() + 18]
        cell = Image.new('RGBA', (WALK_W, H))
        cell.alpha_composite(Image.fromarray(a), ((WALK_W - W) // 2 + head_x - (head.min() + head.max()) // 2, FOOT + 1 - height + round((t - top) * s)))
        cells.append(cell)
    return cells


def split_figs(a, axis):
    """透過の隙間で並んだポーズを切り分ける（axis=1 で横並び、0 で縦並び）"""
    idx = np.nonzero((a[..., 3] > 128).any(1 - axis))[0]
    runs = [r for r in np.split(idx, np.nonzero(np.diff(idx) > 1)[0] + 1) if len(r) > 20]
    return [(r[0], r[-1] + 1) for r in runs]


def crop_fig(a, x0, y0, x1, y1):
    part = a[y0:y1, x0:x1].copy()
    part[part[..., 3] <= 128] = 0
    ys, xs = np.nonzero(part[..., 3])
    return Image.fromarray(part[ys.min():ys.max() + 1, xs.min():xs.max() + 1]), y0 + ys.min(), y0 + ys.max() + 1


def idle_metrics(sheet_img, row):
    a = np.asarray(sheet_img)[row * H:(row + 1) * H, :W]
    ys, xs = np.nonzero(a[..., 3])
    head = xs[ys < ys.min() + 18]
    return ys.max() - ys.min(), (head.min() + head.max()) // 2


def walk(yomi_src, chars_src, haijima_src):
    def figs_in_row(a, y0, y1):
        return [crop_fig(a, x0, y0, x1, y1) for x0, x1 in split_figs(a[y0:y1], 1)]

    coffee = Image.open(OUT / 'yomi-coffee.png')
    a = np.asarray(Image.open(yomi_src).convert('RGBA'))
    figs = figs_in_row(a, 0, a.shape[0])
    sheet([walk_cells(figs, *idle_metrics(coffee.crop((W, 0, 2 * W, H)), 0), False)]).save(OUT / 'yomi-walk.png')

    chars = Image.open(OUT / 'chars.png')
    a = np.asarray(Image.open(chars_src).convert('RGBA'))
    rows = []
    for r, (y0, y1) in enumerate(split_figs(a, 0)):
        rows.append(walk_cells(figs_in_row(a, y0, y1), *idle_metrics(chars, r), True))
    a = np.asarray(Image.open(haijima_src).convert('RGBA'))
    rows.append(walk_cells(figs_in_row(a, 0, a.shape[0]), *idle_metrics(chars, CHARS.index('haijima')), False))
    assert len(rows) == len(CHARS), f'{len(rows)} rows'
    sheet(rows).save(OUT / 'walk.png')
    print('ok')


def walk_one(src, name):
    row = CHARS.index(name)
    a = np.asarray(Image.open(src).convert('RGBA'))
    figs = [crop_fig(a, x0, 0, x1, a.shape[0]) for x0, x1 in split_figs(a, 1)]
    cells = walk_cells(figs, *idle_metrics(Image.open(OUT / 'chars.png'), row), False)
    old = Image.open(OUT / 'walk.png')
    out = Image.new('RGBA', (WALK_W * max(WALK_COLS, old.width // WALK_W), old.height))
    out.alpha_composite(old)
    out.paste(Image.new('RGBA', (out.width, H)), (0, row * H))
    for c, cell in enumerate(cells):
        out.alpha_composite(cell, (c * WALK_W, row * H))
    out.save(OUT / 'walk.png')
    print('ok')


if __name__ == '__main__':
    if len(sys.argv) == 5 and sys.argv[1] == '--walk':
        walk(*sys.argv[2:])
    elif len(sys.argv) == 4 and sys.argv[1] == '--walk-one':
        walk_one(*sys.argv[2:])
    elif len(sys.argv) == 5 and sys.argv[1] == '--bg':
        reduce(sys.argv[2], root / f'resources/bg/{sys.argv[3]}.png', tuple(map(int, sys.argv[4].split('x'))))
    elif len(sys.argv) == 4 and sys.argv[1] == '--import':
        reduce(sys.argv[2], SRC / f'{sys.argv[3]}.png')
    else:
        build()
