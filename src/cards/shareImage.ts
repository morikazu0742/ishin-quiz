import { encode } from 'uqr';
import charsSheet from '../assets/chars.png';
import { PAL, type Sprite } from '../solo/sprites';
import { ALL_CARDS, tierOfCard, type Tier } from './cards';
import { CARD_SPRITES } from './sprites';

export const SHARE_URL = 'https://morikazu0742.github.io/ishin-quiz/';

/** chars.png の1コマ */
const CHAR_W = 40;
const CHAR_H = 48;
const W = 1080;
const H = 1350;
const INK = '#1f1a2e';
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

  ctx.shadowColor = 'rgb(31 26 46 / .35)';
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

/** 黄色の地にタイトルの帯まで描いたキャンバス。canvas は @font-face の読み込みを待たないので、使う字を先に読ませる */
async function newCanvas(lang: string, title: string, texts: string[]) {
  const all = [title, ...texts].join('');
  await Promise.all([document.fonts.load(font(800, 40), all), document.fonts.load(font(500, 40), all)]).catch(() => {});

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.lang = lang;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffd84d';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgb(255 255 255 / .28)';
  for (let y = 0; y < H; y += 54) for (let x = (y / 54) % 2 ? 27 : 0; x < W; x += 54) ctx.fillRect(x, y, 8, 8);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(800, 36);
  const tw = ctx.measureText(title).width + 64;
  roundRect(ctx, (W - tw) / 2, 48, tw, 68, 34, INK);
  ctx.fillStyle = '#ffd84d';
  ctx.fillText(title, W / 2, 84);
  return { canvas, ctx };
}

const FOOT_TOP = H - 190;

function drawFooter(ctx: Ctx, footer: string) {
  roundRect(ctx, 40, FOOT_TOP + 16, W - 80, 150, 28, 'rgb(255 255 255 / .85)');
  drawQr(ctx, SHARE_URL, 70, FOOT_TOP + 31, 120);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  fitText(ctx, footer, 800, 34, W - 340);
  ctx.fillText(footer, 236, FOOT_TOP + 70);
  ctx.font = font(500, 26);
  ctx.globalAlpha = 0.7;
  ctx.fillText(SHARE_URL.replace('https://', ''), 236, FOOT_TOP + 118);
  ctx.globalAlpha = 1;
}

/** SNS に貼りやすい 4:5 の結果画像 */
export async function renderShareImage(input: ShareCardInput): Promise<HTMLCanvasElement> {
  const { canvas, ctx } = await newCanvas(input.lang, input.title, Object.values(input).map(String));

  ctx.fillStyle = INK;
  let y = 160;
  if (input.who) {
    fitText(ctx, input.who, 800, 44, W - 120);
    ctx.fillText(input.who, W / 2, y);
    y += 58;
  }
  ctx.font = font(800, 32);
  ctx.globalAlpha = 0.75;
  ctx.fillText(input.rateLabel, W / 2, y);
  ctx.globalAlpha = 1;

  ctx.font = font(800, 170);
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 18;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  const pctY = y + 112;
  ctx.strokeText(`${input.pct}%`, W / 2, pctY);
  ctx.fillText(`${input.pct}%`, W / 2, pctY);

  let cardTop = pctY + 110;
  if (input.message) {
    ctx.fillStyle = INK;
    fitText(ctx, input.message, 800, 40, W - 120);
    ctx.fillText(input.message, W / 2, pctY + 112);
    cardTop += 50;
  }
  drawCard(ctx, input, W / 2, (cardTop + FOOT_TOP) / 2);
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
  1: { border: '#b9b4c4', bg: ['#ffffff', '#ffffff'], star: '#9a94a8' },
  2: { border: '#5b8def', bg: ['#eef6ff', '#d8e8ff'], star: '#3a6ee0' },
  3: { border: '#d49a00', bg: ['#fff8d6', '#ffe08a'], star: '#c07a00' },
} as const;

function loadImage(src: string) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}

