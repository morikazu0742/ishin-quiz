import { encode } from 'uqr';
import charsSheet from '../assets/chars.png';
import roomImg from '../assets/room-empty.png';
import yomiSheet from '../assets/yomi.png';
import { PAL, type Sprite } from '../solo/sprites';
import { ALL_CARDS, tierOfCard, type Tier } from './cards';
import { CARD_SPRITES } from './sprites';

export const SHARE_URL = 'https://morikazu0742.github.io/ishin-quiz/';

/** chars.png の1コマ */
const CHAR_W = 64;
const CHAR_H = 124;
const W = 1080;
const H = 1350;
const INK = '#2b1f18';
/** styles.css の --bg / --card / --g-ink / --acc（ライト側）に合わせる */
const BG = '#2d4a39';
const PAPER = '#fbf4e4';
const CREAM = '#f6ebd4';
const AMBER = '#ffc861';
const WOOD = ['#8a5a34', '#6b4426', '#4e301a'];
const WOOD_EDGE = '#2e1c10';
const STAMP = '#c8332b';
/** chars.png / yomi.png のコマ番号（CSS の chibiIdle / chibiJoy / chibiWave の先頭） */
const FRAME = { idle: 0, joy: 6, wave: 14 };
const FONT = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Noto Sans CJK JP",sans-serif';

/** CSS の .t0〜.t4 と同じ色 */
const TIER_STYLE: Record<Tier, { frame: string[]; inner: string; art: string[]; text: string }> = {
  0: { frame: ['#8a4b22', '#e3a36b', '#8a4b22'], inner: '#fbeee2', art: ['#f6dcc4', '#e9bf98'], text: '#2a2238' },
  1: { frame: ['#7d8792', '#f2f5f8', '#7d8792'], inner: '#f3f5f8', art: ['#eef2f6', '#c9d3de'], text: '#2a2238' },
  2: { frame: ['#a8770a', '#ffe58a', '#c9900e', '#fff1b8', '#a8770a'], inner: '#fff9e3', art: ['#fff1b8', '#ffd76a'], text: '#2a2238' },
  3: { frame: ['#ff6b8b', '#ffd23f', '#6ee7a8', '#5bc0ff', '#b18cff', '#ff6b8b'], inner: '#fdfbff', art: ['#ffe0ec', '#e0f4ff', '#e9ffe9'], text: '#2a2238' },
  4: { frame: ['#ffffff', '#ffb3e6', '#b3e5ff', '#fff3b0', '#c9b3ff', '#ffffff'], inner: '#241d3a', art: ['#5b47a8', '#1f1a2e'], text: '#ffffff' },
};

export interface ShareCardInput {
  cardId: string;
  pct: number;
  /** 例: 「かずま & ゆき」 */
  who?: string;
  title: string;
  rateLabel: string;
  message?: string;
  tierName: string;
  cardName: string;
  cardLine: string;
  packName: string;
  footer: string;
  lang: string;
}

type Ctx = CanvasRenderingContext2D;

const font = (weight: number, px: number) => `${weight} ${px}px ${FONT}`;

function gradient(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: string[]) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, k) => g.addColorStop(k / (stops.length - 1), c));
  return g;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** 英語は単語、日中は1文字ずつで折り返す */
function wrap(ctx: Ctx, text: string, maxW: number, maxLines: number) {
  const units = /[\u3000-\u9fff\uff00-\uffef]/.test(text) ? [...text] : text.split(/(?<= )/);
  const lines: string[] = [];
  let cur = '';
  for (const u of units) {
    if (cur && ctx.measureText(cur + u).width > maxW) {
      lines.push(cur.trimEnd());
      cur = u.trimStart();
    } else cur += u;
  }
  if (cur) lines.push(cur.trimEnd());
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/.$/, '…');
  }
  return lines;
}

function fitText(ctx: Ctx, text: string, weight: number, px: number, maxW: number) {
  ctx.font = font(weight, px);
  while (px > 12 && ctx.measureText(text).width > maxW) ctx.font = font(weight, --px);
}

