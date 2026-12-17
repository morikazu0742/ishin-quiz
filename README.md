# 夫婦の以心伝心クイズ（Android版）

`www/index.html` のゲームを Capacitor で Android アプリに包み、GitHub Actions でビルドします。
ローカルに Android Studio や Java は不要です。

## 最初の1回だけ

1. `capacitor.config.json` の `appId` は `com.kazumamori.ishinquiz` に設定済み。
   ストアに出したあとは変えられないので、変えるならこの段階で。
2. GitHub に新しいリポジトリを作り、このフォルダの中身をそのまま push する。

```bash
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin git@github.com:<アカウント>/ishin-quiz.git
git push -u origin main
```

## ビルドして手元のスマホで確認する

1. `main` に push すると、自動で「Android build」が動く（Actions タブから手動実行も可）。
2. 終わったら、その実行結果ページ下の Artifacts から `ishin-quiz-debug-apk` をダウンロードする。
3. zip を展開した `app-debug.apk` をスマホに送り（Google ドライブなど）、スマホで開いてインストールする。
   初回は「提供元不明のアプリ」のインストール許可を求められるので許可する。

ゲームを直したら `www/index.html` を書き換えて push するだけです。

## ストアに出す

ストア提出用の署名付き AAB は、Actions の「Android release (signed AAB)」を手動実行して作ります。
鍵の作成と GitHub Secrets の登録は最初に1回だけ必要です。手順は [docs/release-signing.md](docs/release-signing.md) にまとめています。

## 広告と課金（v0.2.0〜）

Android アプリとして動いているときだけ、本物の AdMob と Google Play 課金を使います。
ブラウザで `www/index.html` を開いたときは、これまでどおりのデモ（5秒カウント・ボタンで解放）です。

> **いまは有料パックの販売を止めています（v0.3.0〜）。** 本音・もしもパックは「近日公開」と表示され、
> 課金プラグインも外してあるので、アプリに課金の権限は入りません（個人アカウントで課金すると住所が公開されるため、まず広告だけで公開する方針）。
> 販売を始めるときは、`www/index.html` の `IAP_ENABLED` を `true` にし、`npm install @capgo/native-purchases@~8.11.2` で課金プラグインを戻す。

| パック | 解放方法 | 使うもの |
| --- | --- | --- |
| 思い出パック | リワード広告を最後まで見る | `@capacitor-community/admob` |
| 本音パック | ¥160 の買い切り（商品ID `pack_honne`） | `@capgo/native-purchases` |
| もしもパック | ¥160 の買い切り（商品ID `pack_moshi`） | `@capgo/native-purchases` |

- いまは **Google 公式のテスト用ID** が入っているので、debug APK では「Test Ad」と書かれた広告が出ます。
- 起動時に Google Play の購入履歴を確認し、有料パックの解放状態を作り直します（入れ直し・機種変更でも戻る）。
  トップ画面の「購入を復元」でも手動で確認できます。
- コンビニ払いなどの「保留中」の購入は、支払い完了後に次に開いたとき解放し、承認（acknowledge）します。
- 購入の検証はサーバーを使わず端末側だけで行っています（¥160 の買い切りなので初版はこれで十分という判断）。

### 本番用 ID を入れる場所

AdMob の本番IDは `.github/workflows/android-release.yml` の「Configure AdMob IDs」に書いてあります。

| 何を | 値 |
| --- | --- |
| AdMob アプリID（`~` が入っている方） | `ca-app-pub-3330132203750978~6207611159` |
| リワード広告ユニットID（`/` が入っている方） | `ca-app-pub-3330132203750978/1993033977` |

GitHub のリポジトリ変数 `ADMOB_APP_ID` / `ADMOB_REWARD_ID`（Settings › Secrets and variables › Actions › Variables）を
登録すると、workflow に書いた値よりそちらが優先されます。

- 本番IDが入るのは **リリース用（署名付き AAB）だけ** です。IDの形が正しくないとリリース用ビルドはエラーで止まります。
- debug APK は常にテスト用IDです。本物の広告を自分でタップするとアカウント停止の原因になるため、あえて分けています。
- 課金の商品IDは `www/index.html` の `SKU` です（Play Console の商品IDと同じにする）。

`android/` はコミットせず、workflow の中で `scripts/android-config.mjs` が AdMob のIDを
AndroidManifest と `www/ads-config.js` に毎回書き込みます。手元でビルドするときは `npm run sync` で同じことが行われます。

### 課金を実機で試すには

Google Play の課金は、**Play Console に一度アップロードしたアプリ**でないと動きません（debug APK を直接入れただけでは
「購入できません」になります）。

1. Play Console でアプリを作り、`appId` と同じパッケージ名で、署名付き AAB を「内部テスト」トラックにアップロードする。
2. 「収益化 › 商品 › アプリ内アイテム」で `pack_honne` と `pack_moshi` を作り、価格を ¥160 にして有効にする。
3. 「設定 › ライセンステスト」に自分の Gmail を追加する（テスト購入なので実際には請求されない）。
4. 内部テストのリンクから自分のスマホにインストールして購入を試す。

## 戻るボタンとフォント（v0.3.1〜）

- Android の戻るボタンは `@capacitor/app` で受け取り、画面ごとに動きを決めています（`www/index.html` の末尾 `onBack`）。
  - 広告・購入のポップアップ：閉じる（広告の読み込み中・購入処理中は何もしない）
  - プレイ中・受け渡し画面：「もう一度押すとゲームをやめます」と表示し、2秒以内にもう一度押すとタイトルへ
  - 結果画面：タイトルへ
  - タイトル画面：アプリを閉じる
- フォント「M PLUS Rounded 1c」（太さ 500 / 800）は `www/fonts/` に同梱しているので、オフラインでも表示されます。
  ライセンスは SIL Open Font License 1.1（`www/fonts/OFL.txt`）。アプリと一緒に配布してかまいません。

## このあと

- EU 圏のユーザーにも配信するなら、AdMob の同意ダイアログ（UMP）を追加する。
