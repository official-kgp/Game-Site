# かざま隊 GAME PORTAL

かざま隊の集いの場が運営する、季節イベント・創作・対戦ゲームを楽しめるポータルです。

## サイト構成

- `/` — ゲーム紹介、カテゴリ・キーワード検索、コミュニティ導線
- `/2027nye-bell` — 2027回の除夜の鐘。3D鐘楼、吊り下げ式の撞木、打撃演出、5倍ボーナス、タイム計測、Cloudflare D1のオンラインランキング
- `/my-ema` — 手描き、文字、画像1枚を使って絵馬を編集。オブジェクト移動、サイズ・回転、画像フレーム、消しゴム、Undo/Redo、合成PNG保存、X共有
- `/holomemory-game` — 4×5のCPU対戦と、表示名を使って相手を自動で探すオンライン対戦。対戦記録は保存せず、連勝数のみ端末内に保存
- `/2027-omikuji` — 2027年1月1日（日本時間）から遊べる、1日1回のおみくじ。結果は端末のローカルストレージに保存
- `/holox-fukuwarai` — HoloXメンバー名を選んで遊ぶ福笑い。顔パーツはオリジナルの汎用デザインで、PNG保存とX共有に対応
- `/pc-builder` — 8カテゴリのパーツを選ぶThree.js製PCビルダー。パーツごとに2〜3種類あり、空冷と水冷を選択可能

## 技術アーキテクチャ

### Webサイト
- Frontend: React / TSX / Vite
- Website backend: Node.js / Express / TypeScript / tRPC
- Data: Drizzle ORM / MySQL（既存の認証・共通基盤を利用）

### Game runtime
- Game UI and input: React / TSX
- Game rules and state engine: C++17
- Cross-runtime build: Emscripten / WebAssembly
- 3D bell scene: Three.js
- 3D PC builder: Three.js
- Online match transport: WebSocket (`ws`)
- Bell ranking API: Cloudflare Workers + D1

The same C++ game core is compiled to WebAssembly and loaded in the browser for local game interactions and in Node.js for authoritative online match processing. The TypeScript WebSocket layer handles connection management and message transport; it does not decide card faces, valid moves, or match outcomes.

Rust is not introduced pre-emptively. It remains an option for a measured memory-intensive component if profiling demonstrates a practical need.

## Requirements

- Node.js 24 or a compatible recent LTS release
- npm
- Git
- CMake
- Emscripten SDK (emsdk), with `emcmake` available in PATH

### Emscripten setup on Ubuntu

Install the OS prerequisites:

```bash
sudo apt update
sudo apt install -y git cmake ninja-build
```

Install and activate Emscripten:

```bash
git clone https://github.com/emscripten-core/emsdk.git ~/tools/emsdk
cd ~/tools/emsdk
./emsdk install latest
./emsdk activate latest
source ./emsdk_env.sh
```

For future shell sessions, source `~/tools/emsdk/emsdk_env.sh` before running the project commands, or add that activation to the shell profile used by the service account.

Official setup guide: https://emscripten.org/docs/getting_started/downloads.html

## Development and build

Run from the repository root:

```bash
npm install --legacy-peer-deps
npm run check
npm test
npm run dev
```

`npm run dev` compiles the C++ core first and then starts the Express/Vite development server.

Production build and start:

```bash
npm run build
npm start
```

Useful commands:

- `npm run build:game-core` — compile the C++ core to `client/public/wasm/`
- `npm run check` — TypeScript type check
- `npm test` — build the WebAssembly engine and run Vitest tests
- `npm run build` — build the WebAssembly engine, Vite client, and Node.js server
- `npm start` — start the production server

Generated Wasm files are build artifacts and are excluded from Git.

## Online memory match

- WebSocket endpoint: `/api/games/memory/ws`
- Players are placed in a shared FIFO waiting queue and paired automatically.
- A display name (up to 24 characters) is required to join; it is shown to the opponent.
- No room, code, invitation link, or account is required by the matchmaking layer.
- The server creates the deck and validates whose turn it is, whether a card can be selected, and when a pair is found.
- The initial implementation stores queue and match state in process memory. Run one application-server process for this version; restarting the process ends active matches. Horizontal scaling requires shared coordination (for example, Redis) and is not part of this implementation.
- A disconnected opponent ends the active match. Rejoining a match after a disconnect is not currently supported.

## Cloudflare D1 bell ranking

The bell ranking runs in a Cloudflare Worker so it can use a D1 binding; the Node/Express site server does not connect to D1 directly. The production D1 database, schema, and Worker route for `game.official-kgp.com/api/games/bell/*` are provisioned.

To apply future schema changes or deploy Worker updates:

```bash
npx wrangler login
npx wrangler d1 migrations apply kgp-game-bell-rankings --remote
npx wrangler deploy
```

The D1 binding and route are configured in `wrangler.toml`; do not replace the database ID when deploying updates. The `cloudflare/migrations` directory is the D1 schema source. The local Node server intentionally does not provide a localStorage fallback for rankings: ranking requests show an explicit error if the Worker route is unavailable.

## Known limitations before public launch

- Online matchmaking has not yet been load-tested with multiple real browsers or multiple server processes.
- The first card-face set is placeholder artwork. Replace it with image assets that the community has permission to use before promoting the game as a Hololive character-art memory game.
- The fukuwarai uses original generic face parts and text labels only; add character artwork only when the community has permission to use those assets.
- Bell clear records can be submitted with a player name; rankings are public and global.
- Emscripten is required for normal development, tests, and production builds because the game engine is part of the build pipeline.
- The C++ / WebAssembly, browser, mobile touch, and WebSocket paths must pass the repository CI and staging checks before merging and production deployment.

## Community

このポータルは「かざま隊の集いの場」のサービスの一環です。

- Official community: https://official-kgp.com
- X: https://x.com/official_kgp
