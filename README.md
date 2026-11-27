# Quiet X

[日本語](./README.md) · [English](./README-en.md)

Xで文章を読みたいときは、動画を隠す。まだ観ていないドラマの話は、「最終回」をキーワードに登録してあと回しにする。Quiet X は、いつものタイムラインに何を表示するか選べる Chrome 拡張機能です。

**[Chrome ウェブストアで Quiet X を追加する](https://chromewebstore.google.com/detail/quiet-x/fnmainhkhgdcblihmadhinloliojahne?hl=ja)**

![黒い設定画面で、ホームの「おすすめ」を選び、動画と画像を非表示にした例](./store/ja/01-reading.jpg)

## 「おすすめ」だけを文字中心にする

Xを開いてツールバーの Quiet X をクリックし、「適用範囲」で「おすすめ」を選びます。動画と画像を非表示にすると、「フォロー中」ではいつもどおり写真や動画を楽しめます。元の表示を見たいときは「Quiet X を一時停止」をオンにしてください。

## まだ読みたくない話題を隠す

「非表示キーワード」に言葉を追加すると、その言葉を含む投稿が隠れます。正規表現も使えます。たとえば「最終回」を登録すると、ほかの投稿を読みながら、最終回に触れた感想をあと回しにできます。

![サンプルのタイムラインで「最終回」を登録する前と後。該当する投稿だけが隠れた様子](./store/ja/02-keywords.jpg)

## 気になる投稿をあとで読み返す

「投稿の保存を有効化」をオンにして、残したい投稿の★を押します。「保存した投稿」では、本文や投稿者名、@ユーザー名で検索できます。並べ替えや JSON への書き出しもできます。

![「保存した投稿」で「古本屋」と検索し、本を紹介するサンプル投稿を見つけた画面](./store/ja/03-saved-posts.jpg)

### ほかの設定

- リポストやリンクを含む投稿、プロフィールにカーソルを置いたときのカードを隠す。
- 指定した文字数を超える投稿を見つけたときに、そのアカウントの投稿を隠す。
- 「もっと見る」を自動で開く。「蝉モード」ではサイドメニューや反応数も隠せます。
- ポップアップは日本語・英語に対応しています。`Alt + Shift + X` でも開けます。

## 保存先と権限

フィルターはブラウザ内で動作します。設定とキーワードには Chrome の同期ストレージを使い、★で保存した投稿はこの端末の Chrome プロフィールに保存します。拡張機能がタイムラインを読み取る対象は `x.com` と `twitter.com` です。利用状況の分析やトラッキングは行いません。[プライバシーポリシー](./PRIVACY.md) · [不具合報告・要望](https://github.com/nagahara-naoki/quietX/issues)

## 開発

Vite + TypeScript + Biome でビルド・開発します。

### セットアップ

```sh
npm install
```

### 主なスクリプト

| コマンド            | 役割                                     |
| ------------------- | ---------------------------------------- |
| `npm run dev`       | Vite 開発モード(HMR、`dist/` を更新)     |
| `npm run build`     | 本番ビルド(`dist/` に出力)               |
| `npm run typecheck` | TypeScript 型チェックのみ実行            |
| `npm run check`     | Biome(フォーマット + リンター)を一括適用 |
| `npm run format`    | Biome でフォーマットのみ実行             |
| `npm run lint`      | Biome でリンターのみ実行                 |

### Chrome に読み込む

1. `npm run build` でビルド
2. Chrome の `chrome://extensions/` を開く
3. 「デベロッパーモード」を有効化
4. 「パッケージ化されていない拡張機能を読み込む」で `dist/` ディレクトリを選択

`npm run dev` 中はファイル変更が `dist/` に反映されるので、拡張機能管理画面でリロードすれば更新が反映されます。

### ディレクトリ構成

```
src/
├── background.ts          … service worker
├── popup.html / .ts / .css
├── bookmarks.html / .ts / .css
├── content/
│   ├── block.ts / .css    … タイムラインのフィルター
│   └── bookmarks.ts       … 投稿の読み取りと★ボタン
└── shared/                … i18n、設定、ブックマーク操作などの共通処理
public/
├── _locales/              … Chrome Web Store 用ローカライズ
└── icons/                 … 拡張機能アイコン
manifest.config.ts         … manifest 定義(vite.config.ts と連携)
```

## ライセンス

同梱している Tabler Icons の利用条件は[ライセンスファイル](./public/licenses/tabler-icons.txt)に記載しています。
