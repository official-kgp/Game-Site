export type MotherboardId = "asus-tuf-z890" | "msi-mag-z890";
export type CpuId = "ultra-5-245k" | "ultra-7-265k" | "ultra-9-285k";
export type CoolerType = "air" | "liquid";

export interface MotherboardProduct {
  id: MotherboardId;
  maker: string;
  name: string;
  socket: "LGA1851";
  chipset: "Z890";
  formFactor: "ATX";
  memory: "DDR5";
  recommendedMemorySlots: readonly ["A2", "B2"];
  recommendedM2Count: 2;
  color: string;
  accent: string;
  description: string;
  officialUrl: string;
}

export interface CpuProduct {
  id: CpuId;
  maker: "Intel";
  name: string;
  family: "Core Ultra 200S";
  socket: "LGA1851";
  cores: number;
  threads: number;
  maxTurboGHz: number;
  baseColor: string;
  detail: string;
  officialUrl: string;
}

export interface MemoryProduct {
  id: string;
  maker: string;
  name: string;
  capacity: number;
  modules: 2;
  speed: string;
  description: string;
  color: string;
}

export interface SsdProduct {
  id: string;
  maker: string;
  name: string;
  capacity: number;
  interface: string;
  description: string;
  color: string;
}

export interface CaseProduct {
  id: string;
  maker: string;
  name: string;
  formFactor: "ATX";
  description: string;
  color: string;
}

export interface CoolerProduct {
  id: string;
  maker: string;
  name: string;
  type: CoolerType;
  cooling: string;
  description: string;
  color: string;
}

export interface FanProduct {
  id: string;
  maker: string;
  name: string;
  size: "120mm";
  description: string;
  color: string;
}

export interface PsuProduct {
  id: string;
  maker: string;
  name: string;
  wattage: number;
  efficiency: string;
  modular: boolean;
  description: string;
  color: string;
}

export interface GpuProduct {
  id: string;
  maker: string;
  name: string;
  vram: number;
  power: number;
  description: string;
  color: string;
}

export const MOTHERBOARDS: MotherboardProduct[] = [
  {
    id: "asus-tuf-z890", maker: "ASUS", name: "TUF GAMING Z890-PLUS WIFI",
    socket: "LGA1851", chipset: "Z890", formFactor: "ATX", memory: "DDR5",
    recommendedMemorySlots: ["A2", "B2"], recommendedM2Count: 2,
    color: "#202b2a", accent: "#b5a77b",
    description: "堅牢なヒートシンクとミリタリー調の意匠を持つATXマザーボード。",
    officialUrl: "https://www.asus.com/jp/motherboards-components/motherboards/tuf-gaming/tuf-gaming-z890-plus-wifi/",
  },
  {
    id: "msi-mag-z890", maker: "MSI", name: "MAG Z890 TOMAHAWK WIFI",
    socket: "LGA1851", chipset: "Z890", formFactor: "ATX", memory: "DDR5",
    recommendedMemorySlots: ["A2", "B2"], recommendedM2Count: 2,
    color: "#252b32", accent: "#8e9aa8",
    description: "大型ヒートシンクと落ち着いたダークトーンのMAGシリーズ。",
    officialUrl: "https://jp.msi.com/Motherboard/MAG-Z890-TOMAHAWK-WIFI",
  },
];

export const CPUS: CpuProduct[] = [
  {
    id: "ultra-5-245k", maker: "Intel", name: "Core Ultra 5 245K",
    family: "Core Ultra 200S", socket: "LGA1851", cores: 14, threads: 14,
    maxTurboGHz: 5.2, baseColor: "#b8bdc2", detail: "14コア / 14スレッド / 最大5.2 GHz",
    officialUrl: "https://www.intel.com/content/www/us/en/products/sku/241069/intel-core-ultra-5-processor-245k-24m-cache-up-to-5-20-ghz/specifications.html",
  },
  {
    id: "ultra-7-265k", maker: "Intel", name: "Core Ultra 7 265K",
    family: "Core Ultra 200S", socket: "LGA1851", cores: 20, threads: 20,
    maxTurboGHz: 5.5, baseColor: "#c5c9cc", detail: "20コア / 20スレッド / 最大5.5 GHz",
    officialUrl: "https://www.intel.com/content/www/us/en/products/sku/241068/intel-core-ultra-7-processor-265k-30m-cache-up-to-5-50-ghz/specifications.html",
  },
  {
    id: "ultra-9-285k", maker: "Intel", name: "Core Ultra 9 285K",
    family: "Core Ultra 200S", socket: "LGA1851", cores: 24, threads: 24,
    maxTurboGHz: 5.7, baseColor: "#c9cdd0", detail: "24コア / 24スレッド / 最大5.7 GHz",
    officialUrl: "https://www.intel.com/content/www/us/en/products/sku/241067/intel-core-ultra-9-processor-285k-36m-cache-up-to-5-70-ghz/specifications.html",
  },
];

