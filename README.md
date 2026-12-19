<div align="center">

<img src="resources/playstore-icon-512.png" width="112" alt="聞き屋ヨミのホンネ相談のアイコン">

# 聞き屋ヨミのホンネ相談

**相手の答え、ちゃんと分かってる？**<br>
1台のスマホを回して遊ぶ、ふたりのための答え合わせゲーム。

[![Android build](https://github.com/morikazu0742/ishin-quiz/actions/workflows/android.yml/badge.svg)](https://github.com/morikazu0742/ishin-quiz/actions/workflows/android.yml)
![version](https://img.shields.io/github/package-json/v/morikazu0742/ishin-quiz?label=version&color=1FB5A8)
![platform](https://img.shields.io/badge/platform-Android-3DDC84?logo=android&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white)
![Google Play](https://img.shields.io/badge/Google%20Play-近日公開-FF5A6E?logo=googleplay&logoColor=white)

</div>

<br>

<p align="center">
  <img src="docs/images/screen-1-title.png" width="19%" alt="タイトル画面">
  <img src="docs/images/screen-2-pass.png" width="19%" alt="スマホを渡す画面">
  <img src="docs/images/screen-3-answer.png" width="19%" alt="答えを選ぶ画面">
  <img src="docs/images/screen-4-hit.png" width="19%" alt="正解の画面">
  <img src="docs/images/screen-5-result.png" width="19%" alt="結果の画面">
</p>

## 遊び方

| 1. こっそり選ぶ | 2. スマホを渡す | 3. 当てる | 4. 結果発表 |
| :---: | :---: | :---: | :---: |
| 片方が自分の答えを<br>相手に見せずに選ぶ | 画面が切り替わったら<br>相手にバトンタッチ | 相手の答えを予想。<br>その場で答え合わせ | 交代しながら進めて<br>最後に以心伝心度を％で |

## 特長

- 💑 **夫婦・カップル向け**　ふだんの会話では聞かないことまで、ゲーム感覚で分かり合える
- 📱 **スマホ1台でOK**　アカウント登録なし。基本パックはオフラインでも遊べる
- 🎁 **4つの問題パック**　基本（40問・無料）／思い出（20問・広告で解放）／本音・もしも（近日公開）
- 🌙 **テーマと効果音**　ライト・ダーク・自動の切り替えと、音のオン・オフ
- 🔤 **丸くてやさしい文字**　M PLUS Rounded 1c を同梱しているので、オフラインでも同じ見た目

## 技術スタック

| 役割 | 使っているもの |
| --- | --- |
| ゲーム本体 | [React 19](https://react.dev/) + TypeScript、[Vite](https://vite.dev/) でビルド（`src/`） |
| 多言語 | i18next（日本語・英語・中国語 簡体字/繁体字、`src/locales/`） |
| アプリ化 | [Capacitor 8](https://capacitorjs.com/)（Android） |
| 広告 | Google AdMob（`@capacitor-community/admob`、リワード広告） |
| ビルド | GitHub Actions（`android/` はコミットせず毎回生成） |

## 開発

ローカルに Android Studio や Java は不要です。`src/` を直して `main` に push すれば、Actions が debug APK を作ります。

```bash
npm install

# ブラウザで確認（広告はデモ表示になります）
npm run dev

# 手元で Android プロジェクトを作る場合
npm run build
npx cap add android
npm run sync
```

| ワークフロー | いつ動く | できるもの |
| --- | --- | --- |
| [Android build](.github/workflows/android.yml) | `main` に push / 手動 | debug APK（テスト広告） |
| [Android release](.github/workflows/android-release.yml) | 手動 | 署名付き AAB（Play 提出用） |

詳しい手順は docs にまとめています。

- 📘 [開発メモ](docs/development.md)：APK の入れ方、広告と課金の仕組み、戻るボタンの動き
- 🔐 [リリース署名](docs/release-signing.md)：鍵の作り方と GitHub Secrets の登録

## プライバシーとお問い合わせ

- [プライバシーポリシー](https://morikazu0742.github.io/ishin-quiz/privacy.html)
- お問い合わせ：[morifantasy.lab@gmail.com](mailto:morifantasy.lab@gmail.com)

<br>

<p align="center"><sub>フォント「M PLUS Rounded 1c」は <a href="src/assets/fonts/OFL.txt">SIL Open Font License 1.1</a> で配布されています。</sub></p>
