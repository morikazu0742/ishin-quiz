import type { Sprite } from './sprites';

export const HOURGLASS: Sprite = {
  rows: [
    'KKKKKKKKKK',
    'KBBBBBBBBK',
    '.KuuuuuuK.',
    '.KLLLLLLK.',
    '..KLLLLK..',
    '...KLLK...',
    '....KK....',
    '...KuLK...',
    '..KuuLuK..',
    '.KuLLLLuK.',
    '.KLLLLLLK.',
    'KBBBBBBBBK',
    'KKKKKKKKKK',
  ],
  pal: { L: '#f5c542', u: '#d8ecff' },
};

export const STAR_UP: Sprite = {
  rows: [
    '.....KK.....',
    '....KYYK....',
    '....KYYK....',
    'KKKKYLYYKKKK',
    'KYYYLLYYYYyK',
    '.KYYYYYYYyK.',
    '..KYYYYYyK..',
    '..KYYyYYyK..',
    '.KYYyKKyYyK.',
    '.KYyK..KyyK.',
    'KyyK....KyyK',
    'KKK......KKK',
  ],
};
