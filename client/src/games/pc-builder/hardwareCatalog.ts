export type MotherboardId = "asus-tuf-z890" | "msi-mag-z890";
export type CpuId = "ultra-5-245k" | "ultra-7-265k" | "ultra-9-285k";

export interface MotherboardProduct {
  id: MotherboardId;
  maker: string;
  name: string;
  socket: "LGA1851";
  chipset: "Z890";
  formFactor: "ATX";
  memory: "DDR5";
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

export const MOTHERBOARDS: MotherboardProduct[] = [
  {
    id: "asus-tuf-z890",
    maker: "ASUS",
    name: "TUF GAMING Z890-PLUS WIFI",
    socket: "LGA1851",
    chipset: "Z890",
    formFactor: "ATX",
    memory: "DDR5",
    color: "#202b2a",
    accent: "#b5a77b",
    description: "堅牢なヒートシンクとミリタリー調の意匠を持つATXマザーボード。",
    officialUrl: "https://www.asus.com/jp/motherboards-components/motherboards/tuf-gaming/tuf-gaming-z890-plus-wifi/",
  },
  {
    id: "msi-mag-z890",
    maker: "MSI",
    name: "MAG Z890 TOMAHAWK WIFI",
    socket: "LGA1851",
    chipset: "Z890",
    formFactor: "ATX",
    memory: "DDR5",
    color: "#252b32",
    accent: "#8e9aa8",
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

export function getMotherboard(id: MotherboardId) {
  return MOTHERBOARDS.find((item) => item.id === id) ?? MOTHERBOARDS[0];
}
export function getCpu(id: CpuId) {
  return CPUS.find((item) => item.id === id) ?? CPUS[0];
}
