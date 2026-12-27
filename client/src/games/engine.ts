export interface BellEngine {
  tap(): number;
  reset(seed: number): void;
  getCount(): number;
  getTapCount(): number;
  getLastBonus(): number;
  isComplete(): boolean;
}

export interface MemoryEngine {
  reset(seed: number): void;
  choose(player: number, index: number): number;
  resolve(): number;
  cpuChoose(): number;
  getCard(index: number): number;
  isCardMatched(index: number): boolean;
  isCardOpen(index: number): boolean;
  getCardCount(): number;
  getCurrentPlayer(): number;
  getTurns(): number;
  getMatchedPairs(): number;
  getPairCount(): number;
  getFirstOpenCard(): number;
  getSecondOpenCard(): number;
  getLastOutcome(): number;
  isWaitingResolution(): boolean;
  isComplete(): boolean;
}

export interface GameCoreModule {
  BellGame: new (seed: number) => BellEngine;
  MemoryGame: new (seed: number, pairs: number, cpuDifficulty: number) => MemoryEngine;
}

type Factory = (options?: Record<string, unknown>) => Promise<GameCoreModule>;

let corePromise: Promise<GameCoreModule> | null = null;

export function loadGameCore(): Promise<GameCoreModule> {
  if (!corePromise) {
    corePromise = (async () => {
      const modulePath = "/wasm/game_core.js";
      const response = await fetch(modulePath);
      if (!response.ok) throw new Error(`ゲームエンジンの読み込みに失敗しました (HTTP ${response.status})。`);
      const source = await response.text();
      const moduleUrl = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
      let generated: { default: Factory };
      try {
        generated = await import(/* @vite-ignore */ moduleUrl) as { default: Factory };
      } finally {
        URL.revokeObjectURL(moduleUrl);
      }
      return generated.default({
        locateFile: (file: string) => `/wasm/${file}`,
      });
    })().catch((error) => {
      corePromise = null;
      throw new Error("ゲームエンジンを読み込めません。Emscriptenで npm run build:game-core を実行してください。", { cause: error });
    });
  }
  return corePromise;
}

export function randomSeed(): number {
  const values = new Uint32Array(1);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(values);
  else values[0] = Math.floor(Math.random() * 0xffffffff);
  return values[0] || 1;
}
