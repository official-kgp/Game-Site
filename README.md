# かざま隊ゲームポータル / Game-Site

React / Express / tRPC / Drizzle starter, adapted from the Sandbox web-db-user template.

かざま隊の集いの場が運営する、季節のミニゲームポータルです。トップページからゲームを検索でき、URLパスごとに遊び場を切り替えられます。

- `/`: ポータル、最新・おすすめゲーム、検索
- `/2027nye-bell`: 2027回除夜の鐘、5倍ボーナス、タイムアタック、ローカルTOP3
- `/my-ema`: ペン描画、文字入力、画像1枚追加、PNG保存、X共有
- `/holomemory-game`: CPU風真いろはと対戦する神経衰弱

Nano Banana 3で生成した遠景・中景・前景の透明レイヤーを使ったスクロール連動パララックスを実装しています。

## Development

- `pnpm dev`: development server; honors `PORT` (default 3000).
- `pnpm build` / `pnpm start`: build and serve `dist/index.js` and `dist/public/`.
- `pnpm db:migrate`: apply checked-in migrations. `pnpm db:push`: generate and apply new schema changes.
- `pnpm check` / `pnpm test`: types and application tests.

Platform login, storage, payments and service contracts live in the Webdev shared references. `server/_core/publicConfig.ts` exposes only named public runtime values; private keys stay server-side.
