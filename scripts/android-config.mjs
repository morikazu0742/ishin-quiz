// npx cap add android のあとに実行して、AdMob のアプリIDを Android 側に書き込む。
// android/ をコミットしない運用のため、毎回のビルドでこのスクリプトが設定を入れ直す。
//
// ADMOB_APP_ID が未設定なら Google 公式のテスト用アプリIDを使う。
// 本番では GitHub の Settings > Secrets and variables > Actions > Variables に
// ADMOB_APP_ID（ca-app-pub-xxxxxxxxxxxxxxxx~yyyyyyyyyy の形）を登録する。
import { readFileSync, writeFileSync } from 'node:fs';

const TEST_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
const appId = (process.env.ADMOB_APP_ID || '').trim() || TEST_APP_ID;
if (!/^ca-app-pub-\d+~\d+$/.test(appId)) {
  console.error(`ADMOB_APP_ID の形が正しくありません: ${appId}`);
  process.exit(1);
}

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
const stringsPath = 'android/app/src/main/res/values/strings.xml';

let manifest = readFileSync(manifestPath, 'utf8');
const meta = '<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="@string/admob_app_id" />';
if (!manifest.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  manifest = manifest.replace(/(<application\b[^>]*>)/, `$1\n        ${meta}`);
  if (!manifest.includes(meta)) {
    console.error('AndroidManifest.xml に <application> が見つかりません');
    process.exit(1);
  }
  writeFileSync(manifestPath, manifest);
}

let strings = readFileSync(stringsPath, 'utf8');
const line = `<string name="admob_app_id">${appId}</string>`;
if (strings.includes('name="admob_app_id"')) {
  strings = strings.replace(/<string name="admob_app_id">[^<]*<\/string>/, line);
} else {
  strings = strings.replace('</resources>', `    ${line}\n</resources>`);
}
writeFileSync(stringsPath, strings);

console.log(`AdMob アプリID を設定しました: ${appId}${appId === TEST_APP_ID ? '（テスト用）' : ''}`);
