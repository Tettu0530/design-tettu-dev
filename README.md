# design.tettu.dev

デザイン作品(架空企業のLPなど)を置くギャラリーサイト。

## 構成
- `public/index.html` — 作品一覧(トップ)
- `public/works/<slug>/` — 1作品1ディレクトリ。自己完結(HTML/CSS/JS/画像)
- `public/works/_template/` — 新規作品のひな形

## 新しい作品を追加
1. `cp -r public/works/_template public/works/<slug>`
2. 作り込む
3. `public/index.html` の一覧にリンクを追加

## 開発・デプロイ
- `npm install && npm run dev`
- `npm run deploy`(Cloudflare Workers Static Assets)

## ライセンス
MIT