function drawSprite(ctx: Ctx, sprite: Sprite, x: number, y: number, dot: number, flat?: string) {
  sprite.rows.forEach((row, ry) => {
    [...row].forEach((c, rx) => {
      if (c === '.') return;
      ctx.fillStyle = flat ?? sprite.pal?.[c] ?? PAL[c];
      ctx.fillRect(x + rx * dot, y + ry * dot, dot, dot);
    });
  });
}

function drawQr(ctx: Ctx, text: string, x: number, y: number, size: number) {
  const { data } = encode(text, { border: 2 });
  const cell = size / data.length;
  roundRect(ctx, x - 8, y - 8, size + 16, size + 16, 16, '#fff');
  ctx.fillStyle = INK;
  data.forEach((row, ry) => row.forEach((on, rx) => {
    if (on) ctx.fillRect(Math.floor(x + rx * cell), Math.floor(y + ry * cell), Math.ceil(cell), Math.ceil(cell));
  }));
}

function drawCard(ctx: Ctx, input: ShareCardInput, cx: number, cy: number) {
  const tier = tierOfCard(input.cardId);
  const st = TIER_STYLE[tier];
  const w = 470;
  const h = 658;
  const b = 22;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-4 * Math.PI) / 180);
  ctx.translate(-w / 2, -h / 2);

  ctx.shadowColor = 'rgb(0 0 0 / .45)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  roundRect(ctx, 0, 0, w, h, 34, gradient(ctx, 0, 0, w, h, st.frame));
  ctx.shadowColor = 'transparent';
  roundRect(ctx, b, b, w - b * 2, h - b * 2, 18, st.inner);

  const innerW = w - b * 2;
  ctx.fillStyle = st.text;
  ctx.font = font(800, 26);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(input.tierName, b + 20, b + 34);
  ctx.textAlign = 'right';
  ctx.fillStyle = tier === 4 ? '#ffd23f' : st.frame[0];
  ctx.fillText('◆'.repeat(tier + 1), w - b - 20, b + 34);

  const artX = b + 18;
  const artY = b + 64;
  const artW = innerW - 36;
  const artH = 320;
  roundRect(ctx, artX, artY, artW, artH, 12, gradient(ctx, artX, artY, artX + artW, artY + artH, st.art));
  const sprite = CARD_SPRITES[input.cardId];
  const dot = 18;
  drawSprite(ctx, sprite, artX + (artW - sprite.rows[0].length * dot) / 2, artY + (artH - sprite.rows.length * dot) / 2, dot);
  if (tier >= 3) {
    ctx.globalAlpha = tier === 4 ? 0.12 : 0.18;
    roundRect(ctx, b, b, innerW, h - b * 2, 18, gradient(ctx, 0, 0, w, h, ['#ff7aa2', '#ffd23f', '#6ee7a8', '#5bc0ff', '#b18cff', '#ff7aa2']));
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = st.text;
  ctx.textAlign = 'center';
  fitText(ctx, input.cardName, 800, 40, innerW - 40);
  ctx.fillText(input.cardName, w / 2, artY + artH + 46);

  ctx.font = font(500, 26);
  const lines = wrap(ctx, input.cardLine, innerW - 60, 2);
  const lineY = artY + artH + 84;
  roundRect(ctx, b + 18, lineY, innerW - 36, 100, 12, tier === 4 ? 'rgb(255 255 255 / .1)' : 'rgb(31 26 46 / .06)');
  ctx.fillStyle = st.text;
  lines.forEach((l, k) => ctx.fillText(l, w / 2, lineY + 50 + (k - (lines.length - 1) / 2) * 36));

  ctx.font = font(800, 20);
  ctx.globalAlpha = 0.7;
  ctx.textAlign = 'left';
  ctx.fillText(input.packName, b + 20, h - b - 26);
  ctx.textAlign = 'right';
  ctx.fillText(`No.${String(ALL_CARDS.indexOf(input.cardId) + 1).padStart(2, '0')}`, w - b - 20, h - b - 26);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function loadImage(src: string) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}