export const MEMORIES: MemoryProduct[] = [
  { id: "ddr5-32-6000", maker: "KGP SELECT", name: "DDR5-6000 32GB Kit", capacity: 32, modules: 2, speed: "6000 MT/s", description: "16GBモジュール×2枚。デュアルチャネル構成。", color: "#343b42" },
  { id: "ddr5-64-6000", maker: "KGP SELECT", name: "DDR5-6000 64GB Kit", capacity: 64, modules: 2, speed: "6000 MT/s", description: "32GBモジュール×2枚。容量に余裕のある構成。", color: "#272f35" },
  { id: "ddr5-32-5600", maker: "KGP SELECT", name: "DDR5-5600 32GB Kit", capacity: 32, modules: 2, speed: "5600 MT/s", description: "16GBモジュール×2枚。標準的な容量の構成。", color: "#56616a" },
];

export const SSDS: SsdProduct[] = [
  { id: "nvme-1tb", maker: "KGP SELECT", name: "M.2 NVMe SSD 1TB", capacity: 1, interface: "PCIe 4.0 x4", description: "ヒートシンク付きM.2 NVMe SSD。", color: "#34443c" },
  { id: "nvme-2tb", maker: "KGP SELECT", name: "M.2 NVMe SSD 2TB", capacity: 2, interface: "PCIe 4.0 x4", description: "大容量のヒートシンク付きM.2 NVMe SSD。", color: "#263d4d" },
  { id: "nvme-4tb", maker: "KGP SELECT", name: "M.2 NVMe SSD 4TB", capacity: 4, interface: "PCIe 4.0 x4", description: "大容量データ向けM.2 NVMe SSD。", color: "#4b3e35" },
];

export const CASES: CaseProduct[] = [
  { id: "atx-airflow-black", maker: "KGP SELECT", name: "ATX Airflow Tower · Black", formFactor: "ATX", description: "前面メッシュのATXミドルタワー。", color: "#4b555b" },
  { id: "atx-airflow-white", maker: "KGP SELECT", name: "ATX Airflow Tower · White", formFactor: "ATX", description: "明るいホワイト基調のATXミドルタワー。", color: "#d9dedb" },
];

export const COOLERS: CoolerProduct[] = [
  { id: "air-dual-tower", maker: "KGP SELECT", name: "Dual Tower Air Cooler", type: "air", cooling: "空冷 / デュアルタワー", description: "2基のヒートシンクとファンで冷却する空冷式。", color: "#737e83" },
  { id: "liquid-240", maker: "KGP SELECT", name: "240mm AIO Liquid Cooler", type: "liquid", cooling: "水冷 / 240mmラジエーター", description: "ポンプヘッドと240mmラジエーターを備える簡易水冷式。", color: "#3a454b" },
];

export const FANS: FanProduct[] = [
  { id: "fan-pwm-black", maker: "KGP SELECT", name: "120mm PWM Fan · Black", size: "120mm", description: "静音性を重視した120mmケースファン。2基取り付けます。", color: "#242b30" },
  { id: "fan-argb", maker: "KGP SELECT", name: "120mm ARGB Fan", size: "120mm", description: "ライティング対応の120mmケースファン。2基取り付けます。", color: "#536b70" },
];

export const PSUS: PsuProduct[] = [
  { id: "psu-850-gold", maker: "KGP SELECT", name: "850W 80 PLUS Gold Modular", wattage: 850, efficiency: "80 PLUS Gold", modular: true, description: "余裕のある容量を持つフルモジュラー電源。", color: "#252a2e" },
  { id: "psu-1000-gold", maker: "KGP SELECT", name: "1000W 80 PLUS Gold Modular", wattage: 1000, efficiency: "80 PLUS Gold", modular: true, description: "将来の拡張も考慮したフルモジュラー電源。", color: "#363c43" },
];

export const GPUS: GpuProduct[] = [
  { id: "gpu-5070ti", maker: "KGP SELECT", name: "GeForce RTX 5070 Ti Class", vram: 16, power: 300, description: "16GB VRAMクラスの高性能グラフィックボード。", color: "#343b40" },
  { id: "gpu-9070xt", maker: "KGP SELECT", name: "Radeon RX 9070 XT Class", vram: 16, power: 304, description: "16GB VRAMクラスの高性能グラフィックボード。", color: "#45403a" },
];

export function getMotherboard(id: MotherboardId) {
  return MOTHERBOARDS.find((item) => item.id === id) ?? MOTHERBOARDS[0];
}
export function getCpu(id: CpuId) {
  return CPUS.find((item) => item.id === id) ?? CPUS[0];
}
