# design.tettu.dev

デザイン作品(架空企業のLPなど)を置くギャラリーサイト。Astro で静的にビルドし、Cloudflare Workers Static Assets で配信する。

## 構成
- `src/pages/index.astro` — 作品一覧(トップ)。`src/works.ts` の登録から自動で並ぶ
- `src/pages/<slug>/index.astro` — 作品のページ
- `src/works/<slug>/` — 作品ごとのコンポーネント・スタイル・アセット・スクリプト
- `src/layouts/Work.astro` — 作品共通の `<head>` まわり
- `src/data/` — 作品間で共有するデータ(架空企業リスト `companies.json` / `companies.ts`)
- `public/` — そのまま配信する静的ファイル(ライセンス文書など)
- `templates/work/` — 新規作品のひな形(ビルド対象外)
- `dist/` — ビルド出力(git管理外)

## URL
`https://design.tettu.dev/<slug>/<任意パス>`

- 例: `src/pages/unfino/index.astro` → `/unfino/`
- 例: `src/pages/unfino/pricing.astro` → `/unfino/pricing/`

### 予約名(作品名に使えない)
`_astro`(ビルド出力のアセット)、`404`、`templates`

### ルール
- slug は小文字英数字とハイフン
- 作品固有のものは `src/works/<slug>/` に閉じる(他の作品から参照しない)
- 作品間で使い回すデータは `src/data/` に置く
- 画像・フォント・SVG は `src/` に置いて import する(ハッシュ付きで配信される)

## 新しい作品を追加
1. `src/works/<slug>/` を作る(スタイル、コンポーネント、アセット)
2. `cp templates/work/page.astro src/pages/<slug>/index.astro` で作品のページを作る
3. `src/works.ts` に作品を登録する(一覧に自動で出る)

## コマンド
| コマンド | 内容 |
|---|---|
| `npm install` | 依存パッケージのインストール |
| `npm run dev` | 開発サーバー(`astro dev`、ホットリロード) |
| `npm run build` | `dist/` にビルド |
| `npm run preview` | ビルドして `wrangler dev` で配信(本番の挙動を確認: `/unfino` → `/unfino/` のリダイレクト、404ページ) |
| `npm run check` | Astro / TypeScript の型チェック |
| `npm run deploy` | ビルドして Cloudflare にデプロイ |

## 架空企業
作品に登場する企業名はすべて架空。`src/data/companies.json` に一覧と、却下した名前、残りの確認事項(todo)がある。
Web 検索で実在企業との重複を確認しているが、商標検索(USPTO)は未実施。公開前に確認すること。

## ライセンス
MIT。Unfino のフォント Inter は SIL Open Font License 1.1(`public/unfino/assets/fonts/OFL.txt`)。Aera 1 のフォント M PLUS 1 も同じライセンス(`@fontsource-variable/m-plus-1`)。