/** 店内の絵を上に敷き、下へ深緑に溶かす。中央上にはランプの暖かい灯り */
function drawShop(ctx: Ctx, room: HTMLImageElement) {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);
  const rh = (W / room.width) * room.height;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(room, 0, 0, W, rh);
  ctx.imageSmoothingEnabled = true;
  const fade = ctx.createLinearGradient(0, 0, 0, rh + 40);
  fade.addColorStop(0, 'rgb(28 49 37 / .55)');
  fade.addColorStop(0.55, 'rgb(45 74 57 / .82)');
  fade.addColorStop(1, BG);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, W, rh + 40);

  const glow = ctx.createRadialGradient(W / 2, 260, 0, W / 2, 260, 620);
  glow.addColorStop(0, 'rgb(255 200 97 / .22)');
  glow.addColorStop(1, 'rgb(255 200 97 / 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.8);
  vig.addColorStop(0, 'rgb(0 0 0 / 0)');
  vig.addColorStop(1, 'rgb(0 0 0 / .4)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

/** 店の看板。木の板に釘、文字は生成り色 */
function drawSign(ctx: Ctx, title: string) {
  ctx.font = font(800, 38);
  const tw = Math.min(W - 80, ctx.measureText(title).width + 96);
  const x = (W - tw) / 2;
  const y = 40;
  const h = 78;
  ctx.strokeStyle = WOOD_EDGE;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 40, 0);
  ctx.lineTo(x + 40, y + 10);
  ctx.moveTo(x + tw - 40, 0);
  ctx.lineTo(x + tw - 40, y + 10);
  ctx.stroke();
  ctx.shadowColor = 'rgb(0 0 0 / .45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, tw, h, 10, WOOD_EDGE);
  ctx.shadowColor = 'transparent';
  roundRect(ctx, x + 5, y + 5, tw - 10, h - 10, 7, gradient(ctx, 0, y, 0, y + h, WOOD));
  ctx.fillStyle = 'rgb(0 0 0 / .12)';
  for (let k = 1; k < 4; k++) ctx.fillRect(x + 8, y + 5 + ((h - 10) * k) / 4, tw - 16, 2);
  ctx.fillStyle = '#d9b27a';
  for (const nx of [x + 18, x + tw - 18]) {
    ctx.beginPath();
    ctx.arc(nx, y + h / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = CREAM;
  fitText(ctx, title, 800, 38, tw - 80);
  ctx.fillText(title, W / 2, y + h / 2 + 2);
}

/** 店の地に看板まで描いたキャンバス。canvas は @font-face の読み込みを待たないので、使う字を先に読ませる */
async function newCanvas(lang: string, title: string, texts: string[]) {
  const all = [title, ...texts].join('');
  const [room] = await Promise.all([
    loadImage(roomImg),
    document.fonts.load(font(800, 40), all).catch(() => {}),
    document.fonts.load(font(500, 40), all).catch(() => {}),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.lang = lang;
  const ctx = canvas.getContext('2d')!;
  drawShop(ctx, room);
  drawSign(ctx, title);
  return { canvas, ctx };
}

function drawChar(ctx: Ctx, sheet: HTMLImageElement, row: number, frame: number, cx: number, bottom: number, scale: number) {
  const w = CHAR_W * scale;
  const h = CHAR_H * scale;
  ctx.fillStyle = 'rgb(0 0 0 / .3)';
  ctx.beginPath();
  ctx.ellipse(cx, bottom - 4, w * 0.3, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, frame * CHAR_W, row * CHAR_H, CHAR_W, CHAR_H, cx - w / 2, bottom - h, w, h);
  ctx.imageSmoothingEnabled = true;
}

const FOOT_TOP = H - 190;

function drawFooter(ctx: Ctx, footer: string) {
  const y = FOOT_TOP + 16;
  roundRect(ctx, 40, y, W - 80, 150, 24, WOOD_EDGE);
  roundRect(ctx, 46, y + 6, W - 92, 138, 19, PAPER);
  drawQr(ctx, SHARE_URL, 72, FOOT_TOP + 31, 120);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  fitText(ctx, footer, 800, 34, W - 340);
  ctx.fillText(footer, 236, FOOT_TOP + 70);
  ctx.font = font(500, 26);
  ctx.fillStyle = '#6f5d4e';
  ctx.fillText(SHARE_URL.replace('https://', ''), 236, FOOT_TOP + 118);
}

/** SNS に貼りやすい 4:5 の結果画像。カードの右下でヨミが手をふる */
export async function renderShareImage(input: ShareCardInput): Promise<HTMLCanvasElement> {
  const [{ canvas, ctx }, yomi] = await Promise.all([
    newCanvas(input.lang, input.title, Object.values(input).map(String)),
    loadImage(yomiSheet),
  ]);

  ctx.textAlign = 'center';
  let y = 172;
  if (input.who) {
    ctx.fillStyle = CREAM;
    fitText(ctx, input.who, 800, 44, W - 120);
    ctx.fillText(input.who, W / 2, y);
    y += 58;
  }
  ctx.font = font(800, 32);
  ctx.fillStyle = AMBER;
  ctx.fillText(input.rateLabel, W / 2, y);

  const pctY = y + 112;
  ctx.font = font(800, 170);
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgb(255 200 97 / .55)';
  ctx.shadowBlur = 40;
  ctx.lineWidth = 18;
  ctx.strokeStyle = WOOD_EDGE;
  ctx.strokeText(`${input.pct}%`, W / 2, pctY);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = gradient(ctx, 0, pctY - 70, 0, pctY + 70, ['#fff6dc', AMBER]);
  ctx.fillText(`${input.pct}%`, W / 2, pctY);

  let cardTop = pctY + 110;
  if (input.message) {
    ctx.fillStyle = CREAM;
    fitText(ctx, input.message, 800, 40, W - 120);
    ctx.fillText(input.message, W / 2, pctY + 112);
    cardTop += 50;
  }
  drawCard(ctx, input, W / 2 - 40, (cardTop + FOOT_TOP) / 2);
  drawChar(ctx, yomi, 0, FRAME.wave, W - 150, FOOT_TOP + 8, 2.2);
  drawFooter(ctx, input.footer);
  return canvas;
}

export interface ZukanShareInput {
  title: string;
  label: string;
  name: string;
  color: string;
  /** chars.png の行 */
  charRow: number;
  items: { sprite: Sprite; rarity: 1 | 2 | 3; have: boolean }[];
  /** 例: 「5/8」 */
  count: string;
  complete?: string;
  allLabel: string;
  all: number;
  allTotal: number;
  footer: string;
  lang: string;
}

const RARITY_STYLE = {
  1: { border: '#b9a58a', bg: ['#fffaf0', '#f6ecd8'], star: '#9a8670' },
  2: { border: '#3a6e52', bg: ['#eef4ea', '#d6e6d0'], star: '#3a6e52' },
  3: { border: '#c9900e', bg: ['#fff6d8', '#ffe3a0'], star: '#b87800' },
} as const;

/** 相談記録の1人分のページ。帳面の紙に、店内に立つ相談者とお礼の品を並べ、全体の集まり具合も下に添える */
export async function renderZukanImage(input: ZukanShareInput): Promise<HTMLCanvasElement> {
  const [{ canvas, ctx }, sheet, room] = await Promise.all([
    newCanvas(input.lang, input.title, [input.label, input.name, input.count, input.complete ?? '', input.allLabel, input.footer]),
    loadImage(charsSheet),
    loadImage(roomImg),
  ]);

  ctx.fillStyle = AMBER;
  ctx.font = font(800, 40);
  ctx.textAlign = 'center';
  ctx.fillText(input.label, W / 2, 172);

  const px = 60;
  const pw = W - px * 2;
  const top = 214;
  const ph = 926;
  ctx.shadowColor = 'rgb(0 0 0 / .45)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, px, top, pw, ph, 14, WOOD_EDGE);
  ctx.shadowColor = 'transparent';
  roundRect(ctx, px + 8, top + 8, pw - 16, ph - 16, 8, PAPER);
  ctx.fillStyle = input.color;
  ctx.fillRect(px + 8, top + 8, 14, ph - 16);

  // 窓の中に店内と相談者。全部そろったらよろこびのコマ
  const wx = px + 46;
  const wy = top + 36;
  const ws = 280;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(wx, wy, ws, ws, 12);
  ctx.clip();
  ctx.imageSmoothingEnabled = false;
  const sh0 = room.height;
  ctx.drawImage(room, (room.width - sh0) / 2 + 20, 0, sh0, sh0, wx, wy, ws, ws);
  ctx.fillStyle = 'rgb(28 49 37 / .25)';
  ctx.fillRect(wx, wy, ws, ws);
  drawChar(ctx, sheet, input.charRow, input.complete ? FRAME.joy : FRAME.idle, wx + ws / 2, wy + ws + 6, 2.1);
  ctx.restore();
  ctx.strokeStyle = WOOD_EDGE;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(wx, wy, ws, ws, 12);
  ctx.stroke();

  const tx = wx + ws + 36;
  const tw = px + pw - 30 - tx;
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  fitText(ctx, input.name, 800, 56, tw);
  ctx.fillText(input.name, tx, top + 100);
  ctx.fillStyle = '#c9b99c';
  ctx.fillRect(tx, top + 146, tw, 3);
  ctx.fillStyle = INK;
  ctx.font = font(800, 120);
  ctx.fillText(input.count, tx, top + 222);
  if (input.complete) {
    // 明細書のランク印と同じ、朱色のハンコ
    ctx.save();
    ctx.font = font(800, 40);
    const cw = ctx.measureText(input.complete).width + 48;
    ctx.translate(tx + cw / 2 + 4, top + 306);
    ctx.rotate((-8 * Math.PI) / 180);
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = STAMP;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-cw / 2, -34, cw, 68, 10);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-cw / 2 + 7, -27, cw - 14, 54, 6);
    ctx.stroke();
    ctx.fillStyle = STAMP;
    ctx.textAlign = 'center';
    ctx.fillText(input.complete, 0, 2);
    ctx.restore();
  }

  const gap = 20;
  const cols = 4;
  const sw = (pw - 76 - gap * (cols - 1)) / cols;
  const sh = 210;
  input.items.forEach((it, k) => {
    const x = px + 46 + (k % cols) * (sw + gap);
    const y = top + 378 + Math.floor(k / cols) * (sh + gap);
    const st = RARITY_STYLE[it.rarity];
    roundRect(ctx, x, y, sw, sh, 14, it.have ? st.border : '#d9ccb2');
    roundRect(ctx, x + 5, y + 5, sw - 10, sh - 10, 10, it.have ? gradient(ctx, 0, y, 0, y + sh, [...st.bg]) : '#efe4cb');
    ctx.textAlign = 'center';
    ctx.fillStyle = it.have ? st.star : '#cdbd9f';
    ctx.font = font(800, 26);
    ctx.fillText('★'.repeat(it.rarity), x + sw / 2, y + 32);
    const dot = 9;
    const sx = x + (sw - it.sprite.rows[0].length * dot) / 2;
    const sy = y + 50 + (16 - it.sprite.rows.length) * dot / 2;
    drawSprite(ctx, it.sprite, sx, sy, dot, it.have ? undefined : 'rgb(43 31 24 / .16)');
  });

  const by = top + ph - 56;
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(800, 32);
  const allText = `${input.allLabel} ${input.all}/${input.allTotal}`;
  ctx.fillText(allText, px + 46, by);
  const bx = px + 76 + ctx.measureText(allText).width;
  const bw = px + pw - 30 - bx;
  roundRect(ctx, bx, by - 14, bw, 28, 14, '#e3d6bb');
  if (input.all > 0) roundRect(ctx, bx, by - 14, Math.max(28, (bw * input.all) / input.allTotal), 28, 14, gradient(ctx, bx, 0, bx + bw, 0, [AMBER, '#e08a3c']));

  drawFooter(ctx, input.footer);
  return canvas;
}
