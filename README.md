# かざま隊 GAME PORTAL

かざま隊の集いの場が運営する、季節イベント・創作・対戦ゲームを楽しめるポータルです。

## サイト構成

- `/` — ゲーム紹介、カテゴリ・キーワード検索、コミュニティ導線
- `/2027nye-bell` — 2027回の除夜の鐘。3D鐘楼、吊り下げ式の撞木、打撃演出、5倍ボーナス、タイム計測、端末内ベスト記録
- `/my-ema` — 手描き、文字、画像1枚を使って絵馬を編集。オブジェクト移動、サイズ・回転、画像フレーム、消しゴム、Undo/Redo、PNG保存、X共有
- `/holomemory-game` — CPU対戦と、部屋を作らず相手を自動で探すオンライン対戦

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
- Online match transport: WebSocket (`ws`)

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
- No room, code, invitation link, or account is required by the matchmaking layer.
- The server creates the deck and validates whose turn it is, whether a card can be selected, and when a pair is found.
- The initial implementation stores queue and match state in process memory. Run one application-server process for this version; restarting the process ends active matches. Horizontal scaling requires shared coordination (for example, Redis) and is not part of this implementation.
- A disconnected opponent ends the active match. Rejoining a match after a disconnect is not currently supported.

## Known limitations before public launch

- Online matchmaking has not yet been load-tested with multiple real browsers or multiple server processes.
- The first card-face set is placeholder artwork. Replace it with image assets that the community has permission to use before promoting the game as a Hololive character-art memory game.
- Bell time records are stored in the current browser only; there is no cross-device or server-wide ranking yet.
- Emscripten is required for normal development, tests, and production builds because the game engine is part of the build pipeline.
- The C++ / WebAssembly, browser, mobile touch, and WebSocket paths must pass the repository CI and staging checks before merging and production deployment.

## Community

このポータルは「かざま隊の集いの場」のサービスの一環です。

- Official community: https://official-kgp.com
- X: https://x.com/official_kgp