/** お宝図鑑の1キャラ分のページ。全体の集まり具合も下に添える */
export async function renderZukanImage(input: ZukanShareInput): Promise<HTMLCanvasElement> {
  const [{ canvas, ctx }, sheet] = await Promise.all([
    newCanvas(input.lang, input.title, [input.label, input.name, input.count, input.complete ?? '', input.allLabel, input.footer]),
    loadImage(charsSheet),
  ]);

  ctx.fillStyle = INK;
  ctx.font = font(800, 40);
  ctx.fillText(input.label, W / 2, 166);

  const px = 60;
  const pw = W - px * 2;
  ctx.shadowColor = 'rgb(31 26 46 / .25)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, px, 210, pw, 930, 36, '#fff');
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = input.color;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(px + 4, 214, pw - 8, 922, 32);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(px + 170, 400, 140, 0, Math.PI * 2);
  ctx.fillStyle = input.color;
  ctx.globalAlpha = 0.25;
  ctx.fill();
  ctx.globalAlpha = 1;
  // 全部そろったらよろこびのコマ、それ以外は立ちのコマ
  const frame = input.complete ? 6 : 0;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, frame * CHAR_W, input.charRow * CHAR_H, CHAR_W, CHAR_H, px + 170 - CHAR_W * 3, 400 - CHAR_H * 3 + 10, CHAR_W * 6, CHAR_H * 6);

  const tx = px + 340;
  const tw = pw - 370;
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  fitText(ctx, input.name, 800, 56, tw);
  ctx.fillText(input.name, tx, 320);
  ctx.font = font(800, 120);
  ctx.fillText(input.count, tx, 420);
  if (input.complete) {
    ctx.font = font(800, 40);
    const cw = ctx.measureText(input.complete).width + 56;
    roundRect(ctx, tx, 485, cw, 64, 32, gradient(ctx, tx, 0, tx + cw, 0, ['#ff6b8b', '#ffd23f', '#6ee7a8', '#5bc0ff', '#b18cff']));
    ctx.fillStyle = '#fff';
    ctx.lineWidth = 8;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.strokeText(input.complete, tx + 28, 518);
    ctx.fillText(input.complete, tx + 28, 518);
  }

  const gap = 20;
  const cols = 4;
  const sw = (pw - 60 - gap * (cols - 1)) / cols;
  const sh = 210;
  input.items.forEach((it, k) => {
    const x = px + 30 + (k % cols) * (sw + gap);
    const y = 590 + Math.floor(k / cols) * (sh + gap);
    const st = RARITY_STYLE[it.rarity];
    roundRect(ctx, x, y, sw, sh, 20, it.have ? st.border : '#ddd8e6');
    roundRect(ctx, x + 6, y + 6, sw - 12, sh - 12, 15, it.have ? gradient(ctx, 0, y, 0, y + sh, [...st.bg]) : '#f4f1f8');
    ctx.textAlign = 'center';
    ctx.fillStyle = it.have ? st.star : '#c9c4d4';
    ctx.font = font(800, 26);
    ctx.fillText('★'.repeat(it.rarity), x + sw / 2, y + 32);
    const dot = 9;
    const sx = x + (sw - it.sprite.rows[0].length * dot) / 2;
    const sy = y + 50 + (16 - it.sprite.rows.length) * dot / 2;
    drawSprite(ctx, it.sprite, sx, sy, dot, it.have ? undefined : 'rgb(31 26 46 / .18)');
  });

  const by = 1085;
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(800, 32);
  const allText = `${input.allLabel} ${input.all}/${input.allTotal}`;
  ctx.fillText(allText, px + 30, by);
  const bx = px + 60 + ctx.measureText(allText).width;
  const bw = px + pw - 30 - bx;
  roundRect(ctx, bx, by - 14, bw, 28, 14, '#eee9f5');
  if (input.all > 0) roundRect(ctx, bx, by - 14, Math.max(28, (bw * input.all) / input.allTotal), 28, 14, gradient(ctx, bx, 0, bx + bw, 0, ['#ffd23f', '#ff9f43']));

  drawFooter(ctx, input.footer);
  return canvas;
}
