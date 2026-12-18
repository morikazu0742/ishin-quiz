import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { NATIVE } from './native';

const FILE = 'ishin-quiz-result.png';

/** 共有シートを閉じただけのときは false */
export async function shareImage(canvas: HTMLCanvasElement, text: string): Promise<boolean> {
  if (NATIVE) {
    // Share プラグインはファイルの URI しか受け取らないので、いったんキャッシュに書く
    const data = canvas.toDataURL('image/png').split(',')[1];
    const { uri } = await Filesystem.writeFile({ path: FILE, data, directory: Directory.Cache });
    try {
      await Share.share({ text, files: [uri] });
      return true;
    } catch (e) {
      if (String(e).includes('canceled')) return false;
      throw e;
    }
  }

  const blob = await new Promise<Blob>((ok, ng) => canvas.toBlob((b) => (b ? ok(b) : ng(new Error('toBlob'))), 'image/png'));
  const file = new File([blob], FILE, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
      throw e;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = FILE;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
