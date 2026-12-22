# かざま隊ゲームポータル / Game-Site

かざま隊の集いの場が運営する、季節のミニゲームポータルです。トップページからゲームを検索でき、URLパスごとに遊び場を切り替えられます。

## Games

- `/`: 白を基調にしたゲームポータル、ゲーム検索、季節のおすすめ
- `/2027nye-bell`: 2027回除夜の鐘。鐘楼・鐘・撞木をCSS 3D transformで構成し、雪・鐘の揺れ・打撃アニメーションを実装。5倍ボーナス、タイムアタック、端末内TOP3記録に対応
- `/my-ema`: ペン描画、文字入力、画像追加、PNG保存、X共有
- `/holomemory-game`: 6組のカードをそろえるソロ神経衰弱

## Development

Node.jsとnpmを使用します。

- `npm install`: 依存関係をインストール
- `npm run dev`: 開発サーバーを起動（既定ポート3000）
- `npm run check`: TypeScript型チェック
- `npm run build`: ViteのフロントエンドとExpressサーバーを本番ビルド
- `npm start`: ビルド済みの `dist/index.js` を起動
- `npm run db:migrate`: 登録済みマイグレーションを適用
- `npm test`: テストを実行

本番環境では `npm run build` と `npm start` を分離し、systemdで起動プロセスを管理します。サーバーは既定で `127.0.0.1` にbindし、Cloudflare Tunnelからローカル接続します。

Platform login、storage、paymentsなどの契約は既存の共有基盤を使用します。公開ランタイム値は `server/_core/publicConfig.ts` から必要なものだけを公開し、秘密鍵はサーバー側に保持します。
