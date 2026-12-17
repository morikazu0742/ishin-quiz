/// <reference types="vite/client" />

/** package.json の version（vite.config.ts で埋め込む）。アプリでは実際のバージョン情報で上書きする */
declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** AdMob アプリID（~ が入っている方）。画面では使わず、scripts/android-config.mjs が AndroidManifest に入れる */
  readonly VITE_ADMOB_APP_ID: string;
  /** AdMob リワード広告ユニットID（/ が入っている方） */
  readonly VITE_ADMOB_REWARD_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
