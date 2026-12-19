# 開発メモ

README から移した、実装と運用の詳しいメモです。署名付き AAB の作り方は [release-signing.md](release-signing.md) を見てください。

## 目次

- [ローカル環境なしで始める](#ローカル環境なしで始める)
- [広告と課金](#広告と課金v020)
- [戻るボタンとフォント](#戻るボタンとフォントv031)
- [コードの構成](#コードの構成v050)
- [多言語対応](#多言語対応)
- [問題の配信（Firestore）](#問題の配信firestore)
- [オンライン部屋](#オンライン部屋v060)
- [このあと](#このあと)

## ローカル環境なしで始める

Android Studio や Java は不要です。`main` に push すると GitHub Actions の「Android build」が debug APK を作ります（Actions タブから手動実行も可）。

1. 実行結果ページ下の Artifacts から `ishin-quiz-debug-apk` をダウンロードする。
2. zip を展開した `app-debug.apk` をスマホに送り（Google ドライブなど）、スマホで開いてインストールする。
   初回は「提供元不明のアプリ」のインストール許可を求められるので許可する。

`capacitor.config.json` の `appId` は `com.kazumamori.ishinquiz` です。ストアに出したあとは変えられません。

## 広告と課金（v0.2.0〜）

Android アプリとして動いているときだけ、本物の AdMob と Google Play 課金を使います。
ブラウザ（`npm run dev`）で開いたときは、これまでどおりのデモ（5秒カウント・ボタンで解放）です。

> **いまは有料パックの販売を止めています（v0.3.0〜）。** 本音・もしもパックは「近日公開」と表示され、
> 課金プラグインも外してあるので、アプリに課金の権限は入りません（個人アカウントで課金すると住所が公開されるため、まず広告だけで公開する方針）。
> 販売を始めるときは、`src/lib/native.ts` の `IAP_ENABLED` を `true` にし、`npm install @capgo/native-purchases@~8.11.2` で課金プラグインを戻す。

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

### 広告IDの設定（.env ファイル）

AdMob のIDは、Vite の環境変数ファイルにまとめています。IDは公開されても困らない値なので、リポジトリに入れています（Secrets にする必要はありません）。

| ファイル | 使われるとき | 中身 |
| --- | --- | --- |
| `.env` | `npm run dev` / `npm run build`（debug APK） | Google 公式のテスト用ID |
| `.env.release` | `npm run build:release`（署名付き AAB） | 本番ID（`.env` を上書き） |

| 変数 | 何を | 使う場所 |
| --- | --- | --- |
| `VITE_ADMOB_APP_ID` | AdMob アプリID（`~` が入っている方） | `scripts/android-config.mjs` が AndroidManifest に入れる |
| `VITE_ADMOB_REWARD_ID` | リワード広告ユニットID（`/` が入っている方） | `src/lib/native.ts`（`import.meta.env`、型は `src/vite-env.d.ts`） |

- 画面のビルド（Vite）と AndroidManifest への書き込み（`scripts/android-config.mjs`、Vite の `loadEnv` を使用）は同じファイルから読むので、IDを変えるときは `.env` / `.env.release` だけ直せば済みます。
- 本番IDが入るのは **リリース用（署名付き AAB）だけ** です。リリース用なのにテスト用IDだったり、IDの形が正しくなかったりすると、ビルドはエラーで止まります。
- debug APK は常にテスト用IDです。本物の広告を自分でタップするとアカウント停止の原因になるため、あえて分けています。
- 一時的に別のIDで試したいときは、同じ名前の環境変数を付けてビルドすると `.env` より優先されます。
- 課金の商品IDは `src/data/packs.json` の `sku` です（Play Console の商品IDと同じにする）。

`android/` はコミットせず、workflow の中で毎回 `npx cap add android` → `scripts/android-config.mjs` で作り直します。
手元でビルドするときは `npm run sync`（テスト用ID）または `npm run sync:release`（本番ID）で同じことが行われます。

### 課金を実機で試すには

Google Play の課金は、**Play Console に一度アップロードしたアプリ**でないと動きません（debug APK を直接入れただけでは
「購入できません」になります）。

1. Play Console でアプリを作り、`appId` と同じパッケージ名で、署名付き AAB を「内部テスト」トラックにアップロードする。
2. 「収益化 › 商品 › アプリ内アイテム」で `pack_honne` と `pack_moshi` を作り、価格を ¥160 にして有効にする。
3. 「設定 › ライセンステスト」に自分の Gmail を追加する（テスト購入なので実際には請求されない）。
4. 内部テストのリンクから自分のスマホにインストールして購入を試す。

## 戻るボタンとフォント（v0.3.1〜）

- Android の戻るボタンは `@capacitor/app` で受け取り、画面ごとに動きを決めています（`src/App.tsx` の `onBack`）。
  - 広告・購入のポップアップ：閉じる（広告の読み込み中・購入処理中は何もしない）
  - プレイ中・受け渡し画面：「もう一度押すとゲームをやめます」と表示し、2秒以内にもう一度押すとタイトルへ
  - 結果画面：タイトルへ
  - タイトル画面：アプリを閉じる
- フォント「M PLUS Rounded 1c」（太さ 500 / 800）は `src/assets/fonts/` に同梱しているので、オフラインでも表示されます。
  ライセンスは SIL Open Font License 1.1（`src/assets/fonts/OFL.txt`）。アプリと一緒に配布してかまいません。

## コードの構成（v0.5.0〜）

v0.5.0 で、1ファイルの `www/index.html` から React + TypeScript（Vite）に移しました。見た目と動き、端末に保存するデータは変えていません。

| 場所 | 中身 |
| --- | --- |
| `index.html` | 入口。テーマの先読みだけ |
| `.env` / `.env.release` | AdMob のID（テスト用 / 本番） |
| `src/App.tsx` | 画面の切り替え、ゲームの進行、戻るボタン |
| `src/screens/` | 画面ごとの部品（タイトル・受け渡し・プレイ・結果・設定・遊び方） |
| `src/components/` | ポップアップ、トースト、アイコン |
| `src/data/packs.json` | 問題パックの並び・解放方法・課金の商品ID |
| `src/lib/` | 効果音・保存データ・ネイティブ機能（広告・課金・戻るボタン） |
| `src/styles.css` | 見た目（旧 index.html の CSS をそのまま移したもの） |

- `npm run build` で `dist/` に出力し、Capacitor は `dist/` をアプリに入れます（`capacitor.config.json` の `webDir`）。
- 保存データのキーは旧版と同じ（`ishin` / `ishinPacks` / `ishinMute` / `ishinTheme`）。アップデートしても名前・解放済みパック・設定は引き継がれます。
- 表示用のバージョンは `package.json` の `version` から入ります（アプリでは実際のバージョン情報で上書き）。

## 多言語対応

日本語・英語・中国語（簡体字・繁体字）に対応しています。端末の言語で自動的に切り替わり、どれにも当てはまらなければ英語になります。

- 文言は `src/locales/<言語>/ui.json`、問題文は同じフォルダの `questions.json` にあります（i18next / react-i18next）。
- 言語を足すときは、`ja` のフォルダをコピーして訳し、`src/i18n.ts` の `resources` と `detectLanguage` に追加します。
- 中国語では同梱フォントに無い字があるため、端末のフォントで表示しています（`src/styles.css` の `:lang(zh)`）。
- ホーム画面のアプリ名は `resources/android/res/values-*/strings.xml`（ja / b+zh+Hans / b+zh+Hant）。どれにも合わない言語は英語名 `Yomi the Listener`（`scripts/android-config.mjs`）。

## 問題の配信（Firestore）

問題は Firestore からも取得するので、問題の追加・修正にアプリの更新は要りません。同梱の問題は予備として残っています。

- 原本はこれまでどおり `src/data/packs.json` と `src/locales/<言語>/`（パック名・説明は `ui.json` の `packs`、問題は `questions.json`）。
- これらを変えて `main` にマージすると、Actions の「Publish questions」が Firestore の `packs` コレクションへ書き込みます（`scripts/publish-questions.mjs`）。
  手元で確認だけするなら `npm run publish:questions -- --dry-run`。
- アプリは前回取得した問題（なければ同梱分）ですぐ表示し、裏で最新を取りに行きます。取得は6時間に1回まで（`src/lib/content.ts`）。
  オフライン・取得失敗・形の崩れたデータのときは、手元の問題のままです。
- パックを一時的に隠すときは `packs.json` で `"hidden": true`。新しいパックは `packs.json` に足し、各言語の `ui.json` の `packs` と `questions.json` に書けば、アプリ更新なしで並びます。
  ただし同梱分は次のアプリ更新まで古いままなので、オフラインでは出ません。
- Firestore ドキュメント `packs/{id}` の形: `{ order, lock, price?, sku?, hidden?, locales: { ja: { name, desc, questions: [{ q, o: [4つ] }] }, ... } }`
  （Firestore は配列の中に配列を入れられないので、問題は `{ q, o }` にしている）。
- ルールは `firestore.rules`。`main` へのマージで Actions の「Deploy web」が公開する（手で貼るならコンソールの「Firestore Database › ルール」）。

### 設定

| 置き場所 | 値 |
| --- | --- |
| `.env` の `VITE_FIREBASE_API_KEY` / `VITE_FIREBASE_PROJECT_ID` / `VITE_FIREBASE_APP_ID` | Firebase コンソールのウェブアプリの設定値（公開されても困らない値）。空なら同梱の問題だけで動く |
| GitHub Secrets の `FIREBASE_SERVICE_ACCOUNT` | サービスアカウントの秘密鍵 JSON（書き込み用。**リポジトリに入れない**）。無ければ Publish questions は確認だけして終わる |

無料プラン（Spark）の Firestore は1日5万回の読み取りまで無料です。アプリは1回の取得で4件（パック数）読むので、1人1日数回の読み取りで済みます。

## オンライン部屋（v0.6.0）

幹事が部屋を作り、参加者はブラウザ（`https://ishin-quiz.web.app/?room=部屋コード`）から入るお試し版です。課金はまだありません。

- 遊び方は部屋ごとに2つ: `star`（毎問の主役の答えを全員で当てる。主役は参加順をシャッフルして交代）と `sync`（全員が答え、2人以上が選んだ最多の答えと同じなら1点）。最大10人。
- コードは `src/online/`。`room.ts` が Firestore の読み書きと得点計算、`Online.tsx` が作成・参加画面、`RoomView.tsx` が待合室・プレイ・結果。モード選択は `src/screens/Mode.tsx`。
- 参加者は匿名ログイン。Firestore の形:
  - `rooms/{コード}`: `{ host, rule, phase: lobby|play|reveal|done, qs: [{ q, o }], i, star, order, reveals: { 問題番号: { uid: 答え } } }`
  - `rooms/{コード}/players/{uid}`: `{ name, at }`（ロビーの間だけ参加できる）
  - `rooms/{コード}/votes/{問題番号_uid}`: `{ i, uid, k }` 答え。答え合わせまで本人しか読めない
  - `rooms/{コード}/picks/{問題番号_uid}`: `{ i, uid }` 回答済みの印（全員が読める）
- 答え合わせは幹事の端末が行う: `phase` を `reveal` にしてから votes を読み、`reveals` に書き出す。全員が答えたら自動、幹事がボタンで早めることもできる。
- アプリの幹事は「ゲームをはじめる」のたびにリワード広告を1回見る（debug はテストID）。途中で閉じたら始まらず、読み込み失敗なら広告なしで始まる。ブラウザは参加専用（部屋を作れるのはアプリだけ。`npm run dev` のときだけブラウザでも作れる）で、広告は出さない。ルールではアプリとブラウザを区別できないので、厳密にするなら App Check が要る。
- 問題文は部屋を作った人の言語で `qs` に入る（参加者の画面の言語とは別）。
- どのドキュメントにも `expireAt`（作成から24時間）を入れている。Firestore の TTL ポリシーを `rooms` `players` `votes` `picks` の `expireAt` に設定すると自動で消える。
- 参加者用ページは Firebase Hosting。`main` に push すると Actions の「Deploy web」が `dist` とルールを公開する（Secret `FIREBASE_SERVICE_ACCOUNT` を使う）。

### 手元で試す

```sh
npx firebase-tools@15 emulators:start --only auth,firestore   # Java 21 以上
npm run dev:online                                          # エミュレーターにつなぐ
```

ブラウザのウィンドウを複数開けば1台で複数人プレイを試せます。

## このあと

- EU 圏のユーザーにも配信するなら、AdMob の同意ダイアログ（UMP）を追加する。
