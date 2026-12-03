# design.tettu.dev

デザイン作品(架空企業のLPなど)を置くギャラリーサイト。

## 構成
- `public/index.html` — 作品一覧(トップ)
- `public/<slug>/` — 1作品1ディレクトリ。自己完結(HTML/CSS/JS/画像)
- `public/assets/` — トップページ用の共有アセット
- `templates/work/` — 新規作品のひな形(公開されない)

## URL
`https://design.tettu.dev/<slug>/<任意パス>`

- 例: `public/auditrail/index.html` → `/auditrail/`
- 例: `public/auditrail/pricing/index.html` → `/auditrail/pricing/`

### 予約名(作品名に使えない)
`assets`, `404`, `templates`

### ルール
- 作品内のリンクやアセットは相対パスで書く(`./style.css` など)。URL構成を変えても壊れない
- slug は小文字英数字とハイフン

## 新しい作品を追加
1. `cp -r templates/work public/<slug>`
2. 作り込む
3. `public/index.html` の一覧にリンクを追加

## 開発・デプロイ
- `npm install && npm run dev`
- `npm run deploy`(Cloudflare Workers Static Assets)

## ライセンス
MIT
