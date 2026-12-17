/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** 画面では使わない。scripts/android-config.mjs が AndroidManifest に入れる */
  readonly VITE_ADMOB_APP_ID: string;
  readonly VITE_ADMOB_REWARD_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
