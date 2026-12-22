import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { GameCoreModule } from "../../client/src/games/engine";

type GameCoreFactory = (options?: Record<string, unknown>) => Promise<GameCoreModule>;

let enginePromise: Promise<GameCoreModule> | null = null;

export function loadServerGameCore(): Promise<GameCoreModule> {
  if (!enginePromise) {
    enginePromise = (async () => {
      const wasmDirectory = resolve(process.cwd(), "client/public/wasm");
      const moduleUrl = pathToFileURL(resolve(wasmDirectory, "game_core.js")).href;
      const wasmBinary = await readFile(resolve(wasmDirectory, "game_core.wasm"));
      const generated = await import(moduleUrl) as { default: GameCoreFactory };
      return generated.default({ wasmBinary });
    })().catch((error) => {
      enginePromise = null;
      throw new Error("C++ゲームエンジンのWASMがありません。npm run build:game-core を実行してください。", { cause: error });
    });
  }
  return enginePromise;
}
