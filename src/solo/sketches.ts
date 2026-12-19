import type { CharId } from './chars';

const files = import.meta.glob<string>('../assets/sketch/*.webp', { eager: true, import: 'default' });

/** 帳面の似顔絵（scripts/notebook.py sketch で作る）。まだ無いキャラはドット絵の顔で代わりにする */
export const SKETCHES: Partial<Record<CharId, string>> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -'.webp'.length), url]),
);
